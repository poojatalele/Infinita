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
