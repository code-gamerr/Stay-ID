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

  decrypt(encryptedBase64: string): string {
    const buf = Buffer.from(encryptedBase64, 'base64');
    const iv = buf.subarray(0, 12);
    const tag = buf.subarray(12, 28);
    const encrypted = buf.subarray(28);
    const key = this.getKey();
    const decipher = createDecipheriv('aes-256-gcm', key, iv, { authTagLength: 16 });
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8');
  }

  mask(aadhaar: string): string {
    const digits = aadhaar.replace(/\D/g, '');
    if (digits.length < 4) return 'XXXX XXXX ****';
    return `XXXX XXXX ${digits.slice(-4)}`;
  }

  /** 12-digit Aadhaar grouped as XXXX XXXX XXXX for display. */
  formatDisplay(aadhaar: string): string {
    const digits = aadhaar.replace(/\D/g, '');
    if (digits.length !== 12) return digits;
    return `${digits.slice(0, 4)} ${digits.slice(4, 8)} ${digits.slice(8)}`;
  }

  decryptForDisplay(encryptedBase64: string): string | null {
    try {
      return this.formatDisplay(this.decrypt(encryptedBase64));
    } catch {
      return null;
    }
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
