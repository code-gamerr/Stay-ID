import { IsNumber, IsOptional, IsString, IsUUID } from 'class-validator';

export class CreateRefundDto {
  @IsUUID()
  stayId!: string;

  @IsNumber()
  amount!: number;

  @IsOptional()
  @IsString()
  reason?: string;
}

export class CreateTokenDto {
  @IsUUID()
  stayId!: string;

  @IsNumber()
  amount!: number;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class CreateInvoiceDto {
  @IsUUID()
  stayId!: string;

  @IsNumber()
  amount!: number;

  @IsString()
  dueDate!: string;

  @IsOptional()
  @IsString()
  notes?: string;
}
