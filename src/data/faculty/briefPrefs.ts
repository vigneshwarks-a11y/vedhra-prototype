import type { HomeCard } from '@/screens/shared/kaiHome/kaiHomeData';

export const CATEGORIES = [
  'Grading & evaluation',
  'Attendance to mark',
  'At-risk students',
  'Exam duties & invigilation',
  'Leave & approvals',
  'Teaching plan & prep',
  'Research & scholars',
  'Events, FDPs & grants',
] as const;
export type Category = (typeof CATEGORIES)[number];
export const LOCKED: Category[] = ['Attendance to mark', 'Exam duties & invigilation'];

export type FocusMode = 'Regular term' | 'Exam season' | 'Evaluation week' | 'Research push';
export const FOCUS_MODES: FocusMode[] = ['Regular term', 'Exam season', 'Evaluation week', 'Research push'];
export const COURSES = [
  { id: 'PSY-301', name: 'Cognitive Psychology' },
  { id: 'PSY-512', name: 'Environmental Psychology' },
  { id: 'PSY-503', name: 'Research Methods' },
  { id: 'PSY-305L', name: 'Psychometrics Practicum' },
];
export const NUMBERS = ['Classes today', 'Scripts to grade', 'Pending approvals', 'Students below 75%', 'Free hours today', 'Next exam duty'];
export const TOGGLES = ['grading', 'attendance', 'atrisk', 'leave', 'duties', 'plan', 'research', 'events', 'tips'] as const;
export type ToggleId = (typeof TOGGLES)[number];
/** Toggle id that gates each category */
export const TOGGLE_OF: Record<Category, ToggleId> = {
  'Grading & evaluation': 'grading',
  'Attendance to mark': 'attendance',
  'At-risk students': 'atrisk',
  'Exam duties & invigilation': 'duties',
  'Leave & approvals': 'leave',
  'Teaching plan & prep': 'plan',
  'Research & scholars': 'research',
  'Events, FDPs & grants': 'events',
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
  /** attendance: at-risk cut-off %, deadlineDays: grading heads-up, quiz: low class average %, missedTasks: unmarked sessions before an alert */
  thresholds: { attendance: number; deadlineDays: number; quiz: number; missedTasks: number };
  toggles: Record<ToggleId, boolean>;
};

export const defaultBriefPrefs: BriefPrefs = {
  priorities: [...CATEGORIES],
  focus: 'Regular term',
  focusCourses: [],
  numbers: ['Classes today', 'Scripts to grade', 'Pending approvals', 'Students below 75%'],
  frequency: 'Daily',
  time: '07:00',
  channels: ['In app'],
  quiet: true,
  quietFrom: '22:00',
  quietTo: '07:00',
  examUrgentOnly: true,
  weeklyReport: false,
  weeklyDay: 'Sun',
  thresholds: { attendance: 75, deadlineDays: 3, quiz: 50, missedTasks: 1 },
  toggles: { grading: true, attendance: true, atrisk: true, leave: true, duties: true, plan: true, research: true, events: true, tips: false },
};

const KEY = 'vedhra.faculty.briefPrefs.v1';

export function loadFacultyBriefPrefs(): BriefPrefs {
  const d = defaultBriefPrefs;
  try {
    const raw = typeof window === 'undefined' ? null : window.localStorage.getItem(KEY);
    if (!raw) return d;
    const p = JSON.parse(raw) as Partial<BriefPrefs>;
    if (!p || typeof p !== 'object') return d;
    const pr = Array.isArray(p.priorities) && p.priorities.length === CATEGORIES.length && CATEGORIES.every((c) => p.priorities!.includes(c)) ? p.priorities : d.priorities;
    return { ...d, ...p, priorities: pr, thresholds: { ...d.thresholds, ...(p.thresholds ?? {}) }, toggles: { ...d.toggles, ...(p.toggles ?? {}), attendance: true, duties: true } };
  } catch {
    return d;
  }
}

export function saveFacultyBriefPrefs(p: BriefPrefs) {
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
    if (prefs.focus === 'Exam season' && cat === 'Exam duties & invigilation') return 25;
    if (prefs.focus === 'Evaluation week' && cat === 'Grading & evaluation') return 25;
    if (prefs.focus === 'Research push' && cat === 'Research & scholars') return 25;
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
