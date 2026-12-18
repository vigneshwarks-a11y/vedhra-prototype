import { useSyncExternalStore } from 'react';
import { DEPTS, LINES, type PlanStatus } from '@/data/admin/budget.sample';
import { approvedLine, isApproved, submittedLine } from '@/screens/admin/journeys/budget/fy28';

/**
 * 2027-28 budget cycle (prototype; saved in this browser). Each department's proposal moves:
 * HOD drafts and submits → Dean reviews (academic schools; central services go straight to Finance) → Finance sets the
 * approved figures → Vice-Chancellor approves (the Chairman can too). Anyone up the chain can send it back with a note.
 */
export type Note = { who: string; at: number; text: string };
/** The Finance Head's income forecast for an institution (₹ Cr), with who set it and when. */
export type IncomeEntry = { value: number; who: string; at: number };
/** What someone did about a KAI spend alert. */
export type AlertState = { state: 'held' | 'asked' | 'cleared' | 'replied'; who: string; at: number; text?: string };
/** The institutional budget the Chairman approved from the Budget Creation Agent: the spending envelope departments plan within */
export type Envelope = { growth: number; at: number; by: string; note: string };
type State = { envelope?: Envelope; income: Record<string, IncomeEntry>; status: Record<string, PlanStatus>; proposed: Record<string, number>; approved: Record<string, number>; notes: Record<string, Note[]>; alerts: Record<string, AlertState> };

const KEY = 'vedhra.admin.budget.v1';
const DAY = 86400000;
const now = Date.now();
const seed = (): State => ({
  status: {},
  proposed: {},
  approved: {},
  alerts: {},
  income: {},
  notes: {
    aiml: [{ who: 'Prof. Lakshmi Rao, Dean', at: now - 2 * DAY, text: 'Lab equipment is 22% above this year. Add the two vendor quotes, or bring it within 10%.' }],
    bca: [{ who: 'Dr. Suresh Rao, HOD', at: now - 3 * DAY, text: 'Submitted. Main increase is two new labs for the BCA data science track.' }],
    mgmt: [{ who: 'Ms. Priya Nair, Finance Head', at: now - DAY, text: 'Cut outreach by 6% to stay within the fee income estimate. Ready for approval.' }],
  },
});

let state: State = (() => {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...seed(), ...JSON.parse(raw) };
  } catch {
    /* fall through */
  }
  return seed();
})();
const subs = new Set<() => void>();
const save = (next: State) => {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage blocked: keeps working for this visit */
  }
  subs.forEach((f) => f());
};
export const useBudget = () =>
  useSyncExternalStore(
    (f) => (subs.add(f), () => subs.delete(f)),
    () => state,
  );

const deptOf = (id: string) => DEPTS.find((d) => d.id === id)!;
// Once the Chairman approves the FY 2027-28 budget (journey 2), Budget Planning shows the HODs' submitted and the approved figures
export const statusOf = (st: State, deptId: string): PlanStatus => (isApproved() ? 'Approved' : (st.status[deptId] ?? deptOf(deptId).status));
export const proposedOf = (st: State, key: string) => submittedLine(key) ?? st.proposed[key] ?? LINES.find((l) => l.key === key)!.proposed27;
/** Finance's figure. Before Finance has set one, none. */
export const approvedOf = (st: State, key: string): number | undefined => {
  const l = LINES.find((x) => x.key === key)!;
  return approvedLine(key) ?? st.approved[key] ?? l.approved27;
};
export const notesOf = (st: State, deptId: string) => st.notes[deptId] ?? [];

const note = (deptId: string, who: string, text: string) => ({ ...state.notes, [deptId]: [...notesOf(state, deptId), { who, at: Date.now(), text }] });

export function setProposed(key: string, v: number) {
  save({ ...state, proposed: { ...state.proposed, [key]: Math.max(0, v) } });
}
export function setApproved(key: string, v: number) {
  save({ ...state, approved: { ...state.approved, [key]: Math.max(0, v) } });
}
/** Moves a department on and leaves a note on its trail. */
export function move(deptId: string, to: PlanStatus, who: string, text: string) {
  const extra: Record<string, number> = {};
  // Reaching Finance: start Finance's figures from the proposal, so Finance only edits what it cuts
  if (to === 'With Finance')
    for (const l of LINES.filter((x) => x.deptId === deptId)) if (state.approved[l.key] === undefined && l.approved27 === undefined) extra[l.key] = proposedOf(state, l.key);
  save({ ...state, status: { ...state.status, [deptId]: to }, approved: { ...state.approved, ...extra }, notes: note(deptId, who, text) });
}
/** Chairman approved the institutional budget (Agentic Tasks): proposals are now checked against its envelope */
export function setEnvelope(e: Envelope) {
  save({ ...state, envelope: e });
}
/** Finance Head: income forecast for one institution; the operating surplus is worked out from it. */
export function setIncome(instId: string, e: IncomeEntry) {
  save({ ...state, income: { ...(state.income ?? {}), [instId]: e } });
}

export function setAlert(id: string, a: AlertState | null) {
  const alerts = { ...state.alerts };
  if (a) alerts[id] = a;
  else delete alerts[id];
  save({ ...state, alerts });
}
/** Read outside React (KAI home cards). */
export const budgetNow = () => state;
export function resetBudget() {
  save(seed());
}

/** Who acts on a department at each status. */
export type BudgetActor = 'hod' | 'dean' | 'finance' | 'approver' | null;
export function actorFor(roleKey: string): BudgetActor {
  return roleKey === 'dept' ? 'hod' : roleKey === 'dean' ? 'dean' : roleKey === 'finance' ? 'finance' : roleKey === 'vc' || roleKey === 'super' ? 'approver' : null;
}
export const canAct = (actor: BudgetActor, s: PlanStatus) =>
  (actor === 'hod' && (s === 'Draft' || s === 'Returned')) || (actor === 'dean' && s === 'With Dean') || (actor === 'finance' && s === 'With Finance') || (actor === 'approver' && s === 'With VC');
