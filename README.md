# Ti Chiamo Io

Ti Chiamo Io is a keypad-first, non-diagnostic prototype for offering a pre-booked screening appointment and coordinating accompaniment. The demo uses synthetic data. The code is available under the [PolyForm Noncommercial License 1.0.0](LICENSE).

## Architecture

```mermaid
flowchart LR
    Voice["Twilio Voice"] --> Server["Express server"]
    Simulator["Browser keypad simulator"] --> Server
    Server --> Storage[("SQLite")]
    Server -->|Server-Sent Events| Dashboard["Coordinator dashboard"]
    Dashboard -->|Coordinator clicks Approva| Server
    Server -->|Approved request with a configured topic| Notify["ntfy"]
    Notify --> Accept["Volunteer acceptance page"]
    Server -->|Simulated notification| Panel["On-screen volunteer panel"]
    Accept -->|Accetto| Server
    Panel -->|Accetto| Server
```

### Hackathon rules

| Requirement | Demo behavior |
| --- | --- |
| Synthetic data only | Use the bundled fictional cases and simulated endpoints. Keep real identifiers out of fixtures, logs and recording. |
| Non-diagnostic | The keypad handles appointments and transport. Medical questions go to a clinician or operator. |
| No brands | The call, slides and recording use neutral labels and omit brand logos and drug names. |
| Non-commercial licence | The full PolyForm Noncommercial License 1.0.0 is in [LICENSE](LICENSE). |
| Human approval | Set `AUTO_APPROVE_RIDES=false` and show the coordinator clicking **Approva** before notifying a volunteer. |
| Privacy gate | Keypad confirmation comes before screening, appointment or transport details. A separate consent step precedes the volunteer handoff. |

## Run

```bash
source ~/.nvm/nvm.sh        # Node 24
npm install
cp .env.example .env        # fill in what you have
npm run dev                 # server :3001 + dashboard :5173
```

- Open the dashboard at http://localhost:5173, then click **Carica i dati di esempio** or **Importa CSV**. The CSV format is described in `docs/CONTRACT.md`.
- For the recorded demo, set `AUTO_APPROVE_RIDES=false` and `NTFY_DISABLED=1`. On the browser keypad, press **1 → 1 → 2 → 1** for identity, appointment, accompaniment and consent. Then approve the request and accept it in the on-screen volunteer panel.
- To serve the built dashboard locally on port 3001, run `npm run build -w dashboard && npm start -w server`. The public tunnel is for the phone and volunteer callbacks.
- Run the tests with `npm test` and the simulator integration test with `npm run e2e`.

## Volunteer "buzz"

1. Install the **ntfy** app on the volunteer's phone.
2. Subscribe to the topic set in `.env` (`NTFY_TOPIC_AMIR`, …).
3. When a request is approved, the phone gets a priority-5 push with **Accetto / Non posso** buttons.
4. `PUBLIC_BASE_URL` must be the ngrok URL, so the buttons can reach the server.

The dashboard's "Telefono del volontario" panel shows the same notification. It is the fallback if the network fails.

- `AUTO_APPROVE_RIDES=true` turns on demo mode: the request goes out 3 seconds after the call ends.
- `AUTO_APPROVE_RIDES=false` makes the coordinator click **Approva**, as in the recorded demo.

## Core endpoints beyond the contract

| Endpoint | What it does |
|---|---|
| `POST /api/dev/event` `{caseId,type,payload}` | Inject any event as if the voice module sent it. Disabled when `NODE_ENV=production`. |
| `POST /api/demo/load-sample` | Replace all cases with `data/sample-cases.csv` |
| `POST /api/cases/:id/attendance` `{attended}` | Mark whether the person attended |
| `GET /api/health` | Health check |
| `GET /api/rides` | List rides |
| `GET /api/volunteers` | List volunteers |
| `GET /api/events` | List events |

- `/?case=<id>` preselects a case in the dashboard.

The bundled sample numbers are fictional and are intended for the simulator.

## Privacy by design (what the demo shows)
- **Synthetic data only** in the repo; real demo phones live in a gitignored local file.
- **Nothing before identity:** the greeting is neutral until the person presses 1; wrong number (0), silence or timeout disclose nothing.
- **Separate, explicit consent** before any volunteer sharing ("…autorizza l'ASL a condividere… Il Suo appuntamento resta confermato"). Pressing 2 shares nothing, keeps the appointment and asks a coordinator to call back. The consent version is recorded.
- **Generic push:** the volunteer notification carries only day/time and mode. Name, meeting point and destination are shown only to the assigned volunteer after *Accetto*. Never the screening type.
- **Human in the loop:** a coordinator approves every dispatch (auto-approve is a stage-only switch).
- **Public tunnel exposes only** Twilio webhooks, call audio and the volunteer accept/decline links; the coordinator dashboard is localhost-only.
- In a real pilot the **ASL screening programme is the data controller**; this is open-source software it would run, after a DPIA.

## Known limitations (deliberately deferred)
- Accept link: state change on GET, no expiry, details re-shown on replay → POST confirmation + expiring single-use token.
- `call.ended` can be missed if a status write fails (the 20 s auto-approve fallback covers the demo).
- Twilio **trial** sends no webhook signature: unsigned callbacks are accepted only with `TWILIO_TRIAL_UNSIGNED=1` and only for CallSids we placed in the last 15 min. Remove on a paid account.
- Voice: pre-generated ElevenLabs Italian audio, with automatic fallback to Twilio `<Say>`. In a real pilot ElevenLabs (and Twilio) would receive patient names for the dynamic prompts: that needs a data processing agreement (GDPR art. 28) or a switch to generic pre-recorded prompts without names. Today they receive only demo names.
- Meeting point uses the stored address; a separate "punto di ritrovo" field would avoid sharing the home address for walking companions.
- GitHub may still serve cached views of rewritten commits until purged by GitHub Support.
- Volunteer vetting (identity, training, references) is done by the partner association; the app would only hold a "verified + trained" flag.
