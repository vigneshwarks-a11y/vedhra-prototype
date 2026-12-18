import { useSyncExternalStore } from 'react';
import { DEPTS } from '@/data/admin/budget.sample';
import { ADMIN_ROLES } from '@/screens/admin/adminRole';

/**
 * Work the Chairman assigns from the cockpit. It goes to the Vice-Chancellor, who assigns it to the departments and
 * offices it concerns (KAI suggests which). Each gets its own copy and replies to the VC; the VC replies to the
 * Chairman. A holder is a persona key ('finance', 'dean' …) or a department ('dept:mech').
 * Saved in this browser (prototype).
 */
export type AStep = { by: string; to?: string; what: 'Assigned' | 'Passed' | 'Done'; note?: string; at: number };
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
function save(next: State) {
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
export const assignmentsNow = () => state;

export const person = (key: string) => ADMIN_ROLES.find((r) => r.key === key);
const deptOf = (key: string) => (key.startsWith('dept:') ? DEPTS.find((d) => d.id === key.slice(5)) : undefined);
/** Departments whose head has a login in this demo (the School of Computing HOD) */
const HOD_DEPTS = new Set(DEPTS.filter((d) => d.schoolId === 'computing').map((d) => d.id));
const HOD_NAME = 'Dr. Suresh Rao';
/** "Ms. Priya Nair, Finance Head" · "Head of Mechanical Engineering" */
export const personName = (key: string) => {
  const d = deptOf(key);
  if (d) return HOD_DEPTS.has(d.id) ? `${HOD_NAME}, Head of ${d.name}` : `Head of ${d.name}`;
  const r = person(key);
  return r ? `${r.name}, ${r.level}` : key;
};
export const shortName = (key: string) => {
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

export function assign(item: Omit<Assignment, 'id' | 'holder' | 'status' | 'due' | 'steps'>, by: string, to: string, note?: string) {
  const at = Date.now();
  const id = `as-${item.itemId}-${at.toString(36)}`;
  save({ ...state, [id]: { ...item, id, holder: to, status: 'open', due: dueFrom(at), steps: [{ by, to, what: 'Assigned', note: note?.trim() || undefined, at }] } });
  return id;
}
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
  if (a.status === 'done') return `Done by ${shortName(last.by)}`;
  const kids = childrenOf(a.id, st);
  if (!kids.length) return `With ${shortName(a.holder)}`;
  return `With ${shortName(a.holder)} · ${kids.filter((k) => k.status === 'done').length} of ${kids.length} replied`;
}
export const timeAgoShort = (t: number) => {
  const d = Math.floor((Date.now() - t) / DAY);
  return d <= 0 ? 'today' : d === 1 ? 'yesterday' : `${d} days ago`;
};
