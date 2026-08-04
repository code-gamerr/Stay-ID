import { IsEmail, Matches } from 'class-validator';

export class OwnerPinLoginDto {
  @IsEmail()
  email!: string;

  /** Login accepts 6 digits only (legacy 4-digit PINs must use password once, then re-set). */
  @Matches(/^[0-9]{6}$/)
  pin!: string;
}
