# Ti Chiamo Io: project context

This is the full context for a new chat. It records what we decided, why, and what is still open.

**Event:** Codemotion "Beautiful Hack 2026: Long Life Hack", **2 Dec 2026**, MAXXI Rome (Hackathon 2). The challenges are promoted by Fondazione MSD.

**Team:** strong coders but **no Italian speakers**. The user is based in Naples.

**Rule:** no project code may be written before the event. Research, docs and account setup only.

## Reference docs (in `docs/`)

| File | What it is |
|---|---|
| `docs/PRD.md` | Product requirements P01–P13, Italian call script, dashboard, demo steps (copy of `~/Downloads/PRD.md`) |
| `docs/TRD.md` | Stack, data model, webhook contracts, retries, test matrix (copy of `~/Downloads/TRD.md`) |
| `docs/research-report.md` | Market scan, 6 concepts (A–F), evidence, build plan |
| `docs/review.md` | Blunt jury review: scored 6/10 ("pivot") before the v2 fixes below |
| `docs/winner-prompt.md`, `docs/reviewer-prompt.md` | The prompts used to generate the two docs above |

⚠️ This file holds newer decisions than the PRD and TRD: the transport options, the volunteer accept flow, sustainability, and the Vapi findings. Where they disagree, this file wins.

---

## 1. Hackathon facts

**Schedule**
- Build runs about 10:30–16:00.
- The **submission form is due at 16:00**.
- Jury voting runs 16:00–17:00.

**Teams:** 3–5 people.

**Prizes**
- 1st: €5k in Amazon vouchers, for the **"most innovative" project across both hackathons**.
- 2nd and 3rd: a Codemotion Lifetime Pass.

**Judging criteria:** Relevance, Impact, **Accessibility (low digital literacy)**, Technical quality, Presentation.

**The question:** "People are living longer. What should healthcare look like in 30 years?" The common thread is proactive prevention that leaves no one behind. "Dialogue between generations" is an explicit angle.

**The three challenges**
- **C1 Welfare & Community:** 40% of people over 65 live alone.
- **C2 Connected Care:** reach screening non-responders, **including people without smartphones**. 2025 uptake was 58% for mammography and 44% for cervical screening.
- **C3 Daily Prevention.**

**The 8 hard rules**
1. Non-commercial: **no "business model"**, ads or sales. Say "sustainability model" instead.
2. No brands and no drug names. That includes logos on slides.
3. Open source under a non-commercial licence. The plan is PolyForm Noncommercial 1.0.0; confirm it with the organisers.
4. **Non-diagnostic:** no risk scores and no interpreting symptoms.
5. Works alongside doctors: refer to the GP/SSN or to 112.
6. No drug or vaccine advice.
7. No shortcuts.
8. Synthetic or open data only, with simulated sites.

**Deliverable:** a **working live prototype** (slides or mockups alone are not enough), a pitch, and a public repo.

---

## 2. The idea (decided): **Ti Chiamo Io v2**, with concept C built in

**One line:** a voice call on *any* phone (mobile or landline) reaches people aged 50–74 who missed their screening. It offers a **pre-booked appointment** they confirm with the keypad, and it arranges **someone to go with them** or transport. A human coordinator approves every action. It hits C2 and C1, plus the generations angle.

**Persona: Rosa, 66, Naples.**
- Lives alone and missed her mammography invitation.
- ASL Napoli 1 offers mammography to ages 50–69.
- No smartphone skills needed.

**Volunteer persona: Amir, 22**, an Egyptian engineering student at Federico II. He earns credits and practises his Italian with Rosa. *"Non è beneficenza, è uno scambio."* ("It's not charity, it's an exchange.")

**Pitch lines**
- "Korea watches, ours acts."
- "Funziona su qualsiasi telefono, anche il fisso della nonna." ("Works on any phone, even grandma's landline.")
- "The innovation is the system, not the AI."

**Cut from scope:** open-ended LLM chat, isolation scores, WhatsApp, weekly social check-in calls.

### Call flow (keypad-first)
1. **Disclosure and privacy gate:**
   > «Buongiorno, sono l'assistente automatico del servizio di prevenzione. Questa è una chiamata dimostrativa. Se è la persona invitata e può parlare in privato, prema uno. Se abbiamo chiamato il numero sbagliato, prema zero.»

   No appointment detail is said before the caller presses 1.
2. **Offer the pre-booked slot.** Read it from data, never generate it.
   > «Le abbiamo riservato un appuntamento per giovedì 10 dicembre alle dieci, al Centro Demo A.»

   Then the menu: **1 confirm · 2 change · 3 operator callback · 9 repeat.**
   - On **2**, offer the alternative: «venerdì 11 dicembre alle undici».
3. **On confirm:** «Perfetto, l'appuntamento è confermato.»
4. **Transport question.** It asks about logistics only, never health.
   > «Come preferisce arrivare all'appuntamento?»

   - **1** I can go alone: send a reminder the day before.
   - **2** I'd like someone to walk with me: a **student companion**.
   - **3** I need a car: an **association driver**, and a student can ride along.
   - **4** I can't go out: an accessible vehicle, **or bring the test home**.

   The PRD's simpler version is «Ha qualcuno che La accompagni?» ("Do you have someone to go with you?") with 1 yes / 2 no. On **2**, a separate opt-in follows: 1 to request a lift. A volunteer is dispatched only after that explicit opt-in.
5. **Goodbye and hang up.** Then the backend creates the request.
6. **Fixed health referral, decided by keywords and never by the LLM.**
   - Trigger words: dolore, male, sangue, medicina, sintomo, emergenza, malattia, petto.
   - It plays exactly:
     > «Per informazioni sulla Sua salute, si rivolga al Suo medico. In caso di emergenza, chiami il centododici.»
7. **Error handling**
   - After an invalid key, repeat more slowly.
   - Two failures lead to the operator callback.
   - Retry, then create a callback task.

### Volunteer and transport flow (after the call ends)
1. The call ends and a **ride_request is created as PENDING**. The dashboard shows an **Approve** button.
2. The coordinator (Casa della Comunità or a social worker) approves it.
3. **The volunteer's phone buzzes** with **[Accetto]** and **[Non posso]** buttons. The message holds the pickup time, address and destination only, **never the exam**:
   > «Passaggio 10/12 ore 09:30. Partenza: Via Dimostrativa 12. Destinazione: Centro Demo A.»
4. **Accetto** marks it ACCEPTED and updates the dashboard. Optionally, Rosa gets a confirmation: "Marco La accompagnerà" ("Marco will go with you").
5. If nobody accepts, the request goes back to the coordinator.
6. **Channels**
   - Primary: a **Telegram bot or ntfy.sh** (instant, free, has buttons).
   - Fallback: a simulated SMS inbox in the browser.
   - Optional: Twilio SMS. Italian sender rules are unclear; some providers need AGCOM registration.

**Provider types**
- A student companion.
- An association driver: AUSER Filo d'Argento, Misericordie, Croce Rossa, ANPAS, or municipal social transport.
- Kit pickup.

**Legal constraint:** volunteers must work through a **registered association that insures them** (Codice Terzo Settore, art. 18). Students never drive Rosa in their own car.

### "Bring the test home" (option 4)
- **Bowel screening:** a stool test kit collected at the pharmacy. A student picks it up and drops it back.
- **Cervical screening:** HPV self-sampling at home (pilots exist in Italy).
- **Mammography:** mobile mammography vans.

Check which of these run in Campania before saying them on stage.

### Dashboard
- Shows factual statuses only, for example "Called / Confirmed / Ride pending / Accepted / Attended".
- A visible **guard-rail log**, such as "health keyword detected → fixed referral played", and an audit log.
- **Attendance** recorded yes/no.
- No scores and no health inferences.

---

## 3. Sustainability model (never call it a "business model")

| Part | Who pays | Why they'd want to |
|---|---|---|
| Calls | ASL or Region screening budget | Screening coverage is a national performance indicator (LEA) and Campania scores low |
| Coordinator | Casa della Comunità (PNRR Mission 6) | Coordinating care in the area is already its job |
| Transport | Municipal social services and associations | Social transport is already budgeted |
| Volunteers | Free to the system: schools, universities, Servizio Civile | They need placements |
| Software | Open source, non-commercial | No licence fee |
| Pilot | Foundations: Fondazione MSD, Fondazione con il Sud, banking foundations | A natural fit |

**Why students take part**
- **High schoolers:** school work-placement hours (formazione scuola-lavoro, formerly PCTO, about 90 or more). They can't drive, so they walk with Rosa or keep her company.
- **University students:** university credits (CFU).
- **Servizio Civile Universale:** ages 18–28, about €500 a month, open to non-EU residents.
- **International students:** Italian language practice.

**Cost of a call:** about **$0.13** for 3 minutes to an Italian mobile (Twilio $0.0445/min), or about $0.05 to a landline. "Less than a coffee per saved screening."

**Still to verify:** current PCTO hours, the Servizio Civile allowance, CFU for volunteering at Naples universities, HPV self-sampling and mammography vans in Campania, and Naples social taxis.

---

## 4. Evidence (use these and nothing else)
- **Allgood et al. 2017, *Lancet Oncology*:** giving non-attenders a second, fixed (pre-booked) appointment raised attendance to **22% vs 12%** (RR 1.81).
- **US RCT, phone outreach plus scheduling:** **18% vs 6%** (PMID 32696304).
- **PASSI d'Argento:** 14% of over-65s had no contact with anyone in a week.
- **ISTAT 2025 internet use:** 72.5% of people aged 65–74 and only 35.7% of over-75s, so **about 64% of over-75s are offline**.
- ❌ Drop the "Cochrane: a phone call doubles the odds" claim; it's unverified.
- ❌ No data supports "older people only have landlines". Say "any phone" instead.

**Competitor: Korea's CLOVA CareCall** (Naver HyperCLOVA)
- In 128 of 229 districts.
- Weekly calls of 1.5–3 minutes covering meals, sleep and health, reviewed by social workers.
- Its weaknesses: the LLM is hard to control, it repeats itself, it causes privacy discomfort, and there's no outcome evidence.
- Our difference: we **act** (book the appointment and arrange transport), the speech is deterministic, and we measure outcomes (attendance).

---

## 5. Tech decisions

**Stack (per the TRD)**
- Node.js 24, TypeScript, Express 5, React + Vite.
- SQLite, switching from `node:sqlite` to **better-sqlite3**.
- ngrok tunnel.

**Stage voice: Twilio Programmable Voice, paid account** (about $20 to upgrade, which removes the trial message)
- TwiML `<Gather>` for the keypad and `<Play>` for the audio.
- Audio: **pre-generated ElevenLabs MP3s** (Multilingual v2, Italian voice, paid plan so no attribution is needed). Fallback: Twilio `<Say>` in Italian.
- Use the team's **own +39 mobile as a Verified Caller ID**. An Italian Twilio number needs regulatory documents. The team does have Italian numbers.
- **Offline fallback:** a browser keypad plus the simulated inbox, which go through the same state machine.

**Webhook endpoints (TRD)**
- `POST /api/demo/start`
- `GET /api/cases/:id`
- `POST /api/sim/:attemptId/input`
- `POST /webhooks/twilio/voice/:attemptId[/input/:nonce|/status]`
- `POST /api/rides/:id/approve`
- `POST /webhooks/twilio/sms/:dispatchId/status`
- `/api/demo/clock`, `/attendance`, `/reset`

**Data model (TRD):** Case, Centre, Slot (48-hour hold), Call attempt, Callback task, Ride request, Dispatch, Audit event, Attendance.

**Add to the data model:** the volunteer's accept/decline state and the transport option (1–4).

**Rejected or test-only providers**
- **Telnyx:** trial and paid plans prepend an English "automated call… Telnyx" announcement until full KYC verification. Not for the stage.
- **Vapi:** **test bed only.** It gives $10 of free credit, but its free numbers are US-only. To call Italy you must import a Twilio, Telnyx or Vonage number. **Keypad input doesn't work in web calls.**
- **Retell** ($10 credit) and **Bland** (about $2) are alternatives for testing.

**What the Vapi test call taught us** (it confirmed the choice of keypad + MP3s for the stage)
- **Problems seen:**
  - It opened in English ("Hello,.") because the First Message was never changed.
  - It made up its own identity check and accepted the wrong name.
  - It **hallucinated a date and centre** ("giovedì 3 dicembre", "Centro Demo E").
  - It spoke ungrammatical Italian ("A qualcuno ce la accompagni?").
  - It misheard "due" as "Tu", which **wrongly triggered the health referral**.
  - It ignored "One" said in English.
- **Fixes if we keep testing on Vapi:**
  - An Italian First Message.
  - A 1/0 privacy gate.
  - Inject the date and centre as `{{slot_date}}` and `{{centre}}` variables.
  - Trigger the health referral only on the keyword list.
  - Accept uno/one/1 and read the choice back.
  - Test on a real phone.
  - Try Vapi Workflows.
- **Vapi settings:**
  - Transcriber: Soniox set to Italian, or Deepgram nova-3 with `it`.
  - Model: GPT-4.1 or 4.1-mini at temperature 0.2.
  - Voice: ElevenLabs Multilingual v2 or turbo v2.5 with an Italian voice, or Azure it-IT-ElsaNeural.
  - Advanced: keypad input on, 2-second timeout, 180-second maximum call length.

---

## 6. Proposed fixes to the PRD/TRD (not applied yet)
1. Three scope tiers: **must** / **should** / **only if everything works**.
2. Innovation story: "the system, not the AI".
3. A 30-year vision paragraph.
4. Make the intergenerational angle explicit (Amir).
5. Add press 9 to repeat, and slower speech after an invalid key.
6. Use better-sqlite3.
7. Brand rule: no logos on slides; paid ElevenLabs plan.
8. Decide who owns the pitch and what language it's in.
9. Add the 4-option transport question, provider types, "bring the test home", the sustainability section, the volunteer accept/decline flow with the Telegram/ntfy channel, and the "any phone" framing.

---

## 7. Open items

**Ask the organisers** (community+it@codemotion.it)
- Is account setup before the event allowed?
- Is PolyForm Noncommercial acceptable?
- Can the pitch be in English?
- Is a video required, and how long is the pitch?
- What fields does the submission form have?
- How are teams assigned?

**Get a native Italian speaker to review the script.**

**Before the day**
- Upgrade Twilio.
- Verify the caller ID.
- Generate and check all the MP3s.
- Set up the Telegram bot or ntfy topic.
- Install ngrok.
- Rehearse the demo 3 times in a row with no failures.

**Unrelated item flagged earlier:** an Indian "voice-first product idea" form, due 29 Nov. The user never responded.
