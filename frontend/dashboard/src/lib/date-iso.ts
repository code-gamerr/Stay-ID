/** Local calendar date as YYYY-MM-DD (no timezone shift). */
export function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseIsoDate(iso: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  const date = new Date(y, m - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) return null;
  return date;
}

export function formatDisplayDate(iso: string): string {
  const d = parseIsoDate(iso);
  if (!d) return '';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function todayIso(): string {
  return toIsoDate(new Date());
}

export function compareIso(a: string, b: string): number {
  return a.localeCompare(b);
}

/** Keep date within optional min/max (YYYY-MM-DD). */
export function clampIsoDate(iso: string, min?: string, max?: string): string {
  let out = iso;
  if (max && compareIso(out, max) > 0) out = max;
  if (min && compareIso(out, min) < 0) out = min;
  return out;
}

export function isIsoInRange(iso: string, min?: string, max?: string): boolean {
  if (!iso) return false;
  if (min && compareIso(iso, min) < 0) return false;
  if (max && compareIso(iso, max) > 0) return false;
  return true;
}

/** 24-hour HH:mm in local timezone. */
export function nowTime24(): string {
  const n = new Date();
  return `${String(n.getHours()).padStart(2, '0')}:${String(n.getMinutes()).padStart(2, '0')}`;
}

export function formatTimeDisplay(time24: string): string {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time24.trim());
  if (!match) return time24;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h < 0 || h > 23 || m < 0 || m > 59) return time24;
  const am = h < 12;
  const h12 = h % 12 || 12;
  return `${h12}:${String(m).padStart(2, '0')} ${am ? 'AM' : 'PM'}`;
}

/** Combine local date + HH:mm → ISO string for API. */
export function combineLocalDateTime(dateIso: string, time24: string): string {
  const d = parseIsoDate(dateIso);
  const match = /^(\d{1,2}):(\d{2})$/.exec(time24.trim());
  if (!d || !match) return new Date().toISOString();
  const h = Number(match[1]);
  const min = Number(match[2]);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, min, 0, 0).toISOString();
}

export function clampTimeToNowIfToday(dateIso: string, time24: string, todayDateIso: string): string {
  if (dateIso !== todayDateIso) return time24;
  const now = nowTime24();
  return compareTime24(time24, now) > 0 ? now : time24;
}

export function compareTime24(a: string, b: string): number {
  return a.localeCompare(b);
}

export function formatDateTimeDisplay(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}
