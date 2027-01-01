/** Calendar helpers for rent due dates and subscription periods (local date math). */

/** Last calendar day of `year`/`month` (month is 0-based). */
export function lastDayOfMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate();
}

/**
 * Clamp billing day into the month (e.g. day 31 in February → 28/29).
 * Returns a Date at UTC noon to reduce TZ boundary issues for `@db.Date` fields.
 */
export function dateOnBillingDay(year: number, monthIndex: number, billingDay: number): Date {
  const day = Math.min(Math.max(1, billingDay), lastDayOfMonth(year, monthIndex));
  return new Date(Date.UTC(year, monthIndex, day, 12, 0, 0));
}

/** Day of month from check-in (1–31). */
export function billingDayFromCheckin(checkinAt: Date): number {
  return checkinAt.getUTCDate() || checkinAt.getDate();
}

/**
 * Next rent due from `from` using the same calendar day as check-in.
 * If that day already passed this month (or is today and `includeToday` is false), use next month.
 */
export function nextRentDueDate(
  checkinAt: Date,
  from: Date = new Date(),
  opts?: { includeToday?: boolean },
): Date {
  const billingDay = billingDayFromCheckin(checkinAt);
  const y = from.getUTCFullYear();
  const m = from.getUTCMonth();
  const candidate = dateOnBillingDay(y, m, billingDay);
  const fromDay = new Date(Date.UTC(y, m, from.getUTCDate(), 12, 0, 0));
  if (opts?.includeToday ? candidate >= fromDay : candidate > fromDay) {
    return candidate;
  }
  return dateOnBillingDay(y, m + 1, billingDay);
}

/** First rent due after check-in: same day next month (clamped). */
export function firstRentDueAfterCheckin(checkinAt: Date): Date {
  const billingDay = billingDayFromCheckin(checkinAt);
  const y = checkinAt.getUTCFullYear();
  const m = checkinAt.getUTCMonth();
  return dateOnBillingDay(y, m + 1, billingDay);
}

/** Next cycle after a known due date (same billing day). */
export function followingRentDue(checkinAt: Date, previousDue: Date): Date {
  const billingDay = billingDayFromCheckin(checkinAt);
  const y = previousDue.getUTCFullYear();
  const m = previousDue.getUTCMonth();
  return dateOnBillingDay(y, m + 1, billingDay);
}

export function addSubscriptionPeriod(
  from: Date,
  cycle: 'MONTHLY' | 'ANNUAL',
): Date {
  const d = new Date(from.getTime());
  if (cycle === 'ANNUAL') {
    d.setUTCFullYear(d.getUTCFullYear() + 1);
  } else {
    d.setUTCMonth(d.getUTCMonth() + 1);
  }
  return d;
}

/** YYYY-MM-DD in UTC for date columns / idempotency keys. */
export function toDateKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}
