import { IsOptional, IsString, Length } from 'class-validator';

export class UpdatePropertyDto {
  @IsOptional()
  @IsString()
  propertyName?: string;

  @IsOptional()
  @IsString()
  propertyType?: 'PG' | 'HOSTEL' | 'FLAT' | 'CO_LIVING' | 'STUDENT_HOUSING';

  @IsOptional()
  @IsString()
  address?: string;

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsString()
  state?: string;

  @IsOptional()
  @Length(6, 6)
  pincode?: string;

  @IsOptional()
  @IsString()
  supportPhone?: string;
}
