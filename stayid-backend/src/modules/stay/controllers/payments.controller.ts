import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { AuthUser, isAdmin } from '../../../shared/types/auth-user';
import { StayQueryService } from '../services/stay-query.service';
import { CreatePaymentDto } from '../dto/create-payment.dto';
import { UpdatePaymentDto } from '../dto/update-payment.dto';

@Controller('payments')
export class PaymentsController {
  constructor(private readonly query: StayQueryService) {}

  @Get()
  @Permissions('property:manage')
  list(
    @Query('propertyId') propertyId: string | undefined,
    @Query('paidStatus') paidStatus: string | undefined,
    @CurrentUser() user: AuthUser,
  ) {
    const ownerId = isAdmin(user) ? undefined : user.ownerId ?? undefined;
    const status =
      paidStatus === 'paid' ||
      paidStatus === 'unpaid' ||
      paidStatus === 'partial' ||
      paidStatus === 'overdue'
        ? paidStatus
        : undefined;
    return this.query.listPayments(propertyId, ownerId, status);
  }

  @Post()
  @Permissions('property:manage')
  create(@Body() dto: CreatePaymentDto, @CurrentUser() user: AuthUser) {
    const ownerId = isAdmin(user) ? undefined : user.ownerId ?? undefined;
    return this.query.createPayment(dto, ownerId);
  }

  @Patch(':paymentId')
  @Permissions('property:manage')
  update(
    @Param('paymentId') paymentId: string,
    @Body() dto: UpdatePaymentDto,
    @CurrentUser() user: AuthUser,
  ) {
    const ownerId = isAdmin(user) ? undefined : user.ownerId ?? undefined;
    return this.query.updatePayment(paymentId, dto, ownerId);
  }
}
