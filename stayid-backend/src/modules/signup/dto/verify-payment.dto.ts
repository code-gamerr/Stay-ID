import { IsOptional, IsString, IsUUID } from 'class-validator';

export class VerifyPaymentDto {
  @IsUUID()
  signupId!: string;

  @IsString()
  razorpayOrderId!: string;

  @IsString()
  razorpayPaymentId!: string;

  @IsString()
  razorpaySignature!: string;
}

export class MockPaymentDto {
  @IsUUID()
  signupId!: string;

  @IsOptional()
  @IsString()
  secret?: string;
}
