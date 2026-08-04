import { Injectable } from '@nestjs/common';
import { effectivePaidAmount, pendingPaymentAmount } from '../stay/payment-amounts';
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
        status: { in: ['PENDING', 'PARTIAL', 'OVERDUE'] },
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
      recentPayments: recentPaymentsRows.map((p) => {
        const pending = pendingPaymentAmount(p);
        const paid = effectivePaidAmount(p);
        const status =
          p.status === 'PAID'
            ? 'Paid'
            : p.status === 'PARTIAL'
              ? `Partial · ₹${pending.toLocaleString('en-IN')} due`
              : p.status;
        return {
          tenant: p.stay.user.fullName,
          amount: `₹${paid.toLocaleString('en-IN')} / ₹${Number(p.amount).toLocaleString('en-IN')}`,
          status,
        };
      }),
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

  async adminAnalytics() {
    const [
      totalStudents,
      totalProperties,
      activeProperties,
      inactiveProperties,
      pendingProperties,
      totalOwners,
      signups,
      revenueAgg,
    ] = await Promise.all([
      this.prisma.user.count({ where: { status: 'ACTIVE' } }),
      this.prisma.property.count(),
      this.prisma.property.count({ where: { isActive: true, approvalStatus: 'APPROVED' } }),
      this.prisma.property.count({ where: { isActive: false } }),
      this.prisma.property.count({ where: { approvalStatus: 'PENDING' } }),
      this.prisma.owner.count(),
      this.prisma.ownerSignup.groupBy({
        by: ['plan'],
        _count: { _all: true },
        where: { status: { in: ['PAID', 'PROVISIONED'] } },
      }),
      this.prisma.payment.aggregate({
        _sum: { paidAmount: true },
        where: { status: { in: ['PAID', 'PARTIAL'] } },
      }),
    ]);

    const paymentSummary = await this.paymentSummary({ adminScope: true, balance: 'all' });

    return {
      total_students: totalStudents,
      total_properties: totalProperties,
      active_properties: activeProperties,
      inactive_properties: inactiveProperties,
      pending_approval_properties: pendingProperties,
      total_owners: totalOwners,
      total_revenue: Number(revenueAgg._sum.paidAmount ?? 0),
      subscription_breakdown: signups.map((s) => ({
        plan: s.plan,
        count: s._count._all,
      })),
      payment_summary: paymentSummary.totals,
      properties_by_status: {
        active: activeProperties,
        suspended: inactiveProperties,
        pending_approval: pendingProperties,
      },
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
    for (const payment of payments) {
      const collected = effectivePaidAmount(payment);
      if (collected <= 0) continue;
      const month = payment.createdAt.toISOString().slice(0, 7);
      revenueMap.set(month, (revenueMap.get(month) ?? 0) + collected);
    }
    const occupancyMap = new Map<string, number>();
    for (const row of occupancies) {
      const day = row.createdAt.toISOString().slice(0, 10);
      occupancyMap.set(day, (occupancyMap.get(day) ?? 0) + 1);
    }

    const propertyBreakdown = properties.map((property) => {
      const propertyPayments = payments.filter((p) => p.stay.propertyId === property.propertyId);
      const paid = propertyPayments.reduce((sum, p) => sum + effectivePaidAmount(p), 0);
      const pending = propertyPayments.reduce((sum, p) => sum + pendingPaymentAmount(p), 0);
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

  async paymentSummary(params: {
    ownerId?: string;
    propertyId?: string;
    balance?: 'all' | 'with_due' | 'paid_up';
    adminScope?: boolean;
  }) {
    const { ownerId, propertyId, balance, adminScope } = params;

    const properties = await this.prisma.property.findMany({
      where: {
        isActive: true,
        ...(ownerId ? { ownerId } : {}),
        ...(propertyId ? { propertyId } : {}),
      },
      select: { propertyId: true, propertyName: true, ownerId: true },
    });
    const propertyIds = properties.map((p) => p.propertyId);
    if (propertyIds.length === 0) {
      return {
        generated_at: new Date().toISOString(),
        scope: adminScope ? 'platform' : 'owner',
        totals: {
          tenant_count: 0,
          with_balance_count: 0,
          total_pending: 0,
          total_collected: 0,
        },
        by_property: [],
        tenants: [],
      };
    }

    const payments = await this.prisma.payment.findMany({
      where: {
        stay: { propertyId: { in: propertyIds } },
        status: { not: 'WAIVED' },
      },
      include: {
        stay: {
          include: {
            user: { select: { userId: true, fullName: true, phone: true } },
            property: { select: { propertyId: true, propertyName: true } },
            room: { select: { roomNumber: true, monthlyRent: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const activeStays = await this.prisma.stay.findMany({
      where: {
        propertyId: { in: propertyIds },
        status: { in: ['ACTIVE', 'CHECKOUT_PENDING', 'RESERVED'] },
      },
      include: {
        property: { select: { propertyName: true } },
        room: { select: { roomNumber: true, monthlyRent: true } },
        user: { select: { userId: true, fullName: true, phone: true } },
      },
    });

    type TenantAcc = {
      user_id: string;
      full_name: string;
      phone: string;
      pending_amount: number;
      collected_amount: number;
      active_stay: {
        stay_id: string;
        property_id: string;
        property_name: string;
        room_number: string;
        status: string;
        monthly_rent: number;
      } | null;
    };

    const byUser = new Map<string, TenantAcc>();

    for (const stay of activeStays) {
      byUser.set(stay.userId, {
        user_id: stay.userId,
        full_name: stay.user.fullName,
        phone: stay.user.phone,
        pending_amount: 0,
        collected_amount: 0,
        active_stay: {
          stay_id: stay.stayId,
          property_id: stay.propertyId,
          property_name: stay.property.propertyName,
          room_number: stay.room.roomNumber,
          status: stay.status,
          monthly_rent: Number(stay.room.monthlyRent),
        },
      });
    }

    for (const p of payments) {
      const uid = p.stay.userId;
      let acc = byUser.get(uid);
      if (!acc) {
        acc = {
          user_id: uid,
          full_name: p.stay.user.fullName,
          phone: p.stay.user.phone,
          pending_amount: 0,
          collected_amount: 0,
          active_stay: null,
        };
        byUser.set(uid, acc);
      }
      acc.pending_amount += pendingPaymentAmount(p);
      acc.collected_amount += effectivePaidAmount(p);
    }

    const round = (n: number) => Math.round(n * 100) / 100;

    let tenants = [...byUser.values()].map((t) => ({
      user_id: t.user_id,
      full_name: t.full_name,
      phone: t.phone,
      pending_amount: round(t.pending_amount),
      collected_amount: round(t.collected_amount),
      has_active_stay: Boolean(t.active_stay),
      active_stay: t.active_stay,
      next_month_rent:
        t.active_stay && t.active_stay.monthly_rent > 0 ? t.active_stay.monthly_rent : null,
    }));

    if (balance === 'with_due') {
      tenants = tenants.filter((t) => t.pending_amount > 0.001);
    } else if (balance === 'paid_up') {
      tenants = tenants.filter((t) => t.pending_amount <= 0.001);
    }

    tenants.sort((a, b) => b.pending_amount - a.pending_amount || a.full_name.localeCompare(b.full_name));

    const byPropertyMap = new Map<
      string,
      { property_id: string; property_name: string; pending_amount: number; collected_amount: number }
    >();
    for (const prop of properties) {
      byPropertyMap.set(prop.propertyId, {
        property_id: prop.propertyId,
        property_name: prop.propertyName,
        pending_amount: 0,
        collected_amount: 0,
      });
    }
    for (const p of payments) {
      const pid = p.stay.propertyId;
      const row = byPropertyMap.get(pid);
      if (!row) continue;
      row.pending_amount += pendingPaymentAmount(p);
      row.collected_amount += effectivePaidAmount(p);
    }
    const by_property = [...byPropertyMap.values()].map((r) => ({
      ...r,
      pending_amount: round(r.pending_amount),
      collected_amount: round(r.collected_amount),
    }));

    const total_pending = round(tenants.reduce((s, t) => s + t.pending_amount, 0));
    const total_collected = round(by_property.reduce((s, p) => s + p.collected_amount, 0));

    return {
      generated_at: new Date().toISOString(),
      scope: adminScope ? 'platform' : 'owner',
      totals: {
        tenant_count: tenants.length,
        with_balance_count: tenants.filter((t) => t.pending_amount > 0).length,
        total_pending,
        total_collected,
      },
      by_property,
      tenants,
    };
  }

  async adminRiskMonitoring() {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const [
      highRiskCount,
      criticalCount,
      mediumCount,
      openFraudCases,
      inReviewFraudCases,
      riskEvents30d,
      fraudByRisk,
      fraudByStatus,
      highRiskUsers,
      recentRiskEvents,
      lowTrustReputations,
    ] = await Promise.all([
      this.prisma.user.count({ where: { fraudRiskLevel: 'HIGH' } }),
      this.prisma.user.count({ where: { fraudRiskLevel: 'CRITICAL' } }),
      this.prisma.user.count({ where: { fraudRiskLevel: 'MEDIUM' } }),
      this.prisma.fraudReport.count({ where: { status: 'OPEN' } }),
      this.prisma.fraudReport.count({ where: { status: 'IN_REVIEW' } }),
      this.prisma.riskEvent.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),
      this.prisma.fraudReport.groupBy({ by: ['riskLevel'], _count: { _all: true } }),
      this.prisma.fraudReport.groupBy({ by: ['status'], _count: { _all: true } }),
      this.prisma.user.findMany({
        where: { fraudRiskLevel: { in: ['HIGH', 'CRITICAL', 'MEDIUM'] } },
        orderBy: [{ fraudRiskLevel: 'desc' }, { latestFraudReportAt: 'desc' }],
        take: 25,
        include: {
          reputation: true,
          activeStayStatus: true,
        },
      }),
      this.prisma.riskEvent.findMany({
        orderBy: { createdAt: 'desc' },
        take: 30,
      }),
      this.prisma.userReputation.findMany({
        where: { trustScore: { lt: 45 } },
        orderBy: { trustScore: 'asc' },
        take: 20,
        include: {
          user: {
            select: {
              userId: true,
              fullName: true,
              fraudRiskLevel: true,
              fraudReportCount: true,
            },
          },
        },
      }),
    ]);

    const propertyIds = [
      ...new Set(
        highRiskUsers
          .map((u) => u.activeStayStatus?.currentPropertyId)
          .filter((id): id is string => Boolean(id)),
      ),
    ];
    const riskEventUserIds = [...new Set(recentRiskEvents.map((e) => e.userId))];

    const [properties, riskEventUsers] = await Promise.all([
      propertyIds.length
        ? this.prisma.property.findMany({
            where: { propertyId: { in: propertyIds } },
            select: { propertyId: true, propertyName: true },
          })
        : Promise.resolve([]),
      riskEventUserIds.length
        ? this.prisma.user.findMany({
            where: { userId: { in: riskEventUserIds } },
            select: { userId: true, fullName: true },
          })
        : Promise.resolve([]),
    ]);

    const propertyById = new Map(properties.map((p) => [p.propertyId, p.propertyName]));
    const userNameById = new Map(riskEventUsers.map((u) => [u.userId, u.fullName]));

    return {
      summary: {
        high_risk_users: highRiskCount + criticalCount,
        critical_users: criticalCount,
        medium_risk_users: mediumCount,
        open_fraud_cases: openFraudCases,
        in_review_fraud_cases: inReviewFraudCases,
        risk_events_30d: riskEvents30d,
        low_trust_users: lowTrustReputations.length,
      },
      fraud_by_risk: fraudByRisk.map((row) => ({
        risk_level: row.riskLevel,
        count: row._count._all,
      })),
      fraud_by_status: fraudByStatus.map((row) => ({
        status: row.status,
        count: row._count._all,
      })),
      high_risk_users: highRiskUsers.map((u) => ({
        user_id: u.userId,
        full_name: u.fullName,
        fraud_risk_level: u.fraudRiskLevel,
        fraud_report_count: u.fraudReportCount,
        trust_score: u.reputation ? Number(u.reputation.trustScore) : null,
        active_stay: u.activeStayStatus?.activeStay ?? false,
        property_name: u.activeStayStatus?.currentPropertyId
          ? propertyById.get(u.activeStayStatus.currentPropertyId) ?? null
          : null,
        latest_fraud_report_at: u.latestFraudReportAt?.toISOString() ?? null,
      })),
      recent_risk_events: recentRiskEvents.map((e) => ({
        risk_event_id: e.riskEventId,
        user_id: e.userId,
        tenant_name: userNameById.get(e.userId) ?? null,
        source: e.source,
        risk_level: e.riskLevel,
        reason: e.reason,
        created_at: e.createdAt.toISOString(),
      })),
      reputation_alerts: lowTrustReputations.map((r) => ({
        user_id: r.userId,
        full_name: r.user.fullName,
        fraud_risk_level: r.user.fraudRiskLevel,
        trust_score: Number(r.trustScore),
        fraud_report_count: r.user.fraudReportCount,
        recalculated_at: r.recalculatedAt.toISOString(),
      })),
    };
  }

  async adminThreatMonitoring() {
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const [
      openFraudCases,
      inReviewFraudCases,
      openInvestigations,
      riskEvents7d,
      escalations7d,
      riskEventsBySource,
      repeatOffenders,
      openReports,
      recentRiskEvents,
      recentEscalations,
      activeInvestigations,
    ] = await Promise.all([
      this.prisma.fraudReport.count({ where: { status: 'OPEN' } }),
      this.prisma.fraudReport.count({ where: { status: 'IN_REVIEW' } }),
      this.prisma.investigation.count({ where: { status: 'OPEN' } }),
      this.prisma.riskEvent.count({ where: { createdAt: { gte: sevenDaysAgo } } }),
      this.prisma.escalationLog.count({ where: { escalatedAt: { gte: sevenDaysAgo } } }),
      this.prisma.riskEvent.groupBy({
        by: ['source'],
        where: { createdAt: { gte: sevenDaysAgo } },
        _count: { _all: true },
      }),
      this.prisma.user.findMany({
        where: { fraudReportCount: { gte: 2 } },
        orderBy: [{ fraudReportCount: 'desc' }, { latestFraudReportAt: 'desc' }],
        take: 15,
        select: {
          userId: true,
          fullName: true,
          fraudReportCount: true,
          fraudRiskLevel: true,
          latestFraudReportAt: true,
        },
      }),
      this.prisma.fraudReport.findMany({
        where: { status: { in: ['OPEN', 'IN_REVIEW'] } },
        orderBy: { createdAt: 'desc' },
        take: 20,
        include: { user: { select: { fullName: true, userId: true } } },
      }),
      this.prisma.riskEvent.findMany({
        orderBy: { createdAt: 'desc' },
        take: 30,
      }),
      this.prisma.escalationLog.findMany({
        orderBy: { escalatedAt: 'desc' },
        take: 15,
        include: {
          complaint: {
            select: {
              complaintId: true,
              title: true,
              status: true,
              priority: true,
              propertyId: true,
            },
          },
        },
      }),
      this.prisma.investigation.findMany({
        where: { status: 'OPEN' },
        orderBy: { openedAt: 'desc' },
        take: 20,
        include: {
          fraudReport: {
            include: { user: { select: { fullName: true, userId: true } } },
          },
        },
      }),
    ]);

    const riskEventUserIds = [...new Set(recentRiskEvents.map((e) => e.userId))];
    const propertyIds = [
      ...new Set(
        recentEscalations
          .map((e) => e.complaint.propertyId)
          .filter((id): id is string => Boolean(id)),
      ),
    ];

    const [riskEventUsers, properties] = await Promise.all([
      riskEventUserIds.length
        ? this.prisma.user.findMany({
            where: { userId: { in: riskEventUserIds } },
            select: { userId: true, fullName: true },
          })
        : Promise.resolve([]),
      propertyIds.length
        ? this.prisma.property.findMany({
            where: { propertyId: { in: propertyIds } },
            select: { propertyId: true, propertyName: true },
          })
        : Promise.resolve([]),
    ]);

    const userNameById = new Map(riskEventUsers.map((u) => [u.userId, u.fullName]));
    const propertyById = new Map(properties.map((p) => [p.propertyId, p.propertyName]));

    return {
      summary: {
        open_fraud_cases: openFraudCases,
        in_review_fraud_cases: inReviewFraudCases,
        open_investigations: openInvestigations,
        risk_events_7d: riskEvents7d,
        escalations_7d: escalations7d,
        repeat_offenders: repeatOffenders.length,
      },
      risk_events_by_source: riskEventsBySource.map((row) => ({
        source: row.source,
        count: row._count._all,
      })),
      open_fraud_reports: openReports.map((r) => ({
        fraud_report_id: r.fraudReportId,
        reported_user_id: r.reportedUserId,
        tenant_name: r.user.fullName,
        category: r.category,
        description: r.description,
        risk_level: r.riskLevel,
        status: r.status,
        created_at: r.createdAt.toISOString(),
      })),
      recent_risk_events: recentRiskEvents.map((e) => ({
        risk_event_id: e.riskEventId,
        user_id: e.userId,
        tenant_name: userNameById.get(e.userId) ?? null,
        source: e.source,
        risk_level: e.riskLevel,
        reason: e.reason,
        created_at: e.createdAt.toISOString(),
      })),
      recent_escalations: recentEscalations.map((e) => ({
        escalation_id: e.escalationId,
        complaint_id: e.complaintId,
        complaint_title: e.complaint.title,
        complaint_status: e.complaint.status,
        complaint_priority: e.complaint.priority,
        property_name: propertyById.get(e.complaint.propertyId) ?? null,
        level: e.level,
        reason: e.reason,
        escalated_at: e.escalatedAt.toISOString(),
      })),
      active_investigations: activeInvestigations.map((i) => ({
        investigation_id: i.investigationId,
        fraud_report_id: i.fraudReportId,
        tenant_name: i.fraudReport.user.fullName,
        category: i.fraudReport.category,
        risk_level: i.fraudReport.riskLevel,
        status: i.status,
        opened_at: i.openedAt.toISOString(),
      })),
      repeat_offenders: repeatOffenders.map((u) => ({
        user_id: u.userId,
        full_name: u.fullName,
        fraud_report_count: u.fraudReportCount,
        fraud_risk_level: u.fraudRiskLevel,
        latest_fraud_report_at: u.latestFraudReportAt?.toISOString() ?? null,
      })),
    };
  }
}
