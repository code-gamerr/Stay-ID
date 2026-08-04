import { IsBoolean, IsOptional } from 'class-validator';

export class PatchTenantVerificationDto {
  @IsOptional()
  @IsBoolean()
  aadhaarVerified?: boolean;

  @IsOptional()
  @IsBoolean()
  phoneVerified?: boolean;

  @IsOptional()
  @IsBoolean()
  emailVerified?: boolean;

  @IsOptional()
  @IsBoolean()
  documentVerified?: boolean;
}
