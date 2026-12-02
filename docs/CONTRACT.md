# Ti Chiamo Io — integration contract (v1, 2 Dec)

This is the single source of truth between the three parts of the build:
- **Core + Dashboard:** Claude Code (session A)
- **Voice bot:** Claude chat (session B) + the user
- **Codex:** takes overflow tasks posted in Slack

If you need to change this file, say so in Slack first.

## Repo layout (monorepo at `~/ti-chiamo-io`, git)

```
server/                 Node 24 + TypeScript + Express 5 (one process, port 3001)
  src/core/             OWNER: Core.     db.ts, cases.ts, rides.ts, notify.ts, events.ts (SSE)
  src/voice/            OWNER: Voice.    twilio routes, call state machine, audio
  src/index.ts          OWNER: Core.     mounts core + voice routers
  audio/                OWNER: Voice.    generated MP3s (gitignored except static prompts)
dashboard/              OWNER: Core.     React + Vite (port 5173, proxies /api → 3001)
data/sample-cases.csv   synthetic people only
```

- Run with `npm run dev` at the root, which starts both.
- The public URL is the ngrok tunnel to 3001, stored in `.env` as `PUBLIC_BASE_URL`.

## Data (SQLite, better-sqlite3, file `data/tci.db`)

**`cases`** (one per person who missed screening, imported from CSV)

| col | type | notes |
|---|---|---|
| id | text PK | `c_xxxx` |
| first_name, last_name | text | used in the call: "Parlo con la signora {first_name} {last_name}?" |
| title | text | `signora` / `signor` (CSV `gender` F/M → title) |
| phone | text | E.164, e.g. `+39333…` |
| screening | text | `mammografia` / `pap test` / `sangue occulto`. **Never spoken before the privacy gate.** |
| centre | text | e.g. `Centro Demo A, Via Toledo 10` |
| slot_at | text | ISO datetime, e.g. `2026-12-10T10:00` |
| alt_slot_at | text | the alternative offered on "2" |
| address | text | pickup address (for the volunteer) |
| status | text | see the status enum |
| transport | text | null / `alone` / `walk` / `car` / `home` |
| updated_at | text | |

**Case status enum** (forward-only, except for retries)

`imported → calling → identity_confirmed → confirmed | rescheduled | callback_requested | wrong_number | no_answer → ride_pending → ride_dispatched → ride_accepted → attended | not_attended`

**`events`** (append-only audit log, shown live on the dashboard)
- Columns: `id, case_id, at, type, payload_json`
- Types:
  - `call.started`, `call.ringing`, `call.answered`
  - `call.key` (payload `{key, step}`)
  - `call.identity_confirmed`, `call.wrong_number`
  - `slot.confirmed`, `slot.rescheduled`, `callback.requested`
  - `transport.chosen` (payload `{option}`)
  - `guardrail.health_referral` (payload `{trigger}`)
  - `call.ended` (payload `{reason}`)
  - `ride.created`, `ride.approved`, `ride.dispatched`
  - `ride.accepted`, `ride.declined`
  - `attendance.marked`

**`volunteers`**: `id, name, phone, ntfy_topic, kind (student|driver), languages, active`

**`rides`**: `id, case_id, kind (walk|car|kit), status (pending|approved|dispatched|accepted|declined|expired), volunteer_id, pickup_at, created_at`

## How Voice talks to Core: ONE function, in-process

```ts
// server/src/core/events.ts  (Core implements; Voice only calls it)
export function recordEvent(caseId: string, type: EventType, payload?: object): void
// Appends to events, updates cases.status/transport per the table below,
// broadcasts over SSE, and on transport.chosen ∈ {walk,car,home} creates a ride (status pending).
export function getCase(caseId: string): Case
```

| Event | Effect on the case |
|---|---|
| call.started | status=calling |
| call.identity_confirmed | identity_confirmed |
| slot.confirmed | confirmed |
| slot.rescheduled | rescheduled, and slot_at := alt_slot_at |
| callback.requested | callback_requested |
| call.wrong_number | wrong_number |
| call.ended with reason `no-answer` or `busy` | no_answer |
| transport.chosen alone | transport=alone |
| transport.chosen walk, car or home | transport set, status=ride_pending, ride row created |

**Voice must expose** (on the same Express app, mounted by Core):
- `POST /api/calls/start` with body `{caseId}` → `{callSid}`. This places the Twilio outbound call. The dashboard's "Chiama ora" (Call now) button uses it.
- `POST /webhooks/twilio/voice/...`: Voice's own TwiML routes. Their shape is up to Voice.
- `POST /api/sim/:caseId/key` with body `{key}`. This is the browser-keypad fallback and must drive the **same** state machine as Twilio.

## Core exposes (the dashboard and Voice can rely on these)
- `POST /api/cases/import` (multipart CSV) → `{imported, errors[]}`
- `GET /api/cases`, `GET /api/cases/:id` (includes events)
- `GET /api/events/stream` (SSE; each message is `{type, caseId, at, payload, case}`)
- `POST /api/rides/:id/approve` → sends the ntfy push to the volunteer, then ride.dispatched
- `GET /api/rides/:id/accept?v=:volunteerId&t=:token`, and the same for `/decline` (ntfy action buttons hit these)
- `POST /api/demo/reset`

## CSV format (import from the dashboard)

```
first_name,last_name,gender,phone,screening,centre,slot_at,alt_slot_at,address
Rosa,Esposito,F,+393331234567,mammografia,"Centro Demo A, Via Toledo 10",2026-12-10T10:00,2026-12-11T11:00,"Via Dimostrativa 12, Napoli"
```

## Notifications (volunteer "buzz")
- **ntfy.sh** push (free, no account; the app is on iOS and Android).
  - Each volunteer subscribes to a topic like `tci-demo-<random>`.
  - Core POSTs `https://ntfy.sh/<topic>` with headers `Title`, `Priority: 5`, `Tags`, and `Actions: http, Accetto, <PUBLIC_BASE_URL>/api/rides/:id/accept…; http, Non posso, …/decline…`.
- **Message body:** pickup time, address and destination only. **Never the screening type.**
- **Dashboard:** an SSE toast reading "Volontario avvisato: Marco 📱" (Volunteer notified: Marco), then "✅ Marco ha accettato" (Marco accepted).
- **Fallback:** a simulated phone panel inside the dashboard shows the same message, in case the Wi-Fi or ntfy fails.

## Demo mode
- `AUTO_APPROVE_RIDES=true` lets the volunteer phone buzz seconds after the call ends, with no click needed on stage.
- `false` keeps the human approval step. This is the real product: the coordinator approves.
