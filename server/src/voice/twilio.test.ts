import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import express from 'express';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { openDb } from '../core/db.js';
import { importCsv, listCases } from '../core/cases.js';
import { getCase, listEvents } from '../core/events.js';
import { mount } from './index.js';
import { expectedSignature } from './twilio.js';

const CSV = `first_name,last_name,gender,phone,screening,centre,slot_at,alt_slot_at,address
Gennaro,Russo,M,+390000000002,sangue occulto,"Farmacia Demo Vomero, Via Scarlatti 40",2026-12-09T09:30,2026-12-10T16:00,"Via Esempio 3, Napoli"
`;

let server: Server;
let base = '';
beforeAll(async () => {
  process.env.SKIP_TWILIO_SIG = '1';
  process.env.PUBLIC_BASE_URL = 'https://demo.ngrok.app';
  delete process.env.ELEVENLABS_API_KEY; // force <Say> fallback, no network
  const app = express();
  app.use(express.urlencoded({ extended: false }));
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
  importCsv(CSV);
  id = listCases()[0].id;
});

const hook = (path: string, form: Record<string, string> = {}) =>
  fetch(`${base}${path}`, { method: 'POST', body: new URLSearchParams(form) }).then(async (r) => ({ status: r.status, body: await r.text() }));

describe('Twilio webhooks', () => {
  it('answer → gate Gather with the name, nothing about screening', async () => {
    const { body } = await hook(`/webhooks/twilio/voice/${id}/answer`);
    expect(body).toContain('<Gather input="dtmf" numDigits="1" timeout="6"');
    expect(body).toContain(`action="https://demo.ngrok.app/webhooks/twilio/voice/${id}/gate"`);
    expect(body).toContain('il signor Gennaro Russo');
    expect(body).toContain('language="it-IT"');
    expect(body).not.toMatch(/sangue|dicembre/);
  });

  it('1 → 1 → 2 full call, then status completed does not duplicate call.ended', async () => {
    let r = await hook(`/webhooks/twilio/voice/${id}/gate`, { Digits: '1' });
    expect(r.body).toContain('mercoledì 9 dicembre alle nove e mezza');
    expect(r.body).toContain('richiamato');
    r = await hook(`/webhooks/twilio/voice/${id}/offer`, { Digits: '1' });
    expect(r.body).toContain('/transport"');
    r = await hook(`/webhooks/twilio/voice/${id}/transport`, { Digits: '2' });
    expect(r.body).toContain('/consent_walk"');
    r = await hook(`/webhooks/twilio/voice/${id}/consent_walk`, { Digits: '1' });
    expect(r.body).toContain('<Hangup/>');
    await hook(`/webhooks/twilio/status/${id}`, { CallStatus: 'completed', CallSid: 'CA1' });
    expect(listEvents(id).filter((e) => e.type === 'call.ended')).toHaveLength(1);
    expect(getCase(id).status).toBe('ride_pending');
  });

  it('timeout (no Digits) → slower repeat, then callback', async () => {
    let r = await hook(`/webhooks/twilio/voice/${id}/gate`);
    expect(r.body).toContain('/gate_r"');
    expect(r.body).toContain('prosody rate="80%"');
    r = await hook(`/webhooks/twilio/voice/${id}/gate_r`);
    expect(r.body).toContain('<Hangup/>');
    expect(getCase(id).status).toBe('callback_requested');
  });

  it('status callbacks map to events; no-answer marks the case', async () => {
    await hook(`/webhooks/twilio/status/${id}`, { CallStatus: 'ringing' });
    await hook(`/webhooks/twilio/status/${id}`, { CallStatus: 'no-answer' });
    expect(listEvents(id).map((e) => e.type)).toEqual(['call.ringing', 'call.ended']);
    expect(getCase(id).status).toBe('no_answer');
  });

  it('unknown case or step never 500s', async () => {
    for (const p of ['/webhooks/twilio/voice/c_nope/answer', '/webhooks/twilio/voice/c_nope/gate', `/webhooks/twilio/voice/${id}/bogus`]) {
      const r = await hook(p, { Digits: '1' });
      expect(r.status).toBe(200);
      expect(r.body).toContain('<Hangup/>');
    }
  });

  it('/api/calls/start without Twilio creds → 503 with a readable message', async () => {
    delete process.env.TWILIO_ACCOUNT_SID;
    const r = await fetch(`${base}/api/calls/start`, { method: 'POST', body: new URLSearchParams({ caseId: id }) });
    expect(r.status).toBe(503);
  });
});

describe('signature', () => {
  it('matches the Twilio docs example', () => {
    const sig = expectedSignature('12345', 'https://mycompany.com/myapp.php?foo=1&bar=2', {
      CallSid: 'CA1234567890ABCDE', Caller: '+14158675310', Digits: '1234', From: '+14158675310', To: '+18005551212',
    });
    expect(sig).toBe('GvWf1cFY/Q7PnoempGyD5oXAezc=');
  });
});

describe('trial unsigned fallback', () => {
  it('accepts an unsigned webhook only for a CallSid we placed, even after a restart (read from the DB)', async () => {
    const { recordEvent } = await import('../core/events.js');
    process.env.SKIP_TWILIO_SIG = '0';
    process.env.TWILIO_TRIAL_UNSIGNED = '1';
    process.env.TWILIO_ACCOUNT_SID = 'ACtest';
    try {
      recordEvent(id, 'call.started', { callSid: 'CAplaced', mode: 'twilio' }); // not in the in-memory map
      const ok = await hook(`/webhooks/twilio/voice/${id}/answer`, { AccountSid: 'ACtest', CallSid: 'CAplaced' });
      expect(ok.status).toBe(200);
      const bad = await hook(`/webhooks/twilio/voice/${id}/answer`, { AccountSid: 'ACtest', CallSid: 'CAforged' });
      expect(bad.status).toBe(403);
      expect(listEvents(id).some((e) => e.type === 'call.error')).toBe(true);
    } finally {
      process.env.SKIP_TWILIO_SIG = '1';
      delete process.env.TWILIO_TRIAL_UNSIGNED;
    }
  });
});
