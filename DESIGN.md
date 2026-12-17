# Vedhra Portal Design System · v3

The single source of truth for building the **Vedhra Faculty Portal** and the **Vedhra Student Portal** (Ken42 / Ken University). Read this file before writing any UI code.

- **Figma file:** https://www.figma.com/design/ePu5CO29CFC7e9ehtZstKQ/Vedhra-Student---Faculty-Portal (fileKey `ePu5CO29CFC7e9ehtZstKQ`)
- **Figma pages:** `01 Foundations` · `02 Components` · `03 Faculty Screens` · `04 Student Screens`
- **Frame links:** `https://www.figma.com/design/ePu5CO29CFC7e9ehtZstKQ/Vedhra-Student---Faculty-Portal?node-id=<node id with - instead of :>`
- **Assistant name:** KAI (always uppercase)
- **Status (26 Nov 2026):** design complete for desktop on both portals, plus a 5-screen mobile pass for students.
  - Faculty: 111 frames in 14 columns.
  - Student: 84 frames in 25 columns (23 sidebar destinations, System states, Mobile).
  - Every tab, view toggle and KAI state has its own frame.
- **Content sources:** the faculty HTML prototype, the student HTML prototype and `vedhra-faculty-portal.html` (Service & Support) are the source of truth for structure and copy. Figma applies this system to them and adds KAI.

When this file and a Figma frame disagree, the frame wins for layout and copy, and this file wins for tokens and rules. Flag the conflict instead of guessing.

---

## 1. Product principles

1. **One clear next step per view.** At most one Primary button per screen; everything else is Secondary or AI.
2. **Show what needs the person, not everything there is.** Nav counts and list counts are items waiting on the user.
3. **KAI does the work up to the decision; the person decides.** Applies to both portals.
4. **Status in words, colour as support.** Every coloured badge, dot or bar has a word or number beside it.
5. **Dense but calm.** 12–16px spacing, small type, quiet borders. Colour is reserved for meaning.
6. **Defaults that are usually right.** Example: attendance starts with everyone present.
7. **No gradients anywhere.** Solid colours only (the morning/day brief uses solid `bg/brand`).

---

## 2. KAI (AI) rules

### 2.1 Guardrails (both portals)
- **Nothing is sent, booked, paid, published or submitted without the person confirming.** KAI drafts; people approve.
- **Faculty make every grading decision.** KAI can draft scores or flag cells; a person confirms.
- **Student answers come only from faculty-published material and the student's own records**, always with sources. If the material doesn't cover it, KAI says so.
- **KAI coaches, never does graded work.** It explains, quizzes and checks drafts against rubrics. It never writes code, reports, survey answers, "Why us?" answers or graded submissions, and never invents résumé facts or numbers.
- **KAI can't change marks.** "Explain my marks" and recheck requests go to the lecturer.
- **Every KAI output shows its source** ("from your timetable, attendance and course material · updated 08:00").
- **Privacy is explicit.** KAI Settings (F13, S23) lists what KAI can use and what is never shared. Students: phone, email, grades (with clubs, recruiters, classmates), LinkedIn, private messages and wellbeing check-ins are never shared. Wellbeing sharing with a counsellor is off by default. Data is never used to train models.
- **KAI never sees payment credentials** (card, UPI PIN). Payments happen on the bank page.

### 2.2 The five AI layers
Every screen in both portals uses these layers. Order = how much control the person keeps (layer 1 is the most automatic, layer 5 is always present).

| # | Layer | What it does | Visual pattern | Rule |
|---|---|---|---|---|
| 1 | **Proactive** | Surfaces the next useful thing unasked | Morning brief (faculty) / Day brief (student) popup + header pill · KAI hint strips in cards · KAI notes · KAI Insight cards | Suggests only |
| 2 | **In-context actions** | One click on what's on screen | `Button` Variant=AI (sparkles) · "Ask about this" chips | Suggests or drafts |
| 3 | **Conversation** | Ask anything, scoped to the page | KAI Prompt Bar under every page header · KAI Launcher (bottom right) · ⌘K command bar · Ask KAI panel (480) · Ask this course | Answers with sources |
| 4 | **Draft and confirm (KAI tasks)** | The person tells KAI a task; KAI does the legwork | KAI Task Panel (480, right) · fields marked "from your chat" · before/after suggestions with Use this / Edit / Skip | One Confirm finishes it |
| 5 | **Trust and control** | Shows where answers come from | Source chips · "What KAI used" · integrity lines · KAI Settings | Always visible |

### 2.3 Patterns (use these, don't invent new ones)
| Pattern | Component / frame | Spec |
|---|---|---|
| Morning brief (faculty) | F01g, F01h, F01i | Pops up once on login (can be turned off), 680 wide, centred in the viewport. **Solid `bg/brand` header** (no gradient), white text, context chips, 3-segment progress, numbered priorities (first one `bg/info` + Primary), "Also today" strip, source line, footer: Show on login · Tune brief · Got it. Afterwards lives as a solid `bg/brand` "Morning brief · 3" pill in the top bar with a dropdown |
| Day brief (student) | S01.1 + "Your day · 3" pill on S01 | Same pattern as the faculty brief, student content |
| KAI Prompt Bar | `KAI Prompt Bar` 101:233 | Under every page header: 44px input "Ask KAI about <page>…", AI "Ask" button, 3 `KAI Suggestion` pills (2 Ask = search icon, 1 Draft = pencil icon). On 21 faculty and 43 student frames. Not on Home, Ask KAI or KAI Settings |
| KAI Launcher | 45:264 | Every screen, fixed 24px from bottom-right. Hidden while a panel or modal is open |
| Ask KAI panel | K01–K04 · S22.1–S22.4 | 480 right panel over a 32% scrim: question, grouped answer, sources, "Updated · suggestions only", actions, follow-ups, composer. States: Launcher open, Answer, Thinking (visible steps + skeleton + Stop), Can't answer (says what it can do instead) |
| **KAI Task Panel** | `KAI Task Panel` 194:15009 | 480 right panel over a 32% scrim. Header (KAI mark, "KAI task", context, badge "Ready for your OK", close) → student's command → **What KAI did** (ticks; amber alert for anything needing attention) → **Result preview** (1.5px `border/ai`) → optional **Needs you** (`bg/warning`) → footer: Primary confirm (fills width) + Edit + one line of what happens. Undo for 24 hours where possible |
| KAI Insight card | 8:213 | Something KAI noticed + why + source + one action + dismiss |
| KAI note | inline | `bg/ai-subtle`, sparkles 14 in `text/ai`, one line, optional link |
| KAI hint in a card | Course Card "Hint" | Every course card shows its one most useful next step, so card rows stay even |
| Draft-in-place | dashed `bg/brand` border | A proposal inside a grid before it's accepted |
| Status badges | `Badge` Tone=AI | "Draft", "Suggested by KAI", "Filled by KAI", "Ready for your OK" |

**KAI visual language:** sparkles icon, `text/ai` / `bg/ai` / `bg/ai-subtle` / `border/ai`. Never use AI styling for things that are not KAI.

---

## 3. Design tokens

All values are Figma variables (collections: Primitives 28 · Color 39 · Spacing & Radius 19), documented on `01 Foundations`. Use CSS custom properties with these exact names (`/` becomes `-`).

### 3.1 Primitives
```css
:root {
  --neutral-0: #FFFFFF;   --neutral-25: #FAFAF9;  --neutral-50: #F4F4F2;
  --neutral-100: #ECECE9; --neutral-200: #E1E1DD; --neutral-300: #CDCDC8;
  --neutral-400: #A2A29B; --neutral-500: #75756D; --neutral-600: #56564F;
  --neutral-700: #3C3C36; --neutral-800: #262622; --neutral-900: #141412;
  --brand-50: #F1F5FD;  --brand-100: #DBE4F7; --brand-200: #B7C8EE;
  --brand-400: #3F64C7; --brand-600: #173B9B; --brand-700: #102D7A; --brand-900: #18264C;
  --red-50: #FDF1EF;   --red-500: #D4402F;   --red-700: #9E2416;
  --amber-50: #FEF6E6; --amber-500: #D98A07; --amber-700: #875200;
  --green-50: #EDF7F0; --green-500: #2E9A59; --green-700: #1A6638;
}
```

### 3.2 Semantic colours (use only these in components)
```css
:root {
  --bg-app: var(--neutral-25);        --bg-surface: var(--neutral-0);
  --bg-subtle: var(--neutral-50);     --bg-muted: var(--neutral-100);
  --bg-inverse: var(--neutral-900);   --bg-inverse-hover: var(--neutral-700);
  --bg-brand: var(--brand-600);       --bg-brand-hover: var(--brand-700);
  --bg-ai: var(--brand-100);          --bg-ai-subtle: var(--brand-50);   --bg-ai-strong: var(--brand-100);
  --bg-danger: var(--red-50);         --bg-warning: var(--amber-50);
  --bg-success: var(--green-50);      --bg-info: var(--brand-50);
  --text-primary: var(--neutral-900); --text-secondary: var(--neutral-600);
  --text-tertiary: var(--neutral-500);--text-inverse: var(--neutral-0);
  --text-brand: var(--brand-600);     --text-ai: var(--brand-600);       --text-link: var(--brand-600);
  --text-danger: var(--red-700);      --text-warning: var(--amber-700);  --text-success: var(--green-700);
  --border-default: var(--neutral-200); --border-subtle: var(--neutral-100);
  --border-strong: var(--neutral-300);  --border-focus: var(--brand-400); --border-ai: var(--brand-200);
  --icon-primary: var(--neutral-800); --icon-secondary: var(--neutral-500);
  --icon-inverse: var(--neutral-0);   --icon-brand: var(--brand-600);
  --status-danger: var(--red-500);   --status-warning: var(--amber-500);
  --status-success: var(--green-500);--status-info: var(--brand-400);  --status-ai: var(--brand-200);
}
```

**Usage rules**
- Text on coloured status backgrounds uses the `-700` text token (`text/danger` on `bg/danger`), never `-500`.
- `status/*` are for dots, bars, chart accents and icons, not body text.
- Primary buttons: `bg/brand`, hover `bg/brand-hover`, label and icon `text/inverse` / `icon/inverse`.
- **No gradients.** The earlier brief gradient token was removed; use `bg/brand`.
- Light mode only for now; semantic tokens everywhere so dark mode is a remap.

### 3.3 Spacing
`0 · 2 · 4 · 6 · 8 · 12 · 16 · 20 · 24 · 32 · 40 · 48 · 64` (px). No 10 or 14.

### 3.4 Radius and corner smoothing
`xs 4` · `sm 6` · `md 8` · `lg 12` · `xl 16` · `full 999`. Buttons, inputs, rows in cards: `md`. Cards, panels: `lg`. Dialogs, briefs, mobile frames: 16–32. Badges, chips, avatars, switches: `full`. Checkbox: `xs`. **All radiused shapes use 60% corner smoothing** (code: `corner-shape: squircle` or `figma-squircle`, plain `border-radius` fallback).

### 3.5 Elevation
One shadow, for floating layers only (panels, popovers, menus, dialogs, launcher):
```css
--elevation-overlay: 0 8px 24px -4px rgb(20 20 18 / 0.08), 0 2px 6px 0 rgb(20 20 18 / 0.06);
```
Cards are flat (`bg/surface` + 1px `border/default`). Scrim behind panels and dialogs: `rgb(23 26 31 / 0.32)`, covering the full viewport from x 0, y 0.

---

## 4. Typography

**Geist** 400 / 500 / 600. No Geist Mono. Tabular figures for `numeric/*` and table numbers.

| Token | Weight | Size / line | Tracking | Use |
|---|---|---|---|---|
| `display/lg` | 600 | 32 / 40 | -2.5% | Rare hero numbers |
| `heading/xl` | 600 | 24 / 32 | -2% | Page title, big results (₹34,200, 73.5%) |
| `heading/lg` | 600 | 20 / 28 | -1.5% | Section titles, mobile page title |
| `heading/md` | 600 | 16 / 24 | -1% | Card titles, stat values |
| `heading/sm` | 600 | 14 / 20 | -0.5% | Card headers |
| `body/md` | 400 | 14 / 22 | 0 | Long reading |
| `body/sm` | 400 | 13 / 20 | 0 | Default body, table cells |
| `body/xs` | 400 | 12 / 18 | 0 | Meta, captions, sources |
| `label/md` | 500 | 13 / 16 | 0 | Names, row titles, buttons |
| `label/sm` | 500 | 12 / 16 | 0 | Chips, small buttons, badges |
| `caption/overline` | 500 | 11 / 16 | +4%, UPPERCASE | Table headers, eyebrows, group labels |
| `numeric/lg` | 600 | 28 / 32 | -2% | Big stats |
| `numeric/md` | 600 | 20 / 24 | -1% | Stat strips |

---

## 5. Icons

- **Hugeicons free, stroke-rounded** (`@hugeicons/core-free-icons` + `@hugeicons/react`). Figma components are `icon/<name>`.
- **Size → stroke:** 12 → 1 · 14 → 1.15 · 16 → 1.25 · 20 → 1.4 · 24 → 1.5.
- Defaults: 16 in buttons and rows · 20 in nav and icon buttons · 24 in empty states · 12–14 in chips.
- Icons inside Primary buttons are fully `icon/inverse`; AI buttons use `icon/brand`. Use `stroke: currentColor`.
- Available in the library: home, book, calendar, users, attendance, exam, thesis, wallet, event, support, search, bell, sparkles, arrow-right, chevron-down/right/left, more, plus, filter, mic, upload, file, send, check, close, alert, clock, location, message, mail, chart, camera, edit, quiz, interview, settings, sidebar, sort, download, copy, trend-up/down, command, attach, refresh, student, layers, slides, idea, target, flash, eye, logout, user, link, ai-brain, task, grid.

---

## 6. Layout

### 6.1 Desktop (1440 wide, min height 900)
```
┌──────────┬────────────────────────────────────────────────┐
│ Sidebar  │ Top bar 56 · breadcrumb · KAI command bar · bell │
│  248     ├────────────────────────────────────────────────┤
│          │ Content · padding 32 / 24 · gap 12               │
│          │  Page header (eyebrow? · title · subtitle · actions)│
│          │  KAI Prompt Bar                                  │
│          │  Tabs / section tabs                             │
│          │  Stats strip                                     │
│          │  Columns: Left (fill) | Right (300–400 fixed)    │
└──────────┴────────────────────────────────────────────────┘
                                         KAI Launcher (fixed)
```
| Rule | Value |
|---|---|
| Container gap | 12 |
| Card padding / radius | 16 / 12 |
| Right column | 300 (Timetable, KAI settings) · 340–360 (most) · 380–400 (planners, Résumé) |
| Side panels (Ask KAI, KAI task, booking sheet) | 480 wide, full height, left border, overlay shadow, scrim |
| Dialogs | 440–560 wide, centred in the viewport (not the page) |
| Panel in a list (Support KAI) | 424 × 640, anchored top-right under the header |
| Rows in narrow right columns | No per-row buttons (the whole row is the tap target) |
| Card grids | Equal heights per row (Course Card is a fixed 259 with a spacer above the action) |

### 6.2 Mobile (students, 390 × 844)
Status bar · app bar (eyebrow, `heading/lg` title, bell, avatar) · content (16 side padding, gap 12, 96 bottom padding) · tab bar (76 high, fixed): **Home · Courses · Timetable · Ask KAI (centre, KAI mark) · More**. Sticky Primary actions sit 56 above the tab bar. Below 768px the launcher becomes the Ask KAI tab.

Responsive in-between sizes are not designed: collapse the right column under the left below 1200px, and the sidebar to icons below 1024px.

---

## 7. Components

Page `02 Components`, 8 sections: Icons · Actions · Inputs & selection · Data display · Navigation · Lists & rows · Feedback & overlays · KAI. Read exact markup with the Figma MCP (`get_design_context` on the node).

| Component | Node | Props / variants | Notes |
|---|---|---|---|
| Button | 6:122 | Variant `Primary · Secondary · AI` · Size `md 36 · sm 32` · State · Label · Icon · Show icon | One Primary per view; groups share the widest width; AI = KAI action |
| Icon Button | 6:141 | Style `Ghost · Secondary` · State | 32×32, universal icons only |
| Input | 7:92 | State `Default · Focus · Filled` · Icon | 36 high |
| Checkbox | 23:193 | `Unchecked · Checked · Indeterminate · Focus · Disabled` | 20×20 |
| Date Picker | 101:290 | | Monday first, presets, Clear + Apply |
| KAI Command Bar | 7:95 | Placeholder | Top bar, ⌘K |
| Kbd | 7:93 | Keys | |
| **Pulse Check** | 170:403 | State `Unanswered · Answered` · Question · Option 1–3 | Private check-in. Student: "How are you feeling this week?" Good / Okay / Rough. Faculty: "How’s your teaching week?" Good / Okay / Heavy. Only the person sees the answer |
| Badge | 6:154 | Tone `Neutral · Danger · Warning · Success · Info · AI` | Status only |
| Avatar | 6:163 | Size `sm · md · lg` · Initials | |
| Progress | 7:132 | Tone | 6px; always show the number beside it |
| Stat | 8:209 | Label · Value · Meta | Inside stats strips |
| Card Header | 8:206 | Title · Link · Show link | Link is a short action ("All", "Calendar"), never a sentence |
| **Course Card** | 170:334 | Code · Credits · Title · Faculty · Syllabus % · Attendance · Hint · Show hint · Action | Fixed 259 high; set the syllabus bar length to match Syllabus %; one KAI hint per course |
| **Opportunity Card** | 170:361 | Initials · Title · Organisation · Details · Status · Reason · Show reason · Show status · Action | Internships, research, events, clubs, facilities. The KAI reason says why it fits |
| Sidebar / Faculty | 8:68 | | Home · Academics · Exams · Thesis, Payroll, Events, Service & Support |
| **Sidebar / Student** | 168:254 | | All 21 items visible in the component. On a screen, hide the items of closed groups and swap the group chevron. Academics open by default; Career or Campus Life opens when it holds the current page. Counts: Attendance 1, Internships 1, Fee Payment 1 |
| Top Bar | 8:192 | Breadcrumb | |
| Nav Item | 7:71 | State `Default · Hover · Active` · Label · Icon · Count · Show count | |
| Tab | 7:76 | State `Default · Active` · Label | Counts as "Open · 4" |
| Menu / Menu Item | 100:236 / 100:235 | | Radius 12, 4px padding, overlay shadow |
| Stepper | 100:251 | | Fee payment uses a 4-step stepper pattern |
| List Row | 8:233 | Title · Meta · Show avatar | |
| Attention Row | 9:165 | Title · Meta · Icon · nested Status + Action (132) | Hide the Action in narrow right columns |
| Schedule Item | 9:183 | Time · Title · Meta · Now · KAI prep · Prep label | |
| Roster Row | 9:196 | | Faculty only |
| Toast | 100:212 | Tone `Success · Error` | Bottom centre, 24px up |
| Inline Alert | 100:213 | Title · Body | Validation and blocked submits |
| Dialog | 101:266 | Title · Description | Cancel + one Primary |
| KAI Insight | 8:213 | Title · Body · Source + nested actions | |
| KAI Launcher | 45:264 | State `Collapsed · Expanded` · Context · Suggestion 1–2 | |
| KAI Prompt Bar | 101:233 | Placeholder · Suggestion 1–3 (swap) · Show suggestion 1–3 | Swap 101:222 (Ask) or 101:227 (Draft) |
| KAI Suggestion | 101:232 | Intent `Ask · Draft` · Label | |
| **KAI Task Panel** | 194:15009 | Context · Command · Result title · Note | Steps and preview rows are edited per task. The 13 task frames still use drawn copies: swap them to instances when building |

**Patterns built from primitives (extract when coding):** Switch (36×20), Radio (16), filter chips (selected = `bg/brand`), chips (`muted · ai · warn · ok · bad`), stats strip, table (header `bg/subtle`, 8/12 padding), week grid (60px hours, today column `bg/ai-subtle`, red now-line), month grid, timeline (10px dots: done `status/success`, current `bg/brand`, next outlined), skeleton (`bg/muted`, radius 6), status banner, mobile tab bar.

### Interaction states
- Focus: 2px `border/focus` ring outside the element.
- Hover: buttons one step darker; rows `bg/subtle`.
- Disabled: 40% opacity (also used for "Send reply" before typing).
- Selected row or option: `bg/info` + 1.5px `bg/brand` border.
- Past items (timetable, day view): 50% opacity.

---

## 8. Content and writing

- Sentence case everywhere. No em dashes in UI copy (use a full stop, comma or ` · `).
- 24-hour time: `09:00`; ranges `09:00 to 10:00` in prose, `09:00–10:00` in calendar cards.
- Dates: `Wed 25 Nov`, `25 Nov 2026`; relative when recent.
- Currency: ₹ with Indian grouping (`₹1,12,460`, `₹34,200`).
- Buttons say what happens: "Send request and pay ₹17,100", "Add all to my timetable", "Book room and send invites".
- Numbers with meaning: "71.4% → 69.0%", "3 of 4 requirements covered".
- KAI copy explains why and names its source. It admits limits: "I can’t see the question paper, and I won’t guess what’s on it."
- Typographic apostrophes and quotes (’ “ ”).
- Sample data is labelled: screens not in the HTML carry a "Sample data … confirm with the product team" note.

---

## 9. Accessibility

- AA contrast; `text/tertiary` only for meta at 12px+.
- Status never colour-only.
- Hit targets ≥ 32×32; primary actions 36 high (44 on mobile).
- Icon-only buttons have `aria-label`. Tables use `<table>` with header cells.
- Keyboard: ⌘K opens KAI, Esc closes panels, focus trapped in panels and dialogs, Tab order follows visual order.

---

## 10. Faculty portal screens

Page `03 Faculty Screens`, one column per sidebar item, main screen on top. Persona: **Mallika K**, Assistant Professor, Psychology (3 courses, 230 students). Rule: KAI prepares, faculty decide.

**Sidebar IA:** Home · Academics (Courses, Attendance, Timetable, My Students) · Exams (Exams, Internal exam, Interview) · Thesis Management · Payroll · Events · Service & Support.

| Column | Frames (node) | KAI highlights |
|---|---|---|
| **1 Home** | F01 Home · Teaching 85:6021 · F01 Campus & you 85:6568 · F01g Morning brief on login 122:16502 · F01h Morning brief from header 122:16933 · F01i Tune morning brief 122:17390 · F01a Profile menu 95:12057 · F01b Notifications 101:16246 · F01c Search and command bar 101:16703 · F01f Date picker 110:14807 · F01d Past date 109:14343 · F01e About this data 109:14618 · Setup 90:6686 / 90:7110 · Closure 90:7419 / 90:7831 | Solid-blue morning brief (3 priorities, ~12 min), header pill, Tune panel; Home has 3 semester phases × 2 tabs |
| **2 Courses** | F02 62:2 · F02.1 Overview 112:15213 · F02.2 no roster 114:16662 · F02.3 Plan course 112:15659 · F02.4–F02.7 Prepare session (Upload 91:9306 → KAI reading 91:9617 → Review drafts 91:9866 → Publish 91:10197) · F02.8 Create quiz 113:15608 · F02.9 Create assignment 113:16047 · F02.10 Evaluate 113:16321 · F02.11 Discussion summary 113:16656 · F02.12 AI Insights 113:16930 · F02.13 AI settings 113:17329 | Course hub tabs Overview · Sessions · Assessments · Discussion · AI Insights · Settings, all designed |
| **3 Attendance** | F03 62:319 · F03a switcher 95:11760 · F03.1 Mark 75:2054 · F03.1a toast 93:9299 · F03.2 Edit 75:2376 · F03.3 History 75:2690 · F03.4 Leave 75:3297 · F03.4a approved 94:10419 · F03.5 declined 75:3536 | Voice roll call, leave impact |
| **4 Timetable** | F04 Week 65:1159 · F04.1 Day 76:2652 · F04.2 Month 76:2921 · F04.3 KAI teaching plan 92:8952 · F04.4 Apply plan 92:9288 | Prep briefs, plan applied with confirmation |
| **5 My Students** | F05 62:669 · F05.1 Roster 77:2887 · F05.1a 94:10795 · F05.2 New message 77:3292 · F05.3 Detail 77:3716 · F05.4 Activity 77:3973 · F05.4a 94:10618 | Drafted check-ins |
| **6 Exams** | F06 65:1658 · F06a list 94:11118 · F06b empty day 94:11520 · F06c date picker 101:14316 · F06.1 Papers 77:4155 · F06.2 Upload 77:4509 · F06.2a 93:11253 · F06.2b 95:11528 · F06.3 Invigilation 77:4809 · F06.4 dialog 86:448 · F06.4a 94:11887 · F06.5 Bundle 78:4066 · F06.5a blocked 93:10988 · F06.5b Set up KAI checking 126:17842 · F06.6 Booklet marks 78:4396 · F06.6a toast 93:9570 · F06.6b KAI scored 126:17538 | KAI scores answers against the model answer; faculty approve |
| **7 Internal exam** | F07 65:2155 · F07.1 Enter marks 79:4164 · F07.1a 93:9975 · F07.1b 93:10353 | Import marks from a photo |
| **8 Interview** | F08 65:2541 · F08.1 Scoresheet 79:4617 · F08.1a 93:10747 · F08.1b KAI scores from transcript 125:17220 · F08.1c Record/upload 125:17550 · F08.2 Pending 79:4961 · F08.3 Completed 79:5304 · F08.4 Absent 79:5605 · F08.5 No results 79:5909 · F08.6 Empty tab 79:6136 | All 4 tabs + empty states |
| **9 Thesis** | F09 88:5959 · F09.1 Chapter pre-read 102:13982 | Sample data |
| **10 Payroll** | F10 88:6512 · F10.1 Upload proof 101:14902 | Sample data |
| **11 Events** | F11 For you 88:6910 · F11.1 Register 101:15258 · F11.2 All events 196:41216 · F11.3 Registered 196:41572 | Sample data; all 3 tabs |
| **12 Service & Support** | F12 Request history 154:18085 · F12a Open 196:41873 · F12b Waiting on you 196:42208 · F12c Resolved 196:42543 · F12.1 Raise a request (KAI panel) 155:18294 · F12.2 KAI answers 155:18827 · F12.3 Pick a topic 155:19308 · F12.4 Pick a visit time 155:19774 · F12.5 Check the draft 155:20264 · F12.6 Request raised 155:20768 · F12.7 Request · Waiting on you 156:19705 · F12.8 Request · New 156:20018 · F12.9 Request · Closed by KAI 156:20318 | Matches `vedhra-faculty-portal.html`: stats, tabs, filters, 8 requests; KAI panel 424×640 drafts the request, "Nothing reaches a team until you choose Raise request"; reply suggestions on detail pages, "KAI never sends it for you" |
| **13 Ask KAI** | K01 Launcher open 91:7370 · K02 Answer 91:7829 · K03 Thinking 91:8355 · K04 Can’t answer 91:8820 | |
| **14 KAI Settings** | F13 102:14491 | Personalise, can use / never shared, send-without-review locked off |

Faculty AI layer audit (manual → KAI-first): morning brief popup + pill; Service & Support request drafted by KAI; interview scores from transcript; exam answers scored against the model answer with similarity flags; course plan, session prep, quiz, assignment, evaluation and discussion summaries; voice roll call; marks from a photo; KAI teaching plan; drafted check-ins; payroll certificate reading; event abstract drafts; thesis pre-read comments.

---

## 11. Student portal screens

Page `04 Student Screens`, 25 columns. Persona: **Arjun R**, B.Tech Computer Science, Semester 6, Section A, hosteller (Block C, Room 214). Rule: KAI coaches and does the legwork, the student does the work and decides.

**Sidebar IA (`Sidebar / Student`):** Home · Academics (My Courses, Attendance, Timetable, My Faculty, Exams, Results, Research) · Career (Career Prep, Internships, Placements) · Campus Life (Hostel, Mess, Campus Services, Events, Club Activity, Sports, Facility Booking) · Fee Payment · Feedback & Surveys · Support. Academics pages also carry section tabs (My Courses · Attendance · Timetable · My Faculty · Exams · Results).

| Column | Frames (node) | What it shows | KAI |
|---|---|---|---|
| **1 Home** | S01 173:917 · S01.1 Day brief on login 173:1472 · S01.2 KAI task · Plan my week 190:10176 | Stats (CGPA 8.80, attendance 82%, fees ₹34,200, on track), today's classes, next actions, campus updates, quick actions, Pulse Check | Day brief + "Your day · 3" pill, study-plan insight, "For you right now", Ask KAI prompts |
| **2 My Courses** | S02 173:2031 · S02.1 Ask KAI 173:2397 · S02.1a Overview 195:14440 · S02.1b Materials 195:14746 · S02.1c Assignments 195:15132 | 6 Course Cards (equal height, every card has a hint); course hub tabs Overview · Materials · Assignments · Ask KAI | Ask this course (only from the lecturer's material, with page sources), Quiz me, Make flashcards, Catch me up, Summarise, rubric checklist ("never writes it for you") |
| **3 Attendance** | S03 176:2160 · S03.1 What-if planner 176:2555 · S03.2 KAI task · Duty leave 190:10657 | By-course table, recent sessions, "Something looks wrong?" | What-if scenarios, planner, duty leave drafted |
| **4 Timetable** | S04 Week 176:2825 · S04.1 KAI task · Team meeting 190:11146 · S04.2 Day view 196:19673 | Week grid (today column tinted, red now-line, past faded), next class, free time | Free-slot suggestions, team meeting booked across 4 timetables |
| **5 My Faculty** | S05 176:3212 · S05.1 Book office hours 176:3610 · S05.2 KAI task · Extension request 190:11621 | Lecturer cards with hours and cabins | Questions drafted from the student's doubts; extension email that asks the student for the reason |
| **6 Exams** | S06 List 177:3172 · S06.1 Study planner 177:3566 · S06.2 KAI task · Practice paper 190:12085 · S06.3 Calendar view 196:20112 | 8 papers 9–18 Dec | 12-day study plan, readiness by subject (a guide, not a prediction), practice paper |
| **7 Results** | S07 177:3832 · S07.1 Explain my marks 177:4192 · S07.2 KAI task · Recheck request 190:12561 | CGPA, SGPA by semester, graded so far | CGPA what-if, question-by-question explanation, honest recheck draft ("KAI can’t change marks") |
| **8 Research** | S08 For you 177:4441 · S08.1 All projects 195:15468 · S08.2 My applications 195:15833 | Sample data | Projects matched to strengths, "Prepare me" |
| **9 Career Prep** | S09 All updates 178:4074 · S09.1 Résumé assistant 178:4429 · S09.2 KAI task · Mock interview 191:11623 · S09.3 Announcements 196:16480 · S09.4 Events 196:16749 · S09.5 Notifications 196:17072 · S09.6 My activity 196:17421 | Feed, résumés, mentorship, events | Before/after suggestions with "only use these numbers if they’re true" |
| **10 Internships** | S10 178:4720 · S10.1 Job match 178:5095 · S10.2 KAI task · Weekly log 191:11993 · S10.3 KAI task · Apply 191:12380 | Active internship, weekly log, applications, recommendations | Job match against verified courses and projects only; "Why Flipkart?" left to the student |
| **11 Placements** | S11 178:5359 | Opt in / opt out, eligibility check, cycle dates | Explains eligibility; "Not sure yet?" prompts |
| **12 Hostel** | S12 179:4994 · S12.1 KAI task · Report an issue 191:12692 | Sample data | Ticket with a visit time while the student is in class |
| **13 Mess** | S13 Today 179:5372 · S13.1 KAI task · Mess-off 191:13058 · S13.2 This week 196:17774 · S13.3 Mess-off 196:18101 · S13.4 Feedback 196:18406 | Sample data | Mess-off linked to the night-out |
| **14 Campus Services** | S14 179:5685 · S14.1 Night-out request 179:6038 | Night-out and issue requests | Form filled "from your chat", KAI checked curfew and clashes |
| **15 Events** | S15 180:5716 · S15.1 KAI task · RSVP 191:13378 | Featured event, this week, RSVPs | "Why this is for you", clash warnings |
| **16 Club Activity** | S16 180:6115 | Your club, discover clubs | Clubs that meet when you're free; never shares grades |
| **17 Sports** | S17 Updates 180:6501 · S17.1 Clubs 196:18687 · S17.2 Events 196:19022 · S17.3 Facility booking 196:19334 | Club updates, free slots | "Book badminton for Thursday" |
| **18 Facility Booking** | S18 180:6815 | 6 bookable spaces, my bookings | Room free when the whole team is free |
| **19 Fee Payment** | S19 Review dues 181:6563 · S19.1 Payment method 181:6971 · S19.2 Confirmation 181:7315 · S19.3 KAI task · Instalments 191:13751 | 4-step flow; after paying the header shows ₹0 outstanding | Instalment suggestion; KAI never sees payment credentials |
| **20 Feedback & Surveys** | S20 Open 181:7629 · S20.1 Completed 195:16125 | Sample data; anonymous, results shown only for 10+ responses | KAI never fills in surveys |
| **21 Support** | S21 All 182:7260 · S21.1 Raise a request 182:7656 · S21.2 Open 195:16457 · S21.3 Waiting on you 195:16762 · S21.4 Resolved 195:17073 | Same pattern as faculty F12 | KAI panel drafts requests; finds the missing document |
| **22 Ask KAI** | S22 182:8147 · S22.1 Launcher open 188:8888 · S22.2 Answer 188:9329 · S22.3 Thinking 188:9818 · S22.4 Can’t answer 188:10275 | Chat history, answer with sources, "What KAI used" | |
| **23 KAI Settings** | S23 182:8459 | Personalise, what KAI can use (6 switches), never shares, memory (3, deletable), wellbeing (off), download/delete data | |
| **24 System states** | S24.1 Loading · Home 193:13229 · S24.2 Empty · Support 193:13527 · S24.3 Error · Results 193:13784 · S24.4 Offline · Timetable 193:14058 · S24.5 Signed out 193:14449 · S24.6 KAI unavailable 193:14868 | See section 12 | |
| **25 Mobile** | S25.1 Home 194:14326 · S25.2 Timetable 194:14421 · S25.3 Attendance 194:14511 · S25.4 Ask KAI 194:14598 · S25.5 Fees 194:14688 | See section 6.2 | |

### 11.1 KAI tasks (draft and confirm)
| Frame | Student says | KAI hands back · confirm button |
|---|---|---|
| S01.2 | Plan my week around the mid-sems | 5 study blocks + 2 reminders · *Add all to my timetable* |
| S03.2 | Get duty leave for Friday’s debate | Request to the HOD with invitation; OS stays 71.4% instead of 69.0% · *Send request* |
| S04.1 | Find a time for our project meeting | Thu 26 Nov 12:00, room 204, 3 invites · *Book room and send invites* |
| S05.2 | Ask Dr. Iyer for a 1-day extension | Email draft; Needs you: add your reason · *Send email* |
| S06.2 | Make me a practice paper for OS | 50 marks, deadlocks weighted · *Start practice paper* |
| S07.2 | Ask Prof. Desai to recheck Q4 | Honest rubric comparison + message · *Send to Prof. Desai* |
| S09.2 | Get me ready for mock interview day | Registration, 5 questions, reminder · *Register and add to calendar* |
| S10.2 | Write my week 6 log | Log from the student's notes · *Submit log* |
| S10.3 | Apply to the Flipkart internship | 9 of 11 fields; Needs you: start date + "Why Flipkart?" · *Review and submit* |
| S12.1 | My fan is noisy, report it | Ticket, visit Thu 09:00–11:00 while in class · *Submit ticket* |
| S13.1 | Mess-off for Saturday dinner | Rebate ₹240 → ₹280 · *Confirm mess-off* |
| S15.1 | Sign me up for Build with AI | RSVP, timetable, reminder 17:30 · *Confirm RSVP* |
| S19.3 | Split my fee into two instalments | ₹17,100 now + ₹17,100 by 15 Jan · *Send request and pay ₹17,100* |

Every other screen exposes KAI through its prompt bar (the Draft suggestion starts a task) and the launcher.

---

## 12. System states (student, reuse for faculty)
| State | Frame | Pattern |
|---|---|---|
| Loading | S24.1 | Skeletons (`bg/muted`, radius 6) in the real layout; nothing jumps |
| Empty | S24.2 | 56px icon tile on `bg/info`, `heading/md` title, one line, AI + Secondary action |
| Error | S24.3 | `bg/danger` banner with `status/danger` border, reassurance ("Your marks are safe"), error ref, Try again; content behind at 50% |
| Offline | S24.4 | `bg/warning` banner at the top of content: cached time, what's unavailable, Retry; prompt bar at 40% |
| Signed out | S24.5 | Dialog over a scrim; drafts are kept |
| KAI unavailable | S24.6 | KAI area replaced by "Everything else in Vedhra still works", Try again, fallback action; prompt bar at 40% |

---

## 13. Sample data fixtures (keep consistent)
Today is **Wed 25 Nov 2026, 10:40**. Mid-sems 9–18 Dec (14 days away).

| Item | Value |
|---|---|
| CGPA | 8.80 over 84 credits (S1 8.41 · S2 8.65 · S3 8.94 · S4 8.76 · S5 9.25); Sem 6 at 9.0 → 8.84 |
| Overall attendance | 82% (139 of 170) |
| Operating Systems | 71.4% (20 of 28): next 4 → 75.0% by Wed 2 Dec · miss Friday → 69.0% · all 6 to Fri 4 Dec → 76.5% · plan with Friday missed → 73.5% |
| Other courses | DS 83.3% (25/30) · DBMS 84.4% (27/32) · CN 84.6% (22/26) · SE 85.2% (23/27) · DM 81.5% (22/27) |
| Fees (Autumn 2026) | ₹70,200 − ₹12,000 aid = ₹58,200; paid ₹24,000 on 18 Aug; due ₹34,200 by 15 Dec; instalments 2 × ₹17,100 |
| Wed timetable | OS 09:00 Room 302 · SE 11:00 Room 304 · DBMS Lab 14:00–16:00 Lab 3 |
| Lecturers | Dr. Meera Iyer (CS-601) · Prof. Rahul Desai (CS-602, CS-604) · Dr. Kavita Menon (CS-603) · Prof. Anil Shah (CS-605) · Dr. Nandini Rao (MA-601) |
| Support requests | SR-3108 New · SR-3102 Waiting on you · SR-3097 In progress · SR-3090, SR-3081 Resolved |
| Night-out | Sat 28 Nov 18:30–22:30, Indiranagar (curfew 23:00) |

---

## 14. Building with Claude Code

### Setup
1. Connect the Figma MCP with this file key. Read components from `02 Components` and screens from `03` / `04` with `get_design_context` on the node IDs above.
2. Create `tokens.css` from section 3 exactly and map it into your styling system. No hard-coded hex.
3. Load Geist (400/500/600) and Hugeicons stroke-rounded.

### Build order
1. Tokens, typography, icon wrapper (size → stroke)
2. Primitives: Button, Icon Button, Badge, Avatar, Checkbox, Switch, Radio, Input, Tab, Kbd, Progress, chips
3. Shell: both sidebars (with collapsible groups), Top Bar, page layout, Card, Card Header, Stats strip, Table
4. KAI layer: KAI Prompt Bar, KAI Suggestion, KAI note, KAI Insight, KAI Launcher, Ask KAI panel (4 states), **KAI Task Panel**, brief popup + pill
5. Composites: Attention Row, Schedule Item, Course Card, Opportunity Card, Pulse Check, week/month grids, timelines
6. System states (section 12)
7. Faculty screens in column order, then student screens in column order, then mobile

### Definition of done for each screen
- [ ] Only semantic tokens; spacing on the scale; container gap 12; card padding 16; no gradients
- [ ] One Primary button; button groups share width
- [ ] Icons at the paired sizes; Primary icons white, AI icons brand
- [ ] Prompt bar present (except Home, Ask KAI, KAI Settings); launcher present unless a panel is open
- [ ] Every KAI output shows a source; nothing is sent, booked, paid or submitted without a confirm
- [ ] Every tab and view toggle works and matches its frame
- [ ] Loading, empty, error and offline states handled (section 12)
- [ ] Status in words; 24-hour times; ₹ grouping; no em dashes
- [ ] Keyboard, focus and screen-reader labels work
- [ ] Matches the Figma frame at 1440 (390 for the mobile screens)

### Open items and decisions
1. **Product confirmation for sample-data screens:** Research, Hostel, Mess, Feedback & Surveys (student); Thesis, Payroll, Events (faculty).
2. **Integrations KAI tasks rely on:** group timetables, room bookings, hostel tickets, Events RSVP, internship application forms, Finance instalments, LMS and device status.
3. **Faculty K02 (Ask KAI) and F13 (KAI Settings)** still to be checked against the faculty HTML.
4. **KAI Task Panel:** swap the 13 drawn panels to instances of 194:15009.
5. **Colour theme:** current standard vs the two-colour theme.
6. **Clean-up:** delete the "Previous" columns on both screen pages after sign-off.
7. **Not drawn as separate frames:** filter-chip selections (Events, Clubs, Facility Booking) and open dropdown selects; they reuse the existing list layouts and the Menu component.
8. **Responsive in-between sizes and faculty mobile** are not designed.
