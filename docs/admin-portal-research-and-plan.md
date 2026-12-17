# Vedhra Admin Portal: research and revised plan

7 Dec 2026. This builds on `docs/admin-portal-plan.md` (4 Dec), which stays the build spec for the store, the admin kit and the module details. This document records what the research changed and sets the new order.

## 1. Where we are

- **Built (7 Dec, Phase 1):**
  - Admin Home ("Needs you today"), at `/admin`.
  - The Approvals inbox, at `/admin/approvals`.
  - "Clear today's approvals with KAI", at `/admin/kai/approvals`.
  - The Audit log, at `/admin/audit`.
  - The Request center moved to `/admin/requests`.

  Approving OD updates the faculty Student activities page. Approving a service request updates the requester's Service & Support thread. Phase 0's full campus store and admin kit are still to do.
- **Built (7 Dec, Phase 2, People and term):**
  - Students, at `/admin/people/students`.
  - Import students with KAI, at `/admin/people/students/import`.
  - Faculty with teaching load, at `/admin/people/faculty`.
  - Teaching assignments, at `/admin/people/assignments`.
  - "Assign teachers with KAI", at `/admin/kai/assign`.
  - Term and calendar with publish, at `/admin/term`.

  Publishing Even 2027 shows each teacher's assigned courses under Courses → Upcoming in the Faculty portal. The shared store is `src/store/campus.ts`, and the audit log is `src/store/audit.ts`.
- **Built (7 Dec, Phase 3, Academics: timetable and attendance):**
  - Timetable, at `/admin/academics/timetable`: Psychology's classes by week, class moves with teacher, room and student checks, a Changes list with undo, and the Even 2027 draft.
  - "Build the Even 2027 timetable with KAI", at `/admin/kai/timetable`: places every course without a clash and saves a draft. Term and calendar then shows "Timetable drafted".
  - Attendance, at `/admin/academics/attendance`: everyone below 75%, with their OD, leave and condonation cases. Approved OD or leave can be credited.
  - "Act on the shortage list with KAI", at `/admin/kai/shortage`: credits approved cases and drafts notices. Parents are copied only where consent is on file.

  A published move (or approving AP-4107 in Approvals) takes the class out of its old slot in Dr. Mallika K's faculty timetable and shows it as "Changed" in the new one. A credit changes the figure she sees in My Students. Stores: `src/store/timetable.ts`, `src/store/attendance.ts`. The student-portal side of "Changed" isn't shown, because the student persona (Arjun, B.Tech CS) takes no Psychology class.
- **Built (7 Dec, Phase 3 continued: Campus life, and a full Term flow):**
  - Events and OD, at `/admin/campus/events`. It shows every event Psychology students go to, with the classes they miss and OD days against the cap. It handles the whole flow:
    - approve (one at a time or in bulk)
    - decline with a reason
    - ask for a missing letter
    - send over-cap requests to the Principal
    - after the event: remind about proof, mark proof received, or let the OD lapse

    Each step has Undo.
  - OD rules, at `/admin/campus/od-rules`: the cap, the proof deadline, what happens with no proof, and who approves department events. Before you save, it shows who each change affects, and saving can be undone.
  - "Approve event OD with KAI", at `/admin/kai/event-od`.
  - Term and calendar is now a flow: Get it ready (4 checks, each linking to the page that fixes it) → With the Principal (note, withdraw) → Published (what changed, with links). Faculty Upcoming courses show their class times.

  OD decisions write to the activity records the faculty Student activities page reads. Home lists event OD waiting for the HOD and overdue proof. Store: `src/store/odRules.ts`; logic: `src/screens/admin/campus/eventOd.ts`.
- **Built (7 Dec, Phase 4, Exams):** a new Exams group with three pages, each with one KAI chat and full-page records.
  - **Internal marks:** teachers submit; the HOD checks each course (blank marks, bunched or identical marks, class average against the department), then approves and sends it to the exam cell, or returns it with a note. Mirror: Dr. Mallika K's Internal exam page shows "Returned by your HOD" or "Approved by your HOD", and a return reopens her marks.
  - **Exam eligibility:** built from the live attendance, condonation and office holds. Certify, then With the exam cell, then Hall tickets issued. Mirror: My Students shows "Not eligible for the end-sem".
  - **Results:** supplementary results with grace marks under the moderation rule. Sign, then the exam cell publishes, then credits go to ABC; students without an APAAR ID are listed.
  - **Also this round:** batch, year and semester filters on Students and Attendance; pagination on every HOD table; proof of participation as a page you check (accept, ask for a new copy, or let it lapse); and "Fill marks with KAI" for faculty, where KAI marks scanned answer scripts against the mark scheme as drafts.
  - **Not done:** the student portal mirror, because the student persona isn't a Psychology student.
- **Built earlier:** the service desk. It has the Request center, Reply quality and the queue chat, and replies reach both portals.
- **Planned (4 Dec):**
  - 13 modules (M0–M12).
  - A shared campus store.
  - An admin kit: list page, wizard, import, publish preview, override, view as, approval queue.
  - The "mirror rule": every admin action shows up in the student or faculty portal.
- **Not planned yet, but the other portals already need it:**
  - On duty (OD) and activities. The faculty Student activities page needs someone to approve OD.
  - Clubs, sports and events.
  - Hostel and mess.
  - Placements and internships.
  - Faculty payroll and HR.
  - Thesis supervision.
  - Feedback.

  Today the student and faculty portals show data that no admin screen creates.

## 2. What the research says

| Finding | What it means for Vedhra |
| --- | --- |
| Indian college ERPs compete on breadth: MasterSoft lists 30+ modules, Camu and Linways focus on OBE and CBCS. Their pages show almost no real AI beyond analytics dashboards and face-recognition attendance. | Don't try to match them module for module. Win on **less admin work per task**: KAI prepares and the admin confirms. |
| Ellucian launched Ellucian Student (Apr 2026) as an "AI-native" platform: agents for thousands of workflows, "from forms and clicks to conversations". | The global direction confirms the approach. Our "… with KAI" task pattern is already this, so apply it to admin queues. |
| The most common admin complaint is departments running separate spreadsheets: admissions, exam cell, accounts and IQAC. The dean's report is compiled by hand, and NAAC/NBA visits cause months of manual data gathering. (Vendor sources, not independent surveys.) | One shared record (the campus store) matters more than any single screen. **Reports should come from the records, not be typed again.** |
| **APAAR and the Academic Bank of Credits (ABC):** UGC required every HEI to upload 2025 exam credit data to NAD-ABC by 30 Jun 2026. Only part of the 1,800+ institutions that joined could upload, mostly because of Aadhaar and APAAR ID mismatches. ERPs can upload to NAD through an API. | This is a **new, recurring duty every exam cycle**, and a sharp pain. Add an "APAAR and credits" flow: check IDs, fix mismatches, upload, track. |
| **NAAC binary accreditation** (rolled out 2025): "One Nation, One Data". Institutions enter data once, and it is checked against AISHE and NIRF. The draft template asks for 3 years of data across 10 attributes. | A **Compliance** module built from live records: NAAC, AISHE and NIRF data sheets, with gaps flagged. This links to the parked CO/PO + NAAC backlog item. |
| **DPDP Rules 2025** (notified 13 Nov 2025; most duties apply about 18 months later, around May 2027). Educational institutions get a limited exemption from parental consent for processing that is strictly necessary for education and safety. | Build **consent and purpose settings** now: what parents see, data access logs, retention. Keep the privacy rule we used for Student activities (show only what the role needs). |
| Affiliated colleges don't run end-semester exams or publish results; their university does. Autonomous colleges and universities do both. | **Key product question:** who is the first customer? It decides whether Exams and Results (M7, M8) are core or light. |

## 3. Changes to the 4 Dec plan

1. **Admin home becomes a queue, not a dashboard.**
   - "Needs you today": approvals, items to publish, things that are late.
   - One "… with KAI" button: "Clear today's approvals with KAI".
   - This follows the faculty home pattern and the lead's "uncluttered" feedback.
2. **Add an Approvals inbox (new M13) early.** Both portals already create requests: leave, OD, timetable changes, revaluation, concessions, and service desk approvals. Each item has:
   - the request and KAI's one-line summary
   - the policy that applies
   - Approve / Decline / Ask for info
3. **Add Campus life (new M14):**
   - Clubs, sports and events registry.
   - OD rules (cap, who approves, proof due).
   - Bulk OD for an event.
   - Mirror: the faculty Student activities page and the student Events, Clubs and Sports pages read from this.
4. **Add Compliance (new M15):**
   - APAAR and ABC credit upload.
   - DigiLocker certificates.
   - NAAC, AISHE and NIRF data sheets.
   - Each one shows a readiness bar and the gaps, and "Prepare the NAAC data with KAI".
5. **Add HR and payroll (new M16), light:**
   - Faculty records, leave balances, payslips.
   - Mirror: the faculty Payroll and Growth pages.
6. **Later:** hostel and mess admin, placements (port from the Ken42 reference), admissions, alumni.
7. **Make roles fit Indian colleges:**
   - Principal or Registrar (super).
   - Exam cell (Controller of Examinations).
   - Accounts.
   - IQAC coordinator.
   - HoD office.
   - Physical Director or club coordinators (OD).
   - Support lead.
8. **Apply our UI rules to every admin screen:**
   - One task-named "… with KAI" button top right.
   - At most 2 header buttons.
   - The strict type scale.
   - The shared StatStrip for counts.
   - Two-line rows, few columns.
   - Secondary actions in a ⋯ menu.
   - No KAI cards inside sections.

## 4. Revised admin sidebar

```
Home              Needs you today
Approvals         All requests (leave, OD, timetable, revaluation, fees)
People            Students · Faculty · Teaching assignments
Academics         Term and calendar · Courses · Timetable · Attendance
Exams             Exam cycles · Results
Campus life       Events, clubs and sports · OD rules
Fees              Fees and payments · Scholarships
Compliance        APAAR and credits · NAAC · AISHE and NIRF
Support           Request center · Reply quality
Settings          Roles · Policies · Privacy and consent · Audit log
```

There are 10 groups, down from 13 modules listed flat. Question bank approval and assessment schemes go under Academics as tabs.

## 5. KAI tasks (one per page header)

| Page | Button | What KAI does (the admin confirms each step) |
| --- | --- | --- |
| Home | Clear today's approvals with KAI | Groups the requests, suggests a decision with the policy behind it, and flags the unusual ones |
| People | Import students with KAI | Cleans the CSV: duplicate roll numbers, date formats, APAAR ID format |
| Timetable | Build the timetable with KAI | Asks the rules in plain words, then shows clashes and how it fixed them |
| Attendance | Act on the shortage list with KAI | Lists students below 75%, their OD and medical cases, and drafts the notices |
| Exams | Plan the exam cycle with KAI | Schedule, halls and invigilation; flags hall-ticket holds |
| Campus life | Approve event OD with KAI | Checks each student's OD cap and the sessions they'll miss; does bulk approval |
| Fees | Chase unpaid fees with KAI | Segments unpaid students, drafts reminders (parents only with consent) |
| Compliance | Prepare the NAAC data with KAI | Fills the metrics from records, lists what's missing and who owns it |
| APAAR | Fix APAAR mismatches with KAI | Matches names and dates of birth against the records and proposes fixes |

The chats ask before acting: what for, how many, when. Every question offers "Something else", and nothing is pre-picked.

## 6. Build order (revised)

Each phase ends with a demo: do X as admin → switch portal → see Y.

| Phase | Scope | Demo |
| --- | --- | --- |
| 0. Foundation | Campus store, `campusApi`, `can()`, audit, notifications, admin kit, new sidebar | Override a value, see it in the audit log, undo it |
| 1. Home + Approvals | Needs-you home, Approvals inbox, the KAI approvals chat | Approve Vikram's football OD → the faculty Student activities page shows "Approved OD" |
| 2. People + term | Term setup, students and faculty with import, teaching assignments | Assign Dr. Mallika K to a course → it appears in her Courses |
| 3. Academics | Timetable, attendance, campus life | Publish a timetable change → both portals show "Changed" |
| 4. Exams + results + APAAR | Exam cycle, hall tickets, results, credit upload | A fee hold blocks Arjun's hall ticket; publish results → his Results page fills in |
| 5. Fees | Structures, payments, reminders | Record a payment → the student's dues clear |
| 6. Compliance + settings | NAAC, AISHE and NIRF sheets; roles, privacy and consent | The NAAC readiness bar fills from live records |

Phase 1 comes before People because both portals already raise the requests, so it shows the mirror rule fastest.

## 7. Questions for the lead

1. **First customer type:** an affiliated college, an autonomous college or a university? This decides how deep Exams and Results go.
2. **Approval chain:** who approves OD, leave and concessions? Is it fixed, or set per college?
3. **Backend:** do we stay frontend-only with the local store, or is an API coming? (Same as the open question in the 4 Dec plan.)
4. **Compliance scope:** NAAC only first, or AISHE, NIRF and APAAR too?
5. **Parents:** what may parents see, and does the college collect consent at admission?

## Sources

- MasterSoft college ERP modules: https://iitms.co.in/college-erp
- Camu (Capterra): https://www.capterra.com/p/165862/CAMU/
- Ellucian Student launch: https://edtechinnovationhub.com/news/ellucian-bets-the-future-of-higher-education-runs-on-agentic-ai-with-launch-of-ellucian-student
- Agentic AI at Ellucian Live 2026 (AACRAO): https://www.aacrao.org/news/why-interoperability-still-matters-in-the-age-of-agentic-ai/
- ABC upload problems (Careers360): https://news.careers360.com/academic-bank-credits-abc-apaar-id-login-digilocker-1800-institutions-30-percent-upload-aadhaar-problems-ncrf-education-ministry/amp
- APAAR and ABC factsheet (PIB): https://www.pib.gov.in/FactsheetDetails.aspx?id=150693
- APAAR deck (Ministry of Education): https://education.gov.in/sites/upload_files/mhrd/files/nep/APAARID.pdf
- NAD resource centre: https://nad.digilocker.gov.in/resource-center
- NAAC binary accreditation and One Nation One Data: https://news.careers360.com/naac-grade-binary-accreditation-anil-sahasrabudhe-university-one-nation-one-data-netf-nba-nirf-2025-ranking-klef-apaar-nep-iit-nit/amp
- Ministry of Education reforms: https://education.gov.in/sites/upload_files/mhrd/files/reforms_moe.pdf
- DPDP Rules 2025 (Bar & Bench): https://www.barandbench.com/amp/story/law-firms/view-point/meity-notifies-final-digital-personal-data-protection-rules-2025
- DPDP exemptions for schools (Storyboard18): https://www.storyboard18.com/digital/dpdp-rules-carve-out-key-exemptions-for-healthcare-providers-schools-and-childcare-services-processing-childrens-data-84208.htm
- College admin challenges (edumerge, vendor): https://www.edumerge.com/blog/challenges-faced-by-college-administration-in-india
- Exam result processing (synthesys, vendor): https://synthesys.co.in/exam-result-processing-challenges-colleges-india/
