import { useSyncExternalStore } from 'react';
import { CYCLES, FULL_CYCLE, examById, type Level, type PartState } from '@/data/admin/examSchedule.sample';
import { applyFixTo, buildSchedule, checkMove, rebalanceIn, place, type Placements, type SchedCfg } from '@/screens/admin/examScheduler/engine';

/**
 * AI Exam Scheduler store (saved in this browser). One entry per cycle part (PG / UG): none, draft (version n) or published.
 * Only the December cycle carries real placements; the others carry counts and a status.
 */
export type Part = {
  state: PartState;
  version: number;
  placements: Placements;
  cfg: SchedCfg | null;
  /** Rules turned off for this timetable, with their reason */
  off: string[];
  /** Rules or settings changed since the draft was built */
  edited: boolean;
};
type State = Record<string, Part>;
export const partKey = (cycle: string, part: Level) => `${cycle}:${part}`;

const initial = (): State =>
  Object.fromEntries(
    CYCLES.flatMap((c) => (['PG', 'UG'] as Level[]).map((p) => [partKey(c.id, p), { state: c.initial[p].state, version: c.initial[p].version, placements: {}, cfg: null, off: [], edited: false } as Part])),
  );

// Saved in this browser (overall user flow: the Dean's draft reaches the Exam Controller, who publishes it; a role
// switch reloads the page). A vedhra. key, so Reset demonstration clears it.
const KEY = 'vedhra.exams.schedule.v1';
let state: State = (() => {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...initial(), ...JSON.parse(raw) };
  } catch {
    /* fresh */
  }
  return initial();
})();
const subs = new Set<() => void>();
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
};
const set = (next: State) => {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* this visit only */
  }
  subs.forEach((f) => f());
};
export const useExamSchedule = () => useSyncExternalStore(subscribe, () => state);
export const examScheduleSnapshot = () => state;
export const partOf = (cycle: string, part: Level, st: State = state): Part => st[partKey(cycle, part)];

/** Build draft v1 for the chosen parts (December cycle only) */
export function createDrafts(cycle: string, parts: Level[], cfg: SchedCfg) {
  if (cycle !== FULL_CYCLE) return;
  const pl = buildSchedule(parts, cfg, allPlacements(cycle));
  const next = { ...state };
  // PG and UG are built together so they share rooms and invigilators; each part keeps its own exams
  parts.forEach((p) => {
    const mine: Placements = {};
    Object.entries(pl).forEach(([id, v]) => {
      if (examById(id)?.level === p) mine[id] = v;
    });
    next[partKey(cycle, p)] = { state: 'draft', version: 1, placements: mine, cfg, off: cfg.off, edited: false };
  });
  set(next);
}

/** Placements of every part of a cycle together (rooms and invigilators are shared) */
export function allPlacements(cycle: string, st: State = state): Placements {
  return { ...st[partKey(cycle, 'PG')].placements, ...st[partKey(cycle, 'UG')].placements };
}
const patch = (cycle: string, part: Level, fn: (p: Part) => Part) => set({ ...state, [partKey(cycle, part)]: fn(state[partKey(cycle, part)]) });

/** Re-place a part's exams with other parts' placements in view (shared rooms) */
function withOthers(cycle: string, mine: Placements): Placements {
  return { ...allPlacements(cycle), ...mine };
}

export function applyFix(cycle: string, part: Level, examId: string): boolean {
  const all = applyFixTo(allPlacements(cycle), examId);
  if (!all) return false;
  const p = state[partKey(cycle, part)];
  const mine: Placements = {};
  Object.keys({ ...p.placements, [examId]: 1 }).forEach((id) => (mine[id] = all[id]));
  patch(cycle, part, (x) => ({ ...x, placements: mine }));
  // Invigilator swaps may touch the other part
  const other: Level = part === 'PG' ? 'UG' : 'PG';
  const o = state[partKey(cycle, other)];
  if (o.state === 'draft') patch(cycle, other, (x) => ({ ...x, placements: Object.fromEntries(Object.keys(x.placements).map((id) => [id, all[id]])) }));
  return true;
}

export function moveExam(cycle: string, part: Level, examId: string, day: number, slot: 'M' | 'E') {
  const p = state[partKey(cycle, part)];
  const r = checkMove(allPlacements(cycle), examId, day, slot, p.cfg);
  if (r.status === 'blocked' || !r.placement) return false;
  patch(cycle, part, (x) => ({ ...x, placements: place(x.placements, examId, r.placement!), edited: true }));
  return true;
}

export function rebalance(cycle: string, part: Level): { id: string; to: string }[] {
  const p = state[partKey(cycle, part)];
  const { next, moved } = rebalanceIn(withOthers(cycle, p.placements), p.cfg);
  if (moved.length) patch(cycle, part, (x) => ({ ...x, placements: Object.fromEntries(Object.keys(x.placements).map((id) => [id, next[id]])), edited: true }));
  return moved;
}

export function publishCycle(cycle: string) {
  const next = { ...state };
  (['PG', 'UG'] as Level[]).forEach((p) => {
    const k = partKey(cycle, p);
    if (next[k].state === 'draft') next[k] = { ...next[k], state: 'published' };
  });
  set(next);
}

/** Mark every draft part as changed since it was built (a rule or template changed) */
export function markDraftsEdited() {
  const next = { ...state };
  Object.keys(next).forEach((k) => {
    if (next[k].state === 'draft' && !next[k].edited) next[k] = { ...next[k], edited: true };
  });
  set(next);
}

/** Replace one room's invigilator on an exam. The caller picks someone free in that slot. */
export function setInvigilator(cycle: string, examId: string, roomIdx: number, name: string): boolean {
  const part = examById(examId)?.level;
  if (!part) return false;
  const p = state[partKey(cycle, part)];
  const pl = p.placements[examId];
  if (!pl || !pl.rooms[roomIdx]) return false;
  const taken = Object.entries(allPlacements(cycle)).some(([id, x]) => x.day === pl.day && x.slot === pl.slot && x.invigilators.some((f, i) => f === name && !(id === examId && i === roomIdx)));
  if (taken) return false;
  const invigilators = pl.invigilators.map((f, i) => (i === roomIdx ? name : f));
  patch(cycle, part, (x) => ({ ...x, placements: { ...x.placements, [examId]: { ...pl, invigilators } }, edited: true }));
  return true;
}
