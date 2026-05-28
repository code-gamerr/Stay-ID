import { createHash, randomBytes } from 'crypto';

export function generateDeliveryToken(): string {
  return randomBytes(32).toString('base64url');
}

export function hashDeliveryToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}
