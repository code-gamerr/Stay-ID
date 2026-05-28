import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async ownerSummary(propertyId?: string, ownerId?: string) {
    const propertyFilter = propertyId ? { propertyId } : {};
    const properties = await this.prisma.property.findMany({
      where: { isActive: true, ...(ownerId ? { ownerId } : {}), ...propertyFilter },
      select: { propertyId: true },
    });
    const propertyIds = properties.map((p) => p.propertyId);
    if (propertyIds.length === 0) {
      return {
        totalTenants: 0,
        activeTenants: 0,
        vacantRooms: 0,
        pendingCheckins: 0,
        occupancyRate: 0,
        recentActivity: [] as { text: string; time: string }[],
        alerts: [] as { text: string; tone: string }[],
        recentPayments: [] as {
          tenant: string;
          amount: string;
          status: string;
        }[],
      };
    }

    const rooms = await this.prisma.room.findMany({
      where: { propertyId: { in: propertyIds }, status: 'ACTIVE' },
      select: { capacity: true },
    });
    const totalCapacity = rooms.reduce((s, r) => s + r.capacity, 0);
    const activeOccupants = await this.prisma.occupancy.count({
      where: { propertyId: { in: propertyIds }, isActive: true },
    });

    const activeStays = await this.prisma.stay.findMany({
      where: { propertyId: { in: propertyIds }, status: 'ACTIVE' },
      include: { user: { select: { fullName: true } } },
      orderBy: { checkinAt: 'desc' },
      take: 50,
    });

    const distinctTenantIds = new Set(activeStays.map((s) => s.userId));
    const currentTenantStays = await this.prisma.stay.groupBy({
      by: ['userId'],
      where: {
        propertyId: { in: propertyIds },
        status: { in: ['RESERVED', 'ACTIVE', 'CHECKOUT_PENDING'] },
      },
    });

    const pendingCheckins = await this.prisma.stay.count({
      where: { propertyId: { in: propertyIds }, status: 'RESERVED' },
    });

    const checkoutPending = await this.prisma.stay.count({
      where: {
        propertyId: { in: propertyIds },
        status: { in: ['CHECKOUT_PENDING', 'ACTIVE'] },
        checkoutStage: { not: 'NONE' },
      },
    });

    const overduePayments = await this.prisma.payment.count({
      where: {
        stay: { propertyId: { in: propertyIds } },
        status: 'OVERDUE',
      },
    });

    const pendingPayments = await this.prisma.payment.count({
      where: {
        stay: { propertyId: { in: propertyIds } },
        status: 'PENDING',
      },
    });

    const recentStays = await this.prisma.stay.findMany({
      where: { propertyId: { in: propertyIds } },
      include: { user: { select: { fullName: true } } },
      orderBy: { updatedAt: 'desc' },
      take: 8,
    });

    const recentPaymentsRows = await this.prisma.payment.findMany({
      where: { stay: { propertyId: { in: propertyIds } } },
      include: {
        stay: { include: { user: { select: { fullName: true } } } },
      },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });

    const occupancyRate =
      totalCapacity > 0 ? Math.round((activeOccupants / totalCapacity) * 100) : 0;

    const alerts: { text: string; tone: string }[] = [];
    if (pendingCheckins > 0) {
      alerts.push({
        text: `${pendingCheckins} pending check-in${pendingCheckins > 1 ? 's' : ''}`,
        tone: 'brand',
      });
    }
    if (overduePayments > 0) {
      alerts.push({
        text: `${overduePayments} rent overdue`,
        tone: 'danger',
      });
    }
    if (pendingPayments > 0) {
      alerts.push({
        text: `${pendingPayments} pending payment${pendingPayments > 1 ? 's' : ''}`,
        tone: 'warn',
      });
    }
    if (checkoutPending > 0) {
      alerts.push({
        text: `${checkoutPending} checkout in progress`,
        tone: 'brand',
      });
    }

    return {
      totalTenants: currentTenantStays.length,
      activeTenants: distinctTenantIds.size,
      vacantRooms: Math.max(0, totalCapacity - activeOccupants),
      pendingCheckins,
      occupancyRate,
      recentActivity: recentStays.map((s) => ({
        text: `${s.user.fullName} — ${s.status.replace(/_/g, ' ').toLowerCase()}`,
        time: s.updatedAt.toISOString(),
      })),
      alerts,
      recentPayments: recentPaymentsRows.map((p) => ({
        tenant: p.stay.user.fullName,
        amount: `₹${Number(p.amount).toLocaleString('en-IN')}`,
        status: p.status,
      })),
    };
  }

  async adminSummary() {
    const [totalUsers, totalProperties, openFraudCases, highRiskUsers] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.property.count({ where: { isActive: true } }),
      this.prisma.fraudReport.count({ where: { status: 'OPEN' } }),
      this.prisma.user.count({
        where: { fraudRiskLevel: { in: ['HIGH', 'CRITICAL'] } },
      }),
    ]);

    const recentAlerts = await this.prisma.fraudReport.findMany({
      orderBy: { createdAt: 'desc' },
      take: 5,
      include: { user: { select: { fullName: true } } },
    });

    return {
      totalUsers: String(totalUsers),
      totalProperties: String(totalProperties),
      openFraudCases,
      highRiskUsers,
      alerts: recentAlerts.map((r) => ({
        text: `Fraud report: ${r.user.fullName} (${r.category})`,
        time: r.createdAt.toISOString(),
        level: r.riskLevel === 'HIGH' || r.riskLevel === 'CRITICAL' ? 'danger' : 'warning',
      })),
    };
  }

  async ownerReports(params: {
    propertyId?: string;
    ownerId?: string;
    from?: string;
    to?: string;
  }) {
    const { propertyId, ownerId, from, to } = params;
    const periodFilter =
      from || to
        ? {
            gte: from ? new Date(from) : undefined,
            lte: to ? new Date(to) : undefined,
          }
        : undefined;

    const properties = await this.prisma.property.findMany({
      where: {
        isActive: true,
        ...(ownerId ? { ownerId } : {}),
        ...(propertyId ? { propertyId } : {}),
      },
      select: { propertyId: true, propertyName: true },
    });
    const propertyIds = properties.map((p) => p.propertyId);
    if (propertyIds.length === 0) {
      return {
        from,
        to,
        occupancyTrend: [],
        revenueByMonth: [],
        duesSummary: { overdueCount: 0, pendingCount: 0, overdueAmount: 0, pendingAmount: 0 },
        propertyBreakdown: [],
      };
    }

    const [payments, occupancies, overdueRows, pendingRows] = await Promise.all([
      this.prisma.payment.findMany({
        where: {
          stay: { propertyId: { in: propertyIds } },
          ...(periodFilter ? { createdAt: periodFilter } : {}),
        },
        include: { stay: { select: { propertyId: true } } },
      }),
      this.prisma.occupancy.findMany({
        where: {
          propertyId: { in: propertyIds },
          ...(periodFilter ? { createdAt: periodFilter } : {}),
        },
      }),
      this.prisma.payment.findMany({
        where: { stay: { propertyId: { in: propertyIds } }, status: 'OVERDUE' },
        select: { amount: true },
      }),
      this.prisma.payment.findMany({
        where: { stay: { propertyId: { in: propertyIds } }, status: 'PENDING' },
        select: { amount: true },
      }),
    ]);

    const revenueMap = new Map<string, number>();
    for (const payment of payments.filter((p) => p.status === 'PAID')) {
      const month = payment.createdAt.toISOString().slice(0, 7);
      revenueMap.set(month, (revenueMap.get(month) ?? 0) + Number(payment.amount));
    }
    const occupancyMap = new Map<string, number>();
    for (const row of occupancies) {
      const day = row.createdAt.toISOString().slice(0, 10);
      occupancyMap.set(day, (occupancyMap.get(day) ?? 0) + 1);
    }

    const propertyBreakdown = properties.map((property) => {
      const propertyPayments = payments.filter((p) => p.stay.propertyId === property.propertyId);
      const paid = propertyPayments
        .filter((p) => p.status === 'PAID')
        .reduce((sum, p) => sum + Number(p.amount), 0);
      const pending = propertyPayments
        .filter((p) => p.status !== 'PAID')
        .reduce((sum, p) => sum + Number(p.amount), 0);
      return {
        propertyId: property.propertyId,
        propertyName: property.propertyName,
        paidAmount: paid,
        pendingAmount: pending,
      };
    });

    return {
      from,
      to,
      occupancyTrend: Array.from(occupancyMap.entries())
        .map(([date, occupied]) => ({ date, occupied }))
        .sort((a, b) => a.date.localeCompare(b.date)),
      revenueByMonth: Array.from(revenueMap.entries())
        .map(([month, amount]) => ({ month, amount }))
        .sort((a, b) => a.month.localeCompare(b.month)),
      duesSummary: {
        overdueCount: overdueRows.length,
        pendingCount: pendingRows.length,
        overdueAmount: overdueRows.reduce((sum, r) => sum + Number(r.amount), 0),
        pendingAmount: pendingRows.reduce((sum, r) => sum + Number(r.amount), 0),
      },
      propertyBreakdown,
    };
  }
}
