import Database from "better-sqlite3";
import path from "path";
import fs from "fs";

const DB_DIR = path.join(process.cwd(), ".data");
const DB_PATH = path.join(DB_DIR, "seedance.db");

if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

const db = new Database(DB_PATH);

// Enable WAL mode for better concurrent read performance
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

// ── Schema ────────────────────────────────────────────────────────────────────
db.exec(`
  CREATE TABLE IF NOT EXISTS scenes (
    id              TEXT PRIMARY KEY,
    position        INTEGER NOT NULL DEFAULT 0,
    name            TEXT NOT NULL DEFAULT '',
    prompt          TEXT NOT NULL DEFAULT '',
    settings        TEXT NOT NULL DEFAULT '{}',
    status          TEXT NOT NULL DEFAULT 'idle',
    job_id          TEXT,
    polling_url     TEXT,
    video_url       TEXT,
    first_frame_b64 TEXT,
    last_frame_b64  TEXT,
    first_frame_pre TEXT,
    last_frame_pre  TEXT,
    error           TEXT,
    input_refs      TEXT,
    created_at      INTEGER NOT NULL DEFAULT (unixepoch()),
    updated_at      INTEGER NOT NULL DEFAULT (unixepoch())
  );
`);

// Safe migration: add input_refs if it doesn't exist yet (existing DBs)
try {
  db.exec(`ALTER TABLE scenes ADD COLUMN input_refs TEXT`);
} catch {
  // Column already exists — ignore
}

// ── Types ─────────────────────────────────────────────────────────────────────
export interface DBScene {
  id: string;
  position: number;
  name: string;
  prompt: string;
  settings: string; // JSON
  status: string;
  job_id: string | null;
  polling_url: string | null;
  video_url: string | null;
  first_frame_b64: string | null;
  last_frame_b64: string | null;
  first_frame_pre: string | null;
  last_frame_pre: string | null;
  error: string | null;
  input_refs: string | null; // JSON array
  created_at: number;
  updated_at: number;
}

// ── Statements ────────────────────────────────────────────────────────────────
const stmts = {
  getAll: db.prepare<[], DBScene>(
    "SELECT * FROM scenes ORDER BY position ASC, created_at ASC"
  ),

  upsert: db.prepare<
    [string, number, string, string, string, string, string | null, string | null,
     string | null, string | null, string | null, string | null, string | null, string | null, string | null],
    void
  >(`
    INSERT INTO scenes
      (id, position, name, prompt, settings, status, job_id, polling_url,
       video_url, first_frame_b64, last_frame_b64, first_frame_pre, last_frame_pre, error, input_refs, updated_at)
    VALUES
      (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, unixepoch())
    ON CONFLICT(id) DO UPDATE SET
      position        = excluded.position,
      name            = excluded.name,
      prompt          = excluded.prompt,
      settings        = excluded.settings,
      status          = excluded.status,
      job_id          = excluded.job_id,
      polling_url     = excluded.polling_url,
      video_url       = excluded.video_url,
      first_frame_b64 = excluded.first_frame_b64,
      last_frame_b64  = excluded.last_frame_b64,
      first_frame_pre = excluded.first_frame_pre,
      last_frame_pre  = excluded.last_frame_pre,
      error           = excluded.error,
      input_refs      = excluded.input_refs,
      updated_at      = unixepoch()
  `),

  delete: db.prepare<[string], void>("DELETE FROM scenes WHERE id = ?"),

  deleteAll: db.prepare<[], void>("DELETE FROM scenes"),
};

// ── API ───────────────────────────────────────────────────────────────────────
export function getAllScenes(): DBScene[] {
  return stmts.getAll.all();
}

export function upsertScene(scene: {
  id: string;
  position: number;
  name: string;
  prompt: string;
  settings: string;
  status: string;
  job_id?: string | null;
  polling_url?: string | null;
  video_url?: string | null;
  first_frame_b64?: string | null;
  last_frame_b64?: string | null;
  first_frame_pre?: string | null;
  last_frame_pre?: string | null;
  error?: string | null;
  input_refs?: string | null;
}): void {
  stmts.upsert.run(
    scene.id,
    scene.position,
    scene.name,
    scene.prompt,
    scene.settings,
    scene.status,
    scene.job_id ?? null,
    scene.polling_url ?? null,
    scene.video_url ?? null,
    scene.first_frame_b64 ?? null,
    scene.last_frame_b64 ?? null,
    scene.first_frame_pre ?? null,
    scene.last_frame_pre ?? null,
    scene.error ?? null,
    scene.input_refs ?? null,
  );
}

export function patchScene(id: string, fields: Record<string, unknown>): void {
  const allowed = [
    "position", "name", "prompt", "settings", "status",
    "job_id", "polling_url", "video_url",
    "first_frame_b64", "last_frame_b64",
    "first_frame_pre", "last_frame_pre", "error", "input_refs",
  ];
  const cols = Object.keys(fields).filter((k) => allowed.includes(k));
  if (cols.length === 0) return;

  const set = cols.map((c) => `${c} = @${c}`).join(", ");
  const stmt = db.prepare(
    `UPDATE scenes SET ${set}, updated_at = unixepoch() WHERE id = @id`
  );
  stmt.run({ ...fields, id });
}

export function deleteScene(id: string): void {
  stmts.delete.run(id);
}

export function deleteAllScenes(): void {
  stmts.deleteAll.run();
}

export default db;
