import type { Volunteer } from './types.js';

export interface PushMessage {
  title: string;
  body: string;
  actions: Array<{ label: string; url: string }>;
  tags?: string[];
}

/** Sends a push via ntfy.sh. Never throws: the dashboard's simulated phone is the fallback. */
export async function sendPush(v: Volunteer, msg: PushMessage): Promise<{ ok: boolean; error?: string }> {
  const server = process.env.NTFY_SERVER || 'https://ntfy.sh';
  if (process.env.NTFY_DISABLED === '1') return { ok: false, error: 'ntfy disabled' };
  if (!v.ntfy_topic) return { ok: false, error: 'no ntfy topic configured for this volunteer (set NTFY_TOPIC_<NAME> in .env)' };
  // ntfy Actions header: "http, Label, url, method=GET, clear=true; ..."
  const actions = msg.actions.map((a) => `http, ${a.label}, ${a.url}, method=GET, clear=true`).join('; ');
  try {
    const res = await fetch(`${server}/${encodeURIComponent(v.ntfy_topic)}`, {
      method: 'POST',
      headers: {
        // Header values must be ISO-8859-1; ntfy accepts RFC 2047 for UTF-8 titles.
        Title: encodeHeader(msg.title),
        Priority: '5',
        Tags: (msg.tags ?? ['handshake']).join(','),
        Actions: actions,
      },
      body: msg.body,
      signal: AbortSignal.timeout(5000),
    });
    return res.ok ? { ok: true } : { ok: false, error: `ntfy HTTP ${res.status}` };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

function encodeHeader(s: string): string {
  return /^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${Buffer.from(s, 'utf8').toString('base64')}?=`;
}
