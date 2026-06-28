import React from "react";
import type { ChoreInstance } from "../../../shared/types.js";
import { isToday, parse, WEEKDAY_LABELS } from "../dateUtils.js";

const HOUR_PX = 48;
const HOURS = Array.from({ length: 24 }, (_, h) => h);

interface Props {
  days: string[]; // 1 day (day view) or 7 days (week view)
  byDate: Map<string, ChoreInstance[]>;
  memberColor: (id: number | null) => string;
  onNewChore: (date: string) => void;
  onEditChore: (choreId: number) => void;
  onToggle: (inst: ChoreInstance) => void;
}

function minutesOf(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

export default function TimeGrid({
  days,
  byDate,
  memberColor,
  onNewChore,
  onEditChore,
  onToggle,
}: Props) {
  const hasAllDay = days.some((d) =>
    (byDate.get(d) ?? []).some((i) => !i.time),
  );

  return (
    <div
      className="timegrid"
      style={{ ["--cols" as string]: String(days.length) } as React.CSSProperties}
    >
      {/* Column headers */}
      <div className="tg-header">
        <div className="tg-gutter-head" />
        {days.map((d) => {
          const dt = parse(d);
          return (
            <div
              key={d}
              className={`tg-day-head${isToday(d) ? " today" : ""}`}
            >
              <span className="tg-dow">{WEEKDAY_LABELS[dt.getUTCDay()]}</span>
              <span className="tg-dom">{dt.getUTCDate()}</span>
            </div>
          );
        })}
      </div>

      {/* All-day row */}
      {hasAllDay && (
        <div className="tg-allday">
          <div className="tg-gutter-head tg-allday-label">all-day</div>
          {days.map((d) => (
            <div key={d} className="tg-allday-cell">
              {(byDate.get(d) ?? [])
                .filter((i) => !i.time)
                .map((inst) => (
                  <EventChip
                    key={inst.id}
                    inst={inst}
                    color={memberColor(inst.assignee_id)}
                    onEdit={onEditChore}
                    onToggle={onToggle}
                  />
                ))}
            </div>
          ))}
        </div>
      )}

      {/* Scrollable hour grid */}
      <div className="tg-scroll">
        <div className="tg-body" style={{ height: HOURS.length * HOUR_PX }}>
          <div className="tg-gutter">
            {HOURS.map((h) => (
              <div key={h} className="tg-hour-label" style={{ height: HOUR_PX }}>
                {h === 0 ? "" : `${String(h).padStart(2, "0")}:00`}
              </div>
            ))}
          </div>
          {days.map((d) => {
            const timed = (byDate.get(d) ?? []).filter((i) => i.time);
            return (
              <div
                key={d}
                className="tg-col"
                onClick={() => onNewChore(d)}
              >
                {HOURS.map((h) => (
                  <div
                    key={h}
                    className="tg-hour-line"
                    style={{ height: HOUR_PX }}
                  />
                ))}
                {timed.map((inst) => {
                  const start = minutesOf(inst.time!);
                  const height = Math.max(
                    18,
                    (inst.duration_min / 60) * HOUR_PX,
                  );
                  return (
                    <div
                      key={inst.id}
                      className="tg-event-wrap"
                      style={{ top: (start / 60) * HOUR_PX, height }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <EventChip
                        inst={inst}
                        color={memberColor(inst.assignee_id)}
                        onEdit={onEditChore}
                        onToggle={onToggle}
                        block
                      />
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function EventChip({
  inst,
  color,
  onEdit,
  onToggle,
  block,
}: {
  inst: ChoreInstance;
  color: string;
  onEdit: (id: number) => void;
  onToggle: (i: ChoreInstance) => void;
  block?: boolean;
}) {
  return (
    <button
      className={`chip${block ? " chip-block" : ""}${
        inst.status === "done" ? " done" : ""
      }${inst.status === "skipped" ? " skipped" : ""}`}
      style={{ borderLeftColor: color }}
      title={inst.title}
      onClick={(e) => {
        e.stopPropagation();
        onEdit(inst.chore_id);
      }}
    >
      <span
        className="chip-check"
        onClick={(e) => {
          e.stopPropagation();
          onToggle(inst);
        }}
      >
        {inst.status === "done" ? "✓" : "○"}
      </span>
      {inst.time && <span className="chip-time">{inst.time}</span>}
      <span className="chip-title">{inst.title}</span>
    </button>
  );
}
