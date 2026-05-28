import { IsEnum, IsOptional, IsString, IsUUID, Length } from 'class-validator';

export class CreatePropertyDto {
  @IsOptional()
  @IsUUID()
  ownerId?: string;

  @IsString()
  propertyName!: string;

  @IsEnum(['PG', 'HOSTEL', 'FLAT', 'CO_LIVING', 'STUDENT_HOUSING'])
  propertyType!: 'PG' | 'HOSTEL' | 'FLAT' | 'CO_LIVING' | 'STUDENT_HOUSING';

  @IsString()
  address!: string;

  @IsString()
  city!: string;

  @IsString()
  state!: string;

  @Length(6, 6)
  pincode!: string;
}
