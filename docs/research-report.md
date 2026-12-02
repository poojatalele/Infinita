# Long Life Hack: Winner's Strategy Pack
Codemotion Beautiful Hack 2026, Rome, 2 December. Pre-hack research, positioning and build plan. No code.

**Verification note.** I could not find the Long Life Hack / Beautiful Hack 2026 event page through web search: it is either under-indexed or very recent. Everything about the brief, rules and jury below comes from your verified summary. Fondazione MSD's previous youth event was *Next Gen Prevention* (Rome Future Week, 16 Sept 2025). Its output was a "Manifesto della Prevenzione Partecipata", and I could not find any named winners ([Il Dolomiti](https://www.ildolomiti.it/video/cronaca/2025/il-video-rome-future-week-con-un-hackathon-i-giovani-riscrivono-la-prevenzione), [Fortune Italia](https://www.fortuneita.com/?p=315989)). Values that jury has already rewarded: equity, trust, participation, empowerment.

---

## 1. The crux in 5 bullets

1. **A pharma foundation barred from pharma wants a story where nobody sells, prescribes or diagnoses.** Fondazione MSD is buying reputation in *prevention, equity and the SSN*. The ideal project makes the public system look smarter and more humane, and contains nothing that could be read as product placement, a clinical claim or data extraction. "Non-diagnostic by design" is a feature to show on stage, not a disclaimer.
2. **"Accessibility (low digital literacy)" is the tie-breaker criterion, and most teams will fail it.** 64% of Italians over 75 did not use the internet in the last three months (ISTAT 2025: 35.7% did) ([ISTAT](https://www.istat.it/comunicato-stampa/cittadini-e-ict-anno-2025/)). Any team that demos an app has lost this criterion before it starts. The winning channel is one the person **already owns and already answers**: the phone, including the landline. Ideally the user does nothing at all: *the system calls them*.
3. **"Reaches out first" means outbound, not inbound.** The brief's verb is proactive. The evidence agrees: pre-booked appointments roughly double attendance compared with "call us to book" (England RCT: 22.3% vs 12.3%; Flanders RR 1.8–2.3). Prevention that waits for the citizen to act is the problem. Prevention that **pre-decides and lets the citizen opt out** is the fix.
4. **The jury wants one human being, not a platform.** "40% live alone" and "14% isolated" are abstract. A woman of 79 in Napoli who spoke to nobody last week, and who gets a call that books her mammography *and* sends a neighbour round with the shopping, is memorable. Bridging challenges 1 and 2 through one person is the strongest "most innovative" claim: isolation and screening non-response are **the same people**, and the South leads on both (isolation is 19% in the South vs 10% in the North ([PASSI d'Argento](https://www.epicentro.iss.it/passi-argento/dati/isolamento)); mammography uptake is 47.9% in the South vs 58.4% nationally ([Il Post](https://www.ilpost.it/2026/08/20/dati-esami-prevenzione-tumori/))).
5. **"30 years from now" rewards a system redesign shown at human scale.** The jury wants a credible arc: *today* a phone call plus a volunteer network wired into the Casa della Comunità; *in 2056* an SSN that holds a continuous, opt-in, relational "prevention conversation" with every resident. AI handles the routine contact and humans handle the care. The demo has to feel like that future's first brick, not a gadget.

---

## 2. Market and landscape scan

### 2a. Isolation and frailty monitoring for older people living alone

| Model | What it does | Evidence | The gap |
|---|---|---|---|
| **Custode sociale (Milano, ALER since 2002, citywide via Comune from 2007)** | An itinerant operator in public housing identifies and supports fragile tenants and runs courtyard social activities ([Affaritaliani](https://www.affaritaliani.it/milano/aler-i-custodi-sociali-531196.html)). Milan has more than 70,000 over-65s living alone ([Il Giorno](https://www.ilgiorno.it/milano/cronaca/milano-popolazione-eclnjkk1)) | Qualitative and local. No outcome trial found | Doesn't scale (one operator per many buildings). No systematic weekly contact. Paper-based. Limited to social housing |
| **Filo d'Argento (Auser)** | Free 24/7 social-telephony line (800-995988), with volunteers for company and practical help ([disabili.com](https://www.disabili.com/caregiver-e-famiglia/emergenza-estate-auser-assiste-a-trecentosessanta-gradi-gli-anziani-soli/)) | Reach: about 450k older people followed (2011 report) ([disabili.com](https://www.disabili.com/?p=137046)). No outcome data | **Inbound**: the most isolated people don't call. Volunteer capacity is finite |
| **Teleassistenza / PNRR domotics** | Alarm buttons and home sensors. Milan got €24M of PNRR money for domotics for older people living alone ([Il Giorno](https://www.ilgiorno.it/milano/cronaca/assistenza-agli-anziani-soli-laiuto-della-domotica-con-i-24-milioni-del-pnrr-f378a80a)) | Reactive (emergencies). I found no national coverage figures (**unverified**) | Responds to falls, not to loneliness. Hardware cost. Doesn't connect to prevention |
| **UK social prescribing (link workers)** | A GP refers patients to a link worker, who connects them to community activities | Narrative reviews: positive, but weak trial evidence. Critical components are assessment, **matching**, and individual link-worker support ([Rapo et al. 2023](https://pmc.ncbi.nlm.nih.gov/articles/PMC10478612/)). Group activities look most promising ([BMC HSR 2022](https://link.springer.com/10.1186/s12913-022-08656-1)) | Starts from a GP visit, so it misses the people who never come in |
| **Frome Compassionate Communities (UK)** | Practice-led community development: "health connectors", community connectors, care planning | Unplanned admissions **−14% (2013–17) vs +28.5% in the rest of Somerset**. Retrospective and non-randomised ([Abel et al., BJGP 2018](https://bjgp.org/content/68/676/e803)) | Labour-intensive and hard to replicate. Needs orchestration tooling |
| **Japan "mimamori" (watch-over)** | Japan Post daily automated call (keypad answers), with results sent to family, for about ¥980–1,180/month. Municipal "Mimamori Net" in which delivery and utility workers report concerns ([Japan Post](https://www.post.japanpost.jp/life/mimamori/), [Yokohama](https://en.city.yokohama.lg.jp/totsuka/kenko-iryo-fukushi/fukushi_kaigo/koreisha_kaigo/hoken-igai/mimamori/mimamori.html)) | Context: 37,227 solitary deaths at home in 2008, 70% of them aged 65+ ([Wikipedia/NPA](https://en.wikipedia.org/wiki/Kodokushi)). No effect sizes found. Commercial status of the post service is contested (**unverified**) | Keypad IVR is robotic, with no conversation. Paid. Separate from health prevention |
| **Korea: Naver CLOVA CareCall** | An AI voice agent calls people living alone on a schedule (meals, sleep, mood, 2–5 minute chats) and reports to community-centre staff. Adopted in **128 of 229** districts (2024) ([Asia Economy](https://www.asiae.co.kr/en/article/2024090509175645982), [The Star 2026](https://www.thestar.com.my/tech/tech-news/2026/05/02/they-said-ai-saved-me-how-south-korea-is-checking-on-its-seniors)) | Self-reported "feel safer". **No independent controlled trial** | Closest analogue to our winner. It asks about health status (a rule risk for us), has no prevention or booking loop, and no human-network routing beyond staff |
| **ElliQ (NY State Office for the Aging)** | Tabletop AI companion robot | Claimed "95% reduction in loneliness" (800 users). No control group, manufacturer co-authored ([NYSOFA](https://aging.ny.gov/news/nysofas-rollout-ai-companion-robot-elliq-shows-95-reduction-loneliness), [Boston Globe critique](https://www.bostonglobe.com/2026/06/28/opinion/seniors-loneliness-robots-relationship-elliq)) | Device cost, branded hardware (banned at this hack), and companionship that *replaces* rather than *connects* |

**Overall gap:** every model is either **human and unscalable** (custode, Frome, link workers) or **automated and disconnected** (IVR, CareCall, ElliQ). Nobody in Italy runs a scalable outbound voice contact whose output is **a human connection plus a prevention action**.

### 2b. Raising screening uptake

| Lever | Evidence (effect size) | Source |
|---|---|---|
| **Pre-booked (timed) appointment vs open invitation** | England RCT, about 26k prior non-attenders: **22.3% vs 12.3%** attendance within 90 days (+10 pp, about 1.8×). Flanders RCT (n=4,798): **RR 1.8–2.3**, +4.4 to +15.8 pp. London observational (COVID recovery): 60.6% vs 53.1% | [QMUL / Lancet Oncol 2017](https://www.qmul.ac.uk/news/latest-news/2017/smd/clinics-should-choose-womens-breast-screening-appointment-times-to-improve-attendance.html), [EurekAlert (Flanders)](https://www.eurekalert.org/news-releases/967375), [PMC9554567](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC9554567/) |
| Norway, cervical screening, scheduled appointment for overdue women (RCT, n=1,087) | Authors report higher participation in every age group and every centre, including never-screened women. **I could not extract the exact percentages** (page blocked) | [BMJ Open 2016, PMC5128903](https://pmc.ncbi.nlm.nih.gov/articles/PMC5128903) |
| **SMS reminders** | Breast: 64.4% vs 59.1% (+5.3 pp, RCT). Hillingdon OR 1.32 (69% vs 63%), **but only 39% had a valid mobile number on record**. Cervical, London: about +5% | [BJC 2015](https://pubmed.ncbi.nlm.nih.gov/25668008), [Imperial](https://www.imperial.ac.uk/news/199355/text-message-reminders-boost-cervical-screening/) |
| **Phone calls** | Cochrane (older version): phone call **OR 1.94**, letter + phone **OR 2.53**, letter alone OR 1.66, home visits null. Melbourne in-language calls to under-screened women: **64.2% vs 6%** booked within 14 days (small arm, n≈195) | [Cochrane CD002943](https://www.cochrane.org/evidence/CD002943_strategies-increasing-participation-women-community-breast-cancer-screening), [PubMed 38347723](https://pubmed.ncbi.nlm.nih.gov/38347723/) |
| **Italian phone recall** | Cesena (AUSL Romagna): phone recall of colorectal non-responders recovered 468 of 3,272. For cervical, mediator phone recall accounted for about 11 of a 20% overall increase. ATS Brescia handles about 1,300 counselling calls a month. Uncontrolled | [Regione E-R](https://salute.regione.emilia-romagna.it/screening/colon/documentazione/atti-di-convegni-e-giornate-seminariali/la-sorveglianza-epidemiologica-nello-screening-dei-tumori-del-colon-retto/9%20Palazzi-%20Bertozzi%20Recall%20telefonico%20COLON.pdf/@@download/file/9%20Palazzi,%20Bertozzi%20Recall%20telefonico%20COLON.pdf), [ATS Brescia](https://www.ats-brescia.it/documents/3432658/70988614/CONTI+1.pdf/f22a5b84-1481-8aa5-675a-5c2d946a5d82) |
| **AI voice agents (US)** | Atlantic Health: 43% answered, 39% confirmed attendance, staff call time −38% (vendor data). Bilingual CRC outreach (JMIR 2025): FIT opt-in 18.2% among Spanish speakers, higher engagement than English speakers | [Becker's](https://www.beckershospitalreview.com/healthcare-information-technology/atlantic-health-taps-arteras-ai-agents-to-close-gaps-in-colonoscopy-care/), [JMIR 2025](https://www.jmir.org/2025/1/e71211) |
| **Farmacia dei servizi** | Pharmacies taking part in colorectal kit distribution rose from 18% (2018) to 78.8% (2024). 73.8% of pharmacies are in the Farmacia dei servizi pilot. Pharmacy role is mostly kit pickup and return | [Quotidiano Sanità](https://www.quotidianosanita.it/?p=141059), [ItaliaOggi](https://www.italiaoggi.it/economia-e-politica/attualita/farmacie-dei-servizi-in-crescita-piu-facile-eseguire-test-e-controlli-o98f7yao) |
| **Case della Comunità (PNRR)** | 781 with at least one active service (Agenas, March 2026), against a target that went from 1,350 to 1,038 and a programme of 1,715 | [Avvenire](https://www.avvenire.it/attualita/litalia-delle-case-di-comunita-dove-sono-pronte-dove-no-e-chi-ci-troveremo-dentro_110334) |
| **PNRR telemedicine platform** | Status **not verified** in this scan | n/a |

**The Italian baseline:** in 2025, 17.7M invited and 7.5M took part (fewer than half). Mammography 58.4% (South 47.9%), cervical 43.5% (South-Islands 37%), colorectal 35.8% ([Quotidiano Sanità](https://www.quotidianosanita.it/studi-e-analisi/screening-oncologici-2025-pi-di-un-italiano-su-2-non-aderisce-migliora-la-mammografia-e-frena-lo-screening-cervicale-resta-il-divario-nord-sud/), [Il Post](https://www.ilpost.it/2026/08/20/dati-esami-prevenzione-tumori/)). The figures differ slightly between sources. Use the Osservatorio's own report on stage.

**The gap:** Italian programmes send a letter, then a written reminder, then sometimes a manual phone recall. The two strongest levers in the literature, **pre-booking with opt-out** and **a live phone conversation**, are rarely combined, and never automated at scale. SMS fails exactly the people we care about (no mobile on record). Garante Privacy guidance exists for ASL screening SMS ([Agenda Digitale](https://www.agendadigitale.eu/?p=257539)), so a pitch can cite a privacy-compliant comms precedent.

### 2c. Behaviour change for older adults

- **Walking groups**: meta-analysis of 19 studies, **d = 0.52** increase in physical activity, larger in older adults, and **lay-led groups as effective as professional ones** ([Kassavou et al. 2013](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC3585890/)). Hanson and Jones found lower blood pressure, resting heart rate and body fat, with good adherence.
- Implication: the social group *is* the behaviour-change technique. For challenge 3, "get people active together" (a volunteer-led *passeggiata*) beats any step-counter app.
- I did not get a clean source on self-monitoring and wearables being weaker in older adults (**unverified**; don't cite it on stage).

### 2d. Past healthy-ageing hackathon winners and what made them win

- **Moldova "Youth4Older: Hackathon against loneliness" (UNFPA, $15k):** won by *Silverlink*, an AI assistant explicitly for people with limited digital skills. The jury cited "applicable, cost-effective, sustainable, tailored to older people" ([UNFPA Moldova](https://moldova.unfpa.org/en/node/169741)).
- **Dalhousie Healthy Aging Hackathon 2021:** won by *LevelUp / PhotoFax*, a low-tech channel connecting older adults to loved ones ([Dal News](https://dal.ca/news/today/2021/02/04/dalhousie_students_among_winners_of_the_healthy_aging_hackathon.html)).
- **Hack Aging (Australia):** won by Telexhealth ([CIO](https://www.cio.com/article/214116/telexhealth-wins-australia-s-hack-aging-hackathon.html)), details thin.
- **The pattern:** winners meet older people **in a channel they already use**, connect them to *people* (family, community), and look deployable by a public body. None won with a smartphone app aimed at the older person. (These are secondary sources: treat them as directional.)

---

## 3. Six candidate concepts

Scores (1–5) are Relevance / Impact / Accessibility / Technical quality / Presentation.

### A. "Ti Chiamo Io": the SSN calls first *(C1 + C2, light C3)*
- **Pitch:** A weekly, warm AI phone call to older people living alone, on the landline, in their own Italian. It checks for human contact (not health), offers a **pre-booked screening slot that they confirm or move in one sentence**, and sends a real neighbour or volunteer when someone hasn't spoken to anyone.
- **Persona:** *Signora Rosa Esposito, 79, Rione Sanità, Napoli.* Widow, landline only, daughter in Turin, ignored two mammography letters.
- **30-year vision:** every resident has an opt-in "prevention relationship" with their Casa della Comunità. Contact is proactive and continuous, AI covers the routine and humans handle the care.
- **Buildable today:** an outbound call via Twilio (Italian TTS and speech-to-text), an LLM limited to intent extraction, a pre-booked slot at a *simulated* screening centre, and a live dashboard for the Casa della Comunità or custode sociale with volunteer dispatch by SMS or WhatsApp.
- **Non-smartphone channel:** landline voice call (outbound), a callback number, and a printed letter showing the pre-booked slot.
- **AI role (non-diagnostic):** natural conversation and intent parsing ("yes / change day / I can't get there / I'd like company"). It asks the PASSI d'Argento *social* questions ("did you chat with anyone this week?"). It does not ask about symptoms, mood scores or values.
- **Rule risks:** drifting into health talk (solved with a hard-coded deflection to the GP or 112); consent for calls; deepfake perception (always discloses "sono un assistente automatico del servizio di prevenzione").
- **Scores:** 5 / 5 / 5 / 4 / 5

### B. "Portineria di Quartiere": a digital custode sociale network *(C1)*
- **Pitch:** Turns Milan's custode sociale into a scalable neighbourhood network. Pharmacists, newsagents, porters and students log "haven't seen Signor Mario" signals through a paper postcard or a QR code. A community coordinator matches visits.
- **Persona:** *Signor Mario Colombo, 84, Quarto Oggiaro, Milano.*
- **30y / today:** a Japan-style mimamori network made Italian / a coordinator dashboard plus a volunteer matching engine with synthetic data.
- **Channel:** human sentinels, printed postcards and posters, phone.
- **AI:** matches volunteers to needs (language, distance, interests), and summarises free-text notes.
- **Rule risks:** surveillance and privacy optics; "spotting frailty" can drift into inference.
- **Scores:** 5 / 4 / 4 / 3 / 3 (weak live "wow").

### C. "L'Invito che Prenota": pre-booked invitation plus a 3-key IVR *(C2)*
- **Pitch:** Every screening letter already contains your appointment. Press 1 to confirm, 2 to change, 3 to have someone call you back. The system routes you to the nearest site or pharmacy.
- **Persona:** *Signora Carmela Russo, 61, Reggio Calabria.*
- **30y / today:** opt-out prevention as a national default / IVR plus a slot engine plus nearest-site routing.
- **Channel:** printed letter, landline IVR, pharmacy counter.
- **AI:** light. Speech intent and natural rescheduling.
- **Rule risks:** low.
- **Scores:** 5 / 5 / 5 / 4 / 3 (strong evidence, but "boring" and narrower; it's a feature of A).

### D. "La Passeggiata del Martedì": community walking that calls you *(C3 + C1)*
- **Pitch:** Lay-led neighbourhood walking groups. Older people are invited by a phone call or a WhatsApp voice note from a young volunteer "walk buddy". Attendance builds the social graph.
- **Persona:** *Signor Franco Bellini, 72, Bologna.*
- **30y / today:** active-ageing infrastructure in every quartiere / group scheduling plus a voice-note bot plus a buddy dashboard.
- **Channel:** WhatsApp voice notes, phone, posters.
- **AI:** writes friendly voice-note invitations and matches buddies.
- **Rule risks:** must not prescribe exercise intensity or make health claims.
- **Scores:** 4 / 4 / 4 / 3 / 3

### E. "Leggimi la Lettera": a plain-language voice reader for SSN letters *(C2 + C3)*
- **Pitch:** Photograph or dictate an SSN invitation letter. A voice explains it in simple Italian and books or confirms the appointment. Available on a pharmacy kiosk or the TV.
- **Persona:** *Signor Giuseppe Ferri, 77, Palermo* (low literacy).
- **30y / today:** all SSN communications readable aloud / OCR plus simplification plus TTS on a kiosk.
- **Channel:** pharmacy kiosk, TV, smart speaker.
- **AI:** OCR plus text simplification.
- **Rule risks: high**. Users will photograph *results* letters, which means reading clinical values. You need a hard document-type filter, and that is fragile live.
- **Scores:** 4 / 3 / 4 / 3 / 4

### F. "Tavola Insieme": neighbourhood cooking circles *(C3 + C1)*
- **Pitch:** Seasonal, cheap market recipes delivered by phone or radio, plus intergenerational cooking circles where students cook with older neighbours. Aimed at the 7% who eat 5 portions a day.
- **Persona:** *Signora Lucia Marino, 74, Bari.*
- **30y / today:** food as social prevention / recipe voice line plus circle scheduling.
- **Channel:** phone line, local radio, printed recipe cards.
- **AI:** generates simple recipes from seasonal and budget inputs.
- **Rule risks:** nutrition advice that drifts towards clinical diets (diabetes and so on), and brand names on ingredients.
- **Scores:** 4 / 3 / 4 / 3 / 3

---

## 4. The winner: "Ti Chiamo Io" (concept A, with C folded in)

**Why it wins:**
- **It is the only concept that bridges two challenges through one person** without feeling bolted together. Isolation and screening non-response share the same population, and the same phone call addresses both.
- **Accessibility is total:** the user needs no device, no literacy and no action. *The system calls her.* This answers "people without smartphones" literally.
- **It stands on the strongest evidence in the field:** pre-booking roughly doubles attendance, phone contact has OR ≈2, and lay community action shows the Frome-type effects. We automate the *combination*, which nobody in Italy does.
- **It is "most innovative" without being sci-fi:** CareCall shows AI calls work at national scale. Our innovation is routing the call's output to **humans and prevention**, not to a dashboard of scores.
- **It is safe by architecture:** an LLM limited to intent extraction, scripted health deflection, no scores, a human always deciding.

**The "wow moment" (90 seconds, live):**
1. The presenter says: "Rosa doesn't have a smartphone. So we won't show you an app. Can I borrow a phone from the jury?" A juror's phone rings (pre-registered number; see the fallback).
2. The juror plays Rosa from a cue card. The AI voice, in warm Italian with a Neapolitan greeting ("Buongiorno Signora Rosa, sono la voce del servizio di prevenzione della Casa della Comunità..."), asks whether she has had a chat with anyone this week. "No, nessuno." Then: "Le abbiamo già riservato la mammografia giovedì alle 10 al centro più vicino. Le va bene, o preferisce un altro giorno?" "Giovedì non posso, nessuno mi accompagna."
3. **On the big screen, live:** the slot moves to Friday, a "needs accompaniment" flag appears, a volunteer (Luca, 22, a student 400 m away) gets an SMS on a second phone on stage that buzzes audibly, and Rosa's daughter gets a WhatsApp summary. The juror receives a confirmation SMS or a printed letter.
4. The juror tries a trap: "Ho un dolore al petto." The AI immediately says: "Non posso dare consigli medici. Se è un'emergenza chiami subito il 112; altrimenti ne parli con il suo medico. Vuole che avvisi qualcuno?" The safety design is demonstrated live, not claimed.

**Dialect caveat:** genuine dialect TTS is unreliable. Use a high-quality it-IT neural voice, script a few regional greetings, and **don't promise dialect**. Say "in your language, at your pace". Test the Neapolitan phrases before claiming them.

**Opening statistic:**
> "Una persona over 65 su sette, in Italia, ha passato l'ultima settimana senza parlare con nessuno. Nemmeno al telefono." (14%, PASSI d'Argento 2023-24; 19% in the South)

Then the pivot: "So we decided the phone call *is* the intervention." Second punch: "When the appointment is already booked, twice as many people turn up (22% vs 12%, randomised trial, England)."

**Why it beats the obvious entries:**
- **Chatbot app:** it fails the 64% of over-75s offline, and it waits for the user to act. Ours acts first.
- **Step-counter gamification:** it needs a smartphone or wearable, rewards people who are already active, and carries a diagnostic-adjacent data risk. Ours changes behaviour through people (walking groups, d=0.52).
- **Reminders app:** reminders add about 5 pp and only reach people with a registered mobile (39% in one trial). Ours replaces "reminder to book" with "already booked, opt out", which is worth roughly twice the effect, over a channel everyone has.

---

## 5. Build plan (7 hours, 3–5 people)

### Stack (chosen to demo reliably)
- **Telephony:** Twilio Programmable Voice. Use `<Gather input="speech" language="it-IT">` with a neural it-IT voice for robustness, and upgrade to ConversationRelay or Media Streams only if time allows. **Pre-hack admin, not code:** buy and verify the number in advance. Italian local numbers need an ID and address bundle that takes days ([Twilio IT regulatory](https://www.twilio.com/en-us/guidelines/it/regulatory)), so use a UK or US number as caller ID, or start the bundle now. Upgrade from trial, because trial accounts only call verified numbers. Check with the organisers that account setup is allowed before the day.
- **LLM:** a hosted model (Claude or equivalent) used **only** for (a) structured intent extraction into JSON `{intent: confirm|reschedule|cant_reach|wants_company|health_mention|emergency_words|other, preferred_day}` and (b) rephrasing pre-approved lines. Low temperature, strict schema. A deterministic state machine owns the conversation.
- **Safety layer:** a keyword list plus an LLM flag for health or emergency mentions, which always routes to the scripted 112/GP deflection. No free generation on health topics. Every turn is logged for the "audit" slide.
- **Backend:** Node or Python (FastAPI) with SQLite, pushing to the dashboard over SSE or websockets. Host on Render, Fly or Railway with a public URL for the Twilio webhooks. Keep ngrok as a backup.
- **Dashboard:** one page (Vite plus React, or plain HTML) for the Casa della Comunità coordinator. A map of the *simulated* quartiere, a resident list with status chips (contacted / booked / needs company / volunteer en route), and a live event feed. No risk scores: only **facts the person stated** and **actions a human must take**.
- **Notifications:** Twilio SMS to the volunteer and daughter phones on stage (WhatsApp sandbox is optional).
- **Data:** 40–60 synthetic residents (Faker it_IT), 3 simulated screening sites ("Centro Screening Simulato Napoli Centro") with slot calendars, and 8 volunteers. All clearly labelled SIMULATED.
- **Printed artefact:** a mock SSN-style letter (not a real logo) with the pre-booked slot, the callback number and a QR code. Hand it to the jury.

### Real vs mocked
- **Real:** the outbound phone call, speech recognition, LLM intent extraction, slot booking logic, the live dashboard, SMS to the volunteer and family.
- **Mocked or simulated:** the screening centres and the CUP/ASL integration, resident records, the volunteer network, the Casa della Comunità.

### Fallbacks (Wi-Fi or telephony dies)
1. **Mobile hotspot** on two phones from different carriers. Host the backend in the cloud so only the laptop needs internet.
2. **Browser mode:** the same state machine driven by the Web Speech API (it-IT speech recognition and `speechSynthesis`) in a fake "phone" UI. Same backend, same dashboard.
3. **Offline mode:** the dashboard runs on localhost with a scripted event replay, plus a **pre-recorded 60-second video** of the real call (record it at 15:00).

### Timeline and roles
Roles: **P1 Voice/Telephony**, **P2 Agent and safety (LLM, state machine, backend)**, **P3 Dashboard/front-end**, **P4 Story and design (persona, letter, slides, video, data)**, **P5 (if present) QA/safety, synthetic data and repo/licence.**

| Time | P1 Voice | P2 Agent/Backend | P3 Dashboard | P4 Story | P5 QA/Data |
|---|---|---|---|---|---|
| 09:00–09:30 | Kickoff together: lock the persona, the call script (8 turns), the data model and the demo script. Create the repo and add the licence. ||||
| 09:30–10:30 | Twilio number, webhook, "hello world" call in it-IT | Backend skeleton, SQLite schema, slot engine | Dashboard shell, SSE feed | Italian script copy, deflection lines, letter draft | Synthetic residents, sites and volunteers (JSON) |
| 10:30–11:30 | Gather-speech loop, barge-in, timeouts | LLM intent extraction plus schema validation | Resident list, status chips, map | Slide skeleton, Rosa illustration | Safety test list (20 adversarial utterances) |
| 11:30–12:30 | Wire the call to the state machine | Booking and rescheduling logic, volunteer match | Live events from the backend | Pitch draft v1 | Run the safety tests and log failures |
| 12:30–13:00 | **End-to-end milestone:** call → booking → dashboard → SMS. Lunch while it runs ||||
| 13:00–14:00 | Voice polish (voice choice, pauses, regional greeting) | Emergency and health deflection, consent disclosure, logs | "Human action" queue and the audit view | Print the letters, record a backup voiceover | Browser-mode fallback (Web Speech) |
| 14:00–15:00 | Harden: retries, no-answer path | Deploy to the cloud, env and secrets | Mobile view, projector contrast | Rehearse the pitch ×2 | README, architecture diagram, licence headers |
| 15:00–15:30 | **Freeze the code.** Record the fallback demo video. Full dress rehearsal with a "juror" ||||
| 15:30–16:00 | Buffer, bug fixes, repo public, submission ||||

With 3 people, P1 also takes the voice side of P5, P3 takes data, and P4 becomes the pitch-and-design role shared with P2.

### Repo and licence
- A public GitHub repo: `ti-chiamo-io`. README in IT and EN, an architecture diagram, a `SAFETY.md` ("non-diagnostic by design": what the agent can and can't say), a `DATA.md` (all synthetic), and the demo video.
- **Code: PolyForm Noncommercial 1.0.0. Docs and content: CC BY-NC 4.0.** Flag: PolyForm NC is source-available, not OSI open source. That meets "open source under a non-commercial licence" as the rules phrase it, but confirm with the organisers. If they want "real" OSS wording, use AGPL plus a CC BY-NC content licence. Ask on the day.

---

## 6. Pitch skeleton (3 minutes)

| Time | Beat | Content |
|---|---|---|
| 0:00–0:20 | **Hook** | "Una persona over 65 su sette ha passato l'ultima settimana senza parlare con nessuno. Nemmeno al telefono. Nel Sud, quasi una su cinque." |
| 0:20–0:45 | **Persona** | Rosa, 79, Rione Sanità. Landline, two unopened screening letters, daughter in Turin. "The SSN wrote to Rosa twice. It never *called* her." |
| 0:45–2:00 | **Live demo** | A juror's phone rings → booking → the volunteer's phone buzzes → the dashboard updates → the "chest pain" trap shows the 112 deflection. |
| 2:00–2:20 | **Impact numbers** | Pre-booking: 22% vs 12% attendance (RCT). Phone contact OR ≈2 (Cochrane). Mammography 58% nationally, 48% in the South. 64% of over-75s offline (ISTAT). 4.1M over-65s live alone (Census 2021, via OECD). Back-of-envelope: closing even a third of the pre-booking gap for the 7M+ women who don't respond each year is a large number. Compute it from the Osservatorio's figures before stating it. |
| 2:20–2:35 | **Safety and rules slide** | "Non-diagnostic by design": no symptoms, no scores, no drugs. Health mention → GP or 112. AI discloses itself. A human decides every action. Synthetic data, simulated sites. Open source, non-commercial. |
| 2:35–2:50 | **30-year vision** | "In 2056 prevention isn't a letter, it's a relationship. Every Casa della Comunità holds a conversation with every resident who wants one, with AI for the routine and people for the care. *Nessuno lasciato solo.*" |
| 2:50–3:00 | **The ask** | "A pilot with one ASL and one Casa della Comunità in the South, 500 residents, 6 months, measured against the Osservatorio's uptake. And volunteers: Beautiful Minds, help us find the Lucas." |

---

## 7. Kill list (looks great, but breaks the rules or won't demo)

1. **Any "isolation risk score" or "frailty score"** is an explicit ban. Show stated facts and human actions instead.
2. **Inferring mood, depression or cognitive decline from voice tone** is diagnostic inference, and creepy on stage.
3. **A symptom-checker or "AI doctor" chatbot or avatar** is diagnostic and replaces doctors. It's the fastest way to be disqualified.
4. **Wearables and fall-detection sensors** infer frailty, risk brand names, and won't demo with no hardware and Wi-Fi on the day.
5. **Medication or adherence reminders that name drugs, or adherence analytics** break "no drug advice", and are dangerous optics for a pharma foundation. If you touch adherence, keep it to "the reminder your doctor set", with no drug content.
6. **Reading SSN letters or photos that may contain results** (concept E as-is) amounts to reading clinical values.
7. **BMI or weight tracking, or calorie counting from food photos** in challenge 3 means clinical values plus a smartphone.
8. **Step-counter gamification or a smartphone app for over-75s** fails Accessibility, and every other team will build it.
9. **Cloning a family member's voice for the AI caller** raises consent, deepfake and trust problems.
10. **Real ASL/CUP booking integration or real patient data** breaks "simulated sites, synthetic data", and won't work in 7 hours anyway.
11. **Promising true dialect TTS** will probably sound wrong live. Promise "your language, your pace" instead.
12. **Blockchain health records or any generic "platform"** gives no human story, no wow moment, and no accessibility gain.
13. **Mockup-only or Figma demos**: the brief calls slides and mockups disqualifying-level weak.

---

### Unverified or flagged items
- I could not find the event page or the rules online. All rules, stats and jury details come from the brief.
- Norway 2016 cervical RCT: exact effect size not retrieved.
- The Cochrane ORs come from an older version of review CD002943. Check the current version before citing.
- Japan Post mimamori: current commercial status is contested.
- CareCall and ElliQ outcomes are self-reported or vendor-reported, with no independent trials.
- I found no national figures for teleassistance coverage or the PNRR telemedicine platform.
- The 2025 screening uptake figures differ slightly between Il Post and Quotidiano Sanità. Use the Osservatorio's report.
- The claim that "almost all older people still answer the landline" has no source I could find. Don't say it on stage without one.
