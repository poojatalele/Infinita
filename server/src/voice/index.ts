import { Router, type Express } from 'express';
import { simKey, simReset, simStart } from './session.js';

export function voiceRouter(): Router {
  const r = Router();

  // Browser-keypad fallback. Same state machine as the phone. The first key on a
  // case with no active session starts a simulated call at the gate.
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

  return r;
}

export function mount(app: Express): void {
  app.use(voiceRouter());
}
