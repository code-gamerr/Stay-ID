import { IsString, Matches } from 'class-validator';

export class SetOwnerPinDto {
  @Matches(/^[0-9]{4,6}$/)
  pin!: string;

  @IsString()
  @Matches(/^[0-9]{4,6}$/)
  confirmPin!: string;
}
