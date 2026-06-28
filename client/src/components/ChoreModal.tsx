import React, { useEffect, useState } from "react";
import type {
  Chore,
  RecurrenceType,
  TeamMember,
} from "../../../shared/types.js";
import { WEEKDAY_LABELS, weekdayOf } from "../dateUtils.js";

interface Props {
  chore: Chore | null; // null => creating
  defaultDate: string;
  members: TeamMember[];
  onSave: (payload: Omit<Chore, "id">, id?: number) => void;
  onDelete: (id: number) => void;
  onClose: () => void;
}

const RECURRENCE_LABEL: Record<RecurrenceType, string> = {
  none: "Does not repeat",
  daily: "Daily",
  weekly: "Weekly",
  monthly: "Monthly",
};

export default function ChoreModal({
  chore,
  defaultDate,
  members,
  onSave,
  onDelete,
  onClose,
}: Props) {
  const [title, setTitle] = useState(chore?.title ?? "");
  const [description, setDescription] = useState(chore?.description ?? "");
  const [assignee, setAssignee] = useState<string>(
    chore?.assignee_id != null ? String(chore.assignee_id) : "",
  );
  const [allDay, setAllDay] = useState(chore ? chore.time === null : false);
  const [time, setTime] = useState(chore?.time ?? "09:00");
  const [duration, setDuration] = useState(chore?.duration_min ?? 30);
  const [recurrence, setRecurrence] = useState<RecurrenceType>(
    chore?.recurrence ?? "none",
  );
  const [interval, setIntervalN] = useState(chore?.interval ?? 1);
  const [startDate, setStartDate] = useState(chore?.start_date ?? defaultDate);
  const [endDate, setEndDate] = useState(chore?.end_date ?? "");
  const [weekdays, setWeekdays] = useState<number[]>(
    chore?.weekdays?.length
      ? chore.weekdays
      : [weekdayOf(chore?.start_date ?? defaultDate)],
  );
  const [error, setError] = useState("");

  // Close on Escape.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  function toggleWeekday(d: number) {
    setWeekdays((prev) =>
      prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d].sort(),
    );
  }

  function submit() {
    if (!title.trim()) {
      setError("Please give the chore a title.");
      return;
    }
    onSave(
      {
        title: title.trim(),
        description,
        assignee_id: assignee ? Number(assignee) : null,
        time: allDay ? null : time,
        duration_min: duration,
        recurrence,
        interval: Math.max(1, interval),
        weekdays: recurrence === "weekly" ? weekdays : [],
        start_date: startDate,
        end_date: endDate || null,
      },
      chore?.id,
    );
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>{chore ? "Edit chore" : "New chore"}</h2>

        <label className="field">
          <span>Title</span>
          <input
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Empty the dishwasher"
          />
        </label>

        <label className="field">
          <span>Notes</span>
          <textarea
            value={description}
            rows={2}
            onChange={(e) => setDescription(e.target.value)}
          />
        </label>

        <div className="field-row">
          <label className="field">
            <span>Assign to</span>
            <select
              value={assignee}
              onChange={(e) => setAssignee(e.target.value)}
            >
              <option value="">Unassigned</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </label>

          <label className="field checkbox">
            <input
              type="checkbox"
              checked={allDay}
              onChange={(e) => setAllDay(e.target.checked)}
            />
            <span>All-day</span>
          </label>
        </div>

        {!allDay && (
          <div className="field-row">
            <label className="field">
              <span>Time</span>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Duration (min)</span>
              <input
                type="number"
                min={5}
                step={5}
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
              />
            </label>
          </div>
        )}

        <div className="field-row">
          <label className="field">
            <span>Repeats</span>
            <select
              value={recurrence}
              onChange={(e) =>
                setRecurrence(e.target.value as RecurrenceType)
              }
            >
              {(
                Object.keys(RECURRENCE_LABEL) as RecurrenceType[]
              ).map((r) => (
                <option key={r} value={r}>
                  {RECURRENCE_LABEL[r]}
                </option>
              ))}
            </select>
          </label>

          {recurrence !== "none" && (
            <label className="field">
              <span>Every</span>
              <input
                type="number"
                min={1}
                value={interval}
                onChange={(e) => setIntervalN(Number(e.target.value))}
              />
            </label>
          )}
        </div>

        {recurrence === "weekly" && (
          <div className="field">
            <span>On days</span>
            <div className="weekday-picker">
              {WEEKDAY_LABELS.map((label, d) => (
                <button
                  key={d}
                  type="button"
                  className={`wd${weekdays.includes(d) ? " on" : ""}`}
                  onClick={() => toggleWeekday(d)}
                >
                  {label[0]}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="field-row">
          <label className="field">
            <span>{recurrence === "none" ? "Date" : "Starts"}</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </label>
          {recurrence !== "none" && (
            <label className="field">
              <span>Ends (optional)</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </label>
          )}
        </div>

        {error && <p className="error">{error}</p>}

        <div className="modal-actions">
          {chore && (
            <button
              className="btn danger"
              onClick={() => onDelete(chore.id)}
            >
              Delete
            </button>
          )}
          <div className="spacer" />
          <button className="btn ghost" onClick={onClose}>
            Cancel
          </button>
          <button className="btn primary" onClick={submit}>
            {chore ? "Save" : "Create"}
          </button>
        </div>
      </div>
    </div>
  );
}
