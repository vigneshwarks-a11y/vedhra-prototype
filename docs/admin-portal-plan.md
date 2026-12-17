# Vedhra Admin Portal: build plan

For Claude Code. Read this whole file, then `DESIGN.md`, `docs/admin-service-desk-plan.md` and `src/screens/admin/serviceDesk/store.ts` before writing code.

## 0. Context and decisions

- **Vedhra is a standalone product.** It is moving off Salesforce. Build nothing that depends on SF objects or SF UI patterns.
- **Frontend only for now.** It uses sample data and an in-browser store, like the rest of this repo. *Open: confirm with Rubina whether a backend or API comes next. Write the store so swapping in an API is cheap (§3.4).*
- **Don't over-invest in the admin home or dashboard.** Each university will want its own. Build a small, configurable home (§6) and spend the effort on **process flows**.
- **The core idea:** the admin *creates and controls* records; the student and faculty portals *read* them. Every admin flow must end with a visible change in the other portals. The demo script for every feature is: "Admin does X → switch portal → student or faculty sees Y."
- **Reference patterns:** `Reference html Files/Ken42-Placements.html` (Arnav's placements admin). Reuse its patterns: cycle list, "Define cycle" wizard, eligibility rules, policy toggles, coordinators and approvers, review and publish, save as draft, create from file, override audit trail. `ken42-exam-scheduler.html` is the reference for exam scheduling.
- **What already exists:**
  - The admin portal kind (`PortalKind` includes `'admin'`).
  - Routes under `/admin`.
  - `src/layout/adminNav.ts`.
  - The Service desk (`/admin`, `/admin/requests/:id`, `/admin/quality`).
  - The pattern of a store that **writes back to the student and faculty stores**: `src/screens/admin/serviceDesk/store.ts`.

  Extend these; don't replace them.

## 1. Who the admin is

The admin portal must be "super level": one person can see and override everything across all students and faculty. Real universities split this into roles, so design for roles from day one, but ship Super admin first.

| Role | Scope | Typical person |
| --- | --- | --- |
| Super admin | Everything, all departments | IT or university admin |
| Academic admin | Programs, courses, timetable, attendance, assessments, exams, results | Registrar, exam cell |
| Department admin | Same as academic, limited to one department | HoD's office |
| Finance admin | Fees, payments, scholarships, refunds | Accounts |
| Support lead | Service desk | Already built (Deepa N) |

**Build now:**
- One persona, "Super admin".
- A `role` and `scope` (department) on the admin user.
- A `can(action, resource)` helper used everywhere. It returns true for Super admin, so other roles can be switched on later without touching screens.

## 2. The mirror rule: every admin action shows on the other side

This table is the contract. Each row is a flow to build and demo.

| Admin action | Student portal sees | Faculty portal sees |
| --- | --- | --- |
| Create an academic term (cycle) and publish it | The new semester on Home, its courses and calendar | New term on Home; courses assigned for that term |
| Add a student, or bulk-import from CSV | Can sign in; profile, program and section filled in | Appears in course participants and My Students |
| Add a faculty member | — | Can sign in; profile and department |
| Link a faculty member to a course and section | Faculty name on the course and in My Faculty | Course appears in Courses, Timetable and Question bank |
| Publish or change the timetable | Timetable updates with a "Changed" badge and a notification | Same, plus their teaching load |
| Approve or reject a timetable change request | — | Request status updates; class moves |
| Override an attendance mark (reason required) | Attendance % changes; a note shows what changed and why | The session shows "Edited by admin" |
| Approve leave or duty leave | Leave status and attendance update | The leave queue clears |
| Set the assessment scheme and weightage | Course page shows components and weights | Gradebook columns match the scheme |
| Extend a deadline (one student or all) | New due date on the assignment | New due date; late flag removed |
| Lock or unlock marks entry | — | Marks entry becomes read-only or editable |
| Override marks or a grade (reason required) | Result updates after publish; change noted | Gradebook shows "Overridden by admin" |
| Publish results | Results page shows marks, grades and SGPA | Course report shows final grades |
| Approve a question into the institution bank | — | Question shows as "Approved" in the Question bank |
| Create an exam cycle and publish the schedule | Exams page: dates, hall, seat, hall ticket | Exams: papers to set, invigilation duties, evaluation bundles |
| Fee hold on a hall ticket | Hall ticket blocked, with how to clear it | Mentor alert (only if the student shares fee status) |
| Assign a fee structure or instalment plan | Fee Payment page shows dues and instalments | — |
| Record a payment or waive a fine | Dues update; receipt available | — |
| Send an announcement to an audience | Notification and Home card | Notification and Home card |
| Reply to or resolve a support request | Service & Support thread updates | Same (already built) |

## 3. Architecture

### 3.1 One shared campus store (the source of truth)

Today each portal reads its own `*.sample.ts` files, so an admin change can't reach them. Add a shared domain store, following the pattern in `serviceDesk/store.ts`.

- **Location:** `src/data/campus/` holds types and seed data; `src/store/campus.ts` holds the store.
- **API:** `useSyncExternalStore`, with `get`, `subscribe` and typed actions (`publishTimetable`, `overrideAttendance`…).
- **Persistence:** saved to `localStorage` under a versioned key (`vedhra.campus.v1`), so a change made in the admin portal survives switching portals and reloading.
- **Reset:** a "Reset demo data" action in admin Settings.
- **Seed data:** built from the existing sample files, so Arjun R (student) and Dr. Mallika K (faculty) stay consistent (DESIGN.md §13).

### 3.2 Entities

Every entity gets an `id`, `status`, and audit fields: `createdBy`, `updatedBy`, `updatedAt`, and `override?: { by, at, reason, previous }`.

- **Setup:**
  - `AcademicYear`
  - `Term` (the "cycle" every other record hangs off; status `draft | published | closed`)
  - `Department`, `Program`, `Section` (batch)
  - `Room`, `CalendarEvent` (holidays, exam windows)
- **People:**
  - `Student`: program, section, roll number, status `active | on-hold | alumni`, guardian
  - `Faculty`: department, designation, load cap
  - `AdminUser`: role, scope
- **Teaching:**
  - `Course`: catalogue entry with credits and course outcomes (COs)
  - `CourseOffering`: a course in a term for a section
  - `TeachingAssignment`: faculty × offering, primary or co-teacher
  - `Enrollment`: student × offering
- **Timetable:** `TimetableVersion` (draft or published), `Slot`, `ChangeRequest`
- **Attendance:** `Session`, `AttendanceMark`, `LeaveRequest`, `AttendanceRule`
- **Assessment:**
  - `AssessmentScheme`: components and weights per offering
  - `Assessment`: quiz, assignment or internal
  - `Submission`, `Mark`
  - `MarksLock`
- **Question bank:** `Question` (status `draft | in-review | approved | retired`, plus owner)
- **Exams:** `ExamCycle`, `Paper`, `ExamSlot`, `Seat`, `InvigilationDuty`, `HallTicket` (eligibility reasons), `EvaluationBundle`
- **Results:** `GradeScheme`, `Result` (status `draft | reviewed | published`), `RevaluationRequest`
- **Finance:** `FeeStructure`, `FeeAssignment`, `InstalmentPlan`, `Invoice`, `Payment`, `Concession`, `Scholarship`, `FeeHold`, `Refund`
- **Communication:** `Announcement` (audience filter), `Notification`
- **Audit:** `AuditEvent` (who, what, before and after, reason, when)

### 3.3 Migrating the student and faculty screens

Don't rewrite them. Add **selectors** that turn store data into the shapes screens already use. For example, `selectStudentTimetable(studentId)` returns what `StudentTimetable` reads from `data/student/*.sample.ts` today. Move one module at a time, in the build order below, and keep the old sample file as the seed source.

### 3.4 Ready for a backend later

Put every write behind a small service interface (`campusApi.ts`) with async functions. Today it calls the local store; later it calls REST. Screens never touch `localStorage` directly.

### 3.5 Notifications across portals

Every published or override action writes a `Notification` for the affected users. The existing Notifications panels in the top bar read from the store, so the student or faculty member sees "Timetable changed", "Result published" and so on when they switch portal.

## 4. Shared admin patterns (build once, use everywhere)

Build these patterns first in `src/screens/admin/kit/`. Every module uses them; no module invents its own.

1. **Scope bar** (top of every admin page): Term · Department · Program · Section. It is remembered between pages and filters everything below it.
2. **List page:**
   - Page header with the primary action ("New term", "Add student").
   - A thin strip of 3–4 counts (not a dashboard).
   - Tabs (All / Draft / Published / Closed, as relevant).
   - Search and filters.
   - A table with row selection, bulk actions (assign, publish, export CSV, notify) and pagination.
   - Each row shows its status and when it was last changed.
3. **Create wizard** (from Ken42's "Define cycle"). Steps are adapted per module:
   1. Define
   2. Audience and eligibility
   3. Rules and policies (toggles with plain explanations)
   4. People and approvers
   5. Review and publish

   Every wizard has "Save as draft". Where it makes sense, also offer "Quick create" (one form) and "Create from file" (CSV or Excel).
4. **Bulk import:** upload CSV → map columns → **validation preview** (rows OK / warnings / errors, fixable inline) → import. A downloadable template is provided. KAI cleans common issues, such as date formats, duplicate roll numbers and name casing, and shows the changes for approval.
5. **Detail page:** header with status and actions (Edit, Publish, Close, Duplicate), then tabs: Overview · items (students, sessions, marks…) · Activity (audit).
6. **Publish with impact preview:**
   - Before publishing, show who is affected and what they will see. For example: "Publishing changes 14 slots. 412 students and 11 faculty will be notified. 2 faculty have a clash."
   - Then Publish, or Schedule publish.
7. **Override pattern:** any value can be overridden by an admin.
   - It needs a **reason** (required, with a few presets like "Medical certificate" or "Data entry error").
   - It keeps the **previous value**.
   - It writes an **audit event**, optionally **notifies** the affected person, and has a short **Undo** window.
   - Overridden values show a small "Overridden" marker in all three portals.
8. **Lock and freeze:** lock attendance after a date, lock marks after moderation, freeze eligibility. Unlocking needs a reason and is audited. This follows Ken42's "Freeze override audit trail".
9. **View as:** open any student's or faculty member's portal **read-only as that person**, to check exactly what they see. This is the fastest way to prove the mirror rule in demos. It has a clear banner: "Viewing as Arjun R · read-only · Exit".
10. **Approval queue:** one component for requests that need an admin decision (leave, timetable changes, revaluation, concessions, question approvals). Each item has the request, KAI's summary and Approve / Reject / Ask for info.

## 5. Modules

For each module: what the admin sees, the actions they take, the main flow, and how it shows in the other portals. Routes are under `/admin/...`.

### M0. Academic setup (`/admin/setup`). This is the backbone.

- **Sees:**
  - Academic years and terms, each with its status.
  - Departments, programs, sections and rooms.
  - The academic calendar.
- **Actions:**
  - Create a term with the wizard:
    1. Define (name, dates)
    2. Programs and sections in the term
    3. Rules (minimum attendance, grading scheme, exam windows)
    4. Approvers
    5. Review and publish
  - Clone last term.
  - Add holidays; manage rooms.
- **Mirror:** a published term becomes the "current semester" across both portals. Holidays appear in every calendar.

### M1. User management (`/admin/people/students`, `/admin/people/faculty`, `/admin/people/roles`)

- **Sees:** all students and all faculty, with filters (program, section, status, department) and a profile drawer.
- **Actions:**
  - Add one person, or bulk import (§4.4).
  - Edit, deactivate, move a section.
  - Mark as alumni.
  - Reset access.
  - View as (§4.9).
- **Link faculty to courses** (`/admin/people/assignments`):
  - A matrix of course offerings (rows) × sections, with a faculty picker in each cell.
  - Co-teaching support.
  - A workload bar per faculty member (hours vs cap) and a warning on clashes or overload.
  - "Copy from last term."
  - KAI suggests assignments based on past teaching and expertise.
- **Mirror:** faculty get the course in Courses, Timetable and Question bank. Students see the faculty member on the course and in My Faculty. Enrolments drive course participants.

### M2. Courses and curriculum (`/admin/courses`)

- **Sees:** the catalogue (code, credits, COs, syllabus) and the offerings per term.
- **Actions:**
  - Create a course or offering.
  - Upload a syllabus; KAI extracts units and COs.
  - Allocate electives: student choices → seats → allocation run → publish.
- **Mirror:** the offering appears in My Courses (students) and Courses (faculty) with the right syllabus.

### M3. Timetable (`/admin/timetable`)

- **Sees:** timetables by section, faculty or room; draft and published versions; clashes.
- **Actions:**
  - Build with KAI: rules in plain words → solver → explained conflicts. Reuse the timetable solver idea and the exam-scheduler reference.
  - Edit slots by hand.
  - Publish with impact preview.
  - Approve faculty **change requests** (swap, reschedule, extra class).
  - Assign substitutes.
- **Mirror:** both portals' timetables update, with a "Changed" badge and a notification.

### M4. Attendance (`/admin/attendance`)

- **Sees:**
  - Campus-wide attendance by program, course and student.
  - The shortage list against the rule (for example, 75%).
  - Sessions not yet marked, per faculty member.
- **Actions:**
  - Override a mark (§4.7).
  - Approve or reject leave and duty leave (approval queue).
  - Bulk duty leave for an event.
  - Condonation decisions.
  - Lock attendance after a date.
  - Notify the shortage list (students, and parents if enabled).
- **Mirror:** the student's attendance % and planner update. Faculty sessions show the edit marker.

### M5. Assessments, submissions and marks entry (`/admin/assessments`)

- **Sees:**
  - Each offering's assessment scheme.
  - Every quiz, assignment and internal assessment with its due date, submissions (submitted, late, missing) and marks-entry progress per faculty.
- **Actions:**
  - Set the scheme template per program (components and weights), then apply it to offerings.
  - Extend a deadline for one student or for everyone.
  - Accept a late submission.
  - Lock or unlock marks entry.
  - Send reminders to faculty with pending marks.
  - Moderation view.
- **Mirror:** students see components, weights and due dates. The faculty gradebook follows the scheme and the locks.

### M6. Question bank (`/admin/question-bank`)

- **Sees:** the institution-wide bank across courses, and the review queue (draft → in review → approved).
- **Actions:**
  - Approve, reject or retire questions.
  - Assign reviewers.
  - Find duplicates.
  - Manage blueprint templates.
  - Reuse the question list view (question cards with options, not only a table).
- **Mirror:** the question's status changes in the faculty Question bank; only approved questions can go into papers.

### M7. Exams (`/admin/exams`)

- **Exam cycle wizard:**
  1. Define (mid-sem or end-sem, window)
  2. Courses and papers (paper setters assigned)
  3. Schedule (reference: `ken42-exam-scheduler.html`)
  4. Rooms and seating
  5. Invigilation roster
  6. Hall-ticket eligibility rules (attendance %, fee hold)
  7. Review and publish
- **During and after the exams:** malpractice reports; assigning evaluation bundles to evaluators and moderators.
- **Mirror:**
  - Students see the timetable, hall, seat and hall ticket. If the ticket is blocked, they see why and how to clear it.
  - Faculty see papers to set, invigilation duties and evaluation bundles.

### M8. Grades and results (`/admin/results`)

- **Sees:** marks consolidation per offering, the grade distribution, and anomalies (outliers, sections that differ).
- **Actions:**
  - Configure the grading scheme.
  - Compute grades.
  - Moderate.
  - Override a grade (§4.7).
  - Handle revaluation requests (approval queue).
  - Publish results: draft → reviewed → published, with impact preview.
- **Mirror:** student Results show marks, grade and SGPA/CGPA. The faculty course report shows the final grades.

### M9. Finance (`/admin/finance`)

- **Sees:**
  - Collected vs due.
  - **Who has paid and who hasn't** (filters: program, section, status `paid | partial | overdue | on plan | scholarship pending`).
  - Ageing of overdue amounts, payments and receipts.
- **Actions:**
  - Create fee structures per program and category, then assign them to students.
  - Instalment plans (approve student requests).
  - Concessions and scholarships (approval queue).
  - Record an offline payment.
  - Waive a late fee (with reason).
  - Refunds.
  - Reminder campaign: segments, language and channel; parents copied only with student consent.
  - Fee holds tied to hall tickets (M7).
- **KAI:** forecast of likely late payers with reasons, and bank-to-ledger reconciliation suggestions.
- **Mirror:**
  - The student's Fee Payment page shows dues, instalments, receipts and holds.
  - Faculty mentors see a fee-hold alert only if the student shares it.

### M10. Service and support (`/admin/support`)

Already built (Request center, Reply quality). Move it under the new admin navigation, link requests to the related record (a fee or attendance request opens that student's record), and add team and SLA settings.

### M11. Communication (`/admin/announcements`)

- **Actions:**
  - Create an announcement or circular, targeted by audience: everyone, program, section, department, faculty, or students with dues.
  - Schedule it.
  - Require an acknowledgement, and track who has read or acknowledged it.
  - KAI drafts the text from intent and shows the audience size.
- **Mirror:** a notification and a Home card in both portals.

### M12. Audit and settings (`/admin/audit`, `/admin/settings`)

- **Audit log:** every create, publish, override and lock, filterable by user, entity and date. Exportable.
- **Settings:**
  - University branding (brands `ku | smu | kj` already exist).
  - Policies: attendance rule, grading, fee rules.
  - KAI feature switches per portal.
  - Reset demo data.

### Later

- Placements admin: port from the Ken42 reference.
- Hostel, mess and transport admin.
- Admissions.
- Alumni.

## 5a. Admin sidebar

```
Home
Setup          Academic setup · Calendar · Rooms
People         Students · Faculty · Teaching assignments · Roles
Academics      Courses · Timetable · Attendance
Assessment     Assessments · Question bank · Exams · Results
Finance        Fees and payments · Scholarships and concessions
Support        Request center · Reply quality
Communication  Announcements
Settings       Audit log · Settings
```

Update `src/layout/adminNav.ts`; keep `isAdminPath`.

## 6. Admin home (keep it small)

- **"Needs your action":** approval queue counts (leave, timetable changes, revaluations, concessions, question reviews), items waiting to be published, overdue marks entry.
- **Current term status:** one line per module, such as "Timetable published · Attendance 81% · Marks entry 64% · Fees 78% collected".
- **Widget slots** a university can reorder or hide. Store the layout in settings; no complex dashboard builder.

## 7. KAI in the admin portal (assist, never act alone)

All KAI actions are drafts that the admin confirms; every confirm is logged (DESIGN.md §2).

- **Import cleaner:** fixes CSV issues and explains each change.
- **Ask your data:** "Students below 75% in Sem 6 CSE", "Who hasn't paid instalment 2?" Shows a table plus its source.
- **Timetable and exam schedule solver,** with explained conflicts.
- **Impact preview text** for publishes.
- **Anomaly flags:** marks outliers, proxy-attendance patterns, duplicate students, payment mismatches.
- **Announcement drafting,** and summaries of approval requests.

## 8. Build order

Each phase ends with a **demo script**. Do the steps in the admin portal, switch portal, and check the change.

**Phase 0. Foundation**
- Campus store, seed data and selectors (§3).
- `campusApi`, `can()`, audit events, notifications.
- Admin kit (§4): scope bar, list page, wizard, bulk import, publish preview, override, view as, approval queue.
- New admin navigation; service desk moved under Support.
- *Demo:* override any value, see the audit event, undo it.

**Phase 1. Setup and people (the backbone)**
- M0 terms, M1 students and faculty with import, teaching assignments.
- *Demo:* create and publish a term → import 5 students → assign Dr. Mallika K to PSY-301 Sec A → switch to faculty: the course appears → switch to student (view as a new student): the course and faculty appear.

**Phase 2. Courses, timetable, attendance**
- M2, M3, M4.
- *Demo:* publish a timetable change → the student and faculty timetables show "Changed" with a notification. Override Arjun's attendance with a reason → his OS % updates with a note.

**Phase 3. Assessment, exams, results**
- M5, M6, M7, M8.
- *Demo:* extend an assignment deadline for one student → the student sees the new date. Create an exam cycle with a fee-hold rule → Arjun's hall ticket is blocked with the reason. Publish results → the student Results page fills in.

**Phase 4. Finance**
- M9.
- *Demo:* assign a fee structure → the student Fee Payment page shows dues. Record a payment → dues clear and a receipt appears. The unpaid filter updates.

**Phase 5. Communication, audit, settings, home**
- M11, M12, §6.
- *Demo:* send an announcement to Sem 6 CSE → it appears on both portals for that audience only.

## 9. Definition of done for each screen

Follow DESIGN.md §14. In addition:

- It uses the admin kit components, with no one-off tables or wizards.
- It respects the scope bar and `can()`.
- Every write goes through `campusApi`, writes an audit event and notifies affected users.
- It has empty, loading and error states, and works at 1440 wide.
- The mirror is checked: the change is visible in the student and/or faculty portal, using view as.
- `npm run typecheck` and `npm run build:standalone` pass. The standalone output gets a `vedhra-admin-portal.html`, which already exists in `standalone/`, so keep the rename script working.

## 10. Open questions (raise them; don't guess)

1. **Rubina:** frontend-only for now? When does a real backend or API arrive, and what shape will it have?
2. **Salesforce migration:** which data comes across (students, faculty, fees), and in what format? This decides the import templates.
3. **Roles:** which admin roles does the first university need, and is the department scope enough?
4. **Approval hierarchy:** who approves what (HoD vs registrar vs finance) — fixed, or configurable per university?
5. **Override policy:** what can never be overridden (for example, published results after a deadline)? Do overrides need a second approver?
6. **Privacy (India's DPDP Act):** what parents and mentors may see; how long audit data is kept.
7. **Dashboard:** which widgets the first university actually wants.

## 11. Out of scope for now

- A real backend, authentication or SSO.
- Payment gateway integration (record payments manually or with a mock).
- Mobile layout for admin (desktop only).
- Building every university's custom dashboard.
