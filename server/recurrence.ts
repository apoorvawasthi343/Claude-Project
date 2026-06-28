import type { Chore } from "../shared/types.js";

// All date math is done on plain "YYYY-MM-DD" strings interpreted as UTC days,
// which sidesteps timezone/DST surprises entirely.

export function toEpochDay(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 86_400_000);
}

export function fromEpochDay(epochDay: number): string {
  const dt = new Date(epochDay * 86_400_000);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const d = String(dt.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function weekdayOf(date: string): number {
  // 0 = Sunday .. 6 = Saturday
  return (((toEpochDay(date) + 4) % 7) + 7) % 7;
}

function dayOfMonth(date: string): number {
  return Number(date.split("-")[2]);
}

function monthIndex(date: string): number {
  const [y, m] = date.split("-").map(Number);
  return y * 12 + (m - 1);
}

/**
 * Returns every date (inclusive) in [rangeStart, rangeEnd] on which `chore`
 * occurs, according to its recurrence rule. Dates outside the chore's own
 * start/end window are excluded.
 */
export function occurrencesBetween(
  chore: Pick<
    Chore,
    "recurrence" | "interval" | "weekdays" | "start_date" | "end_date"
  >,
  rangeStart: string,
  rangeEnd: string,
): string[] {
  const interval = Math.max(1, chore.interval || 1);
  const startEpoch = toEpochDay(chore.start_date);
  const choreEndEpoch = chore.end_date ? toEpochDay(chore.end_date) : Infinity;

  const fromEpoch = Math.max(toEpochDay(rangeStart), startEpoch);
  const toEpoch = Math.min(toEpochDay(rangeEnd), choreEndEpoch);
  if (fromEpoch > toEpoch) return [];

  const results: string[] = [];

  if (chore.recurrence === "none") {
    if (startEpoch >= fromEpoch && startEpoch <= toEpoch) {
      results.push(chore.start_date);
    }
    return results;
  }

  const startWeek = Math.floor(startEpoch / 7);
  const startWeekdays =
    chore.weekdays && chore.weekdays.length
      ? new Set(chore.weekdays)
      : new Set([weekdayOf(chore.start_date)]);
  const startDom = dayOfMonth(chore.start_date);
  const startMonth = monthIndex(chore.start_date);

  for (let e = fromEpoch; e <= toEpoch; e++) {
    const date = fromEpochDay(e);
    let hit = false;

    switch (chore.recurrence) {
      case "daily":
        hit = (e - startEpoch) % interval === 0;
        break;
      case "weekly": {
        const wd = (((e + 4) % 7) + 7) % 7;
        const week = Math.floor(e / 7);
        hit = startWeekdays.has(wd) && (week - startWeek) % interval === 0;
        break;
      }
      case "monthly": {
        hit =
          dayOfMonth(date) === startDom &&
          (monthIndex(date) - startMonth) % interval === 0;
        break;
      }
    }

    if (hit) results.push(date);
  }

  return results;
}
