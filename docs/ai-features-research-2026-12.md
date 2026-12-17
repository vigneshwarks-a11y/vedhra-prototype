# Vedhra · New AI features worth building next

Research note, 7 Dec 2026. Covers the Faculty, Student and HOD/admin portals.

## How to read this

This note proposes **12 new KAI features** and ranks the top 10. It doesn't repeat ideas already in these docs:

- `Vedhra AI Layer-Market Research & Gap Analysis.md` (2 Dec)
- `ai-features-student-faculty.md` (7 Dec)
- `KAI-ideas.md`
- `admin-portal-research-and-plan.md` (7 Dec)

The parked items also stay parked and aren't proposed again: CO/PO attainment with NAAC/NBA tables, the HoD/Principal console, the parent view, voice and Indian languages, and the goal engine. Where a new feature touches one of these, the overlap is noted.

Every claim is tagged:

| Tag | Meaning |
| --- | --- |
| **[Verified]** | Read in a primary source (a paper, regulator notice or official release), or in a reliable report that quotes one. The date is given. |
| **[Vendor]** | The company says it about its own product. It hasn't been checked independently. |
| **[Reported]** | News or commentary. The primary text wasn't read in this pass. |
| **[Inference]** | My own judgement or design proposal, not a sourced fact. |

All features follow the existing KAI pattern: one "… with KAI" button per page header, a full-page chat, clarifying questions (in bold) before acting, drafts, and one confirm. Nothing is sent, saved or published without a person.

---

## 1. Summary

**The theme for 2027 is trust, not more automation.** Vedhra already drafts more than most competitors. The gap is that nothing yet makes KAI's work **defensible**: to a student who disputes a mark, to an HOD who signs results, to an integrity committee, or to a regulator. Three things changed in 2025–26 that make this urgent:

1. **AI marking is now public and contested in India.** CBSE moved Class 12 to on-screen marking in 2026. About 98.7 lakh answer sheets were marked, about 13,000 went to re-evaluation, and students complained of blurred scans, missing pages and unmarked answers. CBSE publicly stated that "AI was not used" [Reported, May–Aug 2026]. Any college using KAI marking will face the same questions.
2. **AI detectors lost credibility.** Detectors flagged 61% of essays by non-native English writers as AI-written [Verified, 2023]. Some universities have switched detection off, and UK adjudicators upheld complaints from second-language students [Reported, 2025–26]. Vedhra's Evaluate screen still shows an "AI-writing indicator (advisory)".
3. **Indian compliance duties went live or got dates.** DPDP Rules were notified in Nov 2025, with most duties due around May 2027 [Verified]. The NAD-ABC credit upload deadline (30 Jun 2026) has passed [Verified]. UGC's 2023 grievance rules set tight clocks [Reported]. Universities such as VTU now set their own AI rules for theses [Reported, 2026].

**The ranked shortlist** (details in section 6):

| Rank | Feature | Portals | Effort |
| --- | --- | --- | --- |
| 1 | Script audit before release and on recheck | Faculty, HOD, Student | S–M |
| 2 | Defensible KAI marking (confidence, second read, tamper check) | Faculty, HOD | M |
| 3 | AI-use rules per assessment, with student declaration | Faculty, Student | S–M |
| 4 | Integrity concern → "talk it through", not detector scores | Faculty, HOD | M |
| 5 | KAI oversight report (rubber-stamp and override watch) | HOD | S–M |
| 6 | Credit path planner and SWAYAM credit transfer | Student, HOD | M |
| 7 | "No-crutch" check at the end of tutor sessions | Student, Faculty | S |
| 8 | My data and consent centre (DPDP) | All three | M |
| 9 | Exam accommodations and accessible material | Student, HOD, Faculty | M |
| 10 | Question paper scrutiny for the HOD | HOD, Faculty | M |

Not shortlisted but written up: grievance tracking with the UGC clock (S), and a syllabus revision assistant for the Board of Studies (M).

---

## 2. What competitors ship now (late 2026)

### Global LMS and platforms

| Product | What's new in 2025–26 | Relevance to Vedhra |
| --- | --- | --- |
| **Canvas (Instructure)** | IgniteAI Agent launched Mar 2026: multi-step tasks from one prompt over 500+ Canvas APIs, with a step preview. Grading Assistance in SpeedGrader is **off by default**; the admin turns it on per course. AI features are split into paid tiers (Plus, Next). [Vendor, 2026] | Grading AI as an opt-in, governed feature is now the norm. Vedhra should show the same controls. |
| **D2L Brightspace** | Lumi Feedback drafts scores and feedback from instructor rubrics for review before release (2025). Fusion 2026 added Lumi Learner Mode, and co-marking and multi-evaluator workflows for group work. [Vendor] | Multi-evaluator marking is now standard, so KAI should be one reader in a moderated process. |
| **Blackboard (Anthology)** | AI Conversation supports Socratic, role-play and (Oct 2026) "Pulse Quiz" activities with rubric-based formative feedback. The AVA assistant needs a separate licence from 30 Jun 2026. [Vendor, release notes] | An oral/dialogue check is a mainstream LMS feature. |
| **Ellucian Student** | Launched 21 Apr 2026: an AI-native SIS where agents encode institutional policy across ~10,000 workflows. AI for advising, registration and aid comes with no metered billing. [Vendor] | Policy-grounded agents are the pitch. Vedhra already cites policy in approvals. |
| **Gradescope (Turnitin)** | AI forms *suggested* answer groups. The grader must confirm the groups before marking, and re-confirm when new scripts arrive. [Vendor docs] | A good precedent for "AI proposes the grouping, a human signs it off". |
| **Turnitin Clarity** | Generally available Jul 2025: a writing space that shows the writing process (pasted vs typed text, time, drafts, AI chat history), with assignment-level AI permissions. Its assistant is English-only. Universities are still piloting it in Fall 2026. [Vendor; university pages] | Process evidence is replacing detector scores. Privacy concerns are raised even by pilot universities (QMUL). |
| **Coursera** | AI-assisted grading, lockdown proctoring and **AI-based viva exams** for campuses (pilot since Jun 2024). Role Play with AI personas; graded role play in pilot. [Vendor] | Vendors already sell "verify learning by talking to the student". |
| **Khanmigo** | Still K-12 focused. Gemini-powered interactive diagrams (Aug 2026), and teacher-curated practice. [Vendor] | Teacher control over what the tutor gives students. |
| **Microsoft 365 Copilot (Education)** | The "Teach" module has 11 teacher tools (ISTE 2026), with standards-aligned quizzes, rubrics and lesson plans, and flashcard "learning activities". Copilot Chat for students 13+. [Vendor] | Free generic drafting tools from Microsoft and Google set a low price ceiling for basic content generation. |
| **Google Gemini for Education** | Free for all accredited HEIs with data protections. Guided Learning came to Google Classroom globally (3 Nov 2026), and teachers can lock students into it during class. [Vendor] | A Socratic tutor is now free. Vedhra's tutor must win on grounding in the college's own records and course material, not on the tutoring alone. |
| **Claude for Education (Anthropic)** | Learning mode (Socratic, Apr 2025); Canvas LTI, Panopto and Wiley connectors (Jul 2025). Anthropic's Aug 2025 educator report found grading was ~7% of educator conversations, and in **48.9% of grading conversations** the task was handed over in a way researchers called "concerning". [Verified, Anthropic research] | This is direct evidence that rubber-stamping AI grades is a real behaviour. It supports feature 5. |

### Indian ERP and LMS vendors

- MasterSoft, Camu, Linways, Academia and edumerge market breadth (30+ modules), OBE/CBCS and NAAC reports. Their public pages show **little real generative AI beyond dashboards**. [Vendor pages, checked Dec 2026]
- Creatrix markets itself as "AI-native", with accreditation automation, but no feature detail could be verified. [Vendor]
- Meritto (Mio AI) and Superset lead on admissions and placements, as covered in the 2 Dec market doc.
- **On-screen marking (OSM)** is spreading. CBSE used it for Class 12 in 2026 [Reported]. A vendor blog says Uttarakhand directed state universities to mark on screen from Jan 2026 [Vendor, unverified]. Startups sell AI scoring of descriptive answers, but no independent evidence was found of Indian universities using AI to *score* descriptive answers. [Reported]

**What this means for Vedhra [Inference]:** Indian vendors compete on compliance breadth, and global vendors compete on governed, opt-in AI. No one in India is yet selling **AI marking that an exam controller can defend**. That's the opening.

---

## 3. Indian regulatory context

| Rule or programme | Status (Dec 2026) | What it means for KAI |
| --- | --- | --- |
| **NEP 2020** | Policy. It drives four-year UG, multiple entry and exit, ABC credits and flexible learning. | Students need help planning credits across exits, minors and online courses (feature 6). |
| **UGC multiple entry and exit** | A draft (Jul 2025) sets minimum credits per exit point, e.g. 160 for a four-year bachelor's. UGC's 2025 degree regulations require HEIs to offer entry and exit options. [Reported] Whether the draft was finalised isn't confirmed. | The credit planner should load the rules as configuration, not hard-code them. |
| **SWAYAM credit transfer** | Up to 40% of a programme's courses can be taken online via SWAYAM [Verified, MoE]. A 2025 UGC letter says all 1,696 SWAYAM courses are eligible [Reported]. Uptake is low, with "few takers" reported [Reported]. | This is a real, under-used student benefit with HOD approval friction. A good KAI job. |
| **APAAR / ABC** | UGC's deadline for uploading 2025 exam records to NAD-ABC was 30 Jun 2026, and it's final. About 26.3 crore APAAR IDs had been generated by Jul 2026. [Verified, UGC/PIB] | The upload is already in the admin plan. New: show students their ABC credits inside the credit planner. |
| **NAAC binary + maturity levels (MBGL)** | Two-stage: accredited or not, then levels 1–5. "One Nation One Data". A NAAC notice of 5 Dec 2025 still called MBGL "proposed" and extended existing accreditations until 3 months after MBGL launches. [Verified via notice; launch date unconfirmed] | Parked (CO/PO + NAAC). Features 1, 2 and 5 produce audit trails NAAC will value later. |
| **DPDP Act 2023 + Rules 2025** | Rules notified 13–14 Nov 2025. Most duties apply after 18 months, around 13–14 May 2027. Educational institutions have a **narrow** exemption from parental consent, limited to processing needed for education and safety. Profiling or analytics beyond that brings back full consent duties. [Verified via law firm summaries and PIB] | Students need to see, correct and control their data (feature 8). Risk scoring and AI profiling need a stated purpose. |
| **UGC student grievance regulations 2023** | In force since Apr 2023. Every HEI needs a Students' Grievance Redressal Committee (SGRC) and an ombudsperson. Reported clocks are ~15 days for the SGRC to decide, then ~15 days to appeal. [Reported; gazette text not read] | A statutory clock on the support desk (feature 11). |
| **UGC accessibility guidelines (2022)** | They cover extra time, assistive devices and accessible materials. A UGC letter allows at least 1 extra hour per 3-hour exam, pro rata, with or without a scribe. [Reported; check the current text] | An accommodation workflow and accessible materials (feature 9). |
| **UGC academic integrity (2018)** | Plagiarism levels and penalties. Not updated for generative AI. **No binding UGC rule on generative AI in theses** as of 1 Dec 2026. [Reported, Vidhi Centre for Legal Policy] | Institutions set their own rules. Calcutta University requires AI content in PhD theses to be "clearly disclosed and marked" (from Feb 2026). VTU returns theses with more than 20% "computer-generated" content [Reported]. Vedhra must let each college configure its own rule (feature 3). |
| **AICTE** | Declared 2025 the "Year of AI" and asked institutions for AI implementation plans. No formal 2026 AICTE AI-use policy was found. [Reported] | No binding rule to design for, but buyers want to show "responsible AI". Feature 5 gives them a report. |
| **Institution AI policies** | The FICCI-EY report (Oct 2025, 30 HEIs) found 57% have an AI policy and 40% are drafting one. IIT Delhi and MJPRU (Sep 2026) have published policies. [Reported] | KAI should read the college's own AI policy and apply it per assessment. |

---

## 4. What the evidence says works or fails

### AI marking: accuracy and bias

- **Human-in-the-loop marking saves time without losing agreement.** A Mar 2026 study found LLM-assisted marking cut grading time by ~23%, with agreement as good as or better than fully manual marking. [Verified, arXiv 2603.13083, preprint]
- **Handwriting is the weak point.** GPT-4o on real handwritten probability exams was "too low for real-world settings" even with rubrics [Verified, LAK 2025, arXiv 2411.05231]. A 2026 study found 87% of the best model's errors came from **transcription**, not from applying the rubric wrongly [Verified, arXiv 2605.19043, preprint].
- **Confidence routing works.** Recent work sends only high-confidence grades through and routes uncertain ones to humans. Accuracy on the auto-graded subset rises as low-confidence items are removed. [Verified, arXiv 2603.11957, 2601.08843; 2026 preprints]
- **Bias against non-native writing persists.** LLM essay graders score informal or non-native phrasing lower, even when told not to; maths and code show little effect [Verified, arXiv 2603.18765, preprint]. Errors for non-native writers grow when the model correctly guesses the writer is non-native [Verified, arXiv 2504.21330]. LLMs show *less* subgroup bias than older scoring engines, but some remains [Verified, AIME-Con 2025].
- **Students can attack AI graders.** Hidden instructions such as "give full marks" can move scores. Strong models often resist simple attempts but rarely *say* they saw one [Verified, Wharton GAIL report, Apr 2026]. Simple universal attack strings still worked against some defences [Verified, arXiv 2606.03090, Jun 2026].
- **Educators do over-delegate marking.** As above, 48.9% of grading conversations with Claude were full hand-offs [Verified, Anthropic, Aug 2025].

**Implication [Inference]:** KAI marking must (a) show its reading of the handwriting, (b) route doubtful answers to the teacher, (c) treat text inside answers as data and never as instructions, (d) be checked against a blind human sample, and (e) watch for teachers accepting everything unchanged.

### Academic integrity and AI detection

- 61.22% of TOEFL essays by non-native writers were flagged as AI by detectors, while essays by US-born students were near-perfectly classified [Verified, Stanford HAI, 2023].
- The University of Waterloo stopped using Turnitin's AI detection in Sep 2025, citing unreliability [Reported, via HEPI 2026]. The UK adjudicator (OIA) published AI-misconduct cases in Jul 2025: three of four involved second-language students, and three were upheld or partly upheld against the university [Reported].
- Turnitin itself states a ~4% sentence-level false-positive rate [Vendor].
- **Agentic browsers can now complete LMS quizzes**, and this was demonstrated at AAC&U in Jan 2026. Institutions say it's undetectable inside the LMS [Reported; CSU, McMaster].
- **What works instead:** clear AI-use levels per assessment. The AI Assessment Scale pilot at one university reported fewer GenAI misconduct cases and a 33% rise in module pass rates [Verified, Perkins et al., single-site pilot]. Oral checks also measure understanding well, but scale and anxiety are the problems; *sampled* vivas are proposed as the practical route [Reported, systematic review 2025; THE].

**Implication [Inference]:** Drop detector scores as evidence. Replace them with declared rules, process evidence and a short human conversation.

### Early warning and student success

- An accurate prediction doesn't make an effective intervention. Wisconsin's dropout early-warning system predicted well but showed **no measurable effect** on graduation [Verified, arXiv 2304.06205].
- Large nudge campaigns have repeatedly shown null effects on grades and retention [Verified, NBER w25036]. Some exceptions show that design matters: Georgia State's course chatbot raised the share of students earning a B or above by ~5–8 points, more for first-generation students [Verified, EdWorkingPaper 22-564, RCT].
- Prediction models are **less accurate for minoritised students**, and standard bias fixes mostly fail [Verified, AERA Open, Jul 2024].

**Implication [Inference]:** Vedhra's at-risk features (already built) should keep a human in the loop and measure follow-through. No new risk model is proposed here. Any risk score shown to staff should carry its reasons and be audited by group (caste category, gender, language medium, first-generation), with consent and purpose under DPDP.

### AI tutoring

- A Harvard physics RCT found a carefully prompted, scaffolded AI tutor beat in-class active learning, with an effect size of 0.63 SD that the authors call an underestimate [Verified, *Scientific Reports*, 3 Jun 2025].
- A World Bank after-school programme in Nigeria found ~0.23 SD on English after 6 weeks. The authors note this was the whole package, including teacher support [Verified, World Bank WP, 2025].
- **Unrestricted chatbots can harm learning.** Students who used plain GPT-4 for practice scored 17% lower once it was removed; a tutor version with guardrails largely avoided the harm [Verified, PNAS, 2025].
- Some trials show nothing: a Ghana maths tutor showed no gains, and so did AI personalisation in rural China [Reported, IZA].
- AI that coaches the human tutor raised mastery by 4 percentage points, and by 9 points for students of weaker tutors [Verified, Tutor CoPilot RCT].

**Implication [Inference]:** Vedhra's "guide me" mode is on the right side of the evidence. The missing piece is checking that the student can do it **without** KAI (feature 7).

---

## 5. Proposed features

Each feature lists the problem and who it's for, what KAI does, the evidence, the guardrails, and the effort and demo impact. Effort: **S** about 1–3 days in the prototype, **M** about 1–2 weeks, **L** more than 2 weeks [Inference: prototype-level estimates, frontend plus in-memory store].

### Feature 1 · Script audit before release and on recheck

**Problem.** Marks go out with mistakes that have nothing to do with judgement: a page not scanned, an answer never marked, a wrong total, a script under the wrong roll number. In India these errors drive revaluation. Mumbai University's revaluation of 2024 exams changed results for about 10,000 students [Reported, HT, Mar 2025]. CBSE's 2026 complaints were about blurred scans, missing pages and unmarked answers [Reported].

**For whom.**
- Faculty: on the Internal exam page, before submitting marks.
- HOD: on the Results page, and when recheck requests arrive.
- Student: sees the outcome of a recheck.

**What KAI does ("Check every script with KAI").**
1. **Asks** which assessment, and whether this is a pre-release check or a recheck batch.
2. **Notices**, per script:
   - pages blurred or missing against the booklet page count;
   - roll number on the script not matching the barcode or register;
   - a question attempted but given no mark;
   - a sub-total that doesn't add up;
   - marks over the question maximum;
   - internal-choice questions both counted.
3. **Shows** a short list ranked by impact on the result ("3 scripts where a fix could change pass or fail"), each with the page image.
4. **Drafts** a fix for each: rescan request, "mark Q4b", corrected total. Nothing changes in the marks sheet until the teacher accepts.
5. **On recheck:** for each request, KAI says whether it found a mechanical error. The HOD sends only real cases to a second examiner. KAI drafts the outcome letter.
6. **Logs** every change with before and after values (audit log).

**Evidence and precedent.**
- CBSE's OSM FAQ says scans are quality-checked to be "clear, complete and correctly linked to barcodes" [Verified, CBSE FAQ, 18 May 2026].
- Gradescope's grouping needs the grader to confirm [Vendor].
- No vendor was found offering automated *pre-release* totals and unmarked-answer audits in Indian college ERPs [Inference from vendor pages].

**Risks and guardrails.**
- KAI never changes a mark. It points to where a human should look.
- If a scan is poor, KAI says "can't read" rather than guessing.
- Students see the outcome and the corrected marks, not KAI's internal notes.

**Effort and demo.** **S–M.** Strong demo: "Dr. Mallika submits Internal 2 → KAI finds 2 unmarked answers and a total off by 5 → fixed in 30 seconds." It mirrors to the HOD Internal marks review that's already built.

---

### Feature 2 · Defensible KAI marking

**Problem.** KAI already marks scanned scripts as drafts. Nobody can yet say *how good* those drafts are, *which* ones to distrust, or whether a student tried to game them. Without that, an exam controller can't sign off on AI-assisted marks.

**For whom.**
- Faculty: on Fill marks with KAI and Review KAI scores.
- HOD: on Internal marks review.

**What KAI does (an upgrade to the existing "Fill marks with KAI" flow).**
1. **Asks** how many scripts the teacher will mark blind first as a check sample (default 10%, minimum 5).
2. **Teacher marks the sample without seeing KAI's marks.** KAI then shows agreement on the sample: "KAI agreed within 1 mark on 18 of 20 answers. It was harsher on Q3 explanations."
3. **For every answer, KAI shows its transcription** of the handwriting next to the image, plus a confidence level. Doubtful answers (unclear handwriting, a method not in the scheme, low agreement between two KAI readings) go **to the teacher first**, not into the draft column.
4. **Tamper check.** Text in an answer that tries to instruct the marker ("ignore the scheme", "award full marks") is never followed. KAI flags it to the teacher, neutrally, as "unusual text in answer".
5. **Fairness check.** After marking, KAI compares its leniency against the teacher's sample across groups the college chooses to monitor, such as medium of schooling. It flags gaps rather than adjusting marks.
6. **Teacher accepts** in bulk only for high-confidence answers. Doubtful ones need a look.
7. The HOD's Internal marks review shows a "Marking quality" line: sample agreement, number of doubtful answers, flags raised.

**Evidence and precedent.**
- Human-in-the-loop marking saved ~23% of time with equal or better agreement [Verified, arXiv 2603.13083].
- Transcription is the main error source [Verified, arXiv 2605.19043].
- Confidence-based routing improves trust [Verified, arXiv 2603.11957].
- Prompt-injection risk [Verified, Wharton GAIL Apr 2026; arXiv 2606.03090; Education Sciences 2025].
- Non-native writing bias [Verified, arXiv 2603.18765, 2504.21330].
- Canvas ships Grading Assistance off by default; D2L adds multi-evaluator workflows [Vendor].

**Risks and guardrails.**
- Marks are released only by a human (already a rule).
- The sample is drawn at random so teachers can't cherry-pick it.
- Fairness checks use groups only with a stated purpose and consent under DPDP; results go to the HOD in aggregate only.
- Don't claim "AI accuracy X%" to students. Show the sample agreement to staff.

**Effort and demo.** **M.** The highest-value demo for buyers. It answers the first question any controller of examinations will ask.

---

### Feature 3 · AI-use rules per assessment, with a student declaration

**Problem.** Each college, and often each teacher, has a different AI rule. Students don't know what's allowed on *this* assignment, and teachers can't enforce rules they never wrote down. KAI's own tutor doesn't know the rule either.

**For whom.**
- Faculty: on Create Assignment and Create Quiz, plus a course-level default.
- Student: on the assignment page and at submission.
- HOD: sets the college default, and the thesis rule.

**What KAI does.**
1. When a teacher creates an assessment, KAI **asks** what AI use is allowed, as one of five levels: No AI · AI for planning only · AI for feedback on my draft · AI as a collaborator, declared · Full AI use with critique. It offers the course default.
2. KAI **drafts** the student-facing wording, with examples of allowed and not-allowed use, in plain English.
3. **KAI obeys the level in the student portal.** At "No AI", the course tutor and Practice are paused for that assessment's topic until the deadline; Ask KAI explains why. At "Planning only", the tutor will outline but not draft.
4. At submission, the student completes a **short AI-use declaration**. KAI pre-fills it from the student's own AI-use log (already built), and the student edits it and confirms.
5. The teacher sees the declaration beside the submission in Evaluate.
6. **Theses.** For scholars, the declaration becomes a running tool-use register per chapter. This matches Calcutta University's "clearly disclosed and marked" rule; the supervisor sees it during the chapter pre-read.
7. **Quiz settings.** Because agentic browsers can complete online quizzes, KAI suggests "in class only" or "follow-up oral" for high-stakes quizzes.

**Evidence and precedent.**
- AI Assessment Scale: five levels, revised Dec 2024. A pilot at one university reported fewer misconduct cases and a 33% rise in module pass rates [Verified, single site].
- Turnitin Clarity has assignment-level AI permissions [Vendor].
- 57% of surveyed Indian HEIs have AI policies [Reported, FICCI-EY Oct 2025].
- VTU's 20% rule and Calcutta's disclosure rule [Reported, 2026].
- Agentic browsers completing Canvas quizzes [Reported, CSU 2025–26].

**Risks and guardrails.**
- A declaration isn't a confession tool. Honest declarations within the rules carry no penalty.
- KAI's AI-use log pre-fills only the student's *own* log and is shown to the student first.
- Thesis registers are visible to the scholar and supervisor only.

**Effort and demo.** **S–M.** Clear two-portal mirror: a teacher sets "No AI" → the student's tutor politely declines on that topic. (The student persona is in B.Tech CS, so the demo needs a CS-side course or a sample assignment visible to Arjun.)

---

### Feature 4 · Integrity concern → "talk it through", not detector scores

**Problem.** When a teacher suspects AI misuse, the only tools today are a similarity report and an "AI-writing indicator". Detector scores are unreliable and biased against second-language writers, and cases built on them are being overturned. Teachers need a fair, quick way to check understanding.

**For whom.**
- Faculty: on Evaluate, at a single submission.
- HOD: on Approvals, through a new "Integrity cases" list.
- Student: receives the invitation and the outcome.

**What KAI does ("Look into this with KAI").**
1. **Asks** what the concern is: copied from a source, from another student, AI beyond the declared level, or something else.
2. **Builds an evidence pack** from facts only: similarity matches with sources, the student's AI-use declaration and the assessment's AI level, and draft history where available. It contains **no detector score**.
3. **Drafts 3–5 questions** about the student's *own* submission ("Walk me through how you chose this sample size"), plus a neutral invitation to a 10-minute conversation.
4. The **teacher holds the conversation in person** (not with an AI interviewer). KAI drafts the note afterwards from the teacher's dictated summary.
5. If the teacher escalates, KAI drafts the case for the HOD with the college's procedure (UGC 2018 levels where they apply) and the deadlines. The HOD decides.
6. **Recommended change:** demote the "AI-writing indicator" in Evaluate to off by default, with an explanation of its limits.

**Evidence and precedent.**
- Detector bias (61% of non-native essays flagged) [Verified, Stanford HAI].
- Waterloo stopped detection; OIA cases [Reported].
- Sampled vivas as the practical route [Reported, THE].
- Oral assessment measures understanding more authentically [Reported, *Assessment & Evaluation in HE* systematic review, 2025].
- Coursera sells AI-run vivas [Vendor]; Blackboard has AI Conversation [Vendor]. The market doc's "AI oral check" is an AI-run viva; this feature is human-run and KAI-prepared [Inference].

**Risks and guardrails.**
- No AI score is ever shown to the student or the HOD as evidence.
- The invitation wording is neutral.
- Accommodations apply: an alternative written explanation for students with anxiety or communication disabilities (Warwick guidance).
- Cases are visible only to the teacher, the HOD and the student.
- Outcomes are logged.

**Effort and demo.** **M.** Strong trust story for principals and students.

---

### Feature 5 · KAI oversight report

**Problem.** The real risk with draft-and-confirm AI is the confirm becoming a reflex. Anthropic's data shows educators fully delegate marking about half the time. HODs and IQAC have no way to see whether staff actually review KAI's work.

**For whom.** HOD, on a new "KAI use" page under Settings, or as a report from Home. Faculty see their own figures.

**What KAI does ("Review how KAI is used with KAI").**
1. **Asks** for the period and the area: marking, attendance, approvals or communications.
2. **Shows**, per area:
   - drafts produced;
   - the share accepted with no edits;
   - the median time spent before confirming;
   - doubtful items the teacher overrode;
   - students' recheck outcomes on KAI-marked scripts;
   - KAI errors reported.
3. **Notices** patterns: "In Internal 2, 96% of KAI marks were accepted unchanged in under 4 seconds each." It suggests a fix (a larger blind sample next time), not a reprimand.
4. **Drafts** a one-page "Responsible AI" summary that the college can show to IQAC, to NAAC later, or to an AICTE review.

**Evidence and precedent.**
- 48.9% full delegation in grading conversations [Verified, Anthropic Aug 2025].
- Canvas "AI nutrition facts" labels, and admin control per course [Vendor].
- AICTE asked institutions for AI implementation plans [Reported].

**Risks and guardrails.**
- The report is about the process, not about policing individual people. Per-faculty figures are visible to that faculty member and the HOD only, and never ranked publicly.
- The design should say so on screen [Inference].

**Effort and demo.** **S–M.** It reuses the audit log and the report builder. Good closing slide for a buyer demo.

---

### Feature 6 · Credit path planner and SWAYAM credit transfer

**Problem.** Under NEP, a student can exit with a certificate, diploma or degree; add a minor; and take up to 40% of courses online through SWAYAM. Few students do this, because the rules are confusing and approval is slow.

**For whom.**
- Student: on Results or My Progress.
- HOD: on Approvals, as a new request type.

**What KAI does.**
1. **Student: "Plan my credits with KAI."** KAI asks what for (finish on time, add a minor, catch up after a backlog, plan an exit) and when.
2. It **shows** credits earned (from Vedhra, and from ABC once linked to APAAR), credits needed for each exit point under the college's configured rules, and the gap per category (major, minor, skill, internship).
3. It **suggests** SWAYAM/NPTEL courses that match a gap and fit the timetable, with the exam date and the transfer rule. It flags if the student's APAAR ID isn't linked.
4. It **drafts** a credit-transfer request to the HOD. The student confirms.
5. **HOD: "Review credit transfers with KAI."** KAI checks syllabus overlap with the course being replaced, the 40% cap, credit value and the certificate once uploaded. The HOD approves or declines with a reason.
6. Approved credits show up in the student's plan.

**Evidence and precedent.**
- SWAYAM 40% cap [Verified, MoE].
- 1,696 courses eligible [Reported, UGC letter 2025].
- Low uptake [Reported, Careers360].
- Draft exit credits (e.g. 160 for a four-year degree) [Reported, UGC draft Jul 2025].
- APAAR and ABC status [Verified, UGC/PIB 2026].
- Degree-planning agents are part of Ellucian's and Salesforce's advising pitch [Vendor].

**Risks and guardrails.**
- Rules are configured by the college and shown with their source. KAI says "check with your HOD" when a rule is missing.
- KAI never registers the student on SWAYAM. It links out.
- It overlaps with the parked goal engine. Keep the planner standalone [Inference].

**Effort and demo.** **M.** Strong India-specific story. The Arjun (student) to Dr. Suresh Rao (HOD) mirror needs a CS-department HOD view or a Psychology student persona; note this persona gap.

---

### Feature 7 · "No-crutch" check at the end of tutor sessions

**Problem.** Students feel they understood a topic because KAI walked them through it. The PNAS study shows unrestricted help can lower later performance. Vedhra's guide mode helps, but nothing checks that the student can now do it alone.

**For whom.**
- Student: in the course tutor and Practice.
- Faculty: an aggregate view in AI Insights.

**What KAI does.**
1. After a guided tutor session on a topic, KAI **offers** a 2-question check: "Want to try one on your own? No hints this time."
2. KAI gives no help during the check. It then shows "Solved without help: 1 of 2", and offers to space a re-try in 3 days (this links to the planned spaced-repetition feature).
3. In "What I've learned", the student sees topics as "understood with help" or "can do alone".
4. Faculty see, per topic and in aggregate only, the share of students who can do it alone after tutoring. This is a better signal than tutor usage.

**Evidence and precedent.**
- PNAS 2025: a 17% drop with unguarded GPT, and guardrails mitigate it [Verified].
- Harvard RCT tutor design used scaffolding and checks [Verified].
- Gemini Guided Learning and Claude learning mode set the Socratic norm [Vendor].

**Risks and guardrails.**
- Checks are optional, ungraded and never shared individually with faculty.
- No "lazy student" labels.

**Effort and demo.** **S.** Small build, strong research story for academic buyers.

---

### Feature 8 · My data and consent centre (DPDP)

**Problem.** From around May 2027, colleges must honour DPDP rights (access, correction, erasure, grievance) and limit processing to stated purposes. The education exemption is narrow, and AI analytics and profiling may need consent. Students also want to know what KAI and staff can see.

**For whom.**
- Student and faculty: on Settings → "My data".
- HOD/admin: on Settings → "Privacy requests".

**What KAI does.**
1. **"Show me my data with KAI"** lists, in plain English, what Vedhra holds about the person, why (purpose), who saw it recently (from the audit log), and what KAI uses.
2. The person can **request a correction**, such as a name mismatch blocking APAAR or a wrong attendance mark. KAI drafts the request with evidence and routes it to the owner team.
3. They can **manage consents**: parent sharing, wellbeing check-ins, use of their data in risk or fairness analytics, and placement-data sharing with recruiters.
4. **Admin queue:** each request shows its legal clock. KAI drafts the response and the record change for a human to approve.
5. **Consent changes take effect across portals**, e.g. "parents copied only where consent is on file", which the shortage-list flow already uses.

**Evidence and precedent.**
- DPDP Rules notified Nov 2025, with the 18-month window [Verified, PIB and law firm summaries].
- The narrow education exemption, and profiling bringing back consent [Reported, commentary].
- Data-subject rights are in the DPDP Act (Sections 11–14 cover access, correction and erasure, grievance, and nomination) [Inference from the Act text; confirm with counsel].

**Risks and guardrails.**
- This is not legal advice. Wording should be reviewed by the college's DPO.
- Erasure must respect record-keeping duties (marks, degrees), and KAI must explain what can't be erased and why.

**Effort and demo.** **M.** High value to buyers before May 2027. It reuses the audit log.

---

### Feature 9 · Exam accommodations and accessible material

**Problem.** Students with disabilities must ask for extra time, a scribe or accessible papers term after term. Teachers often learn of it on exam day. UGC guidelines exist, but the process is manual.

**For whom.**
- Student: on Exams → "Request support".
- HOD: on Approvals, then exam eligibility and hall tickets.
- Faculty: on Exams and course materials.

**What KAI does.**
1. The **student asks KAI** for exam support. KAI asks what kind (extra time, scribe, enlarged print, screen-reader-friendly paper, a separate room) and checks which documents are on file.
2. KAI **drafts the request** citing the college's rule (e.g. 1 extra hour per 3 hours, pro rata). The student confirms.
3. The **HOD approves once per term.** The decision flows to the exam timetable (room, end time), the hall ticket, and each teacher's Internal exam setup.
4. **Faculty: "Make this accessible with KAI"** checks slides and handouts for alt text, reading order and contrast, and drafts fixes. This was "Later" in KAI-ideas; it's now tied to a real request.

**Evidence and precedent.**
- UGC Accessibility Guidelines (Jun 2022) [Reported].
- The extra-time rule [Reported, UGC letter, date unconfirmed].
- The RPwD Act 2016 applies [Inference; not checked in this pass].

**Risks and guardrails.**
- Disability data is sensitive. Teachers see only "extra time: 60 min", never the diagnosis.
- The student controls renewal.

**Effort and demo.** **M.** A moderate demo, but a strong inclusion story and an easy mirror across all three portals.

---

### Feature 10 · Question paper scrutiny for the HOD

**Problem.** Papers reach students with errors: out-of-syllabus questions, wrong marks totals, unequal internal choices, repeats from last year, ambiguous wording. Faculty already draft papers with KAI, but the HOD's scrutiny or moderation step is manual.

**For whom.**
- HOD: on Exams → a new "Papers to scrutinise" list.
- Faculty: receive comments back.

**What KAI does ("Scrutinise papers with KAI").**
1. **Asks** which papers and which checks matter this cycle.
2. **Per paper, it checks:**
   - each question maps to a syllabus unit;
   - unit weightage against the blueprint;
   - Bloom-level spread;
   - totals and section marks;
   - internal choices of equal difficulty;
   - repeats from the past 3 years;
   - wording that could be read two ways;
   - whether it can be finished in the time allowed (estimate).
3. **Drafts** comments to the setter, which the HOD edits and sends. A revised paper shows a diff.
4. The paper is locked after approval, with access logged.

**Evidence and precedent.**
- Faculty-side paper building and past-paper repeat check already exist in Vedhra.
- D2L and Microsoft Teach offer standards and outcome alignment [Vendor].
- No independent data on Indian paper-error rates was found. The need is inferred from common practice (paper-setting and scrutiny boards) [Inference].

**Risks and guardrails.**
- Paper confidentiality: KAI works on a locked copy and nothing goes outside the college.
- Only the HOD and the setter see it.

**Effort and demo.** **M.** Good HOD demo, and it closes the loop with "Build a paper with KAI".

---

### Feature 11 (not shortlisted) · Grievances with the UGC clock

**Problem and who.** The support desk treats every ticket the same. A formal grievance under the UGC 2023 regulations has deadlines and an appeal route to the ombudsperson. This affects students (Service & Support) and the HOD/SGRC (Support desk).

**What KAI does.**
1. When a student's request looks like a grievance (exam result, admission, fee refund, discrimination), KAI **asks** whether they want to file it formally, and explains the steps and the timeline.
2. KAI drafts the grievance.
3. On the admin side, a **clock** shows the days left for SGRC referral and decision. KAI drafts the hearing notice, minutes and decision letter.
4. KAI reminds the student of their appeal window.

**Evidence.** UGC grievance regulations (gazette, 11 Apr 2023); ~15-day clocks [Reported].

**Guardrails.** Discrimination complaints go straight to a named person and are never auto-answered.

**Effort and demo.** **S.** Low demo impact, but an easy compliance win.

### Feature 12 (not shortlisted) · Syllabus revision assistant for the Board of Studies

**Problem and who.** For the HOD and the BoS: revising syllabi for NEP credit structures and current skills is slow, and the minutes are written by hand.

**What KAI does.**
1. KAI compares a syllabus with the college's credit template, last term's course reports (weak COs), and recent student feedback.
2. It proposes changes with reasons.
3. It drafts the BoS minutes.

**Evidence.** Thin. Mostly [Inference]. It overlaps with the parked CO/PO work.

**Effort and demo.** **M.** Defer.

---

## 6. Ranked shortlist

The ranking weighs demo impact, the strength of the evidence, fit with what's already built, and effort [Inference].

| Rank | Feature | Why it ranks here | Effort | Demo impact |
| --- | --- | --- | --- | --- |
| 1 | **Script audit before release and on recheck** | Answers India's 2026 marking controversy directly. Cheap to build on existing scan marking and HOD review. | S–M | High |
| 2 | **Defensible KAI marking** | Turns the flagship KAI marking feature from "impressive" into "signable". Strongest research base. | M | Very high |
| 3 | **AI-use rules per assessment and declaration** | Every college is writing an AI policy now. Mirrors across portals, and the tutor obeys the rule. | S–M | High |
| 4 | **Integrity "talk it through"** | Replaces unreliable detector scores with a fair process. Strong with principals. | M | High |
| 5 | **KAI oversight report** | Guards against rubber-stamping. Gives IQAC a responsible-AI artefact. Reuses the audit log. | S–M | Medium–high |
| 6 | **Credit path planner and SWAYAM transfer** | The NEP-specific student benefit no global vendor offers. | M | High (India) |
| 7 | **No-crutch check** | Small build that puts the PNAS evidence into the product. | S | Medium |
| 8 | **My data and consent centre** | Deadline-driven (May 2027). Buyers will ask. | M | Medium |
| 9 | **Exam accommodations** | Inclusion and a UGC guideline. Clean three-portal mirror. | M | Medium |
| 10 | **Question paper scrutiny** | Completes the exam cycle for the HOD. | M | Medium |

## 7. Suggested build order

The order is by phase and dependency, not by date [Inference].

| Phase | Build | Why first | Demo at the end of the phase |
| --- | --- | --- | --- |
| **A. Trust in marks** | 1 Script audit → 2 Defensible marking → 5 Oversight report | 1 is the cheapest and creates the per-script records that 2 and 5 reuse. | Dr. Mallika fills marks with KAI → blind sample shows agreement → audit finds an unmarked answer → HOD sees "Marking quality" and signs. |
| **B. Fair AI use** | 3 AI-use rules → 4 Talk it through → 7 No-crutch check | 3 defines the rule that 4 enforces and that the tutor (7) obeys. | Teacher sets "Planning only" → Arjun's tutor declines to draft → a concern is resolved by a 10-minute conversation, with no detector score anywhere. |
| **C. Student pathways** | 6 Credit planner and SWAYAM transfer | Needs a decision on the student/HOD persona gap. | Arjun plans a minor → requests a SWAYAM credit → the HOD approves → the plan updates. |
| **D. Compliance pack** | 8 Data and consent → 9 Accommodations → 10 Paper scrutiny → 11 Grievance clock | Shared admin pieces (queues with clocks, consent flags). | "Show me my data" → correct an APAAR name → the admin queue shows the deadline. |

**Before building, decide:**

1. **Persona gap.** Arjun is in B.Tech CS, while the HOD is in Psychology. Features 3, 6 and 9 need a Psychology student persona, or a CS HOD view, to show the mirror.
2. **The "AI-writing indicator".** Agree to switch it off by default (feature 4).
3. **Which groups the fairness check may use** (feature 2), and the consent basis under DPDP. This needs the college's DPO input.
4. **Whether the college's own AI policy text** should be loaded as configuration, so KAI can cite it (features 3 and 4).

---

## 8. Sources

Dates are publication dates where known. Access date for all: 7 Dec 2026.

**Marking, accuracy, bias, attacks**
- LLM-assisted grading time and agreement (Mar 2026, preprint): https://arxiv.org/html/2603.13083
- GPT-4 on handwritten maths exams (LAK 2025): https://arxiv.org/abs/2411.05231
- Handwritten university maths, transcription errors (2026, preprint): https://arxiv.org/html/2605.19043
- CHiL(L)Grader, confidence routing (2026, preprint): https://arxiv.org/abs/2603.11957
- When can we trust LLM graders (2026, preprint): https://arxiv.org/abs/2603.29559
- Writing-style bias in LLM graders (Mar 2026, preprint): https://arxiv.org/html/2603.18765
- First-language bias, GPT-4o (Apr 2025): https://arxiv.org/abs/2504.21330
- LLM vs PEG subgroup bias (AIME-Con 2025): https://aclanthology.org/2025.aimecon-wip.9.pdf
- Hidden prompt injections in grading (Wharton GAIL, Apr 2026): https://gail.wharton.upenn.edu/research-and-insights/hidden-prompt-injections/
- Prompt injection against LLM graders (Jun 2026, preprint): https://arxiv.org/html/2606.03090
- Anthropic, how educators use Claude (Aug 2025): https://www.anthropic.com/research/anthropic-education-report-how-educators-use-claude

**Integrity and detection**
- Stanford HAI, detectors biased against non-native writers (2023): https://hai.stanford.edu/news/ai-detectors-biased-against-non-native-english-writers
- HEPI, catching the wrong students (20 Jul 2026): https://www.hepi.ac.uk/2026/07/20/catching-the-wrong-students-ai-detection-international-students-and-the-fairness-crisis-in-uk-universities/
- HEPI, detectors and the fairness gap (27 Aug 2026): https://www.hepi.ac.uk/2026/08/27/ai-detectors-and-the-fairness-gap-read-the-evidence-before-you-trust-the-score/
- Agentic browsers completing Canvas quizzes (CSU): https://tilt.colostate.edu/new-ai-browsers-can-complete-canvas-quizzes/
- McMaster on agentic AI: https://provost.mcmaster.ca/generative-artificial-intelligence-2/generative-ai-tools-an-overview/agentic-ai/
- AI Assessment Scale, revised (Dec 2024): https://arxiv.org/abs/2412.09029
- AI Assessment Scale, original and pilot (2024): https://arxiv.org/abs/2403.14692
- Oral assessment and AI (Queen's): https://www.queensu.ca/ctl/ai-mitigation-oral-assessments
- Sampled vivas (THE): https://www.timeshighereducation.com/node/735603
- Warwick, implementing vivas: https://warwick.ac.uk/fac/cross_fac/academy/funding/2023-24-int-projects/ai-in-maths/project-outputs/recommendations/implementing-oral-exams

**Early warning and student success**
- Difficult lessons on social prediction, Wisconsin DEWS: https://arxiv.org/pdf/2304.06205.pdf
- NBER w25036, unsuccessful nudges: https://www.nber.org/papers/w25036
- Georgia State course chatbot RCT: https://edworkingpapers.com/sites/default/files/ai24-564_v2.pdf
- AERA Open, bias in success prediction (Jul 2024): https://www.aera.net/Newsroom/Inside-the-Black-Box-Detecting-and-Mitigating-Algorithmic-Bias-Across-Racialized-Groups-in-College-Student-Success-Prediction

**Tutoring**
- Harvard AI tutor RCT, *Scientific Reports* (3 Jun 2025): https://pmc.ncbi.nlm.nih.gov/articles/PMC12179260/
- World Bank, Nigeria (2025): https://openknowledge.worldbank.org/entities/publication/15e1ff08-15ae-4f7a-b2a8-d146e6c113ee/full
- PNAS, AI without guardrails can harm learning (2025): https://ideas.repec.org/a/nas/journl/v122y2025pe2422633122.html
- Tutor CoPilot RCT (J-PAL): https://www.povertyactionlab.org/evaluation/human-ai-cooperation-improve-tutoring-united-states
- IZA, contrasting results: https://docs.iza.org/dp19025.pdf

**Competitors**
- Canvas IgniteAI, April 2026 showcase: https://www.instructure.com/resources/blog/what-we-shared-april-2026-new-next-showcase
- IgniteAI Agent: https://community.instructure.com/en/discussion/664514/feature-overview-igniteai-agent-for-canvas
- D2L Fusion 2026: https://www.d2l.com/en-apac/whats-new-from-fusion-2026/
- D2L Lumi features (2025): https://www.d2l.com/newsroom/d2l_advances_breakthrough_personalized_learning_with_new_ai_features/
- Blackboard 2026 release notes: https://help.anthology.com/blackboard/administrator/en/whats-new/2026-archived-release-notes.html
- Ellucian Student launch (Apr 2026): https://www.ellucian.com/newsroom/ellucian-student-arrives-unified-ai-platform-built-future-higher-education
- Gradescope answer groups: https://guides.gradescope.com/hc/en-us/articles/24838908062093
- Turnitin Clarity (Jul 2025): https://in.turnitin.com/press/turnitin-delivers-turnitin-clarity
- QMUL on Clarity: https://www.qmul.ac.uk/technology-enhanced-learning-team/telt-magazine/items/exploring-turnitin-clarity-rethinking-academic-writing-in-the-age-of-ai.html
- Coursera academic integrity suite: https://blog.coursera.org/coursera-launches-academic-integrity-features-to-help-universities-verify-learning-in-an-age-of-ai-assisted-cheating
- Coursera AI innovations: https://blog.coursera.org/new-ai-powered-innovations-on-coursera
- Khan Academy and Google, back to school (Aug 2026): https://blog.google/products-and-platforms/products/education/khan-academy-back-to-school/
- Microsoft EDU, ISTE 2026: https://techcommunity.microsoft.com/blog/educationblog/what%E2%80%99s-new-in-microsoft-edu---23-new-features-for-iste-2026/4516294
- Google, AI learning era (3 Nov 2026): https://blog.google/products-and-platforms/products/education/ai-learning-era-2026/
- Gemini for higher education: https://blog.google/products-and-platforms/products/education/gemini-education-higher-ed/
- Claude for Education (Apr 2025): https://www.anthropic.com/news/introducing-claude-for-education
- Advancing Claude for Education (Jul 2025): https://www.anthropic.com/news/advancing-claude-for-education
- MasterSoft college ERP: https://iitms.co.in/college-erp
- Creatrix Campus (G2): https://www.g2.com/products/creatrix-campus/discuss

**India: regulation and context**
- CBSE OSM FAQ (18 May 2026): https://www.cbse.gov.in/cbsenew/documents/FAQ-OSM_18052026.pdf
- CBSE "AI was not used" (17 May 2026): https://www.businesstoday.in/india/story/ai-was-not-used-cbse-defends-digital-marking-amid-class-12-result-row-531878-2026-05-17
- CBSE re-evaluation scale, fee cut: https://news.careers360.com/cbse-on-screen-marking-osm-class-12-results-re-evaluation-fee-reduced/amp
- Newslaundry on OSM problems (29 May 2026): https://www.newslaundry.com/amp/story/2026%2F05%2F29%2Fwrong-sheets-missing-pages-no-response-the-cost-of-cbses-rushed-marking-overhaul
- Mumbai University revaluation (Mar 2025): https://www.magzter.com/hi/stories/newspaper/Hindustan-Times-Navi-Mumbai/POST-REVIEW-MARKS-OF-10K-MU-STUDENTS-CHANGED
- Vidhi, AI in PhD research (1 Dec 2026): https://vidhilegalpolicy.in/?p=35401
- VTU 20% AI content rule: https://www.deccanherald.com/amp/story/india%2Fkarnataka%2Fvisvesvaraya-technological-university-to-allow-up-to-20-ai-generated-content-in-research-3854777
- NAAC validity extension notice (5 Dec 2025): https://www.caluniv.ac.in/IQAC-INRF/files/validity_ext_notice.pdf
- NAAC binary and MBGL (Careers360): https://news.careers360.com/naac-accreditation-reforms-binary-multi-level-two-stage-implementation-universities-education-ministry-radhakrishnan-committee-report/amp
- DPDP Rules 2025 (PIB, Nov 2025): https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/nov/doc20251117695301.pdf
- DPDP Rules, Bar & Bench: https://www.barandbench.com/view-point/meity-notifies-final-digital-personal-data-protection-rules-2025
- DPDP and children's data (ORF): https://www.orfonline.org/expert-speak/dpdp-rules-and-the-future-of-child-data-safety
- UGC NAD-ABC upload notice: https://cdn.digilocker.gov.in/nad/assets/circulars/Public_notice_and_Advisory_UGC.pdf
- APAAR status (PIB, Jul 2026): https://static.pib.gov.in/WriteReadData/specificdocs/documents/2026/jul/doc202675912501.pdf
- SWAYAM 40% (MoE): https://education.gov.in/node/21863
- SWAYAM eligibility letter (2025): https://aud.delhi.gov.in/sites/default/files/2025-07/attachment-1_ugc_letter_for_swaym_moocs.pdf
- SWAYAM credit transfer uptake: https://news.careers360.com/swayam-nptel-portal-ugc-online-mooc-course-university-credit-transfer-coursera-udemy-few-takers-nta-naac-du-manav-rachna-higher-ed/amp
- UGC draft multiple entry and exit (2025): https://news.careers360.com/ugc-draft-multiple-entry-exit-guidelines-ug-pg-students-abc-apaar-id-fyup-courses-nep-naac-universities-credits-degree-learning/amp
- UGC grievance regulations 2023: https://thc.nic.in/Central%20Governmental%20Regulations/University%20Grant%20Commission%20(Redressal%20of%20Grievances%20of%20Students)%20Regulations,%202023.pdf
- UGC accessibility guidelines (Careers360): https://news.careers360.com/ugc-asks-colleges-universities-implement-accessibility-guidelines-facilitate-pwd-students/amp
- UGC extra time with scribe: https://swarajyamag.com/amp/story/insta/differently-abled-to-get-minimum-one-hour-extra-time-even-with-scribe-ugcs-new-higher-education-guidelines
- AICTE Year of AI 2025: https://news.careers360.com/aicte-declares-2025-year-of-artificial-intelligence-ai-courses-labs-career-counselling-jobs-on-cards
- FICCI-EY HEI AI policies (Oct 2025): https://news.careers360.com/ai-tools-students-report-curriculum-design-over-60-per-cent-higher-education-institutions-permitting-use-artificial-intelligence
- MJPRU AI policy (Sep 2026): https://mjpru.ac.in/pdf/2026/MJPRUAIPolicy08092026.pdf
