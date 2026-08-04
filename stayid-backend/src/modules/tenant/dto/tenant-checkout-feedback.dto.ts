import { IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class TenantCheckoutFeedbackDto {
  @IsInt()
  @Min(1)
  @Max(10)
  overall_rating!: number;

  @IsInt()
  @Min(1)
  @Max(10)
  cleanliness_rating!: number;

  @IsInt()
  @Min(1)
  @Max(10)
  management_rating!: number;

  @IsInt()
  @Min(1)
  @Max(10)
  would_recommend_rating!: number;

  @IsOptional()
  @IsString()
  comments?: string;
}
