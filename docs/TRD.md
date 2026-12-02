# Ti Chiamo Io technical requirements

**Long Life Hack · Cura Connessa · 2 December 2026**  
Implementation plan · 29 November 2026

Build one TypeScript application that owns booking, the phone menu and the coordinator dashboard. Connect Twilio at the edge for a real outbound keypad call and, if the messaging route is ready, a volunteer SMS. Use the same booking and approval logic for an offline browser simulation. The app must run from one laptop and keep its state across a browser refresh.

## Stack and tradeoffs

| Layer | Choice | Reason and fallback |
| --- | --- | --- |
| Application | Node.js 24, TypeScript, Express 5 | One process, one deployment and one domain model. Use Express form parsing for Twilio and JSON for internal actions. |
| Coordinator and simulator | React with Vite, plain CSS, Italian UI labels | Build the client once and serve it from Express. Poll a small case snapshot every second. Use plain HTML and browser JavaScript if that is materially faster for the team. |
| Persistence | SQLite via Node’s built-in node:sqlite on a pinned, verified Node 24 release | One local DB with atomic transactions, unique constraints and straightforward demo seeds. The built-in driver is release-candidate software in Node 24.15+, which is acceptable for this single-process prototype. |
| Voice | Twilio Programmable Voice and TwiML Gather and Play | The backend controls the menu. A real call needs a reachable Italian route and a public HTTPS webhook. Keep a separately selectable browser keypad available from the first build. |
| Prompt audio | ElevenLabs Multilingual v2 with a stock Italian-sounding voice | Generate approved canned MP3s once during the event, one menu per clip for each fixture date. Cache locally and serve the same files to Twilio and the simulator. Fall back to an explicitly supported Italian Twilio Say voice and a local recorded or bundled prompt set for offline rehearsal. |
| Volunteer dispatch | Twilio Programmable Messaging when verified, local simulated SMS otherwise | Voice and SMS can be switched independently. A verified voice route does not establish SMS delivery. |
| Connectivity | Local app with an ngrok HTTPS tunnel for live provider callbacks and static prompt audio | Run a loopback-only coordinator listener on port 3000 and a separate provider-only listener on port 3001 in the same process. Point the tunnel at 3001. |
| Verification | Node’s test runner for the domain workflow, two browsers and an actual keypad handset for rehearsals | Test deterministic fixtures first. Test the live carrier path on the intended device before putting the provider in the stage flow. |

[Express database guide](https://expressjs.com/en/guide/database-integration/) · [Node SQLite API](https://nodejs.org/download/release/latest-v24.x/docs/api/sqlite.html) · [Vite guide](https://vite.dev/guide/) · [Twilio Gather](https://www.twilio.com/docs/voice/twiml/gather) · [Twilio Play](https://www.twilio.com/docs/voice/twiml/play) · [Twilio Italian voices](https://www.twilio.com/docs/voice/twiml/say/text-speech) · [ElevenLabs TTS](https://elevenlabs.io/docs/overview/capabilities/text-to-speech)

Twilio Studio is a reasonable alternative for a team already fluent in it. It still needs to call the booking backend for reservation, approval and audit, and the public repository needs a reproducible copy of any flow configuration. A streaming voice agent adds runtime speech, provider callbacks and a second source of flow state. For this prototype, template audio and server-side keypad routing cover the central job. An LLM is unnecessary for booking or attendance. [Twilio Studio Gather widget](https://www.twilio.com/docs/studio/widget-library/gather-input-call) · [Twilio ConversationRelay](https://www.twilio.com/docs/voice/conversationrelay)

## Components and data flow

1. The local dashboard sends a synthetic event to Express. The domain service creates the case, reserves a slot and saves the first call attempt in a single transaction.
2. A small dispatcher creates the outbound call via Twilio or starts the browser call. Both receive the same prompt ID and allowed actions. The next phone input commands the same domain service in either mode.
3. The domain service validates the expected call step, updates booking or transport state, and inserts an audit event in one transaction. It returns a next prompt or terminal response.
4. A coordinator approves the selected volunteer. The same transaction creates one dispatch record. A worker submits it to Twilio or inserts a simulated inbox entry.
5. The dashboard polls the server snapshot, including newest timeline events and state fields. Provider status updates annotate transmission status. The simulated centre records attendance explicitly.

In the one process, keep the booking and approval rules in a domain service backed by SQLite. Use separate adapters for Twilio and the simulator, and keep rendering in the React views.

## Data and invariants

| Record | Essential fields and invariants |
| --- | --- |
| Case | Run ID, case ID, opaque source event ID, fixture person ID, programme code, trigger type and timestamps. Unique on run plus source event. |
| Centre | Fixture ID, label, programme codes and fixed proximity rank or demo distance from the fixture neighbourhood. |
| Slot | Centre, UTC start time, state, owning case and expiry for a hold. At most one owner per slot and at most one held or booked slot per case. Display date and time in Europe/Rome. |
| Call attempt | Case, attempt number, current step, provider SID if known, stage progression, due time if queued, final disposition and mode. Unique on case plus attempt number. |
| Callback task | Case, reason, created time, status and optional operator. At most one open task per case. |
| Ride request | Case, booked slot, opt-in time, pickup time, synthetic pickup address, selected volunteer, approving actor and state. At most one active request per booking. |
| Dispatch | Ride request ID, stable dispatch ID, payload template, mode, worker state and provider SID if known. Unique on ride request. |
| Audit event | Monotonic ID, run, case, timestamp, actor, type, prompt ID, normalized intent or digit and reason code where applicable. Append with the corresponding state mutation. |
| Attendance | Confirmed slot ID, yes/no outcome, time and recording actor. One outcome per booked slot. Absence of a record means pending. |

Seed one synthetic Rosa, two centres that support mammography, one closer fixture without capacity or eligibility for a negative test, two dates at the winning centre, and two volunteers with different availability. Give the primary and alternative real future timestamps relative to the event and set a configurable demo clock. Phone numbers for live tests come from an environment allowlist keyed by role. They are never stored in seed files.

**Slot selection.** Start with centres that support the supplied programme. Filter to future, unoccupied slots within a configurable 14-day window. Sort by centre distance, then slot time, then stable ID. Use precomputed synthetic distances and show them as estimates. Claim the winner transactionally with a conditional write. A different date at the same eligible centre is preferred when Rosa presses 2. Treat this second slot as a displayed offer. At acceptance, atomically release the original hold and claim and book the still-free alternative. If the alternative has gone, keep the original hold and replay the available choices. If the original is stale, end the booking branch and create a callback task.

**Hold policy.** Choose a 48-hour hold and a next-business-day retry for the fictional service, with the hold cut off before the appointment starts. If the next retry would land after expiry, create the callback task directly. Use a separately labelled 15-second retry during the event. Apply expiry at startup, during the worker tick and when a booking is attempted. Release on wrong number, expiry or coordinator handoff after attempts are exhausted. On key 3, keep the hold until its expiry so the coordinator can refer to the offer. Post-confirmation call failures never release a booked slot.

**State.** Booking moves from held to confirmed on explicit acceptance, or from held to released or expired. Rescheduling is represented by a changed slot plus an audit event, with the new booking confirmed. Call state tracks queued, ringing, answered and terminal dispositions independently. Transport progresses from requested to approved or declined. SMS dispatch progresses from queued to accepted by the provider, then sent or delivered, failed, or unknown when acceptance cannot be determined. The simulation writes simulated. Volunteer assignment and provider delivery are separate facts.

## Phone flow and webhook contracts

| Step | Inputs and next action |
| --- | --- |
| Privacy gate | 1 reaches the booking menu. 0 records wrong number and suppresses re-dial. Silence never moves to the appointment details. |
| Booking | 1 confirms the active hold and plays success. 2 renders the alternative offer. 3 queues a callback and ends the call. |
| Alternative | 1 confirms the available alternative. 2 returns to the original offer. 3 queues a callback. |
| Accompaniment | 1 concludes with the booking confirmed. 2 plays the separate ride permission prompt. |
| Ride permission | 1 creates a pending request. 2 concludes. An empty result leaves booking confirmed and creates no ride request. |

Play the applicable prompt inside the TwiML Gather so DTMF can interrupt playback. The normal menu uses input dtmf, numDigits 1, an explicit finish-key setting, actionOnEmptyResult true and a server-issued action nonce. Start with a six-second input timeout and one repeat per step. Cap the call at eight input turns including repeats and backtracking. Play the successful booking readback before opening the accompaniment Gather so it cannot be skipped by an early key press. Set a call-attempt timeout and test hang-up before and after booking. Use a short neutral preamble before any appointment detail. Treat an answered or completed provider state as a technical signal because a voicemail system can answer. [Twilio Gather](https://www.twilio.com/docs/voice/twiml/gather) · [Twilio Call Resource](https://www.twilio.com/docs/voice/api/call-resource)

Implement the fixed doctor/112 route in the simulator with a canned synthetic phrase. If time allows, announce key 4 at the booking menu to open a dedicated speech turn. Twilio’s combined DTMF and speech collection acts on whichever arrives first, so keep the main menu DTMF-only. Use a supported Italian recognition configuration verified in rehearsal. Accept whole normalized phrases from the allowlist. A phrase with a health-related keyword takes the fixed referral route ahead of any booking intent. Save a distinct completed referral outcome so this branch cannot trigger an immediate automatic redial. Unknown speech, speech errors or silence return to the keypad. Save only intent or referral-event codes. Keep speech disabled in live mode until this set of branches has passed rehearsal. [Twilio Gather input and language](https://www.twilio.com/docs/voice/twiml/gather#input)

| Interface | Implementation contract |
| --- | --- |
| POST /api/demo/start | Coordinator session only. Choose one fixture and modes. A stable client idempotency key yields the existing case on repeat. |
| GET /api/cases/:id | Coordinator session only. Read current states and latest audit entries. Poll every second. |
| POST /api/sim/:attemptId/input | Local simulator only. Send current step nonce and digit or a canned test phrase. Return the next prompt and allowed inputs. |
| POST /webhooks/twilio/voice/:attemptId | Signed form webhook. Bind CallSid to the known attempt and render the initial TwiML. The pre-created attempt ID is available even if this request arrives before the creation response. |
| POST /webhooks/twilio/voice/:attemptId/input/:nonce | Signed form webhook. Check CallSid and the nonce against the expected step, then run the same domain command as the simulator. Replay an already-consumed nonce with its saved TwiML. Reject a stale unmatched step without modifying the case. |
| POST /webhooks/twilio/voice/:attemptId/status | Signed form webhook. Deduplicate by SID and event sequence when available. Accept asynchronous delivery without regressing the call or undoing a committed booking. |
| POST /api/rides/:id/approve | Coordinator session only. Validate selected volunteer against current slot and pickup availability. In one transaction approve, append an audit entry and create the dispatch record. |
| POST /webhooks/twilio/sms/:dispatchId/status | Signed form webhook when live SMS is enabled. Validate and bind MessageSid, then update provider delivery state. Duplicate or late callbacks cannot cause redispatch. |
| POST /api/demo/clock, /api/cases/:id/attendance, /api/demo/reset | Local demo controls. Advance a fixture clock, record a simulated centre outcome for a confirmed appointment, or start a new simulated run. Disable reset for live sessions. |

Use JSON for local API requests and HTTP 409 for invalid transitions. Webhook handlers consume Twilio’s form requests and return TwiML XML or a successful empty response as appropriate. Use the SDK to validate signatures against the exact public URL before processing. Test with HTTPS terminated by the tunnel and make sure the app reconstructs the URL from its configured public origin. Stream no caller audio and keep the webhook request bodies out of logs. [Twilio Express request validation](https://www.twilio.com/docs/usage/tutorials/how-to-secure-your-express-app-by-validating-incoming-twilio-requests) · [Twilio Message status callbacks](https://www.twilio.com/docs/messaging/api/message-resource#twilios-request-to-the-statuscallback-url)

## Retries, dispatch and exposure

- **Call retries.** Persist the queued attempt and due time. Claim due work atomically in a single-process worker. Before booking, a busy call, no answer or closed call without a booking decision can schedule the second attempt. Key 0 suppresses and key 3 escalates immediately. After confirmation the worker closes follow-up calling even if the transport question was skipped. A failed or unknown outbound submission makes a coordinator task for manual review. Treat the provider’s completed callback and the persisted menu outcome as separate inputs. Avoid scheduling a retry while an input callback may still be in flight.
- **Dispatch.** Persist approval and one queued dispatch together. After claiming, send a fixed SMS template with pickup date and time, synthetic pickup address and destination. Keep approval, send attempt and delivery as separate timeline entries. If a provider request times out after possible acceptance, leave the record in unknown and reconcile with the provider console or a later signed callback. A worker restart preserves unknown and in-flight cases for review. Keep a record of explicit failures for manual follow-up.
- **Exposure.** Bind coordinator and simulator routes to localhost or block them at the public ingress. Only provider routes and generic prompt audio are reachable through the tunnel. Require the correct demo actor for approval. Build with synthetic participant records and use consenting, allowlisted test numbers. Use server-side provider secrets and disable raw body and number logging. Check tracked files before pushing for credentials, DB files, test handset numbers and vendor-generated audio with unverified redistribution terms.
- **Fallback controls.** Choose voice and SMS modes independently when starting a run. If a live call is already in flight, end or reconcile it before reusing the test handset. Demonstrate the fallback with a fresh synthetic run and its own case state. The simulator works without external APIs or network services, including for prompt audio.

## Provisioning and cost

Use server configuration for live Voice and SMS flags, the public HTTPS origin, Twilio credentials and approved sender identities, the recipient allowlist and the demo clock. Start in simulation when live configuration is absent. Validate the provider configuration at startup when live mode is requested.

**Before the event**, agree on team roles, read the rules, install Node, Git and ngrok, and check that the team can access the intended provider accounts and consenting test devices. That is tool preparation under the FAQ. Create app code, demo assets, integration and the submission repo during the hackathon. A useful early hardware check is whether the planned +39 handset can receive a stock test call and send keypad tones. [Codemotion preparation rules](https://go.codemotion.com/beautiful-hack-2026/) · [Twilio keypad tutorial](https://www.twilio.com/docs/voice/tutorials/how-to-gather-user-input-via-keypad)

**Voice gate on event day.** From the actual project account, make a call using the intended caller ID, public webhook and exact test destination. Verify country routing and permissions, the provider announcement if present, prompt playback, accepted keypad digits and status events. Twilio lists Italian outbound voice and advises using a Twilio number for domestic calls. Its trial guide restricts country and verified destinations, and the sample outbound API flow lists template URLs even though the guide describes support for some custom TwiML. Treat end-to-end custom outbound webhook behavior on your account as something to prove. Plan on a team-provided paid account with a working route if the trial cannot do this. A mobile phone running the same IVR proves the menu. Call it a live landline demo only after testing a keypad landline. [Italy voice guidelines](https://www.twilio.com/en-us/guidelines/it/voice) · [Trial Voice](https://www.twilio.com/docs/usage/trials/try-out-voice) · [Voice geographic permissions](https://help.twilio.com/articles/223180228-International-Voice-Dialing-Geographic-Permissions-and-How-They-Work)

**SMS gate.** Verify a supported sender and consenting +39 destination separately. For the public demo, show the synthetic pickup data even when the transport SMS travels to a real teammate’s number. Check actual receipt and, when available, the delivery callback. If this fails, use the simulated inbox and label it on the projector. [Twilio Italy SMS guidelines](https://www.twilio.com/en-us/guidelines/it/sms)

**Audio gate.** Preview a stock voice with the full Italian script, including the date, centre and 112. Generate prompts on demand from the provider UI during the event, then download and reuse them locally. ElevenLabs describes attribution requirements for free-plan audio. Confirm how to satisfy those terms alongside the organizer’s brand-neutral rule for the stage and any public recording. Use team-recorded audio if the plan or terms are unresolved. [ElevenLabs billing and usage rights](https://elevenlabs.io/docs/overview/administration/billing) · [Organizer rules](https://go.codemotion.com/beautiful-hack-2026/hackathon-long-life-hack/)

**Illustrative usage.** The Italy Voice page lists US$0.0168/min for fixed lines and US$0.0445/min for mobile calls from the EEA, with different mobile routes priced separately. The Italian SMS page lists US$0.0927 per outbound segment for its displayed sender options. Twenty connected fixed-line minutes and ten single-segment texts cost about US$1.26 at those listed rates, before number rental, taxes, rounding, carrier and any speech/audio or hosting costs. Actual sender availability and route are more consequential for the demo than this usage estimate. [Italy Voice pricing](https://www.twilio.com/en-us/voice/pricing/it) · [Italy SMS pricing](https://www.twilio.com/en-us/sms/pricing/it)

## Test matrix

| Scenario | Expected observable result |
| --- | --- |
| Synthetic no-show, then 1 | Exactly one eligible hold, one accepted booking and the same state after refresh. |
| Nearest centre unavailable or ineligible | Choose the next eligible centre with capacity. If all are unavailable, queue a human callback. |
| Duplicate event or duplicated digit webhook | Reuse the existing case or saved response. Exactly one booking mutation. |
| Press 2, accept an alternative | New time and centre read back correctly. Original hold released in the same transaction. |
| Alternative claimed concurrently or hold expired | No double-booking. Offer the original if valid, or create a callback task. |
| Wrong number, unanswered call, hang-up | No private appointment detail before keypad gate. Wrong number suppresses calls. Retry once for incomplete booking, then one human task. Hang-up after confirmation preserves booking. |
| Press 3 from either booking menu | One immediate callback task and confirmation prompt. |
| Lift declined, then separately requested | Declining or silence sends nothing. Explicit opt-in creates a pending request and approval produces one dispatch, even if double-clicked. |
| Bad or duplicated provider status | Bad signature is rejected. Duplicate or late status does not regress a final state. Ambiguous provider timeout remains visible for reconciliation. |
| Speech variant | Allowed phrase advances its step. Unknown speech returns to keypad. Scripted health keyword plays fixed referral with zero booking mutations. |
| Offline rehearsal | Kill the tunnel and external connections. Run the browser keypad workflow and simulated inbox, mark attendance, refresh, reset and rerun. |
| Device rehearsal | Verify actual ringing, intelligible audio, physical keypad 1/2/3, a new prompt and the dashboard update on the event handset. |

## Build schedule and ownership

| Rome time | Target |
| --- | --- |
| Opening until 10:30 | Confirm submission fields, pitch length, allowed branding and whether video is required. As soon as building opens, smoke-test the live voice route while the others start the domain service and dashboard. |
| 10:30–11:45 | Engineer A builds slots, case and dial state. Engineer B builds the page, browser keypad and polling. Engineer C or the product lead tests voice provisioning, prepares prompts and gets a fixed greeting and first DTMF webhook flowing. |
| 11:45–13:00 | Complete local no-show → reserve → confirm end to end, then connect Twilio to the same logic. Add the alternative and callback branches. |
| 13:00–14:15 | Add transport opt-in, approval, SMS preview/inbox and attendance. Add real SMS only if sender and route pass. |
| 14:15–15:15 | Rehearse on actual hardware, test offline, verify duplicate and timeout paths, and fix the main flow. Add optional speech only if both demo paths are stable. |
| 15:15–16:00 | Freeze core behavior. Make a clean local run from the repository, verify the public link and prepare a short pitch and backups. Submit through the form by 16:00. |

For three people, assign domain/data, dashboard/product and voice/integration. With four or five, assign a dedicated demo owner and a test/release owner. If time runs short, cut live SMS, live speech and dashboard polish first. Keep booking through 1/2/3, the nearest-centre rule, one callback path, coordinator-gated simulated dispatch and attendance.

## Repository and handoff

Publish the code written at the event in a public GitHub repository with clear startup and simulation instructions, synthetic seed data, a lockfile, private environment configuration template, and the noncommercial source license required by the organizer. **PolyForm Noncommercial 1.0.0** is a candidate. The organizer uses the phrase open source while also requiring the exclusion of commercial use. Describe the repository as source-available under the selected noncommercial license and confirm the choice at opening. The Open Source Definition allows commercial use. Include a way to run the demo with local voice assets permitted for redistribution, or regenerate the optional ElevenLabs assets from the script. [Organizer rules](https://go.codemotion.com/beautiful-hack-2026/hackathon-long-life-hack/) · [PolyForm license releases](https://github.com/polyformproject/polyform-licenses/releases) · [Open Source Definition](https://opensource.org/osd)

The user journey, exact Italian copy and scope priorities are in [the product requirements](PRD.md).
