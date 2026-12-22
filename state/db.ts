import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";

export type Status = "pending" | "writing" | "checking" | "done" | "skipped";
export interface FileRow {
  path: string;
  status: Status;
  round: number; // 1 = line coverage, 2 = branch/edge-case coverage
  tries: number;
  cov_before: number;
  cov_after: number | null;
  test_path: string | null;
  error: string | null;
  updated_at: string;
}

mkdirSync("state", { recursive: true });
export const db = new Database(process.env.DB_PATH ?? "state/night.db");
db.pragma("journal_mode = WAL"); // survives a hard kill mid-write

db.exec(`
  CREATE TABLE IF NOT EXISTS files (
    path TEXT PRIMARY KEY,
    status TEXT NOT NULL DEFAULT 'pending',
    round INTEGER NOT NULL DEFAULT 1,
    tries INTEGER NOT NULL DEFAULT 0,
    cov_before REAL NOT NULL,
    cov_after REAL,
    test_path TEXT,
    error TEXT,
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS omega_checkpoints (path TEXT PRIMARY KEY, body TEXT NOT NULL);
`);
try { db.exec("ALTER TABLE files ADD COLUMN round INTEGER NOT NULL DEFAULT 1"); } catch { /* already there */ }

/** Round 2: done files whose branch coverage is still under target go back in the queue. */
export function queueRound2(branchPct: Record<string, number>, target: number): number {
  const rows = db.prepare("SELECT path FROM files WHERE status='done' AND round=1").all() as { path: string }[];
  const requeue = db.prepare("UPDATE files SET status='pending', round=2, tries=0, cov_before=?, cov_after=NULL, error=NULL, updated_at=datetime('now') WHERE path=?");
  let n = 0;
  for (const { path } of rows) {
    const pct = branchPct[path];
    if (pct !== undefined && pct < target) { requeue.run(pct, path); n++; }
  }
  return n;
}

/** Add newly seen files; never touches files already tracked. */
export function enqueue(path: string, coverage: number) {
  db.prepare("INSERT OR IGNORE INTO files (path, cov_before) VALUES (?, ?)").run(path, coverage);
}

/** After a crash, anything mid-flight goes back to pending; the cut-off try doesn't count. */
export function resumeInterrupted(): number {
  return db.prepare("UPDATE files SET status='pending', tries=MAX(tries-1,0), updated_at=datetime('now') WHERE status IN ('writing','checking')").run().changes;
}

/** Files that failed only because the model quota ran out (Writer died with no file) go back in the queue. */
export function requeueQuotaFailures(): number {
  return db.prepare(`UPDATE files SET status='pending', tries=0, error=NULL, updated_at=datetime('now')
    WHERE status IN ('pending','skipped') AND (error LIKE 'tirion failed (status=failed, failure failed)%' OR error LIKE '%RESOURCE_EXHAUSTED%')`).run().changes;
}

export function nextPending(): FileRow | undefined {
  return db.prepare("SELECT * FROM files WHERE status='pending' ORDER BY cov_before ASC, path ASC LIMIT 1").get() as FileRow | undefined;
}

export function update(path: string, fields: Partial<Omit<FileRow, "path" | "updated_at">>) {
  const keys = Object.keys(fields);
  const set = keys.map((k) => `${k}=@${k}`).join(", ");
  db.prepare(`UPDATE files SET ${set}, updated_at=datetime('now') WHERE path=@path`).run({ ...fields, path });
}

export const allFiles = () => db.prepare("SELECT * FROM files ORDER BY path").all() as FileRow[];

export const getMeta = (key: string) => (db.prepare("SELECT value FROM meta WHERE key=?").get(key) as { value: string } | undefined)?.value;
export const setMeta = (key: string, value: string) => db.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)").run(key, value);

/** Omega workflow checkpoint per file: written after every superstep, removed when the file's workflow ends. */
export const saveCheckpoint = (path: string, checkpoint: unknown) =>
  db.prepare("INSERT OR REPLACE INTO omega_checkpoints (path, body) VALUES (?, ?)").run(path, JSON.stringify(checkpoint));
export const loadCheckpoint = (path: string): any => {
  const row = db.prepare("SELECT body FROM omega_checkpoints WHERE path=?").get(path) as { body: string } | undefined;
  return row ? JSON.parse(row.body) : undefined;
};
export const clearCheckpoint = (path: string) => db.prepare("DELETE FROM omega_checkpoints WHERE path=?").run(path);
