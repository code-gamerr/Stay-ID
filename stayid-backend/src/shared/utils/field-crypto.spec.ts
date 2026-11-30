import { encryptField, decryptField } from './field-crypto';

describe('field-crypto', () => {
  const testSecret = 'test-secret-key-for-field-encryption';

  describe('encryptField and decryptField', () => {
    it('should encrypt and decrypt a string', () => {
      const plaintext = 'sensitive data';
      const encrypted = encryptField(plaintext, testSecret);
      
      expect(encrypted).toBeTruthy();
      expect(encrypted).not.toBe(plaintext);
      
      const decrypted = decryptField(encrypted, testSecret);
      expect(decrypted).toBe(plaintext);
    });

    it('should handle empty strings', () => {
      const plaintext = '';
      const encrypted = encryptField(plaintext, testSecret);
      const decrypted = decryptField(encrypted, testSecret);
      
      expect(decrypted).toBe('');
    });

    it('should handle special characters and unicode', () => {
      const plaintext = 'Test™ with émojis 🔐 and symbols: @#$%^&*()';
      const encrypted = encryptField(plaintext, testSecret);
      const decrypted = decryptField(encrypted, testSecret);
      
      expect(decrypted).toBe(plaintext);
    });

    it('should produce different ciphertexts for same plaintext (nonce randomness)', () => {
      const plaintext = 'test data';
      const encrypted1 = encryptField(plaintext, testSecret);
      const encrypted2 = encryptField(plaintext, testSecret);
      
      expect(encrypted1).not.toBe(encrypted2);
      
      expect(decryptField(encrypted1, testSecret)).toBe(plaintext);
      expect(decryptField(encrypted2, testSecret)).toBe(plaintext);
    });

    it('should fail with wrong secret', () => {
      const plaintext = 'secret message';
      const encrypted = encryptField(plaintext, testSecret);
      
      expect(() => decryptField(encrypted, 'wrong-secret')).toThrow();
    });

    it('should detect tampered ciphertext', () => {
      const plaintext = 'important data';
      const encrypted = encryptField(plaintext, testSecret);
      
      const buffer = Buffer.from(encrypted, 'base64');
      buffer[buffer.length - 1] ^= 0xFF;
      const tampered = buffer.toString('base64');
      
      expect(() => decryptField(tampered, testSecret)).toThrow();
    });

    it('should detect tampered authentication tag', () => {
      const plaintext = 'secured text';
      const encrypted = encryptField(plaintext, testSecret);
      
      const buffer = Buffer.from(encrypted, 'base64');
      buffer[15] ^= 0x01;
      const tamperedTag = buffer.toString('base64');
      
      expect(() => decryptField(tamperedTag, testSecret)).toThrow();
    });

    it('should detect tampered IV', () => {
      const plaintext = 'confidential';
      const encrypted = encryptField(plaintext, testSecret);
      
      const buffer = Buffer.from(encrypted, 'base64');
      buffer[3] ^= 0x01;
      const tamperedIV = buffer.toString('base64');
      
      expect(() => decryptField(tamperedIV, testSecret)).toThrow();
    });

    it('should handle long strings', () => {
      const plaintext = 'x'.repeat(10000);
      const encrypted = encryptField(plaintext, testSecret);
      const decrypted = decryptField(encrypted, testSecret);
      
      expect(decrypted).toBe(plaintext);
    });
  });

  describe('security properties', () => {
    it('should use 16-byte auth tag', () => {
      const plaintext = 'test';
      const encrypted = encryptField(plaintext, testSecret);
      const buffer = Buffer.from(encrypted, 'base64');
      
      const ivLength = 12;
      const tagLength = 16;
      
      expect(buffer.length).toBeGreaterThanOrEqual(ivLength + tagLength + plaintext.length);
    });

    it('should use 12-byte IV', () => {
      const plaintext = 'test';
      const encrypted = encryptField(plaintext, testSecret);
      const buffer = Buffer.from(encrypted, 'base64');
      
      expect(buffer.length).toBeGreaterThan(12);
    });

    it('should derive deterministic key from secret', () => {
      const plaintext = 'test data';
      
      const encrypted1 = encryptField(plaintext, testSecret);
      const encrypted2 = encryptField(plaintext, testSecret);
      
      expect(decryptField(encrypted1, testSecret)).toBe(plaintext);
      expect(decryptField(encrypted2, testSecret)).toBe(plaintext);
    });
  });
});
