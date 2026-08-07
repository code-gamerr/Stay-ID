import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { effectivePaidAmount, pendingPaymentAmount } from '../../stay/payment-amounts';

function maskName(fullName: string) {
  const trimmed = fullName.trim();
  if (!trimmed) return 'Tenant';
  const parts = trimmed.split(/\s+/);
  if (parts.length === 1) {
    return parts[0].length <= 2 ? parts[0] : `${parts[0][0]}${'*'.repeat(Math.min(parts[0].length - 1, 4))}`;
  }
  return `${parts[0]} ${parts[parts.length - 1][0]}.`;
}

function formatInrShort(amount: number) {
  if (amount >= 100_000) return `₹${(amount / 100_000).toFixed(1)}L`;
  if (amount >= 1_000) return `₹${Math.round(amount / 1_000)}K`;
  return `₹${Math.round(amount)}`;
}

@Injectable()
export class PlatformPreviewService {
  constructor(private readonly prisma: PrismaService) {}

  async getPreview() {
    const [
      activeTenantCount,
      registeredTenantCount,
      propertyCount,
      ownerCount,
      rooms,
      activeOccupants,
      activeStays,
      properties,
      pendingPayments,
      collectedPayments,
      recentPaidPayments,
    ] = await Promise.all([
      this.prisma.stay.count({ where: { status: 'ACTIVE' } }),
      this.prisma.user.count({ where: { status: 'ACTIVE' } }),
      this.prisma.property.count({ where: { isActive: true, approvalStatus: 'APPROVED' } }),
      this.prisma.owner.count(),
      this.prisma.room.findMany({
        where: { status: 'ACTIVE', property: { isActive: true } },
        select: { propertyId: true, capacity: true },
      }),
      this.prisma.occupancy.count({ where: { isActive: true } }),
      this.prisma.stay.findMany({
        where: { status: 'ACTIVE' },
        include: {
          user: { select: { fullName: true, phone: true } },
          property: { select: { propertyName: true, city: true } },
          room: { select: { roomNumber: true } },
        },
        orderBy: { checkinAt: 'desc' },
        take: 8,
      }),
      this.prisma.property.findMany({
        where: { isActive: true, approvalStatus: 'APPROVED' },
        select: {
          propertyId: true,
          propertyName: true,
          city: true,
          rooms: { where: { status: 'ACTIVE' }, select: { capacity: true } },
        },
        orderBy: { propertyName: 'asc' },
        take: 6,
      }),
      this.prisma.payment.findMany({
        where: { status: { in: ['PENDING', 'PARTIAL', 'OVERDUE'] } },
        include: {
          stay: {
            include: {
              user: { select: { fullName: true } },
              room: { select: { roomNumber: true } },
            },
          },
        },
        orderBy: { dueAt: 'asc' },
        take: 50,
      }),
      this.prisma.payment.findMany({
        where: { status: { in: ['PAID', 'PARTIAL'] } },
        orderBy: { paidAt: 'desc' },
        take: 100,
      }),
      this.prisma.payment.findMany({
        where: { status: { in: ['PAID', 'PARTIAL'] }, paidAt: { not: null } },
        include: {
          stay: {
            include: {
              user: { select: { fullName: true } },
              property: { select: { propertyName: true } },
            },
          },
        },
        orderBy: { paidAt: 'desc' },
        take: 8,
      }),
    ]);

    const totalCapacity = rooms.reduce((sum, room) => sum + room.capacity, 0);
    const occupancyRate =
      totalCapacity > 0 ? Math.round((activeOccupants / totalCapacity) * 100) : 0;

    let rentDueInr = 0;
    for (const payment of pendingPayments) {
      rentDueInr += pendingPaymentAmount(payment);
    }

    let collectedInr = 0;
    let pendingCollectedInr = 0;
    for (const payment of collectedPayments) {
      const paid = effectivePaidAmount(payment);
      collectedInr += paid;
      if (payment.status !== 'PAID') pendingCollectedInr += pendingPaymentAmount(payment);
    }

    const propertyRows = await Promise.all(
      properties.map(async (property) => {
        const capacity = property.rooms.reduce((sum, room) => sum + room.capacity, 0);
        const occupied = await this.prisma.occupancy.count({
          where: { propertyId: property.propertyId, isActive: true },
        });
        const occupancy =
          capacity > 0 ? `${Math.round((occupied / capacity) * 100)}%` : '—';
        return {
          name: property.propertyName,
          city: property.city ?? '—',
          beds: capacity > 0 ? `${occupied}/${capacity}` : '—',
          occupancy,
        };
      }),
    );

    const topProperty = activeStays[0]?.property;
    const headerLabel = topProperty
      ? `${topProperty.propertyName}${topProperty.city ? ` · ${topProperty.city}` : ''}`
      : properties[0]
        ? `${properties[0].propertyName}${properties[0].city ? ` · ${properties[0].city}` : ''}`
        : 'nexStayIn platform';

    const overviewRows = pendingPayments.slice(0, 5).map((payment) => ({
      name: maskName(payment.stay.user.fullName),
      room: payment.stay.room?.roomNumber ?? '—',
      rent: `₹${Math.round(pendingPaymentAmount(payment)).toLocaleString('en-IN')}`,
      status: payment.status === 'OVERDUE' ? 'Overdue' : 'Due',
    }));

    if (!overviewRows.length && recentPaidPayments.length) {
      for (const payment of recentPaidPayments.slice(0, 3)) {
        overviewRows.push({
          name: maskName(payment.stay.user.fullName),
          room: '—',
          rent: `₹${Math.round(effectivePaidAmount(payment)).toLocaleString('en-IN')}`,
          status: 'Paid',
        });
      }
    }

    return {
      header_label: headerLabel,
      platform_stats: {
        active_tenants: activeTenantCount,
        registered_tenants: registeredTenantCount,
        properties: propertyCount,
        owners: ownerCount,
        occupancy_rate: occupancyRate,
        rent_due_inr: Math.round(rentDueInr),
        rent_due_label: formatInrShort(rentDueInr),
        collected_inr: Math.round(collectedInr),
        collected_label: formatInrShort(collectedInr),
        pending_inr: Math.round(pendingCollectedInr),
        pending_label: formatInrShort(pendingCollectedInr),
      },
      overview: {
        stats: [
          { label: 'Tenants', value: String(activeTenantCount) },
          { label: 'Occupancy', value: `${occupancyRate}%` },
          { label: 'Rent due', value: formatInrShort(rentDueInr) },
        ],
        rows: overviewRows,
        occupancy_percent: occupancyRate,
      },
      tenants: activeStays.map((stay) => ({
        name: maskName(stay.user.fullName),
        room: stay.room?.roomNumber ?? '—',
        phone: stay.user.phone ? `${stay.user.phone.slice(0, 2)}xxx x${stay.user.phone.slice(-3)}` : '—',
        since: stay.checkinAt
          ? stay.checkinAt.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })
          : '—',
      })),
      properties: propertyRows,
      payments: recentPaidPayments.map((payment) => ({
        tenant: maskName(payment.stay.user.fullName),
        type: payment.paymentType.replace(/_/g, ' '),
        amount: `₹${Math.round(effectivePaidAmount(payment)).toLocaleString('en-IN')}`,
        status: payment.status === 'PAID' ? 'Collected' : 'Partial',
      })),
      traction_cards: [
        {
          title: `${activeTenantCount} active tenants`,
          body: `Across ${propertyCount} approved ${propertyCount === 1 ? 'property' : 'properties'} on the platform today.`,
        },
        {
          title: `${ownerCount} PG owners`,
          body: `Managing check-ins, rent, and occupancy with nexStayIn${occupancyRate ? ` at ${occupancyRate}% average occupancy` : ''}.`,
        },
      ],
    };
  }
}
