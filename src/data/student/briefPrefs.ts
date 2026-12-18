import type { HomeCard } from '@/screens/shared/kaiHome/kaiHomeData';

export const CATEGORIES = ['Assignments & deadlines', 'Exams & results', 'Attendance', 'Goals & study plan', 'Placements & career', 'Fees & dues', 'Events & clubs', 'Campus life (mess, hostel)'] as const;
export type Category = (typeof CATEGORIES)[number];
export const LOCKED: Category[] = ['Exams & results', 'Fees & dues'];

export type FocusMode = 'Regular term' | 'End-sem prep' | 'Placement season' | 'Catch-up week';
export const FOCUS_MODES: FocusMode[] = ['Regular term', 'End-sem prep', 'Placement season', 'Catch-up week'];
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

/** The student's goal for the term (17 Dec review): picking one re-orders the brief around it. */
export type GoalId = 'grades' | 'placements' | 'activities' | 'skills';
export const GOALS: { id: GoalId; label: string; desc: string; first: Category[]; focus: FocusMode; numbers: string[]; on: ToggleId[] }[] = [
  {
    id: 'grades',
    label: 'Top grades',
    desc: 'Exams, marks and CGPA first',
    first: ['Exams & results', 'Assignments & deadlines', 'Goals & study plan', 'Attendance'],
    focus: 'End-sem prep',
    numbers: ['CGPA', 'Next exam', 'Due this week', 'Goal progress'],
    on: ['goals'],
  },
  {
    id: 'placements',
    label: 'Get placed',
    desc: 'Drives, resume and interviews first',
    first: ['Placements & career', 'Assignments & deadlines', 'Exams & results'],
    focus: 'Placement season',
    numbers: ['CGPA', 'Due this week', 'Next exam', 'Attendance %'],
    on: ['placements'],
  },
  {
    id: 'activities',
    label: 'Clubs & sports',
    desc: 'Events and teams, without missing classes',
    first: ['Events & clubs', 'Assignments & deadlines', 'Attendance'],
    focus: 'Regular term',
    numbers: ['Attendance %', 'Due this week', 'Free hours today', 'Next exam'],
    on: ['events'],
  },
  {
    id: 'skills',
    label: 'Extra courses',
    desc: 'Certifications and self-study hours',
    first: ['Goals & study plan', 'Assignments & deadlines', 'Exams & results'],
    focus: 'Regular term',
    numbers: ['Study hours this week', 'Goal progress', 'Due this week', 'Next exam'],
    on: ['goals'],
  },
];
export const CGPA_TARGETS = ['7.0', '7.5', '8.0', '8.5', '9.0', '9.5'];

export type BriefPrefs = {
  goal: GoalId;
  targetCgpa: string;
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

const basePrefs: BriefPrefs = {
  goal: 'grades',
  targetCgpa: '8.5',
  priorities: [...CATEGORIES],
  focus: 'End-sem prep',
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
/** Defaults follow the default goal, so what is selected and what the brief shows agree from the start. */
export const defaultBriefPrefs: BriefPrefs = withGoal(basePrefs, basePrefs.goal);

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
    if (prefs.focus === 'End-sem prep' && cat === 'Exams & results') return 20;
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
  const ranked = passingCards(cards, prefs)
    .map((c) => [c, score(c)] as const)
    .sort((a, b) => b[1] - a[1])
    .map(([c]) => c);
  // The brief always covers grades, placements and clubs when there is something for them (meeting, 17 Dec 2026).
  // The top 6 stay; missing areas are added after them, and the last row is filled so the grid of 3 stays even.
  const top = ranked.slice(0, 6);
  for (const cat of ALWAYS_SHOWN) {
    const pick = ranked.find((c) => c.category === cat);
    if (pick && !top.some((c) => c.category === cat)) top.push(pick);
  }
  for (const c of ranked) {
    if (top.length % 3 === 0) break;
    if (!top.includes(c)) top.push(c);
  }
  return ranked.filter((c) => top.includes(c));
}

const ALWAYS_SHOWN: Category[] = ['Goals & study plan', 'Placements & career', 'Events & clubs'];

/** Apply a goal: its categories move to the top (in its order), and focus, numbers and toggles follow. */
export function withGoal(p: BriefPrefs, goal: GoalId): BriefPrefs {
  const g = GOALS.find((x) => x.id === goal)!;
  const rest = p.priorities.filter((c) => !g.first.includes(c));
  const toggles = { ...p.toggles };
  g.on.forEach((t) => (toggles[t] = true));
  return { ...p, goal, priorities: [...g.first, ...rest], focus: g.focus, numbers: g.numbers, toggles };
}
