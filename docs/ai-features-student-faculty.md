# Vedhra · AI features in the Student and Faculty portals

As of 7 Dec 2026, evening · prototype. Every KAI result is simulated from sample data; no real AI model or service is called.

## Overview

KAI is the AI assistant built into Vedhra. In the Student and Faculty portals it plans, drafts, ranks and explains work from the university's own records. A person confirms before anything is saved, sent or published.

Every AI feature follows the same rules:

- **One "… with KAI" button per page header.** It sits at the top right and is named for the page's work, such as "Plan my day with KAI". It opens a full-page KAI chat for that page.
- **Full-page chats.** KAI conversations open as full pages laid out like Study planning, never as pop-ups.
- **Clarify first.** Before acting, KAI asks what the work is for, how many items are needed and when. Its questions show in bold.
- **AI styling only where KAI does the work.** The sparkle style marks output KAI produced, not ordinary buttons.
- **Own data only.** Suggestions come from the person's own marks, attendance, timetable and records. They are labelled as suggestions or estimates, not predictions.

**How to read the "Confirm" column**

| Value | Meaning |
| --- | --- |
| One confirm | KAI drafts; nothing happens until the person presses one Confirm, Save, Post or Publish. |
| Approve each | The person accepts or edits each item KAI suggests, one by one or with "Accept all". |
| Read-only | KAI only shows, explains or suggests; there is nothing to save. |

## Shared across both portals

| Feature | What KAI does | Confirm |
| --- | --- | --- |
| Ask KAI panel and launcher | A chat on every screen that answers from the person's records and the page they are on. It can preview an action or a multi-step plan, write draft replies and hand off to the guided builders. | One confirm. Drafts are never sent from the chat. |
| Full-page task chat ("… with KAI") | Laid out as an agent run (timeline): KAI summary first, then the jobs it suggests, one question at a time, the drafts as files, Confirm and "Task done". Can keep an eye on the follow-up. Faculty and Student. | One confirm |
| KAI summary | First step of every task chat: key numbers from the person's records, the findings ranked with the most urgent on top, "Show all". Typing "summary" jumps to it. | Read-only |
| KAI report | "Report" in the chat header, the "Task done" step, or typing "report". KAI writes a one-page report (summary, key numbers, findings, jobs and their status, decisions, follow-ups, sources) to copy, download as Markdown or save as PDF. | Read-only |
| Voice input (mic) | A mic in every KAI composer. Speech fills the text box (Indian English); the person reads it and presses Send. Browser speech recognition; a short note shows if it is blocked or unsupported. | Send |
| Raise a request with KAI | Answers from policy and records when it can. Otherwise it drafts a ticket for the right team, and "Talk to a person" hands over to staff. | Nothing is sent until "Raise request" |
| My profile check | Lists what is missing from the profile, with a one-click fix for each. | Save |
| Command palette (top bar) | Free text goes to Ask KAI; actions there only navigate. | Read-only |
| KAI status banner and KAI-off switch | Pauses KAI buttons during an outage, during student exams and during a live placement interview. | n/a |
| KAI settings | Controls permissions (with Undo), data never shared with KAI, what KAI is watching, and feature switches. Students also get quiet hours, memory and an AI use log. | Each change |

## Student portal

In the Student portal KAI is a coach. It plans, explains and builds practice from the lecturer's published material, and it **never does graded work**. Practice is never graded or shared, and readiness and grade estimates are a guide, not a prediction.

### Ways in on every page

- **Header "… with KAI" button.** Each of the 19 main screens has one. It opens that screen's task chat, or Ask KAI with a menu of jobs where the screen has no task chat.
- **KAI line under the page title.** One "KAI noticed" message with one action, plus 3 or 4 question chips that open Ask KAI.
- **Ask KAI page and mobile tab.** A full page of answers with sources and visible thinking steps, and an "Ask KAI" tab in the mobile app.

### Header task chats

| Screen | Button | What KAI drafts |
| --- | --- | --- |
| Home | My day with KAI | A plan for the rest of the day, an attendance recovery plan, a morning brief, keeping a dinner plate |
| My Courses | Course help with KAI | Help studying a course, a breakdown of a hard topic, catching up on a missed class |
| My Faculty | Faculty help with KAI | Booking office hours, following up on a recheck, asking for leave |
| Research | Research help with KAI | Matching projects, an application to a guide, an explanation of research credits |
| Internships | Internship help with KAI | Matches, alerts, comparing an offer, booking a slot, a prep plan, adding a project to the résumé |
| Alumni Network | Alumni help with KAI | Finding alumni who reply, preparing for a meeting, asking for a mock interview |
| Hostel | Hostel help with KAI | Reporting a problem, night-out and guest requests, confirming a fix |
| Mess | Mess help with KAI | Mess-off, favourite-dish alerts, diet preferences, rating a meal |
| Campus Services | Campus services help with KAI | Certificates, library rooms, bus reminders |
| Events | Events help with KAI | Finding events, RSVPs, a weekly digest, hosting an event |
| Club Activity | Club help with KAI | Finding clubs, asking for volunteers, applying, adding a meetup, posting photos |
| Sports | Sports help with KAI | Finding a game or a fourth player, booking a court, joining a team, borrowing equipment |
| Facility Booking | Booking help with KAI | Booking a space, inviting the team, repeating weekly |
| Fee Payment | Fee help with KAI | How to pay, due-date reminders, receipts |
| Feedback & Surveys | Survey help with KAI | Reminders, giving feedback, what changed after feedback |
| Service & Support | Help desk with KAI | A new request, sending a document, closing a ticket |
| Results | Results help with KAI | Explaining marks, targets, a recovery plan, rechecks, eligibility, a marks document |
| My Progress | Plan my progress with KAI | A revision plan, a goal, a practice set, office hours |
| Placements | Placement help with KAI | Application status, picking drives, a prep plan, interview practice, résumé tailoring, offer comparison, CTC and tier rules, profile summary, online test review |

All header task chats need one confirm. On Placements the button pre-ticks the job that matches the open tab.

### Features inside each area

| Area | Feature | What KAI does | Confirm |
| --- | --- | --- | --- |
| Home | KAI brief ("3 things today, about 20 minutes") and Day brief | Picks the day's priorities from the timetable, attendance and course material. | Read-only |
| Home | Recommended next steps | Next steps from the student's own deadlines and marks. | Read-only |
| Courses | Course tutor ("Ask this course") | Answers from the lecturer's material. Guide mode makes the student try first; explain mode answers straight away. | Read-only |
| Courses | Header button by tab | Plan my week in this course, Catch up on lectures, Summarise, Practise, Plan my assignment, Write a question, Understand my grades, Make flashcards. | Depends on the job |
| Courses | Builders: practice quiz, flashcards, summary, practice paper | Built from published material, each with page sources. | Saved to the student's own kit on Save |
| Courses | Learn with KAI bar | Summarise, Explain simply, Give an example, Ask KAI or Practise this topic, on highlighted text, the transcript or the current section. | Read-only |
| Courses | Practice with KAI | KAI asks for unit, topics (it suggests weak ones), count and difficulty, then runs an ungraded practice set with explanations and history. | Ungraded |
| Courses | Forum | "Help me phrase it" tidies the student's question; a KAI summary sums up a thread. | Nothing posts until Post |
| Courses | AI Insights tab | Strengths, where to improve, a what-if and next steps, from the student's own marks. Next steps can be added to the study plan. | One confirm to add |
| Courses | Guardrails | KAI never writes graded assignment work, and Ask KAI is paused during a quiz attempt. | n/a |
| Study plan | Study planning with KAI | A full-page chat that builds dated study tasks from goals, the timetable and weak topics. Each task can be rewritten. Accepted tasks are marked "Planned with KAI". | Added only on accept |
| Study plan | Reschedule tasks with KAI | Moves missed tasks into free evenings. | One confirm |
| Attendance | Plan my attendance with KAI | A what-if projection of the classes needed to stay above 75%. | One confirm |
| Attendance | Duty leave; "Something looks wrong? Raise it with KAI" | Drafts a duty-leave request, or a request to correct a record. | One confirm |
| Timetable | Find a meeting time | Finds a slot from the group's timetables and room bookings. | One confirm |
| My Faculty | Prepare questions; extension request | Turns the student's doubts into a short list for office hours and finds a time. Drafts extension requests. | One confirm |
| Exams | Mid-sem study plan | Plan with KAI, Continue with KAI, Change it with KAI or Regenerate with KAI. | One confirm |
| Exams | Practice paper; add the plan to my timetable | Makes a practice paper in the exam pattern, and places revision slots. | One confirm |
| Results | Explain my marks; CGPA what-if | Shows how the rubric was applied, and what-if grade sums. KAI can't change marks. | Read-only |
| Results | Recheck request | Drafts a recheck request. | One confirm |
| My Progress | "Where to focus this week" banner | Picks the 3 courses where extra effort raises marks most, from a low running total, attendance under 75% and lectures behind. Gives one next step for each. | Read-only |
| My Progress | "What to expect" card | A projected grade range, shown as an estimate. | Read-only |
| Goals | Set a goal with KAI; Change goal with KAI | A full-page chat that drafts the goal and its tasks ("KAI proposes, you decide"). | Save or "Accept all" |
| Research | Draft email with KAI; reasons on opportunity cards | Drafts an email to a research guide; explains why each opportunity fits. | One confirm / read-only |
| Career Prep | Résumé assistant; résumé tailoring | Suggests impact rewrites from the verified record, and compares a job with the résumé to show gaps. Tailoring is also reachable from Internships and Placements. | Approve each; "Save tailored version" |
| Career Prep | Get me ready for mock interview day | A prep plan for mock interview day. | One confirm |
| Internships | "Internships picked for you"; job match view | Matches and gaps against the student's record. | Read-only |
| Internships | Weekly log; apply form; Compare with KAI | Drafts the weekly log from notes, fills 9 of the 11 apply fields, and compares an offer with the student's plans. The decision stays with the student. | One confirm |
| Placements | "Roles picked for you"; KAI insights | The top 3 roles matched to the verified record, with match % and the reason. Insights show the reason and a source. | Read-only |
| Placements | Profile summary; drive and application help | Drafts a 2–3 line profile summary, matches skills for a drive, and makes a practice set for an application. | Save |
| Placements | Prep for an interview; Mock interview with KAI | Prep from seniors' notes; an AI interviewer with speech capture and scoring, for practice only. | Practice only |
| Placements | Interview room and debrief | KAI is off during the live interview. Afterwards, "Interview debrief with KAI" works from the transcript. | Follow-ups need confirm |
| Placements | Offers; Apply | A neutral comparison of offers with no recommendation. KAI never accepts, declines or applies. | Read-only |
| Alumni Network | Connect / Meet on alumni cards | Drafts a message to a specific alumnus. | One confirm |
| Hostel, Mess, Services | Report an issue, mess-off, night-out and service requests | Drafts the request and checks it against hostel rules. | Nothing sent until Submit |
| Events, Clubs | "Picked for you" and club picks; RSVP; club application | Shows picks, and drafts RSVPs and a club application. | Read-only / one confirm |
| Sports, Facilities | Book a facility | Suggests free slots. | One confirm |
| Fees | Instalment suggestion; split my fee; fee certificate | Suggests and sets up an instalment plan, and prepares a fee certificate for Finance to sign. | One confirm |
| Feedback & Surveys | Remind me before surveys close | Sets reminders. KAI never fills in surveys. | One confirm |

## Faculty portal

In the Faculty portal KAI drafts teaching, assessment and admin work, and the faculty member reviews it. **Nothing KAI drafts is saved, released to students or sent until the faculty member confirms it.** Releasing marks is always a manual step.

### Header task chats

| Screen | Button | What KAI drafts |
| --- | --- | --- |
| Home | Plan my day with KAI | Moving a class (tell students, book the room, shift the plan), a relief invigilator request, today's task order, check-in notes for students below 75%, reminders, a class recap |
| My courses | Plan this week's teaching with KAI | Reviewing the recap, scheduling a quiz, marking a session, lab sheets |
| Course home | Plan this course week with KAI | Re-planning the term, in-class activities, evaluation time, reminders, forum replies |
| Course participants | Plan check-ins with KAI | Check-in notes, meetings |
| Course grades | Review grades with KAI | Support notes, a summary for the HOD |
| Course report | Write the course report with KAI | Report summary, a fix for a weak course outcome |
| Attendance | Follow up on attendance with KAI (Review leave with KAI on the Leave view) | Check-in notes, marking a session, warnings to students near the line, an HOD summary; approving leave, asking for a letter, telling the advisor |
| Timetable | Plan my week with KAI | A substitute, moving a class, overdue tasks, paper time, a make-up class |
| My Students | Plan follow-ups with KAI | A mentoring plan, check-ins, meetings, reminders, a chapter review |
| Student activities | Plan around missed classes with KAI | Notes for students who will be away, re-planning a class, pending OD requests, telling club coordinators |
| Exams | Plan my exam work with KAI | Moderation, relief invigilator, an evaluation bundle, a paper from the blueprint, a reply to an alteration request |
| Internal exam | Finish internal marks with KAI | Checking scores, filling marks from a register photo, blocking time |
| Interview | Plan my interviews with KAI | Draft scores, rescheduling, prep questions, sending links, panel recommendations |
| Thesis | Prepare my reviews with KAI | Chapter comments, a review meeting, reminders |
| Payroll | Explain my pay with KAI | A home-loan proof, a tax-regime comparison, a query to Accounts |
| Events | Plan my events with KAI | Conference registration, an abstract, a journal club, calendar entries |
| Service & Support | Clear my requests with KAI | Replies to open requests and follow-ups |

All header task chats need one confirm.

### Features inside each area

| Area | Feature | What KAI does | Confirm |
| --- | --- | --- | --- |
| Home | Morning brief | The day's priorities, shown in the top bar and at login. | Read-only |
| Home | KAI teaching recommendations | What, Why and a suggested action for each course. "Draft a recap with KAI" opens a drafting chat. | Suggestions only |
| Home | Checklist "Draft with KAI" | Drafts week 1 material, a welcome message, draft scores, a course-outcome report and a moderation summary for borderline students. | Saved only on the faculty's action |
| Home | Attendance alerts | Drafts one note per student below the line. | Nothing sent before review |
| Courses | Plan Course with KAI | A whole-term guided chat: syllabus, units, check, class plan. Per unit and per session: Suggest sessions, Refine session, Assist with KAI. Then Submit for HOD approval. | One confirm |
| Courses | Prepare Session with KAI | Drafts slides, notes and a video script from the session plan and unit files, with Regenerate per scene. | Save or Publish |
| Courses | Session recording | Drafts a transcript, chapters, a summary, an announcement, revision questions and coverage against the plan. | "Confirm & share" |
| Courses | Create Quiz with KAI; Generate questions; Import paper | A guided chat for a quiz. Generates questions or pulls them from an uploaded paper. MCQs can be auto-marked against the key. | Questions stay drafts until approved |
| Courses | Create Assignment with KAI; Draft, Refine, Refine rubric | Drafts the brief and a suggested rubric. | Publish |
| Courses | Evaluate with KAI | Asks which assessment, which rubric, what to produce and whose submissions. Gives suggested marks per criterion, drafted feedback, similarity flags and a draft answer key. | Approve each or all; release is manual |
| Courses | Discussions and announcements | Create Discussion with KAI, Draft a reply with KAI, a KAI thread summary, and Post announcement with KAI from recent course activity. | Post or Schedule |
| Courses | AI Insights tab | Groups learners by pace, flags at-risk students and weak items, and shows course-outcome attainment. Drafts check-ins, practice quizzes, interventions, and stretch or support work. | Each is a draft |
| Courses | Course AI settings | Per-feature and per-activity KAI switches, and "Allow student AI". | Each change |
| Attendance | Voice roll call | Drafts attendance from the roll call spoken aloud. | "Apply draft" |
| Attendance | Check-in drafts; leave "Check what's missing" | Drafts check-in notes and lists what a leave request is missing. | KAI never sends |
| Timetable | KAI teaching plan | A full-page chat that builds a week-by-week plan from the syllabus, calendar and slots, with "Explain choices". | One confirm |
| Timetable | Schedule a class with KAI; Reschedule with KAI; prep brief | Suggests free times and drafts a note to students; moves teaching tasks; opens a brief for the next class. | One confirm |
| My Students | Draft check-in; new message | Drafts a note about the student's weakest course, and messages to edit. | Nothing is sent by KAI |
| Exams | Create timetable with KAI (exam cell) | A full-page agent: what to schedule, last cycle's rules, the faculty's rules, conflicts and preview, the draft, then publish. | "Confirm & publish" |
| Exams | Build a paper with KAI; Draft marking scheme with KAI | Builds a paper from the blueprint with internal choice, a past-paper repeat check and sets A/B. Every question keeps its source. Drafts a marking scheme to attach. | One confirm |
| Exams | Set up KAI checking; Review KAI scores | Suggests scores on scanned answer booklets against the marking scheme. | Marks saved only when approved |
| Exams | Exams home insights | Grade distribution and items flagged by KAI. | Read-only |
| Question Bank | Generate with KAI; Make variants with KAI | A guided chat for new questions (including for the weakest course outcome) and for variants. | Added as drafts awaiting approval |
| Question Bank | Import paper with KAI; Review weak questions; Rewrite with KAI | Extracts questions from a sample, scan or pasted text with course outcome, Bloom level and difficulty. Suggests reword, replace or keep from item stats. | Added as drafts awaiting approval |
| Internal exam | Fill marks with KAI (Enter marks header) | The teacher picks one of two sources:<br>**Answer scripts.** KAI asks which assessment, then which scripts. It matches each scanned script to a roll number and marks every question against the mark scheme. It flags scripts it can't judge with confidence and gives the reason, such as unclear handwriting, an extra sheet that wasn't scanned, or a method that isn't in the scheme. Scripts missing from the bundle leave their cells blank.<br>**Register photo.** KAI copies the marks from a photo of the paper register and flags cells it isn't sure of.<br>Either way, only blank cells are filled, as drafts; marks the teacher already entered are kept. | "Fill the column with drafts"; the teacher reviews, then submits |
| Internal exam | Import marks (Internal exam page) | Reads the marks from a file or a photo in a KAI chat. | One confirm |
| Interview | Transcribe and score; dictate notes | Scores each criterion from the transcript, each score citing the transcript. Drafts scores from dictated notes. | "Approve scores" |
| Thesis | Chapter pre-read | Flags passages, drafts margin comments and an overall comment. | Only kept comments are sent |
| Payroll | Upload proof | Reads the interest amount from a certificate. | Faculty checks, then submits |
| Events | Abstract draft; "Why KAI picked it" | Drafts a conference abstract, and explains why an event was picked. | KAI never submits |
| Service & Support | Reply suggestions | Suggests replies on a request. | KAI never sends |

## Known gaps and loose ends

1. **Professional growth (faculty) isn't reachable.** The screen has no route or menu item. Its "… with KAI" button points at a task that doesn't exist, so it shows nothing. The appraisal, proof and gap-planning jobs aren't built.
2. **Some KAI panels have no visible trigger.** The old KAI prompt bar was removed on 30 Nov 2026, but some panels only opened from it:
    - Timetable: "Put my study plan into free slots".
    - Career Prep: "mock interview day", which still opens from one other button.
    - Student Home: "Plan my week around the mid-sems", which opens only from a link with `?task=plan`.
3. **"Campus with KAI" is retired.** Its old pages redirect to Ask KAI, and the chat screen is no longer used. Text on the Clubs and Sports pages still mentions it.
4. **The KAI line conflicts with the design rule.** It still shows under student page titles, but the agreed rule is one header button per page and no KAI line. Decide whether to keep it or remove it.
5. **Only one course has full sample content.** PSY-301 has a full set of course task chats; other courses get generic ones.
6. **The sample "today" dates differ.** Faculty data is set on Tue 24 Nov 2026 and student data on Wed 2 Dec 2026.
7. **Inputs are simulated.** Voice roll call, transcription, photo and scan marking, paper import and certificate reading don't call any real service.

## Parked AI backlog

- A CO/PO and NAAC tab.
- An HOD console for KAI.
- A parent view.
- Indian languages (voice input in English is built).
- A goal engine, which hasn't been started.

## Roadmap: what makes KAI more than a chatbot

Built now (7 Dec 2026): the agent-run timeline in every "… with KAI" chat, the KAI summary, reports, voice input, drafts with one confirm, and follow-ups that KAI watches.

**Next (small, uses data we already have)**

1. **Scheduled briefs and reports.** Weekly class report for faculty, weekly progress report for students, sent on a day and time the person picks. Reuses the report builder.
2. **Report from any list.** "Report" on My Students, Attendance, Results and Question bank, built from the filtered table.
3. **Proactive alerts with a ready fix.** When attendance drops below 75%, a deadline clashes, or marks fall, KAI opens a task chat with the fix already drafted.
4. **Explain this number.** On any KPI or grade, KAI shows how it was worked out and what changes it.
5. **Voice commands.** "Plan my day", "mark Session 13 attendance" spoken from the composer, plus Hindi and Tamil speech.

**Later (needs a real model or new data)**

1. **Multi-step agents that act across modules,** such as moving a class that also tells students, books the room and shifts the lesson plan, with an undo log.
2. **Memory and preferences.** KAI remembers tone, slots and habits and fills answers in advance ("same as last week?").
3. **Early-warning risk model** for students (attendance, marks and submissions together) with a mentor hand-off.
4. **Document understanding.** Read syllabus PDFs, answer scripts and certificates for real.
5. **CO/PO attainment and NAAC evidence packs,** generated from course data.
6. **HoD console and parent view** on the same summary and report engine.
7. **Live and real-time features:** in-class captions, a voice tutor and an interview coach.
