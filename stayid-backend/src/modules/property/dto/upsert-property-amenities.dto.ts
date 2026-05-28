import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsOptional,
  IsString,
  IsUUID,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class PropertyAmenityInputDto {
  @IsUUID()
  amenityId!: string;

  @IsBoolean()
  isAvailable!: boolean;

  @IsOptional()
  @IsBoolean()
  isPaid?: boolean;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpsertPropertyAmenitiesDto {
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => PropertyAmenityInputDto)
  amenities!: PropertyAmenityInputDto[];
}
