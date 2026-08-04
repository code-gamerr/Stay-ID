import { IsArray, IsBoolean, IsOptional, IsString, IsUUID, MinLength } from 'class-validator';

export class UpdateSubOwnerDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  fullName?: string;

  @IsOptional()
  @IsString()
  @MinLength(8)
  password?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  navKeys?: string[];

  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  propertyIds?: string[];

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
