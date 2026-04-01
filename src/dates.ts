/**
 * Format a date for a specific timezone and locale.
 * Defaults to "now" when no date is provided.
 *
 * @example formatDate("Asia/Jerusalem", "he-IL") // "30.3.2026, 14:05:30"
 * @example formatDate("Asia/Jerusalem", "he-IL", someDate)
 */
export function formatDate(tz: string, locale = "en-GB", date?: Date): string {
  return (date ?? new Date()).toLocaleString(locale, { timeZone: tz });
}

/**
 * Get today's date as an ISO string (YYYY-MM-DD) in the given timezone.
 * Falls back to UTC if no timezone is provided.
 */
export function todayISO(tz?: string): string {
  if (!tz) return new Date().toISOString().slice(0, 10);
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/**
 * Get the current time as HH:mm in the given timezone.
 */
export function timeHHMM(tz: string): string {
  return new Date().toLocaleTimeString("en-GB", {
    timeZone: tz,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

/**
 * Get both the calendar date (YYYY-MM-DD) and the hour (0-23)
 * for a given point in time in a specific timezone.
 *
 * Useful for scheduling daily summaries / actions by local hour.
 */
export function getZonedDateAndHour(
  tz: string,
  when: Date = new Date(),
): { dateKey: string; hour: number } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "numeric",
    hour12: false,
  }).formatToParts(when);

  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  const y = get("year");
  const m = get("month");
  const d = get("day");
  const hour = parseInt(get("hour"), 10);
  return { dateKey: `${y}-${m}-${d}`, hour: Number.isNaN(hour) ? 0 : hour };
}

export interface DateHelpers {
  now(): string;
  format(date: Date): string;
  todayISO(): string;
  timeHHMM(): string;
  getZonedDateAndHour(when?: Date): { dateKey: string; hour: number };
}

/**
 * Create timezone+locale-bound date helpers so each app doesn't need
 * to pass tz/locale on every call.
 *
 * @example
 * const il = createDateHelpers({ tz: "Asia/Jerusalem", locale: "he-IL" });
 * il.now() // "30.3.2026, 14:05:30"
 */
export function createDateHelpers(defaults: {
  tz: string;
  locale?: string;
}): DateHelpers {
  const { tz, locale = "en-GB" } = defaults;
  return {
    now: () => formatDate(tz, locale),
    format: (date: Date) => formatDate(tz, locale, date),
    todayISO: () => todayISO(tz),
    timeHHMM: () => timeHHMM(tz),
    getZonedDateAndHour: (when?: Date) => getZonedDateAndHour(tz, when),
  };
}
