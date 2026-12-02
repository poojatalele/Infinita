import crypto from 'node:crypto';
import { getDb } from './db.js';
import { bus, type BusMessage } from './bus.js';
import { getCase, listEvents, onRideCreated, recordEvent } from './events.js';
import { sendPush } from './notify.js';
import type { Ride, Volunteer } from './types.js';

// Accept/decline links are public (ntfy + tunnel): never sign them with a missing or publicly known secret.
// If RIDE_TOKEN_SECRET is unset or a placeholder, use a random per-process secret (links die on restart: fail closed).
const KNOWN_BAD = new Set(['', 'change-me', 'dev-secret']);
const processSecret = crypto.randomBytes(32).toString('base64url');
let warned = false;
const secret = () => {
  const s = process.env.RIDE_TOKEN_SECRET ?? '';
  if (!KNOWN_BAD.has(s)) return s;
  if (!warned) { warned = true; console.warn('[rides] RIDE_TOKEN_SECRET unset or a placeholder: using a random per-process secret'); }
  return processSecret;
};
export const rideToken = (rideId: string, volunteerId: string) =>
  crypto.createHmac('sha256', secret()).update(`${rideId}:${volunteerId}`).digest('base64url').slice(0, 22);

export class RideError extends Error {
  constructor(message: string, public status = 400) { super(message); }
}

export function getRide(id: string): Ride {
  const r = getDb().prepare('SELECT * FROM rides WHERE id = ?').get(id) as Ride | undefined;
  if (!r) throw new RideError('Passaggio non trovato', 404);
  return r;
}

export function listRides(): Array<Ride & { volunteer_name: string | null }> {
  return getDb().prepare(`SELECT r.*, v.name AS volunteer_name FROM rides r
    LEFT JOIN volunteers v ON v.id = r.volunteer_id ORDER BY r.created_at DESC`).all() as Array<Ride & { volunteer_name: string | null }>;
}

export function listVolunteers(): Volunteer[] {
  return getDb().prepare('SELECT * FROM volunteers ORDER BY name').all() as Volunteer[];
}

function setRide(id: string, patch: Partial<Ride>): void {
  const sets = Object.keys(patch).map((k) => `${k} = @${k}`).join(', ');
  getDb().prepare(`UPDATE rides SET ${sets} WHERE id = @id`).run({ ...patch, id });
}

const MESI = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
function shortDate(iso: string): string {
  const [d, t] = iso.split('T');
  const [, m, day] = d.split('-').map(Number);
  return `${day} ${MESI[m - 1]} ore ${t}`;
}


/**
 * The PUSH a volunteer receives (goes through ntfy, a third party): generic on purpose.
 * Area, day/time and kind of help only. No name, no street address, no destination, never the screening.
 */
export function volunteerMessage(ride: Ride): { title: string; body: string } {
  const when = shortDate(ride.pickup_at);
  // No location at all: free-text addresses can't be safely coarsened (Codex review). Area is visible only after Accetto.
  if (ride.kind === 'kit') return { title: 'Nuova commissione', body: `${when} · ritiro e consegna di un kit. Dettagli dopo «Accetto».` };
  const how = ride.kind === 'car' ? 'in auto' : 'a piedi';
  return { title: 'Nuova richiesta di accompagnamento', body: `${when} · ${how}. Dettagli dopo «Accetto».` };
}

/** Shown ONLY to the assigned volunteer, only after they accept (consented to in the call). Still never the screening. */
export function volunteerDetails(ride: Ride): { who: string; when: string; from: string; to: string; how: string } {
  const c = getCase(ride.case_id);
  return {
    who: `${c.title === 'signora' ? 'Signora' : 'Signor'} ${c.first_name}`,
    when: shortDate(ride.pickup_at),
    from: c.address,
    to: ride.kind === 'kit' ? 'Farmacia di zona, poi a domicilio' : c.centre,
    how: ride.kind === 'car' ? 'in auto' : ride.kind === 'kit' ? 'commissione' : 'a piedi',
  };
}

function declinedBy(rideId: string): Set<string> {
  const ids = listEvents(getRide(rideId).case_id)
    .filter((e) => e.type === 'ride.declined' && e.payload.rideId === rideId)
    .map((e) => String(e.payload.volunteerId));
  return new Set(ids);
}

function pickVolunteer(ride: Ride): Volunteer | undefined {
  const kind = ride.kind === 'car' ? 'driver' : 'student';
  const skip = declinedBy(ride.id);
  return listVolunteers().find((v) => v.active && v.kind === kind && !skip.has(v.id));
}

/** Coordinator approval: picks a volunteer, sends the push, marks dispatched. */
export async function approveRide(id: string, by: 'coordinator' | 'auto' = 'coordinator'): Promise<Ride> {
  const ride = getRide(id);
  if (!['pending', 'declined'].includes(ride.status)) throw new RideError(`Passaggio già ${ride.status}`, 409);
  const v = pickVolunteer(ride);
  if (!v) throw new RideError('Nessun volontario disponibile: contattare l’associazione', 409);

  setRide(id, { status: 'approved', volunteer_id: v.id });
  recordEvent(ride.case_id, 'ride.approved', { rideId: id, by, volunteerId: v.id, volunteerName: v.name });

  const msg = volunteerMessage(getRide(id));
  const base = (process.env.PUBLIC_BASE_URL || `http://localhost:${process.env.PORT || 3001}`).replace(/\/$/, '');
  const t = rideToken(id, v.id);
  const push = await sendPush(v, {
    ...msg,
    tags: ['handshake'],
    actions: [
      { label: 'Accetto', url: `${base}/api/rides/${id}/accept?v=${v.id}&t=${t}` },
      { label: 'Non posso', url: `${base}/api/rides/${id}/decline?v=${v.id}&t=${t}` },
    ],
  });

  setRide(id, { status: 'dispatched' });
  recordEvent(ride.case_id, 'ride.dispatched', {
    rideId: id, volunteerId: v.id, volunteerName: v.name, title: msg.title, body: msg.body,
    push: push.ok ? 'sent' : 'failed', pushError: push.error, token: t,
  });
  return getRide(id);
}

function checkResponder(id: string, volunteerId: string, token: string): Ride {
  const ride = getRide(id);
  const expected = rideToken(id, volunteerId);
  const ok = token.length === expected.length && crypto.timingSafeEqual(Buffer.from(token), Buffer.from(expected));
  if (!ok) throw new RideError('Link non valido', 403);
  if (ride.volunteer_id !== volunteerId) throw new RideError('Questo passaggio è stato assegnato a un altro volontario', 409);
  return ride;
}

export function acceptRide(id: string, volunteerId: string, token: string): { ride: Ride; already: boolean } {
  const ride = checkResponder(id, volunteerId, token);
  if (ride.status === 'accepted') return { ride, already: true };
  if (ride.status !== 'dispatched') throw new RideError(`Passaggio non più disponibile (${ride.status})`, 409);
  setRide(id, { status: 'accepted' });
  const v = listVolunteers().find((x) => x.id === volunteerId)!;
  recordEvent(ride.case_id, 'ride.accepted', { rideId: id, volunteerId, volunteerName: v.name });
  return { ride: getRide(id), already: false };
}

export function declineRide(id: string, volunteerId: string, token: string): Ride {
  const ride = checkResponder(id, volunteerId, token);
  if (ride.status !== 'dispatched') throw new RideError(`Passaggio non più disponibile (${ride.status})`, 409);
  setRide(id, { status: 'declined', volunteer_id: null });
  const v = listVolunteers().find((x) => x.id === volunteerId)!;
  recordEvent(ride.case_id, 'ride.declined', { rideId: id, volunteerId, volunteerName: v.name });
  return getRide(id);
}

/** Demo mode: approve automatically shortly after the call ends (or after a timeout). */
export function installAutoApprove(): void {
  onRideCreated((ride) => {
    if (process.env.AUTO_APPROVE_RIDES !== 'true') return;
    const delay = Number(process.env.AUTO_APPROVE_DELAY_MS ?? 3000);
    let fired = false;
    const fire = () => {
      if (fired) return;
      fired = true;
      bus.off('event', onEvent);
      clearTimeout(fallback);
      setTimeout(() => approveRide(ride.id, 'auto').catch((e) => console.warn('[auto-approve]', e.message)), delay);
    };
    const onEvent = (m: BusMessage) => { if (m.caseId === ride.case_id && m.type === 'call.ended') fire(); };
    bus.on('event', onEvent);
    const fallback = setTimeout(fire, 20_000);
  });
}
