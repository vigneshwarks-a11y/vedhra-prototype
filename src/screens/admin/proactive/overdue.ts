import { useSyncExternalStore } from 'react';
import { assignerOf, assignmentsNow, chainOf, holderIsMe, levelOf, personName, useAssignments, type Assignment } from '@/screens/admin/assign/assignStore';
import { alertById } from './proactiveStore';

/**
 * KAI flags overdue shared work (overall user flow: Chairman Tasks "KAI flags anything overdue", VC Goal progress
 * "KAI escalates missed dates"). Any open item in the shared work model past its due date:
 * - shows at once for whoever assigned it (Home and Tasks), and for the Chairman with where it sits in the chain;
 * - two days after the missed date it escalates one level up: to the assigner's manager (HOD → Dean → VC → Chairman),
 *   or, for a task made from a KAI alert, to the next person on that alert's ladder.
 * Follow-ups are saved in this browser (prototype) and reach the holder's bell.
 */
const DAY = 86400000;
/** Days after the missed date before it goes one level up */
export const ESCALATE_AFTER_DAYS = 2;

/** One level up from a persona or department */
export function upOf(key: string): string | undefined {
  if (key.startsWith('dept:') || key === 'dept') return 'dean';
  const UP: Record<string, string> = { faculty: 'dept', student: 'faculty', dean: 'vc', finance: 'vc', exams: 'vc', admissions: 'vc', cio: 'vc', placement: 'vc', research: 'vc', vc: 'super', 'ext:onl': 'super' };
  return UP[key];
}

export type OverdueRow = {
  a: Assignment;
  daysLate: number;
  /** "Chairman → VC → HOD": where the item sits in the chain, top first, ending with whoever has it */
  chain: string;
  assigner: string;
  /** Who it goes to when escalated, and whether it has got there */
  upTo?: string;
  escalated: boolean;
  /** When it reaches (or reached) the next level */
  escalatesAt: number;
  /** Why this person sees it */
  why: 'assigned' | 'escalated' | 'chain' | 'holder';
};

/** Where a missed item goes one level up */
function upFor(a: Assignment): string | undefined {
  if (a.itemId.startsWith('kai-')) {
    const al = alertById(a.itemId.slice(4));
    if (al) {
      const i = al.ladder.findIndex((l) => l.key === a.holder || holderIsMe(a.holder, l.key));
      const next = i >= 0 ? al.ladder[i + 1]?.key : al.ladder[1]?.key;
      if (next) return next;
    }
  }
  const by = assignerOf(a);
  return by === 'kai' ? upOf(a.holder) : upOf(by);
}

const isOpenWork = (a: Assignment) => a.status === 'open' && a.kind !== 'approval';

export function rowOf(a: Assignment, st = assignmentsNow(), now = Date.now()): Omit<OverdueRow, 'why'> {
  const daysLate = Math.max(0, Math.floor((now - a.due) / DAY));
  const upTo = upFor(a);
  const escalatesAt = a.due + ESCALATE_AFTER_DAYS * DAY;
  return { a, daysLate, chain: [...chainOf(a, st), levelOf(a.holder)].join(' → '), assigner: assignerOf(a), upTo, escalated: !!upTo && now >= escalatesAt, escalatesAt };
}

/** Everything overdue this persona should see: what they assigned, what escalated to them, and for the Chairman all of it */
export function overdueItems(roleKey: string, st = assignmentsNow(), now = Date.now()): OverdueRow[] {
  const out: OverdueRow[] = [];
  for (const a of Object.values(st)) {
    if (!isOpenWork(a) || a.due >= now) continue;
    const r = rowOf(a, st, now);
    const why: OverdueRow['why'] | undefined =
      r.assigner === roleKey ? 'assigned' : r.escalated && r.upTo && holderIsMe(r.upTo, roleKey) ? 'escalated' : roleKey === 'super' ? 'chain' : holderIsMe(a.holder, roleKey) ? 'holder' : undefined;
    if (why) out.push({ ...r, why });
  }
  const rank = { escalated: 0, assigned: 1, chain: 2, holder: 3 };
  return out.sort((x, y) => rank[x.why] - rank[y.why] || y.daysLate - x.daysLate);
}
/** For Home and the Tasks list: not the ones the person holds (those show under With me with a chip) */
export const overdueToChase = (roleKey: string, st = assignmentsNow(), now = Date.now()) => overdueItems(roleKey, st, now).filter((r) => r.why !== 'holder');
export const isOverdue = (a: Assignment, now = Date.now()) => isOpenWork(a) && a.due < now;

export function overdueLine(r: OverdueRow) {
  const late = r.daysLate === 0 ? 'due date passed today' : `${r.daysLate} ${r.daysLate === 1 ? 'day' : 'days'} late`;
  const up = r.upTo ? personName(r.upTo).split(',')[0] : undefined;
  const esc = !up ? '' : r.escalated ? ` · escalated to ${up}` : ` · goes to ${up} on ${new Date(r.escalatesAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} if still open`;
  return `${late}${esc}`;
}

/* ── Follow-ups ── */
type FState = Record<string, { by: string; at: number }[]>;
const KEY = 'vedhra.admin.overdue.v1';
let fstate: FState = (() => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}');
  } catch {
    return {};
  }
})();
const subs = new Set<() => void>();
export function followUp(id: string, by: string) {
  fstate = { ...fstate, [id]: [...(fstate[id] ?? []), { by, at: Date.now() }] };
  try {
    localStorage.setItem(KEY, JSON.stringify(fstate));
  } catch {
    /* this visit only */
  }
  subs.forEach((f) => f());
}
export const followUpsNow = () => fstate;
export const useFollowUps = () =>
  useSyncExternalStore(
    (f) => (subs.add(f), () => subs.delete(f)),
    () => fstate,
  );
export const lastFollowUp = (id: string, st = fstate) => st[id]?.[st[id].length - 1];

/** Hook: overdue rows for a persona, live */
export function useOverdue(roleKey: string, chaseOnly = true) {
  const st = useAssignments();
  useFollowUps();
  return chaseOnly ? overdueToChase(roleKey, st) : overdueItems(roleKey, st);
}
