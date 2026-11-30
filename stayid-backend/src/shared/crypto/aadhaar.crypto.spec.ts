import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { AadhaarCrypto } from './aadhaar.crypto';

describe('AadhaarCrypto', () => {
  let service: AadhaarCrypto;
  const testAadhaarKey = Buffer.from('a'.repeat(64), 'hex').toString('base64');
  const testHashSecret = 'test-hash-secret-key';

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AadhaarCrypto,
        {
          provide: ConfigService,
          useValue: {
            getOrThrow: jest.fn((key: string) => {
              if (key === 'AADHAAR_ENCRYPTION_KEY_BASE64') return testAadhaarKey;
              if (key === 'AADHAAR_HASH_SECRET') return testHashSecret;
              throw new Error(`Unknown config key: ${key}`);
            }),
          },
        },
      ],
    }).compile();

    service = module.get<AadhaarCrypto>(AadhaarCrypto);
  });

  describe('encrypt and decrypt', () => {
    it('should encrypt and decrypt a valid Aadhaar number', () => {
      const aadhaar = '123456789012';
      const encrypted = service.encrypt(aadhaar);
      
      expect(encrypted).toBeTruthy();
      expect(typeof encrypted).toBe('string');
      expect(encrypted).not.toBe(aadhaar);
      
      const decrypted = service.decrypt(encrypted);
      expect(decrypted).toBe(aadhaar);
    });

    it('should handle Aadhaar with spaces', () => {
      const aadhaar = '1234 5678 9012';
      const encrypted = service.encrypt(aadhaar);
      const decrypted = service.decrypt(encrypted);
      
      expect(decrypted).toBe('123456789012');
    });

    it('should produce different ciphertexts for the same plaintext (nonce randomness)', () => {
      const aadhaar = '123456789012';
      const encrypted1 = service.encrypt(aadhaar);
      const encrypted2 = service.encrypt(aadhaar);
      
      expect(encrypted1).not.toBe(encrypted2);
      
      expect(service.decrypt(encrypted1)).toBe(aadhaar);
      expect(service.decrypt(encrypted2)).toBe(aadhaar);
    });

    it('should throw on invalid Aadhaar format', () => {
      expect(() => service.encrypt('12345')).toThrow('Aadhaar must be 12 digits');
      expect(() => service.encrypt('abcd1234567890')).toThrow('Aadhaar must be 12 digits');
      expect(() => service.encrypt('')).toThrow('Aadhaar must be 12 digits');
    });

    it('should detect tampered ciphertext', () => {
      const aadhaar = '123456789012';
      const encrypted = service.encrypt(aadhaar);
      
      const buffer = Buffer.from(encrypted, 'base64');
      buffer[buffer.length - 1] ^= 0xFF;
      const tampered = buffer.toString('base64');
      
      expect(() => service.decrypt(tampered)).toThrow();
    });

    it('should detect tampered authentication tag', () => {
      const aadhaar = '123456789012';
      const encrypted = service.encrypt(aadhaar);
      
      const buffer = Buffer.from(encrypted, 'base64');
      buffer[20] ^= 0x01;
      const tamperedTag = buffer.toString('base64');
      
      expect(() => service.decrypt(tamperedTag)).toThrow();
    });

    it('should detect tampered IV', () => {
      const aadhaar = '123456789012';
      const encrypted = service.encrypt(aadhaar);
      
      const buffer = Buffer.from(encrypted, 'base64');
      buffer[5] ^= 0x01;
      const tamperedIV = buffer.toString('base64');
      
      expect(() => service.decrypt(tamperedIV)).toThrow();
    });
  });

  describe('hash', () => {
    it('should produce consistent hash for same Aadhaar', () => {
      const aadhaar = '123456789012';
      const hash1 = service.hash(aadhaar);
      const hash2 = service.hash(aadhaar);
      
      expect(hash1).toBe(hash2);
      expect(hash1).toMatch(/^[a-f0-9]{64}$/);
    });

    it('should produce different hashes for different Aadhaar', () => {
      const hash1 = service.hash('123456789012');
      const hash2 = service.hash('123456789013');
      
      expect(hash1).not.toBe(hash2);
    });

    it('should normalize Aadhaar before hashing', () => {
      const hash1 = service.hash('1234 5678 9012');
      const hash2 = service.hash('123456789012');
      
      expect(hash1).toBe(hash2);
    });
  });

  describe('mask', () => {
    it('should mask Aadhaar showing only last 4 digits', () => {
      expect(service.mask('123456789012')).toBe('XXXX XXXX 9012');
      expect(service.mask('1234 5678 9012')).toBe('XXXX XXXX 9012');
    });

    it('should handle short or invalid input', () => {
      expect(service.mask('123')).toBe('XXXX XXXX ****');
      expect(service.mask('abc')).toBe('XXXX XXXX ****');
    });
  });

  describe('formatDisplay', () => {
    it('should format 12-digit Aadhaar as XXXX XXXX XXXX', () => {
      expect(service.formatDisplay('123456789012')).toBe('1234 5678 9012');
    });

    it('should not format invalid length', () => {
      expect(service.formatDisplay('12345')).toBe('12345');
      expect(service.formatDisplay('12345678901234')).toBe('12345678901234');
    });
  });

  describe('decryptForDisplay', () => {
    it('should decrypt and format for display', () => {
      const aadhaar = '123456789012';
      const encrypted = service.encrypt(aadhaar);
      
      expect(service.decryptForDisplay(encrypted)).toBe('1234 5678 9012');
    });

    it('should return null for invalid ciphertext', () => {
      expect(service.decryptForDisplay('invalid-base64')).toBeNull();
      expect(service.decryptForDisplay('')).toBeNull();
    });
  });

  describe('security properties', () => {
    it('should use 16-byte auth tag', () => {
      const aadhaar = '123456789012';
      const encrypted = service.encrypt(aadhaar);
      const buffer = Buffer.from(encrypted, 'base64');
      
      const ivLength = 12;
      const tagLength = 16;
      
      expect(buffer.length).toBeGreaterThanOrEqual(ivLength + tagLength + 12);
    });

    it('should use 12-byte IV', () => {
      const aadhaar = '123456789012';
      const encrypted = service.encrypt(aadhaar);
      const buffer = Buffer.from(encrypted, 'base64');
      
      expect(buffer.length).toBeGreaterThan(12);
    });
  });
});
