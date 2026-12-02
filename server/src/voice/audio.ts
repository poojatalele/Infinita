/**
 * ElevenLabs audio with a hard fallback: if a file isn't ready, the caller gets
 * Twilio <Say language="it-IT">. Audio never blocks or breaks a call.
 *
 * Files are named by a hash of (voice, text, slow) so changing the script or the
 * voice can never play a stale prompt.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Line } from './machine.js';

const here = path.dirname(fileURLToPath(import.meta.url));
export const AUDIO_ROOT = path.resolve(here, '../../audio');
const STATIC_DIR = path.join(AUDIO_ROOT, 'static');
const CACHE_DIR = path.join(AUDIO_ROOT, 'cache');

const MODEL = 'eleven_multilingual_v2';
// Twilio plays telephone-quality audio anyway; small files load faster over ngrok.
const FORMAT = 'mp3_44100_64';

function voiceId(): string { return process.env.ELEVENLABS_VOICE_ID ?? ''; }

export function fileName(line: Line): string {
  const h = crypto.createHash('sha1').update(`${voiceId()}|${MODEL}|${line.slow ? 'slow' : 'normal'}|${line.text}`).digest('hex').slice(0, 12);
  return line.id ? `${line.id}${line.slow ? '.slow' : ''}-${h}.mp3` : `${h}.mp3`;
}

/** Relative URL path of a line's audio, or null if the file isn't on disk. */
export function audioPath(line: Line): string | null {
  const name = fileName(line);
  const dir = line.id ? 'static' : 'cache';
  return fs.existsSync(path.join(AUDIO_ROOT, dir, name)) ? `/audio/${dir}/${name}` : null;
}

const inflight = new Map<string, Promise<boolean>>();
let disabledReason = '';

/** Generate a line's MP3 if missing. Resolves true when the file exists. Never throws. */
export function ensureAudio(line: Line, timeoutMs = 15_000): Promise<boolean> {
  const dir = line.id ? STATIC_DIR : CACHE_DIR;
  const file = path.join(dir, fileName(line));
  if (fs.existsSync(file)) return Promise.resolve(true);
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key || !voiceId() || disabledReason) return Promise.resolve(false);
  const existing = inflight.get(file);
  if (existing) return existing;

  const p = (async () => {
    try {
      const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId()}?output_format=${FORMAT}`, {
        method: 'POST',
        headers: { 'xi-api-key': key, 'content-type': 'application/json', accept: 'audio/mpeg' },
        body: JSON.stringify({
          text: line.text,
          model_id: MODEL,
          language_code: 'it',
          voice_settings: { stability: 0.6, similarity_boost: 0.8, style: 0, use_speaker_boost: true, speed: line.slow ? 0.82 : 0.95 },
        }),
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!res.ok) {
        const body = await res.text().catch(() => '');
        // Plan/auth problems won't fix themselves mid-demo: stop hammering the API.
        if (res.status === 401 || res.status === 402 || /free_users_not_allowed|paid_plan_required|quota/.test(body)) {
          disabledReason = `${res.status} ${body.slice(0, 160)}`;
          console.error(`[voice] ElevenLabs disabled, using <Say> fallback: ${disabledReason}`);
        } else {
          console.error(`[voice] ElevenLabs ${res.status}: ${body.slice(0, 160)}`);
        }
        return false;
      }
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 500) return false;
      fs.mkdirSync(dir, { recursive: true });
      const tmp = `${file}.${process.pid}.tmp`;
      fs.writeFileSync(tmp, buf);
      fs.renameSync(tmp, file); // atomic: Twilio never fetches a half-written file
      return true;
    } catch (e) {
      console.error('[voice] ElevenLabs request failed:', (e as Error).message);
      return false;
    } finally {
      inflight.delete(file);
    }
  })();
  inflight.set(file, p);
  return p;
}

/** Generate many lines with limited concurrency. Returns how many are ready. */
export async function ensureAll(lines: Line[], concurrency = 3): Promise<number> {
  let ok = 0;
  const queue = [...lines];
  await Promise.all(Array.from({ length: concurrency }, async () => {
    for (let l = queue.shift(); l; l = queue.shift()) if (await ensureAudio(l)) ok++;
  }));
  return ok;
}

export function audioStatus() {
  return { configured: !!(process.env.ELEVENLABS_API_KEY && voiceId()), disabled: disabledReason || null };
}
