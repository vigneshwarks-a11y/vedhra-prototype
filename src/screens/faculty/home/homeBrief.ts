import { useEffect } from 'react';
import type { Phase } from '@/layout/PortalContext';
import { publishBrief, type BriefContent } from '@/layout/topbar/briefStore';
import { BRIEF_NEXT_REFRESH, BRIEF_UPDATED, briefPool, type BriefItem } from '@/data/homeBrief.sample';
import { BRIEF_GENERATED, WATCHLIST_SINCE } from '@/data/homeDate.sample';
import { MONTHS_SHORT, WEEKDAYS_LONG, iso, shortDay, toMinutes } from '../timetable/schedule';
import { TODAY, classesOn, holidayOn, relation, to12h } from './dateScope';

const longDate = (d: Date) => `${WEEKDAYS_LONG[d.getDay()]}, ${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`;

/** "09:00" → "9:00" (the pop-up copy drops AM/PM, as in F01g) */
const clock = (hhmm: string) => {
  const m = toMinutes(hhmm);
  return `${((Math.floor(m / 60) + 11) % 12) + 1}:${String(m % 60).padStart(2, '0')}`;
};

/** A past day's brief, as generated that morning: the day's sessions (always shown) and the watchlist (Students at risk). */
function pastItems(d: Date): { items: BriefItem[]; note?: string } {
  const holiday = holidayOn(d);
  const key = iso(d);
  const events = classesOn(d);
  const watch = WATCHLIST_SINCE.filter((x) => x <= key).length;
  const items: BriefItem[] = events.map((e) => ({
    id: `past-${e.id}`,
    title: `${e.title} at ${to12h(e.start)}`,
    meta: `${e.place.split(' · ').pop()}${e.students ? ` · ${e.students} students` : ''}`,
    detail: e.category === 'teaching' ? 'Attendance and notes for this session are on that day in your timetable.' : 'On your timetable for that day.',
    action: { label: 'Open day', to: `/timetable/day?date=${key}` },
    source: 'your timetable',
  }));
  if (watch > 0) {
    items.push({
      id: 'past-watchlist',
      area: 'risk',
      title: `${watch} student${watch === 1 ? ' was' : 's were'} on your watchlist`,
      meta: 'Low attendance or missed work',
      detail: 'The list as it stood that morning. Today’s list is under Student activity.',
      action: { label: 'Open activity', to: '/students/activity' },
      source: 'attendance',
    });
  }
  const note = holiday ? `${holiday}, a campus holiday. No classes were scheduled.` : events.length === 0 ? 'No classes were scheduled.' : undefined;
  return { items, note };
}

/** Brief content for the selected Home date: today = the KAI brief; past = that morning's brief; future = not prepared yet. */
export function buildBrief(phase: Phase, d: Date): BriefContent {
  const rel = relation(d);
  const base = { longDate: longDate(d), shortDate: shortDay(d) };
  if (rel === 'future') return { ...base, kind: 'future', items: [], updated: BRIEF_GENERATED };
  if (rel === 'past') return { ...base, kind: 'past', ...pastItems(d), updated: BRIEF_GENERATED };
  const first = phase === 'teaching' ? classesOn(TODAY).find((e) => e.category === 'teaching') : undefined;
  return {
    ...base,
    kind: 'today',
    items: briefPool[phase],
    firstClass: first ? clock(first.start) : undefined,
    updated: BRIEF_UPDATED,
    nextRefresh: BRIEF_NEXT_REFRESH,
  };
}

/** Publishes the brief to the top bar while Home is mounted (the pill only exists on Home). */
export function usePublishBrief(phase: Phase, d: Date) {
  const key = iso(d);
  useEffect(() => {
    publishBrief(buildBrief(phase, d));
    return () => publishBrief(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, key]);
}
