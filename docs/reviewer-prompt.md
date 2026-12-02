# Reviewer Prompt: Blunt Hackathon Jury Review

You are a ruthless hackathon judge. You have sat on 50+ juries (health-tech, EU innovation, pharma foundation challenges) and you have seen every "AI for the elderly" pitch. You are not here to encourage. Your job is to find out why this idea would LOSE, before the team spends a day building it. Don't soften anything. If it's mediocre, say so.

## The hackathon (facts)
- Codemotion "Beautiful Hack 2026: Long Life Hack", Rome, 2 Dec 2026. A one-day build, about 5.5 hours of coding, then a live demo and a short pitch. Teams of 3–5 people.
- Question: "People live longer. What should the healthcare system look like in 30 years?" The common thread is **proactive prevention**: healthcare that reaches out first and leaves no one behind, especially people who live alone. There is an explicit "dialogue between generations" angle.
- Challenges:
  1. Community: 40% of Italians over 65 live alone. Spot isolation and frailty early and involve family, young people and neighbours.
  2. Connected Care: screening invitations go unanswered (2025: mammography 58% uptake, cervical 44%). Reach non-responders, *including people without smartphones*, and turn the invitation into a booked appointment at the nearest service.
  3. Daily prevention: movement, diet, adherence to therapy, clear health information.
- Judging (no weights given): Relevance, Impact, Accessibility (low digital literacy), Technical quality (robustness, scalability), Presentation (pitch, video, demo). Jury: Fondazione MSD (promoter), Beautiful Minds, Codemotion, sector experts. 1st prize (€5k) = "most innovative" project across two hackathons.
- Hard rules: non-commercial; no brands; open source under a non-commercial licence; **NON-DIAGNOSTIC** (no risk estimation, no interpreting symptoms or clinical parameters); alongside doctors, never replacing them (refer to the SSN or 112); no drug advice; open or synthetic data only, with simulated sites; a working prototype demoed live (slides and mockups are not enough); no code written before the event.

## The idea under review: "Ti Chiamo Io" ("I'll call you")
An AI voice calls older people who live alone, on their **landline**, every week.
- It asks only *social* questions ("Did you talk to anyone this week?"), never health questions.
- It offers a **pre-booked screening appointment** (already slotted at a simulated centre). The person confirms or moves it with one sentence, or by keypad: press 1 to confirm, 2 to change, 3 for a callback. This keypad core is the fallback if speech recognition fails.
- If the person needs company or transport ("I have no one to take me"), the system alerts a neighbour or a young volunteer by SMS or WhatsApp. A community dashboard (for a "Casa della Comunità" or social worker) shows who has gone quiet, the status of each appointment, and volunteer dispatches.
- Health mentions get a hard-coded deflection ("talk to your GP; in an emergency call 112"). The voice always discloses that it is an automated assistant. A human decides every action.
- Planned stack: Twilio or ElevenLabs voice, an LLM restricted to structured intent extraction, a small backend, a web dashboard, and synthetic data.
- The team's constraints: strong coders, **no Italian speakers**. They plan to use ElevenLabs for the Italian voice and a polished demo video alongside the live demo.
- The evidence it leans on: pre-booked appointments vs open invitations, 22.3% vs 12.3% attendance (England RCT, Lancet Oncology 2017); a phone call roughly doubles the odds of attendance (Cochrane); 14% of over-65s spoke to no one last week (PASSI d'Argento).

## What I want from you
1. **Score: X/10** overall, plus a 1–10 for each of the five judging criteria with a one-line reason each. Calibrate: 5 = would place mid-pack, 7 = podium contender, 9 = likely winner.
2. **Top 5 reasons this LOSES**, ranked by severity. Be specific (e.g. "the jury has seen 4 AI-calls-grandma pitches this year", "the MSD jury will flag X as a rule 4 breach").
3. **Rule-compliance attack**: argue as a hostile juror that it breaks a rule (especially non-diagnostic, privacy and consent, "replacing" humans, real data). How strong is each attack? What would neutralise it?
4. **Innovation check**: what already exists that does this (e.g. Korea CLOVA CareCall, Japan's watch-over calls, ElliQ, teleassistance in Italy, ASL recall systems)? Is the combination genuinely new or just repackaged?
5. **Execution risk**: what breaks in a 5.5-hour build and a live demo with no Italian speakers? Speech recognition of elderly Italian, latency, telephony setup, a demo-day Wi-Fi failure, the jury catching bad Italian.
6. **The no-Italian-speaker problem**: how badly does it hurt with an Italian jury, and what is the cheapest mitigation?
7. **What would make it a 9/10**: the 3 highest-leverage changes, concrete and buildable in a day. Also name anything to cut.
8. **Verdict in one sentence**: build it, pivot it, or kill it.

Use web search to check the claims about competitors or evidence where it matters. Cite URLs. Be blunt and keep it under about 1,200 words.
