import { useSyncExternalStore } from 'react';
import { logAudit, useAuditLog } from '@/store/audit';
import { AP_KIND, HOD, HOD_SIGN, hodDecides, OD_DETAIL, SAMPLE_APPROVALS, TODAY, type ApKind, type ApPerson, type ApSeed, type Check } from '@/data/admin/approvals.sample';
import { rosterCourses } from '@/data/students.sample';
import { activities, awayBySession, impact, sessionsBetween, setOd, useActivities, type Activity } from '@/data/studentActivities.sample';
import { approvalFor } from '@/screens/admin/kit/approval';
import type { AdminRole } from '@/screens/admin/adminRole';
import { applyApprovalMove, revertApprovalMove } from '@/store/timetable';
import { checkpoint, decide, deskSnapshot, firstOf, reject, sendReply, useDesk, type Ticket } from '@/screens/admin/serviceDesk/store';

/**
 * HOD · Approvals (Psychology). One inbox over every request that needs a decision:
 *  - OD pending in Student activities → the decision updates the faculty Student activities page,
 *  - Service & Support requests waiting for an approver → the decision shows in the requester's thread,
 *  - admin-only sample requests.
 * Requests from other departments stay out. The HOD approves what's theirs to decide and recommends the rest
 * (Principal, Controller of Examinations): a recommendation is stored as 'approved' and labelled “Recommended”.
 * Every decision writes an audit entry (Settings · Audit log).
 */

export type ApState = 'pending' | 'info' | 'approved' | 'declined';
export type Source = 'activity' | 'desk' | 'sample';
export type Decided = { at: string; by: string; note?: string; tag?: 'forwarded' | 'delegated' };
/** school: the school it comes from. impactLakh: money at stake in ₹ lakh (0 for OD, leave and the like). inst: an institution-level item, decided by the role itself. */
export type Approval = ApSeed & { state: ApState; source: Source; ref: string; decided?: Decided; school: string; impactLakh: number; inst?: boolean };

const subs = new Set<() => void>();
let version = 0;
const emit = () => {
  version++;
  subs.forEach((f) => f());
};
export { logAudit, type AuditEntry } from '@/store/audit';
/** Decision changed: re-render the inbox and log it */
const record = (e: Parameters<typeof logAudit>[0], quiet?: boolean) => {
  emit();
  if (!quiet) logAudit(e);
};

/* ── Decisions on activity and sample requests (desk requests keep theirs on the ticket) ── */
type Decision = { state: ApState; at: string; by: string; note?: string; tag?: 'forwarded' | 'delegated' };
const decisions: Record<string, Decision> = {};
const nowLabel = () => {
  const d = new Date();
  return `Today, ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

/* ── Sources → approvals ── */
const hm = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
const DAY = (d: Date) => d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
const students = rosterCourses.flatMap((c) => c.students.map((st) => ({ st, course: c })));
/** OD requests that were pending when the portal opened stay in the inbox after they're decided */
const ORIG: Record<string, Activity> = Object.fromEntries(activities.map((a) => [a.id, a]));
const OD_IDS = activities.filter((a) => a.od === 'pending' && OD_DETAIL[a.id]).map((a) => a.id);
const WEEK = sessionsBetween(new Date(2026, 10, 23), 12);

function fromActivity(a: Activity): Approval | null {
  const x = OD_DETAIL[a.id];
  const hit = students.find((s) => s.st.id === a.studentId);
  if (!x || !hit) return null;
  const { st } = hit;
  const missed = awayBySession(WEEK).filter((se) => se.away.some((w) => w.a.id === a.id));
  const first = new Date(`${a.dates[0]}T${a.start}`);
  const effects = missed.map((se) => {
    const im = impact(st, se.course);
    return `${se.course.code}: ${im.now.toFixed(1)}% → ${im.absent.toFixed(1)}% if absent, ${im.onDuty.toFixed(1)}% on OD`;
  });
  const who: ApPerson = { name: st.name, initials: st.initials, role: `${st.programme}`, portal: 'student' };
  const d = decisions[a.id];
  return {
    id: `OD-${a.id.slice(2).toUpperCase()}`,
    kind: 'od',
    title: `OD for ${a.title.replace(/,.*$/, '').replace(/^Inter-/, 'the inter-')}`,
    who,
    raised: x.raised,
    due: first,
    dueLabel: `${DAY(first)}, ${a.start}`,
    summary: x.summary,
    facts: [
      ['Activity', `${a.title} · ${a.org}`],
      ['When', `${a.dates.map((iso) => DAY(new Date(iso))).join(' and ')} · ${a.start} to ${a.end} · ${a.place}`],
      ['Classes missed', missed.length ? missed.map((se) => `${se.title}, ${se.dayLabel} ${se.start}`).join('; ') : 'None'],
      ...(effects.length ? ([['Attendance', effects.join('; ')]] as [string, string][]) : []),
      ['Documents', x.docs],
      ...(x.recommended ? ([['Recommended by', x.recommended]] as [string, string][]) : []),
    ],
    checks: x.checks,
    policy: x.policy,
    approver: a.approver ?? 'HOD',
    after: `${st.name.split(' ')[0]} shows as “Approved OD, counts as present” on ${missed.length ? 'Dr. Mallika K’s Student activities page' : 'the class teachers’ Student activities pages'}, and the classes are marked as on duty.`,
    infoDraft: x.infoDraft,
    declineDraft: x.declineDraft,
    school: HOD.dept,
    impactLakh: 0,
    state: d?.state ?? (a.od === 'approved' ? 'approved' : a.od === 'declined' ? 'declined' : 'pending'),
    source: 'activity',
    ref: a.id,
    decided: d && d.state !== 'pending' ? d : undefined,
  };
}

const DESK_CHECKS: Record<string, Check[]> = {
  'SR-3097': [
    { ok: true, text: 'Invitation from the organisers attached' },
    { ok: true, text: 'Within the OD cap: 3 of 10 days used' },
    { ok: true, text: 'Class advisor (Prof. Rahul Desai) has forwarded it' },
  ],
  'SR-2508': [
    { ok: true, text: '6 casual leave days left this year' },
    { ok: true, text: 'Cover found: Dr. Rao is free for MA-601 at 10:00' },
  ],
};
const deskKind = (t: Ticket): ApKind => (t.c.type === 'leave' ? 'leave' : /duty leave|od\b/i.test(`${t.c.topic} ${t.c.title}`) ? 'od' : t.c.type === 'attendance' ? 'condonation' : 'other');

function fromDesk(t: Ticket): Approval | null {
  const a = t.c.approval;
  if (!a) return null;
  // Another department's HOD decides this one
  if (/HOD, (?!Psychology)/.test(a.approver)) return null;
  const first = firstOf(t.req);
  // Desk times run on the real clock; show them on the prototype's calendar (same distance from “now”)
  const onCal = (abs: number) => new Date(TODAY.getTime() - (Date.now() - abs));
  const due = onCal(t.due ?? Date.now());
  const raised = onCal(t.meta.createdAt);
  const d = decisions[t.id];
  const state: ApState = a.state === 'approved' ? 'approved' : a.state === 'declined' || t.stage === 'rejected' ? 'declined' : d?.state === 'info' ? 'info' : 'pending';
  return {
    id: t.id,
    kind: deskKind(t),
    title: t.c.title,
    who: { name: t.req.name, initials: t.req.initials, role: t.req.role, portal: t.portal },
    raised: `${DAY(raised)}, ${hm(raised)}`,
    due,
    dueLabel: `${DAY(due)}, ${hm(due)}`,
    summary: t.meta.ai.summary,
    facts: [['Request', `${t.id} · ${t.typeLabel}`], ...(t.c.course ? ([['Course', t.c.course]] as [string, string][]) : []), ...(a.impact ? ([['If approved', a.impact]] as [string, string][]) : [])],
    checks: DESK_CHECKS[t.id] ?? [],
    policy: t.portal === 'student' ? 'Attendance policy 2026 · 3.6' : 'Leave rules for teaching staff 2026 · 2.1',
    approver: a.approver.replace(/^.*then (your )?/i, '').replace(/^\w/, (c) => c.toUpperCase()),
    after: `${first} sees “Approved” on the request on their Service & Support page${a.sync ? `. ${a.sync}` : ''}.`,
    infoDraft: `Hi ${first},\n\nBefore I can approve “${t.c.title}”, could you send ${t.portal === 'student' ? 'the signed letter from the organisers' : 'the class cover plan'}?\n\n${HOD_SIGN}`,
    declineDraft: `Hi ${first},\n\n“${t.c.title}” couldn’t be approved. {reason}\n\n${HOD_SIGN}`,
    school: HOD.dept,
    impactLakh: 0,
    state,
    source: 'desk',
    ref: t.id,
    decided: a.at && state !== 'pending' && state !== 'info' ? { at: a.at, by: d?.by ?? a.approver } : d,
  };
}

function fromSample(s: ApSeed & { school?: string; impactLakh?: number; inst?: boolean }): Approval {
  const d = decisions[s.id];
  return { ...s, school: s.school ?? HOD.dept, impactLakh: s.impactLakh ?? 0, state: d?.state ?? 'pending', source: 'sample', ref: s.id, decided: d };
}

/* ── Institution-level requests (SAMPLE, invented for the prototype): money items that test each role's approval limit ── */
const dd = (day: number, h = 17) => new Date(2026, 10, day, h, 0);
const instBase = { checks: [] as Check[], inst: true };
const EXTRA: (ApSeed & { school: string; impactLakh: number; inst: boolean })[] = [
  {
    ...instBase,
    id: 'AP-4128',
    kind: 'other',
    title: 'Guest lecture honorarium, Clinical Psychology (3 sessions)',
    who: { name: 'Dr. Mallika K', initials: 'MK', role: 'Asst. Professor · Psychology', portal: 'faculty' },
    raised: 'Tue 24 Nov, 09:10',
    due: dd(27),
    dueLabel: 'Fri 27 Nov',
    summary: 'Three sessions by an external clinician for the PSY-410 elective. The honorarium is within the department budget line.',
    facts: [
      ['Amount', '₹1.40 lakh'],
      ['Budget line', 'Psychology guest faculty · ₹3.2 lakh left'],
      ['Sessions', '3 · 3 to 17 Dec'],
    ],
    policy: 'Finance rules 2026 · 2.3: department heads approve up to ₹2 lakh',
    approver: 'HOD',
    after: 'The honorarium is released to the guest after the last session.',
    school: 'Psychology',
    impactLakh: 1.4,
    infoDraft: 'Hi Dr. Mallika,\n\nCould you send the invoice and the session plan for the guest lectures?\n\n' + HOD_SIGN,
    declineDraft: 'Hi Dr. Mallika,\n\nThe honorarium couldn’t be approved. {reason}\n\n' + HOD_SIGN,
  },
  {
    ...instBase,
    id: 'AP-4125',
    kind: 'other',
    title: 'EEG headsets for the Psychology research lab',
    who: { name: 'Dr. Mallika K', initials: 'MK', role: 'Asst. Professor · Psychology', portal: 'faculty' },
    raised: 'Mon 23 Nov, 14:30',
    due: dd(30),
    dueLabel: 'Mon 30 Nov',
    summary: 'Six EEG headsets and software licences for the cognitive lab. Three quotes attached; the lowest is ₹18.5 lakh.',
    facts: [
      ['Amount', '₹18.50 lakh'],
      ['Quotes', '3 attached · lowest chosen'],
      ['Budget', 'Lab capex 2026-27 · ₹31 lakh left'],
    ],
    policy: 'Finance rules 2026 · 2.3: the Registrar approves up to ₹25 lakh',
    approver: 'Registrar',
    after: 'The purchase order goes to the stores office.',
    school: 'Psychology',
    impactLakh: 18.5,
    infoDraft: 'Hi Dr. Mallika,\n\nCould you attach the technical comparison of the three quotes?\n\n' + HOD_SIGN,
    declineDraft: 'Hi Dr. Mallika,\n\nThe purchase couldn’t be approved. {reason}\n\n' + HOD_SIGN,
  },
  {
    ...instBase,
    id: 'AP-4122',
    kind: 'fees',
    title: 'Fee instalment extension, 38 students (flood-hit districts)',
    who: { name: 'Prof. Anand Rao', initials: 'AR', role: 'Dean · School of Computing', portal: 'faculty' },
    raised: 'Mon 23 Nov, 11:20',
    due: dd(26),
    dueLabel: 'Thu 26 Nov',
    summary: '38 students from flood-hit districts ask to pay the second instalment by 31 Jan with no late fee. Waived late fees come to ₹7.6 lakh.',
    facts: [
      ['Students', '38 · B.Tech and BCA'],
      ['Late fees waived', '₹7.60 lakh'],
      ['New date', '31 Jan 2027'],
    ],
    policy: 'Finance rules 2026 · 4.1: the Registrar approves waivers up to ₹25 lakh',
    approver: 'Registrar',
    after: 'The new date shows on each student’s Fee Payment page.',
    school: 'School of Computing',
    impactLakh: 7.6,
    infoDraft: 'Hi Prof. Rao,\n\nCould you send the list with district proof for the 38 students?\n\n' + HOD_SIGN,
    declineDraft: 'Hi Prof. Rao,\n\nThe extension couldn’t be approved. {reason}\n\n' + HOD_SIGN,
  },
  {
    ...instBase,
    id: 'AP-4119',
    kind: 'other',
    title: 'Merit scholarship fund top-up, 2026-27',
    who: { name: 'Ms. Radhika Nair', initials: 'RN', role: 'Finance officer · Ken42 University', portal: 'faculty' },
    raised: 'Fri 20 Nov, 16:00',
    due: dd(30),
    dueLabel: 'Mon 30 Nov',
    summary: 'Tops up the merit scholarship fund by ₹32 lakh so that 64 first-year awards can be paid in January.',
    facts: [
      ['Amount', '₹32.00 lakh'],
      ['Awards', '64 first-year students'],
      ['Source', 'Institution reserve'],
    ],
    policy: 'Finance rules 2026 · 1.2: anything above ₹25 lakh needs the Chairman',
    approver: 'Chairman',
    after: 'The fund balance updates and the January payout list is released.',
    school: 'Ken42 University',
    impactLakh: 32,
    infoDraft: 'Hi Radhika,\n\nCould you share the award list with the eligibility check?\n\n' + HOD_SIGN,
    declineDraft: 'Hi Radhika,\n\nThe top-up couldn’t be approved. {reason}\n\n' + HOD_SIGN,
  },
];
/** Money at stake on the existing requests (the rest are 0) */
const IMPACT: Record<string, number> = { 'AP-4102': 0.005, 'AP-4098': 0.0075 };

/* ── Snapshot ── */
let cache: { desk: unknown; acts: unknown; v: number; list: Approval[] } | null = null;
function snapshot() {
  const desk = deskSnapshot();
  if (cache && cache.desk === desk && cache.acts === activities && cache.v === version) return cache.list;
  const list = [
    ...OD_IDS.map((id) => activities.find((a) => a.id === id))
      .filter(Boolean)
      .map((a) => fromActivity(a!)),
    ...desk.list.map(fromDesk),
    ...SAMPLE_APPROVALS.map(fromSample),
    ...EXTRA.map(fromSample),
  ]
    .filter(Boolean)
    .map((a) => ({ ...a!, school: a!.school ?? HOD.dept, impactLakh: a!.impactLakh ?? IMPACT[a!.id] ?? 0 })) as Approval[];
  list.sort((a, b) => a.due.getTime() - b.due.getTime());
  cache = { desk, acts: activities, v: version, list };
  return list;
}
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
};
/** Live approvals (re-renders on desk, activity and decision changes) */
export function useApprovals() {
  useDesk();
  useActivities();
  return useSyncExternalStore(subscribe, snapshot);
}
export const approvalsSnapshot = () => snapshot();
export function useAudit() {
  useDesk();
  return useAuditLog();
}

export const isOpen = (a: Approval) => a.state === 'pending' || a.state === 'info';
export const failed = (a: Approval) => a.checks.filter((c) => !c.ok);
/** Days from today to the decide-by date (0 = today, negative = past) */
export const daysLeft = (a: Approval) => Math.floor((new Date(a.due).setHours(0, 0, 0, 0) - new Date(TODAY).setHours(0, 0, 0, 0)) / 86_400_000);
export const dueText = (a: Approval) => {
  const n = daysLeft(a);
  return n < 0 ? 'Past due' : n === 0 ? 'Due today' : n === 1 ? 'Due tomorrow' : `Due ${a.dueLabel.replace(/,.*$/, '')}`;
};
export const kindLabel = (k: ApKind) => AP_KIND[k];

/* ── Decisions ── */
const findTicket = (id: string) => deskSnapshot().list.find((t) => t.id === id);
const by = () => HOD.name;
/** The HOD's decision is final (true), or they recommend it to the approver named (false) */
export const mine = (a: Approval) => !!a.inst || hodDecides(a.approver);
/** “Approved” / “Recommended” for a request the HOD has said yes to */
export const yesLabel = (a: Approval) => (mine(a) ? 'Approved' : 'Recommended');

/** Put one request back as it was before a decision (Undo for the table actions) */
function reverter(a: Approval) {
  const prev = decisions[a.ref];
  const t = a.source === 'desk' ? findTicket(a.ref) : undefined;
  const back = t ? checkpoint(t) : undefined;
  return () => {
    back?.();
    if (a.source === 'activity') setOd(a.ref, 'pending', { approver: ORIG[a.ref]?.approver, missing: ORIG[a.ref]?.missing });
    if (a.source === 'sample' && a.kind === 'timetable' && decisions[a.ref]?.state === 'approved') revertApprovalMove(a.id);
    if (prev) decisions[a.ref] = prev;
    else delete decisions[a.ref];
    record({ area: 'Approvals', action: 'Undid decision', record: `${a.id} · ${a.title}` }, true);
  };
}
type Opts = { quiet?: boolean };

export function approve(a: Approval, note?: string, o?: Opts) {
  const back = reverter(a);
  if (a.source === 'desk') {
    const t = findTicket(a.ref);
    if (t) decide(t, true);
  }
  if (a.source === 'activity') {
    // A recommendation leaves the OD pending with the final approver
    if (mine(a)) setOd(a.ref, 'approved', { approver: a.approver, missing: undefined });
    else setOd(a.ref, 'pending', { approver: a.approver, missing: `${a.approver}’s approval (recommended by the HOD)` });
  }
  // An approved class move goes straight into the timetable (teacher and students see it as Changed)
  if (a.source === 'sample' && a.kind === 'timetable' && mine(a)) applyApprovalMove(a.id);
  decisions[a.ref] = { state: 'approved', at: nowLabel(), by: by(), note };
  record({ area: 'Approvals', action: yesLabel(a), record: `${a.id} · ${a.title}`, detail: `${mine(a) ? 'HOD decision' : `Sent to the ${a.approver}`}${note ? ` · ${note}` : ''}` }, o?.quiet);
  return back;
}

export function askInfo(a: Approval, text: string, o?: Opts) {
  const back = reverter(a);
  if (a.source === 'desk') {
    const t = findTicket(a.ref);
    if (t) sendReply(t, text, 'wait', { kind: 'manual' });
  }
  decisions[a.ref] = { state: 'info', at: nowLabel(), by: by(), note: text.split('\n').find((l) => l && !/^Hi\b/.test(l)) };
  record({ area: 'Approvals', action: 'Asked for information', record: `${a.id} · ${a.title}`, detail: `Message sent to ${a.who.name}` }, o?.quiet);
  return back;
}

export function decline(a: Approval, reason: string, text: string, o?: Opts) {
  const back = reverter(a);
  if (a.source === 'desk') {
    const t = findTicket(a.ref);
    if (t) reject(t, reason, text);
  }
  if (a.source === 'activity') setOd(a.ref, 'declined', { approver: a.approver, missing: undefined });
  decisions[a.ref] = { state: 'declined', at: nowLabel(), by: by(), note: reason };
  record({ area: 'Approvals', action: 'Declined', record: `${a.id} · ${a.title}`, detail: `${reason} · message sent to ${a.who.name}` }, o?.quiet);
  return back;
}

/** Over the role's limit: it goes to the next approver and waits there (Waiting tab) */
export function forward(a: Approval, to: string, o?: Opts) {
  const back = reverter(a);
  decisions[a.ref] = { state: 'info', at: nowLabel(), by: by(), note: `Forwarded to ${to}`, tag: 'forwarded' };
  record({ area: 'Approvals', action: 'Forwarded', record: `${a.id} · ${a.title}`, detail: `Sent for approval to ${to}` }, o?.quiet);
  return back;
}
/** Hand the decision to another approver (Waiting tab) */
export function delegate(a: Approval, to: string, o?: Opts) {
  const back = reverter(a);
  decisions[a.ref] = { state: 'info', at: nowLabel(), by: by(), note: `Delegated to ${to}`, tag: 'delegated' };
  record({ area: 'Approvals', action: 'Delegated', record: `${a.id} · ${a.title}`, detail: `Decision passed to ${to}` }, o?.quiet);
  return back;
}
/** Chairman can approve anything; others only within their limit */
export const gateFor = (role: AdminRole, a: Approval) => approvalFor(role, { impactLakh: a.impactLakh });
/** A dept head sees only their own school's requests */
export const visibleTo = (role: AdminRole, a: Approval) => role.id !== 'dept' || a.school === HOD.dept;

/** Undo (activity and sample requests; a desk decision is already in the requester's thread) */
export const canUndo = (a: Approval) => a.source !== 'desk' && !!decisions[a.ref];
export function undo(a: Approval) {
  if (!canUndo(a)) return;
  if (a.source === 'activity') setOd(a.ref, 'pending', { approver: ORIG[a.ref]?.approver, missing: ORIG[a.ref]?.missing });
  if (a.source === 'sample' && a.kind === 'timetable' && decisions[a.ref]?.state === 'approved') revertApprovalMove(a.id);
  delete decisions[a.ref];
  record({ area: 'Approvals', action: 'Undid decision', record: `${a.id} · ${a.title}` });
}
