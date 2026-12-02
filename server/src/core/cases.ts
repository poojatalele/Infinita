import { parse } from 'csv-parse/sync';
import { getDb, newId, nowIso } from './db.js';
import { bus } from './bus.js';
import type { Case } from './types.js';

export interface ImportResult { imported: number; errors: Array<{ row: number; message: string }> }

const REQUIRED = ['first_name', 'last_name', 'gender', 'phone', 'screening', 'centre', 'slot_at', 'alt_slot_at', 'address'] as const;
const E164 = /^\+[1-9]\d{6,14}$/;
const SLOT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

function toTitle(g: string): Case['title'] | null {
  const v = g.trim().toLowerCase();
  if (['f', 'donna', 'signora', 'female'].includes(v)) return 'signora';
  if (['m', 'uomo', 'signor', 'signore', 'male'].includes(v)) return 'signor';
  return null;
}

export function normalisePhone(raw: string): string {
  let p = raw.replace(/[\s().-]/g, '');
  if (p.startsWith('00')) p = '+' + p.slice(2);
  return p;
}

export function importCsv(text: string, opts: { replace?: boolean } = {}): ImportResult {
  const errors: ImportResult['errors'] = [];
  let records: Record<string, string>[];
  try {
    records = parse(text, { columns: (h: string[]) => h.map((x) => x.trim().toLowerCase()), skip_empty_lines: true, trim: true, bom: true });
  } catch (e) {
    return { imported: 0, errors: [{ row: 0, message: `CSV non leggibile: ${(e as Error).message}` }] };
  }
  if (records.length) {
    const missing = REQUIRED.filter((k) => !(k in records[0]));
    if (missing.length) return { imported: 0, errors: [{ row: 1, message: `Colonne mancanti: ${missing.join(', ')}` }] };
  }

  const d = getDb();
  const rows: Case[] = [];
  records.forEach((r, i) => {
    const row = i + 2; // header is row 1
    const empty = REQUIRED.filter((k) => !r[k]);
    if (empty.length) return void errors.push({ row, message: `Campi vuoti: ${empty.join(', ')}` });
    const title = toTitle(r.gender);
    if (!title) return void errors.push({ row, message: `gender non valido: "${r.gender}" (usa F o M)` });
    const phone = normalisePhone(r.phone);
    if (!E164.test(phone)) return void errors.push({ row, message: `Telefono non valido: "${r.phone}" (formato +39…)` });
    for (const k of ['slot_at', 'alt_slot_at'] as const) {
      if (!SLOT.test(r[k])) return void errors.push({ row, message: `${k} non valido: "${r[k]}" (formato 2026-12-10T10:00)` });
    }
    rows.push({
      id: newId('c'), first_name: r.first_name, last_name: r.last_name, title, phone,
      screening: r.screening, centre: r.centre, slot_at: r.slot_at, alt_slot_at: r.alt_slot_at,
      address: r.address, status: 'imported', transport: null, updated_at: nowIso(),
    });
  });

  d.transaction(() => {
    if (opts.replace) d.exec('DELETE FROM events; DELETE FROM rides; DELETE FROM cases;');
    const ins = d.prepare(`INSERT INTO cases (id,first_name,last_name,title,phone,screening,centre,slot_at,alt_slot_at,address,status,transport,updated_at)
      VALUES (@id,@first_name,@last_name,@title,@phone,@screening,@centre,@slot_at,@alt_slot_at,@address,@status,@transport,@updated_at)`);
    for (const c of rows) ins.run(c);
  })();

  bus.emit('reload', { reason: 'import' });
  return { imported: rows.length, errors };
}

export function listCases(): Case[] {
  return getDb().prepare('SELECT * FROM cases ORDER BY slot_at ASC, last_name ASC').all() as Case[];
}
