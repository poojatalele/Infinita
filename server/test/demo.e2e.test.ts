import { once } from 'node:events';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import express from 'express';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { openDb } from '../src/core/db.js';
import { installAutoApprove } from '../src/core/rides.js';
import { coreRouter, errorHandler } from '../src/core/routes.js';
import { mount } from '../src/voice/index.js';

const csv = `first_name,last_name,gender,phone,screening,centre,slot_at,alt_slot_at,address
Rosa,Esposito,F,+390000000001,mammografia,Centro Demo A,2026-12-10T10:00,2026-12-11T11:00,Via Dimostrativa 12
`;
// ntfy topics are secrets and have no defaults any more: give the test volunteers throwaway topics before the DB seeds them.
for (const n of ['MARCO', 'AMIR', 'LUCIA']) process.env[`NTFY_TOPIC_${n}`] = `test-${n.toLowerCase()}`;

const pushes: Array<{ actions: string; body: string }> = [];
let server: Server;
let base: string;

beforeAll(async () => {
  openDb(':memory:');
  installAutoApprove();
  const app = express();
  app.use(express.json());
  app.post('/mock-ntfy/:topic', express.text({ type: '*/*' }), (req, res) => {
    pushes.push({ actions: req.get('actions') ?? '', body: req.body });
    res.sendStatus(200);
  });
  app.use(coreRouter());
  mount(app);
  app.use(errorHandler);
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(() => server?.close());
afterEach(() => vi.unstubAllEnvs());

function post(path: string, body?: object): Promise<Response> {
  return fetch(base + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(2000),
  });
}

type DemoEvent = { caseId: string; type: string; payload: Record<string, unknown> };

async function* readEvents(response: Response): AsyncGenerator<DemoEvent> {
  const reader = response.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  try {
    for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
      buffer += decoder.decode(chunk.value, { stream: true });
      const frames = buffer.split('\n\n');
      buffer = frames.pop() ?? '';
      for (const frame of frames) {
        if (frame.startsWith('data: ')) yield JSON.parse(frame.slice(6));
      }
    }
  } finally {
    await reader.cancel();
  }
}

it.each([false, true])('completes the demo with automatic approval set to %s', async (automatic) => {
  pushes.length = 0;
  vi.stubEnv('AUTO_APPROVE_RIDES', String(automatic));
  vi.stubEnv('AUTO_APPROVE_DELAY_MS', '10');
  vi.stubEnv('PUBLIC_BASE_URL', base);
  vi.stubEnv('NTFY_SERVER', `${base}/mock-ntfy`);
  vi.stubEnv('NTFY_DISABLED', '0');
  vi.stubEnv('RIDE_TOKEN_SECRET', 'isolated-local-test-only');
  expect((await post('/api/demo/reset')).ok).toBe(true);
  expect(await (await post('/api/cases/import', { csv })).json()).toEqual({ imported: 1, errors: [] });
  const [{ id: caseId }] = await (await fetch(base + '/api/cases')).json();
  const stream = await fetch(base + '/api/events/stream', { signal: AbortSignal.timeout(4000) });
  expect(stream.headers.get('content-type')).toContain('text/event-stream');
  const events = readEvents(stream);
  const seen: DemoEvent[] = [];
  try {
    for (const key of ['1', '1', '2', '1']) {
      expect((await post(`/api/sim/${caseId}/key`, { key })).ok).toBe(true);
    }
    const rides = await (await fetch(base + '/api/rides')).json();
    expect(rides).toHaveLength(1);
    if (!automatic) {
      expect(rides[0].status).toBe('pending');
      expect(pushes).toHaveLength(0);
      expect((await post(`/api/rides/${rides[0].id}/approve`)).ok).toBe(true);
    }

    while (seen.at(-1)?.type !== 'ride.dispatched') {
      const item = await events.next();
      expect(item.done).toBe(false);
      seen.push(item.value);
    }
    expect(pushes).toHaveLength(1);
    expect(pushes[0].body).not.toContain('Via Dimostrativa 12'); // generic push, details only after Accetto
    expect(pushes[0].body).not.toMatch(/mammograf/i);
    const accept = pushes[0].actions.match(/http, Accetto, ([^,]+),/)?.[1];
    expect(accept).toBeDefined();
    const acceptance = await fetch(accept!);
    expect(acceptance.ok).toBe(true);
    const acceptHtml = await acceptance.text();
    expect(acceptHtml).toContain('Hai accettato');
    expect(acceptHtml).toContain('Via Dimostrativa 12'); // details revealed only after acceptance
    expect(acceptHtml).not.toMatch(/mammograf/i);
    const accepted = await events.next();
    expect(accepted.done).toBe(false);
    seen.push(accepted.value);

    const types = [
      'call.started', 'call.answered', 'call.key', 'call.identity_confirmed',
      'call.key', 'slot.confirmed', 'call.key', 'call.key', 'transport.chosen',
      'ride.created', 'call.ended', 'ride.approved', 'ride.dispatched', 'ride.accepted',
    ];
    expect(seen.map((event) => event.type)).toEqual(types);
    expect(seen.every((event) => event.caseId === caseId)).toBe(true);
    expect(seen.find((event) => event.type === 'ride.approved')?.payload.by).toBe(automatic ? 'auto' : 'coordinator');
    const final = await (await fetch(base + '/api/rides')).json();
    expect(final).toHaveLength(1);
    expect(final[0]).toMatchObject({ id: rides[0].id, status: 'accepted', kind: 'walk' });
    const person = await (await fetch(`${base}/api/cases/${caseId}`)).json();
    expect(person.status).toBe('ride_accepted');
    expect(person.events.map((event: DemoEvent) => event.type)).toEqual(types);
  } finally {
    await events.return(undefined);
  }
});
