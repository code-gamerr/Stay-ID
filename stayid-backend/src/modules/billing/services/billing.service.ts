import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { AuthUser, isAdmin } from '../../../shared/types/auth-user';
import { AuditService } from '../../../shared/audit/audit.service';
import { CreateInvoiceDto, CreateRefundDto, CreateTokenDto } from '../dto/billing.dto';

@Injectable()
export class BillingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  private async assertStay(stayId: string, user: AuthUser) {
    const stay = await this.prisma.stay.findUnique({
      where: { stayId },
      include: { property: { select: { ownerId: true, propertyId: true } } },
    });
    if (!stay) throw new BadRequestException('Stay not found');
    if (!isAdmin(user) && stay.property.ownerId !== user.ownerId) {
      throw new ForbiddenException('Stay not accessible');
    }
    return stay;
  }

  async listInvoices(user: AuthUser, propertyId?: string) {
    const ownerId = isAdmin(user) ? undefined : user.ownerId ?? undefined;
    return this.prisma.rentInvoice.findMany({
      where: {
        ...(ownerId ? { ownerId } : {}),
        ...(propertyId ? { propertyId } : {}),
      },
      orderBy: { dueDate: 'desc' },
      take: 100,
    });
  }

  async createInvoice(dto: CreateInvoiceDto, user: AuthUser) {
    const stay = await this.assertStay(dto.stayId, user);
    const invoiceNumber = `INV-${Date.now()}`;
    const dueDate = new Date(dto.dueDate);
    const invoice = await this.prisma.rentInvoice.create({
      data: {
        stayId: stay.stayId,
        ownerId: stay.property.ownerId,
        propertyId: stay.property.propertyId,
        invoiceNumber,
        periodStart: new Date(),
        periodEnd: dueDate,
        amount: dto.amount,
        dueDate,
        notes: dto.notes,
      },
    });
    await this.audit.log({
      actorAuthUserId: user.sub,
      action: 'billing.invoice.create',
      resourceType: 'rent_invoice',
      resourceId: invoice.invoiceId,
    });
    return invoice;
  }

  async listTokens(user: AuthUser) {
    const ownerId = user.ownerId;
    if (!ownerId && !isAdmin(user)) return [];
    return this.prisma.tokenAmount.findMany({
      where: ownerId
        ? { stay: { property: { ownerId } } }
        : undefined,
      include: { stay: { include: { user: { select: { fullName: true } } } } },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async createToken(dto: CreateTokenDto, user: AuthUser) {
    await this.assertStay(dto.stayId, user);
    return this.prisma.tokenAmount.create({
      data: {
        stayId: dto.stayId,
        amount: dto.amount,
        notes: dto.notes,
        status: 'HELD',
        collectedAt: new Date(),
      },
    });
  }

  async listRefunds(user: AuthUser) {
    const ownerId = user.ownerId;
    if (!ownerId && !isAdmin(user)) return [];
    return this.prisma.refund.findMany({
      where: ownerId ? { stay: { property: { ownerId } } } : undefined,
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async createRefund(dto: CreateRefundDto, user: AuthUser) {
    const stay = await this.assertStay(dto.stayId, user);
    const deposit = await this.prisma.deposit.findUnique({ where: { stayId: dto.stayId } });
    const refund = await this.prisma.refund.create({
      data: {
        stayId: dto.stayId,
        depositId: deposit?.depositId,
        amount: dto.amount,
        reason: dto.reason,
        status: 'PENDING',
      },
    });
    await this.audit.log({
      actorAuthUserId: user.sub,
      action: 'billing.refund.create',
      resourceType: 'refund',
      resourceId: refund.refundId,
    });
    return refund;
  }
}
