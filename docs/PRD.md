# Ti Chiamo Io product requirements

**Long Life Hack · Cura Connessa · 2 December 2026 · MAXXI, Rome**  
Planning draft for the hackathon team · 29 November 2026

Ti Chiamo Io follows up on a missed screening appointment by calling a regular telephone and offering a replacement appointment at the nearest simulated centre with availability. Signora Rosa, 66, can press **1** to confirm, **2** to hear another date, or **3** to request a human callback. If Rosa needs transport and asks for help, a Casa della Comunità coordinator can approve a match with a student volunteer.

The prototype should show a real phone ringing, a keypad press turning a held slot into a confirmed booking, and the coordinator seeing the change. The same workflow must also run locally with a simulated phone and SMS inbox so the team can show a working demo if the venue network or provider route fails.

## Challenge fit and submission

| Codemotion asks for | What the judges can see |
| --- | --- |
| Reach people who missed or did not respond to invitations, including people without smartphones | A simulated missed appointment triggers an outbound call. Rosa completes the flow with physical keypad tones. A second fixture represents an unanswered invitation. |
| Turn an invitation into a scheduled preventive-care appointment | Pressing 1 commits the offered reservation. Pressing 2 lets Rosa hear and explicitly accept a different date. |
| Guide the person to the right nearby prevention service | The dashboard shows two simulated centres, which can serve the invitation, their demo distances and the slot at the nearest available centre. Rosa hears the booked location after confirming. |

This is **Challenge 2, Cura Connessa**, within **Hackathon 2, Long Life Hack**. The organizer lists challenge relevance, impact, accessibility, technical quality and presentation as judging criteria. Teams have 3–5 people. Opening and challenge presentations run from 09:00 to 10:30, submission by form is due at **16:00 Rome time**, judging runs 16:00–17:00, and the event closes 17:00–18:00. The FAQ permits advance research, discussion and tool installation. It requires project implementation during the event and a functioning prototype shown live. Plan for a public GitHub repository with a noncommercial license and confirm exact submission fields, pitch length and any video requirement during the opening. [Official challenge and rules](https://go.codemotion.com/beautiful-hack-2026/hackathon-long-life-hack/) · [Official agenda, judging and FAQ](https://go.codemotion.com/beautiful-hack-2026/)

The challenge calls for synthetic or open data, simulated sites, and a noncommercial, brand-neutral demo. Ti Chiamo Io handles appointment and transport logistics. The call refers clinical questions to a doctor and directs emergencies to 112, following the organizer’s fixed referral rule. [Official challenge rules](https://go.codemotion.com/beautiful-hack-2026/hackathon-long-life-hack/)

## Evidence and product decisions

- **The problem is follow-through.** Codemotion reports that about 58% of women invited to organized breast screening participated in 2025. ONS separately reports 53.1% exam coverage nationally in 2025 and a persistent North–South gap. Adherence among invitees and exam coverage use different denominators. Say which metric you are using in the pitch. [Codemotion challenge brief](https://go.codemotion.com/beautiful-hack-2026/hackathon-long-life-hack/) · [ONS exam coverage](https://www.osservatorionazionalescreening.it/node/225) · [ONS screening indicators](https://www.osservatorionazionalescreening.it/content/indicatori-di-performance-dei-programmi-di-screening-mammografico)
- **Booking during the call is worth testing.** A randomized US safety-net study of phone outreach coupled with scheduling assistance reported 18% mammography uptake at three months versus 6% under usual care. A separate evaluation also found people accepted appointments when a navigator could schedule during the call. These studies involved different services and populations. The automated Italian workflow and the transport step are hypotheses to evaluate locally. [Randomized phone outreach study](https://pubmed.ncbi.nlm.nih.gov/32696304/) · [Telephone scheduling evaluation](https://pubmed.ncbi.nlm.nih.gov/26735295/)
- **Rosa’s age fits the Naples scenario.** ASL Napoli 1 Centro describes its standard organized mammography offer for women aged 50–69. Use that range for the Naples demo, with Rosa as the single target persona. Other age bands can be configured by the responsible screening programme in a pilot. The demo’s upstream ASL fixture supplies eligibility. [ASL Napoli 1 Centro screening programmes](https://www.aslna1.napoli.it/web/guest/screening-oncologici) · [ONS on regional extensions](https://www.osservatorionazionalescreening.it/content/introduzione)

## People and responsibilities

| Person | Need and responsibility |
| --- | --- |
| Rosa | Hear who is calling, learn the proposed time, decide by keypad and reach a person if needed. She uses a keypad landline in the story. A consenting teammate can answer on a mobile if that is the available test handset. |
| Simulated ASL operator | Register a missed appointment or unanswered invitation for a person already eligible for the programme. |
| Simulated Casa della Comunità coordinator | Review callback cases and lift requests, approve an available volunteer, and see whether dispatch worked. |
| Student volunteer | Receive only the pickup time, pickup address and destination. The demo uses a synthetic address and a consenting test handset or simulated inbox. |
| Simulated centre operator | Record attendance for the confirmed appointment after a demo clock advance or a separately seeded completed visit. |

## Journey and functional requirements

| ID | Priority | Requirement and acceptance |
| --- | --- | --- |
| P01 | Required | A coordinator starts a synthetic missed-appointment event from the dashboard. A second fixture models an unanswered invitation through the same workflow. A repeated source event cannot create another case, hold or call. |
| P02 | Required | Select the closest simulated centre that can serve the invitation and has a free future slot in the demo window. Hold that slot before dialling. Display the selected centre, approximate fixture distance and appointment time in the coordinator view. If no slot is available, create a callback task and explain the reason in the dashboard. |
| P03 | Required | Call a regular keypad phone. The voice opens in formal Italian, identifies itself as an automated prevention-service assistant and gives a short preamble before any appointment details. Press 1 proceeds to the menu when the listener can speak privately. Press 0 reports a wrong number and suppresses further automated attempts. An unanswered or voicemail-only call never hears appointment details. |
| P04 | Required | The booking menu accepts 1 to confirm, 2 for another day and 3 for a human callback. Read out the committed time and centre after success. Pressing 2 offers one real alternative in the fixture. Confirming it replaces the original hold atomically. If the alternative is declined, the original offer remains available until it expires. If there is no alternative, offer the original or a callback. |
| P05 | Required | After booking, ask **«Ha qualcuno che La accompagni?»** A yes leaves the booking confirmed. A no offers coordinator transport support and asks for a separate keypad opt-in before a request is created. Silence, a declined lift or a hang-up at this stage leaves the appointment confirmed. |
| P06 | Required | The coordinator chooses and approves a fixture volunteer available at pickup time. Show the exact SMS preview before approval. Approval creates one dispatch record. Double-clicking or reopening the page cannot send it twice. Show dispatch failure or simulation in the case timeline. |
| P07 | Required | Before confirmation, retry an unanswered, busy or incomplete call once after a delay. Create one human callback task after the second incomplete attempt, on key 3, on slot expiry or on a provider error that needs manual reconciliation. Give the coordinator the reason and show when the retry is due. |
| P08 | Required | Log the prompt shown, the keypad input or normalized intent, the outcome, and the coordinator identity for manual actions. Show current call, booking, lift, SMS and attendance states as separate fields. Status changes appear while the case is open. |
| P09 | Required | Run the same state changes with an interactive browser keypad and a simulated SMS inbox, with a visible simulation label. A reset starts a fresh simulated session and clears its synthetic state for the next rehearsal. |
| P10 | Required | Record attendance as yes or no after the confirmed appointment time. Show pending before the outcome is entered. Attribute the action to the simulated centre operator and display it as a separate event. |
| P11 | Target | Use a pre-generated ElevenLabs voice for the Italian prompts. Ship a voice fallback if synthesis or asset hosting fails. Use the same script in the interactive simulator. |
| P12 | Required in simulation | A canned health-related phrase triggers the prewritten referral and ends the automated branch without a new booking action. If time allows, enable the same rule in a dedicated live speech mode with a small set of phrases such as «sì» and «cambiamo giorno». An unrecognized response returns the caller to the keypad. |
| P13 | Time permitting | After human approval, send a real SMS to a consenting teammate using a tested Italy route. The simulated inbox fulfils the functional demo if the live sender or destination is unavailable. |

## Italian call script

| Moment | Suggested wording |
| --- | --- |
| Opening | «Buongiorno, sono l’assistente automatico del servizio di prevenzione. Questa è una chiamata dimostrativa. Se è la persona invitata e può parlare in privato, prema uno. Se abbiamo chiamato il numero sbagliato, prema zero.» |
| Booking | «Le abbiamo riservato un appuntamento per giovedì 10 dicembre alle dieci. Per confermare, prema uno. Per cambiare giorno, prema due. Per essere richiamata da un operatore, prema tre.» |
| Alternative | «È disponibile anche venerdì 11 dicembre alle undici. Per accettare questo appuntamento, prema uno. Per tornare alla prima proposta, prema due. Per essere richiamata, prema tre.» |
| Confirmed and transport | «L’appuntamento è confermato per giovedì 10 dicembre alle dieci, al Centro Demo A. Ha qualcuno che La accompagni? Per sì, prema uno. Per no, prema due.» |
| Transport permission | «Se desidera chiedere un passaggio, il coordinatore potrà condividere l’indirizzo di partenza con un volontario. Per chiedere un passaggio, prema uno. Per terminare la chiamata, prema due.» |
| Human callback | «Abbiamo registrato la Sua richiesta. Un operatore La richiamerà. Grazie e arrivederci.» |
| Fixed referral | «Per informazioni sulla Sua salute, si rivolga al Suo medico. In caso di emergenza, chiami il centododici.» |
| Volunteer SMS | «Passaggio 10/12 ore 09:30. Partenza: Via Dimostrativa 12. Destinazione: Centro Demo A.» |

The script uses future dates relative to the 2 December event. The demo SMS uses pickup time rather than appointment time. Two prewritten date variants keep the spoken confirmation aligned with the actual slot. Read digits slowly, repeat a menu once after silence or an invalid key, and speak the successful booking confirmation before asking about transport. A rotary phone cannot complete the keypad workflow. Make that case visible through the no-input callback path.

## Coordinator dashboard

Show one synthetic case card and a timeline. The card should show the available centre selected and why, appointment date and status, call attempts, callback task, lift approval, SMS status and attendance. Give the coordinator one action at each relevant state, with an explicit approval step before dispatch. The timeline shows what prompt played and which input or normalized intent advanced it. For a scripted speech demo, the simulator can show the exact synthetic phrase. For a live call, log the normalized intent and prompt ID, and keep caller audio and free-form speech out of the dashboard and database.

The timeline begins with the missed appointment and slot hold. It then shows the call, accepted input, lift request, approval, SMS outcome and attendance as they happen. Use text for every status and phone-first language in the patient-facing portion.

## Live demo and measures

1. Start from Rosa’s missed appointment. Show that the nearer eligible centre won the slot selection.
2. Let the phone ring. Put the call on speaker and press 1 at the privacy gate and again at the booking menu. Show the database-backed confirmation appear in the dashboard.
3. Press 2 at the accompaniment question and 1 to request a lift. Show the pending approval, then approve and show the correctly labelled SMS result.
4. Advance the synthetic centre clock and mark attendance yes. If the pitch allows, reset to show either reschedule with 2 or the human callback with 3.
5. If telephony fails, carry out the same flow live with the browser keypad and simulated inbox. Keep a 30-second clip only as contingency material if the organizers accept it.

**Demo pass criteria.** Three consecutive rehearsals of the full local flow succeed, including booking persistence after refresh and coordinator approval before SMS. For the live label, run the booking flow successfully on the actual test handset, using the planned caller ID, provider account and network. The dashboard shows an accepted action within two seconds under rehearsal conditions. Verify reschedule, no-answer escalation, wrong number, double approval and attendance separately.

**Pilot outcome.** The primary measure would be the proportion of all eligible missed or unanswered cases in the outreach cohort that attend within 30 days, using documented centre outcomes and comparing to usual outreach. Track successful contact, confirmed and changed appointments, callback workload, lift requests and completed rides as secondary measures. Report missing outcomes explicitly. In the hackathon, the attendance value demonstrates that the workflow can capture the outcome.

## Decisions to confirm for a later pilot

AGENAS describes Case della Comunità Hub as providing administrative support and connecting bookings to the local CUP. The prototype proposes a coordinator there for callbacks and transport. Agree with the ASL on actual ownership, call identity and shared-phone handling, contact preferences and booking-system integration. Agree with the transport partner on volunteer vetting, coverage, pickup disclosure, accessibility and ownership of failed or cancelled rides. Discuss data protection, provider processing and retention with the ASL’s data protection officer before handling real participant data. The hackathon demo uses fixture centres, addresses and screening records. [AGENAS guidelines for Case della Comunità Hub](https://www.agenas.gov.it/aree-tematiche/comunicazione/primo-piano/2459-linee-di-indirizzo-per-l%E2%80%99attuazione-del-modello-organizzativo-case-della-comunit%C3%A0-hub) · [GDPR official text](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng)

Implementation details and test cases are in [the technical requirements](TRD.md).
