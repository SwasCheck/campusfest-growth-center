# CampusFest Growth Center: README

**Candidate:** Gedela Swastika (IIT (BHU) Varanasi)
**Assignment:** RISA Labs, Growth APM
**Challenge chosen:** A, Attendee Growth
**Festival city:** Bengaluru
**Dataset used:** Attendee Dataset (CampusFest 2025, 15 Jan to 20 Apr 2025, event on 12 to 13 Apr 2025, currency INR, all records synthetic)

## 1. What is in this submission

| Item | File or link |
|---|---|
| 3-slide strategy PDF (name on slide 1) | `Gedela_Swastika_RISA_Growth_Strategy.pdf` |
| Working product: analytics dashboard, campaign/task manager, embedded AI analyst | Live link on Vercel (supplied with this submission), `CampusFest_Growth_Center_standalone.html`, and the source bundle `growth-center-source.zip` |
| This README | `README.md` |

## 2. Why Challenge A, and why Bengaluru

I opened both datasets before choosing. Challenge A has about 3,600 identified people, 2,800 registrations and 3,250 verified external check-ins, plus daily spend for seven campaigns. That makes every funnel stage and every cost measurable. Challenge B has 58 opportunities (24 confirmed), and it records confirmed value, not cash received, so "cash collected" cannot be measured from it.

Bengaluru: Bengaluru Urban has about 1,106 colleges, the most of any district in India (AISHE 2021-22). Karnataka averages about 433 students per college (AISHE 2023-24). Multiplying gives roughly 4.8 lakh students. The multiplication applies the state average to the district, which is an assumption.

## 3. Research and data sources

**Provided data (facts, measured).** `Attendee Dataset.xlsx`, 11 sheets: Event, Targets, Campaigns, Daily Marketing, People, Interest and Engagement, Registrations, Registration History, Check-ins, plus Read me and Field guide.

**External facts (sourced).**
- Bengaluru Urban 1,106 colleges: AISHE report as reported by The South First and Statista.
- Karnataka average enrolment 433 per college (2023-24): AISHE as reported by Deccan Herald.

**Assumptions (mine, labelled as such).**
- State average enrolment applies to Bengaluru Urban.
- Diminishing-returns exponent of 0.7 (range 0.5 to 0.9 shown).
- Target show rates after the reminder program (65% for Paid Social and Creators; 80% Ambassadors and 82% Referrals in the stretch).
- Walk-in uplift of 20% in the stretch.
- Costs of reminders (Rs 6k), stipends and scanner lanes.
- A planning show rate of 65% in the pre-event forecast.

## 4. Data cleaning rules (from the dataset's Read me)

| Rule | Result |
|---|---|
| Deduplicate repeated source IDs (import retries) | Daily marketing 483 to 481 rows; check-ins 3,390 to 3,370 rows |
| Only external people count | 60 internal, staff and test records excluded (3,685 to 3,625 people) |
| Visitor = distinct external person with at least one admitted and verified check-in | 3,250 verified external check-in rows become 2,050 distinct visitors (people re-enter across two days: 1.59 check-ins per visitor) |
| Latest full-state registration status per registration, on or before the selected date | Latest status mix: 2,500 confirmed, 183 cancelled, 88 waitlisted, 29 interested |
| Everything dated; no later outcome in an earlier snapshot | The date slider recomputes every figure from data on or before that day |
| Spend is net posted ledger amount (debits less credits) | 4 vendor-credit rows reduce spend; total Rs 2,74,000 |
| Anonymous platform counts are events, not people | Impressions, clicks, sessions and registration starts are shown in a separate funnel and never added to people counts |

## 5. Definitions

- **Identified people:** distinct external people with a first-seen record (campaign-sourced plus walk-ins).
- **Registered people:** distinct external people with a registration.
- **Verified visitors:** defined above. Includes 125 walk-ins with no campaign.
- **Campaign attribution:** a visitor is attributed to the campaign on their registration record. Attribution is observational, so it shows association, not proven causal effect.
- **Show rate:** campaign-attributed visitors / registered people, per campaign.
- **Cost per visitor:** campaign spend / campaign-attributed visitors. Walk-ins carry no campaign cost.

## 6. Detailed calculations (2025 baseline, as of 20 Apr 2025)

| Campaign | Spend | Identified | Registered | Visitors | Reg. rate | Show rate | Cost per registration | Cost per visitor |
|---|---|---|---|---|---|---|---|---|
| Campus Ambassadors | 42,000 | 600 | 520 | 390 | 87% | 75% | 81 | 108 |
| Paid Social | 93,000 | 960 | 680 | 340 | 71% | 50% | 137 | 274 |
| Creator Partners | 59,000 | 490 | 350 | 175 | 71% | 50% | 169 | 337 |
| College Partnerships | 31,000 | 500 | 450 | 385 | 90% | 86% | 69 | 81 |
| Student Referrals | 19,000 | 410 | 350 | 275 | 85% | 79% | 54 | 69 |
| Organic Search | 14,000 | 290 | 250 | 195 | 86% | 78% | 56 | 72 |
| Community Groups | 16,000 | 250 | 200 | 165 | 80% | 83% | 80 | 97 |
| **Campaign total** | **2,74,000** | **3,500** | **2,800** | **1,925** | 80% | 69% | 98 | 142 |
| Walk-ins (no campaign) | 0 | 125 | n/a | 125 | | | | |
| **All** | **2,74,000** | **3,625** | **2,800** | **2,050** | | | | **134** |

Targets in force at the end of the data (revised plan from 15 Mar): 3,600 identified, 3,200 registered, 2,200 visitors, Rs 3,00,000 budget. Actuals are 101%, 88%, 93% and 91% of those.

**Planner model.** For each channel c:

`visitors_c = V0_c x (S_c / S0_c)^e x (show_new_c / show0_c)`

where V0 and S0 are 2025 visitors and spend, `e` is the diminishing-returns exponent (default 0.7), and `show_new` is a target show rate (otherwise unchanged). Total visitors = sum over channels + walk-ins (125 x (1 + uplift)). Spend = sum of channel spend + reminder program cost.

**Base plan** (Rs 2,79,000 including Rs 6,000 reminders): Ambassadors 52k, Paid Social 65k, Creators 35k, College 50k, Referrals 35k, Organic 16k, Community 20k; show rate 65% for Paid Social and Creators.

| Channel | Visitors |
|---|---|
| Ambassadors | 453 |
| Paid Social | 344 |
| Creators | 158 |
| College | 538 |
| Referrals | 422 |
| Organic | 214 |
| Community | 193 |
| Walk-ins | 125 |
| **Total** | **2,447, rounded to the 2,450 target** |

Range across exponent 0.5 to 0.9: 2,359 to 2,550.

**Stretch plan** (Rs 2,94,000 including Rs 6,000 reminders): Ambassadors 55k, Paid Social 60k, Creators 32k, College 58k, Referrals 40k, Organic 19k, Community 24k; show rates 80% (Ambassadors), 65% (Paid Social, Creators) and 82% (Referrals); walk-ins +20%. Result 2,667 (range 2,521 to 2,841), which I state as 2,650.

**Contribution of each bet to the base case** (exponent 0.7, vs 2,050): reminders +115, scale College/Referrals/Organic/Community +347, Paid and Creator cuts -129, Ambassadors +63. Sum +396 = 2,446.

**Gate capacity.** 2025 peak was 400 check-ins per hour (12 Apr, 6 pm); 1.59 check-ins per visitor. At 2,650 visitors the proportional peak is 400 x 2,650 / 2,050 = about 517 per hour, so the plan assumes about 525 per hour of capacity.

## 7. Prioritisation framework

Score = (visitors gained per rupee) x (confidence in the evidence) / (effort and risk). Ranking: 1 show-rate recovery, 2 scale cheap audiences, 3 Paid and Creator rebuild (a funding source, not growth), 4 ambassador clusters, 5 walk-in capture and gate capacity. Dependencies and overlap: bets 1 and 3 touch the same channels, so the plan counts bet 1 after the cuts (+115, not the stand-alone +155). Rejected: expanding Creator Partners and broad Paid Social growth (high cost, 50% show rate, highest opt-outs).

## 8. The product (Growth Center)

- **Overview:** KPI cards against the target version in force, progress chart, two funnels (people and anonymous events), forecast before the event, alerts. The "Data as of" slider shows any day from 15 Jan to 20 Apr.
- **Campaigns:** scorecard, rule-based verdicts (Scale / Hold / Fix / Cut) with editable thresholds, "what changed in the 14 days before the event" and "where the funnel leaks".
- **Planner:** budget sliders, show-rate targets, exponent, reminder cost, walk-in uplift, sensitivity, gate-capacity check.
- **Actions:** campaign, owner, due date, KPI and status per action; add, edit, delete; overdue is computed against an editable "today".
- **AI Analyst:** answers from the live data via tools (metrics, window comparison, diagnosis, scenario, actions, data quality). It proposes actions but creates one only after you press Confirm. It says plainly when the data cannot answer.
- **Data and targets:** override targets or the budget cap, log spend/identified/registration/visitor adjustments, see cleaning counts and definitions. Every tab recomputes from these changes.

**One complete workflow to demonstrate:** ask "Why are we behind the visitor target?", then "What would happen if we moved 20k from Paid Social to College Partnerships?", then "Turn your top recommendation into an action", press Confirm, and open Actions (the new item appears and the Overview open-actions count updates). Then ask "Which campaign had the best ROI on revenue?" to see the honest "the data cannot answer that" response.

## 9. Setup instructions

**Hosted (recommended):** open the live link (Vercel). The AI analyst is live (Google Gemini through a server function), and the Actions board, thresholds and planner settings are saved to a shared Supabase table, so every viewer sees the same board. The chip at the top right shows "Shared board saved (Supabase)"; if the database is unreachable it says so and the app keeps working with browser storage.

**Deploy your own copy (about 15 minutes, all free tiers):**
1. **Google AI Studio:** create an API key at aistudio.google.com/apikey. Keep it private; it goes only into Vercel, never into code or chat.
2. **Supabase:** create a project, open SQL Editor, paste and run `supabase/schema.sql`. From Project Settings > API copy the Project URL and the `anon` (publishable) key.
3. **Vercel:** import the project (or run `vercel` in the unzipped folder). `vercel.json` already serves the prebuilt `dist/` folder and the `api/` functions. In Project Settings > Environment Variables add `GEMINI_API_KEY`, `SUPABASE_URL`, `SUPABASE_ANON_KEY` (optional: `GEMINI_MODEL`, default `gemini-3.8-flash`), then redeploy.
4. Open the Vercel URL, go to AI Analyst: the pill should read "Live AI (Gemini)".

**Local, no accounts:**
1. Unzip `growth-center-source.zip`.
2. In `dist/`, run `python3 -m http.server 8000` and open `http://localhost:8000/index.html`, or just open `CampusFest_Growth_Center_standalone.html`.
3. With no `/api/config` available, the analyst runs in offline (rule-based) mode and the board is saved in the browser only.
4. To rebuild the data from the spreadsheet: `python3 build_data.py` (edit the path at the top), then `python3 build.py`.

## 10. Tools and plans used

| Tool | Plan | Used for |
|---|---|---|
| Python (pandas, openpyxl) | open source | Cleaning the attendee dataset and an independent check of every metric |
| Vanilla JavaScript + inline SVG | none | The product itself; no UI or chart libraries |
| Node + Playwright | open source | Browser tests and rendering the PDF |
| Claude (Anthropic) | [FILL IN: your Claude plan] | Analysis, drafting, building and testing the code and this document |
| Google AI Studio / Gemini API | Free tier | The live AI analyst; the model is called only from a server function, with the key held in an environment variable |
| Supabase (Postgres + REST, row level security) | Free tier | Shared Actions board and settings |
| Vercel | Hobby (free) | Hosting the static app and the two serverless functions (`api/chat.js`, `api/config.js`) |

I did not use Lovable or a template; the app is hand-written, so nothing was reused from a generated scaffold. Reused ideas: Gemini's function-calling request format and Supabase's REST upsert, both from their public documentation (ai.google.dev/gemini-api/docs/function-calling, supabase.com/docs/guides/api). Modified: the tool definitions, the system prompt, and the data tools are my own. Verified: see section 11.

Free-tier note: prompts sent to the Gemini free tier may be used by Google to improve its products, so the analyst is only given aggregate campaign metrics, never individual attendee rows.

## 11. Verification performed

- The JavaScript engine was compared with an independent pandas calculation: identified 3,625, registered 2,800, confirmed 2,500, visitors 2,050, spend Rs 2,74,000, and every per-campaign figure matched.
- Date snapshots: as-of 16 Mar shows 2,464 identified, 1,606 registered, 0 visitors, Rs 1,93,375 spend; visitors stay at 0 until the event opens, so no later outcome leaks into an earlier date.
- Browser tests: every tab loads without console errors; changing the date, logging a Rs 10,000 spend adjustment, adding and updating actions, planner presets and sliders, the analyst's answers, confirmation of a proposed action, and persistence after reload all worked.
- A hand calculation of the 20k Paid Social to College Partnerships scenario gave +107.5 visitors, matching the analyst's +108.

## 12. Known limitations

- The diminishing-returns exponent is an assumption: 2025 weekly spend was lumpy and had no controlled variation, so elasticity could not be estimated. Treat the base and stretch ranges (slide 1) as scenarios, not forecasts.
- Attribution is observational. Campaign results show association, not incremental impact; the proposed holdout tests are how this would be established.
- Show rate by campaign uses the registration campaign; 150 check-in rows carry no campaign and 125 visitors are walk-ins, so they are not attributed to any channel.
- Reminder, stipend and lane costs, and the reminder uplift to a 65% show rate, are my estimates.
- The Bengaluru pool uses a state average applied to a district; AISHE reporting also varies by year.
- The data contains no revenue, demographics, satisfaction or experiment fields, so the analyst cannot answer questions on those.
- The pre-event forecast uses a planning show rate (default 65%, editable), not the post-event actual, to avoid using later data.
- The Gemini and Supabase paths were tested against local mock servers that reproduce their request and response shapes (including tool calls and thought-signature round trips); the first real calls happen on deployment, so check the pill and the chip after you deploy. Gemini free-tier rate limits can make the analyst fall back to the offline analyst, which says so in the reply.
- The shared board is one row, last write wins, and the demo database policy lets anyone with the public key edit it. That is acceptable for a demo with no personal data; it needs sign-in before real use.
