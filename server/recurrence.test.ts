import { describe, it, expect } from "vitest";
import {
  occurrencesBetween,
  toEpochDay,
  fromEpochDay,
  weekdayOf,
} from "./recurrence.js";

const base = {
  interval: 1,
  weekdays: [] as number[],
  end_date: null as string | null,
};

describe("date helpers", () => {
  it("round-trips epoch days", () => {
    expect(fromEpochDay(toEpochDay("2026-06-28"))).toBe("2026-06-28");
  });

  it("computes weekday (0=Sun)", () => {
    expect(weekdayOf("2026-06-28")).toBe(0); // a Sunday
    expect(weekdayOf("2026-06-29")).toBe(1); // Monday
  });
});

describe("none recurrence", () => {
  it("returns the single start date when in range", () => {
    const c = { ...base, recurrence: "none" as const, start_date: "2026-06-10" };
    expect(occurrencesBetween(c, "2026-06-01", "2026-06-30")).toEqual([
      "2026-06-10",
    ]);
  });
  it("returns nothing when out of range", () => {
    const c = { ...base, recurrence: "none" as const, start_date: "2026-05-10" };
    expect(occurrencesBetween(c, "2026-06-01", "2026-06-30")).toEqual([]);
  });
});

describe("daily recurrence", () => {
  it("every day", () => {
    const c = { ...base, recurrence: "daily" as const, start_date: "2026-06-01" };
    expect(occurrencesBetween(c, "2026-06-01", "2026-06-04")).toEqual([
      "2026-06-01",
      "2026-06-02",
      "2026-06-03",
      "2026-06-04",
    ]);
  });
  it("every 3 days respects the interval and start anchor", () => {
    const c = {
      ...base,
      interval: 3,
      recurrence: "daily" as const,
      start_date: "2026-06-01",
    };
    expect(occurrencesBetween(c, "2026-06-01", "2026-06-10")).toEqual([
      "2026-06-01",
      "2026-06-04",
      "2026-06-07",
      "2026-06-10",
    ]);
  });
});

describe("weekly recurrence", () => {
  it("defaults to the start date's weekday", () => {
    const c = {
      ...base,
      recurrence: "weekly" as const,
      start_date: "2026-06-01", // Monday
    };
    expect(occurrencesBetween(c, "2026-06-01", "2026-06-30")).toEqual([
      "2026-06-01",
      "2026-06-08",
      "2026-06-15",
      "2026-06-22",
      "2026-06-29",
    ]);
  });

  it("supports multiple weekdays", () => {
    const c = {
      ...base,
      recurrence: "weekly" as const,
      weekdays: [1, 3], // Mon, Wed
      start_date: "2026-06-01",
    };
    expect(occurrencesBetween(c, "2026-06-01", "2026-06-14")).toEqual([
      "2026-06-01",
      "2026-06-03",
      "2026-06-08",
      "2026-06-10",
    ]);
  });

  it("respects an every-2-weeks interval", () => {
    const c = {
      ...base,
      interval: 2,
      recurrence: "weekly" as const,
      start_date: "2026-06-01",
    };
    expect(occurrencesBetween(c, "2026-06-01", "2026-06-30")).toEqual([
      "2026-06-01",
      "2026-06-15",
      "2026-06-29",
    ]);
  });
});

describe("monthly recurrence", () => {
  it("same day each month", () => {
    const c = {
      ...base,
      recurrence: "monthly" as const,
      start_date: "2026-01-15",
    };
    expect(occurrencesBetween(c, "2026-01-01", "2026-04-30")).toEqual([
      "2026-01-15",
      "2026-02-15",
      "2026-03-15",
      "2026-04-15",
    ]);
  });
  it("every 2 months", () => {
    const c = {
      ...base,
      interval: 2,
      recurrence: "monthly" as const,
      start_date: "2026-01-15",
    };
    expect(occurrencesBetween(c, "2026-01-01", "2026-06-30")).toEqual([
      "2026-01-15",
      "2026-03-15",
      "2026-05-15",
    ]);
  });
});

describe("end_date", () => {
  it("stops generating after the chore end date", () => {
    const c = {
      ...base,
      recurrence: "daily" as const,
      start_date: "2026-06-01",
      end_date: "2026-06-03",
    };
    expect(occurrencesBetween(c, "2026-06-01", "2026-06-30")).toEqual([
      "2026-06-01",
      "2026-06-02",
      "2026-06-03",
    ]);
  });
});
