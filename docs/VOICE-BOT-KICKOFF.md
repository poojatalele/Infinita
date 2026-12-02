# Voice bot: kickoff prompt (paste into a fresh Claude Code chat opened in ~/ti-chiamo-io)

You're on a hackathon team today: the Codemotion Long Life Hack in Rome. **The submission is due at 16:00.** You build the **voice bot** for "Ti Chiamo Io". Another Claude session has already built the core server and the dashboard. Codex is reviewing and writing tests.

## Read these first
Read all of them, in this order:
1. `CLAUDE.md`: the product, the rules and every decision so far.
2. `docs/CONTRACT.md`: how the voice bot and the core talk to each other.
3. `docs/VOICE-BOT-PROMPT.md`: the full Italian script, the audio plan, the endpoints, and what "done" means. **This is your spec.**
4. `server/src/core/events.ts` and `server/src/index.ts`, to see how your module gets mounted.

## Git
- Repo: https://github.com/poojatalele/Infinita
- Run `git pull origin main`, then work on **branch `voice`**. Commit small and often.
- Push the branch and open a pull request. **Never push to main.**

## What you own, and what's off limits
- You **own only** `server/src/voice/` and `server/audio/`.
- Everything else belongs to another session. If you need a change in core, write it in `docs/VOICE-NOTES.md` and tell the user. Don't edit core files.

## What's already built (use it, don't rebuild it)
**How your module gets loaded**
- `server/src/index.ts` mounts `server/src/voice/index.ts` automatically if it exists.
- It accepts any of: `export function mount(app)`, a default Express router, or `export const router`.
- `express.json` and `urlencoded` body parsing are already on.

**Talking to core**
- Import `recordEvent(caseId, type, payload?)` and `getCase(caseId)` from `../core/events.js`.
- Both are synchronous and **throw** on an unknown case or an invalid transport option, so wrap every call inside a Twilio webhook in try/catch. **A thrown error must never kill a live call.**

**Events you must emit**
- `call.key` with `{ key, step }`, where step is `gate`, `offer`, `alt` or `transport`. The dashboard shows each one as a keycap with an Italian label.
- `call.started` when you dial. Use Twilio's statusCallback for `call.ringing` and `call.answered`.
- `call.identity_confirmed` and `call.wrong_number`.
- `slot.confirmed`, `slot.rescheduled` and `callback.requested`.
- `transport.chosen` with `{ option }`, where option is `alone`, `walk`, `car` or `home`.
- `guardrail.health_referral` with `{ trigger }`.
- `call.ended` with `{ reason: 'completed' }` on a normal hang-up. **Don't skip this one.** The volunteer's phone buzzes 3 seconds after it. Without it, the buzz only comes from a 20-second fallback.

**Testing before you have telephony**
- `POST /api/dev/event` fakes any event.
- The dashboard runs at http://localhost:5173 (`npm run dev` at the repo root). You'll see every event there live.

## Build order (each step must be green before the next)
1. **`nextStep(step, key, caseRow)`**: a pure state machine that returns `{ say: [...], events: [...], next | hangup }`. Write vitest tests for every path: 1→1→2, 1→2→1, 1→3, 0, and invalid key twice → callback. Remember signora/signor grammar.
2. **Italian date formatter**: `2026-12-10T10:00` → «giovedì 10 dicembre alle dieci», including «e mezza» for :30, «all'una» for 1:00 and «a mezzogiorno» for 12:00. Write tests.
3. **`POST /api/sim/:caseId/key`** with body `{ key }`. It drives `nextStep` and emits the events. This is the browser-keypad fallback, and the dashboard keypad already calls it. **Get this working first:** it's the demo if telephony dies.
4. **ElevenLabs audio**
   - Static prompts are generated once into `server/audio/static/`.
   - Per-case lines (name, date, centre) are generated on `/api/calls/start` and cached by a hash of the text in `server/audio/cache/`.
   - If ElevenLabs fails, fall back to TwiML `<Say language="it-IT">`.
5. **Twilio**
   - `POST /api/calls/start` with body `{ caseId }` → `{ callSid }`.
   - TwiML `<Gather input="dtmf" numDigits="1" timeout="6">` plus `<Play>`, through `POST /webhooks/twilio/voice/:caseId/:step`.
   - Validate the Twilio signature, but skip it when `SKIP_TWILIO_SIG=1`.
   - **The caller is a US Twilio number** (`TWILIO_FROM=+1…`) calling Italian mobiles. Italy is enabled in the voice geo permissions.
   - Webhooks go to `PUBLIC_BASE_URL`, which is the ngrok URL pointing at port 3001.
6. **Speech recognition is a bonus, not a priority.** The demo is keypad-only.

## Environment variables (`.env` at the repo root; already gitignored)
`TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM, ELEVENLABS_API_KEY, ELEVENLABS_VOICE_ID, PUBLIC_BASE_URL`

Ask the user for any value that's missing. **Never print secrets back.**

## Done means
- **Real call:** a teammate's phone rings, hears its own name from the CSV, presses 1 → 1 → 2, and the dashboard shows every step live. The volunteer phone buzzes about 3 seconds after hang-up.
- **Keypad path:** the same flow works through `/api/sim`.
- **Other exits:** pressing 0 hangs up politely, and so does pressing 3.
- **Tests:** all pass, including the existing core tests (`npm test`).
- **Reliability:** 3 full real calls in a row with no failure.

Be terse. Report to the user after each numbered step. Wherever the user is about to waste time, push back bluntly.
