import { IsEmail, IsOptional, IsString, Matches, MinLength } from 'class-validator';

export class CreateOwnerAccountDto {
  @IsString()
  @MinLength(2)
  fullName!: string;

  @IsString()
  @Matches(/^[0-9+\s-]{10,15}$/)
  phone!: string;

  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(8)
  password!: string;

  @IsOptional()
  @IsString()
  businessName?: string;

  @IsOptional()
  @IsString()
  gstNumber?: string;
}
