import { IsOptional, IsString, IsUUID } from 'class-validator';

export class CreateComplaintDto {
  @IsUUID()
  propertyId!: string;

  @IsUUID()
  categoryId!: string;

  @IsString()
  title!: string;

  @IsString()
  description!: string;

  @IsOptional()
  @IsUUID()
  roomId?: string;

  @IsOptional()
  @IsUUID()
  stayId?: string;

  @IsOptional()
  @IsUUID()
  userId?: string;

  @IsOptional()
  @IsString()
  priority?: string;
}

export class UpdateComplaintStatusDto {
  @IsString()
  status!: string;

  @IsOptional()
  @IsString()
  message?: string;
}

export class CreateMaintenanceDto {
  @IsUUID()
  propertyId!: string;

  @IsString()
  title!: string;

  @IsString()
  description!: string;

  @IsOptional()
  @IsUUID()
  roomId?: string;

  @IsOptional()
  @IsUUID()
  stayId?: string;
}
