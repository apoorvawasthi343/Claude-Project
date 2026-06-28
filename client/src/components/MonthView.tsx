import React from "react";
import type { ChoreInstance, TeamMember } from "../../../shared/types.js";
import {
  addDays,
  startOfWeek,
  startOfMonth,
  sameMonth,
  isToday,
  parse,
  WEEKDAY_LABELS,
} from "../dateUtils.js";

interface Props {
  cursor: string;
  byDate: Map<string, ChoreInstance[]>;
  memberColor: (id: number | null) => string;
  onNewChore: (date: string) => void;
  onEditChore: (choreId: number) => void;
  onToggle: (inst: ChoreInstance) => void;
}

export default function MonthView({
  cursor,
  byDate,
  memberColor,
  onNewChore,
  onEditChore,
  onToggle,
}: Props) {
  const gridStart = startOfWeek(startOfMonth(cursor));
  const cells: string[] = [];
  for (let i = 0; i < 42; i++) cells.push(addDays(gridStart, i));

  return (
    <div className="month">
      <div className="month-head">
        {WEEKDAY_LABELS.map((w) => (
          <div key={w} className="month-head-cell">
            {w}
          </div>
        ))}
      </div>
      <div className="month-grid">
        {cells.map((date) => {
          const items = byDate.get(date) ?? [];
          const dim = !sameMonth(date, cursor);
          return (
            <div
              key={date}
              className={`month-cell${dim ? " dim" : ""}${
                isToday(date) ? " today" : ""
              }`}
              onClick={() => onNewChore(date)}
            >
              <div className="month-cell-day">{parse(date).getUTCDate()}</div>
              <div className="month-cell-items">
                {items.slice(0, 4).map((inst) => (
                  <button
                    key={inst.id}
                    className={`chip${inst.status === "done" ? " done" : ""}${
                      inst.status === "skipped" ? " skipped" : ""
                    }`}
                    style={{
                      borderLeftColor: memberColor(inst.assignee_id),
                    }}
                    title={inst.title}
                    onClick={(e) => {
                      e.stopPropagation();
                      onEditChore(inst.chore_id);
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
                ))}
                {items.length > 4 && (
                  <div className="chip-more">+{items.length - 4} more</div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
