# Ti Chiamo Io

People who missed their screening get a phone call, a pre-booked appointment, and someone to go with them. Keypad-first, non-diagnostic, synthetic data. Licence: PolyForm Noncommercial 1.0.0 (to be confirmed).

## Run

```bash
source ~/.nvm/nvm.sh        # Node 24
npm install
cp .env.example .env        # fill in what you have
npm run dev                 # server :3001 + dashboard :5173
```

- Open the dashboard at http://localhost:5173, then click **Carica i dati di esempio** or **Importa CSV**. The CSV format is described in `docs/CONTRACT.md`.
- For the stage or ngrok: run `npm run build -w dashboard && npm start -w server`. The server then serves the dashboard on :3001, so you need only one tunnel.
- Run the tests with `npm test`.

## Volunteer "buzz"

1. Install the **ntfy** app on the volunteer's phone.
2. Subscribe to the topic set in `.env` (`NTFY_TOPIC_AMIR`, …).
3. When a request is approved, the phone gets a priority-5 push with **Accetto / Non posso** buttons.
4. `PUBLIC_BASE_URL` must be the ngrok URL, so the buttons can reach the server.

The dashboard's "Telefono del volontario" panel shows the same notification. It is the fallback if the network fails.

- `AUTO_APPROVE_RIDES=true` turns on demo mode: the request goes out 3 seconds after the call ends.
- `false` is the real flow: the coordinator clicks **Approva**.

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

Sample phone numbers are `+3900000000xx`. They are deliberately undiallable, so replace Rosa's number with a team phone before going live.
