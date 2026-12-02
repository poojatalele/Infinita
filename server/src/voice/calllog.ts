/**
 * Call log: one line per Twilio webhook / call action, so every failure is explainable after the fact.
 * - Console: a readable line ("[call] 12:46:40 c_lwxmqf gate digits=1 → offer").
 * - File: data/calls.log (JSON lines, gitignored with data/).
 * - Memory: last 300 entries for GET /api/calls/log (localhost only; the tunnel guard blocks it).
 * - Errors/rejections also become a `call.error` event so they show up live on the dashboard timeline.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { safeRecord } from './session.js';

export interface CallLogEntry {
  at: string;
  caseId?: string;
  callSid?: string;
  kind: 'start' | 'webhook' | 'status' | 'reject' | 'error';
  step?: string;
  digits?: string;
  callStatus?: string;
  outcome: string; // e.g. "→ offer", "hangup", "403 bad signature", error message
}

const here = path.dirname(fileURLToPath(import.meta.url));
const FILE = path.resolve(here, '../../../data/calls.log');
const recent: CallLogEntry[] = [];

export function callLog(e: Omit<CallLogEntry, 'at'>): void {
  const entry: CallLogEntry = { at: new Date().toISOString(), ...e };
  recent.push(entry);
  if (recent.length > 300) recent.shift();
  const t = entry.at.slice(11, 19);
  const bits = [entry.caseId ?? '-', entry.step, entry.digits !== undefined && entry.digits !== '' ? `digits=${entry.digits}` : '', entry.callStatus ? `status=${entry.callStatus}` : '']
    .filter(Boolean).join(' ');
  const line = `[call] ${t} ${entry.kind.toUpperCase()} ${bits} ${entry.outcome}`;
  (entry.kind === 'reject' || entry.kind === 'error' ? console.error : console.log)(line);
  try { fs.appendFileSync(FILE, JSON.stringify(entry) + '\n'); } catch { /* logging must never break a call */ }
  if ((entry.kind === 'reject' || entry.kind === 'error') && entry.caseId) {
    safeRecord(entry.caseId, 'call.error', { step: entry.step, reason: entry.outcome });
  }
}

export const recentCallLog = (limit = 100) => recent.slice(-limit);
