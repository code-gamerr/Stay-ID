import { IsString, IsUUID } from 'class-validator';

export class TenantCreateComplaintDto {
  @IsUUID()
  categoryId!: string;

  @IsString()
  title!: string;

  @IsString()
  description!: string;
}
