import { IsInt, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class CreateRoomDto {
  @IsString()
  roomNumber!: string;

  @IsOptional()
  @IsString()
  floor?: string;

  @IsInt()
  @Min(1)
  capacity!: number;

  @IsNumber()
  monthlyRent!: number;

  @IsNumber()
  depositAmount!: number;
}
