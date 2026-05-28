import { Matches } from 'class-validator';

export class AadhaarSearchDto {
  @Matches(/^[0-9 -]{12,16}$/)
  aadhaar!: string;
}
