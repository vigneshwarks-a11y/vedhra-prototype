import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { Phase } from '@/layout/PortalContext';
import type { HomeStat } from '@/data/home.sample';
import { ABSENT_DAYS, COUNTDOWN_OFFSET, HOLIDAYS, HOME_TODAY, PROFILE_HISTORY, SEMESTER, WATCHLIST_SINCE } from '@/data/homeDate.sample';
import type { TimetableEvent } from '@/data/timetable.sample';
import { addDays, eventsOn, isWeekend, iso, parseIso, shortDay, toMinutes } from '../timetable/schedule';

export const TODAY = parseIso(HOME_TODAY)!;
const START = parseIso(SEMESTER.start)!;

/** Days from a to b (b - a), ignoring time of day */
export const dayDiff = (a: Date, b: Date) => Math.round((parseIso(iso(b))!.getTime() - parseIso(iso(a))!.getTime()) / 864e5);

export const clampToSemester = (key: string) => (key < SEMESTER.start ? SEMESTER.start : key > SEMESTER.end ? SEMESTER.end : key);

/** Selected Home date from `?date=yyyy-mm-dd` (missing, invalid or outside the semester → today). */
export function useHomeDate() {
  const [params, setParams] = useSearchParams();
  const raw = params.get('date');
  const parsed = parseIso(raw);
  const key = parsed && iso(parsed) >= SEMESTER.start && iso(parsed) <= SEMESTER.end ? iso(parsed) : HOME_TODAY;
  const date = parseIso(key)!;
  const isToday = key === HOME_TODAY;

  const setDate = useCallback(
    (next: string) => {
      const p = new URLSearchParams(params);
      const k = clampToSemester(next);
      if (k === HOME_TODAY) p.delete('date');
      else p.set('date', k);
      setParams(p);
    },
    [params, setParams],
  );
  return { key, date, isToday, setDate, rel: relation(date) };
}

export type DateRelation = 'today' | 'past' | 'future';
export const relation = (d: Date): DateRelation => (iso(d) === HOME_TODAY ? 'today' : iso(d) < HOME_TODAY ? 'past' : 'future');

/** "Today", "Yesterday", "Tomorrow" or null */
export function relativeName(d: Date) {
  const n = dayDiff(TODAY, d);
  return n === 0 ? 'Today' : n === -1 ? 'Yesterday' : n === 1 ? 'Tomorrow' : null;
}

/** Academic week of the semester (Week 1 = the week of 19 Oct). */
export const academicWeek = (d: Date) => Math.floor(dayDiff(START, d) / 7) + 1;

export const holidayOn = (d: Date) => HOLIDAYS[iso(d)] ?? null;
export const isWorkingDay = (d: Date) => !isWeekend(d) && !holidayOn(d);

/** Classes and meetings on the day, from the Timetable source (none on holidays). */
export function classesOn(d: Date, state?: Parameters<typeof eventsOn>[1]): TimetableEvent[] {
  return holidayOn(d) ? [] : eventsOn(d, state);
}

/** 24-hour "14:00" → "2:00 PM" (Home's Today card follows the prototype's 12-hour times) */
export function to12h(hhmm: string) {
  const m = toMinutes(hhmm);
  const h = Math.floor(m / 60);
  return `${((h + 11) % 12) + 1}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

/* ── Term to date (summary strip) ── */

function workingDaysUntil(d: Date) {
  let n = 0;
  for (let x = START; x <= d; x = addDays(x, 1)) if (isWorkingDay(x)) n++;
  return n;
}

/** As-of date for term-to-date numbers: future dates fall back to today. */
export const asOfDate = (d: Date) => (relation(d) === 'future' ? TODAY : d);

/**
 * Summary strip values as of a date. Teaching numbers are derived from the sample histories (deterministic);
 * Setup and Closure keep their Figma values because those phases are a different point in the semester.
 */
export function termStats(phase: Phase, base: HomeStat[], d: Date): HomeStat[] {
  if (phase !== 'teaching') return base;
  const at = asOfDate(d);
  const k = iso(at);
  const working = Math.max(1, workingDaysUntil(at));
  const absent = ABSENT_DAYS.filter((x) => x <= k).length;
  const pct = Math.round(((working - absent) / working) * 100);
  const watch = WATCHLIST_SINCE.filter((x) => x <= k).length;
  const profile = [...PROFILE_HISTORY].reverse().find(([from]) => from <= k) ?? PROFILE_HISTORY[0];
  return base.map((st) => {
    switch (st.label) {
      case 'Academic courses':
        return { ...st, meta: `Active · Week ${academicWeek(at)}` };
      case 'Faculty attendance':
        return { ...st, value: `${pct}%`, meta: pct >= 90 ? 'On track this term' : 'Below the 90% target' };
      case 'Total students':
        return { ...st, meta: `${watch} on watchlist` };
      case 'Profile completion':
        return { ...st, value: `${profile[1]}%`, meta: `${profile[2]} item${profile[2] === 1 ? '' : 's'} left` };
      default:
        return st;
    }
  });
}

/* ── Countdown cards (relative to the selected date) ── */

export function countdownFor(phase: Phase, d: Date) {
  const target = addDays(TODAY, COUNTDOWN_OFFSET[phase]);
  const days = dayDiff(d, target);
  return { target, days, window: `${shortDay(TODAY)} to ${shortDay(target)}` };
}
