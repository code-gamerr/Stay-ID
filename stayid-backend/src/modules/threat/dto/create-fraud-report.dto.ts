import { IsOptional, IsString, IsUUID } from 'class-validator';

export class CreateFraudReportDto {
  @IsUUID()
  reportedUserId!: string;

  @IsOptional()
  @IsUUID()
  propertyId?: string;

  @IsOptional()
  @IsUUID()
  stayId?: string;

  @IsString()
  category!: string;

  @IsString()
  description!: string;
}
