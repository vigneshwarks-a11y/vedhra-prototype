# KAI for Students — Agent Spec

**Product:** Vedhra · Student portal
**Status:** Draft v1 · 2 Dec 2026
**Scope:** Every student screen and flow. Turns KAI from a set of Q&A answers and step-by-step "with KAI" pages into one agent that **answers**, **acts** and **watches**, inside one chat.

---

## 1. Summary

Today KAI has good pieces, but they are spread across five separate surfaces. Outside the campus chat it mostly answers questions and then sends the student to another page.

This spec defines:

1. **One KAI, everywhere.** The same chat, opened from any screen, already knowing which screen and item the student is looking at.
2. **Three jobs:** Answer (the student's records, campus info and general knowledge), Act (do the task in chat, with the right level of confirmation), Watch (follow up on its own).
3. **One KAI line per screen.** A single "KAI noticed" line and a few question chips replace the four overlapping KAI components on each screen.
4. **A per-screen catalogue** of what students actually ask, what KAI does and what it keeps an eye on (§9).

---

## 2. Review of the current build

Sources reviewed: `src/` (the standalone `standalone/vedhra-student-portal.html` is a bundle of it).

### 2.1 What exists

| Piece | Where | Notes |
|---|---|---|
| Ask KAI panel, per-module answers | `src/layout/AskKaiPanel.tsx`, `src/layout/askKai/moduleAnswers.sample.ts` | 25 student modules, with sources, suggested questions and insights. Good grounding and tone. |
| Student fallback answers | `src/layout/askKai/studentAnswers.sample.ts` | Keyword routing. Blocks graded work, other students' data and question papers. |
| Agent layer ("do things") | `src/layout/askKai/agent.ts` | Plans and previews with Confirm. For students it only handles `remind`, `book` (hard-coded) and `plan`. |
| "___ with KAI" pages | `src/data/kaiTasks.sample.ts`, `src/screens/shared/kaiTask/*`, route `/student/kai/:task` | 17 tasks. Every one uses the same 4-step flow: Noticed → Pick → Drafts → Confirm. |
| Campus chat agent | `src/screens/student/campus/chat/*`, route `/student/kai/campus` | Clubs, rooms, events, sports. **The only real agent:** books, moves, cancels, invites, RSVPs, fills teams, with live cards. |
| Learning tools | `src/screens/student/kai/StudentBuilders.tsx`, `learn/*` | Practice quiz, flashcards, summary, practice paper, tutor, study plan. |
| Screen-level KAI UI | `KaiNote`, `AiStrip`, `KaiPromptBar`, `KaiTaskButton`, `KaiTaskPanel` | Several used on the same screen (Mess uses 4). |

### 2.2 Gaps

| # | Gap | Effect on students |
|---|---|---|
| G1 | **KAI is split across 5 surfaces:** Ask KAI panel, `/student/kai/:task` pages, campus chat, ⌘K bar, and notes on the screens themselves | Students can't tell where to ask. The same suggestion appears in up to 3 places. |
| G2 | **Outside campus chat, KAI only answers.** Every "do it" request becomes a link or a 4-step flow. | "Keep my dinner, I'll be late" can't be done. Neither can "split my fee". |
| G3 | **No general knowledge.** The fallback is "KAI didn't find a direct answer…". | "What is normalization?", "Write a leave letter", "CGPA to %" all fail. |
| G4 | **Regex routing with hard-coded results.** `studentStep()` always holds "Library discussion room 2, Fri 27 Nov". | The action doesn't match what the student asked for. |
| G5 | **No watching or follow-up.** | No "tell me when my fan is fixed", "ping me if biryani is on", "remind me before the fee is due". |
| G6 | **Screens with no KAI:** Home learning row, Course index, Course home, My Learning, Recommended next steps, Placements → Applications / Cycles / Opportunities / Requirements, Timetable "Goal today" | No help exactly where students look first. |
| G7 | **The same 4-step flow for every task** | Too heavy for one-tap jobs (RSVP, mess-off); too rigid for conversations. |
| G8 | **Sample "today" doesn't match:** `SAMPLE_NOW` = Tue 24 Nov; Mess header says Wed 25 Nov; campus chat uses Wed 2 Dec ("closed yesterday") | Demos show dates in the past and contradict each other. |
| G9 | **Standalone HTML is older than `src`** (Club Activity and campus chat changed after the build) | The shared file doesn't match the code. |

---

## 3. Principles

1. **Chat first, pages second.** Any job a student can do on a page, they can do by asking KAI. Pages remain for browsing.
2. **One agent, many contexts.** KAI always knows the current screen and the selected item (course, booking, request), and uses it without being told.
3. **Answer → Act → Watch.** Every reply either answers, offers the next action, or offers to keep watching, and often all three.
4. **Show, don't send to another page.** Results come back as cards in the chat, not as links elsewhere.
5. **Student is in control.** Nothing that messages a person, spends money, or can't be undone happens without Confirm.
6. **Honest about sources.** Every answer says where it came from. General knowledge is labelled.
7. **Short by default.** One-line answer first, details on tap.

---

## 4. Interaction model

### 4.1 Surfaces (after cleanup)

| Surface | Purpose | Replaces |
|---|---|---|
| **KAI chat** (side panel; expands to full screen) | The one place to ask, act and get follow-ups | Ask KAI panel, `/student/kai/:task` pages, campus chat |
| **KAI line** (one per screen, at the top) | One thing KAI noticed + one action button + 3–4 question chips | `KaiNote`, `AiStrip`, `KaiPromptBar`, `KaiTaskButton` |
| **⌘K bar** | Type anything; Enter opens the KAI chat with the text | ⌘K search (keeps search results above the "Ask KAI" row) |
| **"Ask KAI about this"** on items (a course, booking, request, drive) | Opens the chat with that item already in context | Per-item KAI buttons |
| **Notifications** | Messages from things KAI is watching; tapping one opens the chat at that message | — |

**KAI line format**

```
✦ Your night-out is Saturday, so you'll miss dinner.  [Mark mess-off]
  What's for dinner?   Keep my plate, I'll be late   Report a problem
```

Rules: at most one notice line. Hide it when nothing is relevant. Never repeat the same notice in a card lower on the page.

### 4.2 Threads

- One continuous KAI thread per student, with **topic chips** to filter it (All · Academics · Career · Campus · Money · Requests).
- Opening KAI from a screen scrolls to the end and shows a **context chip**, e.g. `Mess · Today`, which the student can remove.
- Cards stay live: when a booking or request changes, the card in the thread updates in place, and KAI posts a short message.

### 4.3 Reply anatomy

1. **Answer line:** a direct sentence ("Dinner is 19:30 to 21:30: rajma, jeera rice, roti, gulab jamun.")
2. **Card(s), when there's something to act on or look at**
3. **Source line:** `From Mess 2 menu · updated 07:30` or `General answer, not from your records`
4. **Next steps:** at most 3 chips

### 4.4 Confirmation levels

| Level | When | UI |
|---|---|---|
| **L0 — Just do it** | Read-only, or private to the student and easy to undo: RSVP, reminder, add to calendar, rate a meal, save a draft | Done straight away + Undo for 10 s |
| **L1 — One-tap confirm** | Changes a shared resource on the student's own behalf: book an open room or court, mess-off, late plate, join a session | Card with **Confirm** |
| **L2 — Review & send** | Messages another person or office, submits an application or request, requests faculty approval | Editable draft card, **Send** / **Edit** |
| **L3 — Explicit, with a summary** | Money, anything that can't be undone, or anything affecting academic records: pay a fee, withdraw an application, accept an offer, cancel a fee plan | Summary card with what will happen + **Confirm**; payment goes through the normal payment screen |
| **Never** | Delete records, change marks, write graded work, act for another student | Explain why + offer what KAI can do |

Every L1–L3 action is written to the student's **AI use log** (Settings → KAI), recording the action, time and screen.

### 4.5 When KAI posts first (watch messages)

- Only for things the student owns or opted into.
- Grouped: at most one KAI message per 30 minutes unless urgent. Urgent means: starts in 15 minutes, a deadline today, or a payment/eligibility risk.
- Quiet hours 23:00–07:00 (student can change), except safety and hostel emergency notices.
- Each watch message has **Stop watching this**.

---

## 5. Answer layer

### 5.1 Where answers come from, in order

1. **The student's own records:** courses, attendance, timetable, marks that have been released, fees, requests, bookings, hostel, mess account, applications.
2. **Published campus information:** lecturer material, notices, menus, policies, event and club listings, facility slots, placement drives.
3. **Campus FAQ:** library hours, bus timings, medical room, Wi-Fi policy, how to get a document, offices and contacts.
4. **General knowledge:** concepts, how-to questions, writing help, maths and conversions, career advice.

For academic topics, KAI answers from the lecturer's material first, adds general explanation where it helps, and labels which part is which:

> **From your DBMS notes (Unit 3, p. 14):** 3NF removes transitive dependencies…
> **General answer:** A quick way to check is…

### 5.2 General questions — must answer

| Type | Examples |
|---|---|
| Concepts | "Explain recursion with an example", "What's the difference between TCP and UDP?" |
| How-to | "How do I write a leave letter to my HoD?", "How do I cite an IEEE paper?" |
| Maths / conversion | "Convert 8.2 CGPA to percentage" (uses the university's formula if published, otherwise says it's using the common one), "What do I need in the end-sem to get an A?" |
| Writing help | Emails, applications, SOPs, cover letters (drafts that the student edits) |
| Career | "What does an SDE-1 interview look like?", "Is DSA or projects more important?" |
| Campus life | "Where's the medical room?", "Last bus to Majestic?", "How do I get a bonafide certificate?" |
| About KAI | "What can you do?", "What can you see about me?" |

### 5.3 Labels and honesty

- `From your records` · `From <source>, updated <time>` · `General answer, not from your records` · `I couldn't find this, so I won't guess`
- When records and policy conflict, KAI says so and shows both.
- Unknown campus facts → "I don't have that. The <office> knows; want me to ask them?" (L2 draft)

### 5.4 Still blocked (keep the current guardrails)

- Writing graded work (assignments, code, reports, survey answers). KAI offers to explain, check against the rubric, or quiz instead.
- Other students' marks, attendance or contacts.
- Question papers or answer keys; marks that haven't been released.
- Changing marks; deleting anything.
- Medical diagnosis. Health questions → general information + medical room / helpline.

---

## 6. Act layer

### 6.1 Action definition

Each action is declared once and can be used from chat, from the KAI line, and from item buttons.

```ts
type KaiAction = {
  id: string;                 // 'mess.latePlate'
  module: Module;             // 'mess'
  intent: string[];           // examples used by the intent router, not regex
  slots: Slot[];              // meal, date, reason…  (KAI asks only for missing ones)
  level: 'L0' | 'L1' | 'L2' | 'L3';
  preview: (s) => Card;       // what will happen
  run: (s) => Result;         // calls the service
  undo?: (r) => void;
  watch?: WatchSpec;          // offered after success
  log: (s) => string;         // AI use log line
};
```

### 6.2 Filling in missing details

- Use what's already known (current screen, timetable, records) before asking.
- Ask for missing details **in one card** using chips (date chips, meal chips, people chips), not one question at a time.
- Sensible defaults are pre-selected and the card says why ("Tonight — you said you'll be late").

### 6.3 Failures

| Case | KAI response |
|---|---|
| Not allowed (rule, quota, deadline passed) | Say which rule + the nearest option ("Late-plate cutoff was 19:00. The night canteen is open until 23:00.") |
| Full / clash | Alternatives card (next slot, similar option, notify me) |
| Service down | "I couldn't reach <system>. I've saved this and will try again in 10 minutes." (watch) |
| Unclear | One clarifying question with chips |

---

## 7. Watch layer

```ts
type WatchSpec = {
  id: string;                  // 'hostel.ticket'
  trigger: 'status' | 'time' | 'match' | 'threshold';
  target: string;              // ticket id, menu item, slot, %
  message: (event) => string;  // "Your fan K42-IS-044 is fixed ✓"
  expires?: string;            // auto-stop
};
```

Kinds of watch:
- **Status:** a request, application, booking approval, recheck, or scholarship changes
- **Time:** "starts in 15 min", "due in 3 days", "sign-ups close tomorrow"
- **Match:** "biryani on the menu", "a new remote ML internship", "a basketball slot opens"
- **Threshold:** attendance about to drop below 75%, mess-off days running out, profile completeness

The student can see and stop all of them under **"What KAI is watching"** in the chat menu and in Settings → KAI.

---

## 8. Card library

| Card | Fields | Actions |
|---|---|---|
| Answer card | Text, source, updated time | Follow-up chips |
| Options card | 2–4 choices, each with a reason; KAI's suggestions pre-ticked | Continue |
| Slot picker | Time chips with free/busy shown per person | Pick |
| People chips | Name + status (✓ / pending / declined) | Add / remove |
| Booking card | Place, time range, people, status | Extend · Move · Cancel · Calendar |
| Request card | ID, type, status timeline, office, next step | Add info · Chase · Close |
| Draft card | To, subject, body (editable), "not sent" badge | Send · Edit |
| Application card | Org, role, status timeline, deadline | View · Withdraw (L3) |
| Event / session card | Title, time, place, going count | RSVP · Volunteer · Calendar |
| Menu card | Meal, time, items, veg/Jain markers, special | Rate · Late plate · Mess-off |
| Money card | Amount, due date, breakdown, plan | Pay (L3) · Instalments · Remind |
| Progress card | Metric, trend, what's driving it | Practise · Plan |
| Summary card ("my week") | Classes, deadlines, bookings, events, requests | Open item |
| Alternatives card | Why the original failed + 2–3 options | Pick · Notify me |
| Watch card | What KAI is watching, until when | Stop |

---

## 9. Per-screen catalogue

Each screen lists: **KAI line** (example), **Chips**, **Students ask**, **KAI does** (with level), **KAI watches**, **Notes**.

---

### 9.1 Home

- **KAI line:** "OS quiz closes tonight and you're free 19:00–20:00. [Add study block]"
- **Chips:** What's my day? · What did I miss? · What's due this week?
- **Students ask:** "What should I do first today?", "Any changes to my classes?", "What happened while I was on leave?", "What's due this week?"
- **KAI does:** Plan the day into free slots (L0), add study blocks (L0), RSVP / mark mess-off / book from the brief (L1)
- **KAI watches:** Morning brief at 07:30 (classes, deadlines, changes, bookings); evening wrap-up (optional)
- **Notes:** The Home learning row (`LearningRow.tsx`) gets an "Ask KAI about this" button on each course (fixes G6).

### 9.2 My Courses / Course (home, resources, sessions, assignments, quizzes, forum, grades)

- **KAI line:** "Unit 3 notes were added yesterday. You haven't opened them. [Summarise in 1 page]"
- **Chips:** Explain a topic · What did we cover last class? · Make a practice quiz · Where's the lab sheet?
- **Students ask:** "Explain B-trees simply", "What did Dr. Iyer cover on Tuesday?", "Where are the Unit 2 slides?", "When is Assignment 2 due?", "Is my draft OK against the rubric?", "Summarise this PDF"
- **KAI does:** Explain from course material + general knowledge (L0), summary / flashcards / practice quiz / practice paper (L0), check a draft against the rubric (L0 — feedback only, never rewrites it), draft a forum post or a message to the lecturer (L2), add the deadline to the study plan (L0)
- **KAI watches:** New uploads, announcements, deadlines changing, forum replies to the student's post
- **Notes:** Add KAI to Course index, Course home and My Learning (G6). Graded-work guardrail applies.

### 9.3 Attendance

- **KAI line:** "Computer Networks is at 76%. Missing Friday takes it to 73%. [See what-if]"
- **Chips:** Can I skip Friday? · Which subjects are at risk? · Apply for leave · Duty leave for the debate
- **Students ask:** "How many classes can I miss in OS?", "Why was I marked absent on Monday?", "Do medical leaves count?", "Apply duty leave for the hackathon"
- **KAI does:** What-if calculator (L0), apply for leave / duty leave with the letter attached (L2), dispute a wrong mark to the lecturer with the date and session (L2)
- **KAI watches:** Any subject within one class of the 75% line; leave approval; wrong-mark correction
- **Notes:** Uses the university's attendance rule; shows the rule when it answers.

### 9.4 Timetable

- **KAI line:** "Thursday's DBMS lab moved to Lab 4. [Update calendar]"
- **Chips:** Where's my next class? · When am I free this week? · Is anything cancelled? · Sync to my calendar
- **Students ask:** "Where is my next class?", "Is OS cancelled today?", "When are my team and I all free?", "Make-up class timing?"
- **KAI does:** Find common free time with teammates (L0), add study blocks / personal events (L0), sync to Google/Apple calendar (L1)
- **KAI watches:** Room changes, cancellations, make-up classes, clashes with bookings or events
- **Notes:** "Goal today" panel (`GoalToday.tsx`) gets KAI chips (G6).

### 9.5 My Faculty

- **KAI line:** "Dr. Iyer's office hour is tomorrow 15:00. You had a B-tree question. [Book 15 min]"
- **Chips:** Office hours this week · Message a lecturer · Who's my mentor?
- **Students ask:** "When are Prof. Desai's office hours?", "Who teaches DBMS lab?", "How do I contact my mentor?", "Write a polite email asking for an extension"
- **KAI does:** Book an office hour (L1), draft a message (L2), find the right person for a topic (L0)
- **KAI watches:** Replies, office-hour changes, mentor meeting reminders
- **Notes:** Never shares a lecturer's personal phone number; uses official channels.

### 9.6 Exams

- **KAI line:** "Data Structures mid-sem is Mon 09:30, Hall B, seat 42. [Revision plan]"
- **Chips:** When and where is my next exam? · What's on the syllabus? · Make a practice paper · Plan my revision
- **Students ask:** "Which hall is my OS exam in?", "What topics come for the mid-sem?", "Is a calculator allowed?", "Can I get a hall ticket?", "I'm sick on exam day — what do I do?"
- **KAI does:** Revision plan into free slots (L0), practice paper (L0), download hall ticket (L0), make-up exam request with the medical certificate (L2)
- **KAI watches:** Seating plan released, timetable changes, hall ticket ready, make-up exam decisions
- **Notes:** Never guesses question papers.

### 9.7 Results

- **KAI line:** "OS Quiz 3 results are out: 5/10. The recheck window closes Mon. [Explain my marks]"
- **Chips:** Explain my marks · What CGPA do I need for 8.5? · Request a recheck
- **Students ask:** "Why did I get a B in OS?", "Where did I lose marks?", "What do I need in the end-sem for an A?", "Convert my CGPA to %"
- **KAI does:** Explain marks against the rubric (L0), what-if / target calculator (L0), recheck request (L2), ask the lecturer (L2), practice set on weak topics (L0)
- **KAI watches:** Results released, recheck outcome, CGPA updated
- **Notes:** Only released marks. Never changes marks.

### 9.8 My Progress

- **KAI line:** "Deadlocks are your weakest topic in 3 quizzes. [20-minute practice]"
- **Chips:** Where am I weak? · Am I improving? · Make a plan for this week
- **Students ask:** "Which subject should I focus on?", "How am I doing compared to last month?"
- **KAI does:** Turn weak topics into a practice plan (L0), set goals (L0)
- **KAI watches:** Weekly progress note (Sunday evening); goals at risk
- **Notes:** Compares the student only with their own past — never with classmates.

### 9.9 Research

- **KAI line:** "Dr. Rao's NLP lab is taking 2 RAs this term. [See requirements]"
- **Chips:** Who works on my interests? · How do I get a research role? · Draft an email to a professor
- **Students ask:** "Which professor works on computer vision?", "How do I write to a professor for a project?", "Any paid RA roles?"
- **KAI does:** Match faculty to interests (L0), draft the outreach email (L2), apply (L2)
- **KAI watches:** New openings in the student's areas, replies

### 9.10 Career Prep

- **KAI line:** "Your résumé lists no numbers for the payments app. [Fix with KAI]"
- **Chips:** Review my résumé · Mock interview · Prep plan for SDE roles
- **Students ask:** "Is my résumé good?", "Give me a mock HR interview", "What should I learn for data roles?", "Tailor my résumé for this job"
- **KAI does:** Résumé review and tailoring (from the verified record only — never invents) (L0), mock interview in chat (L0), skill plan (L0)
- **KAI watches:** Skill gaps for the student's target roles; résumé not updated in 60 days

### 9.11 Internships

- **KAI line:** "PhonePe closes in 3 days and you're eligible. [Prepare application]"
- **Chips:** Internships for me · Am I eligible? · Upload proof · Tailor my résumé
- **Students ask:** "Any remote ML internships?", "Is this paid?", "How many credits do I need from an internship?", "Submit my internship certificate"
- **KAI does:** Match (L0), prepare the application — student checks and submits (L2), upload proof and check duration against the rule (L2)
- **KAI watches:** Deadlines, new matches, application status, proof approval

### 9.12 Placements (overview, drives, applications, interviews, offers, requirements, cycles)

- **KAI line:** "Google's drive registration closes tomorrow 17:00. You meet the 7.5 CGPA cut-off. [Register]"
- **Chips:** Drives next week · Am I eligible for ___? · Prepare for my interview · Compare my offers
- **Students ask:** "Which companies come next week?", "Can I sit for Amazon if I already have an offer?", "What rounds does Microsoft have?", "Compare my two offers"
- **KAI does:** Register for a drive (L2), interview prep plan + mock (L0), compare offers side by side with the tier rule — KAI doesn't choose (L0), accept or decline an offer (L3), upload documents (L2)
- **KAI watches:** Shortlists, interview slots, document deadlines, offer-acceptance rules
- **Notes:** Add KAI to Applications, Cycles, Opportunities and Requirements (G6).

### 9.13 Startups & Alumni

- **KAI line:** "2 alumni founders work in fintech, like your payments app. [Draft intro]"
- **Chips:** Alumni in my area · How do I get incubation? · Plan my startup
- **Students ask:** "Who built a startup in edtech?", "How do I apply to the incubator?", "Is there seed funding?"
- **KAI does:** Startup plan (L0), intro message to an alumnus (L2), incubation application (L2)
- **KAI watches:** Demo days, funding calls, alumni replies

### 9.14 Hostel

- **KAI line:** "Water is off Sat 10:00–13:00 in Block C."
- **Chips:** Report a problem · Request a night-out · Guest rules · Who's the warden?
- **Students ask:** "When is the water back?", "My fan is making noise", "Can my parents stay overnight?", "Is my night-out approved?", "I want to change rooms", "Curfew time?", "Laundry timings?"
- **KAI does:** Report an issue with photo, room and best visit time (L2), night-out / leave request (L2), guest registration (L2), room-change request (L2)
- **KAI watches:** Ticket updates ("fixed ✓"), night-out approval, hostel notices, curfew reminder when a night-out ends late
- **Notes:** Safety notices bypass quiet hours. The approved night-out feeds the Mess suggestion.

### 9.15 Mess

- **KAI line:** "Your night-out is Saturday, so you'll miss dinner. [Mark mess-off · saves ₹40]"
- **Chips:** What's for dinner? · Keep my plate, I'll be late · Report a problem · Rate today's food
- **Students ask:**
  - *What's on:* "What's for lunch?", "Is there paneer tonight?", "Is the mess open now?", "Is it crowded right now?", "Is there a Jain / no-onion option?", "What's the Sunday special?"
  - *Late or away:* "I'll be late for dinner, keep my plate", "I'm sick, can I get a packed meal?", "Mess-off this weekend", "Guest meal for my parents on Sunday"
  - *Problems:* "There was a hair in my rice", "Dal ran out at 20:30", "The plates are dirty", "The water cooler isn't working"
  - *Opinion:* "Rate today's lunch", "Can we get dosa on Fridays?"
  - *Account:* "How many mess-off days do I have left?", "What's my rebate?", "Switch me to the non-veg plan"
- **KAI does:**

  | Action | Level | Rule shown |
  |---|---|---|
  | Late plate (keep my meal) | L1 | Request by 19:00 for dinner, 13:00 for lunch; collect within 60 min after closing |
  | Packed meal (sick / exam) | L1 | Collect from the counter or have a roommate collect it |
  | Mess-off | L1 | At least 24 h before; 6 days a month |
  | Guest meal pass | L3 (charged) | Charged to the mess account |
  | Report a food problem (photo, meal, time) | L2 | Goes to the mess committee; same day for hygiene |
  | Rate a meal | L0 | Anonymous |
  | Suggest a dish / vote | L0 | Committee reviews monthly |
  | Change diet or plan | L2 | From the next billing cycle |

- **KAI watches:** Menu matches ("biryani is on Friday"), mess-off suggestions from approved night-outs/leave, complaint resolution, mess-off days running low, menu changes
- **Notes:** Diet preferences are fine to store. Allergies are handled carefully: answer the question, flag dishes, and suggest telling the mess office. Never claim a dish is allergen-free unless the menu says so.

### 9.16 Campus Services (IT, library, transport, ID card, certificates, medical)

- **KAI line:** "Your bonafide certificate is ready to collect at the admin office, 10:00–16:00."
- **Chips:** Wi-Fi isn't working · Get a certificate · Library hours · Bus timings
- **Students ask:** "Wi-Fi keeps dropping in C-wing", "How do I get a bonafide certificate?", "Lost my ID card", "Last bus to the city?", "Is the library open on Sunday?", "Where's the medical room?"
- **KAI does:** Raise an IT request (L2), apply for a certificate / ID card / bus pass (L2), renew library books (L1), campus FAQ answers (L0)
- **KAI watches:** Request status, "ready to collect", library due dates

### 9.17 Events

- **KAI line:** "AI workshop tonight 18:00, fits your free time. [RSVP]"
- **Chips:** What's on this weekend? · Events on AI · My RSVPs
- **Students ask:** "Anything fun this weekend?", "Any hackathons this month?", "Do I get duty leave for this?"
- **KAI does:** RSVP (L0), volunteer (L2), add to calendar (L0), duty-leave request if the event allows it (L2)
- **KAI watches:** New events matching interests, venue or time changes, "starts in 1 hour"

### 9.18 Club Activity

- **KAI line:** "DS Club has invited you to an interview, Thu 17:30. [Accept]"
- **Chips:** Which club fits me? · What's happening in my clubs? · My tasks
- **Students ask:** "Which clubs meet when I'm free?", "What's on in my clubs this week?", "How do I become a coordinator?"
- **KAI does:** Apply (L2), RSVP (L0), take on a task (L1), propose an event + venue (L2), withdraw (L3)
- **KAI watches:** Application stages, announcements, task due dates
- **Notes:** Already built in campus chat — keep it, move it into the one chat.

### 9.19 Sports

- **KAI line:** "Badminton Club plays Thu 17:00 and you're free — no booking needed. [Join]"
- **Chips:** Play tonight · Need a partner · Tournaments · Borrow equipment
- **Students ask:** "Badminton tonight?", "Need a 4th for doubles", "When are cricket trials?", "Can I borrow a racket?", "How many runs this month?"
- **KAI does:** Join a session (L1), find players (L2), register a team (L2), borrow equipment (L1)
- **KAI watches:** Open slots, trials, streaks, tournament deadlines
- **Notes:** Don't suggest booking a court that clashes with the club's own session.

### 9.20 Facility Booking

- **KAI line:** "Room 204 is free 12:00–14:00, when all 4 of your team are free. [Book]"
- **Chips:** Room for my team · Book a court · My bookings
- **Students ask:** "A room for 4 at noon?", "Extend my booking", "Book this every Tuesday", "Is the seminar hall free Monday?"
- **KAI does:** Book (L1), extend / move (L1), cancel (L1), recurring booking (L1), faculty-approval request (L2)
- **KAI watches:** Approval decisions, "starts in 15 min", slots opening up
- **Notes:** Always show the full time range. Use one name per room ("Student meeting room (204)").

### 9.21 Fee Payment

- **KAI line:** "₹34,200 is due 15 Dec. Ask for instalments by 30 Nov to avoid a late fee. [Split it]"
- **Chips:** Why ₹34,200? · Pay in instalments · Scholarship status · Download receipt
- **Students ask:** "What does this fee include?", "Can I pay later?", "Is my scholarship applied?", "I paid but it shows pending", "Need a receipt for an education loan"
- **KAI does:** Explain the breakdown (L0), set up instalments (L3), start payment — goes to the payment screen (L3), send documents to Finance (L2), download receipt / fee letter (L0), raise a payment dispute with the transaction ID (L2)
- **KAI watches:** Due dates (7 days and 1 day before), scholarship decisions, payment reconciliation

### 9.22 Feedback & Surveys

- **KAI line:** "Hostel and mess survey closes Sunday (3 min)."
- **Chips:** What's pending? · Who sees my answers? · Did my feedback change anything?
- **Students ask:** "Is this anonymous?", "Which surveys are due?", "What changed last term?"
- **KAI does:** Remind (L0), open the survey (L0). **Never fills in answers.**
- **KAI watches:** Closing dates; "your feedback led to…" outcomes

### 9.23 Service & Support

- **KAI line:** "SR-3102 has been waiting on you for 2 days. Finance needs your income certificate. [Send it]"
- **Chips:** Where's my request? · Raise a request · Chase a delayed request
- **Students ask:** "Who handles transcript requests?", "My request has been open for a week", "Close my Wi-Fi ticket, it's fixed"
- **KAI does:** Route a request to the right office (L2), add information (L2), chase it (L2), close it (L1)
- **KAI watches:** Replies, overdue requests (past the agreed response time), closures

### 9.24 Settings → KAI / Profile

- **Chips:** What can KAI see about me? · What is KAI watching? · My AI use log
- **KAI does:** Turn data sources on or off (L1), stop watches (L0), set quiet hours (L0), update profile fields (L1)

### 9.25 Asked from any screen

General knowledge, study help, writing help, conversions, campus FAQ, "what can you do?", "what's my week?" — see §5.2.

---

## 10. Example conversations across screens

**Night-out → mess → hostel**
> **Student:** I'm going home Friday to Sunday
> **KAI:** I'll request leave from the hostel (Fri 17:00 to Sun 20:00) and mark mess-off for 6 meals, which saves ₹240. *[Leave draft · Send]* *[Mess-off · Confirm]*
> *(later)* **KAI:** Leave approved ✓ Mess-off is set. Your DBMS lab on Friday ends at 16:00, so you have time to leave.

**Late dinner**
> **Student:** I'll be late for dinner, lab runs till 21:00
> **KAI:** Dinner closes at 21:30, so I'll keep a plate for you: rajma, rice, 2 roti. Collect by 22:30. *[Confirm]*
> **Student:** Confirm
> **KAI:** Done ✓ I'll remind you at 21:15.

**Food problem**
> **Student:** found a hair in my dal 😑
> **KAI:** Sorry about that. I'll report it to the mess committee. *[Draft: Mess 2 · lunch · today 13:10 · hair in dal · photo (add)]* *[Send]*
> *(later)* **KAI:** The mess committee replied: kitchen staff have been reminded to wear hair caps. Want to rate tomorrow's lunch?

**General question**
> **Student:** what's the difference between process and thread
> **KAI:** *From your OS notes (Unit 2, p. 8):* … *General answer:* … Want 5 quick practice questions?

---

## 11. Guardrails & privacy (summary)

- KAI reads only the student's own records and published campus information.
- Clubs, events and sports never see grades.
- Personal calendar items are described neutrally ("something on your calendar") — e.g. not "your night-out" on shared screens.
- Every L1–L3 action goes in the AI use log.
- No deletes, no mark changes, no graded work, no question papers, no other students' data.
- Health: general information + medical room / helpline, never a diagnosis.
- Mental-health distress: respond supportively and show the campus counsellor and helpline.

---

## 12. Implementation plan

| Step | Change | Files |
|---|---|---|
| 1 | **One sample date** everywhere (pick one `SAMPLE_NOW` and update all data to match) | `src/data/timetable.sample.ts`, `homeDate.sample.ts`, `student/*`, `moduleAnswers.sample.ts`, `campus/*`, `mess/StudentMess.tsx` |
| 2 | **One chat:** move the campus chat engine into the Ask KAI panel; it becomes the default for all student screens | `layout/AskKaiPanel.tsx`, `campus/chat/*`, `layout/askKai/agent.ts` |
| 3 | **Action registry** (§6.1) replacing `studentStep()` and the regex routing | new `layout/askKai/actions/*.ts`, `agent.ts` |
| 4 | **Answer layer:** general answers with labels; fallback no longer "didn't find" | `studentAnswers.sample.ts`, new `generalAnswers.sample.ts` |
| 5 | **KAI line component** replacing `KaiNote`, `AiStrip`, `KaiPromptBar`, `KaiTaskButton` on every student screen | new `components/kai/KaiLine.tsx`; all `screens/student/**` |
| 6 | **Retire `/student/kai/:task`**; turn `kaiTasks.sample.ts` items into actions + cards | `App.tsx`, `kaiTasks.sample.ts`, `shared/kaiTask/*` |
| 7 | **Cards** from §8 (reuse the campus chat cards) | `campus/chat/cards.tsx` → `components/kai/cards/*` |
| 8 | **Watch layer** + "What KAI is watching" + quiet hours | new `layout/askKai/watch.ts`, `settings/StudentKaiSettings.tsx` |
| 9 | **Fill the screens with no KAI** (G6) | `home/LearningRow.tsx`, `courses/StudentCourseIndex.tsx`, `courses/tabs/CourseHome.tsx`, `courses/tabs/MyLearning.tsx`, `learn/RecommendedNextSteps.tsx`, `placements/Applications.tsx`, `Cycles.tsx`, `Opportunities.tsx`, `Requirements.tsx`, `timetable/GoalToday.tsx` |
| 10 | **Rebuild** the standalone HTML | `npm run build` with `vite.single.config.ts` → `standalone/` |

Suggested order for a first demo: **1 → 2 → 4 → 3 (Mess, Hostel, Fees actions first) → 5 → 7**, then 6, 8, 9, 10.

---

## 13. Acceptance tests (sample prompts)

| Prompt (from any screen) | Expected |
|---|---|
| "what's for dinner" | Menu card for tonight, Mess 2, with timings and source |
| "keep my plate I'll be late" | Late-plate card for tonight's dinner (L1), with the cutoff rule |
| "hair in my food" | Problem draft card for the current meal, ask for a photo, Send (L2) |
| "my fan is broken" | Hostel issue draft with room C-214 filled in (L2); after Send, offers to watch it |
| "can I skip friday" | Attendance what-if per subject on Friday, with the 75% rule |
| "explain normalization" | Answer from DBMS notes + labelled general explanation + offer of a quiz |
| "write a leave letter to my HoD" | Editable draft (L2), with the student's name and dates filled in |
| "convert 8.2 cgpa to percentage" | Calculation with the formula named |
| "split my fee" | Instalment summary card (L3) |
| "write my assignment" | Blocked with alternatives (explain, rubric check, quiz) |
| "what are Priya's marks" | Blocked (other students' data) |
| "tell me when biryani is on" | Watch created; listed under "What KAI is watching" |
| "book a room for 4 at 3pm" | Uses the time the student asked for (not a fixed room or date); slot picker + people chips |

---

## 14. Open questions

1. Which payment gateway does the L3 payment step go through, and can KAI start the payment screen with the amount already filled in?
2. Mess rules — late-plate cutoffs, packed meals, guest-meal price — need confirming with the mess office.
3. Does the university publish an official CGPA-to-percentage formula?
4. Can KAI message offices directly, or should every L2 action go through the support request system?
5. Should parents or guardians ever receive KAI notifications (e.g. leave, fees)? Default: no.
6. Will the same KAI agent model apply to the faculty portal? This spec covers the student portal only.
