/** Normalize Indian mobile numbers to the last 10 digits. */
export function normalizePhoneDigits(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length >= 10) return digits.slice(-10);
  return digits;
}

export function normalizePhoneForStorage(raw: string): string {
  return normalizePhoneDigits(raw);
}

export function phoneLookupVariants(raw: string): string[] {
  const last10 = normalizePhoneDigits(raw);
  if (!last10) return [];
  return [...new Set([raw.trim(), last10, `0${last10}`, `+91${last10}`, `91${last10}`])];
}
