import { IsEnum, IsOptional, IsString } from 'class-validator';

export enum AdminSupportStatus {
  OPEN = 'OPEN',
  IN_REVIEW = 'IN_REVIEW',
  RESOLVED = 'RESOLVED',
  CLOSED = 'CLOSED',
}

export class AdminUpdateSupportCaseDto {
  @IsOptional()
  @IsEnum(AdminSupportStatus)
  status?: AdminSupportStatus;

  @IsOptional()
  @IsString()
  adminNotes?: string;
}
