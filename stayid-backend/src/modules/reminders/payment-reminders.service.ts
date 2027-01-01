import { openRentFilter, scheduleRent } from './schedule-rent';
import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../../database/prisma.service';
import { NotificationDispatchService } from '../../shared/notifications/notification-dispatch.service';
import {
  addSubscriptionPeriod,
  toDateKey,
} from '../../shared/rent-due-date';

const DEFAULT_RENT_BEFORE_DAYS = 3;
const DEFAULT_RENT_AFTER_DAYS = 1;
const SUBSCRIPTION_REMINDER_DAYS = [7, 3, 0] as const;

@Injectable()
export class PaymentRemindersService {
  private readonly logger = new Logger(PaymentRemindersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationDispatchService,
  ) {}

  /** Daily 08:00 Asia/Kolkata — generate rent rows, mark overdue, send in-app reminders. */
  @Cron('0 8 * * *', { timeZone: 'Asia/Kolkata' })
  async runDailyReminders() {
    this.logger.log('Running daily payment / subscription reminders');
    try {
      await this.backfillOwnerSubscriptionPeriods();
      await this.ensureUpcomingRentPayments();
      await this.markOverdueRent();
      await this.sendTenantRentReminders();
      await this.sendOwnerTenantRentDigests();
      await this.sendOwnerSubscriptionReminders();
    } catch (err) {
      this.logger.error(`Reminder job failed: ${(err as Error).message}`, (err as Error).stack);
    }
  }

  /** Fill period end for provisioned owners that predate this feature. */
  async backfillOwnerSubscriptionPeriods() {
    const owners = await this.prisma.owner.findMany({
      where: { subscriptionPeriodEnd: null },
      select: {
        ownerId: true,
        signups: {
          where: { status: 'PROVISIONED' },
          orderBy: { provisionedAt: 'desc' },
          take: 1,
          select: {
            plan: true,
            billingCycle: true,
            provisionedAt: true,
            paymentCompletedAt: true,
          },
        },
      },
    });

    for (const owner of owners) {
      const signup = owner.signups[0];
      if (!signup) continue;
      const start = signup.provisionedAt ?? signup.paymentCompletedAt ?? new Date();
      const cycle = signup.billingCycle === 'ANNUAL' ? 'ANNUAL' : 'MONTHLY';
      await this.prisma.owner.update({
        where: { ownerId: owner.ownerId },
        data: {
          subscriptionPlan: signup.plan,
          subscriptionBillingCycle: cycle,
          subscriptionPeriodStart: start,
          subscriptionPeriodEnd: addSubscriptionPeriod(start, cycle),
        },
      });
    }
  }

  async ensureUpcomingRentPayments() {
    const candidates = await this.prisma.stay.findMany({
      where: {
        status: 'ACTIVE',
        room: { monthlyRent: { gt: 0 } },
        payments: { none: openRentFilter },
      },
      select: { stayId: true },
    });
    for (const { stayId } of candidates) {
      await scheduleRent(this.prisma, stayId);
    }
  }

  async markOverdueRent() {
    const today = toDateKey(new Date());
    await this.prisma.payment.updateMany({
      where: {
        paymentType: 'RENT',
        status: { in: ['PENDING', 'PARTIAL'] },
        dueAt: { lt: new Date(`${today}T00:00:00.000Z`) },
      },
      data: { status: 'OVERDUE' },
    });
  }

  async sendTenantRentReminders() {
    const today = new Date();
    const todayKey = toDateKey(today);

    const payments = await this.prisma.payment.findMany({
      where: {
        paymentType: 'RENT',
        status: { in: ['PENDING', 'PARTIAL', 'OVERDUE'] },
        dueAt: { not: null },
      },
      include: {
        stay: {
          select: {
            stayId: true,
            userId: true,
            property: {
              select: {
                ownerId: true,
                propertyName: true,
                owner: {
                  select: {
                    reminderSettings: {
                      where: { propertyId: null },
                      take: 1,
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    for (const payment of payments) {
      if (!payment.dueAt) continue;
      const dueKey = toDateKey(payment.dueAt);
      const daysUntil = daysBetweenKeys(todayKey, dueKey);
      const settings = payment.stay.property.owner.reminderSettings[0];
      const before = settings?.rentBeforeDays ?? DEFAULT_RENT_BEFORE_DAYS;
      const after = settings?.rentAfterDays ?? DEFAULT_RENT_AFTER_DAYS;

      let phase: 'before' | 'due' | 'after' | null = null;
      if (daysUntil === before) phase = 'before';
      else if (daysUntil === 0) phase = 'due';
      else if (daysUntil === -after) phase = 'after';
      if (!phase) continue;

      const reminderKey = `rent:${payment.paymentId}:${phase}:${dueKey}`;
      const already = await this.notifications.hasReminder({
        audience: 'tenant',
        subjectId: payment.stay.userId,
        reminderKey,
      });
      if (already) continue;

      const amount = Number(payment.amount);
      const property = payment.stay.property.propertyName;
      const title =
        phase === 'before'
          ? 'Rent due soon'
          : phase === 'due'
            ? 'Rent due today'
            : 'Rent overdue';
      const body =
        phase === 'before'
          ? `₹${amount.toLocaleString('en-IN')} rent for ${property} is due on ${dueKey}.`
          : phase === 'due'
            ? `₹${amount.toLocaleString('en-IN')} rent for ${property} is due today.`
            : `₹${amount.toLocaleString('en-IN')} rent for ${property} was due on ${dueKey}. Please pay soon.`;

      await this.notifications.notifyTenant({
        userId: payment.stay.userId,
        title,
        body,
        payload: {
          kind: 'RENT_REMINDER',
          reminderKey,
          paymentId: payment.paymentId,
          stayId: payment.stay.stayId,
          dueAt: dueKey,
          phase,
        },
      });
    }
  }

  /** One digest per owner when any tenant rent hits a reminder day. */
  async sendOwnerTenantRentDigests() {
    const today = new Date();
    const todayKey = toDateKey(today);

    const payments = await this.prisma.payment.findMany({
      where: {
        paymentType: 'RENT',
        status: { in: ['PENDING', 'PARTIAL', 'OVERDUE'] },
        dueAt: { not: null },
      },
      include: {
        stay: {
          select: {
            userId: true,
            user: { select: { fullName: true } },
            property: {
              select: {
                ownerId: true,
                propertyName: true,
                owner: {
                  select: {
                    reminderSettings: {
                      where: { propertyId: null },
                      take: 1,
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    type Bucket = {
      ownerId: string;
      before: number;
      due: number;
      after: number;
      samples: string[];
    };
    const byOwner = new Map<string, Bucket>();

    for (const payment of payments) {
      if (!payment.dueAt) continue;
      const ownerId = payment.stay.property.ownerId;
      if (!(await this.notifications.shouldNotify(ownerId, 'payment'))) continue;

      const dueKey = toDateKey(payment.dueAt);
      const daysUntil = daysBetweenKeys(todayKey, dueKey);
      const settings = payment.stay.property.owner.reminderSettings[0];
      const before = settings?.rentBeforeDays ?? DEFAULT_RENT_BEFORE_DAYS;
      const after = settings?.rentAfterDays ?? DEFAULT_RENT_AFTER_DAYS;

      let phase: 'before' | 'due' | 'after' | null = null;
      if (daysUntil === before) phase = 'before';
      else if (daysUntil === 0) phase = 'due';
      else if (daysUntil === -after) phase = 'after';
      if (!phase) continue;

      const bucket =
        byOwner.get(ownerId) ??
        ({ ownerId, before: 0, due: 0, after: 0, samples: [] } satisfies Bucket);
      bucket[phase] += 1;
      if (bucket.samples.length < 3) {
        const name = payment.stay.user.fullName ?? 'Tenant';
        bucket.samples.push(`${name} · ${payment.stay.property.propertyName}`);
      }
      byOwner.set(ownerId, bucket);
    }

    for (const bucket of byOwner.values()) {
      const reminderKey = `owner-rent-digest:${todayKey}:b${bucket.before}-d${bucket.due}-a${bucket.after}`;
      const already = await this.notifications.hasReminder({
        audience: 'owner',
        subjectId: bucket.ownerId,
        reminderKey,
      });
      if (already) continue;

      const parts: string[] = [];
      if (bucket.before) parts.push(`${bucket.before} due soon`);
      if (bucket.due) parts.push(`${bucket.due} due today`);
      if (bucket.after) parts.push(`${bucket.after} overdue`);
      const body = `Tenant rent: ${parts.join(', ')}. ${bucket.samples.join('; ')}${
        bucket.before + bucket.due + bucket.after > bucket.samples.length ? '…' : ''
      }`;

      await this.notifications.notifyOwnerInApp({
        ownerId: bucket.ownerId,
        title: 'Tenant rent reminders',
        body,
        payload: {
          kind: 'TENANT_RENT_DIGEST',
          reminderKey,
          counts: {
            before: bucket.before,
            due: bucket.due,
            after: bucket.after,
          },
        },
      });
    }
  }

  async sendOwnerSubscriptionReminders() {
    const todayKey = toDateKey(new Date());
    const owners = await this.prisma.owner.findMany({
      where: { subscriptionPeriodEnd: { not: null } },
      select: {
        ownerId: true,
        subscriptionPlan: true,
        subscriptionBillingCycle: true,
        subscriptionPeriodEnd: true,
      },
    });

    for (const owner of owners) {
      if (!owner.subscriptionPeriodEnd) continue;
      const endKey = toDateKey(owner.subscriptionPeriodEnd);
      const daysUntil = daysBetweenKeys(todayKey, endKey);
      if (!SUBSCRIPTION_REMINDER_DAYS.includes(daysUntil as 0 | 3 | 7)) continue;

      const cycle = owner.subscriptionBillingCycle === 'ANNUAL' ? 'yearly' : 'monthly';
      const reminderKey = `owner-sub:${endKey}:d${daysUntil}`;
      const already = await this.notifications.hasReminder({
        audience: 'owner',
        subjectId: owner.ownerId,
        reminderKey,
      });
      if (already) continue;

      const plan = owner.subscriptionPlan ?? 'your';
      const title =
        daysUntil === 0
          ? 'Subscription renews today'
          : `Subscription renews in ${daysUntil} days`;
      const body = `Your ${plan} ${cycle} plan renews on ${endKey}. Renew to keep your dashboard active.`;

      await this.notifications.notifyOwnerInApp({
        ownerId: owner.ownerId,
        title,
        body,
        payload: {
          kind: 'SUBSCRIPTION_RENEWAL',
          reminderKey,
          periodEnd: endKey,
          billingCycle: owner.subscriptionBillingCycle,
          plan: owner.subscriptionPlan,
          daysUntil,
        },
      });
    }
  }
}

/** Whole days from `fromKey` to `toKey` (YYYY-MM-DD). Positive = toKey is in the future. */
function daysBetweenKeys(fromKey: string, toKey: string): number {
  const from = Date.parse(`${fromKey}T12:00:00.000Z`);
  const to = Date.parse(`${toKey}T12:00:00.000Z`);
  return Math.round((to - from) / 86_400_000);
}
