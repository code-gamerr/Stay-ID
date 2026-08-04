import { IsBoolean, IsEnum, IsOptional } from 'class-validator';
import { PropertyApprovalStatus } from '@prisma/client';

export class UpdateAdminPropertyDto {
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsEnum(PropertyApprovalStatus)
  approvalStatus?: PropertyApprovalStatus;
}

export class CreateAdminPropertyDto {
  ownerId!: string;
  propertyName!: string;
  propertyType!: string;
  address!: string;
  city!: string;
  state!: string;
  pincode!: string;
}
