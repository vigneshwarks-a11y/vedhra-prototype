/**
 * SAMPLE DATA for the Home date filter (no Figma frame; agreed with the user).
 * "Today" is the shared sample now (Tue 24 Nov 2026, see timetable.sample.ts). Nothing here is real.
 */
import type { Phase } from '@/layout/PortalContext';
import { SAMPLE_NOW } from './timetable.sample';

const pad = (n: number) => String(n).padStart(2, '0');

/** The sample "today", yyyy-mm-dd (same day as SAMPLE_NOW used by Timetable, Attendance and Exams). */
export const HOME_TODAY = `${SAMPLE_NOW.getFullYear()}-${pad(SAMPLE_NOW.getMonth() + 1)}-${pad(SAMPLE_NOW.getDate())}`;

/**
 * Current semester. Week 1 starts Mon 19 Oct 2026, so today (24 Nov) is Week 6, as in the Figma overline and workbench.
 * Home can only be filtered to dates inside it.
 */
export const SEMESTER = { start: '2026-10-19', end: '2027-02-19', label: '19 Oct 2026 to 19 Feb 2027' };

/** Campus holidays inside the semester (no classes). */
export const HOLIDAYS: Record<string, string> = {
  '2026-12-25': 'Christmas',
  '2027-01-01': 'New Year’s Day',
  '2027-01-26': 'Republic Day',
};

/** Times shown in the scope labels and the "About this data" popover. */
export const LIVE_UPDATED = '08:02';
export const BRIEF_GENERATED = '07:30';

/** Working days the faculty member was not marked present (term-to-date attendance). */
export const ABSENT_DAYS = ['2026-11-04'];

/** Day each watchlist student joined the watchlist (8 by today). */
export const WATCHLIST_SINCE = ['2026-11-02', '2026-11-06', '2026-11-11', '2026-11-13', '2026-11-17', '2026-11-19', '2026-11-23', '2026-11-24'];

/** Required profile fields filled over time: [from date, percent, items left]. */
export const PROFILE_HISTORY: [string, number, number][] = [
  ['2026-10-19', 85, 3],
  ['2026-11-09', 88, 2],
  ['2026-11-20', 92, 1],
];

/** Deadlines behind the countdown cards, in days from today. */
export const COUNTDOWN_OFFSET: Record<Phase, number> = { teaching: 4, setup: 5, closure: 2 };

/* ── "About this data": what each stat means, where it comes from, when it refreshes ── */

export type StatDefinition = { label: string; meaning: string; source: string; refresh: string };

const COURSES: StatDefinition = { label: 'Academic courses', meaning: 'Courses assigned to you this semester.', source: 'Course allocation (ERP)', refresh: 'Daily at 06:00' };
const ATTENDANCE: StatDefinition = {
  label: 'Faculty attendance',
  meaning: 'Days you were marked present ÷ working days this term.',
  source: 'HR attendance',
  refresh: 'Daily at 06:00',
};
const PROFILE: StatDefinition = { label: 'Profile completion', meaning: 'Required faculty profile fields that are filled.', source: 'HR profile', refresh: 'When the profile changes' };

export const STAT_DEFINITIONS: Record<Phase, StatDefinition[]> = {
  teaching: [
    COURSES,
    ATTENDANCE,
    {
      label: 'Total students',
      meaning: 'Students enrolled across your courses. Watchlist = below 75% attendance or 2+ missed submissions.',
      source: 'Student records + attendance',
      refresh: `Through the day · last at ${LIVE_UPDATED}`,
    },
    PROFILE,
  ],
  setup: [
    COURSES,
    { ...ATTENDANCE, meaning: 'Days you were marked present ÷ working days this term. Starts at 100% before classes begin.' },
    { label: 'Total students', meaning: 'Students enrolled across your courses so far. Late registrations are added each morning.', source: 'Student records', refresh: `Through the day · last at ${LIVE_UPDATED}` },
    PROFILE,
  ],
  closure: [
    COURSES,
    ATTENDANCE,
    {
      label: 'Total students',
      meaning: 'Students enrolled across your courses. Awaiting decision = borderline for exam eligibility.',
      source: 'Student records + attendance + marks',
      refresh: `Through the day · last at ${LIVE_UPDATED}`,
    },
    PROFILE,
  ],
};
