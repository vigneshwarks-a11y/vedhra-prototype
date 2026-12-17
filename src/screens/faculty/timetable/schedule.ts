import { useSyncExternalStore } from 'react';
import {
  DEPARTMENT_ANCHOR,
  DEPARTMENT_MEETING,
  EVENT_NOTES,
  WEEKLY_TEMPLATE,
  type TimetableEvent,
} from '@/data/timetable.sample';
import { DEPT_CLASSES } from '@/data/admin/academics.sample';
import { movesFor, slotLabel, timetableSnapshot } from '@/store/timetable';

/* ── Dates ── */
export const WEEKDAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const pad = (n: number) => String(n).padStart(2, '0');
export const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export function parseIso(s: string | null | undefined): Date | null {
  const m = s?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const d = new Date(+m[1], +m[2] - 1, +m[3]);
  return d.getMonth() === +m[2] - 1 ? d : null;
}
/** dd/mm/yyyy, as in the Figma date input */
export const toDmy = (d: Date) => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
export function parseDmy(s: string): Date | null {
  const m = s.trim().match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  if (!m) return null;
  const d = new Date(+m[3], +m[2] - 1, +m[1]);
  return d.getMonth() === +m[2] - 1 && d.getDate() === +m[1] ? d : null;
}
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const addMonths = (d: Date, n: number) => {
  const target = new Date(d.getFullYear(), d.getMonth() + n, 1);
  const last = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  return new Date(target.getFullYear(), target.getMonth(), Math.min(d.getDate(), last));
};
export const sameDay = (a: Date, b: Date) => iso(a) === iso(b);
/** Monday of the week containing d */
export const startOfWeek = (d: Date) => addDays(d, -((d.getDay() + 6) % 7));
export const isWeekend = (d: Date) => d.getDay() === 0 || d.getDay() === 6;

export const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};
export const fromMinutes = (min: number) => `${pad(Math.floor(min / 60))}:${pad(min % 60)}`;
export const durationHours = (e: Pick<TimetableEvent, 'start' | 'end'>) => (toMinutes(e.end) - toMinutes(e.start)) / 60;
export const formatHours = (h: number) => `${Number.isInteger(h) ? h : h.toFixed(1)} h`;

export function weekTitle(start: Date) {
  const end = addDays(start, 6);
  const s = `${start.getDate()} ${MONTHS_SHORT[start.getMonth()]}`;
  const e = `${end.getDate()} ${MONTHS_SHORT[end.getMonth()]} ${end.getFullYear()}`;
  return start.getFullYear() === end.getFullYear() ? `${s} - ${e}` : `${s} ${start.getFullYear()} - ${e}`;
}
export const dayTitle = (d: Date) => `${WEEKDAYS_LONG[d.getDay()]}, ${d.getDate()} ${MONTHS_LONG[d.getMonth()]} ${d.getFullYear()}`;
export const monthTitle = (d: Date) => `${MONTHS_LONG[d.getMonth()]} ${d.getFullYear()}`;
export const shortDay = (d: Date) => `${WEEKDAYS_SHORT[d.getDay()]} ${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`;

/* ── Local changes (demo: kept in memory for the session, shared by all three views) ── */
export type LocalState = { added: TimetableEvent[]; removed: string[] };
let local: LocalState = { added: [], removed: [] };
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export const localSchedule = {
  get: () => local,
  subscribe: (l: () => void) => {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  apply(change: { add?: TimetableEvent[]; remove?: string[] }) {
    const prev = local;
    local = {
      added: [...local.added, ...(change.add ?? [])],
      removed: [...local.removed, ...(change.remove ?? [])],
    };
    emit();
    return () => {
      local = prev;
      emit();
    };
  },
};

export function useLocalSchedule() {
  return useSyncExternalStore(localSchedule.subscribe, localSchedule.get);
}

/* ── Events ── */
function templateEvents(d: Date): TimetableEvent[] {
  const date = iso(d);
  const list = [...(WEEKLY_TEMPLATE[d.getDay()] ?? [])];
  if (d.getDay() === 3) {
    const weeks = Math.round((d.getTime() - DEPARTMENT_ANCHOR.getTime()) / (7 * 864e5));
    if (weeks % 2 === 0) list.push(DEPARTMENT_MEETING);
  }
  return list.map(({ key, ...t }) => {
    const id = `${date}:${key}`;
    return { ...t, ...EVENT_NOTES[id], id, date };
  });
}

/** Classes the HOD moved (published in the HOD portal): gone from the old slot, “Changed” in the new one */
function hodMoves(date: string) {
  const moves = movesFor('mallika', timetableSnapshot());
  const away = moves.flatMap((m) => {
    const key = DEPT_CLASSES.find((c) => c.id === m.classId)?.facKey;
    return key && m.from.date === date ? [`${date}:${key}`] : [];
  });
  const moved: TimetableEvent[] = moves
    .filter((m) => m.to.date === date)
    .flatMap((m) => {
      const c = DEPT_CLASSES.find((k) => k.id === m.classId);
      const t = c?.facKey && Object.values(WEEKLY_TEMPLATE).flat().find((x) => x.key === c.facKey);
      if (!c || !t) return [];
      const { key, ...rest } = t;
      return [{ ...rest, id: `${date}:${key}:moved`, date, start: m.to.start, end: m.to.end, place: `${c.kind} · ${m.to.room}`, changed: `Moved by your HOD from ${slotLabel(m.from)} · ${m.reason}` }];
    });
  return { away, moved };
}

export function eventsOn(d: Date, state: LocalState = local): TimetableEvent[] {
  const date = iso(d);
  const hod = hodMoves(date);
  return [...templateEvents(d).filter((e) => !state.removed.includes(e.id) && !hod.away.includes(e.id)), ...hod.moved, ...state.added.filter((e) => e.date === date)].sort(
    (a, b) => toMinutes(a.start) - toMinutes(b.start),
  );
}

/** Free gaps inside the working day (09:00 to 17:00) */
export function freeGaps(events: TimetableEvent[], from = 9 * 60, to = 17 * 60) {
  const gaps: { start: number; end: number }[] = [];
  let cursor = from;
  for (const e of events) {
    const s = toMinutes(e.start);
    if (s > cursor) gaps.push({ start: cursor, end: Math.min(s, to) });
    cursor = Math.max(cursor, toMinutes(e.end));
  }
  if (cursor < to) gaps.push({ start: cursor, end: to });
  return gaps.filter((g) => g.end - g.start >= 60);
}

export function relativeStart(e: TimetableEvent, now: Date) {
  const start = new Date(`${e.date}T${e.start}:00`);
  const end = new Date(`${e.date}T${e.end}:00`);
  if (now >= start && now < end) return 'now';
  const mins = Math.round((start.getTime() - now.getTime()) / 60000);
  if (mins < 60) return `in ${mins} min`;
  if (sameDay(start, now)) return `in ${Math.floor(mins / 60)} h ${mins % 60 ? `${mins % 60} min` : ''}`.trim();
  return shortDay(start);
}

/** Next (or ongoing) event from `now`, looking up to two weeks ahead */
export function upNext(now: Date, state: LocalState = local) {
  for (let i = 0; i < 14; i++) {
    const d = addDays(now, i);
    const hit = eventsOn(d, state).find((e) => new Date(`${e.date}T${e.end}:00`) > now);
    if (hit) return hit;
  }
  return null;
}
