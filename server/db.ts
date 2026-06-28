import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const dbPath = process.env.CHORES_DB ?? join(__dirname, "..", "chores.db");

export const db = new DatabaseSync(dbPath);
db.exec("PRAGMA journal_mode = WAL;");
db.exec("PRAGMA foreign_keys = ON;");

/** Run a function inside a single transaction. node:sqlite has no helper, so we
 *  drive BEGIN/COMMIT/ROLLBACK manually. */
export function transaction<T>(fn: () => T): T {
  db.exec("BEGIN");
  try {
    const result = fn();
    db.exec("COMMIT");
    return result;
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

db.exec(`
  CREATE TABLE IF NOT EXISTS members (
    id    INTEGER PRIMARY KEY AUTOINCREMENT,
    name  TEXT NOT NULL,
    color TEXT NOT NULL DEFAULT '#3b82f6'
  );

  CREATE TABLE IF NOT EXISTS chores (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    title        TEXT NOT NULL,
    description  TEXT NOT NULL DEFAULT '',
    assignee_id  INTEGER REFERENCES members(id) ON DELETE SET NULL,
    time         TEXT,
    duration_min INTEGER NOT NULL DEFAULT 30,
    recurrence   TEXT NOT NULL DEFAULT 'none',
    interval     INTEGER NOT NULL DEFAULT 1,
    weekdays     TEXT NOT NULL DEFAULT '[]',
    start_date   TEXT NOT NULL,
    end_date     TEXT
  );

  CREATE TABLE IF NOT EXISTS instances (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    chore_id     INTEGER NOT NULL REFERENCES chores(id) ON DELETE CASCADE,
    date         TEXT NOT NULL,
    status       TEXT NOT NULL DEFAULT 'pending',
    completed_at TEXT,
    UNIQUE (chore_id, date)
  );

  CREATE INDEX IF NOT EXISTS idx_instances_date ON instances(date);
`);

// Seed a few default members on first run so the app isn't empty.
const memberCount = db
  .prepare("SELECT COUNT(*) AS n FROM members")
  .get() as { n: number };
if (memberCount.n === 0) {
  const insert = db.prepare("INSERT INTO members (name, color) VALUES (?, ?)");
  insert.run("Alex", "#3b82f6");
  insert.run("Sam", "#10b981");
  insert.run("Jordan", "#f59e0b");
}
