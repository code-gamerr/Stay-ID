import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createCipheriv, createDecipheriv, createHmac, randomBytes } from 'crypto';

@Injectable()
export class AadhaarCrypto {
  constructor(private readonly config: ConfigService) {}

  hash(aadhaar: string): string {
    const normalized = this.normalize(aadhaar);
    const secret = this.config.getOrThrow<string>('AADHAAR_HASH_SECRET');
    return createHmac('sha256', secret).update(normalized).digest('hex');
  }

  encrypt(aadhaar: string): string {
    const normalized = this.normalize(aadhaar);
    const key = this.getKey();
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', key, iv);
    const encrypted = Buffer.concat([cipher.update(normalized, 'utf8'), cipher.final()]);
    const tag = cipher.getAuthTag();
    return Buffer.concat([iv, tag, encrypted]).toString('base64');
  }

  private normalize(aadhaar: string): string {
    const digits = aadhaar.replace(/\D/g, '');
    if (!/^[0-9]{12}$/.test(digits)) throw new Error('Aadhaar must be 12 digits');
    return digits;
  }

  private getKey(): Buffer {
    const encoded = this.config.getOrThrow<string>('AADHAAR_ENCRYPTION_KEY_BASE64');
    const key = Buffer.from(encoded, 'base64');
    if (key.length !== 32) throw new Error('AADHAAR_ENCRYPTION_KEY_BASE64 must decode to 32 bytes');
    return key;
  }
}
