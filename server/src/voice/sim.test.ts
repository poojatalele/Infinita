import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import express from 'express';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { openDb } from '../core/db.js';
import { importCsv, listCases } from '../core/cases.js';
import { getCase, listEvents } from '../core/events.js';
import { mount } from './index.js';
import { simReset } from './session.js';

const CSV = `first_name,last_name,gender,phone,screening,centre,slot_at,alt_slot_at,address
Rosa,Esposito,F,+390000000001,mammografia,"Centro Demo A, Via Toledo 10",2026-12-10T10:00,2026-12-11T11:00,"Via Dimostrativa 12, Napoli"
`;

let server: Server;
let base = '';
beforeAll(async () => {
  const app = express();
  app.use(express.json());
  mount(app);
  server = app.listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(() => server.close());

let id = '';
beforeEach(() => {
  process.env.NTFY_DISABLED = '1';
  openDb(':memory:');
  simReset();
  importCsv(CSV);
  id = listCases()[0].id;
});

const key = (k: string, caseId = id) =>
  fetch(`${base}/api/sim/${caseId}/key`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ key: k }) });
const types = () => listEvents(id).map((e) => e.type);

describe('/api/sim', () => {
  it('1 → 1 → 2 → 1 (consent) drives Core end to end', async () => {
    for (const k of ['1', '1', '2', '1']) expect((await key(k)).status).toBe(200);
    expect(types()).toEqual([
      'call.started', 'call.answered',
      'call.key', 'call.identity_confirmed',
      'call.key', 'slot.confirmed',
      'call.key',
      'call.key', 'transport.chosen', 'ride.created', 'call.ended',
    ]);
    const c = getCase(id);
    expect(c.status).toBe('ride_pending');
    expect(c.transport).toBe('walk');
  });

  it('1 → 2 → 1 reschedules', async () => {
    for (const k of ['1', '2', '1', '1']) await key(k);
    expect(getCase(id).slot_at).toBe('2026-12-11T11:00');
    expect(getCase(id).transport).toBe('alone');
  });

  it('0 hangs up; next key starts a fresh call', async () => {
    const body = await (await key('0')).json();
    expect(body.hangup).toBe(true);
    expect(getCase(id).status).toBe('wrong_number');
    await key('1');
    expect(types().filter((t) => t === 'call.started')).toHaveLength(2);
  });

  it('3 at the offer → callback', async () => {
    await key('1');
    const body = await (await key('3')).json();
    expect(body.hangup).toBe(true);
    expect(getCase(id).status).toBe('callback_requested');
  });

  it('unknown case → 404, bad key → 400', async () => {
    expect((await key('1', 'c_nope')).status).toBe(404);
    expect((await key('12')).status).toBe(400);
  });
});
