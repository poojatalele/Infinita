/**
 * Generate every static prompt (normal + slow menus) into server/audio/static/.
 * Run: cd server && npx tsx --env-file=../.env src/voice/genStatic.ts
 */
import { STATIC, type Line, type StaticId } from './machine.js';
import { audioPath, audioStatus, ensureAll } from './audio.js';

const lines: Line[] = (Object.keys(STATIC) as StaticId[]).flatMap((id) => {
  const l: Line = { id, text: STATIC[id] };
  return /menu|^consent$/.test(id) ? [l, { ...l, slow: true }] : [l];
});
const ready = await ensureAll(lines);
console.log(`${ready}/${lines.length} static prompts ready`, audioStatus());
for (const l of lines) if (!audioPath(l)) console.log('  missing:', l.id, l.slow ? '(slow)' : '');
process.exit(ready === lines.length ? 0 : 1);
