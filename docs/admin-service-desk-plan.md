# Vedhra Admin · AI-assisted Service desk (plan)

Reference: `Service and support Case management SF Portal.html` (Service Request Command Center, Miger AI).
Mapped to Vedhra: KAI plays Miger's part, and the Faculty and Student "Service & Support" requests are the tickets.

## What already exists (both portals)
- Raise a request at `/support/new` and `/student/support/new`, plus the floating raise chat from any page.
  KAI answers first and hands over to a team only when it can't help.
- Each request (`SupportCase`) holds the type, topic, team, channel, status and resolution, the thread
  (me / kai / staff / events / live chat / callbacks), what KAI tried, and any approval.
- The stores are in memory: `faculty/workplace/support/store.ts` and `student/support/kit/store.ts`.

## Research notes (what good AI service desks do)
- **No repeating.** The ticket carries the whole bot conversation and what the bot already checked, so staff
  never ask again. Shown as a KAI summary card plus "What KAI already checked".
- **A copilot for the agent.** It writes a case summary, detects sentiment or tone, predicts the team,
  suggests a first reply the agent edits, and finds similar tickets (Zendesk, Freshdesk Freddy, Helpshift,
  Dynamics 365, ServiceNow).
- **Escalate on signals.** The ticket records why the bot handed over: it needs records or an approval,
  confidence was low, the requester asked for a person, or the case is sensitive.
- **Sensitive cases stay private.** Welfare and counselling referrals can be read only by the welfare team.
- **Measure the drafts.** Track how many AI drafts were sent as is, edited, or written by hand, and the
  rating on escalated tickets.

## Build (phase 1)
1. **Admin portal.** Third option in the portal switch, routes under `/admin`, its own sidebar
   (Service desk, Reply quality) and user (Deepa N, Service desk lead).
2. **One queue, both portals.**
   - Live requests come from both portal stores, plus sample requests from other faculty and students.
   - Admin details sit alongside each request: priority, owner, SLA, KAI triage, reply origins and the log.
   - Requests KAI closed on its own never become tickets; they only show as a count.
3. **Command center (`/admin`).**
   - KPIs: Needs attention, At risk or overdue, Unassigned, Resolved.
   - Tabs: Open, Mine, Unassigned, Closed.
   - Search, plus filters for Raised from (Faculty / Student), Channel, Team, Priority and SLA.
   - Bulk actions: assign to me, set priority.
4. **Request detail (split view `/admin/requests/:id`).**
   - **Actions:** Respond, Reject, Assign (person or team), Approve or Decline for approvals, Reopen.
   - **Overview tab:** KAI summary, confidence, requester's tone, why it reached a person, routing confidence,
     what KAI already checked, similar open requests, request fields, case details, path.
   - **Conversation tab:**
     - The full thread, with a reply box at the end.
     - KAI's suggested reply starts locked. Edit, Save and Discard track the % changed.
     - "Prompt a response" asks KAI to write a draft.
     - After sending: keep open, wait for the requester (SLA paused), or mark solved.
   - **Log and Feedback tabs.**
   - **Two-way sync:** a reply appears on the requester's Service & Support page straight away, and a new
     request raised in either portal shows up in the queue.
5. **"Work through the queue with KAI"** (page header button, full-page task chat at `/admin/kai/queue`).
   It offers four jobs: assign unassigned requests, send updates on overdue ones, answer a repeated issue
   together, and send each team lead a summary. KAI asks questions first, then acts on confirm.
6. **Reply quality (`/admin/quality`).**
   - AI drafts sent as is, edited, or written by hand, broken down by team.
   - The rating on escalated tickets.

## Later
- A real LLM behind "Prompt a response" (today it is a template draft).
- Email intake.
- Team hours and rotas.
- SLA business-hours calendars.
- A "Log a request for someone" form, done as a chat.
