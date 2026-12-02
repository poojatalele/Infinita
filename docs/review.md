# Jury Review: "Ti Chiamo Io"

## 1. Score: 6/10. Strong mid-pack, not yet a podium entry.

| Criterion | Score | Reason |
|---|---|---|
| Relevance | 8 | It hits all three challenge threads (reaching out first, people living alone, non-responders without smartphones). Almost too neatly. |
| Impact | 6 | The evidence is real, but the target group (over-65s living alone) barely overlaps with the screening age bands. See reason 1 below. |
| Accessibility | 8 | A landline and a keypad is the right answer to "no smartphone". It loses points only if the Italian sounds wrong. |
| Technical quality | 5 | A Twilio + ElevenLabs + LLM + dashboard stack is a weekend tutorial. The robustness story is thin, and live telephony is fragile. |
| Presentation | 5 | Non-Italian presenters demo an Italian voice to an Italian jury. The live call is a coin flip. |

## 2. Top 5 reasons it LOSES (ranked)

1. **The population and the screening programme barely overlap.** In Italy, cervical screening stops at 64, mammography covers 50–69 (74 in some regions) and colorectal 50–69/74. Your persona, the 80-year-old widow on a landline, is not invited to any of them. An MSD or sector-expert juror will spot this in 30 seconds. Today it reads as two products glued together: an isolation check-in and a screening booker.
2. **Pre-booked appointments are already standard practice in Italy.** Many Italian programmes already send the mammography invitation with a fixed date and time (e.g. AUSL Bologna's "invito con appuntamento", https://www.ausl.bologna.it/cit/scr/pi-cs/screening-invitation-letters/lettere-in-lingua-mammella/invito-mammografia-con-appuntamento.pdf). The 58% uptake is measured *with* pre-booking. Your headline evidence (Allgood et al., Lancet Oncol 2017: 22% vs 12%, RR 1.81, https://www.pubmed.gov/28522311/) is about a *second* timed appointment for *non-attenders*. That is real, and it applies to your case, but you must cite it precisely or a juror will say "we already do this".
3. **"AI calls the lonely elderly" is a solved, deployed category.** Naver's CLOVA CareCall runs in 128 of 229 Korean districts (https://www.asiae.co.kr/en/article/2024090509175645982), and the EU's own Futurium site features it as a case study (https://futurium.ec.europa.eu/da/node/12561). Italian teleassistance and *telecompagnia* volunteer lines exist in many towns. The "most innovative" prize will not go to a CareCall clone.
4. **The live demo will probably wobble.** ASR on elderly Italian speech, TTS-to-LLM latency of 2–4 s per turn, venue Wi-Fi and carrier routing are four independent failure points. If the jury watches the video instead of a live call, the "slides and mockups are not enough" rule hangs over you.
5. **Nobody on the team can judge the Italian.** A wrong register (*tu* vs *Lei*), an Anglicised prompt or a deflection line that sounds robotic will be heard as disrespect toward the elderly. With this jury that is fatal to both the Accessibility and Presentation scores.

## 3. Rule-compliance attack (hostile juror)

- **"Asking 'did you talk to anyone?' and flagging people who have 'gone quiet' is frailty screening, which is risk estimation."** *Medium-strong.* The dashboard ranks people by a derived signal. Fix: show no scores or rankings. Show only literal, factual statuses ("didn't answer 2 calls", "asked for a lift"), and let the human decide.
- **"Unsolicited automated calls to health-programme invitees are a privacy breach."** *Medium.* Italian rules require prior consent for automated calls (Codice Privacy art. 130), and knowing that someone is a screening non-responder is health-adjacent data. Fix: one slide on an opt-in model (consent collected at the GP or Casa della Comunità, the ASL as data controller, the volunteer sees only "lift needed Tues 10:00", never the exam type). Synthetic data only.
- **"It replaces the human outreach the ASL or social worker should be doing."** *Weak*, if you say it plainly: the AI makes the routine calls so the scarce humans handle the exceptions. A human approves every dispatch.
- **"The health deflection is itself triage."** *Weak.* A fixed, hard-coded string with no branching is fine. Do not let the LLM decide *what counts as* urgent. Keyword-only routing to "112 / medico di base" is safer and easier to defend.
- **"Telling a woman about 'her mammogram' to a volunteer leaks data."** *Medium.* Fix as above: the volunteer message never mentions the exam.

## 4. Innovation check

Already exists: CLOVA CareCall (AI social check-ins with results going to local staff), Japan's *mimamori* watch-over calls and sensor services, ElliQ (a companion device, not telephony), Meela (paid daily AI calls, US), Italian *telefono amico* / *telecompagnia* volunteer lines, and ASL call centres and reminder letters. Academic pilots of AI scheduling calls in aged care also exist (JMIR preprint, https://preprints.jmir.org/preprint/110849).

What I could *not* find is the specific **closed loop**: a landline call, then a pre-booked slot confirmed by keypad, then a "who takes you?" answer that dispatches a young neighbour. That loop, where a social barrier gets a social fix, is your only genuine novelty. Right now the pitch buries it under "AI companion".

## 5. Execution risk (5.5 h, live)

- **Telephony:** Italian Twilio numbers need address and identity paperwork (https://www.twilio.com/en-us/guidelines/it/regulatory). Use a non-Italian number or Twilio's ElevenLabs/ConversationRelay path, and provision it *before* the event (that is setup, not code; ask the organisers to confirm).
- **ASR:** Elderly, dialectal speech in a noisy room is hard. Make the keypad (DTMF) the **primary** demo path and treat speech as the bonus.
- **Latency:** A full LLM loop adds visible dead air. Use scripted TTS for every fixed line and the LLM only for the one free-text slot.
- **Wi-Fi:** Run on a phone hotspot. Keep a pre-recorded call ready as plan B, and say openly that it is a backup.
- **Scope:** Voice, LLM, SMS/WhatsApp, a dashboard and scheduling in 5.5 h is two features too many for 3–5 people.

## 6. The no-Italian-speaker problem

It hurts about −1.5 points on Presentation and −1 on Accessibility if anything is audibly off. Cheapest fixes, in order: (1) on the morning of the event, recruit one Italian speaker from another team, a mentor or the volunteers to spend 20 minutes reviewing every fixed prompt (they are fixed strings, so this is feasible); (2) use formal *Lei* and short sentences throughout, and choose a native Italian ElevenLabs voice, not a multilingual one; (3) pitch in English but let the call play in Italian. Do not attempt Italian in the pitch.

## 7. What makes it a 9/10

1. **Reframe the target as "the person no channel reaches", not "the lonely 80-year-old".** Pick a persona of a 66-year-old woman, living alone, with a landline, who missed her mammogram (Allgood's lower-SES effect fits here). This closes the age gap and keeps the isolation thread. Make the volunteer the *dialogue between generations* that the brief asks for.
2. **Make the live demo a juror's phone.** A juror gives their number, it rings, they press 1 or say "nessuno mi accompagna", and the dashboard and the volunteer's SMS update on the projector within seconds. That 60-second loop wins the "working prototype" test outright.
3. **Turn compliance into a feature.** Put a visible on-screen "guard-rail log" that shows each utterance → intent → "health keyword detected → fixed deflection, no LLM" and "human approved dispatch". It answers the non-diagnostic and human-in-the-loop questions before a juror asks them.

**Cut:** the open-ended LLM conversation, WhatsApp (keep SMS only), any "isolation score" or ranking, and the polished video as a replacement for the live demo (keep a 30-second backup clip).

## 8. Verdict

Pivot it: keep the landline, the keypad and the volunteer loop, drop the "AI companion for lonely grandparents" framing that Korea already ships, and fix the screening-age mismatch before a juror does.
