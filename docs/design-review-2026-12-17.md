# Vedhra prototype — design review against the 17 Dec 2026 meeting

**Date:** 17 Dec 2026 · **Branch:** `garima-changes` · **Author:** Garima

**Sources compared:**
- Meeting transcript: "Vedra product dashboard and admin interface design" (17 Dec 2026)
- Screenshots: "How I would structure the Vedhra product" and the prioritised use-case table
- Reference prototypes: Aarohan Bank · PiSi Leadership Intelligence, AI Exam Scheduler (Ken42 Academic), KenAccredit Prototype V2
- The prototype code on `garima-changes`

**Verdict:** Mostly up to date. The structure from the meeting is already built. What's missing is a set of specific features, mostly from the product structure and the P0 list.

---

## 1. What the meeting asked for

- **Navigation:** every portal puts everything in the left sidebar, in groups that collapse. The student portal doesn't get separate modules with their own pages.
- **Three portals, in priority order:** admin (college / sales admin) first, then faculty, then student. A super-admin level sees every institution.
- **Role-based admin:** super admin, admin and department head. Admin controls who sees what.
- **Starts with KAI:** every portal starts from a KAI interface with a daily brief and "your tasks for the day".
- **Daily brief and Decisions** (like PiSi), both "very, very important":
  - Tune my brief: business priorities, with **suggested priorities to pick from**.
  - Decisions: recommendation → adjust → decide.
- **Explore:** detailed dashboards, like PiSi's Explore.
- **Intelligence that leads to action:** academic (timetable, outcomes, CO/PO, weak criteria, faculty with poor feedback), exams (exam timetable), fees.
- **Fees:** payment risk, payment lifecycle, gateways and reconciliation, scholarships and adjustments, refunds, voice of student, collection interventions, forecast and scenarios (before/after).
- **Support admin:** a dashboard before the queue showing queries raised, answered by the chatbot, open, and by type. KAI drafts replies for escalations.
- **Stages / empty states:** first-time setup for a new faculty member. A new student sees their courses but no performance yet.
- **Student goals:** CGPA, courses, extracurriculars (sports, clubs), extra courses, placement prep, internships. The brief follows these goals.
- **Faculty:** upcoming deadlines, tasks for the day, and an **email connector** (also spreadsheets).
- **Rankings** matter on the admin side.
- **One brand:** Vedhra.

Extra items from the screenshots:
- **Personas:** Chairman, Vice-Chancellor, Finance Head, Dean & HOD, Exam Controller, Admissions Head, Faculty, Student, CIO/CDO.
- **P0 use cases:** Chairman & VC cockpit, timetable generation, institutional budget planning, ranking improvement, academic early warning.
- **P1 use cases:** faculty workspace, finance and collections, exam planning, personalised student workspace, and more (the list is cut off in the screenshot).

## 2. Already built

| Meeting ask | In the prototype |
|---|---|
| Left-hand navigation in groups that collapse | Student and faculty sidebars have accordion groups (Academics, Career, Hostel, Fees, Help…) |
| Admin portal with roles | Visible, with a role switch: Super admin (Chairman · Ken42 Group), Admin (Registrar), Department head (School of Computing) |
| Daily brief + Tune my brief | Admin "My daily brief"; Tune my brief has business priorities, indicators, delivery, alert thresholds and recommendation categories |
| Decisions | Accept, Adjust, Decide, Defer, Dismiss, with a list of past decisions |
| Academic, exam and fee intelligence | All three. Fees has Command centre, Collections, Payment risk, Scholarships and refunds, Reconciliation and Decisions |
| Actions, not just intelligence | Exam scheduler (cycles → draft → publish), department timetable, attendance, approvals, internal marks, eligibility, results |
| Rankings | NAAC and NIRF tabs with goals and gaps |
| Support dashboard before the queue | Service desk overview: answered by KAI, resolved by staff, still open, past SLA, by question type, team and institution, plus escalations with KAI drafts ready |
| Stages | Demo settings has a Semester phase (Setup / Teaching / Closure); the student portal has an empty state |
| Student goals | Plan & Goals: grade goals and study planner |
| Vedhra branding | Vedhra logos and colours across all three portals |

## 3. Done on 17 Dec 2026 (commit `c425674`)

1. **Suggested priorities in Tune my brief** (`#/admin/settings/brief`): a "Suggested for you" panel lists five business goals for each role, each with a reason, for example "Collect 95% of fees by 31 March: collections are at 83% with 15 weeks to go". Picking one moves its category to #1 and tags it with the goal.
   Files: `src/screens/admin/brief/TuneBrief.tsx`, `briefStore.ts`, `brief.module.css`
2. **Email connector** (faculty KAI home): a "Connect your email" card with Gmail, Outlook and Google Sheets. Connecting is simulated. Once mail is connected, KAI lists the emails that need a reply. KAI only reads; it never sends.
   Files: `src/screens/shared/kaiHome/ConnectSources.tsx`, `KaiHome.tsx`, `kaiHome.module.css`
3. **Single brand:** removed the KU / SMU / KJ brand row from Demo settings. It changed nothing on screen.
   File: `src/layout/DemoSettings.tsx`

## 4. Still missing

| # | Gap | Source | Size |
|---|---|---|---|
| 1 | **Admissions intelligence:** leads, applications, registrations, seats filled | Structure screenshot (Admissions Head), meeting | Large |
| 2 | **Institutional budget planning** | P0 in use-case table | Large |
| 3 | **Explore and Monthly planning:** filtered, detailed dashboards like PiSi | Meeting, PiSi reference | Medium–large |
| 4 | **Job-role personas:** Chairman/VC cockpit, Finance Head, Exam Controller, Admissions Head, CIO/CDO. The current switch only has levels | Structure screenshot | Medium |
| 5 | **Fee extras:** voice of student, collection interventions, forecast and scenarios (before/after). Only a "Projected by 31 Mar" figure exists today | Meeting | Medium |
| 6 | **Academic outcomes on admin:** CO/PO attainment, weak criteria, faculty with poor feedback. Not confirmed on the admin academic page | Meeting | Medium |
| 7 | **Broader student goals** (CGPA, extra courses, clubs, sports, placements, internships), with the brief following them | Meeting | Medium |
| 8 | **Accreditation evidence workflow:** coordinator assigns, faculty upload proof, KAI verifies documents | KenAccredit reference | Large |
| 9 | **First-time setup for faculty:** a full empty-to-ready journey | Meeting | Medium |
| 10 | **Institution names:** sample data says "Ken42 University", "Ken42 Online" and so on. Rename if needed for client demos | Branding | Small |

## 5. Not reviewed yet

- **KAI chat analytics site** (`kai-chat-analytics.thekenverse.com`): it needs a login, so it wasn't checked.
- **Vedhra brand guidelines** (the Replit link mentioned in the meeting).
- **The full use-case list:** the screenshot cuts off after the 8th row.

## 6. Suggested order

1. Admissions intelligence and budget planning (P0, nothing built yet)
2. Fee extras and academic outcomes (extend pages that already exist)
3. Explore and Monthly planning
4. Job-role personas and the Chairman/VC cockpit
5. Broader student goals and faculty first-time setup
6. Accreditation evidence workflow
