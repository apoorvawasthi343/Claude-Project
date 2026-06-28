// Types shared between the server and the client.

export type RecurrenceType = "none" | "daily" | "weekly" | "monthly";

export interface TeamMember {
  id: number;
  name: string;
  color: string;
}

export interface Chore {
  id: number;
  title: string;
  description: string;
  assignee_id: number | null;
  /** "HH:MM" 24h, or null for an all-day chore. */
  time: string | null;
  /** Duration in minutes (only meaningful when `time` is set). */
  duration_min: number;
  recurrence: RecurrenceType;
  /** Every N days/weeks/months. >= 1. */
  interval: number;
  /** For weekly recurrence: which weekdays (0=Sun .. 6=Sat). */
  weekdays: number[];
  /** First date the chore applies, "YYYY-MM-DD". */
  start_date: string;
  /** Last date the chore applies (inclusive), or null for open-ended. */
  end_date: string | null;
}

export type InstanceStatus = "pending" | "done" | "skipped";

/** A single materialized occurrence of a chore on a specific date. */
export interface ChoreInstance {
  id: number;
  chore_id: number;
  date: string; // "YYYY-MM-DD"
  status: InstanceStatus;
  completed_at: string | null;
  // Joined fields from the parent chore for convenient rendering.
  title: string;
  description: string;
  assignee_id: number | null;
  time: string | null;
  duration_min: number;
}
