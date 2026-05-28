import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  log(input: {
    actorAuthUserId?: string;
    action: string;
    resourceType: string;
    resourceId?: string;
    beforeState?: unknown;
    afterState?: unknown;
    requestId?: string;
    ipAddress?: string;
  }) {
    return this.prisma.auditLog.create({
      data: {
        actorAuthUserId: input.actorAuthUserId,
        action: input.action,
        resourceType: input.resourceType,
        resourceId: input.resourceId,
        beforeState: input.beforeState as object | undefined,
        afterState: input.afterState as object | undefined,
        requestId: input.requestId,
        ipAddress: input.ipAddress,
      },
    });
  }
}
