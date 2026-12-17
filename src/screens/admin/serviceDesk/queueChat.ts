/**
 * “Work through the queue with KAI” (/admin/kai/queue): built from the live queue when the chat opens.
 * KAI says what it noticed, offers jobs, asks before drafting, and changes nothing until the admin confirms.
 */
import type { KaiTask, TaskAction, TaskQuestion } from '@/data/kaiTasks.sample';
import { approvalsChat } from '@/screens/admin/approvals/approvalsChat';
import { assignChat } from '@/screens/admin/people/assignChat';
import { shortageChat } from '@/screens/admin/academics/shortageChat';
import { timetableChat } from '@/screens/admin/academics/timetableChat';
import { eventOdChat } from '@/screens/admin/campus/eventOdChat';
import { internalMarksChat } from '@/screens/admin/exams/internalChat';
import { eligibilityChat } from '@/screens/admin/exams/eligibilityChat';
import { resultsChat } from '@/screens/admin/exams/resultsChat';
import { examScheduleChat } from '@/screens/admin/examScheduler/examScheduleChat';
import { adminSuggested } from '@/data/kaiTaskSuggested.admin';
import { ME, STAFF, assign, deskSnapshot, diffPct, firstOf, sendReply, sla, suggestion, type Ticket } from './store';

const lineOf = (t: Ticket) => `${t.id} · ${t.c.title}`;

/** Team member with the fewest open requests (the admin counts too) */
function lightest(t: Ticket, list: Ticket[]) {
  const load = (id: string) => list.filter((o) => o.open && o.meta.owner === id).length;
  return [...t.team.members].sort((a, b) => load(a) - load(b))[0] ?? ME;
}

/** The admin chat for a task id, with its hand-written suggested questions */
export function adminChat(id?: string): KaiTask | undefined {
  const t = buildAdminChat(id);
  return t && { ...t, suggested: t.suggested ?? adminSuggested[t.id] };
}

function buildAdminChat(id?: string): KaiTask | undefined {
  if (id === 'quality') return qualityChat();
  if (id === 'approvals') return approvalsChat();
  if (id === 'assign') return assignChat();
  if (id === 'timetable') return timetableChat();
  if (id === 'shortage') return shortageChat();
  if (id === 'event-od') return eventOdChat();
  if (id === 'internal-marks') return internalMarksChat();
  if (id === 'eligibility') return eligibilityChat();
  if (id === 'results') return resultsChat();
  if (id === 'exam-schedule') return examScheduleChat();
  if (id !== 'queue') return undefined;
  const { list, kaiClosed } = deskSnapshot();
  const open = list.filter((t) => t.open && !t.meta.restricted);
  const unassigned = open.filter((t) => !t.meta.owner && t.stage !== 'approval');
  // Biggest group of open requests on one topic from one portal
  const groups = new Map<string, Ticket[]>();
  open.forEach((t) => {
    const k = `${t.portal}|${t.c.topic}`;
    groups.set(k, [...(groups.get(k) ?? []), t]);
  });
  const pattern = [...groups.values()].filter((g) => g.length >= 2).sort((a, b) => b.length - a.length)[0] ?? [];
  const overdue = open.filter((t) => sla(t).k === 'overdue');
  // Requests answered together above aren't answered twice
  const late = open.filter((t) => ['overdue', 'risk'].includes(sla(t).k) && suggestion(t) && !(pattern.length >= 2 && pattern.includes(t)));
  const teamsOpen = [...new Set(open.map((t) => t.team.name))];

  const plan = new Map(unassigned.map((t) => [t.id, lightest(t, list)]));
  const actions: TaskAction[] = [];
  const questions: TaskQuestion[] = [];

  if (unassigned.length)
    actions.push({
      id: 'assign',
      kai: true,
      label: `Assign the ${unassigned.length} unassigned ${unassigned.length === 1 ? 'request' : 'requests'}`,
      why: 'Sitting in team queues with no owner; KAI picks whoever on the team has the fewest open',
      draft: { title: 'Who gets what', body: '{assignlines}' },
      done: '{assigndone}',
    });
  if (late.length)
    actions.push({
      id: 'late',
      kai: true,
      label: `Send KAI’s replies on ${late.length} overdue or nearly due ${late.length === 1 ? 'request' : 'requests'}`,
      why: 'Each has a reply ready; you can edit any of them below',
      draft: { title: 'Replies to send', body: late.map((t) => `${t.id} → ${t.req.name}\n${suggestion(t)!.text}`).join('\n\n———\n\n') },
      done: `${late.length} ${late.length === 1 ? 'reply' : 'replies'} sent · requesters see them on their Service & Support page`,
    });
  if (pattern.length >= 2) {
    const p = pattern[0];
    actions.push({
      id: 'pattern',
      kai: true,
      label: `Answer the ${pattern.length} “${p.c.topic}” requests together`,
      why: `${pattern.map((t) => t.id).join(', ')} look like one cause`,
      draft: {
        title: `One reply to ${pattern.length} people (KAI puts each first name in)`,
        body: `Hi {name},\n\nThis is a known fault, and several people have reported it. {fix}\n\nWe’ll update you here once it’s done.`,
      },
      done: `Reply sent to ${pattern.length} people · {fixshort}`,
    });
    questions.push({
      id: 'fix',
      step: 'What to tell them',
      ask: `What should I tell the ${pattern.length} people about the fix?`,
      forAction: 'pattern',
      options: [
        {
          id: 'booked',
          label: 'A technician fixes it tomorrow, 14:00 to 16:00',
          hint: 'From the IT work order on SR-3512',
          fill: { fix: 'A technician will fix it tomorrow between 14:00 and 16:00.', fixshort: 'fix tomorrow 14:00 to 16:00' },
        },
        { id: 'looking', label: 'We’re looking into it, no date yet', fill: { fix: 'We’re looking into it and will tell you as soon as we have a date for the fix.', fixshort: 'no date yet' } },
        {
          id: 'fallback',
          label: 'Fix tomorrow, and the study room works until then',
          fill: { fix: 'A technician will fix it tomorrow between 14:00 and 16:00. Until then, the ground-floor study room has a stable connection.', fixshort: 'fix tomorrow, study room until then' },
        },
      ],
    });
  }
  actions.push({
    id: 'leads',
    label: 'Send team leads a summary of their queues',
    why: `${open.length} open across ${teamsOpen.length} teams · ${overdue.length} overdue`,
    draft: {
      title: 'Message to team leads',
      body: `Hello,\n\nQueue today: ${open.length} open, ${overdue.length} overdue, ${unassigned.length} with no owner. KAI closed ${kaiClosed} requests on its own.\n\n${teamsOpen
        .map((n) => {
          const g = open.filter((t) => t.team.name === n);
          const od = g.filter((t) => sla(t).k === 'overdue').length;
          return `${n}: ${g.length} open${od ? `, ${od} overdue` : ''}`;
        })
        .join('\n')}\n\n{leadsask}`,
    },
    done: 'Summary sent to {leadswho}',
  });
  questions.push(
    {
      id: 'share',
      step: 'Sharing out',
      ask: 'How should I share out the unassigned requests?',
      forAction: 'assign',
      options: [
        {
          id: 'fewest',
          label: 'Whoever on the team has the fewest open',
          hint: unassigned
            .slice(0, 3)
            .map((t) => `${t.id} → ${STAFF[plan.get(t.id)!]?.name}`)
            .join(' · '),
          fill: { mode: 'fewest' },
        },
        { id: 'me', label: 'Give them all to me', fill: { mode: 'me' } },
      ],
    },
    {
      id: 'leadswho',
      step: 'Team leads',
      ask: 'Which team leads should get the summary?',
      multi: true,
      forAction: 'leads',
      options: teamsOpen.slice(0, 6).map((n) => ({ id: n, label: n, fill: { leadswho: n } })),
    },
    {
      id: 'leadsask',
      step: 'What you need from them',
      ask: 'What should the summary ask them to do?',
      forAction: 'leads',
      options: [
        { id: 'overdue', label: 'Clear their overdue requests today', fill: { leadsask: 'Please clear your overdue requests today, or tell me what’s blocking them.' } },
        { id: 'owners', label: 'Give every request an owner', fill: { leadsask: 'Please make sure every request in your queue has an owner by the end of the day.' } },
        { id: 'fyi', label: 'Nothing, it’s for their information', fill: { leadsask: 'No action needed, this is for your information.' } },
      ],
    },
  );

  const assignLines = (mode: string) => unassigned.map((t) => `${lineOf(t)} → ${mode === 'me' ? STAFF[ME].name : STAFF[plan.get(t.id)!]?.name}`).join('\n');

  return {
    id: 'queue',
    portal: 'admin',
    title: 'Work through the queue with KAI',
    from: { label: 'Support & Request', to: '/admin/requests' },
    sources: 'the request queue from the Faculty and Student portals',
    noticed: overdue.length
      ? `${overdue.length} ${overdue.length === 1 ? 'request is' : 'requests are'} past the SLA, and ${unassigned.length} ${unassigned.length === 1 ? 'has' : 'have'} no owner.`
      : `${unassigned.length} ${unassigned.length === 1 ? 'request has' : 'requests have'} no owner yet.`,
    points: [
      ...overdue.slice(0, 3).map((t) => `${t.id} · ${t.c.title} (${sla(t).text.toLowerCase()})`),
      ...(pattern.length >= 2 ? [`${pattern.length} requests about “${pattern[0].c.topic}”, likely one cause`] : []),
      `KAI answered ${kaiClosed} requests itself; they never reached the queue`,
    ],
    tiles: [
      { label: 'Open', value: String(open.length) },
      { label: 'Overdue', value: String(overdue.length) },
      { label: 'No owner', value: String(unassigned.length) },
      { label: 'Closed by KAI', value: String(kaiClosed) },
    ],
    actions,
    questions: questions.map((q) =>
      // Show the right preview lines in the “Who gets what” draft once sharing is chosen
      q.id === 'share' ? { ...q, options: q.options.map((o) => ({ ...o, fill: { ...o.fill, assignlines: assignLines(o.id), assigndone: `${unassigned.length} assigned${o.id === 'me' ? ' to you' : ''}` } })) } : q,
    ),
    onConfirm: (vars, drafts) => {
      const snap = deskSnapshot().list;
      const byId = (x: string) => snap.find((t) => t.id === x);
      if (drafts.assign) {
        drafts.assign.split('\n').forEach((ln) => {
          const m = ln.match(/^(SR-\d+).*→\s*(.+)$/);
          const t = m && byId(m[1]);
          const who = m && Object.values(STAFF).find((p) => p.name === m[2].trim());
          if (t && who) assign(t, who.id);
        });
      }
      if (drafts.late) {
        drafts.late.split(/\n+———\n+/).forEach((block) => {
          const m = block.match(/^(SR-\d+)[^\n]*\n([\s\S]+)$/);
          const t = m && byId(m[1]);
          const base = t && suggestion(t);
          if (t && base) sendReply(t, m![2].trim(), 'open', { kind: 'suggested', change: diffPct(base.text, m![2].trim()) });
        });
      }
      if (drafts.pattern) {
        const base = `Hi {name},\n\nThis is a known fault, and several people have reported it. ${vars.fix ?? ''}\n\nWe’ll update you here once it’s done.`;
        const change = diffPct(base, drafts.pattern);
        pattern.forEach((p) => {
          const t = byId(p.id);
          if (t?.open) sendReply(t, drafts.pattern.replace(/\{name\}/g, firstOf(t.req)), 'open', { kind: 'suggested', change });
        });
      }
    },
  };
}

/** “Improve KAI’s replies with KAI” (/admin/kai/quality): from how staff edited KAI’s drafts and how requesters rated replies */
function qualityChat(): KaiTask {
  const { list } = deskSnapshot();
  const edited = list.flatMap((t) => t.meta.origins.filter((o) => o.kind !== 'manual' && (o.change ?? 0) >= 20).map(() => t));
  const written = list.flatMap((t) => t.meta.origins.filter((o) => o.kind === 'manual').map(() => t));
  const low = list.filter((t) => (t.meta.feedback?.rating ?? 5) <= 3);
  const teamsEdited = [...new Set(edited.map((t) => t.team.name))];
  return {
    id: 'quality',
    portal: 'admin',
    title: 'Improve KAI’s replies with KAI',
    from: { label: 'Reply quality', to: '/admin/quality' },
    sources: 'sent replies, staff edits to KAI drafts and requester ratings',
    noticed: `${edited.length} KAI ${edited.length === 1 ? 'draft was' : 'drafts were'} changed by 20% or more before sending, and ${low.length} ${low.length === 1 ? 'request was' : 'requests were'} rated 3 stars or lower.`,
    points: [
      ...(teamsEdited.length ? [`Most edits: ${teamsEdited.slice(0, 3).join(', ')}`] : []),
      `${written.length} replies written from scratch by staff`,
      ...low.slice(0, 2).map((t) => `${t.id} · ${t.c.title} (${t.meta.feedback!.rating}★)`),
    ],
    tiles: [
      { label: 'Heavily edited', value: String(edited.length) },
      { label: 'Written by staff', value: String(written.length) },
      { label: 'Rated 3★ or less', value: String(low.length) },
    ],
    actions: [
      {
        id: 'templates',
        kai: true,
        label: 'Learn from how staff edited KAI’s drafts',
        why: 'Staff edits show what KAI gets wrong: tone, missing steps, wrong office',
        draft: { title: 'What KAI changes in future drafts', body: 'From the edited drafts, KAI will: {learn}.\nThe change applies to {scope}. Staff still review every draft before it goes out.' },
        done: 'KAI’s drafts updated for {scope}',
      },
      {
        id: 'followup',
        label: low.length === 1 ? `Ask the requester who rated ${low[0].id} low what went wrong` : `Ask the ${low.length} low-rated requesters what went wrong`,
        why: 'A short follow-up often turns a 3★ into a fixed problem',
        draft: { title: 'Follow-up to each requester', body: 'Hi {name},\n\nThanks for rating our reply. We’d like to do better: what would have made it more useful? You can reply here.' },
        done: `Follow-up sent to ${low.length} ${low.length === 1 ? 'person' : 'people'}`,
      },
      {
        id: 'share',
        label: 'Share these numbers with team leads',
        why: 'So each team sees its own edit rate and ratings',
        draft: {
          title: 'Message to team leads',
          body: 'Hello,\n\nThis week ${edited.length} KAI drafts needed big edits and ${low.length} replies were rated 3★ or lower. Your team’s figures are on the Reply quality page.\n\n{shareask}',
        },
        done: 'Sent to team leads',
      },
    ],
    questions: [
      {
        id: 'learn',
        step: 'What to change',
        ask: 'What should KAI change in its drafts?',
        multi: true,
        forAction: 'templates',
        options: [
          { id: 'steps', label: 'Say what happens next and when', hint: 'The most common addition in staff edits', fill: { learn: 'say what happens next and by when' } },
          { id: 'short', label: 'Keep replies shorter', fill: { learn: 'keep replies to three sentences or fewer' } },
          { id: 'office', label: 'Name the office and a contact', fill: { learn: 'name the office handling it and how to reach them' } },
          { id: 'sorry', label: 'Acknowledge the problem first', fill: { learn: 'acknowledge the problem before the answer' } },
        ],
      },
      {
        id: 'scope',
        step: 'Which teams',
        ask: 'Which teams should this apply to?',
        forAction: 'templates',
        options: [{ id: 'all', label: 'All teams', fill: { scope: 'all teams' } }, ...teamsEdited.slice(0, 4).map((n) => ({ id: n, label: `Only ${n}`, fill: { scope: n } }))],
      },
      {
        id: 'shareask',
        step: 'What you need from them',
        ask: 'What should the message ask team leads to do?',
        forAction: 'share',
        options: [
          { id: 'review', label: 'Look at their low-rated replies this week', fill: { shareask: 'Please look at your low-rated replies this week and tell me what you’d change.' } },
          { id: 'fyi', label: 'Nothing, it’s for their information', fill: { shareask: 'No action needed, this is for your information.' } },
        ],
      },
    ],
    onConfirm: (_v, drafts) => {
      if (!drafts.followup) return;
      const snap = deskSnapshot().list;
      low.forEach((l) => {
        const t = snap.find((x) => x.id === l.id);
        if (t) sendReply(t, drafts.followup.replace(/\{name\}/g, firstOf(t.req)), t.open ? 'open' : 'resolve', { kind: 'suggested', change: 0 });
      });
    },
  };
}
