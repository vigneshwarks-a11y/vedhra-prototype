# Vedhra — SaaS redesign exploration (Faculty + Student)

As of 7 Dec 2026 · exploration only, nothing in the portals has changed yet

## What this is

A study of how modern SaaS products (not only edtech) structure their shell, home, lists, record pages, inboxes and calendars, and how each pattern would map onto the Faculty and Student portals. Colours stay as they are (brand-600 blue, current neutrals). The rejected "floating canvas" look (content in an inset rounded panel) is excluded on purpose.

House rules that every direction keeps:

- Records open as full pages. No pop-ups, drawers or modals.
- Lists are tables with eye / pencil row actions and pagination.
- One task-named "… with KAI" button at the top right of a page header. No KAI chips or lines inside sections.
- One strict type scale and uncluttered screens.

---

## Direction A — Quiet workspace (Linear · Attio · Stripe)

The product feels like a fast work tool. Everything is flat white, borders are hairlines, cards almost disappear, and the table is the hero.

| Pattern | What it looks like | References |
|---|---|---|
| Sidebar | Narrow (≈220px), grouped sections with small caps labels ("Teaching", "Records"), counts on the right of items, workspace switcher at top, help and settings pinned to the bottom | [Linear](https://mobbin.com/screens/610d34b6-6ad8-45ab-80fb-2107b31ed01e?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp), [Attio](https://mobbin.com/screens/0c2da585-deda-407a-9448-529692435d82?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp), [Stripe](https://mobbin.com/screens/ab9ed449-1e64-4dbe-8be4-b98b53831762?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| Page header | One line: breadcrumb + title on the left, one primary action on the right. No hero banner | [Attio tasks](https://mobbin.com/screens/b536248a-0a34-473e-87fc-5a1c50069cc4?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| View tabs | Pill tabs above the table: All / Active / Backlog, or saved views | [Linear views](https://mobbin.com/screens/9ec39891-cdbb-4d57-b0c6-de43f82c5f4e?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp), [Stripe customers](https://mobbin.com/screens/ab9ed449-1e64-4dbe-8be4-b98b53831762?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| Filter bar | Search + "Filter" button; active filters show as removable tokens with "Clear" | [Navattic](https://mobbin.com/screens/ec4931ac-c3ca-46cd-8d07-39ffd02e22a9?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp), [Calendly contacts](https://mobbin.com/screens/b39d099f-4403-4daf-ab87-4540deaf9696?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| Grouped tables | Rows grouped by status or due date with a thin group header ("This week 3", "Upcoming 2") | [Linear grouped list](https://mobbin.com/screens/610d34b6-6ad8-45ab-80fb-2107b31ed01e?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp), [Attio group by](https://mobbin.com/screens/33f14e4f-7f5f-4844-9d76-5dbd6ac20f8b?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| Board view | Optional Kanban for things with stages (assignments, OD requests) | [Linear board](https://mobbin.com/screens/29621c0a-9946-46aa-9d39-6d5f4f578b21?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |

Type and density: 13–14px body, 20px page title, 36px table rows, 8px radius, almost no shadows.

**Faculty:** Today becomes "My work" grouped by due (To mark · Today · This week). Classes, Students, Exams and Requests all become grouped tables with view tabs.
**Student:** Assignments grouped by due, with status pills. Events and Clubs use the same filter bar and table.

Pros: very fast to scan, consistent, easy to build on the current table component. Cons: plain; the student side can feel like an office tool if we use it everywhere.

---

## Direction B — Record pages with timeline (Twenty · Pipedrive · Lightfield · Zoho)

Every "thing" (a student, a class, a course, a mentee) gets a CRM-style record page.

| Pattern | What it looks like | References |
|---|---|---|
| Three-zone record | Left: fields panel (grouped, collapsible). Centre: tabs (Timeline · Notes · Files · Marks). Right (optional): related lists with "See all" | [Twenty](https://mobbin.com/screens/4b51a4dc-265c-44bb-9c58-7e85e3731258?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp), [Pipedrive](https://mobbin.com/screens/88631280-beda-4e91-b556-6c4a7630bf4a?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp), [Lightfield](https://mobbin.com/screens/201a0769-f061-40af-a5fb-c9670fddeca0?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| Overview + Timeline toggle | Segmented control at the top of the record | [Zoho CRM](https://mobbin.com/screens/98597a2d-9aed-4658-803f-4403509eac34?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| Activity timeline | Vertical line with dated events ("Marks entered", "OD approved", "Counselling note added") | [Twenty](https://mobbin.com/screens/4b51a4dc-265c-44bb-9c58-7e85e3731258?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp), [Outseta](https://mobbin.com/screens/9af12d70-c287-40cf-95b4-b107f8d04184?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| Header facts strip | Title, status pill, then a row of small label/value facts | [Deel course](https://mobbin.com/screens/c7661539-0b04-4ad5-a66f-08eedac6903b?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp), [Uxcel assignment](https://mobbin.com/screens/b3684df1-20b6-495a-aab5-471ca8df5c78?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |

**Faculty:** Student profile = fields (roll no, batch, mentor, attendance %) + timeline (marks, OD, notes) + related (courses, requests). Class page = facts strip + tabs (Students · Attendance · Marks · Materials).
**Student:** Course page = facts strip (faculty, credits, room) + tabs (Overview · Assignments · Marks · Materials) + right "Next due".

Pros: gives every detail page the same, predictable shape. Cons: it only covers detail pages, so it needs a partner direction for home and lists.

---

## Direction C — Command home (Remote · HoneyBook · Cloudflare · Coursera)

The home page becomes a working dashboard instead of a list of cards.

| Pattern | What it looks like | References |
|---|---|---|
| Greeting + date | "Good afternoon, [first name]" with the date above, no banner image | [HoneyBook](https://mobbin.com/screens/45bc05e0-e55f-4da9-a6b0-67ea0661d47e?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp), [Remote](https://mobbin.com/screens/9b8be04d-bec4-46c2-a9ae-a783259431a5?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| KPI strip | One bordered row with 3–4 numbers divided by hairlines | [HoneyBook](https://mobbin.com/screens/45bc05e0-e55f-4da9-a6b0-67ea0661d47e?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp), [Circle course dashboard](https://mobbin.com/screens/714759bf-5da1-44fc-be75-e2dfa759441c?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| Things to do + Quick actions | Left: task list with "View all". Right: 3–4 square action tiles | [Remote](https://mobbin.com/screens/9b8be04d-bec4-46c2-a9ae-a783259431a5?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp), [Grok console](https://mobbin.com/screens/8e841cd4-103b-4f79-8b4b-587454012884?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| Analytics tiles | Small titled cards each holding one metric and a sparkline | [Cloudflare](https://mobbin.com/screens/5f8e667f-9ad8-4d84-adc2-a4df5241c6f9?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp), [Supabase](https://mobbin.com/screens/17d890e2-62a2-4390-8435-ad12ac432d2b?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| Continue + weekly goal | Student: "Continue where you left off" card with a weekly goal widget on the right | [Coursera home](https://mobbin.com/screens/93beef1d-a7ba-4f6c-9efb-4d13aee3eb76?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |

**Faculty:** KPI strip (Classes today · Scripts to mark · Requests waiting · Low attendance), Things to do, Quick actions (Take attendance, Enter marks, Post material), Today's timetable.
**Student:** KPI strip (Attendance · CGPA · Due this week), Continue learning, weekly goal, Next class.

Note: Remote and Cloudflare put an AI chat in a right-hand panel. That breaks our rule that KAI chats are full pages, so we would **not** copy that part.

---

## Supporting patterns (any direction)

| Need | Pattern | References |
|---|---|---|
| Faculty approvals (OD, leave, letters) | Inbox: list on the left, request in the middle with Approve / Decline, details on the right. All on one full page, no drawer | [Lemni](https://mobbin.com/screens/31c9c03a-dff3-4ab4-9710-b2990d13adbe?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp), [Front](https://mobbin.com/screens/aee31eb0-2aa7-4abc-ab02-aaefdba981c4?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp), [Intercom](https://mobbin.com/screens/8a8956e0-9c3d-46f2-88d3-dbc008c52649?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| Timetable | Week grid with a mini month calendar and filters on the left, red "now" line, Day / Week toggle | [Motion](https://mobbin.com/screens/19f94f7f-b626-44a8-8fe9-9c34cd706dc9?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp), [Clockwise](https://mobbin.com/screens/2c7ed806-2b1e-4bde-a955-9a893fc541ca?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp), [Microsoft Teams](https://mobbin.com/screens/0c187921-1f06-4351-bd18-e57499be5b03?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| Gradebook / marks entry | Students as rows, assessments as columns, class average row pinned at the top, sum row at the bottom | [Google Classroom grades](https://mobbin.com/screens/c6dcd691-845d-4a87-a815-64702328e497?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp), [Fibery](https://mobbin.com/screens/9454b4cf-8d8a-4d16-bebf-2a081b4bbebd?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| Student marks view | Item / Status / Due / Weight / Grade table with a pass summary banner on top | [Coursera grades](https://mobbin.com/screens/35b8baea-dca0-422b-83ee-01dd411da127?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| Class mastery | Students grouped into bands (Beginning → Excelling) with outcome dots | [SchoolAI](https://mobbin.com/screens/7e71261b-469e-4bb4-bf36-68ff9d4aa7a9?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| Progress by subject | Simple list with a thin progress bar under each row | [MasterClass](https://mobbin.com/screens/cf71bee0-143b-4b9b-9cf1-536ad1cb7956?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |
| Achievements | Stat strip + tabs (Overview · Badges · History) + certificate cards | [Canva](https://mobbin.com/screens/8405218a-8fac-4299-b5db-d7a33bfe68ad?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp), [Codecademy](https://mobbin.com/screens/4d1e0a51-4a2d-4b4f-8a1b-cff0eab3e41c?utm_source=claude&utm_medium=ai-assistant&utm_source_platform=mcp) |

---

## Recommendation

Combine them into one system instead of picking a single app to copy:

1. **Shell and lists from A (Quiet workspace).** New sidebar grouping with counts, one-line page headers, view tabs, a filter-token bar and grouped tables. This touches every screen, so it's where the "SaaS feel" comes from.
2. **Detail pages from B (Record + timeline).** Student profile, class page, course page and mentee page.
3. **Home pages from C (Command home)**, without the AI side panel.
4. **Approvals as an inbox** (Front / Lemni) for faculty requests.

Suggested rollout, so each step can be checked before the next:

1. Shell (sidebar, top bar, page header) plus Faculty Home. Review.
2. Lists: filter bar, view tabs and grouped tables across Faculty. Review.
3. Record pages (Student profile, Class). Review.
4. Repeat 1–3 for Student.
5. HOD follows the same system later if wanted.
