import { useSyncExternalStore } from 'react';
import { APPROVAL_MOVES, BUSY, CS_CLASSES, DEPT_CLASSES, type ClassKind, type DeptClass } from '@/data/admin/academics.sample';

/** Psychology (the faculty portal's own classes) and School of Computing (the HOD's By week view) */
const ALL_CLASSES: DeptClass[] = [...DEPT_CLASSES, ...CS_CLASSES];
import { logAudit } from './audit';

/**
 * Timetable store (HOD, Psychology). One-off class moves, published by the HOD on the Timetable page or by
 * approving a move request in Approvals, and the draft timetable for the next term (built with KAI).
 * The faculty portal reads published moves: the class leaves its old slot and shows “Changed” in the new one.
 * In memory for the prototype; every write logs an audit entry.
 */
export type Slot = { date: string; start: string; end: string; room: string };
export type ClassChange = { id: string; classId: string; from: Slot; to: Slot; reason: string; via: string; at: string };
export type DraftSlot = { day: number; start: string; end: string; code: string; title: string; kind: ClassKind; room: string; teacher: string | null };

type State = { changes: ClassChange[]; draft: { term: string; slots: DraftSlot[]; at: string } | null };
let state: State = { changes: [], draft: null };
const subs = new Set<() => void>();
const set = (patch: Partial<State>) => {
  state = { ...state, ...patch };
  subs.forEach((f) => f());
};
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
};
export const useTimetable = () => useSyncExternalStore(subscribe, () => state);
export const timetableSnapshot = () => state;

/* ── Dates ── */
const pad = (n: number) => String(n).padStart(2, '0');
export const isoOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const dateOf = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const addDaysIso = (iso: string, n: number) => {
  const d = dateOf(iso);
  d.setDate(d.getDate() + n);
  return isoOf(d);
};
const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const dayLabel = (iso: string) => {
  const d = dateOf(iso);
  return `${WD[d.getDay()]} ${d.getDate()} ${MO[d.getMonth()]}`;
};
export const slotLabel = (s: Pick<Slot, 'date' | 'start'>) => `${dayLabel(s.date)}, ${s.start}`;
const mins = (t: string) => +t.slice(0, 2) * 60 + +t.slice(3);
const overlap = (a: { start: string; end: string }, b: { start: string; end: string }) => mins(a.start) < mins(b.end) && mins(b.start) < mins(a.end);
const nowLabel = () => {
  const d = new Date();
  return `Today, ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

/* ── Reads ── */
export type Occurrence = DeptClass & { date: string; occId: string; change?: ClassChange; movedAway?: ClassChange };
/** Every class on a date, with published moves applied (a moved-away class stays listed, marked, so the HOD sees both ends) */
export function classesOn(date: string, s = state, list: DeptClass[] = ALL_CLASSES): Occurrence[] {
  const wd = dateOf(date).getDay();
  const base: Occurrence[] = list.filter((c) => c.day === wd).map((c) => {
    const movedAway = s.changes.find((x) => x.classId === c.id && x.from.date === date);
    return { ...c, date, occId: `${date}:${c.id}`, movedAway };
  });
  const movedIn: Occurrence[] = s.changes
    .filter((x) => x.to.date === date && list.some((k) => k.id === x.classId))
    .map((x) => {
      const c = list.find((k) => k.id === x.classId)!;
      return { ...c, date, start: x.to.start, end: x.to.end, room: x.to.room, occId: `${date}:${c.id}:moved`, change: x };
    });
  return [...base, ...movedIn].sort((a, b) => mins(a.start) - mins(b.start) || a.code.localeCompare(b.code));
}

/** Published moves for one teacher's classes (the faculty timetable reads these) */
export const movesFor = (teacher: string, s = state) => s.changes.filter((x) => DEPT_CLASSES.find((c) => c.id === x.classId)?.teacher === teacher);

export type Check = { ok: boolean; text: string };
/** Can this class move to `to`? Teacher, room and the students' other classes, plus the teacher's fixed commitments */
export function checkMove(c: DeptClass, fromDate: string, to: Slot, s = state): Check[] {
  const others = classesOn(to.date, s).filter((o) => !o.movedAway && !(o.id === c.id && o.date === fromDate));
  const wd = dateOf(to.date).getDay();
  const teacherClash = others.find((o) => o.teacher === c.teacher && overlap(o, to));
  const busy = BUSY.find((b) => b.teacher === c.teacher && b.day === wd && overlap(b, to));
  const roomClash = others.find((o) => o.room === to.room && overlap(o, to));
  const cohortClash = others.find((o) => o.semester === c.semester && o.id !== c.id && overlap(o, to));
  const weekend = wd === 0 || wd === 6;
  return [
    weekend ? { ok: false, text: `${dayLabel(to.date)} is a weekend` } : teacherClash ? { ok: false, text: `The teacher has ${teacherClash.code} then` } : busy ? { ok: false, text: `The teacher has ${busy.what.toLowerCase()} then` } : { ok: true, text: 'The teacher is free' },
    roomClash ? { ok: false, text: `${to.room} has ${roomClash.code} then` } : { ok: true, text: `${to.room} is free` },
    cohortClash ? { ok: false, text: `Semester ${c.semester} students have ${cohortClash.code} then` } : { ok: true, text: `No clash for the ${c.students ? `${c.students} ` : ''}students` },
  ];
}

/* ── Writes ── */
let seq = 0;
export function publishMove(c: DeptClass, fromDate: string, to: Slot, reason: string, via = 'Timetable') {
  const change: ClassChange = { id: `TC-${++seq}`, classId: c.id, from: { date: fromDate, start: c.start, end: c.end, room: c.room }, to, reason, via, at: nowLabel() };
  set({ changes: [...state.changes.filter((x) => !(x.classId === c.id && x.from.date === fromDate)), change] });
  logAudit({ area: 'Timetable', action: 'Moved a class', record: `${c.code} ${c.title} · ${slotLabel(change.from)}`, detail: `Now ${slotLabel(to)}, ${to.room} · ${reason}${via !== 'Timetable' ? ` · ${via}` : ''}` });
  return change;
}
export function undoMove(id: string) {
  const ch = state.changes.find((x) => x.id === id);
  if (!ch) return;
  set({ changes: state.changes.filter((x) => x.id !== id) });
  const c = ALL_CLASSES.find((k) => k.id === ch.classId)!;
  logAudit({ area: 'Timetable', action: 'Undid a class move', record: `${c.code} ${c.title} · ${slotLabel(ch.from)}` });
}

/** Approving a move request in Approvals publishes the move; undoing the decision takes it back */
export function applyApprovalMove(apId: string) {
  const m = APPROVAL_MOVES[apId];
  const c = m && DEPT_CLASSES.find((k) => k.id === m.classId);
  if (c) publishMove(c, m.fromDate, m.to, m.reason, `Approved request ${apId}`);
}
export function revertApprovalMove(apId: string) {
  const m = APPROVAL_MOVES[apId];
  const ch = m && state.changes.find((x) => x.classId === m.classId && x.from.date === m.fromDate);
  if (ch) undoMove(ch.id);
}

export function saveDraft(term: string, termName: string, slots: DraftSlot[]) {
  set({ draft: { term, slots, at: nowLabel() } });
  logAudit({ area: 'Timetable', action: 'Saved a draft timetable', record: termName, detail: `${slots.length} weekly slots · with KAI` });
}
