import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
  MinLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';

export class CheckinBreakdownLineDto {
  @IsString()
  paymentType!: string;

  @IsOptional()
  @IsString()
  label?: string;

  @IsNumber()
  @Min(0)
  amount!: number;
}

export class CheckinPaymentAdjustmentDto {
  @IsIn(['DISCOUNT', 'SURCHARGE'])
  type!: 'DISCOUNT' | 'SURCHARGE';

  @ValidateIf((o: CheckinPaymentAdjustmentDto) => o.type === 'DISCOUNT')
  @IsNumber()
  @Min(0.01)
  @Max(100)
  percent?: number;

  @ValidateIf((o: CheckinPaymentAdjustmentDto) => o.type === 'SURCHARGE')
  @IsNumber()
  @Min(0.01)
  amount?: number;

  @IsString()
  @MinLength(3)
  reason!: string;
}

export class CreateCheckinPaymentQrDto {
  @IsUUID()
  userId!: string;

  @IsUUID()
  propertyId!: string;

  @IsUUID()
  roomId!: string;

  @IsOptional()
  @IsUUID()
  bedId?: string;

  /** Used to schedule recurring rent after check-in (optional). */
  @IsOptional()
  @IsNumber()
  @Min(0)
  monthlyRent?: number;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CheckinBreakdownLineDto)
  breakdown!: CheckinBreakdownLineDto[];

  @IsOptional()
  @ValidateNested()
  @Type(() => CheckinPaymentAdjustmentDto)
  adjustment?: CheckinPaymentAdjustmentDto;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class ActivateCheckinDto {
  @IsOptional()
  @IsBoolean()
  manual?: boolean;
}
