// Lightweight "YYYY-MM-DD" date helpers for the calendar grid. Kept dependency
// free and timezone-safe by treating dates as UTC days.

export function ymd(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function parse(date: string): Date {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function addDays(date: string, n: number): string {
  const d = parse(date);
  d.setUTCDate(d.getUTCDate() + n);
  return ymd(d);
}

export function addMonths(date: string, n: number): string {
  const d = parse(date);
  d.setUTCMonth(d.getUTCMonth() + n);
  return ymd(d);
}

export function startOfWeek(date: string): string {
  // Week starts on Sunday to match Outlook's default month grid.
  const d = parse(date);
  return addDays(date, -d.getUTCDay());
}

export function startOfMonth(date: string): string {
  const d = parse(date);
  d.setUTCDate(1);
  return ymd(d);
}

export function endOfMonth(date: string): string {
  const d = parse(date);
  d.setUTCMonth(d.getUTCMonth() + 1, 0);
  return ymd(d);
}

export function weekdayOf(date: string): number {
  return parse(date).getUTCDay();
}

export function isToday(date: string): boolean {
  return date === ymd(new Date());
}

export function sameMonth(a: string, b: string): boolean {
  return a.slice(0, 7) === b.slice(0, 7);
}

export const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const MONTH_LABELS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export function prettyDate(date: string): string {
  const d = parse(date);
  return `${WEEKDAY_LABELS[d.getUTCDay()]}, ${MONTH_LABELS[d.getUTCMonth()]} ${d.getUTCDate()}`;
}

export function monthTitle(date: string): string {
  const d = parse(date);
  return `${MONTH_LABELS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}
