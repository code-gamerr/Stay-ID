const STORAGE_KEY = 'stayid:owner-register-aadhaar';

/** In-memory only — never persist raw Aadhaar to sessionStorage/localStorage. */
let memoryDraft = '';

export function normalizeAadhaarInput(value: string): string {
  return value.replace(/\D/g, '').slice(0, 12);
}

export function readRegisterAadhaarSearch(): string {
  return memoryDraft ? normalizeAadhaarInput(memoryDraft) : '';
}

export function saveRegisterAadhaarSearch(aadhaar: string): void {
  memoryDraft = normalizeAadhaarInput(aadhaar);
  // Scrub legacy browser storage from older builds
  try {
    if (typeof sessionStorage !== 'undefined') sessionStorage.removeItem(STORAGE_KEY);
    if (typeof localStorage !== 'undefined') localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore quota / private mode */
  }
}

export function clearRegisterAadhaarSearch(): void {
  memoryDraft = '';
  try {
    if (typeof sessionStorage !== 'undefined') sessionStorage.removeItem(STORAGE_KEY);
    if (typeof localStorage !== 'undefined') localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

// One-time cleanup when the module loads in the browser
if (typeof window !== 'undefined') {
  clearRegisterAadhaarSearch();
}
