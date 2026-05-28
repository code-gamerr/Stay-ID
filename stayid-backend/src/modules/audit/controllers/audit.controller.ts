import { Controller, Get, Query } from '@nestjs/common';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { PrismaService } from '../../../database/prisma.service';

@Controller('audit')
export class AuditController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('logs')
  @Permissions('audit:read')
  list(
    @Query('resourceType') resourceType?: string,
    @Query('limit') limit?: string,
  ) {
    return this.prisma.auditLog.findMany({
      where: resourceType ? { resourceType } : undefined,
      orderBy: { createdAt: 'desc' },
      take: Math.min(Number(limit) || 100, 200),
    });
  }

  @Get('access-logs')
  @Permissions('audit:read')
  accessLogs(@Query('limit') limit?: string) {
    return this.prisma.accessLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: Math.min(Number(limit) || 100, 200),
    });
  }
}
