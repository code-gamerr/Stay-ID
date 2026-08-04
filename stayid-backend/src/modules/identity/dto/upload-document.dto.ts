import { IsIn, IsString, MaxLength, MinLength } from 'class-validator';

export class UploadDocumentDto {
  @IsIn(['AADHAAR', 'PAN', 'PROFILE_PHOTO', 'OTHER'])
  documentType!: 'AADHAAR' | 'PAN' | 'PROFILE_PHOTO' | 'OTHER';

  @IsString()
  @MinLength(1)
  @MaxLength(255)
  fileName!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(120)
  mimeType!: string;

  /** Base64 file payload (no data: prefix). */
  @IsString()
  @MinLength(32)
  dataBase64!: string;
}
