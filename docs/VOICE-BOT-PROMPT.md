You're joining a hackathon team **today**: the Codemotion Long Life Hack in Rome. The submission deadline is 16:00. You own the **voice bot** for "Ti Chiamo Io".

Read these two files first, completely, before writing anything:
1. `~/ti-chiamo-io/CLAUDE.md`: the product, the rules, and every decision made so far.
2. `~/ti-chiamo-io/docs/CONTRACT.md`: the integration contract. You own `server/src/voice/` and `server/audio/` **only**.

Another Claude session is building the core (SQLite, CSV import, rides, ntfy notifications, SSE) and the dashboard at the same time. **Do not touch files outside your folders.** Talk to Core only through `recordEvent()` and `getCase()` from `server/src/core/events.ts`. If Core hasn't written them yet, put a stub with the same signature in `server/src/voice/_coreStub.ts` and swap it out later.

## What to build
An **outbound phone call** placed with Twilio Programmable Voice (paid account, Italian caller ID) to the number in a case row.
- It is **keypad-first**: TwiML `<Gather input="dtmf">`. You may add `speech` with `language="it-IT"` as a bonus, but DTMF is the source of truth.
- **No LLM decides anything in the call.** It is a deterministic state machine.

**Everything is variable, nothing is hard-coded:** name, title, centre, slot and alternative slot all come from `getCase(caseId)`. The CSV can contain any names.

## Script (formal Italian, Lei; slow, warm; short sentences)
1. **GREETING + PRIVACY GATE**
   «Buongiorno. Sono l'assistente automatico del servizio di prevenzione dell'ASL. Parlo con {la signora|il signor} {first_name} {last_name}? Se è Lei e può parlare in privato, prema uno. Se abbiamo sbagliato numero, prema zero.»
   - 1 → `call.identity_confirmed`
   - 0 → `call.wrong_number`, «Ci scusi per il disturbo. Arrivederci.», hang up.
   - **Nothing about screening is said before the caller presses 1.**
2. **OFFER**
   «Non L'abbiamo vista al Suo ultimo appuntamento di prevenzione, quindi Le abbiamo riservato un nuovo appuntamento: {giovedì 10 dicembre alle dieci}, presso {centre}. Per confermare, prema uno. Per cambiare giorno, prema due. Per essere richiamata da un operatore, prema tre. Per riascoltare, prema nove.»
   - 1 → `slot.confirmed`
   - 2 → read alt_slot_at with the same options (no third alternative: 2 again leads to callback) → `slot.rescheduled`
   - 3 → `callback.requested`, «Un operatore La richiamerà. Arrivederci.», hang up.
3. **TRANSPORT**
   «Perfetto, l'appuntamento è confermato. Come preferisce arrivare? Se va da sola, prema uno. Se desidera qualcuno che La accompagni a piedi, prema due. Se ha bisogno di un'auto, prema tre. Se non può uscire di casa, prema quattro.»
   - → `transport.chosen` with option `alone|walk|car|home`
4. **CLOSE**
   - On 2 or 3: «Va bene. Un volontario della nostra associazione La accompagnerà. Riceverà una conferma. Grazie e arrivederci.»
   - On 4: «Va bene. Un operatore La contatterà per trovare insieme la soluzione migliore. Arrivederci.»
   - On 1: «Grazie, Le ricorderemo l'appuntamento il giorno prima. Arrivederci.»
   - Then `call.ended`.
5. **Errors**
   - No input or an invalid key → repeat once, more slowly («Mi scusi, non ho capito.»).
   - Two failures → `callback.requested`, polite goodbye.
6. **HEALTH GUARD-RAIL** (only if speech is on)
   - If the transcript contains any of dolore, male, sangue, medicin, sintom, emergenz, malatt, petto, febbre, play exactly: «Per informazioni sulla Sua salute, si rivolga al Suo medico. In caso di emergenza, chiami il centododici.» Log `guardrail.health_referral {trigger}`, then repeat the current menu.
   - Keyword match only, never an LLM.
   - Beware: "due" misheard as "tu". Match whole words only, and only those words.
7. Grammar note: use «richiamata/sola» for signora and «richiamato/solo» for signor.

## Audio
- **Voice:** ElevenLabs (`eleven_multilingual_v2`, an Italian female voice; pick one and keep it).
- **Static prompts** (menus, errors, goodbyes, guard-rail): generate once and serve from `server/audio/static/`.
- **Per-case dynamic lines** (greeting with the name, offer with the date and centre): generate when `POST /api/calls/start` is called.
  - Cache by a hash of the text in `server/audio/cache/`.
  - If ElevenLabs fails, fall back to `<Say language="it-IT" voice="Polly.Bianca">` (or Google it-IT). The call must never break.
- **Italian date formatting:** write a helper that turns `2026-12-10T10:00` into «giovedì 10 dicembre alle dieci». Hours in words: una, due, … dodici, tredici… Handle «alle dieci e mezza» for :30. Add unit tests.
- Play at a comfortable pace. Use `<Pause length="1"/>` between sentences if the audio is rushed.

## Endpoints you must expose (see CONTRACT.md)
- `POST /api/calls/start` with body `{caseId}`: places the call. Call `recordEvent(caseId,'call.started')`. Use Twilio `statusCallback` to emit ringing, answered, ended and no-answer.
- `POST /webhooks/twilio/voice/:caseId/:step`: TwiML for each step. Validate the Twilio signature (skip it when `NODE_ENV=development` and `SKIP_TWILIO_SIG=1`).
- `POST /api/sim/:caseId/key` with body `{key}`: the browser-keypad fallback. It **must reuse the same state machine** (put the transitions in a pure function, `nextStep(step, key, case) → {say[], events[], next|hangup}`), so the stage demo works even if telephony dies.
- Emit a `call.key` event for every key press. The dashboard shows them live.

## Env (`.env`, never commit it)
`TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM (verified +39 caller ID), ELEVENLABS_API_KEY, ELEVENLABS_VOICE_ID, PUBLIC_BASE_URL (ngrok https URL)`

## Done means
1. A real phone rings, hears its own name, presses 1 → 1 → 2, and the dashboard shows each step live.
2. The same path works through `/api/sim`.
3. The 0 path and the 3 path hang up politely.
4. The `nextStep` unit tests and the date-formatter tests pass.
5. Three full runs in a row with no failure.

Report in the team Slack channel when each of 1–4 is done. Be terse.
