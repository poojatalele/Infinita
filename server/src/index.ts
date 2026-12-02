import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { coreRouter, errorHandler } from './core/routes.js';
import { getDb } from './core/db.js';
import { installAutoApprove } from './core/rides.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.set('trust proxy', true);
app.use(express.json());
app.use(express.urlencoded({ extended: false })); // Twilio posts form-encoded

// The ngrok tunnel is public: only Twilio webhooks, call audio and the volunteer's accept/decline links go through it.
// The coordinator dashboard is used on localhost. Set TUNNEL_OPEN=1 to disable this guard.
const tunnelHost = (() => { try { return new URL(process.env.PUBLIC_BASE_URL ?? '').hostname; } catch { return ''; } })();
const PUBLIC_OK = /^\/(webhooks\/|audio\/|api\/health$|api\/rides\/[^/]+\/(accept|decline)$)/;
app.use((req, res, next) => {
  if (!tunnelHost || process.env.TUNNEL_OPEN === '1' || req.hostname !== tunnelHost || PUBLIC_OK.test(req.path)) return next();
  res.status(403).type('text/plain').send('Coordinator dashboard is only available on localhost.');
});

getDb();
installAutoApprove();
app.use(coreRouter());

// Voice module is owned by another session; mount it only if present.
const voicePath = './voice/index.js';
try {
  const mod = await import(voicePath);
  if (typeof mod.mount === 'function') mod.mount(app);
  else app.use(mod.default ?? mod.router);
  console.log('[voice] module mounted');
} catch (e) {
  const code = (e as NodeJS.ErrnoException).code;
  if (code === 'ERR_MODULE_NOT_FOUND' && String((e as Error).message).includes('voice/index')) console.log('[voice] module not present yet: /api/calls/* and /api/sim/* will 404');
  else console.error('[voice] failed to load', e);
}

// Serve the built dashboard (single port for ngrok / stage).
const dist = path.resolve(here, '../../dashboard/dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get(/^\/(?!api|webhooks).*/, (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.use(errorHandler);

const port = Number(process.env.PORT ?? 3001);
app.listen(port, () => console.log(`[core] http://localhost:${port}  auto-approve=${process.env.AUTO_APPROVE_RIDES === 'true'}`));
