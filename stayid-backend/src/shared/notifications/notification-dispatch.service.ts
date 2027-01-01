import { Injectable, Logger } from '@nestjs/common';
import { AutomationTrigger, NotificationChannel, Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';

export type DispatchNotificationInput = {
  ownerId: string;
  trigger: AutomationTrigger;
  title: string;
  body: string;
  userId?: string;
  stayId?: string;
  payload?: Record<string, unknown>;
  channels?: NotificationChannel[];
};

@Injectable()
export class NotificationDispatchService {
  private readonly logger = new Logger(NotificationDispatchService.name);

  constructor(private readonly prisma: PrismaService) {}

  async shouldNotify(ownerId: string, kind: 'checkin' | 'checkout' | 'payment' | 'fraud'): Promise<boolean> {
    const settings = await this.prisma.ownerSettings.findUnique({ where: { ownerId } });
    if (!settings) return true;
    if (kind === 'checkin') return settings.notifyCheckin;
    if (kind === 'checkout') return settings.notifyCheckout;
    if (kind === 'payment') return settings.notifyPaymentOverdue;
    return settings.notifyFraud;
  }

  async notifyTenant(input: {
    userId: string;
    title: string;
    body: string;
    payload?: Record<string, unknown>;
  }) {
    try {
      await this.prisma.tenantInAppNotification.create({
        data: {
          userId: input.userId,
          title: input.title,
          body: input.body,
          payload: (input.payload ?? {}) as Prisma.InputJsonValue,
        },
      });
    } catch (err) {
      this.logger.warn(`Tenant notification failed: ${(err as Error).message}`);
    }
  }

  async notifyOwnerInApp(input: {
    ownerId: string;
    title: string;
    body: string;
    payload?: Record<string, unknown>;
  }) {
    try {
      await this.prisma.ownerInAppNotification.create({
        data: {
          ownerId: input.ownerId,
          title: input.title,
          body: input.body,
          payload: (input.payload ?? {}) as Prisma.InputJsonValue,
        },
      });
    } catch (err) {
      this.logger.warn(`Owner notification failed: ${(err as Error).message}`);
    }
  }

  async hasReminder(params: {
    audience: 'tenant' | 'owner';
    subjectId: string;
    reminderKey: string;
  }): Promise<boolean> {
    if (params.audience === 'tenant') {
      const row = await this.prisma.tenantInAppNotification.findFirst({
        where: {
          userId: params.subjectId,
          payload: { path: ['reminderKey'], equals: params.reminderKey },
        },
      });
      return Boolean(row);
    }
    const row = await this.prisma.ownerInAppNotification.findFirst({
      where: {
        ownerId: params.subjectId,
        payload: { path: ['reminderKey'], equals: params.reminderKey },
      },
    });
    return Boolean(row);
  }

  async dispatch(input: DispatchNotificationInput) {
    const channels = input.channels?.length ? input.channels : [NotificationChannel.IN_APP];
    const owner = await this.prisma.owner.findUnique({
      where: { ownerId: input.ownerId },
      select: { email: true, fullName: true },
    });
    const recipient = owner?.email ?? input.ownerId;

    for (const channel of channels) {
      try {
        const scheduled = await this.prisma.scheduledNotification.create({
          data: {
            ownerId: input.ownerId,
            userId: input.userId,
            stayId: input.stayId,
            channel,
            payload: {
              trigger: input.trigger,
              title: input.title,
              body: input.body,
              ...(input.payload ?? {}),
            },
            scheduledAt: new Date(),
            status: 'SENT',
            attempts: 1,
          },
        });
        if (channel === NotificationChannel.IN_APP) {
          await this.prisma.ownerInAppNotification.create({
            data: {
              ownerId: input.ownerId,
              title: input.title,
              body: input.body,
              payload: {
                trigger: input.trigger,
                ...(input.payload ?? {}),
                scheduledId: scheduled.scheduledId,
              },
            },
          });
        }
        await this.prisma.notificationLog.create({
          data: {
            scheduledId: scheduled.scheduledId,
            channel,
            recipient,
            status: 'SENT',
            providerRef: 'in-app',
          },
        });
      } catch (err) {
        this.logger.warn(`Notification dispatch failed: ${(err as Error).message}`);
      }
    }
  }
}
