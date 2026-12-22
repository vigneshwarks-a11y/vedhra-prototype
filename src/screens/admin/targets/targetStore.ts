import { useSyncExternalStore } from 'react';
import { CAMPUS, INSTX } from '@/data/admin/group.sample';
import { retainedExtra } from '@/data/shared/retentionJourney';
import { assign, assignmentsNow, decide, decisionOf, forItem, sendUp, subscribeAssignments } from '@/screens/admin/assign/assignStore';
import { ACCEPTED_NOW, INTAKE_CHAIR_ITEM, INTAKE_TOPIC, INTAKE_VC_ITEM, SEATFILL_ITEM, defaultProposal, type TargetLine } from '@/screens/admin/journeys/admissions/intakeModel';

/**
 * The group's targets for 2026-27 and who sets them (Garima, 18 Dec 2026: "the lower level creates the target"). The
 * role that owns the area proposes; the Vice-Chancellor reviews and sends it on; the Chairman approves (he can also
 * approve straight away). The cockpit, the modules and KAI home all read the approved value from here, and "now" is
 * worked out from the shared group figures, so no page types its own number. Prototype: saved in this browser.
 */
export type TargetId = 'intake' | 'collection' | 'retention' | 'pass' | 'ranking';
export type TStatus = 'approved' | 'proposed' | 'withChairman' | 'returned';
export type TEvent = { who: string; what: string; at: number };
export type TEntry = {
  value: number;
  approvedBy: string;
  approvedAt: number;
  status: TStatus;
  /** The change asked for, while it is moving */
  proposed?: number;
  proposedFor?: string;
  reason?: string;
  note?: string;
  /** Approved for next year; this year's target (value) does not change mid-year */
  next?: number;
  history: TEvent[];
};

export type TargetDef = {
  id: TargetId;
  label: string;
  /** Where the target is set and tracked */
  module: string;
  moduleLabel: string;
  /** Role key that proposes it */
  owner: string;
  ownerName: string;
  unit: '%' | 'students' | 'score';
  /** Higher is better for all of these */
  now: () => number;
  hint: string;
};

const sum = <T,>(xs: T[], f: (x: T) => number) => xs.reduce((a, x) => a + f(x), 0);
/* eslint-disable @typescript-eslint/no-explicit-any */
const C = CAMPUS as any[];

export const TARGETS: TargetDef[] = [
  {
    id: 'intake',
    label: 'New-student intake',
    module: '/admin/intel/admissions',
    moduleLabel: 'Admissions',
    owner: 'admissions',
    ownerName: 'Mr. Ravi Kumar, Head of Admissions',
    unit: 'students',
    now: () => sum(C, (c) => c.intake),
    hint: 'All institutions, this academic year',
  },
  {
    id: 'collection',
    label: 'Fees collected against amounts due',
    module: '/admin/intel/fees',
    moduleLabel: 'Fees and Collections',
    owner: 'finance',
    ownerName: 'Ms. Priya Nair, Finance Head',
    unit: '%',
    now: () => {
      const col = sum(C, (c) => c.fee.collected);
      return (col / (col + sum(C, (c) => c.fee.overdue))) * 100;
    },
    hint: 'By 31 March · amounts that have fallen due',
  },
  {
    id: 'retention',
    label: 'First-year retention',
    module: '/admin/intel/academic',
    moduleLabel: 'Academic',
    owner: 'dean',
    ownerName: 'Prof. Lakshmi Rao, Dean of Academics',
    unit: '%',
    // Plus the students the retention journey's interventions kept, MEASURED (recorded weeks), never KAI's prediction
    now: () => (sum(C, (c) => c.retained + retainedExtra(c.id)) / sum(C, (c) => c.cohort)) * 100,
    hint: 'Students from last year’s intake still enrolled in year two',
  },
  {
    id: 'pass',
    label: 'End-semester pass rate',
    module: '/admin/intel/academic',
    moduleLabel: 'Academic',
    owner: 'dean',
    ownerName: 'Prof. Lakshmi Rao, Dean of Academics',
    unit: '%',
    now: () => sum(C, (c) => c.students * c.pass) / sum(C, (c) => c.students),
    hint: 'Weighted by students, all campuses',
  },
  {
    id: 'ranking',
    label: 'NIRF University score (top 10)',
    module: '/admin/rankings',
    moduleLabel: 'Ranking and Accreditation',
    owner: 'vc',
    ownerName: 'Prof. Anil Deshpande, Vice-Chancellor',
    unit: 'score',
    now: () => (INSTX as any).ku.nirf.today,
    hint: 'Ken42 University · KAI estimate of the score the top 10 needs (rank 18 today)',
  },
];
export const targetDef = (id: TargetId) => TARGETS.find((t) => t.id === id)!;

const DAY = 86400000;
const t0 = Date.now();
const CHAIRMAN = 'Dr. Raghav Menon, Chairman';
const VC = 'Prof. Anil Deshpande, Vice-Chancellor';
const approved = (value: number, ago: number): TEntry => ({ value, approvedBy: CHAIRMAN, approvedAt: t0 - ago * DAY, status: 'approved', history: [{ who: CHAIRMAN, what: `Approved ${value}`, at: t0 - ago * DAY }] });

const seed = (): Record<TargetId, TEntry> => ({
  // Rubina's "Add 60 B.Tech Computer Science seats for 2027 at Pune": raised by Admissions, sent on by the VC
  intake: {
    ...approved(1520, 128),
    status: 'withChairman',
    proposed: 1580,
    proposedFor: '2027-28',
    reason: '60 more B.Tech Computer Science seats at Pune: 3,120 applications for 240 seats this year.',
    history: [
      { who: CHAIRMAN, what: 'Approved 1,520', at: t0 - 128 * DAY },
      { who: 'Mr. Ravi Kumar, Head of Admissions', what: 'Proposed 1,580 for 2027-28', at: t0 - 4 * DAY },
      { who: VC, what: 'Sent to the Chairman', at: t0 - 2 * DAY },
    ],
  },
  // Rubina's goal chip "Collect 97% of fees due every year", proposed by Finance and waiting for the VC
  collection: {
    ...approved(95, 128),
    status: 'proposed',
    proposed: 97,
    proposedFor: '2027-28',
    reason: 'Instalment plans and the 90-day follow-up should lift collections; School of Design is already at 93.5%.',
    history: [
      { who: CHAIRMAN, what: 'Approved 95%', at: t0 - 128 * DAY },
      { who: 'Ms. Priya Nair, Finance Head', what: 'Proposed 97% for 2027-28', at: t0 - DAY },
    ],
  },
  // 96%: the VC's retention objective (user decision); the Dean's target says the same
  retention: approved(96, 128),
  pass: approved(88, 128),
  // NIRF: rank 18 today, top 10 needs about 68 (Rubina's example, 18 to 10)
  ranking: approved(68, 90),
});

const KEY = 'vedhra.admin.targets.v1';
let state: Record<TargetId, TEntry> = (() => {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      // Retention target moved from 95% to 96% (one figure with the VC's objective): only an untouched seed is moved
      if (saved.retention?.value === 95 && saved.retention.status === 'approved' && (saved.retention.history?.length ?? 0) <= 1) delete saved.retention;
      // NIRF target moved from the top-100 score (49.5) to the top-10 score (68): only an untouched seed is moved
      if (saved.ranking?.value === 49.5 && saved.ranking.status === 'approved' && (saved.ranking.history?.length ?? 0) <= 1) delete saved.ranking;
      return { ...seed(), ...saved };
    }
  } catch {
    /* fall through */
  }
  return seed();
})();
const subs = new Set<() => void>();
const save = (next: Record<TargetId, TEntry>) => {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage blocked: works for this visit */
  }
  subs.forEach((f) => f());
};
export const targetsNow = () => state;
export const useTargets = () =>
  useSyncExternalStore(
    (f) => (subs.add(f), () => subs.delete(f)),
    () => state,
  );

export const fmtTarget = (id: TargetId, v: number) => {
  const u = targetDef(id).unit;
  return u === '%' ? `${v.toFixed(v % 1 ? 1 : 0)}%` : u === 'students' ? new Intl.NumberFormat('en-IN').format(Math.round(v)) : v.toFixed(1);
};

/** What this role can do with a target now */
export type TAction = 'propose' | 'forward' | 'approve' | null;
export function actionFor(roleKey: string, id: TargetId, st = state): TAction {
  const e = st[id];
  const d = targetDef(id);
  // The Chairman approves only what the VC has sent on (or the VC's own ranking target)
  if (roleKey === 'super' && e.status === 'withChairman') return 'approve';
  if (roleKey === 'vc' && e.status === 'proposed' && d.owner !== 'vc') return 'forward';
  if (roleKey === d.owner && (e.status === 'approved' || e.status === 'returned')) return 'propose';
  return null;
}
export const waitingFor = (roleKey: string, st = state) => TARGETS.filter((d) => {
  const a = actionFor(roleKey, d.id, st);
  return a === 'approve' || a === 'forward' || (a === 'propose' && st[d.id].status === 'returned');
});

const stamp = (e: TEntry, who: string, what: string): TEntry => ({ ...e, history: [...e.history, { who, what, at: Date.now() }] });

export function proposeTarget(id: TargetId, who: string, value: number, reason: string, data?: Record<string, unknown>) {
  const d = targetDef(id);
  const e = state[id];
  const next: TEntry = { ...e, status: d.owner === 'vc' ? 'withChairman' : 'proposed', proposed: value, proposedFor: '2027-28', reason, note: undefined };
  save({ ...state, [id]: stamp(next, who, `Proposed ${fmtTarget(id, value)} for 2027-28`) });
  if (id === 'intake') intakeSentUp(value, reason, data);
}
export function forwardTarget(id: TargetId, who: string) {
  save({ ...state, [id]: stamp({ ...state[id], status: 'withChairman' }, who, 'Sent to the Chairman') });
  if (id === 'intake') closeOpen(INTAKE_VC_ITEM, 'approved');
}
export function approveTarget(id: TargetId, who: string) {
  const e = state[id];
  const v = e.proposed ?? e.value;
  save({ ...state, [id]: stamp({ value: e.value, approvedBy: e.approvedBy, approvedAt: e.approvedAt, status: 'approved', next: v, history: e.history }, who, `Approved ${fmtTarget(id, v)} for 2027-28`) });
  if (id === 'intake') {
    closeOpen(INTAKE_CHAIR_ITEM, 'approved');
    ensureSeatFill();
  }
}
/** The Chairman (or VC) changed an approved goal's target in Strategic Goals or Priorities: the same target everywhere */
export function setTargetValue(id: TargetId, value: number, who: string) {
  const e = state[id];
  if (!Number.isFinite(value) || e.value === value) return;
  save({ ...state, [id]: stamp({ ...e, value, approvedBy: who, approvedAt: Date.now() }, who, `Set ${fmtTarget(id, value)} in Strategic Goals`) });
}
export function returnTarget(id: TargetId, who: string, note: string) {
  save({ ...state, [id]: stamp({ ...state[id], status: 'returned', note }, who, `Sent back: ${note}`) });
  if (id === 'intake') {
    closeOpen(INTAKE_VC_ITEM, 'returned', note);
    closeOpen(INTAKE_CHAIR_ITEM, 'returned', note);
  }
}

/* ── Intake target through the shared work model (Admissions Head row: Intake target → VC → Chairman) ──
 * The owner's proposal is also an approval item: the VC decides it in Tasks or on Home, and on approval it goes on to
 * the Chairman as a second approval item. Either way (Tasks or this module's own buttons) the target and the items
 * stay in step. Once approved, the Chairman's decision reaches the Admissions Head as the seat-fill objective, which
 * the weekly report moves (cockpit: Decisions in motion). */
const CHAIRMAN_KEY = 'super';
const intakeLines = (): TargetLine[] => {
  const it = decisionOf(INTAKE_VC_ITEM);
  const lines = it?.data?.lines as TargetLine[] | undefined;
  return lines?.length ? lines : defaultProposal();
};
function intakeSentUp(value: number, reason: string, data?: Record<string, unknown>) {
  const open = decisionOf(INTAKE_VC_ITEM);
  if (open && open.status === 'open') decide(open.id, 'admissions', 'returned', 'Replaced by a new proposal');
  const lines = (data?.lines as TargetLine[] | undefined) ?? undefined;
  sendUp(
    {
      itemId: INTAKE_VC_ITEM,
      title: `Intake target 2027-28: ${fmtTarget('intake', value)} new students`,
      area: 'Admissions',
      happened: reason,
      recommend: lines ? `Per programme: ${lines.map((l) => `${l.prog} ${l.proposed}`).join(', ')}.` : undefined,
      impact: lines ? `KAI forecast for these programmes: ${lines.reduce((n, l) => n + l.forecast, 0)} on the current pace; capacity ${lines.reduce((n, l) => n + l.capacity, 0)}.` : undefined,
      link: '/admin/intel/admissions?tab=target',
      topic: INTAKE_TOPIC,
      data: { value, ...(data ?? {}) },
    },
    'admissions',
    'vc',
    reason,
  );
}
function closeOpen(itemId: string, decision: 'approved' | 'returned', note?: string) {
  const it = decisionOf(itemId);
  if (it && it.status === 'open') decide(it.id, it.holder, decision, note);
}
function ensureSeatFill() {
  if (state.intake.next == null || forItem(SEATFILL_ITEM)) return;
  const lines = intakeLines();
  const total = lines.reduce((n, l) => n + l.proposed, 0);
  assign(
    {
      itemId: SEATFILL_ITEM,
      // An action with an outcome metric (not an objective: there is nothing to plan, only seats to fill)
      kind: 'action',
      title: `Fill the 2027 intake: ${fmtTarget('intake', state.intake.next)} new students approved`,
      area: 'Admissions',
      happened: `The Chairman approved the 2027-28 intake target of ${fmtTarget('intake', state.intake.next)} for the group.`,
      recommend: `Ken42 University and School of Design programmes: ${total} seats (${lines.map((l) => `${l.prog} ${l.proposed}`).join(', ')}). Report seat fill weekly.`,
      link: '/admin/intel/admissions?tab=seats',
      topic: INTAKE_TOPIC,
      metric: { label: 'Seats filled', baseline: ACCEPTED_NOW, target: total, current: ACCEPTED_NOW },
      data: { lines },
    },
    CHAIRMAN_KEY,
    'admissions',
    'Approved. Fill these seats and report weekly.',
  );
}
/** Keep the intake target in step with decisions taken on the approval items (Tasks, Home) */
function syncIntake() {
  const st = assignmentsNow();
  const vcI = decisionOf(INTAKE_VC_ITEM, st);
  const chI = decisionOf(INTAKE_CHAIR_ITEM, st);
  const e = state.intake;
  const VC = 'Prof. Anil Deshpande, Vice-Chancellor';
  if (vcI) {
    const chFresh = !!chI && chI.steps[0].at >= vcI.steps[0].at;
    if (vcI.decision === 'approved' && !chFresh) {
      if (e.status === 'proposed') save({ ...state, intake: stamp({ ...e, status: 'withChairman' }, VC, 'Sent to the Chairman') });
      const v = (vcI.data?.value as number | undefined) ?? state.intake.proposed ?? state.intake.value;
      sendUp({ itemId: INTAKE_CHAIR_ITEM, title: `Intake target 2027-28: ${fmtTarget('intake', v)} new students`, area: 'Admissions', happened: vcI.happened, recommend: vcI.recommend, impact: vcI.impact, link: '/admin/intel/admissions?tab=target', topic: INTAKE_TOPIC, data: vcI.data }, 'vc', CHAIRMAN_KEY, 'Reviewed and recommended by the Vice-Chancellor.');
      return;
    }
    if (vcI.decision === 'returned' && e.status === 'proposed' && vcI.steps.at(-1)?.note !== 'Replaced by a new proposal')
      save({ ...state, intake: stamp({ ...e, status: 'returned', note: vcI.steps.at(-1)?.note ?? 'Sent back' }, VC, `Sent back: ${vcI.steps.at(-1)?.note ?? ''}`) });
    if (chFresh && chI!.decision === 'approved' && e.status === 'withChairman') {
      const v = e.proposed ?? e.value;
      save({ ...state, intake: stamp({ value: e.value, approvedBy: e.approvedBy, approvedAt: e.approvedAt, status: 'approved', next: v, history: e.history }, CHAIRMAN, `Approved ${fmtTarget('intake', v)} for 2027-28`) });
    }
    if (chFresh && chI!.decision === 'returned' && e.status === 'withChairman') save({ ...state, intake: stamp({ ...e, status: 'returned', note: chI!.steps.at(-1)?.note ?? 'Sent back' }, CHAIRMAN, `Sent back: ${chI!.steps.at(-1)?.note ?? ''}`) });
  }
  ensureSeatFill();
}
let syncing = false;
const queueSync = () => {
  if (syncing) return;
  syncing = true;
  queueMicrotask(() => {
    syncing = false;
    syncIntake();
  });
};
if (typeof window !== 'undefined') {
  subscribeAssignments(queueSync);
  queueSync();
}

export function timeOf(at: number): string {
  const d = Math.round((Date.now() - at) / 86400000);
  if (d <= 0) return 'today';
  if (d === 1) return 'yesterday';
  if (d < 14) return `${d} days ago`;
  return `on ${new Date(at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`;
}
