import { useSyncExternalStore } from 'react';
import { DEPTS } from '@/data/admin/budget.sample';
import { ADMIN_ROLES } from '@/screens/admin/adminRole';

/**
 * Work the Chairman assigns from the cockpit. It goes to the Vice-Chancellor, who assigns it to the departments and
 * offices it concerns (KAI suggests which). Each gets its own copy and replies to the VC; the VC replies to the
 * Chairman. A holder is a persona key ('finance', 'dean' …) or a department ('dept:mech').
 * Saved in this browser (prototype).
 */
export type AStep = { by: string; to?: string; what: 'Assigned' | 'Passed' | 'Done' | 'Progress' | 'Sent up' | 'Approved' | 'Returned'; note?: string; at: number };
/** Objective → Plan → Action → Task; an approval is something sent up for a decision */
export type WorkKind = 'objective' | 'plan' | 'action' | 'task' | 'approval';
/** The outcome a piece of work is measured by (baseline, target, where it is now) */
export type Metric = { label: string; unit?: string; baseline: number; target: number; current: number };
export type Assignment = {
  id: string;
  /** The cockpit attention item it came from */
  itemId: string;
  title: string;
  area: string;
  happened?: string;
  recommend?: string;
  impact?: string;
  /** The module with the evidence */
  link: string;
  /** Persona key or 'dept:<id>' of whoever has it now */
  holder: string;
  /** Set on a department's or office's copy: the task it was assigned from */
  parentId?: string;
  /** A decision the Chairman approved, handed back to whoever sent it up to carry out */
  approved?: boolean;
  status: 'open' | 'done';
  due: number;
  steps: AStep[];
  /** Shared work model (review 18 Dec, section A) */
  kind?: WorkKind;
  /** Short name of what started the chain, for the origin chip: "Retention to 96%" */
  topic?: string;
  metric?: Metric;
  /** Set when an approval has been decided */
  decision?: 'approved' | 'returned';
  /** Free data a journey keeps on its item (plan lines, budget lines …) */
  data?: Record<string, unknown>;
};
type State = Record<string, Assignment>;

const KEY = 'vedhra.admin.assign.v1';
const DAY = 86400000;
let state: State = load();
const listeners = new Set<() => void>();

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    /* start empty */
  }
  return {};
}
export function save(next: State) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
export const useAssignments = () => useSyncExternalStore(subscribe, () => state);
/** Outside React: run a function whenever work changes (a journey keeps its own store in step, e.g. targets) */
export const subscribeAssignments = subscribe;
export const assignmentsNow = () => state;
export const resetAssignments = () => save({});
// Other tabs (and the role switch) see the same work
if (typeof window !== 'undefined')
  window.addEventListener('storage', (e) => {
    if (e.key === KEY) {
      state = load();
      listeners.forEach((l) => l());
    }
  });

export const person = (key: string) => ADMIN_ROLES.find((r) => r.key === key);
const deptOf = (key: string) => (key.startsWith('dept:') ? DEPTS.find((d) => d.id === key.slice(5)) : undefined);
/** Departments whose head has a login in this demo (the School of Computing HOD) */
const HOD_DEPTS = new Set(DEPTS.filter((d) => d.schoolId === 'computing').map((d) => d.id));
const HOD_NAME = 'Dr. Suresh Rao';
/** Not personas: KAI (a KAI alert made into a task) and leaders without a login in this demo */
const OTHERS: Record<string, [string, string]> = {
  kai: ['KAI', 'KAI'],
  'ext:onl': ['Mr. Karthik Rao', 'Mr. Karthik Rao, Chief Executive, Ken42 Online'],
  // Work-item holders who work in their own portals, not the admin portal's View as: faculty (#/) and student (#/student)
  faculty: ['Dr. Mallika K', 'Dr. Mallika K, Faculty'],
  student: ['Arjun R', 'Arjun R, Student'],
};
/** Level shown in chains and chips for the holders above that have one */
const OTHER_LEVEL: Record<string, string> = { faculty: 'Faculty', student: 'Student' };
/** "Ms. Priya Nair, Finance Head" · "Head of Mechanical Engineering" */
export const personName = (key: string) => {
  if (OTHERS[key]) return OTHERS[key][1];
  const d = deptOf(key);
  if (d) return HOD_DEPTS.has(d.id) ? `${HOD_NAME}, Head of ${d.name}` : `Head of ${d.name}`;
  const r = person(key);
  return r ? `${r.name}, ${r.level}` : key;
};
export const shortName = (key: string) => {
  if (OTHERS[key]) return OTHERS[key][0];
  const d = deptOf(key);
  if (d) return HOD_DEPTS.has(d.id) ? `${HOD_NAME} (${d.name})` : `Head of ${d.name}`;
  return person(key)?.name ?? key;
};
/** Is this holder the persona viewing? A department's copy is the HOD's when the HOD has a login. */
export const holderIsMe = (holder: string, roleKey: string) => holder === roleKey || (roleKey === 'dept' && holder.startsWith('dept:') && HOD_DEPTS.has(holder.slice(5)));

/** Five working days from now */
function dueFrom(t: number) {
  const d = new Date(t);
  let n = 0;
  while (n < 5) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0 && d.getDay() !== 6) n++;
  }
  return d.getTime();
}
export const dueLabel = (t: number) => new Date(t).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });

/** The Chairman's task for a cockpit item (not the departments' copies) */
export const forItem = (itemId: string, st = state) => Object.values(st).find((a) => a.itemId === itemId && !a.parentId);
export const heldBy = (roleKey: string, st = state) => Object.values(st).filter((a) => a.status === 'open' && holderIsMe(a.holder, roleKey));
export const childrenOf = (id: string, st = state) => Object.values(st).filter((a) => a.parentId === id);
/** Who replies are owed to: whoever assigned this copy */
export const assignerOf = (a: Assignment) => a.steps[0].by;

export function assign(item: Omit<Assignment, 'id' | 'holder' | 'status' | 'due' | 'steps'>, by: string, to: string, note?: string, due?: number) {
  const at = Date.now();
  const id = `as-${item.itemId}-${to.replace(':', '-')}-${at.toString(36)}`;
  save({ ...state, [id]: { kind: 'task', ...item, id, holder: to, status: 'open', due: due ?? dueFrom(at), steps: [{ by, to, what: 'Assigned', note: note?.trim() || undefined, at }] } });
  return id;
}
/** Send something up for a decision (above a limit, or for sign-off). It shows as "Sent to …" for the sender. */
export function sendUp(item: Omit<Assignment, 'id' | 'holder' | 'status' | 'due' | 'steps' | 'kind'>, by: string, to: string, note?: string) {
  const at = Date.now();
  const id = `ap-${item.itemId}-${at.toString(36)}`;
  save({ ...state, [id]: { ...item, kind: 'approval', id, holder: to, status: 'open', due: dueFrom(at), steps: [{ by, to, what: 'Sent up', note: note?.trim() || undefined, at }] } });
  return id;
}
/** Approve or send back an approval; the sender sees the decision */
export function decide(id: string, by: string, decision: 'approved' | 'returned', note?: string) {
  const a = state[id];
  if (!a) return;
  save({ ...state, [id]: { ...a, status: 'done', decision, steps: [...a.steps, { by, what: decision === 'approved' ? 'Approved' : 'Returned', note: note?.trim() || undefined, at: Date.now() }] } });
  // The final FY 2027-28 budget (fy28.ts sendFinal), approved from Tasks, Decisions or the budget page: an institutional
  // decision, so it goes to History and the audit log (loaded on demand: history reads the cockpit, which reads this store)
  const fd = a.data as { fy28?: string; finalTotal?: number; surplus?: number; holds?: string[]; scenario?: string } | undefined;
  if (fd?.fy28 === 'final' && decision === 'approved')
    void import('@/store/history').then(({ history }) =>
      history.record({
        id: `fy28-final-${id}`,
        eventDate: new Date().toISOString().slice(0, 10),
        title: 'FY 2027-28 budget approved',
        category: 'Faculty & Finance',
        summary: `${personName(by)} approved the consolidated FY 2027-28 budget${fd.finalTotal ? ` of ₹${fd.finalTotal.toFixed(2)} Cr` : ''}${fd.holds?.length ? `, with ${fd.holds.length} departments held at the draft` : ''}${note?.trim() ? `: “${note.trim()}”` : ''}.`,
        decisionMakers: ['Department heads', 'Ms. Priya Nair, Finance Head', personName(by)].join(' · '),
        assumptions: [fd.scenario ? `${fd.scenario} scenario` : '', fd.surplus !== undefined ? `Projected surplus ₹${fd.surplus.toFixed(2)} Cr` : ''].filter(Boolean),
        relatedRoute: '/admin/budget?tab=fy28',
      }),
    );
}
/** The latest decision on an item sent up (by its itemId), if any */
export const decisionOf = (itemId: string, st = state) =>
  Object.values(st)
    .filter((a) => a.itemId === itemId && a.kind === 'approval')
    .sort((a, b) => b.steps[0].at - a.steps[0].at)[0];
/** Copies of an item (every holder), newest first */
export const copiesOf = (itemId: string, st = state) => Object.values(st).filter((a) => a.itemId === itemId).sort((a, b) => b.steps[0].at - a.steps[0].at);

const progressOf = (m: Metric) => (m.target === m.baseline ? 1 : Math.max(0, Math.min(1, (m.current - m.baseline) / (m.target - m.baseline))));
/** Same measure: the same label and unit (an objective and the plan that carries its KPI) */
const sameMeasure = (a?: Metric, b?: Metric) => !!a && !!b && a.label === b.label && (a.unit ?? '') === (b.unit ?? '');
/**
 * Move an item's outcome metric. Three measures stay apart (Gap 1, 21 Dec): task completion (tasks done of assigned,
 * see taskCompletion), objective achievement (the KPI moving from baseline to target, metricProgress) and actual
 * performance (the measured KPI). So a parent follows a child only when both measure the SAME thing (a plan and its
 * objective both on first-year retention): the value is copied, never averaged from children that measure something
 * else (a mentee's attendance, a department's tasks). `rollup: false` keeps even a same-measure parent as it is.
 */
export function setProgress(id: string, current: number, by: string, note?: string, rollup = true) {
  const next: State = { ...state };
  const a = next[id];
  if (!a?.metric) return;
  next[id] = { ...a, metric: { ...a.metric, current }, steps: [...a.steps, { by, what: 'Progress', note: note ?? `${a.metric.label}: ${current}${a.metric.unit ?? ''}`, at: Date.now() }] };
  let p = rollup && a.parentId ? next[a.parentId] : undefined;
  while (p && sameMeasure(p.metric, a.metric)) {
    if (p.metric!.current !== current) next[p.id] = { ...p, metric: { ...p.metric!, current } };
    p = p.parentId ? next[p.parentId] : undefined;
  }
  save(next);
}
/**
 * A measured (or, in this prototype, simulated) outcome for a KPI: every item in the same chain that carries the same
 * measure gets the value, so the objective, its plan and the cockpit show one figure.
 */
export function recordOutcome(id: string, current: number, by: string, note?: string) {
  const a = state[id];
  if (!a?.metric) return;
  let root = a;
  for (let i = 0; root.parentId && state[root.parentId] && i < 8; i++) root = state[root.parentId];
  const tree = [root, ...descendantsOf(root.id)].filter((x) => sameMeasure(x.metric, a.metric));
  const at = Date.now();
  const next: State = { ...state };
  for (const x of tree)
    next[x.id] = { ...x, metric: { ...x.metric!, current }, steps: [...x.steps, { by, what: 'Progress', note: note ?? `${a.metric.label}: ${current}${a.metric.unit ?? ''} (outcome recorded)`, at }] };
  save(next);
}
/** Every item under an item, any depth */
export function descendantsOf(id: string, st = state): Assignment[] {
  const kids = Object.values(st).filter((a) => a.parentId === id);
  return [...kids, ...kids.flatMap((k) => descendantsOf(k.id, st))];
}
/** Task completion under an item: work items (tasks and actions, not approvals) done of those assigned. Never a KPI. */
export function taskCompletion(id: string, st = state) {
  const items = descendantsOf(id, st).filter((x) => x.kind !== 'approval');
  const done = items.filter((x) => x.status === 'done').length;
  return { done, total: items.length, pct: items.length ? Math.round((done / items.length) * 100) : 0 };
}
export const metricProgress = (a: Assignment) => (a.metric ? progressOf(a.metric) : undefined);
/** Short level of a holder for chains and chips: "Chairman", "VC", "HOD" */
export function levelOf(key: string) {
  if (key === 'super') return 'Chairman';
  if (key === 'vc') return 'VC';
  if (key.startsWith('dept:') || key === 'dept') return 'HOD';
  if (OTHER_LEVEL[key]) return OTHER_LEVEL[key];
  if (OTHERS[key]) return OTHERS[key][0];
  return person(key)?.level ?? key;
}
/** Who it came through, top first: ["Chairman", "VC"] for a task the VC passed on from the Chairman */
export function chainOf(a: Assignment, st = state): string[] {
  const up = a.parentId && st[a.parentId] ? chainOf(st[a.parentId], st) : [];
  const by = levelOf(assignerOf(a));
  return up[up.length - 1] === by ? up : [...up, by];
}
/** The origin chip: "From Chairman · Retention to 96%" */
export const originChip = (a: Assignment, st = state) => `From ${chainOf(a, st).join(' → ')}${a.topic ? ` · ${a.topic}` : ''}`;
/** The holder assigns it to the departments and offices it concerns; each gets its own copy, the holder keeps the task. */
export function delegate(id: string, by: string, units: string[], note?: string) {
  const a = state[id];
  const at = Date.now();
  const n = note?.trim() || undefined;
  const next: State = { ...state };
  units.forEach((u, i) => {
    const cid = `${id}-${u.replace(':', '-')}-${(at + i).toString(36)}`;
    next[cid] = { ...a, id: cid, parentId: id, holder: u, status: 'open', steps: [{ by, to: u, what: 'Assigned', note: n, at }] };
  });
  next[id] = { ...a, steps: [...a.steps, ...units.map((u) => ({ by, to: u, what: 'Passed' as const, note: n, at }))] };
  save(next);
}

/** Departments and offices KAI suggests for an item, from the programmes and areas the item names */
const SUGGEST: Record<string, string[]> = {
  'r-nirf': ['dept:mech', 'dept:mgmt', 'dept:bca'], // B.Tech Mechanical, MBA, MCA
  'r-mech': ['dept:mech'],
  'r-faculty': ['dean', 'dept:cse'],
  'r-attn': ['dean'],
  'r-timetable': ['dean'],
  'r-papers': ['exams'],
  'r-seating': ['exams'],
  'r-supp': ['exams', 'dept:bca'],
  'r-unrec': ['finance'],
  'r-overdue90': ['finance'],
  'r-fee-escal': ['finance'],
  'target-collection': ['finance'],
  'target-intake': ['admissions'],
  'target-retention': ['dean'],
  'target-pass': ['dean'],
};
const BY_AREA: Record<string, string> = { Fees: 'finance', Examination: 'exams', Admissions: 'admissions', Academic: 'dean', Rankings: 'dean', Support: 'cio' };
export const suggestedUnits = (itemId: string, area: string) => SUGGEST[itemId.replace(/^dec-/, '')] ?? (BY_AREA[area] ? [BY_AREA[area]] : []);
/** Offices (personas) and every department, for the picker */
export const OFFICES = ['dean', 'finance', 'exams', 'admissions', 'cio'];
export const DEPARTMENTS = DEPTS.map((d) => ({ key: `dept:${d.id}`, name: d.name, group: `${d.inst} · ${d.school}` }));
export function complete(id: string, by: string, reply: string) {
  const a = state[id];
  save({ ...state, [id]: { ...a, status: 'done', steps: [...a.steps, { by, what: 'Done', note: reply.trim(), at: Date.now() }] } });
}

/** One line on where it stands: "With Ms. Priya Nair (passed by Prof. Anil Deshpande)" or "Done by …" */
export function whereLabel(a: Assignment, st = state) {
  const last = a.steps[a.steps.length - 1];
  if (a.kind === 'approval') return a.decision ? `${a.decision === 'approved' ? 'Approved' : 'Sent back'} by ${shortName(last.by)}` : `Sent to ${levelOf(a.holder)}`;
  if (a.status === 'done') return `Done by ${shortName(last.by)}`;
  const kids = childrenOf(a.id, st);
  if (!kids.length) return `With ${shortName(a.holder)}`;
  return `With ${shortName(a.holder)} · ${kids.filter((k) => k.status === 'done').length} of ${kids.length} replied`;
}
export const timeAgoShort = (t: number) => {
  const d = Math.floor((Date.now() - t) / DAY);
  return d <= 0 ? 'today' : d === 1 ? 'yesterday' : `${d} days ago`;
};
