import { useSyncExternalStore } from 'react';
import { logAudit, useAuditLog } from '@/store/audit';
import { AP_KIND, HOD, HOD_SIGN, hodDecides, OD_DETAIL, SAMPLE_APPROVALS, TODAY, type ApKind, type ApPerson, type ApSeed, type Check } from '@/data/admin/approvals.sample';
import { rosterCourses } from '@/data/students.sample';
import { activities, awayBySession, impact, sessionsBetween, setOd, useActivities, type Activity } from '@/data/studentActivities.sample';
import { applyApprovalMove, revertApprovalMove } from '@/store/timetable';
import { decide, deskSnapshot, firstOf, reject, sendReply, useDesk, type Ticket } from '@/screens/admin/serviceDesk/store';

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
export type Approval = ApSeed & { state: ApState; source: Source; ref: string; decided?: { at: string; by: string; note?: string } };

const subs = new Set<() => void>();
let version = 0;
const emit = () => {
  version++;
  subs.forEach((f) => f());
};
export { logAudit, type AuditEntry } from '@/store/audit';
/** Decision changed: re-render the inbox and log it */
const record = (e: Parameters<typeof logAudit>[0]) => {
  emit();
  logAudit(e);
};

/* ── Decisions on activity and sample requests (desk requests keep theirs on the ticket) ── */
type Decision = { state: ApState; at: string; by: string; note?: string };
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
    facts: [
      ['Request', `${t.id} · ${t.typeLabel}`],
      ...(t.c.course ? ([['Course', t.c.course]] as [string, string][]) : []),
      ...(a.impact ? ([['If approved', a.impact]] as [string, string][]) : []),
    ],
    checks: DESK_CHECKS[t.id] ?? [],
    policy: t.portal === 'student' ? 'Attendance policy 2026 · 3.6' : 'Leave rules for teaching staff 2026 · 2.1',
    approver: a.approver.replace(/^.*then (your )?/i, '').replace(/^\w/, (c) => c.toUpperCase()),
    after: `${first} sees “Approved” on the request on their Service & Support page${a.sync ? `. ${a.sync}` : ''}.`,
    infoDraft: `Hi ${first},\n\nBefore I can approve “${t.c.title}”, could you send ${t.portal === 'student' ? 'the signed letter from the organisers' : 'the class cover plan'}?\n\n${HOD_SIGN}`,
    declineDraft: `Hi ${first},\n\n“${t.c.title}” couldn’t be approved. {reason}\n\n${HOD_SIGN}`,
    state,
    source: 'desk',
    ref: t.id,
    decided: a.at && state !== 'pending' && state !== 'info' ? { at: a.at, by: d?.by ?? a.approver } : d,
  };
}

function fromSample(s: ApSeed): Approval {
  const d = decisions[s.id];
  return { ...s, state: d?.state ?? 'pending', source: 'sample', ref: s.id, decided: d };
}

/* ── Snapshot ── */
let cache: { desk: unknown; acts: unknown; v: number; list: Approval[] } | null = null;
function snapshot() {
  const desk = deskSnapshot();
  if (cache && cache.desk === desk && cache.acts === activities && cache.v === version) return cache.list;
  const list = [
    ...OD_IDS.map((id) => activities.find((a) => a.id === id)).filter(Boolean).map((a) => fromActivity(a!)),
    ...desk.list.map(fromDesk),
    ...SAMPLE_APPROVALS.map(fromSample),
  ].filter(Boolean) as Approval[];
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
export const mine = (a: Approval) => hodDecides(a.approver);
/** “Approved” / “Recommended” for a request the HOD has said yes to */
export const yesLabel = (a: Approval) => (mine(a) ? 'Approved' : 'Recommended');

export function approve(a: Approval, note?: string) {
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
  record({ area: 'Approvals', action: yesLabel(a), record: `${a.id} · ${a.title}`, detail: `${mine(a) ? 'HOD decision' : `Sent to the ${a.approver}`}${note ? ` · ${note}` : ''}` });
}

export function askInfo(a: Approval, text: string) {
  if (a.source === 'desk') {
    const t = findTicket(a.ref);
    if (t) sendReply(t, text, 'wait', { kind: 'manual' });
  }
  decisions[a.ref] = { state: 'info', at: nowLabel(), by: by(), note: text.split('\n').find((l) => l && !/^Hi\b/.test(l)) };
  record({ area: 'Approvals', action: 'Asked for information', record: `${a.id} · ${a.title}`, detail: `Message sent to ${a.who.name}` });
}

export function decline(a: Approval, reason: string, text: string) {
  if (a.source === 'desk') {
    const t = findTicket(a.ref);
    if (t) reject(t, reason, text);
  }
  if (a.source === 'activity') setOd(a.ref, 'declined', { approver: a.approver, missing: undefined });
  decisions[a.ref] = { state: 'declined', at: nowLabel(), by: by(), note: reason };
  record({ area: 'Approvals', action: 'Declined', record: `${a.id} · ${a.title}`, detail: `${reason} · message sent to ${a.who.name}` });
}

/** Undo (activity and sample requests; a desk decision is already in the requester's thread) */
export const canUndo = (a: Approval) => a.source !== 'desk' && !!decisions[a.ref];
export function undo(a: Approval) {
  if (!canUndo(a)) return;
  if (a.source === 'activity') setOd(a.ref, 'pending', { approver: ORIG[a.ref]?.approver, missing: ORIG[a.ref]?.missing });
  if (a.source === 'sample' && a.kind === 'timetable' && decisions[a.ref]?.state === 'approved') revertApprovalMove(a.id);
  delete decisions[a.ref];
  record({ area: 'Approvals', action: 'Undid decision', record: `${a.id} · ${a.title}` });
}
