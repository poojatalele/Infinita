import express, { Router, type Express } from 'express';
import { dynamicLines, isStep, prompt, STATIC, type Line } from './machine.js';
import { AUDIO_ROOT, audioStatus, ensureAll, ensureAudio } from './audio.js';
import { emit, markCallStarted, press, safeGetCase, safeRecord, simKey, simReset, simStart, wasEndedByMachine } from './session.js';
import { gatherXml, hangupXml } from './twiml.js';
import { placeCall, twilioConfigured, verifyTwilio } from './twilio.js';
import { callLog, recentCallLog } from './calllog.js';

/** Per-case lines in both normal and slow (retry) variants. */
function caseLines(caseId: string): Line[] {
  const c = safeGetCase(caseId);
  if (!c) return [];
  return dynamicLines(c).flatMap((text) => [{ text }, { text, slow: true }]);
}

const SORRY: Line[] = [{ id: 'bye_callback', text: STATIC.bye_callback }];

export function voiceRouter(): Router {
  const r = Router();

  r.use('/audio', express.static(AUDIO_ROOT, { fallthrough: false, maxAge: '1h' }));

  // ---------- Browser keypad fallback (same state machine as the phone) ----------
  r.post('/api/sim/:caseId/key', (req, res) => {
    const key = String(req.body?.key ?? '');
    if (!/^[0-9*#]$/.test(key)) return void res.status(400).json({ error: 'key must be one digit' });
    const out = simKey(req.params.caseId, key);
    if (!out) return void res.status(404).json({ error: 'case not found' });
    res.json(out);
  });
  r.post('/api/sim/:caseId/start', (req, res) => {
    const out = simStart(req.params.caseId);
    if (!out) return void res.status(404).json({ error: 'case not found' });
    res.json({ step: out.step, say: out.say.map((l) => l.text) });
  });
  r.post('/api/sim/reset', (_req, res) => { simReset(); res.json({ ok: true }); });

  // ---------- Real calls ----------
  r.get('/api/calls/log', (req, res) => res.json(recentCallLog(Number(req.query.limit ?? 100))));
  r.get('/api/calls/status', (_req, res) => res.json({ twilio: twilioConfigured() ?? 'ok', audio: audioStatus() }));

  r.post('/api/calls/start', async (req, res) => {
    const caseId = String(req.body?.caseId ?? '');
    const c = safeGetCase(caseId);
    if (!c) return void res.status(400).json({ error: 'unknown caseId' });
    const missing = twilioConfigured();
    if (missing) return void res.status(503).json({ error: `Telefonia non configurata (${missing}). Usa la tastiera.` });

    // The greeting must be ready before she answers; the rest finishes while it rings.
    const lines = caseLines(caseId);
    await ensureAudio(lines[0], 8_000);
    void ensureAll(lines.slice(1));
    try {
      const callSid = await placeCall(c.phone, caseId);
      markCallStarted(caseId);
      safeRecord(caseId, 'call.started', { callSid, mode: 'twilio' });
      callLog({ kind: 'start', caseId, callSid, outcome: `dialing ${c.phone.slice(0, 4)}…${c.phone.slice(-2)}` });
      res.json({ callSid });
    } catch (e) {
      callLog({ kind: 'error', caseId, outcome: `placeCall failed: ${(e as Error).message}` });
      res.status(502).json({ error: (e as Error).message });
    }
  });

  // Pre-generate a case's audio without calling (e.g. right after CSV import).
  r.post('/api/calls/prepare', async (req, res) => {
    const lines = caseLines(String(req.body?.caseId ?? ''));
    res.json({ ready: await ensureAll(lines), total: lines.length });
  });

  r.post('/webhooks/twilio/voice/:caseId/:step', verifyTwilio, (req, res) => {
    res.type('text/xml');
    const caseId = String(req.params.caseId), step = String(req.params.step);
    try {
      const callSid = req.body?.CallSid ? String(req.body.CallSid) : undefined;
      const digits = String(req.body?.Digits ?? '');
      if (step === 'answer') {
        const c = safeGetCase(caseId);
        if (!c) { callLog({ kind: 'error', caseId, step, callSid, outcome: 'case not found → hangup' }); return void res.send(hangupXml(SORRY)); }
        callLog({ kind: 'webhook', caseId, step, callSid, outcome: '→ gate (greeting)' });
        return void res.send(gatherXml(caseId, 'gate', prompt('gate', c)));
      }
      if (!isStep(step)) { callLog({ kind: 'error', caseId, step, callSid, outcome: 'unknown step → hangup' }); return void res.send(hangupXml(SORRY)); }
      const out = press(caseId, step, digits);
      if (!out) { callLog({ kind: 'error', caseId, step, digits, callSid, outcome: 'no state for case → hangup' }); return void res.send(hangupXml(SORRY)); }
      const { result } = out;
      callLog({ kind: 'webhook', caseId, step, digits: digits || '(none/timeout)', callSid, outcome: result.hangup ? 'hangup (goodbye)' : `→ ${result.next}` });
      res.send(result.hangup ? hangupXml(result.say) : gatherXml(caseId, result.next!, result.say));
    } catch (e) {
      callLog({ kind: 'error', caseId, step, outcome: `exception: ${(e as Error).message} → hangup` });
      console.error('[voice] webhook error:', e);
      res.send(hangupXml(SORRY)); // never a 500 to Twilio: she'd hear "an application error has occurred"
    }
  });

  r.post('/webhooks/twilio/status/:caseId', verifyTwilio, (req, res) => {
    const caseId = String(req.params.caseId);
    const status = String(req.body?.CallStatus ?? '');
    const callSid = String(req.body?.CallSid ?? '');
    callLog({ kind: 'status', caseId, callSid, callStatus: status, outcome: req.body?.ErrorCode ? `twilio error ${req.body.ErrorCode}` : '' });
    if (status === 'ringing') safeRecord(caseId, 'call.ringing', { callSid });
    else if (status === 'in-progress') safeRecord(caseId, 'call.answered', { callSid });
    else if (['completed', 'busy', 'no-answer', 'failed', 'canceled'].includes(status)) {
      // The machine already emitted call.ended on a normal goodbye; only cover hang-ups and failures.
      if (!(status === 'completed' && wasEndedByMachine(caseId))) {
        emit(caseId, [{ type: 'call.ended', payload: { reason: status === 'completed' ? 'caller-hangup' : status, callSid, duration: req.body?.CallDuration } }]);
      }
    }
    res.status(204).end();
  });

  return r;
}

export function mount(app: Express): void {
  app.use(voiceRouter());
}
