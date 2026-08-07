import { SignupBillingCycle, SignupPlan } from '@prisma/client';
import { Equals, IsBoolean, IsEmail, IsEnum, IsOptional, IsString, Matches, MinLength } from 'class-validator';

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

  /** Must be true — owner confirmed Terms of Service and Privacy Policy. */
  @IsBoolean()
  @Equals(true, { message: 'You must accept the Terms of Service and Privacy Policy to register' })
  acceptTermsAndPrivacy!: boolean;
}
