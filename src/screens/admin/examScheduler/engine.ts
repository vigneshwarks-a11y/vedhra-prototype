/**
 * The scheduling engine (a simple greedy). Pure functions: the store keeps the placements.
 * Order: PG first when the PG-week rule is on, then core, then larger exams. A slot is capped at about 90% of all seats.
 * Core exams of the same cohort and group never share a slot. Then rooms (big rooms first) and one invigilator per room.
 */
import { COHORTS, DAYS, EXAMS, FACULTY, ROOMS, SLOT_CAP, TOTAL_SEATS, UNFIT, cohortOf, examById, type Exam, type Level, type SlotId } from '@/data/admin/examSchedule.sample';

export type RoomUse = { room: string; seats: number; students: number };
export type Placement = { day: number; slot: SlotId; rooms: RoomUse[]; invigilators: string[] };
export type Placements = Record<string, Placement>;
export type SchedCfg = {
  /** Rule ids that are on (presets the user added) */
  presets: string[];
  /** Policy or last-cycle rule ids turned off for this timetable */
  off: string[];
  /** Same-seat rule: a home room per student, or the seat number kept with the room allowed to change */
  seat: 'home' | 'keep';
  /** Prefer rules: 'next' strict (next morning), 'allow' lets the other slot be used */
  overflow: 'next' | 'allow';
};
export const DEFAULT_CFG: SchedCfg = { presets: ['pgweek'], off: [], seat: 'home', overflow: 'next' };

export const cellKey = (day: number, slot: SlotId) => `${day}:${slot}`;
export const SLOT_IDS: SlotId[] = ['M', 'E'];
export const ALL_CELLS = DAYS.flatMap((_, d) => SLOT_IDS.map((s) => ({ day: d, slot: s })));
const ROOMS_BIG_FIRST = [...ROOMS].sort((a, b) => b.seats - a.seats);

const examsOf = (parts: Level[]) => EXAMS.filter((e) => parts.includes(e.level));
export const isUnfit = (id: string) => UNFIT.some((u) => u.examId === id);

/** Seats used and exams in each cell */
export function loadOf(pl: Placements) {
  const m: Record<string, { seats: number; students: number; exams: string[] }> = {};
  ALL_CELLS.forEach((c) => (m[cellKey(c.day, c.slot)] = { seats: 0, students: 0, exams: [] }));
  Object.entries(pl).forEach(([id, p]) => {
    const c = m[cellKey(p.day, p.slot)];
    c.exams.push(id);
    c.students += examById(id)?.students ?? 0;
    c.seats += p.rooms.reduce((n, r) => n + r.seats, 0);
  });
  return m;
}

function usedIn(pl: Placements, day: number, slot: SlotId, skip?: string) {
  const rooms = new Set<string>();
  const fac = new Set<string>();
  Object.entries(pl).forEach(([id, p]) => {
    if (id === skip || p.day !== day || p.slot !== slot) return;
    p.rooms.forEach((r) => rooms.add(r.room));
    p.invigilators.forEach((f) => fac.add(f));
  });
  return { rooms, fac };
}

/** Fill big rooms first; the last room is the smallest that fits what's left. `prefer` names are taken first. */
export function allocateRooms(students: number, free: Set<string> | ((name: string) => boolean), prefer: string[] = []): RoomUse[] | null {
  const ok = (name: string) => (typeof free === 'function' ? free(name) : !free.has(name));
  const avail = ROOMS_BIG_FIRST.filter((r) => ok(r.name));
  const out: RoomUse[] = [];
  let left = students;
  prefer.forEach((n) => {
    const r = avail.find((x) => x.name === n);
    if (r && left > 0) {
      const take = Math.min(left, prefer.length > 1 ? Math.ceil(students / prefer.length) : r.seats, r.seats);
      out.push({ room: r.name, seats: r.seats, students: take });
      left -= take;
    }
  });
  const rest = avail.filter((r) => !out.some((o) => o.room === r.name));
  while (left > 0) {
    const fit = [...rest].reverse().find((r) => r.seats >= left);
    const r = fit ?? rest[0];
    if (!r) return null;
    rest.splice(rest.indexOf(r), 1);
    const take = Math.min(left, r.seats);
    out.push({ room: r.name, seats: r.seats, students: take });
    left -= take;
  }
  return out;
}

/** One invigilator per room: not already on duty in the slot, not the course's own teacher, fewest duties so far */
function pickInvigilators(n: number, busy: Set<string>, duties: Map<string, number>, teacher: string, avoidOwn: boolean, forced?: string): string[] | null {
  const out: string[] = forced && !busy.has(forced) ? [forced] : [];
  const pool = FACULTY.filter((f) => !busy.has(f) && !out.includes(f) && !(avoidOwn && f === teacher)).sort((a, b) => (duties.get(a) ?? 0) - (duties.get(b) ?? 0));
  while (out.length < n) {
    const f = pool.shift();
    if (!f) return null;
    out.push(f);
  }
  return out;
}
const dutiesOf = (pl: Placements) => {
  const m = new Map<string, number>();
  Object.values(pl).forEach((p) => p.invigilators.forEach((f) => m.set(f, (m.get(f) ?? 0) + 1)));
  return m;
};

function coreClash(pl: Placements, e: Exam, day: number, slot: SlotId) {
  if (!e.core) return false;
  return Object.entries(pl).some(([id, p]) => {
    const o = examById(id);
    return o && id !== e.id && p.day === day && p.slot === slot && o.core && o.cohort === e.cohort && o.group === e.group;
  });
}

/** Can the exam go in this cell? Returns the rooms and invigilators, or the reason it can't. */
function tryCell(pl: Placements, e: Exam, day: number, slot: SlotId, cfg: SchedCfg, duties: Map<string, number>): { p: Placement } | { why: 'clash' | 'seats' | 'invig' } {
  if (coreClash(pl, e, day, slot)) return { why: 'clash' };
  const { rooms: busyRooms, fac } = usedIn(pl, day, slot, e.id);
  const load = Object.entries(pl).reduce((n, [id, p]) => (id !== e.id && p.day === day && p.slot === slot ? n + p.rooms.reduce((x, r) => x + r.seats, 0) : n), 0);
  const rooms = allocateRooms(e.students, busyRooms);
  if (!rooms || load + rooms.reduce((n, r) => n + r.seats, 0) > TOTAL_SEATS * SLOT_CAP) return { why: 'seats' };
  const inv = pickInvigilators(rooms.length, fac, duties, e.teacher, !cfg.off.includes('own'));
  if (!inv) return { why: 'invig' };
  return { p: { day, slot, rooms, invigilators: inv } };
}

/** Cells for an exam in the order the rules prefer them */
function candidates(e: Exam, cfg: SchedCfg): { day: number; slot: SlotId }[] {
  const pgWeek = cfg.presets.includes('pgweek') && e.level === 'PG';
  let cells = ALL_CELLS.filter((c) => !pgWeek || c.day < 5);
  let pref: SlotId | null = null;
  if (cfg.presets.includes('years') && (e.year === 1 || e.year === 2)) pref = e.year === 1 ? 'M' : 'E';
  else if (cfg.presets.includes('corefirst')) pref = e.core ? 'M' : 'E';
  if (pref) {
    const first = cells.filter((c) => c.slot === pref);
    cells = cfg.overflow === 'allow' ? [...first, ...cells.filter((c) => c.slot !== pref)] : first;
  }
  return cells;
}

export function buildSchedule(parts: Level[], cfg: SchedCfg, base: Placements = {}): Placements {
  const pl: Placements = { ...base };
  const duties = dutiesOf(base);
  const pgFirst = cfg.presets.includes('pgweek');
  const order = examsOf(parts)
    .filter((e) => !isUnfit(e.id))
    .sort((a, b) => (pgFirst ? Number(b.level === 'PG') - Number(a.level === 'PG') : 0) || Number(b.core) - Number(a.core) || b.students - a.students);
  order.forEach((e) => {
    for (const c of candidates(e, cfg)) {
      const r = tryCell(pl, e, c.day, c.slot, cfg, duties);
      if ('p' in r) {
        pl[e.id] = r.p;
        r.p.invigilators.forEach((f) => duties.set(f, (duties.get(f) ?? 0) + 1));
        return;
      }
    }
  });
  Object.keys(base).forEach((id) => delete pl[id]);
  return pl;
}

/* ── Checks ── */
export function conflictsOf(pl: Placements): { exam: string; msg: string }[] {
  const out: { exam: string; msg: string }[] = [];
  const cells = new Map<string, string[]>();
  Object.entries(pl).forEach(([id, p]) => cells.set(cellKey(p.day, p.slot), [...(cells.get(cellKey(p.day, p.slot)) ?? []), id]));
  cells.forEach((ids, k) => {
    const rooms = new Map<string, string>();
    const facs = new Map<string, string>();
    ids.forEach((id) => {
      pl[id].rooms.forEach((r) => {
        if (rooms.has(r.room)) out.push({ exam: id, msg: `${r.room} is booked twice in ${k}` });
        rooms.set(r.room, id);
        if (r.students > r.seats) out.push({ exam: id, msg: `${r.room} is over capacity` });
      });
      pl[id].invigilators.forEach((f) => {
        if (facs.has(f)) out.push({ exam: id, msg: `${f} is on two duties in ${k}` });
        facs.set(f, id);
      });
      const e = examById(id)!;
      if (e.core && ids.some((o) => o !== id && examById(o)!.core && examById(o)!.cohort === e.cohort && examById(o)!.group === e.group)) out.push({ exam: id, msg: 'Students sit two exams at once' });
    });
  });
  return out;
}

export function statsOf(pl: Placements, parts: Level[]) {
  const scope = examsOf(parts);
  const done = scope.filter((e) => pl[e.id]);
  const backlog = scope.filter((e) => !pl[e.id]);
  const students = COHORTS.filter((c) => parts.includes(c.level)).reduce((n, c) => n + c.students, 0);
  const hit = COHORTS.filter((c) => parts.includes(c.level)).reduce((n, c) => {
    // Students who sit a backlog exam aren't fully scheduled yet
    const miss = backlog.filter((e) => e.cohort === c.id).reduce((x, e) => x + e.students, 0);
    return n + Math.max(0, c.students - miss);
  }, 0);
  return {
    inScope: scope.length,
    scheduled: done.length,
    backlog: backlog.length,
    conflicts: conflictsOf(pl).length,
    students,
    fully: hit,
    bookings: Object.values(pl).reduce((n, p) => n + p.rooms.length, 0),
    duties: Object.values(pl).reduce((n, p) => n + p.invigilators.length, 0),
  };
}

export type MoveCheck = { status: 'ok' | 'warn' | 'blocked'; message: string; placement?: Placement };
export function checkMove(pl: Placements, examId: string, day: number, slot: SlotId, cfg: SchedCfg | null): MoveCheck {
  const e = examById(examId);
  if (!e) return { status: 'blocked', message: 'Exam not found' };
  const c: SchedCfg = cfg ?? DEFAULT_CFG;
  const without = { ...pl };
  delete without[examId];
  const r = tryCell(without, e, day, slot, c, dutiesOf(without));
  if ('why' in r)
    return {
      status: 'blocked',
      message: r.why === 'clash' ? `Students of ${cohortOf(e.cohort).name} would sit two core exams at once` : r.why === 'seats' ? 'Not enough free seats in that slot' : 'No invigilator is free in that slot',
    };
  const warns: string[] = [];
  const l = loadOf(without)[cellKey(day, slot)].seats + r.p.rooms.reduce((n, x) => n + x.seats, 0);
  if (l > TOTAL_SEATS * 0.8) warns.push(`Slot ${Math.round((l / TOTAL_SEATS) * 100)}% full`);
  if (c.presets.includes('pgweek') && e.level === 'PG' && day >= 5) warns.push('PG exams should finish in the first 5 days');
  if (c.presets.includes('years') && ((e.year === 1 && slot === 'E') || (e.year === 2 && slot === 'M'))) warns.push(`Year ${e.year} prefers ${e.year === 1 ? 'mornings' : 'evenings'}`);
  return warns.length ? { status: 'warn', message: warns.join(' · '), placement: r.p } : { status: 'ok', message: 'No clashes', placement: r.p };
}

/** The clash-free cell closest in time to the exam's current one (or the first one for an unscheduled exam) */
export function nearestFree(pl: Placements, examId: string, cfg: SchedCfg | null): { day: number; slot: SlotId } | null {
  const cur = pl[examId];
  const here = cur ? cur.day * 2 + (cur.slot === 'M' ? 0 : 1) : 0;
  const sorted = ALL_CELLS.map((c, i) => ({ c, i }))
    .filter(({ c }) => !(cur && c.day === cur.day && c.slot === cur.slot))
    .sort((a, b) => Math.abs(a.i - here) - Math.abs(b.i - here));
  const hit = sorted.find(({ c }) => checkMove(pl, examId, c.day, c.slot, cfg).status !== 'blocked');
  return hit ? hit.c : null;
}

export function place(pl: Placements, examId: string, p: Placement): Placements {
  return { ...pl, [examId]: p };
}

/** Apply a suggested fix for a backlog exam. Rooms or the invigilator named in the fix are used when free. */
export function applyFixTo(pl: Placements, examId: string): Placements | null {
  const u = UNFIT.find((x) => x.examId === examId);
  const e = examById(examId);
  if (!u || !e) return null;
  let next = { ...pl };
  const { rooms: busyRooms, fac } = usedIn(next, u.day, u.slot);
  const rooms = allocateRooms(e.students, busyRooms, u.rooms ?? []);
  if (!rooms) return null;
  let inv: string[];
  if (u.invigilator) {
    // Free the named invigilator from any other duty in that slot, and give that room someone else
    Object.entries(next).forEach(([id, p]) => {
      if (p.day === u.day && p.slot === u.slot && p.invigilators.includes(u.invigilator!)) {
        const busy = new Set([...fac, ...p.invigilators, u.invigilator!]);
        const swap = pickInvigilators(1, busy, dutiesOf(next), examById(id)!.teacher, true);
        if (swap) next = { ...next, [id]: { ...p, invigilators: p.invigilators.map((f) => (f === u.invigilator ? swap[0] : f)) } };
      }
    });
    const now = usedIn(next, u.day, u.slot).fac;
    inv = pickInvigilators(rooms.length, now, dutiesOf(next), e.teacher, true, u.invigilator) ?? [];
  } else {
    inv = pickInvigilators(rooms.length, fac, dutiesOf(next), e.teacher, true) ?? [];
  }
  if (inv.length < rooms.length) return null;
  return place(next, examId, { day: u.day, slot: u.slot, rooms, invigilators: inv });
}

export function busiest(pl: Placements) {
  const l = loadOf(pl);
  const top = Object.entries(l).sort((a, b) => b[1].seats - a[1].seats)[0];
  const [d, s] = top[0].split(':');
  return { day: Number(d), slot: s as SlotId, pct: Math.round((top[1].seats / TOTAL_SEATS) * 100), key: top[0] };
}

/** Move up to 3 electives from the busiest slot to lighter days. Returns the new placements and what moved. */
export function rebalanceIn(pl: Placements, cfg: SchedCfg | null): { next: Placements; moved: { id: string; to: string }[] } {
  let next = pl;
  const moved: { id: string; to: string }[] = [];
  const b = busiest(pl);
  const electives = Object.keys(pl)
    .filter((id) => pl[id].day === b.day && pl[id].slot === b.slot && !examById(id)!.core)
    .sort((x, y) => examById(y)!.students - examById(x)!.students);
  for (const id of electives) {
    if (moved.length >= 3) break;
    const load = loadOf(next);
    const target = ALL_CELLS.filter((c) => c.day !== b.day)
      .sort((x, y) => load[cellKey(x.day, x.slot)].seats - load[cellKey(y.day, y.slot)].seats)
      .find((c) => checkMove(next, id, c.day, c.slot, cfg).status === 'ok');
    if (!target) continue;
    const r = checkMove(next, id, target.day, target.slot, cfg);
    if (r.placement) {
      next = place(next, id, r.placement);
      moved.push({ id, to: `${DAYS[target.day]} · ${target.slot === 'M' ? 'Morning' : 'Evening'}` });
    }
  }
  return { next, moved };
}
