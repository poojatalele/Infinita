import express, { type Request, type Response, type NextFunction } from 'express';
import multer from 'multer';
import { bus, type BusMessage } from './bus.js';
import { importCsv, listCases } from './cases.js';
import fs from 'node:fs';
import path from 'node:path';
import { DATA_DIR, resetAll } from './db.js';
import { CaseNotFoundError, getCase, listEvents, recordEvent } from './events.js';
import { acceptRide, approveRide, declineRide, listRides, listVolunteers, RideError, volunteerDetails } from './rides.js';

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 1_000_000 } });

export function coreRouter(): express.Router {
  const r = express.Router();

  r.get('/api/health', (_req, res) => { res.json({ ok: true, autoApprove: process.env.AUTO_APPROVE_RIDES === 'true' }); });

  r.post('/api/cases/import', upload.single('file'), (req, res) => {
    const text = req.file ? req.file.buffer.toString('utf8') : typeof req.body?.csv === 'string' ? req.body.csv : '';
    if (!text) { res.status(400).json({ imported: 0, errors: [{ row: 0, message: 'Nessun file CSV ricevuto' }] }); return; }
    const replace = req.query.replace === '1' || req.query.replace === 'true';
    res.json(importCsv(text, { replace }));
  });

  r.get('/api/cases', (_req, res) => { res.json(listCases()); });
  r.get('/api/cases/:id', (req, res) => { res.json({ ...getCase(req.params.id), events: listEvents(req.params.id) }); });
  r.post('/api/cases/:id/attendance', (req, res) => {
    recordEvent(req.params.id, 'attendance.marked', { attended: Boolean(req.body?.attended) });
    res.json(getCase(req.params.id));
  });

  r.get('/api/events', (req, res) => { res.json(listEvents(undefined, Number(req.query.limit ?? 200))); });
  r.get('/api/rides', (_req, res) => { res.json(listRides()); });
  r.get('/api/volunteers', (_req, res) => { res.json(listVolunteers().map(({ ntfy_topic, phone, ...v }) => ({ ...v, ntfy_topic }))); });

  r.get('/api/events/stream', (req, res) => {
    res.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
    res.flushHeaders();
    res.write(`retry: 2000\n\n`);
    const send = (m: BusMessage | { type: 'reload'; reason: string }) => res.write(`data: ${JSON.stringify(m)}\n\n`);
    const onEvent = (m: BusMessage) => send(m);
    const onReload = (m: { reason: string }) => send({ type: 'reload', reason: m.reason });
    bus.on('event', onEvent);
    bus.on('reload', onReload);
    const ping = setInterval(() => res.write(`: ping\n\n`), 15_000);
    req.on('close', () => { clearInterval(ping); bus.off('event', onEvent); bus.off('reload', onReload); });
  });

  r.post('/api/rides/:id/approve', async (req, res) => { res.json(await approveRide(req.params.id, 'coordinator')); });

  r.get('/api/rides/:id/accept', (req, res) => {
    const { ride, already } = acceptRide(req.params.id, String(req.query.v ?? ''), String(req.query.t ?? ''));
    const d = volunteerDetails(ride);
    const details = `<dl style="text-align:left;margin:1.2rem 0;padding:1rem 1.2rem;border:1px solid #1A1A1A;border-radius:16px;background:#F0D7FF">
<dt><b>Chi</b></dt><dd>${esc(d.who)}</dd><dt><b>Quando</b></dt><dd>${esc(d.when)} (${esc(d.how)})</dd>
<dt><b>Ritrovo</b></dt><dd>${esc(d.from)}</dd><dt><b>Destinazione</b></dt><dd>${esc(d.to)}</dd></dl>
<p style="font-size:16px">Dati riservati: non condividerli e cancella questo messaggio dopo l’accompagnamento. Non chiedere dell’esame o della salute. Per qualsiasi necessità chiama il coordinatore; in emergenza il 112.</p>`;
    res.set('Cache-Control', 'no-store');
    res.type('html').send(page('Grazie!', (already ? 'Avevi già accettato.' : 'Hai accettato. Il coordinatore è stato avvisato.') + details));
  });
  r.get('/api/rides/:id/decline', (req, res) => {
    declineRide(req.params.id, String(req.query.v ?? ''), String(req.query.t ?? ''));
    res.type('html').send(page('Nessun problema', 'Abbiamo avvisato il coordinatore, che chiederà a un altro volontario.'));
  });

  // Dev/testing only: inject an event as if the voice module had sent it.
  r.post('/api/dev/event', (req, res) => {
    if (process.env.NODE_ENV === 'production') { res.status(404).end(); return; }
    const { caseId, type, payload } = req.body ?? {};
    recordEvent(String(caseId), type, payload ?? {});
    res.json(getCase(String(caseId)));
  });

  r.post('/api/demo/load-sample', (_req, res) => {
    res.json(importCsv(fs.readFileSync(path.join(DATA_DIR, 'sample-cases.csv'), 'utf8'), { replace: true }));
  });

  r.post('/api/demo/reset', (_req, res) => {
    resetAll();
    bus.emit('reload', { reason: 'reset' });
    res.json({ ok: true });
  });

  return r;
}

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction): void {
  const status = err instanceof CaseNotFoundError ? 404 : err instanceof RideError ? err.status : 500;
  const message = err instanceof Error ? err.message : String(err);
  if (status === 500) console.error(err);
  if (req.method === 'GET' && req.path.startsWith('/api/rides/')) {
    res.status(status).type('html').send(page('Attenzione', message));
    return;
  }
  res.status(status).json({ error: message });
}

const esc = (x: string) => x.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]!);

function page(title: string, text: string): string {
  return `<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#FFFFEB;color:#1A1A1A;font:20px/1.5 system-ui,sans-serif;padding:24px}
main{max-width:28rem;text-align:center}h1{font:500 2.4rem/1.1 Georgia,serif;margin:0 0 .5rem}</style></head>
<body><main><h1>${title}</h1><div>${text}</div></main></body></html>`;
}
