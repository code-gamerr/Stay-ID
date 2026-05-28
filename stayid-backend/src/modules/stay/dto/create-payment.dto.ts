import { IsDateString, IsNumber, IsOptional, IsString, IsUUID } from 'class-validator';

export class CreatePaymentDto {
  @IsUUID()
  stayId!: string;

  @IsNumber()
  amount!: number;

  @IsString()
  paymentType!: string;

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsDateString()
  dueAt?: string;

  @IsOptional()
  @IsString()
  reference?: string;
}
