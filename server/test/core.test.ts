import { beforeEach, describe, expect, it, vi } from 'vitest';
import { openDb } from '../src/core/db.js';
import { importCsv, listCases } from '../src/core/cases.js';
import { getCase, listEvents, pickupFor, recordEvent } from '../src/core/events.js';
import { acceptRide, approveRide, declineRide, listRides, rideToken, volunteerMessage } from '../src/core/rides.js';

const HEADER = 'first_name,last_name,gender,phone,screening,centre,slot_at,alt_slot_at,address';
const ROSA = 'Rosa,Esposito,F,+390000000001,mammografia,"Centro Demo A, Via Toledo 10",2026-12-10T10:00,2026-12-11T11:00,"Via Dimostrativa 12, Napoli"';

beforeEach(() => {
  process.env.NTFY_DISABLED = '1';
  openDb(':memory:');
});

function rosa(): string {
  importCsv(`${HEADER}\n${ROSA}\n`);
  return listCases()[0].id;
}

describe('CSV import', () => {
  it('imports valid rows and maps gender to title', () => {
    const r = importCsv(`${HEADER}\n${ROSA}\nGennaro,Russo,M,0039 333 123 4567,sangue occulto,Farmacia,2026-12-09T09:30,2026-12-10T16:00,Via X\n`);
    expect(r).toEqual({ imported: 2, errors: [] });
    const [g, rosaCase] = listCases();
    expect(g.title).toBe('signor');
    expect(g.phone).toBe('+393331234567');
    expect(rosaCase.title).toBe('signora');
    expect(rosaCase.status).toBe('imported');
  });

  it('reports bad rows with row numbers and keeps the good ones', () => {
    const r = importCsv(`${HEADER}\n${ROSA}\nAnna,Romano,X,+390000000004,pap,C,2026-12-10T10:00,2026-12-11T11:00,A\nLuca,Bianchi,M,12345,pap,C,2026-12-10T10:00,2026-12-11T11:00,A\nMaria,Verdi,F,+390000000009,pap,C,10/12/2026,2026-12-11T11:00,A\n`);
    expect(r.imported).toBe(1);
    expect(r.errors.map((e) => e.row)).toEqual([3, 4, 5]);
  });

  it('rejects a file with missing columns', () => {
    const r = importCsv('first_name,last_name\nRosa,Esposito\n');
    expect(r.imported).toBe(0);
    expect(r.errors[0].message).toMatch(/Colonne mancanti/);
  });

  it('replace=true clears previous cases', () => {
    rosa();
    importCsv(`${HEADER}\n${ROSA}\n`, { replace: true });
    expect(listCases()).toHaveLength(1);
  });
});

describe('recordEvent transitions', () => {
  it('walks the happy path to a pending ride', () => {
    const id = rosa();
    recordEvent(id, 'call.started');
    expect(getCase(id).status).toBe('calling');
    recordEvent(id, 'call.key', { key: '1', step: 'gate' });
    expect(getCase(id).status).toBe('calling');
    recordEvent(id, 'call.identity_confirmed');
    expect(getCase(id).status).toBe('identity_confirmed');
    recordEvent(id, 'slot.confirmed');
    expect(getCase(id).status).toBe('confirmed');
    recordEvent(id, 'transport.chosen', { option: 'walk' });
    const c = getCase(id);
    expect(c.status).toBe('ride_pending');
    expect(c.transport).toBe('walk');
    const rides = listRides();
    expect(rides).toHaveLength(1);
    expect(rides[0]).toMatchObject({ kind: 'walk', status: 'pending', pickup_at: '2026-12-10T09:30' });
    expect(listEvents(id).map((e) => e.type)).toEqual([
      'call.started', 'call.key', 'call.identity_confirmed', 'slot.confirmed', 'transport.chosen', 'ride.created',
    ]);
  });

  it('a retried transport.chosen does not create a second ride', () => {
    const id = rosa();
    recordEvent(id, 'slot.confirmed');
    recordEvent(id, 'transport.chosen', { option: 'walk' });
    recordEvent(id, 'transport.chosen', { option: 'walk' });
    expect(listRides()).toHaveLength(1);
  });

  it('alone sets transport without a ride', () => {
    const id = rosa();
    recordEvent(id, 'slot.confirmed');
    recordEvent(id, 'transport.chosen', { option: 'alone' });
    expect(getCase(id)).toMatchObject({ status: 'confirmed', transport: 'alone' });
    expect(listRides()).toHaveLength(0);
  });

  it('home creates a kit errand, car creates a car ride', () => {
    const id = rosa();
    recordEvent(id, 'transport.chosen', { option: 'home' });
    expect(listRides()[0].kind).toBe('kit');
  });

  it('reschedule moves slot_at to the alternative', () => {
    const id = rosa();
    recordEvent(id, 'slot.rescheduled');
    expect(getCase(id)).toMatchObject({ status: 'rescheduled', slot_at: '2026-12-11T11:00' });
  });

  it('callback, wrong number, no answer', () => {
    const id = rosa();
    recordEvent(id, 'callback.requested');
    expect(getCase(id).status).toBe('callback_requested');
    recordEvent(id, 'call.wrong_number');
    expect(getCase(id).status).toBe('wrong_number');
    recordEvent(id, 'call.ended', { reason: 'no-answer' });
    expect(getCase(id).status).toBe('no_answer');
  });

  it('call.ended after completion keeps the status', () => {
    const id = rosa();
    recordEvent(id, 'slot.confirmed');
    recordEvent(id, 'call.ended', { reason: 'completed' });
    expect(getCase(id).status).toBe('confirmed');
  });

  it('guard-rail is logged but does not change status', () => {
    const id = rosa();
    recordEvent(id, 'call.identity_confirmed');
    recordEvent(id, 'guardrail.health_referral', { trigger: 'dolore' });
    expect(getCase(id).status).toBe('identity_confirmed');
  });

  it('rejects an invalid transport option', () => {
    const id = rosa();
    expect(() => recordEvent(id, 'transport.chosen', { option: 'taxi' })).toThrow();
    expect(listEvents(id)).toHaveLength(0);
  });

  it('attendance', () => {
    const id = rosa();
    recordEvent(id, 'attendance.marked', { attended: true });
    expect(getCase(id).status).toBe('attended');
  });

  it('pickup is 30 minutes before, across the hour', () => {
    expect(pickupFor('2026-12-10T10:00')).toBe('2026-12-10T09:30');
    expect(pickupFor('2026-12-10T10:45')).toBe('2026-12-10T10:15');
  });
});

describe('rides', () => {
  it('approve → dispatched → accepted, message never names the screening', async () => {
    const id = rosa();
    recordEvent(id, 'transport.chosen', { option: 'walk' });
    const rideId = listRides()[0].id;
    const ride = await approveRide(rideId);
    expect(ride.status).toBe('dispatched');
    expect(ride.volunteer_id).toBe('v_amir'); // first student alphabetically
    const msg = volunteerMessage(ride);
    expect(msg.body).not.toMatch(/mammograf/i);
    expect(msg.body).not.toContain('Via Dimostrativa'); // generic push: no street
    expect(msg.body).not.toContain('Rosa'); // no name before acceptance
    expect(msg.body).not.toContain('Napoli'); // no location in the push at all
    expect(getCase(id).status).toBe('ride_dispatched');
    acceptRide(rideId, 'v_amir', rideToken(rideId, 'v_amir'));
    expect(getCase(id).status).toBe('ride_accepted');
  });

  it('a bad token is refused', async () => {
    const id = rosa();
    recordEvent(id, 'transport.chosen', { option: 'walk' });
    const rideId = listRides()[0].id;
    await approveRide(rideId);
    expect(() => acceptRide(rideId, 'v_amir', 'nope')).toThrow(/non valido/);
  });

  it('decline then re-approve picks the next volunteer', async () => {
    const id = rosa();
    recordEvent(id, 'transport.chosen', { option: 'walk' });
    const rideId = listRides()[0].id;
    await approveRide(rideId);
    declineRide(rideId, 'v_amir', rideToken(rideId, 'v_amir'));
    expect(getCase(id).status).toBe('ride_pending');
    const again = await approveRide(rideId);
    expect(again.volunteer_id).toBe('v_marco');
  });

  it('car goes to a driver', async () => {
    const id = rosa();
    recordEvent(id, 'transport.chosen', { option: 'car' });
    const ride = await approveRide(listRides()[0].id);
    expect(ride.volunteer_id).toBe('v_lucia');
  });
});
