import { IsBoolean, IsOptional, IsString } from 'class-validator';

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
}
