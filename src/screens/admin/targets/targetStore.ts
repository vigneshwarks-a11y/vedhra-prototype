import { useSyncExternalStore } from 'react';
import { CAMPUS, INSTX } from '@/data/admin/group.sample';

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
    now: () => (sum(C, (c) => c.retained) / sum(C, (c) => c.cohort)) * 100,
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
    label: 'NIRF University score (top 100)',
    module: '/admin/rankings',
    moduleLabel: 'Ranking and Accreditation',
    owner: 'vc',
    ownerName: 'Prof. Anil Deshpande, Vice-Chancellor',
    unit: 'score',
    now: () => (INSTX as any).ku.nirf.today,
    hint: 'Ken42 University · KAI estimate of the score the top 100 needs',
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
  retention: approved(95, 128),
  pass: approved(88, 128),
  ranking: approved(49.5, 90),
});

const KEY = 'vedhra.admin.targets.v1';
let state: Record<TargetId, TEntry> = (() => {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...seed(), ...JSON.parse(raw) };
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

export function proposeTarget(id: TargetId, who: string, value: number, reason: string) {
  const d = targetDef(id);
  const e = state[id];
  const next: TEntry = { ...e, status: d.owner === 'vc' ? 'withChairman' : 'proposed', proposed: value, proposedFor: '2027-28', reason, note: undefined };
  save({ ...state, [id]: stamp(next, who, `Proposed ${fmtTarget(id, value)} for 2027-28`) });
}
export function forwardTarget(id: TargetId, who: string) {
  save({ ...state, [id]: stamp({ ...state[id], status: 'withChairman' }, who, 'Sent to the Chairman') });
}
export function approveTarget(id: TargetId, who: string) {
  const e = state[id];
  const v = e.proposed ?? e.value;
  save({ ...state, [id]: stamp({ value: e.value, approvedBy: e.approvedBy, approvedAt: e.approvedAt, status: 'approved', next: v, history: e.history }, who, `Approved ${fmtTarget(id, v)} for 2027-28`) });
}
export function returnTarget(id: TargetId, who: string, note: string) {
  save({ ...state, [id]: stamp({ ...state[id], status: 'returned', note }, who, `Sent back: ${note}`) });
}

export function timeOf(at: number): string {
  const d = Math.round((Date.now() - at) / 86400000);
  if (d <= 0) return 'today';
  if (d === 1) return 'yesterday';
  if (d < 14) return `${d} days ago`;
  return `on ${new Date(at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`;
}
