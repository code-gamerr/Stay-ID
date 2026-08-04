import { BadRequestException } from '@nestjs/common';

/** Exact length for owner quick sign-in PINs. */
export const OWNER_PIN_LENGTH = 6;

const DENYLIST = new Set([
  '000000',
  '111111',
  '222222',
  '333333',
  '444444',
  '555555',
  '666666',
  '777777',
  '888888',
  '999999',
  '123456',
  '654321',
  '012345',
  '123123',
  '112233',
  '121212',
  '101010',
  '987654',
  '135790',
  '147258',
  '159357',
]);

export function isWeakOwnerPin(pin: string): boolean {
  if (!/^\d{6}$/.test(pin)) return true;
  if (DENYLIST.has(pin)) return true;
  if (/^(\d)\1{5}$/.test(pin)) return true;

  const digits = [...pin].map((c) => Number(c));
  const ascNoWrap = digits.every((d, i) => i === 0 || d === digits[i - 1]! + 1);
  const descNoWrap = digits.every((d, i) => i === 0 || d === digits[i - 1]! - 1);
  return ascNoWrap || descNoWrap;
}

/** Throws BadRequestException when PIN is too short/common. */
export function assertStrongOwnerPin(pin: string): void {
  if (!/^\d{6}$/.test(pin)) {
    throw new BadRequestException('PIN must be exactly 6 digits');
  }
  if (isWeakOwnerPin(pin)) {
    throw new BadRequestException('Choose a less predictable PIN (avoid repeats and sequences like 123456)');
  }
}
