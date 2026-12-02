import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const DATA_DIR = path.resolve(here, '../../../data');

let db: Database.Database | null = null;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS cases (
  id TEXT PRIMARY KEY,
  first_name TEXT NOT NULL, last_name TEXT NOT NULL, title TEXT NOT NULL,
  phone TEXT NOT NULL, screening TEXT NOT NULL, centre TEXT NOT NULL,
  slot_at TEXT NOT NULL, alt_slot_at TEXT NOT NULL, address TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'imported', transport TEXT,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  case_id TEXT NOT NULL, at TEXT NOT NULL, type TEXT NOT NULL, payload_json TEXT NOT NULL DEFAULT '{}'
);
CREATE INDEX IF NOT EXISTS events_case ON events(case_id, id);
CREATE TABLE IF NOT EXISTS volunteers (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, phone TEXT NOT NULL, ntfy_topic TEXT NOT NULL,
  kind TEXT NOT NULL, languages TEXT NOT NULL DEFAULT '', active INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS rides (
  id TEXT PRIMARY KEY, case_id TEXT NOT NULL, kind TEXT NOT NULL, status TEXT NOT NULL,
  volunteer_id TEXT, pickup_at TEXT NOT NULL, created_at TEXT NOT NULL
);
`;

export function getDb(): Database.Database {
  if (!db) openDb(process.env.DB_PATH ?? path.join(DATA_DIR, 'tci.db'));
  return db!;
}

export function openDb(file: string): Database.Database {
  if (db) db.close();
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  db = new Database(file);
  db.pragma('journal_mode = WAL');
  db.exec(SCHEMA);
  seedVolunteers(db);
  return db;
}

interface VolunteerSeed { id: string; name: string; phone: string; kind: string; languages: string; topicEnv: string; defaultTopic: string }

export function seedVolunteers(d: Database.Database = getDb()): void {
  const file = path.join(DATA_DIR, 'volunteers.json');
  if (!fs.existsSync(file)) return;
  const seeds = JSON.parse(fs.readFileSync(file, 'utf8')) as VolunteerSeed[];
  const up = d.prepare(`INSERT INTO volunteers (id,name,phone,ntfy_topic,kind,languages,active)
    VALUES (@id,@name,@phone,@ntfy_topic,@kind,@languages,1)
    ON CONFLICT(id) DO UPDATE SET name=excluded.name, phone=excluded.phone, ntfy_topic=excluded.ntfy_topic,
      kind=excluded.kind, languages=excluded.languages`);
  for (const s of seeds) {
    up.run({ ...s, ntfy_topic: process.env[s.topicEnv] || s.defaultTopic });
  }
}

export function resetAll(): void {
  const d = getDb();
  d.exec('DELETE FROM events; DELETE FROM rides; DELETE FROM cases;');
  seedVolunteers(d);
}

export const nowIso = () => new Date().toISOString();
export const newId = (prefix: string) => `${prefix}_${Math.random().toString(36).slice(2, 8)}`;
