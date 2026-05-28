import { Transform } from 'class-transformer';
import { IsDateString, IsEmail, IsIn, IsOptional, IsString, Matches } from 'class-validator';

const emptyToUndefined = ({ value }: { value: unknown }) =>
  value === '' || value === null ? undefined : value;

export class RegisterTenantDto {
  @Matches(/^[0-9 -]{12,16}$/)
  aadhaar!: string;

  @IsString()
  fullName!: string;

  @IsString()
  phone!: string;

  @IsOptional()
  @Transform(emptyToUndefined)
  @IsEmail()
  email?: string;

  @IsOptional()
  @Transform(emptyToUndefined)
  @IsDateString()
  dob?: string;

  @IsOptional()
  @Transform(emptyToUndefined)
  @IsIn(['MALE', 'FEMALE', 'OTHER'])
  gender?: 'MALE' | 'FEMALE' | 'OTHER';

  @IsOptional()
  @Transform(emptyToUndefined)
  @IsString()
  fatherName?: string;

  @IsOptional()
  @Transform(emptyToUndefined)
  @IsString()
  occupation?: string;

  @IsOptional()
  @Transform(emptyToUndefined)
  @IsString()
  addressLine1?: string;

  @IsOptional()
  @Transform(emptyToUndefined)
  @IsString()
  addressLine2?: string;

  @IsOptional()
  @Transform(emptyToUndefined)
  @IsString()
  city?: string;

  @IsOptional()
  @Transform(emptyToUndefined)
  @IsString()
  state?: string;

  @IsOptional()
  @Transform(emptyToUndefined)
  @Matches(/^[0-9]{6}$/)
  pincode?: string;

  @IsOptional()
  @Transform(emptyToUndefined)
  @IsString()
  emergencyName?: string;

  @IsOptional()
  @Transform(emptyToUndefined)
  @IsString()
  emergencyPhone?: string;
}
