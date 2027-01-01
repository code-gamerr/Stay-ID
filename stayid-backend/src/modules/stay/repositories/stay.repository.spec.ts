import { Prisma } from '@prisma/client';
import type { PrismaService } from '../../../database/prisma.service';
import { StayRepository } from './stay.repository';

const meta = { userId: 'tenant', roomId: 'room', propertyId: 'property', bedId: 'bed' };
const stay = { ...meta, stayId: 'stay', status: 'RESERVED', checkinAt: new Date('2024-01-31T21:00:00Z') };

function fixture() {
  const tx = {
    $queryRaw: jest.fn(),
    room: { findUnique: jest.fn().mockResolvedValue({ propertyId: meta.propertyId, capacity: 1, status: 'ACTIVE' }) },
    stay: { findFirst: jest.fn(), deleteMany: jest.fn(), updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      findUniqueOrThrow: jest.fn().mockResolvedValue({ ...stay, status: 'ACTIVE' }), create: jest.fn().mockResolvedValue(stay), findUnique: jest.fn().mockResolvedValue(stay),
      update: jest.fn().mockResolvedValue({ ...stay, status: 'ACTIVE' }) },
    payment: { createMany: jest.fn(), deleteMany: jest.fn(), findMany: jest.fn().mockResolvedValue([{ paymentId: 'qr', amount: 500 }]),
      update: jest.fn(), create: jest.fn() },
    deposit: { deleteMany: jest.fn(), create: jest.fn() },
    occupancy: { count: jest.fn().mockResolvedValue(0), create: jest.fn() },
    bed: { findUnique: jest.fn().mockResolvedValue({ roomId: meta.roomId, status: 'AVAILABLE' }), update: jest.fn() },
    activeStayStatus: { findUnique: jest.fn(), upsert: jest.fn() },
  };
  const prisma = { $transaction: jest.fn((run) => run(tx)) };
  const repo = new StayRepository(prisma as unknown as PrismaService);
  const create = (rent: number) => repo.createStay({} as Prisma.StayCreateInput, 500, meta, rent);
  return { tx, repo, create, prisma };
}

describe('stay activation', () => {
  it.each(['direct', 'reserved'])('records occupancy and first rent together for %s check-in', async (kind) => {
    const { tx, repo, create, prisma } = fixture();
    if (kind === 'direct') {
      await create(1200);
      expect(tx.deposit.create).toHaveBeenCalledWith({ data: { stayId: 'stay', amount: 500 } });
    } else {
      await repo.activateReservedStay('stay', meta, 1200, null);
      expect(tx.payment.update).toHaveBeenCalledWith({
        where: { paymentId: 'qr' }, data: expect.objectContaining({ status: 'PAID', paidAmount: 500 }),
      });
    }
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(tx.activeStayStatus.upsert).toHaveBeenCalledTimes(1);
    expect(tx.occupancy.create).toHaveBeenCalledTimes(1);
    expect(tx.bed.update).toHaveBeenCalledWith({ where: { bedId: 'bed' }, data: { status: 'OCCUPIED' } });
    expect(tx.payment.create).toHaveBeenCalledTimes(1);
    expect(tx.payment.create).toHaveBeenCalledWith({ data: {
      stayId: 'stay', amount: 1200, paidAmount: 0, paymentType: 'RENT',
      status: 'PENDING', dueAt: new Date('2024-02-29T12:00:00Z'),
    } });
  });

  it('skips the rent charge for zero rent', async () => {
    const { create, tx } = fixture();
    await create(0);
    expect(tx.payment.create).not.toHaveBeenCalled();
  });

  it('propagates payment failure out of the transaction callback', async () => {
    const { create, tx } = fixture();
    tx.payment.create.mockRejectedValue(new Error('payment failed'));
    await expect(create(1200)).rejects.toThrow('payment failed');
  });
});

it.each(['new', 'refresh'])('batches only positive charges for a %s reservation', async (kind) => {
  const { tx, repo } = fixture();
  const lines = [
    { paymentType: 'RENT', amount: 300, label: '  Rent  ' },
    { paymentType: 'OTHER', amount: 0 },
    { paymentType: 'OTHER', amount: 40 },
  ];
  if (kind === 'refresh') tx.stay.findFirst.mockResolvedValueOnce(null).mockResolvedValueOnce(stay);
  await repo.reserveStay(meta, 0, lines);
  if (kind === 'refresh') {
    expect(tx.payment.deleteMany).toHaveBeenCalledWith({ where: { stayId: 'stay' } });
  }
  expect(tx.deposit.create).not.toHaveBeenCalled();
  expect(tx.payment.createMany).toHaveBeenCalledTimes(1);
  expect(tx.payment.createMany).toHaveBeenCalledWith({ data: [
    { stayId: 'stay', amount: 300, paymentType: 'RENT', paidAmount: 0, status: 'PENDING', reference: 'Rent' },
    { stayId: 'stay', amount: 40, paymentType: 'OTHER', paidAmount: 0, status: 'PENDING', reference: null },
  ] });
});
