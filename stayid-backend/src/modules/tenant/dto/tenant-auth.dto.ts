import { IsOptional, IsString, Length, Matches } from 'class-validator';

export class TenantOtpRequestDto {
  @IsString()
  phone!: string;
}

export class TenantOtpVerifyDto {
  @IsString()
  phone!: string;

  @Matches(/^[0-9]{6}$/)
  code!: string;

  @IsOptional()
  @Matches(/^[0-9]{4}$/)
  pin?: string;

  @IsOptional()
  @Matches(/^[0-9]{4}$/)
  confirmPin?: string;
}

export class TenantPinLoginDto {
  @IsString()
  phone!: string;

  @Matches(/^[0-9]{4}$/)
  pin!: string;
}

export class TenantDeviceVerificationCompleteDto {
  @IsString()
  phone!: string;

  @IsOptional()
  @Matches(/^[0-9]{4}$/)
  pin?: string;

  @IsString()
  verificationId!: string;
}

export class TenantInviteAcceptDto {
  @IsString()
  @Length(32, 128)
  token!: string;

  @Matches(/^[0-9]{4}$/)
  pin!: string;

  @Matches(/^[0-9]{4}$/)
  confirmPin!: string;
}

export class TenantSetPinDto {
  @Matches(/^[0-9]{4}$/)
  pin!: string;

  @Matches(/^[0-9]{4}$/)
  confirmPin!: string;
}

export class TenantCheckinAccessDto {
  @IsString()
  token!: string;
}
