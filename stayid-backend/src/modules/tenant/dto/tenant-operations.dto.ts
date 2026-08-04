import { IsEnum, IsOptional, IsString, IsUUID, MinLength } from 'class-validator';

export enum TenantSupportCategory {
  GENERAL = 'GENERAL',
  REPORT_PG = 'REPORT_PG',
  PAYMENT_DISPUTE = 'PAYMENT_DISPUTE',
  DEPOSIT_DISPUTE = 'DEPOSIT_DISPUTE',
  APPEAL = 'APPEAL',
}

export class TenantCreateSupportCaseDto {
  @IsEnum(TenantSupportCategory)
  category!: TenantSupportCategory;

  @IsString()
  @MinLength(3)
  title!: string;

  @IsString()
  @MinLength(10)
  description!: string;

  @IsOptional()
  @IsUUID()
  stayId?: string;

  @IsOptional()
  @IsUUID()
  propertyId?: string;
}

export class TenantCreateMaintenanceDto {
  @IsString()
  @MinLength(3)
  title!: string;

  @IsString()
  @MinLength(10)
  description!: string;
}
