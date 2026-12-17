# Vedhra Portal Design System

The single source of truth for building the **Vedhra Faculty Portal** and **Vedhra Student Portal** (Ken42 / Ken University). Read this file before writing any UI code.

- **Figma file:** https://www.figma.com/design/ePu5CO29CFC7e9ehtZstKQ/Vedhra-Student---Faculty-Portal (fileKey `ePu5CO29CFC7e9ehtZstKQ`)
- **Figma pages:** `01 Foundations` · `02 Components` · `03 Faculty Screens` · `06 Student · HTML parity` (in progress)
- **Assistant name:** KAI (always uppercase)
- **Status:** Faculty portal redesigned to match the faculty HTML prototype exactly (34 frames: 8 main screens plus their sub-views, dialogs and empty states), with KAI added on top. The earlier 25-screen faculty design and its states page were removed. Student portal is in progress.
- **Content source:** the faculty HTML prototype is the source of truth for screen content, wording, data and structure. Figma applies this design system to it and adds KAI. Copy follows the HTML exactly, so some screens keep its 12-hour times and dashes even where section 8 says otherwise.

When this file and a Figma screen disagree, the Figma screen wins for layout and copy, and this file wins for tokens and rules. Flag the conflict instead of guessing. Screens in `03 Faculty Screens` mirror the HTML prototype, so check the prototype when copy looks off.

---

## 1. Product principles

1. **One clear next step per view.** Each screen has at most one Primary button. Everything else is Secondary.
2. **Show what needs the user, not everything there is.** Counts in the nav and lists are items waiting on the user, not totals.
3. **Prepare the work, let the person decide.** KAI drafts, sorts, flags and suggests. People approve, edit and send.
4. **Status in words, colour as support.** Every coloured badge, dot or bar also has a word or number next to it.
5. **Dense but calm.** Busy screens use 12–16px spacing, small type and quiet borders. Colour is reserved for meaning.
6. **Defaults that are usually right.** Example: attendance starts with everyone present; the teacher unticks absentees.

---

## 2. KAI (AI) rules

These apply to both portals. They are product rules, not suggestions.

### Guardrails
- **Nothing AI-generated reaches students without faculty approval.** No auto-send, no auto-publish. The "Send to students without review" permission is locked off.
- **Faculty make every grading decision.** KAI can draft scores or flag cells; a person confirms.
- **Student-facing answers come only from faculty-approved course content**, always with citations.
- **KAI coaches assignments, never writes them** for students.
- **Every KAI output shows its source** (for example "from attendance, submissions and your timetable · updated 08:02").
- **Privacy is explicit.** Show what KAI can use and what is never shared (the KAI Settings screen was in the removed design and needs redesigning). Data is never used to train models.

### Patterns (use these, don't invent new ones)
| Pattern | Component / screen | When |
|---|---|---|
| Morning brief | Home, `KAI daily brief` block | One short paragraph at the top of Home |
| KAI Insight card | `KAI Insight` (8:213) | Something KAI noticed + why + source + one action + dismiss |
| KAI note | inline `bg/ai-subtle` strip with sparkles icon | A one-line explanation inside a card |
| AI button | `Button` Variant=AI | An action that makes a draft ("Draft check-in", "Draft abstract") |
| Prompt chips | `KAI prompts` row under page header | 2–3 suggested questions in context |
| Floating launcher | `KAI Launcher` (45:264) | On every screen, bottom-right. Collapsed pill (KAI mark + "Ask KAI", no ⌘K hint) opens a small box with 2 page-specific prompts and an input |
| Ask KAI panel | to be redesigned (old `22 Ask KAI` removed) | Right-side 480px panel: question, grouped answer, sources, actions, follow-up chips, composer |
| Suggested slot / draft in place | dashed `bg/brand` border | Showing a proposal inside a grid or list before it's accepted |
| Draft review flow | to be redesigned (old `16.1`–`16.4` removed) | Upload → KAI reads → Review drafts → Publish |
| Status badges | `Badge` Tone=AI | "Draft ready", "Scores drafted", "Suggested" |

**KAI visual language:** sparkles icon, `text/ai` / `bg/ai-subtle` / `border/ai`. Never use AI styling for things that are not KAI.

---

## 3. Design tokens

All values are Figma variables. Use CSS custom properties with these exact names (`/` becomes `-`).

### 3.1 Primitives
```css
:root {
  /* Neutral */
  --neutral-0: #FFFFFF;   --neutral-25: #FAFAF9;  --neutral-50: #F4F4F2;
  --neutral-100: #ECECE9; --neutral-200: #E1E1DD; --neutral-300: #CDCDC8;
  --neutral-400: #A2A29B; --neutral-500: #75756D; --neutral-600: #56564F;
  --neutral-700: #3C3C36; --neutral-800: #262622; --neutral-900: #141412;
  /* Brand (Ken42 blue) */
  --brand-50: #F1F5FD;  --brand-100: #DBE4F7; --brand-200: #B7C8EE;
  --brand-400: #3F64C7; --brand-600: #173B9B; --brand-700: #102D7A; --brand-900: #18264C;
  /* Status */
  --red-50: #FDF1EF;   --red-500: #D4402F;   --red-700: #9E2416;
  --amber-50: #FEF6E6; --amber-500: #D98A07; --amber-700: #875200;
  --green-50: #EDF7F0; --green-500: #2E9A59; --green-700: #1A6638;
}
```

### 3.2 Semantic colours (use only these in components)
```css
:root {
  /* Backgrounds */
  --bg-app: var(--neutral-25);        --bg-surface: var(--neutral-0);
  --bg-subtle: var(--neutral-50);     --bg-muted: var(--neutral-100);
  --bg-inverse: var(--neutral-900);   --bg-inverse-hover: var(--neutral-700);
  --bg-brand: var(--brand-600);       --bg-brand-hover: var(--brand-700);
  --bg-ai: var(--brand-100);          --bg-ai-subtle: var(--brand-50);   --bg-ai-strong: var(--brand-100);
  --bg-danger: var(--red-50);         --bg-warning: var(--amber-50);
  --bg-success: var(--green-50);      --bg-info: var(--brand-50);
  /* Text */
  --text-primary: var(--neutral-900); --text-secondary: var(--neutral-600);
  --text-tertiary: var(--neutral-500);--text-inverse: var(--neutral-0);
  --text-brand: var(--brand-600);     --text-ai: var(--brand-600);       --text-link: var(--brand-600);
  --text-danger: var(--red-700);      --text-warning: var(--amber-700);  --text-success: var(--green-700);
  /* Borders */
  --border-default: var(--neutral-200); --border-subtle: var(--neutral-100);
  --border-strong: var(--neutral-300);  --border-focus: var(--brand-400); --border-ai: var(--brand-200);
  /* Icons */
  --icon-primary: var(--neutral-800); --icon-secondary: var(--neutral-500);
  --icon-inverse: var(--neutral-0);   --icon-brand: var(--brand-600);
  /* Status (dots, bars, accents) */
  --status-danger: var(--red-500);   --status-warning: var(--amber-500);
  --status-success: var(--green-500);--status-info: var(--brand-400);  --status-ai: var(--brand-200);
}
```

**Usage rules**
- Text on coloured status backgrounds uses the `-700` text token (`text/danger` on `bg/danger`), never the `-500`.
- `status/*` (500 values) are for dots, bars, chart accents and icons, not body text.
- Primary buttons: `bg/brand`, hover `bg/brand-hover`, label and icon `text/inverse` / `icon/inverse`.
- Light mode only for now. Keep everything on semantic tokens so dark mode can be added by remapping.

### 3.3 Spacing
`--space-0: 0` · `2` · `4` · `6` · `8` · `12` · `16` · `20` · `24` · `32` · `40` · `48` · `64` (px). There is no 10 or 14. Never use raw values outside this scale.

### 3.4 Radius and corner smoothing
`--radius-xs: 4px` · `sm: 6px` · `md: 8px` · `lg: 12px` · `xl: 16px` · `full: 999px`

- Buttons, inputs, icon buttons, rows inside cards: `md` (8)
- Cards, panels, action bars: `lg` (12)
- Badges, chips, avatars, switches: `full`
- Checkbox: `xs` (4)
- **All radiused shapes use 60% corner smoothing (squircle)** in Figma. In code use `corner-shape: squircle` where supported, or the `figma-squircle` package, with plain `border-radius` as the fallback.

### 3.5 Elevation
Only one shadow, for floating layers (KAI panel, popovers, menus, floating input):
```css
--elevation-overlay: 0 8px 24px -4px rgb(20 20 18 / 0.08), 0 2px 6px 0 rgb(20 20 18 / 0.06);
```
Cards are flat: `bg/surface` + 1px `border/default`. No shadows on cards.

Scrim behind side panels: `rgb(23 26 31 / 0.32)`.

---

## 4. Typography

Font: **Geist** (sans), weights 400 / 500 / 600. Do not use Geist Mono anywhere. Use tabular figures (`font-variant-numeric: tabular-nums`) for all `numeric/*` styles and table numbers.

| Token | Weight | Size / line | Letter spacing | Use |
|---|---|---|---|---|
| `display/lg` | 600 | 32 / 40 | -2.5% | Rare hero numbers |
| `heading/xl` | 600 | 24 / 32 | -2% | Page title |
| `heading/lg` | 600 | 20 / 28 | -1.5% | Section titles |
| `heading/md` | 600 | 16 / 24 | -1% | Card title, panel names |
| `heading/sm` | 600 | 14 / 20 | -0.5% | Card header, small titles |
| `body/md` | 400 | 14 / 22 | 0 | Long reading text |
| `body/sm` | 400 | 13 / 20 | 0 | Default body, table cells |
| `body/xs` | 400 | 12 / 18 | 0 | Meta lines, captions |
| `label/md` | 500 | 13 / 16 | 0 | Names, button labels, row titles |
| `label/sm` | 500 | 12 / 16 | 0 | Chips, small buttons, badges |
| `caption/overline` | 500 | 11 / 16 | +4%, UPPERCASE | Table headers, group labels |
| `numeric/lg` | 600 | 28 / 32 | -2% | Big stats |
| `numeric/md` | 600 | 20 / 24 | -1% | Stat strips |

---

## 5. Icons

- **Library:** Hugeicons free, **stroke-rounded** set (`@hugeicons/core-free-icons` v4.4.0 with `@hugeicons/react`).
- **Sizes and stroke widths are paired.** Always use one of these:

| Size | 12 | 14 | 16 | 20 | 24 |
|---|---|---|---|---|---|
| Stroke | 1 | 1.15 | 1.25 | 1.4 | 1.5 |

- Default: 16 in buttons, rows and inline text · 20 in nav and icon buttons · 24 for empty states and upload zones · 12–14 inside chips and badges.
- Colour comes from the parent: `icon/primary`, `icon/secondary`, `icon/brand`, `icon/inverse` (on Primary buttons), `text/ai` (KAI).
- **Known bug to avoid:** icons inside Primary buttons must be fully `icon/inverse`. Set `stroke: currentColor` on every path so swapped icons inherit the button colour.
- Figma icon components are named `icon/<name>` (for example `icon/calendar`, `icon/sparkles`, `icon/download`). The download icon is Hugeicons **Download 01**. To find the exact Hugeicons export for an icon, inspect the node with the Figma MCP rather than guessing.

---

## 6. Layout

**Desktop frame:** 1440 wide, minimum height 900.

```
┌──────────┬──────────────────────────────────────────────┐
│ Sidebar  │ Top bar (56)  breadcrumb · KAI command bar · bell │
│  248     ├──────────────────────────────────────────────┤
│          │ Content  padding 32 · gap 12                  │
│          │  Page header (title heading/xl + subtitle)    │
│          │  [KAI prompts / tabs / summary strip]         │
│          │  Columns: Left (fill) | Right (320–420 fixed) │
│          │  [Action bar]                                 │
└──────────┴──────────────────────────────────────────────┘
```

| Rule | Value |
|---|---|
| Sidebar width | 248, padding 16, group gap 24 |
| Top bar height | 56, padding 0 24 |
| Content padding | 32 |
| Gap between containers (cards, columns, sections) | **12** |
| Card padding | 16 |
| Card radius / border | 12 / 1px `border/default` |
| Right column width | 320 (Timetable), 340–360 (most), 400 (Students detail), 420 (Thesis) |
| Table rows | 16 horizontal, 12 vertical (header 8). Dense tables: 44px rows |
| List rows inside cards | first row no top padding, last row no divider |
| Button groups | buttons in one group share the widest width |
| Attention Row action | fixed 132 wide |
| Summary strip | one bordered strip, cells separated by 1px `border/subtle` |
| Docked detail panel | full-height, left border, 400 wide (see F05.3 Student detail) |
| Side panel (KAI) | 480 wide, `elevation/overlay`, scrim behind |
| Bottom action bar | bordered card, label/progress left, actions right, one Primary |
| KAI Launcher | `position: fixed`, 24px from the right and bottom of the viewport, above all content except modals |

Responsive layouts are **not designed yet**. Until they are: collapse the right column under the left below 1200px, and collapse the sidebar to icons below 1024px.

---

## 7. Components

Node IDs are in the Figma file, page `02 Components`. Use the Figma MCP (`get_design_context` with the node ID) for exact markup.

| Component | Node | Props / variants | Notes |
|---|---|---|---|
| Button | 6:122 | Variant `Primary \| Secondary \| AI` · Size `md (36) \| sm (32)` · State `Default \| Hover \| Focus \| Disabled` · Label · Icon · Show icon | Padding 0 16, gap 8, radius 8. One Primary per view. AI = KAI drafting action |
| Icon Button | 6:141 | Style `Ghost \| Secondary` · State | 32×32. Only for universal icons: close, more, search, back, bell, chevrons |
| Badge | 6:154 | Tone `Neutral \| Danger \| Warning \| Success \| Info \| AI` · Label | Status only, never clickable. Padding 2 8, height 20 |
| Avatar | 6:163 | Size `sm (24) \| md \| lg` · Initials | Neutral fill, initials |
| Checkbox | 23:193 | State `Unchecked \| Checked \| Indeterminate \| Focus \| Disabled` | 20×20. Indeterminate only for select-all |
| Nav Item | 7:71 | State `Default \| Hover \| Active` · Label · Icon · Count · Show count | 216×34. Count = items waiting on the user |
| Tab | 7:76 | State `Default \| Active` · Label | Hug width, gap 4 in a row, bottom border on the row. Counts as "All · 6" |
| Input | 7:92 | State `Default \| Focus \| Filled` · Icon | Height 36, radius 8 |
| KAI Command Bar | 7:95 | Placeholder | 440×36 in the top bar. Opens with ⌘K |
| Kbd | 7:93 | Keys | Keyboard hint |
| Progress | 7:132 | Tone `Neutral \| Success \| Warning \| Danger` | 6px track. Always show the number in text beside it |
| Sidebar / Faculty | 8:68 | — | Groups: Teaching / Evaluation / Workplace |
| Top Bar | 8:192 | Breadcrumb | Breadcrumb · command bar · notifications |
| Card Header | 8:206 | Title · Link · Show link | Title left, text link right |
| Stat | 8:209 | Label · Value · Meta | Used inside summary strips |
| KAI Insight | 8:213 | Title · Body · Source | Primary + Secondary actions inside |
| List Row | 8:233 | Title · Meta · Show avatar | |
| Attention Row | 9:165 | Title · Meta · Icon | Nested Status badge + Action button (132 fixed) |
| Schedule Item | 9:183 | Time · Title · Meta · Now · KAI prep · Prep label | Today list |
| KAI Launcher | 45:264 | State `Collapsed \| Expanded` · Context · Suggestion 1 · Suggestion 2 | Collapsed: pill, brand KAI mark + "Ask KAI" (the ⌘K Kbd layer is hidden), `border/ai`, `elevation/overlay`. Expanded: 360 wide, radius 16, header (mark, title, page context, close), 2 prompt rows on `bg/ai-subtle`, input with send, privacy footnote |
| Roster Row | 9:196 | Name · Roll · Attendance · KAI note · Note | Checkbox first; status badge last |

**Patterns built from primitives (not yet components; extract them when coding):**
Switch (32×18), Radio (16), Prompt chip, Dot + label status, Stepper (4 steps), Drop zone (dashed `border/strong`), Event card (Amie style: pastel fill, inset 3px accent bar, hue-tinted title and time), Summary strip, Action bar, Date tile (56×56).

### Interaction states
- Focus: 2px `border/focus` ring, outside the element, on every interactive element.
- Hover: buttons darken one step (`bg/brand-hover`); rows get `bg/subtle`.
- Disabled: 40% opacity, no hover.
- Selected row: `bg/info`; selected option card: 1.5px `bg/brand` border.

---

### KAI Launcher behaviour
- Present on every screen in both portals. Hidden while the full Ask KAI panel or a modal is open.
- Collapsed by default. Click or ⌘K opens the Expanded box; Esc or the close icon collapses it.
- Expanded suggestions change per page (for example on Attendance: "Who is close to the 75% line?", "Draft a note to students below 75%").
- Submitting a question, or asking for more detail, opens the full 480px Ask KAI panel with the conversation.
- The collapsed pill must never cover a button. When a sticky action bar or panel footer sits at the bottom, lift the pill 16px above it (`bottom: calc(actionBarHeight + 16px + 24px)`). The expanded box may overlay content, like a popover.
- On screens narrower than 768px, show only the round KAI mark (44×44) without the label.

## 8. Content and writing

- **Sentence case** everywhere: buttons, titles, tabs.
- **No em dashes** (—) in UI copy. Use a full stop, a comma or a middle dot.
- Separator for metadata: ` · ` (middle dot with spaces).
- **Time:** 24-hour, `09:00`. Ranges: `09:00 to 10:00` in prose, `09:00–10:00` in calendar cards.
- **Dates:** `Mon 23 Nov`, `24 Nov 2026`. Relative when recent: "Today", "Yesterday", "2 days ago".
- **Currency:** Indian grouping with ₹: `₹1,12,460`. Short forms `1.12L`, `₹2 lakh`.
- **Buttons say what happens:** "Publish 5 items", "Move and notify", "Draft 6 messages". Never "Submit" or "OK" alone.
- **Numbers with meaning:** "64%, down from 86%", "3 of 5 on time".
- KAI copy: plain, first-person-free, explains why. Example: "Tax deducted rose because your proof for home-loan interest was not submitted by 15 Nov."
- Always label sample or mock data in code fixtures as sample.

---

## 9. Accessibility

- Text contrast AA minimum. Body text uses `text/primary` or `text/secondary`. `text/tertiary` is only for meta at 12px+.
- Status is never colour-only (always a word, number or icon).
- Hit targets at least 32×32; primary actions 36 high.
- Every icon-only button has an `aria-label`.
- Tables use real `<table>` markup with header cells.
- Keyboard: ⌘K opens KAI, Esc closes panels, Tab order follows the visual order, focus is trapped in side panels.

---

## 10. Faculty portal screens

Page `03 Faculty Screens`. Each nav item is one column (labelled on the canvas): the main screen on top, its sub-views stacked below. Link format: `https://www.figma.com/design/ePu5CO29CFC7e9ehtZstKQ/Vedhra-Student---Faculty-Portal?node-id=<id with - instead of :>`

Every frame follows the content and structure of the faculty HTML prototype. KAI additions (prompt chips, KAI notes, KAI Insight cards, AI buttons, the launcher) are layered on top and always show a source; nothing is sent or published without the faculty member.

| Frame | Node | Nav item | From the HTML | KAI added |
|---|---|---|---|---|
| F01 Home | 63:419 | Home | Stats, Course Workbench, Campus Updates, For you right now, Needs Attention, Today, Mid-term review, Quick actions, wellbeing pulse, Meet KAI | Morning brief, prep tags, insight on stuck topic |
| F02 Courses | 62:2 | Courses | 4 course cards, semester filter | Prompts, a note per course |
| F02.1 Course detail · PSY-301 | 74:1769 | Courses | Header with Attendance / Message students, stats, roster with %, weekly schedule | At-risk insight with drafted message, recap note |
| F02.2 Course detail · PSY-305L | 74:2154 | Courses | Empty roster (enrolment open) | Draft lab sheets |
| F03 Attendance · Overview | 62:319 | Attendance | Course switcher, tabs, stats, 7-day chart, class summary, today, pending sessions | Prompts, below-75% insight |
| F03.1 Mark session | 75:2054 | Attendance | Present / Absent / Leave per student, Mark all present, local-draft notice | Voice roll call, leave note |
| F03.2 View / edit session | 75:2376 | Attendance | Same as mark, past session (7/8, one on leave) | |
| F03.3 History | 75:2690 | Attendance | 14 sessions with present / absent / leave, View / edit | Absence-pattern insight |
| F03.4 Leave requests | 75:3297 | Attendance | 2 requests, Approve / Decline, demo notice | Impact note per request |
| F03.5 Leave declined | 75:3536 | Attendance | "Declined (local)" state | |
| F04 Timetable | 65:1159 | Timetable | Week at a glance, date nav, Day / Week / Month | Up next with prep brief, schedule insight |
| F04.1 Day | 76:2652 | Timetable | Tue 24 Nov list | Prep notes, free-time insight |
| F04.2 Month | 76:2921 | Timetable | November grid with "+1 more" | Monthly load insight |
| F05 My Students · Courses | 62:669 | My Students | Courses / Activity tabs, 4 course cards | Follow-up notes |
| F05.1 Course roster | 77:2887 | My Students | Stats incl. PO/CO attainment, select / send bar, 8 students with At risk tags | At-risk insight |
| F05.2 New message | 77:3292 | My Students | Composer with recipients, demo notice, Save draft | Drafted body, tone buttons |
| F05.3 Student detail | 77:3716 | My Students | Profile, attendance, leave and saved messages | KAI summary, draft check-in |
| F05.4 Activity | 77:3973 | My Students | Empty state | Note on suggested follow-ups |
| F06 Exams | 65:1658 | Exams | Schedule strip, Needs Attention, grade distribution, request-type cards | Draft tags, grade insight |
| F06.1 Question papers | 77:4155 | Exams | Table with statuses, pagination | Draft paper insight |
| F06.2 Upload question paper | 77:4509 | Exams | Meta, upload slots, additional documents, local notice | Use KAI draft |
| F06.3 Invigilation requests | 77:4809 | Exams | 2 requests | Clash check per duty |
| F06.4 Invigilation dialog | 78:3752 | Exams | Note, Cancel / Decline / Accept (local) | Clash note, draft relief request |
| F06.5 Evaluation bundle | 78:4066 | Exams | 5 booklets, Resume / Submit bundle | Drafted scores, flagged booklet |
| F06.6 Enter booklet marks | 78:4396 | Exams | Section A/B/C grid, best 2 of 3 rule | Show KAI drafts |
| F07 Internal exam | 65:2155 | Internal exam | Course table, search, sort, pagination | Drafted-scores insight, import |
| F07.1 Enter marks | 79:4164 | Internal exam | Meta, stats, Quiz / Assignment / Mid-term grid | Import from photo |
| F08 Interview | 65:2541 | Interview | Status tabs, filters, applicant table | Applicant brief, suggested questions |
| F08.1 Scoresheet | 79:4617 | Interview | 4 criteria + recommendation, panel notes, applicant card, WAT | Dictate notes, draft scores, question ideas |
| F08.2 Pending evaluations | 79:4961 | Interview | 2 applicants | Draft scores from notes |
| F08.3 Completed | 79:5304 | Interview | 2 applicants, Present | |
| F08.4 Absent | 79:5605 | Interview | 1 applicant, Undo absent | Reschedule suggestion |
| F08.5 No results | 79:5909 | Interview | Filter empty state, Clear filters | |
| F08.6 Empty tab | 79:6136 | Interview | "Nothing in this tab yet" | |

**Shown once, reused with other data:** other courses' detail and roster views, the mid-term question paper upload, the PSY-301 evaluation bundle, and filter combinations on Exams and Interview use the same layouts as the frames above.

**Not in the prototype:** Thesis Management, Payroll, Events and Service & Support appear in the sidebar but have no screens in the HTML, so none are designed yet.

**Faculty sidebar IA (from the HTML)**
- Home
- Academics: Courses · Attendance · Timetable · My Students
- Exams: Exams · Internal exam · Interview
- Thesis Management · Payroll · Events · Service & Support

**Overlay patterns**
| Pattern | Size and position | Footer |
|---|---|---|
| Dialog (modal) | 440–560 wide, centred, radius 16, scrim 32% | `bg/subtle` bar: Cancel left of the main action. Destructive actions use a red Primary (`status/danger`) |
| Toast | `bg/inverse`, bottom centre of the content area, 24px from the bottom | Optional action (Undo, Retry) |
| Empty state | Icon 24, `heading/md` title, one line of `body/sm`, optional Secondary action | |

---

## 11. Student portal (to be designed)

Use the same tokens, type, icons, components and KAI rules. Only the sidebar and content change. Persona from the prototype: **Arjun R**, B.Tech CS, Semester 6.

**Proposed sidebar IA**
- Home
- Learning: My courses · Attendance · Timetable · Exams and results · My faculty
- Career: Career prep · Internships · Placements
- Campus: Events · Clubs · Sports · Hostel and mess · Facility booking · Services
- Account: Fees · Feedback and surveys · Support

**Planned student KAI features**
- Ask KAI about a course: answers only from faculty-approved material, with citations
- Material finder and study kit (summary, flashcards, practice set) from published content
- Attendance what-if planner ("If I miss Friday, where does Cognitive land?")
- Exam study planner built from the timetable and syllabus
- Assignment coach (explains and checks, never writes the answer)
- Résumé intelligence: section reorder, "lead each bullet with an action verb and a number"
- Job match: paste a job description, KAI picks the most relevant verified projects
- Talk to KAI about career paths; alumni search ("who runs a bakery in Bangalore?")
- Draft an invite to classmates or a group
- Personalise KAI consent with an explicit shared / never-shared list (phone, email, grades, LinkedIn and messages never shared)

---

## 12. Building with Claude Code

### Setup
1. Connect the Figma MCP and use this file key. Read component specs from `02 Components` and screens from `03 Faculty Screens` with `get_design_context`.
2. Create `tokens.css` from section 3 exactly. Map to Tailwind theme (or your styling system) using the CSS variables. Do not hard-code hex values in components.
3. Load Geist (400/500/600) and Hugeicons stroke-rounded.

### Build order
1. Tokens, typography, icon wrapper (size → stroke map)
2. Primitives: Button, Icon Button, Badge, Avatar, Checkbox, Switch, Radio, Input, Tab, Kbd, Progress
3. Shell: Sidebar, Top Bar with KAI command bar, page layout (content + right column), Card, Card Header, Action bar
4. Composites: Stat strip, KAI Insight, KAI note, Prompt chips, Attention Row, List Row, Schedule Item, Roster Row, Table
5. Faculty screens in column order F01 → F08, main screen first, then its sub-views
6. Ask KAI panel and KAI Settings (not yet redesigned against the HTML)

### Definition of done for each screen
- [ ] Only semantic tokens; spacing on the scale; container gap 12; card padding 16
- [ ] One Primary button; button groups share width
- [ ] Icons at 12/14/16/20/24 with matching stroke; Primary button icons are white
- [ ] Every KAI output shows a source and needs a human action to send or publish
- [ ] Status shown in words, not colour only
- [ ] No em dashes; 24-hour times; ₹ with Indian grouping
- [ ] Keyboard and focus states work; icon buttons labelled
- [ ] Matches the Figma screen at 1440 wide and the HTML prototype's content
