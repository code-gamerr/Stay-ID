import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { AuthUser } from '../../../shared/types/auth-user';
import { CreateInvoiceDto, CreateRefundDto, CreateTokenDto } from '../dto/billing.dto';
import { BillingService } from '../services/billing.service';

@Controller('billing')
export class BillingController {
  constructor(private readonly billing: BillingService) {}

  @Get('invoices')
  @Permissions('property:manage')
  listInvoices(@Query('propertyId') propertyId: string | undefined, @CurrentUser() user: AuthUser) {
    return this.billing.listInvoices(user, propertyId);
  }

  @Post('invoices')
  @Permissions('property:manage')
  createInvoice(@Body() dto: CreateInvoiceDto, @CurrentUser() user: AuthUser) {
    return this.billing.createInvoice(dto, user);
  }

  @Get('tokens')
  @Permissions('property:manage')
  listTokens(@CurrentUser() user: AuthUser) {
    return this.billing.listTokens(user);
  }

  @Post('tokens')
  @Permissions('property:manage')
  createToken(@Body() dto: CreateTokenDto, @CurrentUser() user: AuthUser) {
    return this.billing.createToken(dto, user);
  }

  @Get('refunds')
  @Permissions('property:manage')
  listRefunds(@CurrentUser() user: AuthUser) {
    return this.billing.listRefunds(user);
  }

  @Post('refunds')
  @Permissions('property:manage')
  createRefund(@Body() dto: CreateRefundDto, @CurrentUser() user: AuthUser) {
    return this.billing.createRefund(dto, user);
  }
}
