import { IsIn, IsOptional, IsString, IsUUID, MinLength } from 'class-validator';

export class CreateInvestigationDto {
  @IsUUID()
  fraudReportId!: string;

  @IsOptional()
  @IsUUID()
  assignedTo?: string;
}

export class UpdateInvestigationDto {
  @IsOptional()
  @IsIn(['OPEN', 'IN_PROGRESS', 'CLOSED'])
  status?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  findings?: string;

  @IsOptional()
  @IsUUID()
  assignedTo?: string;
}
