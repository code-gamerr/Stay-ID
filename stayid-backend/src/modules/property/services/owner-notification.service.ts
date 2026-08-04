import { Injectable, NotFoundException } from '@nestjs/common';
import { NotificationChannel } from '@prisma/client';
import { PrismaService } from '../../../database/prisma.service';

@Injectable()
export class OwnerNotificationService {
  constructor(private readonly prisma: PrismaService) {}

  async syncFromScheduled(ownerId: string) {
    const scheduled = await this.prisma.scheduledNotification.findMany({
      where: { ownerId, channel: NotificationChannel.IN_APP },
      orderBy: { scheduledAt: 'desc' },
      take: 100,
    });

    for (const row of scheduled) {
      const payload = (row.payload ?? {}) as Record<string, unknown>;
      const exists = await this.prisma.ownerInAppNotification.findFirst({
        where: {
          ownerId,
          payload: { path: ['scheduledId'], equals: row.scheduledId },
        },
      });
      if (exists) continue;

      await this.prisma.ownerInAppNotification.create({
        data: {
          ownerId,
          title: String(payload.title ?? 'Notification'),
          body: String(payload.body ?? ''),
          payload: { ...payload, scheduledId: row.scheduledId },
          createdAt: row.scheduledAt,
        },
      });
    }
  }

  async list(ownerId: string) {
    await this.syncFromScheduled(ownerId);
    const rows = await this.prisma.ownerInAppNotification.findMany({
      where: { ownerId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return rows.map((n) => ({
      notification_id: n.notificationId,
      title: n.title,
      body: n.body,
      payload: n.payload,
      read_at: n.readAt,
      created_at: n.createdAt,
    }));
  }

  async unreadCount(ownerId: string) {
    await this.syncFromScheduled(ownerId);
    const count = await this.prisma.ownerInAppNotification.count({
      where: { ownerId, readAt: null },
    });
    return { count };
  }

  async markRead(ownerId: string, notificationId: string) {
    const updated = await this.prisma.ownerInAppNotification.updateMany({
      where: { notificationId, ownerId },
      data: { readAt: new Date() },
    });
    if (!updated.count) throw new NotFoundException('Notification not found');
    return { ok: true };
  }

  async markAllRead(ownerId: string) {
    await this.prisma.ownerInAppNotification.updateMany({
      where: { ownerId, readAt: null },
      data: { readAt: new Date() },
    });
    return { ok: true };
  }
}
