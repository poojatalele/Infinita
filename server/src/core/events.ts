import { getDb, newId, nowIso } from './db.js';
import { bus, type BusMessage } from './bus.js';
import type { Case, CaseStatus, EventRow, EventType, Ride, RideKind, Transport } from './types.js';

const TRANSPORTS: Transport[] = ['alone', 'walk', 'car', 'home'];
const RIDE_KIND: Record<Exclude<Transport, 'alone'>, RideKind> = { walk: 'walk', car: 'car', home: 'kit' };

export class CaseNotFoundError extends Error {
  constructor(id: string) { super(`case not found: ${id}`); }
}

export function getCase(caseId: string): Case {
  const row = getDb().prepare('SELECT * FROM cases WHERE id = ?').get(caseId) as Case | undefined;
  if (!row) throw new CaseNotFoundError(caseId);
  return row;
}

export function listEvents(caseId?: string, limit = 500): EventRow[] {
  const d = getDb();
  const rows = (caseId
    ? d.prepare('SELECT * FROM events WHERE case_id = ? ORDER BY id ASC LIMIT ?').all(caseId, limit)
    : d.prepare('SELECT * FROM (SELECT * FROM events ORDER BY id DESC LIMIT ?) ORDER BY id ASC').all(limit)
  ) as Array<Omit<EventRow, 'payload'> & { payload_json: string }>;
  return rows.map(({ payload_json, ...r }) => ({ ...r, payload: JSON.parse(payload_json) }));
}

function setCase(caseId: string, patch: Partial<Pick<Case, 'status' | 'transport' | 'slot_at'>>): void {
  const sets = Object.keys(patch).map((k) => `${k} = @${k}`);
  sets.push('updated_at = @updated_at');
  getDb().prepare(`UPDATE cases SET ${sets.join(', ')} WHERE id = @id`).run({ ...patch, updated_at: nowIso(), id: caseId });
}

/** Pickup time = 30 minutes before the slot, as a local ISO string (no timezone). */
export function pickupFor(slotAt: string): string {
  const [d, t = '00:00'] = slotAt.split('T');
  const [h, m] = t.split(':').map(Number);
  const total = h * 60 + m - 30;
  const hh = String(Math.floor(((total % 1440) + 1440) % 1440 / 60)).padStart(2, '0');
  const mm = String(((total % 60) + 60) % 60).padStart(2, '0');
  return `${d}T${hh}:${mm}`;
}

const statusEffects: Partial<Record<EventType, CaseStatus>> = {
  'call.started': 'calling',
  'call.identity_confirmed': 'identity_confirmed',
  'slot.confirmed': 'confirmed',
  'slot.rescheduled': 'rescheduled',
  'callback.requested': 'callback_requested',
  'call.wrong_number': 'wrong_number',
  'ride.dispatched': 'ride_dispatched',
  'ride.accepted': 'ride_accepted',
};

/**
 * The one entry point for state changes. Appends to the audit log, applies the
 * status/transport effect, broadcasts over SSE, and creates a ride when needed.
 */
export function recordEvent(caseId: string, type: EventType, payload: Record<string, unknown> = {}): void {
  const d = getDb();
  const at = nowIso();
  let ride: Ride | undefined;

  d.transaction(() => {
    const c = getCase(caseId);
    d.prepare('INSERT INTO events (case_id, at, type, payload_json) VALUES (?,?,?,?)').run(caseId, at, type, JSON.stringify(payload));

    const status = statusEffects[type];
    if (type === 'slot.rescheduled') {
      setCase(caseId, { status: 'rescheduled', slot_at: c.alt_slot_at });
    } else if (status) {
      setCase(caseId, { status });
    } else if (type === 'call.ended') {
      const reason = String(payload.reason ?? '');
      if (reason === 'no-answer' || reason === 'busy' || reason === 'failed') setCase(caseId, { status: 'no_answer' });
    } else if (type === 'ride.declined') {
      setCase(caseId, { status: 'ride_pending' });
    } else if (type === 'attendance.marked') {
      setCase(caseId, { status: payload.attended ? 'attended' : 'not_attended' });
    } else if (type === 'transport.chosen') {
      const option = payload.option as Transport;
      if (!TRANSPORTS.includes(option)) throw new Error(`invalid transport option: ${String(payload.option)}`);
      if (option === 'alone') {
        setCase(caseId, { transport: option });
      } else {
        const active = d.prepare(`SELECT id FROM rides WHERE case_id = ? AND status IN ('pending','approved','dispatched','accepted')`).get(caseId);
        if (active) return; // idempotent: a retried webhook must not create a second ride
        setCase(caseId, { transport: option, status: 'ride_pending' });
        const fresh = getCase(caseId);
        ride = {
          id: newId('r'), case_id: caseId, kind: RIDE_KIND[option], status: 'pending',
          volunteer_id: null, pickup_at: pickupFor(fresh.slot_at), created_at: at,
        };
        d.prepare(`INSERT INTO rides (id,case_id,kind,status,volunteer_id,pickup_at,created_at)
          VALUES (@id,@case_id,@kind,@status,@volunteer_id,@pickup_at,@created_at)`).run(ride);
      }
    }
  })();

  broadcast(caseId, type, payload, at);
  if (ride) {
    recordEvent(caseId, 'ride.created', { rideId: ride.id, kind: ride.kind });
    rideCreatedHook?.(ride);
  }
}

function broadcast(caseId: string, type: string, payload: Record<string, unknown>, at: string): void {
  const msg: BusMessage = { type, caseId, at, payload, case: getCase(caseId) };
  if (typeof payload.rideId === 'string') {
    msg.ride = getDb().prepare('SELECT * FROM rides WHERE id = ?').get(payload.rideId);
  }
  bus.emit('event', msg);
}

let rideCreatedHook: ((ride: Ride) => void) | undefined;
export function onRideCreated(fn: (ride: Ride) => void): void { rideCreatedHook = fn; }
