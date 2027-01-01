const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { PrismaClient } = require('@prisma/client');
const { StayRepository } = require('../dist/modules/stay/repositories/stay.repository');
const { StayPaymentService } = require('../dist/modules/stay/services/stay-payment.service');
const { TransferStayService } = require('../dist/modules/stay/services/transfer-stay.service');
const { scheduleRent } = require('../dist/modules/reminders/schedule-rent');

// The suite only writes synthetic fixtures to an explicitly selected disposable database.
const url = new URL(process.env.STAY_TEST_DATABASE_URL);
assert.equal(url.pathname, '/staychecks');
assert.ok(['localhost', '127.0.0.1'].includes(url.hostname));
const db = new PrismaClient({ datasourceUrl: url.href });
const repo = new StayRepository(db);
const notifications = { shouldNotify: async () => false, dispatch: async () => {} };
const payments = new StayPaymentService(db, notifications);
const transfers = new TransferStayService(db, notifications);
after(() => db.$disconnect());

async function fixture(capacity = 1) {
  const { ownerId } = await db.owner.create({ data: { fullName: 'Fixture', phone: randomUUID() } });
  const { propertyId } = await db.property.create({ data: {
    ownerId, propertyName: 'Fixture', propertyType: 'PG', address: '-', city: '-', state: '-', pincode: '000000',
  } });
  const room = async () => (await db.room.create({ data: {
    propertyId, roomNumber: randomUUID(), capacity, monthlyRent: 100,
  } })).roomId;
  const roomId = await room();
  const tenant = async () => {
    const { userId } = await db.user.create({ data: {
      fullName: 'Fixture', phone: randomUUID(), aadhaarHash: randomUUID(), aadhaarEncrypted: 'fixture',
    } });
    return { userId, propertyId, roomId };
  };
  return { ownerId, roomId, room, tenant };
}

function checkin(meta, rent = 100) {
  const { userId, propertyId, roomId, bedId } = meta;
  return repo.createStay({ userId, propertyId, roomId, bedId }, 100, meta, rent);
}

async function oneWinner(attempts, reason) {
  const results = await Promise.allSettled(attempts);
  const failures = results.filter((r) => r.status === 'rejected');
  assert.equal(failures.length, 1, String(failures.map((r) => r.reason)));
  assert.match(failures[0].reason.message, reason);
  return results.find((r) => r.status === 'fulfilled').value;
}

test('two check-ins competing for the last space', async () => {
  const { tenant, roomId } = await fixture();
  const [a, b] = await Promise.all([tenant(), tenant()]);
  await oneWinner([checkin(a), checkin(b)], /capacity/);
  assert.equal(await db.occupancy.count({ where: { roomId, isActive: true } }), 1);
});

test('one tenant cannot occupy two rooms', async () => {
  const { tenant, room } = await fixture();
  const a = await tenant();
  const b = { ...a, roomId: await room() };
  await oneWinner([checkin(a), checkin(b)], /active stay/);
  await assert.rejects(db.stay.create({ data: b }), { code: 'P2002' });
});

test('one bed cannot be allocated twice even with spare capacity', async () => {
  const { tenant, roomId } = await fixture(2);
  const { bedId } = await db.bed.create({ data: { roomId, bedLabel: 'A' } });
  const a = { ...await tenant(), bedId };
  const b = { ...await tenant(), bedId };
  await oneWinner([checkin(a), checkin(b)], /Bed is not available/);
});

test('a transfer cannot overfill a room or release the original space on failure', async () => {
  const { tenant, room, ownerId, roomId } = await fixture();
  const first = await checkin(await tenant());
  const target = await room();
  await checkin({ ...await tenant(), roomId: target });
  await assert.rejects(transfers.transfer(first.stayId, { roomId: target }, ownerId), /capacity/);
  const current = await db.occupancy.findUniqueOrThrow({ where: { stayId: first.stayId } });
  assert.equal(current.roomId, roomId);
  assert.equal(current.isActive, true);
});

test('a failed first charge rolls back the stay, occupancy and deposit', async () => {
  const { tenant } = await fixture();
  const meta = await tenant();
  await assert.rejects(checkin(meta, 1e15), /overflow|out of range/i);
  assert.equal(await db.stay.count({ where: { userId: meta.userId } }), 0);
  assert.equal(await db.occupancy.count({ where: { userId: meta.userId } }), 0);
  await checkin(meta);
});

test('a replaced QR cannot be used and activation succeeds only once', async () => {
  const { tenant } = await fixture();
  const meta = await tenant();
  const { stay } = await repo.reserveStay(meta, 0, [{ paymentType: 'OTHER', amount: 10 }]);
  await repo.attachCheckinQr(stay, 'old');
  const refreshed = await repo.reserveStay(meta, 0, [{ paymentType: 'OTHER', amount: 20 }]);
  await assert.rejects(repo.attachCheckinQr(stay, 'late'), /changed/);
  await assert.rejects(repo.activateReservedStay(stay.stayId, meta, 100, 'old'), /changed/);
  await repo.attachCheckinQr(refreshed.stay, 'new');
  const activate = () => repo.activateReservedStay(stay.stayId, meta, 100, 'new');
  await oneWinner([activate(), activate()], /active stay/);
  assert.equal(await db.payment.count({ where: { stayId: stay.stayId, paymentType: 'RENT' } }), 1);
});

test('concurrent receipts preserve both amounts and rent jobs create one next cycle', async () => {
  const { tenant, ownerId } = await fixture();
  const { stayId } = await checkin(await tenant());
  const { paymentId } = await db.payment.findFirstOrThrow({ where: { stayId } });
  const receive = (amountReceived) => payments.updatePayment(paymentId, { amountReceived }, ownerId);
  await Promise.all([receive(40), receive(60)]);
  const paid = await db.payment.findUniqueOrThrow({ where: { paymentId } });
  assert.equal(Number(paid.paidAmount), 100);
  assert.equal(paid.status, 'PAID');
  await assert.rejects(receive(1), /exceeds pending/);
  await Promise.all([scheduleRent(db, stayId), scheduleRent(db, stayId)]);
  assert.equal(await db.payment.count({ where: { stayId, status: 'PENDING' } }), 1);
});

test('checkout releases a bed and an old request cannot change the next stay', async () => {
  const { CheckoutService } = require('../dist/modules/stay/services/checkout.service');
  const checkout = new CheckoutService(repo, db, { log: async () => {} }, notifications, {
    handleCheckoutCompleted: async () => {},
  });
  const { tenant, roomId, ownerId } = await fixture();
  const { bedId } = await db.bed.create({ data: { roomId, bedLabel: 'A' } });
  const meta = { ...await tenant(), bedId };
  const first = await checkin(meta);
  const request = () => repo.requestCheckout(first.stayId);
  await oneWinner([request(), request()], /not active/);
  await checkout.completeCheckout(first.stayId, { rating: 5, comments: 'Fixture checkout' }, ownerId);
  const next = await checkin(meta);
  await assert.rejects(request(), /no longer current/);
  const current = await db.activeStayStatus.findUniqueOrThrow({ where: { userId: meta.userId } });
  assert.equal(current.currentStayId, next.stayId);
  assert.equal(current.checkoutStage, 'NONE');
});

test('duplicate payment confirmations emit one receipt and preserve the actual amount received', async () => {
  const { confirmReceipt } = require('../dist/modules/stay/confirm-receipt');
  const { tenant, ownerId } = await fixture();
  const meta = await tenant();
  const { stayId } = await checkin(meta);
  const initial = await db.payment.findFirstOrThrow({ where: { stayId } });
  await payments.updatePayment(initial.paymentId, { amountReceived: 40 }, ownerId);
  await assert.rejects(confirmReceipt(db, meta.userId, initial, 100, 'old'), /changed/);
  const partial = await db.payment.findUniqueOrThrow({ where: { paymentId: initial.paymentId } });
  const confirm = () => confirmReceipt(db, meta.userId, partial, 100, 'fixture');
  await Promise.all([confirm(), confirm()]);
  const receipts = await db.tenantInAppNotification.findMany({ where: { userId: meta.userId } });
  assert.equal(receipts.length, 1);
  assert.equal(receipts[0].payload.amount, 60);
});

test('a successful transfer frees the old space and updates the current room', async () => {
  const { tenant, room, roomId, ownerId } = await fixture();
  const meta = await tenant();
  const stay = await checkin(meta);
  const target = await room();
  await transfers.transfer(stay.stayId, { roomId: target }, ownerId);
  const current = await db.activeStayStatus.findUniqueOrThrow({ where: { userId: meta.userId } });
  assert.equal(current.currentRoomId, target);
  assert.equal(await db.occupancy.count({ where: { roomId, isActive: true } }), 0);
  await checkin(await tenant());
});
