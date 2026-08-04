import { IsOptional, IsUUID } from 'class-validator';

export class TransferStayDto {
  @IsUUID()
  roomId!: string;

  @IsOptional()
  @IsUUID()
  bedId?: string;
}
