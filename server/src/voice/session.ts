/**
 * Glue between the pure state machine and Core. Every Core call is wrapped:
 * a thrown error must never kill a live call.
 */
import { getCase, recordEvent } from '../core/events.js';
import type { Case, EventType } from '../core/types.js';
import { nextStep, prompt, type Line, type MachineEvent, type Result, type Step } from './machine.js';

export function safeRecord(caseId: string, type: EventType, payload?: Record<string, unknown>): boolean {
  try {
    recordEvent(caseId, type, payload);
    return true;
  } catch (e) {
    console.error(`[voice] recordEvent ${type} failed for ${caseId}:`, (e as Error).message);
    return false;
  }
}

export function safeGetCase(caseId: string): Case | null {
  try {
    return getCase(caseId);
  } catch (e) {
    console.error(`[voice] getCase ${caseId} failed:`, (e as Error).message);
    return null;
  }
}

/** Cases whose call.ended was already emitted by the machine, so the Twilio status callback doesn't duplicate it. */
const endedByMachine = new Set<string>();
export function markCallStarted(caseId: string): void { endedByMachine.delete(caseId); }
export function wasEndedByMachine(caseId: string): boolean { return endedByMachine.has(caseId); }

export function emit(caseId: string, events: MachineEvent[]): void {
  for (const e of events) {
    if (e.type === 'call.ended') endedByMachine.add(caseId);
    safeRecord(caseId, e.type, e.payload);
  }
}

/** Run one key press through the machine and emit its events. Returns null if the case is unknown. */
export function press(caseId: string, step: Step, key: string): { case: Case; result: Result } | null {
  const c = safeGetCase(caseId);
  if (!c) return null;
  let result: Result;
  try {
    result = nextStep(step, key, c);
  } catch (e) {
    // e.g. a malformed slot date in the CSV: don't crash, hand over to an operator.
    console.error(`[voice] nextStep failed for ${caseId}:`, (e as Error).message);
    result = { say: [{ id: 'bye_callback', text: 'Un operatore La richiamerà. Arrivederci.' }], events: [{ type: 'callback.requested' }, { type: 'call.ended', payload: { reason: 'completed' } }], hangup: true };
  }
  emit(caseId, result.events);
  return { case: c, result };
}

// ---------- Browser-keypad simulation: one in-memory session per case ----------
const simSteps = new Map<string, Step>();

export function simStart(caseId: string): { step: Step; say: Line[] } | null {
  const c = safeGetCase(caseId);
  if (!c) return null;
  markCallStarted(caseId);
  safeRecord(caseId, 'call.started', { mode: 'sim' });
  safeRecord(caseId, 'call.answered', { mode: 'sim' });
  simSteps.set(caseId, 'gate');
  return { step: 'gate', say: prompt('gate', c) };
}

export function simKey(caseId: string, key: string) {
  if (!simSteps.has(caseId) && !simStart(caseId)) return null;
  const step = simSteps.get(caseId)!;
  const r = press(caseId, step, key);
  if (!r) return null;
  if (r.result.hangup) simSteps.delete(caseId);
  else simSteps.set(caseId, r.result.next!);
  return { step, next: r.result.next ?? null, hangup: !!r.result.hangup, say: r.result.say.map((l) => l.text) };
}

export function simReset(): void { simSteps.clear(); }
