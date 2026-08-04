import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { AuthUser, isAdmin } from '../../../shared/types/auth-user';

@Injectable()
export class AutomationService {
  constructor(private readonly prisma: PrismaService) {}

  private ownerId(user: AuthUser) {
    if (isAdmin(user)) throw new BadRequestException('Owner context required');
    if (!user.ownerId) throw new ForbiddenException('Owner account required');
    return user.ownerId;
  }

  listRules(user: AuthUser) {
    return this.prisma.automationRule.findMany({
      where: { ownerId: this.ownerId(user) },
      orderBy: { updatedAt: 'desc' },
    });
  }

  createRule(body: Record<string, unknown>, user: AuthUser) {
    const ownerId = this.ownerId(user);
    return this.prisma.automationRule.create({
      data: {
        ownerId,
        name: String(body.name ?? 'Reminder rule'),
        trigger: (body.trigger as never) ?? 'RENT_DUE_BEFORE',
        channels: (body.channels as never) ?? ['EMAIL'],
        offsetDays: Number(body.offsetDays ?? 3),
        isActive: body.isActive !== false,
        config: (body.config as object) ?? {},
      },
    });
  }

  updateRule(ruleId: string, body: Record<string, unknown>, user: AuthUser) {
    const ownerId = this.ownerId(user);
    return this.prisma.automationRule.update({
      where: { ruleId, ownerId },
      data: {
        ...(body.name ? { name: String(body.name) } : {}),
        ...(body.isActive !== undefined ? { isActive: Boolean(body.isActive) } : {}),
        ...(body.offsetDays !== undefined ? { offsetDays: Number(body.offsetDays) } : {}),
      },
    });
  }

  listScheduled(user: AuthUser) {
    return this.prisma.scheduledNotification.findMany({
      where: { ownerId: this.ownerId(user) },
      orderBy: { scheduledAt: 'desc' },
      take: 50,
    });
  }

  listLogs(_user: AuthUser) {
    return this.prisma.notificationLog.findMany({
      orderBy: { sentAt: 'desc' },
      take: 50,
    });
  }
}
