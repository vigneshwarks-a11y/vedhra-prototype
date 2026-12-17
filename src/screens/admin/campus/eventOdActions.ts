import { useSyncExternalStore } from 'react';
import { defineAction, forRecipients, type ActionItem, type Recipient } from '@/screens/admin/kit/actionCatalogue';
import type { SendResult } from '@/screens/admin/kit/ActionPanel';
import type { ActionHost } from '@/screens/admin/kit/useActionHost';
import { activities, type Activity } from '@/data/studentActivities.sample';
import { logAudit } from '@/store/audit';
import { facultyById } from '@/store/campus';
import { odRules } from '@/store/odRules';
import {
  approveOd,
  askNewProof,
  canApprove,
  classesMissed,
  dayLabel,
  declineOd,
  docMissing,
  eventsFrom,
  overCap,
  proofChecks,
  proofDueDate,
  proofOverdue,
  proofToCheck,
  remindProof,
  studentOf,
  toPrincipal,
  waitingForMe,
  type EventRow,
} from './eventOd';

/* Actions on Events and OD (Phase 3A). Each action is aimed at (event, student) pairs, so the events table,
   the event page and the proof page all share them. Decisions change the real activity records (with Undo). */
export type Pair = { e: EventRow; a: Activity };
export const pairsOf = (events: EventRow[]): Pair[] => events.flatMap((e) => e.acts.map((a) => ({ e, a })));

/* Recipient ids are numbers; keep a registry from id to activity so effects can find the record again */
const ids = new Map<string, number>();
const back = new Map<number, string>();
const idOf = (actId: string) => {
  if (!ids.has(actId)) (ids.set(actId, ids.size + 1), back.set(ids.size, actId));
  return ids.get(actId)!;
};
const pairFor = (id: number): Pair | undefined => {
  const actId = back.get(id);
  const e = eventsFrom(activities).find((x) => x.acts.some((a) => a.id === actId));
  const a = e?.acts.find((x) => x.id === actId);
  return e && a ? { e, a } : undefined;
};
const nameOf = (a: Activity) => studentOf(a.studentId)?.name ?? a.studentId;

/* Attendance credited for approved OD: session state, with Undo */
let credited = new Set<string>();
const subs = new Set<() => void>();
const sub = (f: () => void) => (subs.add(f), () => subs.delete(f));
export const useCredited = () => useSyncExternalStore(sub, () => credited);
function setCredited(actIds: string[], on: boolean) {
  credited = on ? new Set([...credited, ...actIds]) : new Set([...credited].filter((x) => !actIds.includes(x)));
  subs.forEach((f) => f());
}

/** A claim the HOD cannot settle alone: over the cap, a proof that fails its checks, or overdue after a reminder */
export function disputeReason(e: EventRow, a: Activity): string | null {
  if (waitingForMe(a) && overCap(e, a) && !docMissing(a)) return 'Over the OD cap';
  if (proofToCheck(a) && proofChecks(e, a).some((c) => !c.ok)) return 'Proof fails its checks';
  if (a.proof === 'due' && proofOverdue(e, a) && a.reminded) return 'Proof overdue after a reminder';
  return null;
}
const needsProof = (e: EventRow, a: Activity) => a.proof === 'due' || (proofToCheck(a) && proofChecks(e, a).some((c) => !c.ok));

const APPROVE = {
  ...defineAction({ id: 'od-approve', type: 'approve', title: 'Approve OD', audience: 'students', progHead: 'Event', col: 'OD days after' }),
  sentLabel: 'OD approved',
};
const PROOF = defineAction({
  id: 'od-proof',
  type: 'request',
  title: 'Request proof of participation',
  audience: 'students',
  progHead: 'Event',
  col: 'Proof',
  fields: ['name', 'programme', 'due date'],
  template:
    'Dear {name}, please upload your proof of participation for {programme} (a certificate or letter from the organisers, with your name, the event date and a signature) by {due date}. Without it your OD lapses and the day counts as absent.',
});
const FACULTY = defineAction({
  id: 'od-faculty',
  type: 'notify',
  title: 'Notify faculty of OD absences',
  audience: 'faculty',
  progHead: 'Event',
  col: 'Students away',
  fields: ['name', 'programme', 'sessions'],
  template:
    'Dear {name}, students in your classes are away on approved OD for {programme} ({sessions}). Please mark them as OD, not absent, and share any notes they miss. The list is under Student activities in the faculty portal.',
});
const CREDIT = {
  ...defineAction({
    id: 'od-credit',
    type: 'update',
    title: 'Credit attendance for approved OD',
    audience: 'students',
    progHead: 'Event',
    col: 'OD days',
    updateField: { label: 'Attendance for the OD days', options: ['Credited as present'] },
  }),
  sentLabel: 'Attendance credited',
};
const ESCALATE = {
  ...defineAction({
    id: 'od-escalate',
    type: 'escalate',
    title: 'Escalate disputed claims',
    audience: 'staff',
    progHead: 'Event',
    col: 'Why',
    fields: ['name', 'programme', 'reason'],
    template: 'Dear Principal, the OD claim from {name} for {programme} is disputed: {reason}. It needs your decision before the OD days are counted. Details are under Events and OD.',
  }),
  noun: 'claims',
  sentLabel: 'Escalated to the Principal',
};

const rec = (p: Pair, val: string): Recipient => ({ id: idOf(p.a.id), name: nameOf(p.a), prog: p.e.title, val, last: '—' });

/** Actions for a set of (event, student) pairs. Approve is first when anything is waiting; empty ones are left out. */
export function odActions(pairs: Pair[], credit = credited): ActionItem[] {
  const out: ActionItem[] = [];
  const ok = pairs.filter((p) => canApprove(p.e, p.a));
  if (ok.length)
    out.push(
      forRecipients(
        APPROVE,
        ok.map((p) => rec(p, `${p.a.odUsed + p.e.dates.length} of ${odRules().cap}`)),
        `${ok.length} within the cap, letters in`,
      ),
    );
  const proof = pairs.filter((p) => needsProof(p.e, p.a));
  if (proof.length) {
    const due = proofDueDate(proof[0].e);
    out.push({
      ...forRecipients(
        PROOF,
        proof.map((p) => rec(p, p.a.proof === 'due' ? (proofOverdue(p.e, p.a) ? 'Overdue' : 'Due') : 'Needs a new copy')),
        `${proof.length} with proof missing`,
      ),
      due: dayLabel(due),
    });
  }
  const away = pairs.filter((p) => p.a.od === 'approved');
  const byTeacher = new Map<string, { n: number; classes: number; events: Set<string> }>();
  away.forEach((p) =>
    classesMissed(p.e, p.a.studentId).forEach((c) => {
      const t = byTeacher.get(c.teacher) ?? { n: 0, classes: 0, events: new Set() };
      t.n += 1;
      t.classes += 1;
      t.events.add(p.e.title);
      byTeacher.set(c.teacher, t);
    }),
  );
  if (byTeacher.size)
    out.push(
      forRecipients(
        FACULTY,
        [...byTeacher].map(([id, t], i) => ({ id: i, name: facultyById(id)?.name ?? id, prog: [...t.events].join(', '), val: `${t.n} students, ${t.classes} classes`, last: '—' })),
        `${byTeacher.size} ${byTeacher.size === 1 ? 'teacher' : 'teachers'} with classes missed`,
      ),
    );
  const cr = away.filter((p) => !credit.has(p.a.id));
  if (cr.length)
    out.push(
      forRecipients(
        CREDIT,
        cr.map((p) => rec(p, `${p.e.dates.length} ${p.e.dates.length === 1 ? 'day' : 'days'}`)),
        `${cr.length} with approved OD`,
      ),
    );
  const dis = pairs.map((p) => ({ p, why: disputeReason(p.e, p.a) })).filter((x) => x.why);
  if (dis.length)
    out.push(
      forRecipients(
        { ...ESCALATE, noun: dis.length === 1 ? 'claim' : 'claims' },
        dis.map((x) => rec(x.p, x.why!)),
        `${dis.length} disputed ${dis.length === 1 ? 'claim' : 'claims'}`,
      ),
    );
  return out;
}

/** Wrap a host so sending changes the real OD records, with Undo. Reject on the Approve panel declines with the reason. */
export function withOdEffects(host: ActionHost): ActionHost {
  return {
    toast: host.toast,
    report: (it, r, onUndo) => host.report(it, r, r.approval ? onUndo : (apply(it, r) ?? onUndo)),
  };
}
function apply(it: ActionItem, r: SendResult): (() => void) | void {
  const ps = (it.people ?? [])
    .slice(0, r.sent)
    .map((x) => pairFor(x.id))
    .filter(Boolean) as Pair[];
  const undos: (() => void)[] = [];
  const group = (fn: (e: EventRow, ids: string[]) => () => void) => {
    const by = new Map<string, Pair[]>();
    ps.forEach((p) => by.set(p.e.key, [...(by.get(p.e.key) ?? []), p]));
    by.forEach((list) =>
      undos.push(
        fn(
          list[0].e,
          list.map((p) => p.a.id),
        ),
      ),
    );
  };
  if (it.key === 'od-approve') {
    if (r.decision === 'reject') ps.forEach((p) => undos.push(declineOd(p.e, p.a.id, r.reason?.trim() || 'Not approved by the HOD')));
    else group((e, i) => approveOd(e, i, r.reason?.trim() || undefined));
  } else if (it.key === 'od-proof') {
    group((e, i) =>
      remindProof(
        e,
        i.filter((id) => ps.find((p) => p.a.id === id)?.a.proof === 'due'),
      ),
    );
    ps.filter((p) => p.a.proof === 'submitted').forEach((p) =>
      undos.push(
        askNewProof(
          p.e,
          p.a.id,
          proofChecks(p.e, p.a)
            .filter((c) => !c.ok)
            .map((c) => c.text)
            .join('. ') + '.',
        ),
      ),
    );
  } else if (it.key === 'od-credit') {
    const i = ps.map((p) => p.a.id);
    setCredited(i, true);
    logAudit({ area: 'Campus life', action: 'Credited attendance for OD', record: [...new Set(ps.map((p) => p.e.title))].join(', '), detail: ps.map((p) => nameOf(p.a)).join(', ') });
    undos.push(() => setCredited(i, false));
  } else if (it.key === 'od-escalate') {
    ps.filter((p) => disputeReason(p.e, p.a) === 'Over the OD cap').forEach((p) => undos.push(toPrincipal(p.e, p.a.id, 'Escalated')));
  }
  return () => undos.forEach((u) => u());
}
