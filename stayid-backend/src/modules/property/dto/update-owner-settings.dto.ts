import { Type } from 'class-transformer';
import { IsBoolean, IsInt, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';

export class UpdateOwnerSettingsDto {
  @IsOptional()
  @IsBoolean()
  notifyCheckin?: boolean;

  @IsOptional()
  @IsBoolean()
  notifyCheckout?: boolean;

  @IsOptional()
  @IsBoolean()
  notifyPaymentOverdue?: boolean;

  @IsOptional()
  @IsBoolean()
  notifyFraud?: boolean;

  @IsOptional()
  @IsString()
  timezone?: string;

  @IsOptional()
  @IsString()
  locale?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(28)
  rentSettlementCutoffDay?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  lateFeePercent?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  lateFeeFixed?: number;
}
