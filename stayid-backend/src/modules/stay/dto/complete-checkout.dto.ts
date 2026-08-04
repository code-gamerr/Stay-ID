import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsDateString,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class CompleteCheckoutDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  rating!: number;

  @IsString()
  @MinLength(10, { message: 'Feedback must be at least 10 characters' })
  comments!: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(8)
  @IsString({ each: true })
  tags?: string[];

  /** When the tenant left (ISO 8601). Defaults to server time if omitted. */
  @IsOptional()
  @IsDateString()
  checkout_at?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;

  /** Damage / deductions from deposit held for this stay (₹). */
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  deposit_deductions?: number;
}

export class SubmitOwnerFeedbackDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  rating!: number;

  @IsString()
  @MinLength(10, { message: 'Feedback must be at least 10 characters' })
  comments!: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(8)
  @IsString({ each: true })
  tags?: string[];
}
