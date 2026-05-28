import { IsNumber, IsOptional, IsString, IsUUID } from 'class-validator';

export class CheckinDto {
  @IsUUID()
  userId!: string;

  @IsUUID()
  propertyId!: string;

  @IsUUID()
  roomId!: string;

  @IsOptional()
  @IsUUID()
  bedId?: string;

  @IsNumber()
  monthlyRent!: number;

  @IsNumber()
  depositAmount!: number;

  @IsOptional()
  @IsString()
  notes?: string;
}
