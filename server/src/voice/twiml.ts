import type { Line, Step } from './machine.js';
import { audioPath } from './audio.js';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');

export function baseUrl(): string {
  return (process.env.PUBLIC_BASE_URL ?? '').replace(/\/+$/, '');
}

const SAY_VOICE = process.env.TWILIO_SAY_VOICE || 'Polly.Bianca';

/** <Play> the ElevenLabs file if it's on disk, otherwise <Say> in Italian. */
export function lineXml(l: Line): string {
  const p = audioPath(l);
  if (p) return `<Play>${esc(baseUrl() + p)}</Play>`;
  const text = esc(l.text);
  return `<Say language="it-IT" voice="${SAY_VOICE}">${l.slow ? `<prosody rate="80%">${text}</prosody>` : text}</Say>`;
}

const pause = '<Pause length="1"/>';
const linesXml = (say: Line[]) => say.map(lineXml).join(pause);

export function gatherXml(caseId: string, step: Step, say: Line[]): string {
  const action = esc(`${baseUrl()}/webhooks/twilio/voice/${encodeURIComponent(caseId)}/${step}`);
  // actionOnEmptyResult: a timeout posts to the action with no Digits, and the machine treats it as a failure.
  return `<?xml version="1.0" encoding="UTF-8"?><Response><Gather input="dtmf" numDigits="1" timeout="6" actionOnEmptyResult="true" action="${action}" method="POST">${linesXml(say)}</Gather></Response>`;
}

export function hangupXml(say: Line[]): string {
  return `<?xml version="1.0" encoding="UTF-8"?><Response>${linesXml(say)}${pause}<Hangup/></Response>`;
}
