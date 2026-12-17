# Vedhra AI Layer: Market Research & Gap Analysis

Dec 2, 2026 · @Digital

## Executive summary

Vedhra's AI depth inside daily workflows is already ahead of most competitors: KAI covers 40+ student and faculty screens with grounded answers, drafts that need a human to confirm, what-if planners and an AI-use log. The gap is not more chat. It is three layers no competitor in India has joined up yet: a goal-to-action engine that runs across every module, proactive agents that act and follow through, and an institution layer for HoDs, IQAC and parents.

What the market is doing (Dec 2026):

- **Agents that do the work, not chatbots.** Canvas IgniteAI Agent, D2L Lumi Assistant, Ellucian Agents, Salesforce Agentforce and Meritto Mio AI all moved from "ask" to "act across workflows" in 2025–26.
- **Learning modes that teach, not answer.** ChatGPT study mode, Claude learning mode and Gemini Guided Learning made Socratic tutoring the default expectation for students.
- **Early alerts with a defined next step.** EAB's 2026 survey says most colleges already have alerts; follow-through is the differentiator.
- **India-specific pressure.** NAAC's binary accreditation is data-driven and AI-verified, and Bhashini makes voice in 22 Indian languages cheap to add.

Top recommendations, in order:

1. **Goal & Action Plan engine across all modules** (your example): one goal model for every module, with weekly tasks, nudges and a check-in loop, for students and faculty.
2. **Proactive KAI agents with follow-through:** "KAI is watching" exists but is empty; turn it into watchers that act (fee instalment, attendance recovery, placement deadlines, at-risk outreach).
3. **Leadership and IQAC console:** HoD/Dean/Principal view, NAAC/NBA evidence and CO–PO attainment, generated from data Vedhra already holds.
4. **Voice + Indian languages everywhere:** captions already offer Hindi and Marathi; extend to KAI chat, voice commands and notices.
5. **Career AI that practises, not just advises:** AI mock interviews, GD practice and skill-gap roadmaps, which Indian placement tools already sell.
6. **Parent view and admissions-to-alumni continuity** to compete with Meritto's enrollment-to-fee lifecycle.

Detailed use cases for every module, written as trigger → what KAI checks → what the user gets: Student playbook (14 areas, about 116 use cases) and Faculty playbook (14 areas, about 90 use cases).

## What Vedhra already has

The HTML prototype covers 38 student screens and 36 faculty screens, and KAI shows up on nearly all of them. Its design rules are strong: answers come from records and published material, every draft needs a human to confirm it, there is an AI-use log, and students can switch AI off per course. Hostel, Mess and Research are flagged in the prototype as sample data that is not built yet.

**Student portal: AI already present**

| Module | KAI features in the HTML |
| --- | --- |
| Home | Morning brief (3 things today), recommended next steps with a "why", attendance risk banner, chat with "What's my week?" |
| Ask KAI | Grounded chat with sources shown, what-if answers, links to open tickets, "never writes graded work" rule |
| Courses & sessions | Summarize, Explain simply, Example, Practice this topic; captions in English, Hindi, Marathi; catch-up estimate; rubric self-check before submitting |
| KAI Practice | Ungraded practice sets from the lecturer's bank, topic strengths, concepts to revisit |
| Attendance | What-if simulator, planner by class, duty-leave guidance, "Raise it with KAI" |
| Timetable | Free slots, team free-time finder, clash check, push study plan into slots |
| Exams | Revision plan generator, readiness score per subject, "what's covered", practice paper, exam-day mode that pauses KAI |
| Results | Question-by-question marks explanation from the rubric, CGPA what-if, recheck guidance |
| My Progress & Goals | Goal wizard (SGPA, grade, attendance, topic, habit, placement readiness) in 7 steps; AI-use log |
| Study Plan | Week planner, reschedule missed tasks, plan around classes |
| Career, Internships, Placements | Résumé tailoring with "only true numbers" guard, skill-gap hint, eligibility check, offer compare, weekly internship log draft |
| Startups & Alumni | Founder matching from projects, "Plan my startup with KAI" |
| Clubs, Events, Sports, Facilities | Fit with free time, clash warnings, team-fill for games, book rooms when the whole team is free, borrow equipment |
| Hostel, Mess, Services, Support | Describe-it-and-KAI-files-the-ticket, night-out form, mess-off with rebate, tickets closed by KAI |
| Fees | Why this amount, instalment split, scholarship check |
| Feedback | Survey reminders, "did my feedback change anything" |
| KAI settings | Data permissions, memory, quiet hours, "KAI is watching" list (empty), wellbeing check-ins off by default |

**Faculty portal: AI already present**

| Module | KAI features in the HTML |
| --- | --- |
| Home | Morning brief, needs-attention queue, at-risk students with drafted notes, invigilation clash |
| Courses | Plan Course with KAI (from syllabus), Prepare Session (slides, notes, narrated video), Create Quiz, assignment + rubric, forum thread summary with misconceptions, course report writer |
| AI Insights | Fast/slow/at-risk groups, most-missed questions, misconception groups with suggested fixes |
| Evaluate | Rubric-drafted scores and feedback, similarity and copy check, AI-writing indicator (advisory), confirm each student |
| Attendance | Voice roll call, leave review with "KAI suggests" and the attendance impact |
| Timetable | Teaching plan from syllabus + calendar, workload warning ("four hours back to back"), reschedule tasks |
| My Students | Cross-course summary per student, mentoring notes, draft check-in, book meeting |
| Exams | End-sem paper drafted to CO + Bloom, booklet scoring with similarity flags, exam timetable builder for 220 exams, invigilation clash detection |
| Question Bank | Generate by CO gap, weak items, variants, import |
| Interview | Applicant brief, suggested questions, notes to draft scores, transcribe recording |
| Thesis | Chapter pre-read with drafted margin comments, meeting slot suggestion |
| Payroll | Explain my pay, tax-regime note |
| Events | Conference fit, abstract drafted from your paper |
| KAI settings | Permissions (send without review is locked off), writing style, memory, activity log, per-course on/off |

## Market scan: what competitors ship

Competitors fall into four groups. Indian players focus on admissions, fees and ERP automation. Global LMS and SIS vendors focus on agents for faculty and admins. Consumer AI tools have set students' expectations for tutoring. Specialist tools own one job each, such as placements, early alerts or writing integrity.

| Competitor | Where its AI focuses | Notable AI features | Threat to Vedhra |
| --- | --- | --- | --- |
| [Meritto – Mio AI](https://www.meritto.com/plus-ai) | Enquiry → enrolment → fees | Autonomous agents across portals and channels; [Mio AI Voice](https://www.thequint.com/brandstudio/meritto-launches-mio-ai-voice-agents-for-education-enrollments) calling agent that updates CRM stages; multilingual Mio Guide chat; human-in-the-loop with an audit trail; plans for [academic advising and finance agents](https://www.varindia.com/news/meritto-brings-ai-autonomy-to-education-with-mio-launch) | High on admissions and fees, low on teaching |
| [Creatrix Campus](https://www.g2.com/products/creatrix-campus/discuss) | Full lifecycle ERP (India / Middle East) | Agentic AI for accreditation automation, student-success insights, document intelligence, text-to-SQL, chatbots | High: closest "AI-native ERP" pitch |
| [MasterSoft](https://iitms.co.in/college-erp), Camu, Academia | Indian college ERP | AI analytics dashboards, OBE/CBCS, accreditation reports; little gen-AI in workflows | Medium: wins on compliance breadth |
| [Teachmint](https://cxotoday.com/media-coverage/teachmint-launches-one-day-ai-transformation-for-classrooms-in-schools-colleges-and-institutes/) | Classroom hardware + app | EduAI lesson plans, AI PPT generation, class recap, homework generation | Low for higher ed |
| [Canvas IgniteAI](https://www.instructure.com/resources/blog/what-we-shared-april-2026-new-next-showcase) | LMS for faculty and admins | IgniteAI Agent runs multi-step course tasks from one prompt; rubric generator, question authoring, SpeedGrader grading assistance, Ask Your Data, student study tools, AI "nutrition facts" labels | Benchmark for faculty agents |
| [D2L Lumi](https://www.d2l.com/en-apac/whats-new/) | LMS | Lumi Quiz/Ideas/Summary/Remix, outcomes alignment, Lumi Tutor in multiple languages, Lumi Chat across portals and Teams, [Lumi Assistant](https://www.d2l.com/newsroom/new-d2l-lumi-assistant-beta-helps-simplify-complex-administrative-and-instructional-workflows/) beta | Benchmark for tutor + outcomes |
| [Anthology Blackboard](https://anthology.com/blackboard-ai) | LMS | AI Design Assistant (course structure, tests, rubrics, authentic assessments), AI Conversation tool for oral checks, AVA assistant | Benchmark for assessment design |
| [Ellucian Student](https://www.ellucian.com/newsroom/ellucian-redefines-economics-ai-higher-education) | SIS + HCM + finance | Agents across \~10,000 workflows, predictive insights, knowledge graph of institution rules, AI included without metered billing | Pricing model to watch |
| [Salesforce Agentforce for Education](https://www.salesforce.com/education/artificial-intelligence/) | CRM / student success | Advising summaries, campus-resource recommendations, goal guidance, payment-plan agent, course search | Benchmark for advising agents |
| [EAB Navigate360](https://eab.com/navigate) | Retention / early alerts | Predictive risk scoring, alert → routed case → pre-built outreach | Benchmark for at-risk follow-through |
| [Superset](https://joinsuperset.com/university.html) | Indian placements | InterviewEdge AI mock interviews, résumé intelligence, placement analytics; 600+ colleges | High for Career module |
| [Turnitin Clarity](https://in.turnitin.com/products/feedback-studio/clarity) | Writing integrity | Composition space, writing-process playback, assignment-level AI permissions, visible AI-assistant history | Medium: Vedhra's AI-use log is a lighter version |
| [Gemini for Education](https://blog.google/products-and-platforms/products/education/iste-students-2026), ChatGPT study mode, Claude learning mode | Student tutoring | Guided Learning, study notebooks, NotebookLM audio/video overviews, flashcards; Socratic modes | Sets student expectations; free |

**Where Vedhra already leads:** grounding in the student's own records (attendance, marks, timetable) across 40+ screens; campus-life coverage (mess, hostel, sports, clubs) that no LMS has; and visible trust controls (AI-use log, per-course switch, exam-day mode).

**Where Vedhra trails:** autonomous agents that finish multi-step work; voice; Indian languages beyond captions; institution-wide analytics; accreditation; AI interview practice; admissions and parent touchpoints.

## Trends that matter

Seven trends shape what "AI-first edtech" means in 2026. Vedhra already covers 1, 2 and 7 well. Trends 3, 4, 5 and 6 are where it can pull ahead.

| # | Trend | Evidence | Vedhra today |
| --- | --- | --- | --- |
| 1 | Copilots grounded in the institution's own data | D2L says Lumi works only inside approved content; Ellucian uses a knowledge graph of how each institution runs | Strong: KAI answers only from records and published material |
| 2 | Learning modes that teach instead of answering | ChatGPT study mode (Jul 2025), Claude learning mode, Gemini Guided Learning; Google now lets teachers lock students into Guided Learning during class | Partly: Explain simply and Practice exist; no Socratic tutor mode or teacher-set tutor rules |
| 3 | Agents that complete multi-step work | Canvas IgniteAI Agent, D2L Lumi Assistant, Ellucian Agents, Mio AI, Agentforce | Partly: wizards draft, but few actions run end to end or on a schedule |
| 4 | Alerts that come with the next step | EAB: most colleges already have alerts; the gap is routing the case and sending the outreach | Partly: at-risk groups and drafted notes exist per course; no institution-level case loop |
| 5 | Voice and Indian languages | Mio AI Voice calling agent; Bhashini covers voice in 22 languages and text in 36 | Weak: voice roll call only; Hindi and Marathi captions only |
| 6 | Accreditation as continuous data | NAAC binary accreditation uses digital submissions and AI verification of data | Missing: CO coverage exists, no PO attainment, NAAC or NBA evidence |
| 7 | Transparent, governed AI | Canvas AI nutrition labels; Turnitin Clarity writing-process view; Meritto's auditable agent actions | Strong: AI-use log, activity log, per-course switch, exam-day mode |

## Goals to action plans: the spine across every module

Make one goal engine the backbone of the AI layer, so every module can say "set a goal here" and KAI turns it into dated tasks, nudges and a weekly check-in. Today goals live only in My Progress, cover academics and placement readiness, and stop once the plan is created. Faculty have no goals at all.

The loop every module plugs into:

1. **Set:** the student or faculty member picks a goal from that module's screen. KAI pre-fills it from their records, as the current wizard already does.
2. **Plan:** KAI breaks the goal into weekly tasks and puts them into free timetable slots.
3. **Act:** each task deep-links to the screen where the work happens, such as a practice set, court booking or résumé edit.
4. **Watch:** KAI watches the data behind the goal (attendance, marks, payments, logs) and moves tasks when life changes.
5. **Review:** a Sunday check-in shows on-track or off-track with one suggested adjustment. A mentor sees it only if the student opts in.

**Goal templates per module**

| Module | Student goal examples | Faculty goal examples |
| --- | --- | --- |
| Courses / Teaching | Master B-trees to 8/10; finish Unit 4 before Quiz 4 | Cover Unit 4 before mid-sems; lift CO3 attainment to 60% |
| Attendance | OS back to 75% by 9 Dec | Zero unmarked sessions this month |
| Exams / Evaluation | 8.5 SGPA this term; readiness 70%+ in every paper | Return Internal 1 marks within 7 days |
| Career & Placements | Clear the Razorpay OA; 5 mock interviews before Jan | Place all 7 mentees in internships |
| Research / Thesis | Earn 2 research credits by Sem 8 | Submit 1 paper and 1 grant this year; review chapters within 10 days |
| Clubs & Events | 60 activity points by Sem 8; lead one event | Mentor one startup team |
| Sports & Wellbeing | Run 5K twice a week; sleep before 00:30 on exam weeks | Keep one free hour every teaching day |
| Fees & Money | Pay ₹34,200 in 2 instalments, no late fee; mess rebate | Submit tax proofs by 15 Dec |
| Professional growth | Earn 2 certifications | CAS/API score points, 1 FDP per term, ORCID profile complete |

This is also the strongest "first AI edtech" story: no competitor in the scan ties goals across academics, career, campus life and money in one loop. Salesforce offers goal guidance, but only inside advising.

## Student portal: gaps and additions by module

Every student module already has a KAI entry point. The additions below fill what is missing compared with competitors. P1 means build next, P2 means this year, P3 means later.

| Module | Missing today | AI to add | Priority |
| --- | --- | --- | --- |
| Home | Brief is read-only; no weekly review | Sunday goal review; "do it for me" buttons that finish the task (pay, book, submit leave) after one confirm | P1 |
| Ask KAI | Text only, English only | Voice in and out; Hindi, Marathi and regional languages via Bhashini; WhatsApp channel for nudges | P1 |
| Courses & sessions | No Socratic mode; no audio/visual study formats | Tutor mode that asks before it tells (lecturer sets the rules per course); audio overview of a lecture; concept map per unit; doubt clustering sent to the lecturer | P1 |
| KAI Practice | Practice only from the faculty bank | Spaced-repetition schedule; adaptive difficulty; past-paper style mocks with timing | P2 |
| Assignments | Rubric checklist only | Draft feedback on structure (not content) inside a writing space, with the process visible to faculty, Clarity-style | P2 |
| Attendance | Planner is manual | Auto recovery plan with reminders before each class; duty-leave letter pre-filled from the event | P2 |
| Timetable | No study-group matching | Find study partners with the same weak topic and a shared free slot | P3 |
| Exams | Readiness is opens + quiz scores | Predicted score band with reasons; last-48-hour revision pack; post-exam reflection | P2 |
| Results | Explains marks only | "What to do next term" plan; elective recommender from strengths and career goal | P2 |
| Progress & Goals | Goals limited to academics + placement | Goal engine across all modules (see spine section) | P1 |
| Research | Sample data only | Guide matching (built), plus literature-search starter, proposal outline coach, citation checker | P3 |
| Career & Internships | Advice and résumé only | AI mock interviews (technical, HR, voice) with scoring; GD practice; skill-gap roadmap tied to courses; ATS score | P1 |
| Placements | No company prep | Company brief from past drives and alumni notes; OA practice set; offer negotiation explainer | P2 |
| Startups | Founder match only | Pitch-deck feedback; idea validation checklist; demo-day mock Q&A | P3 |
| Clubs, Events, Sports | Discovery and booking done | Personal "campus life" goal (activity points, fitness); event recap and certificate auto-filed to the portfolio | P3 |
| Hostel, Mess, Services | Sample data for hostel and mess | Photo-to-ticket (snap the broken fan); mess menu preferences and waste feedback; complaint trends for wardens | P2 |
| Fees | Explains and splits | Scholarship finder that matches eligibility to schemes; payment-plan agent with reminders; education-loan document checklist | P2 |
| Feedback | Survey reminders | Free-text feedback summarised for faculty (only at 10+ responses); "you said, we did" digest | P3 |
| Wellbeing | Weekly check-in toggle only | Opt-in mood check-ins with escalation to a counsellor on risk words; exam-stress nudges; never shared without consent | P2 |
| Profile & portfolio | No skills record | Auto-built skills portfolio from courses, projects, clubs and internships; APAAR/ABC credit view | P2 |

## Faculty portal: gaps and additions by module

The faculty portal is the deepest part of Vedhra: course planning, quiz and paper drafting, rubric scoring and insights are all on par with Canvas, D2L and Blackboard. The gaps are scheduling across people, closing the loop on at-risk students, outcomes and accreditation, and the faculty member's own career.

| Module | Missing today | AI to add | Priority |
| --- | --- | --- | --- |
| Home | Brief and queue only | One-prompt agent for multi-step jobs ("move Friday's class, tell students, update the lesson plan"), like Canvas IgniteAI Agent | P1 |
| Timetable & scheduling | Personal plan only; no department-level solver | Department timetable generator (constraint solver + KAI explains conflicts); substitute finder when a faculty member is on leave; class reschedule with student free-slot check; room optimisation | P1 |
| Lesson planning | Plans from syllabus | Pace tracker that re-plans the remaining units when sessions are lost; reuse last year's plan with gap notes | P2 |
| Session prep | Slides, notes, narrated video | In-class mode: live polls, exit tickets, "most-missed" warm-up; lecture recording to summary, chapters and quiz for students | P2 |
| Assessments | Quiz, assignment, paper drafts | Authentic-assessment ideas that resist AI misuse; AI oral check (short viva) like Blackboard's AI Conversation; question variants per student | P2 |
| Evaluation | Rubric drafts, similarity check | Handwritten answer-script reading (OCR) for internal exams; moderation check for grading consistency across evaluators | P1 |
| AI Insights | Groups per course | Early-alert loop across courses: alert, route to mentor, drafted outreach, track that the student acted (EAB model) | P1 |
| Outcomes (OBE) | CO coverage in question bank; CO attainment button | Automatic CO and PO attainment from marks; gap actions for the next term; NBA/NAAC-ready tables | P1 |
| Attendance | Voice roll call | Face or QR + geofence options with consent; auto-mark from LMS live sessions; anomaly flags (proxy patterns) | P2 |
| My Students / Mentoring | Summary + drafted check-in | Mentoring plan per mentee using the goal engine; parent update drafts; mentee meeting notes from a voice recording | P2 |
| Forum | Thread summary + drafts | FAQ built from repeated doubts; KAI answers first-line questions from course material, faculty approve | P3 |
| Exams office | Exam timetable builder | Seating plan generator; invigilation roster balanced by load; paper leak and duplication check against past papers | P2 |
| Thesis | Pre-read with comments | Plagiarism and citation check; progress risk for scholars; viva question bank | P3 |
| Research & grants | Only an abstract draft in Events | Grant finder (ICSSR, DST, ANRF) matched to profile; proposal drafting; publication tracker | P2 |
| Professional growth | No goals, no appraisal | CAS/API self-appraisal auto-filled from Vedhra data (teaching hours, results, FDPs, papers); FDP recommendations | P1 |
| Payroll & HR | Explain my pay | Leave planner against the teaching calendar; tax-proof reminders; claim filing from a receipt photo | P3 |
| Interview (admissions) | Briefs and suggested questions | Scoring consistency across panel members; shortlist summary for the committee | P3 |

## Missing personas and modules

The HTML has two personas, student and faculty. The people who buy edtech in India (Principal, Dean, IQAC, Registrar) and the people who pay fees (parents) have no screen. Competitors sell to them directly.

| Missing piece | Why it matters | AI to build in |
| --- | --- | --- |
| HoD / Dean / Principal console | Buyers need proof the AI works; Ellucian and Creatrix sell institution-level insight | Ask-your-data in plain English (text-to-SQL), department health score, at-risk heat map, syllabus coverage across sections, faculty workload balance |
| IQAC / accreditation | NAAC binary accreditation is data-led and AI-verified; Creatrix lists accreditation automation | Live NAAC and NBA metric tracker, evidence auto-collected from Vedhra, SSR and AQAR draft, data-consistency checks before submission |
| Parent portal | Indian families expect it; it also cuts calls to the office | Weekly digest in the parent's language, fee and attendance alerts, ask-KAI limited to what the student allows |
| Admissions | Meritto's core; continuity from applicant to student is a strong sales hook | Applicant chat and voice agent, document verification, interview scoring (already in faculty), smooth hand-off to onboarding |
| Onboarding (first 30 days) | Early drop-off is where retention is won | Orientation agent, hostel and course setup checklist, buddy matching |
| Alumni | Startups page already uses alumni | Alumni mentoring match, job referrals, giving campaigns |
| Library | Common student request in the HTML ("Is the library open on Sunday?") | Smart search across books, papers and course reading lists; renewal agent |
| Transport | Student asks "Last bus to Majestic?" in the HTML with no module behind it | Live bus times, route questions, pass renewal |
| Admin / registrar ops | Certificates and approvals sit in tickets today | Bonafide and NOC letters auto-drafted, approval routing, policy Q&A for staff |

**Finance office** is also missing as a persona. It matters because fees are where Meritto is strongest, and where unpaid dues quietly block hall tickets. AI to build in: late-payment forecast, segmented reminders in the family's language, bank reconciliation, scholarship disbursement tracking, concession summaries for the HoD and exam fee-hold lists that tell mentors in time.

## Prioritised roadmap

Build the ten P1 features first. Together they make the "first AI edtech" claim credible: goals that run across every module, agents that act, voice in Indian languages, and a console for the people who buy. Phase lengths depend on team size, so the plan is ordered by priority, not by date.

&#91;embedded content: AI roadmap · 3 phases, 28 features\]

The goal engine and the agent framework come first because about half of the other features plug into them: watchers, nudges, mentoring plans, the parent digest and CAS appraisal.

## Guardrails and success metrics

Keep the trust rules Vedhra already has, and extend them to the new agents. Trust is a selling point: Meritto, Canvas and D2L all lead with human-in-the-loop and "your data is not used for training".

**Guardrails for new features**

- Agents that act (pay, book, message, file) show a one-screen preview and need one confirm. Every action goes into the activity log.
- Predictions (risk, score band, readiness) always show their reasons and a "this is a guide" note, as the readiness score already does.
- Wellbeing signals never reach faculty or parents without the student's consent. Risk words route to a counsellor, not to an AI reply.
- Parent and HoD views see only what policy allows. Students can see what a parent sees.
- Accreditation drafts are marked as drafts until IQAC signs them off.
- Face attendance and voice recordings are opt-in under India's DPDP Act, with retention limits.

**Metrics to prove "AI-first"**

| Area | Metric |
| --- | --- |
| Students | Weekly active KAI users; goals created and % on track; attendance recovered above 75%; practice-to-quiz score lift |
| Faculty | Hours saved per week (prep, grading, scheduling); marks returned within 7 days; % of drafts accepted with light edits |
| Institution | At-risk students contacted within 48 hours and % who act; CO/PO attainment trend; placement conversion; NAAC data readiness |
| Trust | % of AI actions confirmed vs undone; complaints about AI; opt-out rate per course |

## Sources

- Vedhra student and faculty portal HTML prototype (uploaded file), all routes reviewed
- [Meritto Mio AI launch](https://cxotoday.com/sponsored/meritto-launches-mio-ai-the-autonomous-agent-suite-purpose-built-for-education/) · [Mio AI Voice](https://www.thequint.com/brandstudio/meritto-launches-mio-ai-voice-agents-for-education-enrollments) · [Mio AI roadmap](https://www.varindia.com/news/meritto-brings-ai-autonomy-to-education-with-mio-launch) · [Mio AI on GetApp](https://www.getapp.com.au/software/2097152/mio-ai)
- [Creatrix Campus on G2](https://www.g2.com/products/creatrix-campus/discuss)
- [MasterSoft college ERP](https://iitms.co.in/college-erp)
- [Teachmint EduAI](https://cxotoday.com/media-coverage/teachmint-launches-one-day-ai-transformation-for-classrooms-in-schools-colleges-and-institutes/)
- [Canvas IgniteAI tiers, April 2026](https://www.instructure.com/resources/blog/what-we-shared-april-2026-new-next-showcase) · [IgniteAI Agent for instructors](https://community.instructure.com/en/discussion/665485/igniteai-agent-now-available-for-instructors-in-the-u-s-and-latin-america)
- [D2L Lumi what's new](https://www.d2l.com/en-apac/whats-new/) · [D2L Lumi Assistant beta](https://www.d2l.com/newsroom/new-d2l-lumi-assistant-beta-helps-simplify-complex-administrative-and-instructional-workflows/)
- [Anthology Blackboard AI](https://anthology.com/blackboard-ai)
- [Ellucian AI pricing, Sep 2026](https://www.ellucian.com/newsroom/ellucian-redefines-economics-ai-higher-education) · [Ellucian Student launch coverage](https://edtechinnovationhub.com/news/ellucian-bets-the-future-of-higher-education-runs-on-agentic-ai-with-launch-of-ellucian-student)
- [Salesforce Agentforce for Education](https://www.salesforce.com/education/artificial-intelligence/)
- [EAB: what matters to student success teams in 2026](https://eab.com/resources/blog/student-success-blog/what-matters-student-success-teams-2026/) · [Navigate360](https://eab.com/navigate)
- [Superset for universities](https://joinsuperset.com/university.html)
- [Turnitin Clarity](https://in.turnitin.com/products/feedback-studio/clarity)
- [Google: Gemini and NotebookLM for students, Jun 2026](https://blog.google/products-and-platforms/products/education/iste-students-2026) · [Google educator updates, Jun 2026](https://blog.google/products-and-platforms/products/education/iste-2026-educator-updates/)
- [OpenAI study mode](https://openai.com/index/chatgpt-study-mode/) · [Inside Higher Ed on study and learning modes](https://www.insidehighered.com/index%2Ephp/node/188151)
- [NAAC AI-based binary accreditation](https://www.freepressjournal.in/amp/education/new-naac-accreditation-system-to-focus-on-ai-driven-assessment-online-verification-rollout-in-august) · [Deccan Herald on NAAC and AI](https://www.deccanherald.com/amp/story/india%2Fkarnataka%2Fnaac-adopts-ai-technology-for-accreditation-process-3129355)
- [Bhashini (PIB, Feb 2026)](https://static.pib.gov.in/WriteReadData/specificdocs/documents/2026/feb/doc202629784101.pdf)
