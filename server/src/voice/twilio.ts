/** Twilio REST + webhook signature, no SDK (keeps core's package.json untouched). */
import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import { baseUrl } from './twiml.js';
import { getDb } from '../core/db.js';
import { callLog } from './calllog.js';

export function twilioConfigured(): string | null {
  const missing = ['TWILIO_ACCOUNT_SID', 'TWILIO_AUTH_TOKEN', 'TWILIO_FROM', 'PUBLIC_BASE_URL'].filter((k) => !process.env[k]);
  return missing.length ? `missing ${missing.join(', ')}` : null;
}

export async function placeCall(to: string, caseId: string): Promise<string> {
  const sid = process.env.TWILIO_ACCOUNT_SID!;
  const token = process.env.TWILIO_AUTH_TOKEN!;
  const id = encodeURIComponent(caseId);
  const form = new URLSearchParams({
    To: to,
    From: process.env.TWILIO_FROM!,
    Url: `${baseUrl()}/webhooks/twilio/voice/${id}/answer`,
    Method: 'POST',
    StatusCallback: `${baseUrl()}/webhooks/twilio/status/${id}`,
    StatusCallbackMethod: 'POST',
    Timeout: '30',
    TimeLimit: '300',
  });
  for (const ev of ['initiated', 'ringing', 'answered', 'completed']) form.append('StatusCallbackEvent', ev);

  // Trial accounts reject "advanced" parameters (status callbacks, limits). Fall back to the bare minimum:
  // the call still works, we just lose ringing/answered/no-answer events (core's 20s auto-approve fallback covers call.ended).
  const minimal = new URLSearchParams({ To: to, From: process.env.TWILIO_FROM!, Url: `${baseUrl()}/webhooks/twilio/voice/${id}/answer` });
  if (process.env.TWILIO_MINIMAL_PARAMS === '1') return create(sid, token, minimal);
  try {
    return await create(sid, token, form);
  } catch (e) {
    if (!/trial|parameter/i.test((e as Error).message)) throw e;
    console.warn('[voice] Twilio rejected advanced params (trial account). Retrying with To/From/Url only.');
    return create(sid, token, minimal);
  }
}

/** CallSids we placed ourselves (15 min TTL): the unsigned-webhook fallback only trusts these. */
const issued = new Map<string, number>();
export function isIssuedCall(callSid: unknown): boolean {
  if (typeof callSid !== 'string' || !callSid) return false;
  if ((issued.get(callSid) ?? 0) > Date.now()) return true;
  // Survives server restarts: the call.started event in the DB carries the CallSid we got from Twilio.
  try {
    const since = new Date(Date.now() - 15 * 60_000).toISOString();
    return !!getDb().prepare(`SELECT 1 FROM events WHERE type = 'call.started' AND json_extract(payload_json, '$.callSid') = ? AND at > ? LIMIT 1`).get(callSid, since);
  } catch { return false; }
}

async function create(sid: string, token: string, form: URLSearchParams): Promise<string> {
  const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Calls.json`, {
    method: 'POST',
    headers: { authorization: 'Basic ' + Buffer.from(`${sid}:${token}`).toString('base64'), 'content-type': 'application/x-www-form-urlencoded' },
    body: form,
    signal: AbortSignal.timeout(15_000),
  });
  const body = (await res.json().catch(() => ({}))) as { sid?: string; message?: string; code?: number };
  if (!res.ok || !body.sid) throw new Error(`Twilio ${res.status}${body.code ? ` (${body.code})` : ''}: ${body.message ?? 'call failed'}`);
  issued.set(body.sid, Date.now() + 15 * 60_000);
  return body.sid;
}

/** https://www.twilio.com/docs/usage/security#validating-requests */
export function expectedSignature(authToken: string, url: string, params: Record<string, unknown>): string {
  const data = Object.keys(params).sort().reduce((acc, k) => acc + k + String(params[k] ?? ''), url);
  return crypto.createHmac('sha1', authToken).update(Buffer.from(data, 'utf-8')).digest('base64');
}

export function verifyTwilio(req: Request, res: Response, next: NextFunction): void {
  if (process.env.SKIP_TWILIO_SIG === '1') return next();
  const token = process.env.TWILIO_AUTH_TOKEN;
  const sig = req.header('x-twilio-signature') ?? '';
  if (token && sig) {
    const want = expectedSignature(token, baseUrl() + req.originalUrl, (req.body ?? {}) as Record<string, unknown>);
    const a = Buffer.from(sig), b = Buffer.from(want);
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) return next();
  }
  // Observed on the trial account (2 Dec): Twilio sends NO X-Twilio-Signature header. Fall back to matching our
  // own AccountSid so the call still works; a forged request would need to know the SID. Logged every time.
  // Opt-in only (TWILIO_TRIAL_UNSIGNED=1), and only for a live CallSid we created ourselves in the last 15 minutes.
  const b = (req.body ?? {}) as Record<string, unknown>;
  if (!sig && process.env.TWILIO_TRIAL_UNSIGNED === '1' && process.env.TWILIO_ACCOUNT_SID && b.AccountSid === process.env.TWILIO_ACCOUNT_SID && isIssuedCall(b.CallSid)) {
    console.warn(`[voice] unsigned Twilio request accepted (trial fallback, CallSid we issued) on ${req.originalUrl}`);
    return next();
  }
  const why = sig ? 'signature mismatch (PUBLIC_BASE_URL must equal the ngrok URL exactly)'
    : process.env.TWILIO_TRIAL_UNSIGNED !== '1' ? 'unsigned request and TWILIO_TRIAL_UNSIGNED is off'
    : b.AccountSid !== process.env.TWILIO_ACCOUNT_SID ? 'unsigned request from another AccountSid'
    : 'unsigned request for a CallSid we did not place in the last 15 min';
  callLog({ kind: 'reject', caseId: req.params?.caseId ? String(req.params.caseId) : undefined, step: req.params?.step ? String(req.params.step) : undefined, callSid: b.CallSid ? String(b.CallSid) : undefined, outcome: `403 ${why}` });
  res.status(403).type('text/plain').send('invalid signature');
}
