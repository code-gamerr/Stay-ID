import { IsBoolean, IsInt, IsOptional, IsString, Min } from 'class-validator';

export class UpdateSubscriptionPlanDto {
  @IsOptional()
  @IsString()
  displayName?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  monthlyInr?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  annualDiscountPercent?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  maxProperties?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  maxBeds?: number;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
