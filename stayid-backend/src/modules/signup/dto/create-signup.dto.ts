import { SignupBillingCycle, SignupPlan } from '@prisma/client';
import { IsEmail, IsEnum, IsOptional, IsString, Matches, MinLength } from 'class-validator';

export class CreateSignupDto {
  @IsEnum(SignupPlan)
  plan!: SignupPlan;

  @IsEnum(SignupBillingCycle)
  billingCycle!: SignupBillingCycle;

  @IsString()
  @MinLength(2)
  fullName!: string;

  @IsString()
  @Matches(/^[0-9+\s-]{10,15}$/)
  phone!: string;

  @IsEmail()
  email!: string;

  @IsOptional()
  @IsString()
  businessName?: string;
}
