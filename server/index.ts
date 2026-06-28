import express from "express";
import cors from "cors";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { db, transaction } from "./db.js";
import { occurrencesBetween } from "./recurrence.js";
import type { Chore, RecurrenceType } from "../shared/types.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(cors());
app.use(express.json());

/* ----------------------------- helpers ----------------------------------- */

interface ChoreRow extends Omit<Chore, "weekdays"> {
  weekdays: string;
}

function rowToChore(row: ChoreRow): Chore {
  return { ...row, weekdays: JSON.parse(row.weekdays || "[]") };
}

const isDate = (s: unknown): s is string =>
  typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);

/** Create instance rows for a chore across a date range, keeping any existing
 *  rows (and their status) untouched thanks to the UNIQUE constraint. */
function ensureInstances(chore: Chore, rangeStart: string, rangeEnd: string) {
  transaction(() => {
    const insert = db.prepare(
      "INSERT OR IGNORE INTO instances (chore_id, date) VALUES (?, ?)",
    );
    for (const date of occurrencesBetween(chore, rangeStart, rangeEnd)) {
      insert.run(chore.id, date);
    }
  });
}

/* ----------------------------- members ----------------------------------- */

app.get("/api/members", (_req, res) => {
  res.json(db.prepare("SELECT * FROM members ORDER BY name").all());
});

app.post("/api/members", (req, res) => {
  const name = String(req.body?.name ?? "").trim();
  const color = String(req.body?.color ?? "#3b82f6");
  if (!name) return res.status(400).json({ error: "name is required" });
  const info = db
    .prepare("INSERT INTO members (name, color) VALUES (?, ?)")
    .run(name, color);
  res.status(201).json(
    db.prepare("SELECT * FROM members WHERE id = ?").get(info.lastInsertRowid),
  );
});

app.delete("/api/members/:id", (req, res) => {
  db.prepare("DELETE FROM members WHERE id = ?").run(req.params.id);
  res.status(204).end();
});

/* ----------------------------- chores ------------------------------------ */

app.get("/api/chores", (_req, res) => {
  const rows = db.prepare("SELECT * FROM chores ORDER BY id").all() as ChoreRow[];
  res.json(rows.map(rowToChore));
});

function readChoreBody(body: any): Omit<Chore, "id"> | { error: string } {
  const title = String(body?.title ?? "").trim();
  if (!title) return { error: "title is required" };
  if (!isDate(body?.start_date))
    return { error: "start_date (YYYY-MM-DD) is required" };

  const recurrence = (
    ["none", "daily", "weekly", "monthly"].includes(body?.recurrence)
      ? body.recurrence
      : "none"
  ) as RecurrenceType;

  return {
    title,
    description: String(body?.description ?? ""),
    assignee_id: body?.assignee_id != null ? Number(body.assignee_id) : null,
    time: body?.time && /^\d{2}:\d{2}$/.test(body.time) ? body.time : null,
    duration_min: Math.max(5, Number(body?.duration_min) || 30),
    recurrence,
    interval: Math.max(1, Number(body?.interval) || 1),
    weekdays: Array.isArray(body?.weekdays)
      ? body.weekdays.map(Number).filter((n: number) => n >= 0 && n <= 6)
      : [],
    start_date: body.start_date,
    end_date: isDate(body?.end_date) ? body.end_date : null,
  };
}

app.post("/api/chores", (req, res) => {
  const parsed = readChoreBody(req.body);
  if ("error" in parsed) return res.status(400).json(parsed);

  const info = db
    .prepare(
      `INSERT INTO chores
        (title, description, assignee_id, time, duration_min,
         recurrence, interval, weekdays, start_date, end_date)
       VALUES (@title, @description, @assignee_id, @time, @duration_min,
               @recurrence, @interval, @weekdays, @start_date, @end_date)`,
    )
    .run({ ...parsed, weekdays: JSON.stringify(parsed.weekdays) });

  const row = db
    .prepare("SELECT * FROM chores WHERE id = ?")
    .get(info.lastInsertRowid) as ChoreRow;
  res.status(201).json(rowToChore(row));
});

app.put("/api/chores/:id", (req, res) => {
  const existing = db
    .prepare("SELECT * FROM chores WHERE id = ?")
    .get(req.params.id) as ChoreRow | undefined;
  if (!existing) return res.status(404).json({ error: "not found" });

  const parsed = readChoreBody(req.body);
  if ("error" in parsed) return res.status(400).json(parsed);

  db.prepare(
    `UPDATE chores SET
       title=@title, description=@description, assignee_id=@assignee_id,
       time=@time, duration_min=@duration_min, recurrence=@recurrence,
       interval=@interval, weekdays=@weekdays, start_date=@start_date,
       end_date=@end_date
     WHERE id=@id`,
  ).run({
    ...parsed,
    weekdays: JSON.stringify(parsed.weekdays),
    id: Number(req.params.id),
  });

  // Editing the schedule invalidates previously generated future instances.
  // Drop pending ones so they get regenerated; keep done/skipped history.
  db.prepare(
    "DELETE FROM instances WHERE chore_id = ? AND status = 'pending'",
  ).run(req.params.id);

  const row = db
    .prepare("SELECT * FROM chores WHERE id = ?")
    .get(req.params.id) as ChoreRow;
  res.json(rowToChore(row));
});

app.delete("/api/chores/:id", (req, res) => {
  db.prepare("DELETE FROM chores WHERE id = ?").run(req.params.id);
  res.status(204).end();
});

/* ---------------------------- instances ---------------------------------- */

// Returns every chore occurrence within [start, end], materializing rows as
// needed. This is what the calendar fetches for the visible date range.
app.get("/api/instances", (req, res) => {
  const { start, end } = req.query;
  if (!isDate(start) || !isDate(end))
    return res.status(400).json({ error: "start and end query params required" });

  const chores = (db.prepare("SELECT * FROM chores").all() as ChoreRow[]).map(
    rowToChore,
  );
  for (const chore of chores) ensureInstances(chore, start, end);

  const rows = db
    .prepare(
      `SELECT i.id, i.chore_id, i.date, i.status, i.completed_at,
              c.title, c.description, c.assignee_id, c.time, c.duration_min
         FROM instances i
         JOIN chores c ON c.id = i.chore_id
        WHERE i.date >= ? AND i.date <= ?
        ORDER BY i.date, c.time IS NULL DESC, c.time`,
    )
    .all(start, end);
  res.json(rows);
});

app.patch("/api/instances/:id", (req, res) => {
  const status = String(req.body?.status ?? "");
  if (!["pending", "done", "skipped"].includes(status))
    return res.status(400).json({ error: "invalid status" });

  const completed_at = status === "done" ? new Date().toISOString() : null;
  db.prepare(
    "UPDATE instances SET status = ?, completed_at = ? WHERE id = ?",
  ).run(status, completed_at, req.params.id);

  res.json(db.prepare("SELECT * FROM instances WHERE id = ?").get(req.params.id));
});

/* --------------------------- static client ------------------------------- */

if (process.env.NODE_ENV === "production") {
  const clientDir = join(__dirname, "..", "dist");
  app.use(express.static(clientDir));
  app.get("*", (_req, res) => res.sendFile(join(clientDir, "index.html")));
}

const PORT = Number(process.env.PORT) || 3001;
app.listen(PORT, () => {
  console.log(`Office Chores server running at http://localhost:${PORT}`);
});
