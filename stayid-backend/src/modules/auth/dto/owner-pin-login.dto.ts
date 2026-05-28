import { IsEmail, IsString, Matches } from 'class-validator';

export class OwnerPinLoginDto {
  @IsEmail()
  email!: string;

  @Matches(/^[0-9]{4,6}$/)
  pin!: string;
}
