import type { HomeCard } from '@/screens/shared/kaiHome/kaiHomeData';

export const CATEGORIES = ['Assignments & deadlines', 'Exams & results', 'Attendance', 'Goals & study plan', 'Placements & career', 'Fees & dues', 'Events & clubs', 'Campus life (mess, hostel)'] as const;
export type Category = (typeof CATEGORIES)[number];
export const LOCKED: Category[] = ['Exams & results', 'Fees & dues'];

export type FocusMode = 'Regular term' | 'Mid-sem prep' | 'Placement season' | 'Catch-up week';
export const FOCUS_MODES: FocusMode[] = ['Regular term', 'Mid-sem prep', 'Placement season', 'Catch-up week'];
export const COURSES = [
  { id: 'CS-601', name: 'Data Structures' },
  { id: 'CS-602', name: 'Operating Systems' },
  { id: 'CS-603', name: 'DBMS' },
  { id: 'CS-604', name: 'Computer Networks' },
  { id: 'CS-605', name: 'Software Engineering' },
  { id: 'MA-601', name: 'Discrete Mathematics' },
];
export const NUMBERS = ['Attendance %', 'Due this week', 'Next exam', 'Goal progress', 'CGPA', 'Study hours this week', 'Free hours today', 'Fee due'];
export const TOGGLES = ['assign', 'exams', 'attendance', 'goals', 'placements', 'events', 'campus', 'fees', 'tips'] as const;
export type ToggleId = (typeof TOGGLES)[number];
/** Toggle id that gates each category */
export const TOGGLE_OF: Record<Category, ToggleId> = {
  'Assignments & deadlines': 'assign',
  'Exams & results': 'exams',
  Attendance: 'attendance',
  'Goals & study plan': 'goals',
  'Placements & career': 'placements',
  'Events & clubs': 'events',
  'Campus life (mess, hostel)': 'campus',
  'Fees & dues': 'fees',
};

export type BriefPrefs = {
  priorities: Category[];
  focus: FocusMode;
  focusCourses: string[];
  numbers: string[];
  frequency: 'Daily' | 'Weekly';
  time: string;
  channels: string[];
  quiet: boolean;
  quietFrom: string;
  quietTo: string;
  examUrgentOnly: boolean;
  weeklyReport: boolean;
  weeklyDay: string;
  thresholds: { attendance: number; deadlineDays: number; quiz: number; missedTasks: number };
  toggles: Record<ToggleId, boolean>;
};

export const defaultBriefPrefs: BriefPrefs = {
  priorities: [...CATEGORIES],
  focus: 'Mid-sem prep',
  focusCourses: ['CS-602', 'CS-604'],
  numbers: ['Attendance %', 'Due this week', 'Next exam', 'Goal progress'],
  frequency: 'Daily',
  time: '07:00',
  channels: ['In app'],
  quiet: true,
  quietFrom: '22:00',
  quietTo: '07:00',
  examUrgentOnly: true,
  weeklyReport: false,
  weeklyDay: 'Sun',
  thresholds: { attendance: 80, deadlineDays: 2, quiz: 50, missedTasks: 2 },
  toggles: { assign: true, exams: true, attendance: true, goals: true, placements: true, events: true, campus: false, fees: true, tips: false },
};

const KEY = 'vedhra.student.briefPrefs';

export function loadBriefPrefs(): BriefPrefs {
  const d = defaultBriefPrefs;
  try {
    const raw = typeof window === 'undefined' ? null : window.localStorage.getItem(KEY);
    if (!raw) return d;
    const p = JSON.parse(raw) as Partial<BriefPrefs>;
    if (!p || typeof p !== 'object') return d;
    const pr = Array.isArray(p.priorities) && p.priorities.length === CATEGORIES.length && CATEGORIES.every((c) => p.priorities!.includes(c)) ? p.priorities : d.priorities;
    return { ...d, ...p, priorities: pr, thresholds: { ...d.thresholds, ...(p.thresholds ?? {}) }, toggles: { ...d.toggles, ...(p.toggles ?? {}), exams: true, fees: true } };
  } catch {
    return d;
  }
}

export function saveBriefPrefs(p: BriefPrefs) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* lasts for this visit only */
  }
}

/** Cards whose category toggle is on (locked categories never drop). */
export function passingCards(cards: HomeCard[], prefs: BriefPrefs): HomeCard[] {
  return cards.filter((c) => {
    const cat = c.category as Category | undefined;
    if (!cat || LOCKED.includes(cat)) return true;
    return prefs.toggles[TOGGLE_OF[cat]];
  });
}

export function applyBriefPrefs(cards: HomeCard[], prefs: BriefPrefs): HomeCard[] {
  const boost = (cat: Category | undefined) => {
    if (prefs.focus === 'Mid-sem prep' && cat === 'Exams & results') return 20;
    if (prefs.focus === 'Placement season' && cat === 'Placements & career') return 25;
    if (prefs.focus === 'Catch-up week' && (cat === 'Assignments & deadlines' || cat === 'Attendance')) return 15;
    return 0;
  };
  const score = (c: HomeCard) => {
    const cat = c.category as Category | undefined;
    const idx = cat ? Math.max(0, prefs.priorities.indexOf(cat)) : 7;
    const course = c.course && prefs.focusCourses.includes(c.course) ? 15 : 0;
    return c.urgency + (8 - idx) * 6 + course + boost(cat);
  };
  return passingCards(cards, prefs)
    .map((c) => [c, score(c)] as const)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([c]) => c);
}
