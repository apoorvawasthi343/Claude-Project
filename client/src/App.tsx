import React, { useCallback, useEffect, useMemo, useState } from "react";
import type {
  Chore,
  ChoreInstance,
  TeamMember,
} from "../../shared/types.js";
import { api } from "./api.js";
import MonthView from "./components/MonthView.js";
import TimeGrid from "./components/TimeGrid.js";
import ChoreModal from "./components/ChoreModal.js";
import MembersPanel from "./components/MembersPanel.js";
import {
  addDays,
  addMonths,
  endOfMonth,
  monthTitle,
  prettyDate,
  startOfMonth,
  startOfWeek,
  ymd,
  WEEKDAY_LABELS,
  MONTH_LABELS,
  parse,
} from "./dateUtils.js";

type View = "month" | "week" | "day";

export default function App() {
  const [view, setView] = useState<View>("month");
  const [cursor, setCursor] = useState<string>(ymd(new Date()));
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [chores, setChores] = useState<Chore[]>([]);
  const [instances, setInstances] = useState<ChoreInstance[]>([]);
  const [error, setError] = useState("");

  const [showMembers, setShowMembers] = useState(false);
  const [modal, setModal] = useState<
    { chore: Chore | null; date: string } | null
  >(null);

  // Visible date range for the current view.
  const range = useMemo(() => {
    if (view === "month") {
      const start = startOfWeek(startOfMonth(cursor));
      return { start, end: addDays(start, 41) };
    }
    if (view === "week") {
      const start = startOfWeek(cursor);
      return { start, end: addDays(start, 6) };
    }
    return { start: cursor, end: cursor };
  }, [view, cursor]);

  const loadInstances = useCallback(async () => {
    try {
      setInstances(await api.getInstances(range.start, range.end));
    } catch (e) {
      setError(String((e as Error).message));
    }
  }, [range.start, range.end]);

  const loadMeta = useCallback(async () => {
    try {
      const [m, c] = await Promise.all([api.getMembers(), api.getChores()]);
      setMembers(m);
      setChores(c);
    } catch (e) {
      setError(String((e as Error).message));
    }
  }, []);

  useEffect(() => {
    loadMeta();
  }, [loadMeta]);
  useEffect(() => {
    loadInstances();
  }, [loadInstances]);

  const memberColor = useCallback(
    (id: number | null) =>
      members.find((m) => m.id === id)?.color ?? "#94a3b8",
    [members],
  );

  const byDate = useMemo(() => {
    const map = new Map<string, ChoreInstance[]>();
    for (const inst of instances) {
      const arr = map.get(inst.date) ?? [];
      arr.push(inst);
      map.set(inst.date, arr);
    }
    return map;
  }, [instances]);

  /* ----------------------------- actions --------------------------------- */

  function navigate(dir: -1 | 1) {
    if (view === "month") setCursor(addMonths(cursor, dir));
    else if (view === "week") setCursor(addDays(cursor, dir * 7));
    else setCursor(addDays(cursor, dir));
  }

  async function toggleStatus(inst: ChoreInstance) {
    const next =
      inst.status === "done"
        ? "pending"
        : inst.status === "pending"
          ? "done"
          : "pending";
    // optimistic update
    setInstances((prev) =>
      prev.map((i) => (i.id === inst.id ? { ...i, status: next } : i)),
    );
    try {
      await api.setInstanceStatus(inst.id, next);
    } catch (e) {
      setError(String((e as Error).message));
      loadInstances();
    }
  }

  async function saveChore(payload: Omit<Chore, "id">, id?: number) {
    try {
      if (id) await api.updateChore(id, payload);
      else await api.addChore(payload);
      setModal(null);
      await Promise.all([loadMeta(), loadInstances()]);
    } catch (e) {
      setError(String((e as Error).message));
    }
  }

  async function deleteChore(id: number) {
    try {
      await api.deleteChore(id);
      setModal(null);
      await Promise.all([loadMeta(), loadInstances()]);
    } catch (e) {
      setError(String((e as Error).message));
    }
  }

  function openEdit(choreId: number) {
    const chore = chores.find((c) => c.id === choreId) ?? null;
    setModal({ chore, date: chore?.start_date ?? cursor });
  }

  const headerLabel =
    view === "month"
      ? monthTitle(cursor)
      : view === "week"
        ? `Week of ${prettyDate(range.start)}`
        : `${WEEKDAY_LABELS[parse(cursor).getUTCDay()]}, ${
            MONTH_LABELS[parse(cursor).getUTCMonth()]
          } ${parse(cursor).getUTCDate()}, ${parse(cursor).getUTCFullYear()}`;

  const weekDays = useMemo(() => {
    const start = startOfWeek(cursor);
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }, [cursor]);

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">🧹 Office Chores</div>
        <div className="nav">
          <button className="btn ghost" onClick={() => navigate(-1)}>
            ‹
          </button>
          <button
            className="btn ghost"
            onClick={() => setCursor(ymd(new Date()))}
          >
            Today
          </button>
          <button className="btn ghost" onClick={() => navigate(1)}>
            ›
          </button>
          <h1 className="period">{headerLabel}</h1>
        </div>
        <div className="right">
          <div className="viewswitch">
            {(["month", "week", "day"] as View[]).map((v) => (
              <button
                key={v}
                className={`btn ${view === v ? "primary" : "ghost"}`}
                onClick={() => setView(v)}
              >
                {v[0].toUpperCase() + v.slice(1)}
              </button>
            ))}
          </div>
          <button className="btn ghost" onClick={() => setShowMembers(true)}>
            👥 Team
          </button>
          <button
            className="btn primary"
            onClick={() => setModal({ chore: null, date: cursor })}
          >
            + New chore
          </button>
        </div>
      </header>

      {error && (
        <div className="banner" onClick={() => setError("")}>
          {error} (click to dismiss)
        </div>
      )}

      <main className="calendar">
        {view === "month" && (
          <MonthView
            cursor={cursor}
            byDate={byDate}
            memberColor={memberColor}
            onNewChore={(date) => setModal({ chore: null, date })}
            onEditChore={openEdit}
            onToggle={toggleStatus}
          />
        )}
        {view === "week" && (
          <TimeGrid
            days={weekDays}
            byDate={byDate}
            memberColor={memberColor}
            onNewChore={(date) => setModal({ chore: null, date })}
            onEditChore={openEdit}
            onToggle={toggleStatus}
          />
        )}
        {view === "day" && (
          <TimeGrid
            days={[cursor]}
            byDate={byDate}
            memberColor={memberColor}
            onNewChore={(date) => setModal({ chore: null, date })}
            onEditChore={openEdit}
            onToggle={toggleStatus}
          />
        )}
      </main>

      {members.length > 0 && (
        <footer className="legend">
          {members.map((m) => (
            <span key={m.id} className="legend-item">
              <span className="dot" style={{ background: m.color }} />
              {m.name}
            </span>
          ))}
        </footer>
      )}

      {modal && (
        <ChoreModal
          chore={modal.chore}
          defaultDate={modal.date}
          members={members}
          onSave={saveChore}
          onDelete={deleteChore}
          onClose={() => setModal(null)}
        />
      )}

      {showMembers && (
        <MembersPanel
          members={members}
          onAdd={async (name, color) => {
            await api.addMember(name, color);
            loadMeta();
          }}
          onDelete={async (id) => {
            await api.deleteMember(id);
            await Promise.all([loadMeta(), loadInstances()]);
          }}
          onClose={() => setShowMembers(false)}
        />
      )}
    </div>
  );
}
