/**
 * SAMPLE DATA · AI Exam Scheduler (Admin → Exam scheduling). The December 2026 end-term cycle has full data:
 * 312 exams across 7 cohorts, 10 exam days, two slots a day, 42 rooms and 186 invigilators. Other cycles only carry counts.
 * Exams are generated with a seeded random generator so the sample is the same every time.
 */
export type Level = 'PG' | 'UG';
export type SlotId = 'M' | 'E';

export type Cohort = { id: string; level: Level; name: string; exams: number; students: number; groups: number; perStudent: number; note?: string };
export type Exam = {
  id: string;
  code: string;
  name: string;
  cohort: string;
  level: Level;
  year: number;
  core: boolean;
  students: number;
  /** Core exams of the same cohort and group can't share a slot (a student sits one of them) */
  group: number;
  teacher: string;
};
export type Room = { id: string; name: string; seats: number };
export type Unfit = { examId: string; reason: string; fix: string; day: number; slot: SlotId; rooms?: string[]; invigilator?: string };

// END-ODD-26: the end-semester exams start 27 Jan 2027 (one calendar for Home, the overview, the alert and the agent)
export const DAYS = ['Wed 27 Jan', 'Thu 28 Jan', 'Fri 29 Jan', 'Mon 01 Feb', 'Tue 02 Feb', 'Wed 03 Feb', 'Thu 04 Feb', 'Fri 05 Feb', 'Mon 08 Feb', 'Tue 09 Feb'];
export const SLOTS: { id: SlotId; label: string; time: string }[] = [
  { id: 'M', label: 'Morning', time: '10:00 to 13:00' },
  { id: 'E', label: 'Evening', time: '15:00 to 17:00' },
];
export const slotLabel = (s: SlotId) => (s === 'M' ? 'Morning' : 'Evening');
export const SLOT_CAP = 0.9;

export const COHORTS: Cohort[] = [
  { id: 'mba1', level: 'PG', name: 'MBA Year 1', exams: 38, students: 620, groups: 3, perStudent: 6 },
  { id: 'mba2', level: 'PG', name: 'MBA Year 2', exams: 26, students: 410, groups: 3, perStudent: 5, note: '14 of 26 are electives' },
  { id: 'mamsc', level: 'PG', name: 'MA/MSc Years 1–2', exams: 54, students: 210, groups: 4, perStudent: 5 },
  { id: 'bba1', level: 'UG', name: 'BBA Year 1', exams: 48, students: 980, groups: 4, perStudent: 6, note: 'Largest cohort, needs the big halls' },
  { id: 'bba2', level: 'UG', name: 'BBA Year 2', exams: 44, students: 860, groups: 4, perStudent: 6 },
  { id: 'bab3', level: 'UG', name: 'BA/BSc Year 3', exams: 66, students: 1020, groups: 5, perStudent: 6 },
  { id: 'ug4', level: 'UG', name: 'All UG Year 4', exams: 36, students: 186, groups: 3, perStudent: 2, note: '2 exams per student' },
];
export const cohortOf = (id: string) => COHORTS.find((c) => c.id === id)!;
const YEAR: Record<string, number> = { mba1: 1, mba2: 2, mamsc: 1, bba1: 1, bba2: 2, bab3: 3, ug4: 4 };

/* ── Rooms and invigilators ── */
export const ROOMS: Room[] = [
  { id: 'hallA', name: 'Main Hall A', seats: 120 },
  { id: 'hallB', name: 'Main Hall B', seats: 120 },
  { id: 'sem1', name: 'Seminar Hall 1', seats: 120 },
  { id: 'sem2', name: 'Seminar Hall 2', seats: 120 },
  ...Array.from({ length: 38 }, (_, i) => ({ id: `r${201 + i}`, name: `Room ${201 + i}`, seats: i % 2 ? 60 : 40 })),
];
export const TOTAL_SEATS = ROOMS.reduce((n, r) => n + r.seats, 0);

function rng(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FIRST = [
  'Swati',
  'Arvind',
  'Fathima',
  'Mallika',
  'Rohan',
  'Kavya',
  'Imran',
  'Nandini',
  'Suresh',
  'Meera',
  'Vikram',
  'Anjali',
  'Farhan',
  'Deepa',
  'Harish',
  'Lakshmi',
  'Pranav',
  'Rekha',
  'Sanjay',
  'Tanvi',
  'Uma',
  'Vivek',
  'Zoya',
  'Karthik',
  'Bhavna',
  'Gopal',
];
const LAST = [
  'Desai',
  'Nair',
  'Iyer',
  'Menon',
  'Rao',
  'Shah',
  'Kulkarni',
  'Pillai',
  'Reddy',
  'Joshi',
  'Bhat',
  'Sharma',
  'Khan',
  'Mehta',
  'Fernandes',
  'Kapoor',
  'Gupta',
  'Naidu',
  'Banerjee',
  'Chatterjee',
  'Varma',
  'Patil',
];
export const FACULTY: string[] = (() => {
  const out = ['Dr. Swati Desai'];
  for (let i = 0; out.length < 186; i++)
    out.push(`${i % 3 === 0 ? 'Prof.' : 'Dr.'} ${FIRST[(i * 7 + 3) % FIRST.length]} ${LAST[(i * 5 + Math.floor(i / FIRST.length)) % LAST.length]}${i >= 90 ? ` ${String.fromCharCode(65 + Math.floor(i / 90))}` : ''}`);
  return [...new Set(out)].concat(Array.from({ length: 186 }, (_, i) => `Dr. Guest Examiner ${i + 1}`)).slice(0, 186);
})();

/* ── Exams ── */
const POOLS: Record<string, [string, string][]> = {
  mba1: [
    ['Financial Accounting', 'FIN'],
    ['Corporate Finance', 'FIN'],
    ['Marketing Management', 'MKT'],
    ['Microeconomics', 'ECO'],
    ['Business Statistics', 'STA'],
    ['Operations Management', 'OPS'],
    ['Organisational Behaviour', 'HRM'],
    ['Managerial Communication', 'COM'],
  ],
  mba2: [
    ['Strategic Management', 'STR'],
    ['Investment Analysis', 'FIN'],
    ['Consumer Behaviour', 'MKT'],
    ['Business Analytics', 'BAN'],
    ['Supply Chain Management', 'SCM'],
    ['Entrepreneurship', 'ENT'],
  ],
  mamsc: [
    ['Social Psychology', 'PSY'],
    ['Research Methods', 'RES'],
    ['Macroeconomics', 'ECO'],
    ['Developmental Psychology', 'PSY'],
    ['Applied Statistics', 'STA'],
    ['Organic Chemistry', 'CHM'],
    ['Linear Algebra', 'MAT'],
    ['Public Policy', 'POL'],
  ],
  bba1: [
    ['Principles of Management', 'MGT'],
    ['Business Communication', 'COM'],
    ['Financial Accounting', 'FIN'],
    ['Microeconomics', 'ECO'],
    ['Business Statistics', 'STA'],
    ['Business Law', 'LAW'],
  ],
  bba2: [
    ['Cost Accounting', 'FIN'],
    ['Marketing Fundamentals', 'MKT'],
    ['Human Resource Management', 'HRM'],
    ['Macroeconomics', 'ECO'],
    ['Operations Research', 'OPS'],
    ['Taxation', 'FIN'],
  ],
  bab3: [
    ['Data Structures', 'CSE'],
    ['Social Psychology', 'PSY'],
    ['Sociology of Work', 'SOC'],
    ['Environmental Science', 'ENV'],
    ['Statistical Methods', 'STA'],
    ['Modern History', 'HIS'],
    ['Physics of Materials', 'PHY'],
    ['English Literature', 'ENG'],
  ],
  ug4: [
    ['Capstone Project', 'CAP'],
    ['Design Studio', 'DSGN'],
    ['Professional Ethics', 'ETH'],
    ['Industry Seminar', 'IND'],
    ['Dissertation Viva', 'DIS'],
    ['Global Business', 'GLB'],
  ],
};
const ROMAN = ['', ' II', ' III', ' IV', ' V', ' VI', ' VII', ' VIII', ' IX', ' X', ' XI'];

/** The three exams the engine can't place: reason, and the fix KAI suggests */
const SPECIAL: Record<string, Partial<Exam> & { cohort: string }> = {
  ECON602: { cohort: 'mamsc', name: 'Research Viva', core: true, students: 14 },
  DSGN410: { cohort: 'ug4', name: 'Design Studio Review', core: true, students: 168 },
  FIN405: { cohort: 'bba2', name: 'Financial Management', core: true, students: 120 },
};
export const UNFIT: Unfit[] = [
  { examId: 'ECON602', reason: 'No time when all 14 students and the examiner are free', fix: 'Wed 03 Feb · Evening', day: 5, slot: 'E' },
  { examId: 'DSGN410', reason: 'Not enough free seats in the only shared slot', fix: 'Split across Room 214 and Seminar Hall 2', day: 6, slot: 'E', rooms: ['Room 214', 'Seminar Hall 2'] },
  { examId: 'FIN405', reason: 'No invigilator free in any open slot', fix: 'Dr. Swati Desai is free Fri 05 Feb · Morning', day: 7, slot: 'M', invigilator: 'Dr. Swati Desai' },
];

export const EXAMS: Exam[] = (() => {
  const rand = rng(20261201);
  const out: Exam[] = [];
  const counters: Record<string, number> = {};
  COHORTS.forEach((c) => {
    const special = Object.entries(SPECIAL).filter(([, s]) => s.cohort === c.id);
    const pool = POOLS[c.id];
    const n = c.exams - special.length;
    const year = YEAR[c.id];
    // Core share about 55%; MBA Year 2 has 14 of 26 as electives
    const coreN = c.id === 'mba2' ? 12 - special.length : Math.round(c.exams * 0.55) - special.length;
    const avg = (c.students * c.perStudent) / c.exams;
    let coreSeen = 0;
    for (let i = 0; i < n; i++) {
      const [base, pre] = pool[i % pool.length];
      const rep = Math.floor(i / pool.length);
      counters[pre] = (counters[pre] ?? 0) + 1;
      // Core spread evenly through the list so each cohort has about the right share
      const isCore = Math.floor(((i + 1) * coreN) / n) > Math.floor((i * coreN) / n);
      const students = Math.max(12, Math.round(avg * (isCore ? 1.25 : 0.7) * (0.85 + rand() * 0.3)));
      out.push({
        id: `${pre}${(c.level === 'PG' ? 400 : 0) + year * 100 + counters[pre]}`,
        code: `${pre}${(c.level === 'PG' ? 400 : 0) + year * 100 + counters[pre]}`,
        name: `${base}${ROMAN[rep]}`,
        cohort: c.id,
        level: c.level,
        year,
        core: isCore,
        students: Math.min(students, c.students),
        group: isCore ? (coreSeen++ % c.groups) + 1 : 0,
        teacher: FACULTY[1 + Math.floor(rand() * (FACULTY.length - 1))],
      });
    }
    special.forEach(([code, sp]) => {
      out.push({ id: code, code, name: sp.name!, cohort: c.id, level: c.level, year, core: sp.core ?? true, students: sp.students!, group: 99, teacher: FACULTY[2 + Math.floor(rand() * 100)] });
    });
  });
  return out;
})();
export const examById = (id: string) => EXAMS.find((e) => e.id === id);
export const unfitOf = (id: string) => UNFIT.find((u) => u.examId === id);

/* ── Cycles (from Salesforce) ── */
export type PartState = 'none' | 'draft' | 'published';
export type Cycle = { id: string; name: string; dates: string; counts: Record<Level, number>; initial: Record<Level, { state: PartState; version: number }> };
export const CYCLES: Cycle[] = [
  { id: 'c1', name: 'End-Semester Examinations END-ODD-26 – January 2027', dates: '27 Jan to 9 Feb 2027', counts: { PG: 118, UG: 194 }, initial: { PG: { state: 'none', version: 0 }, UG: { state: 'none', version: 0 } } },
  { id: 'c2', name: 'Re-Examinations – January 2027', dates: '11 to 16 Jan 2027', counts: { PG: 18, UG: 28 }, initial: { PG: { state: 'draft', version: 1 }, UG: { state: 'none', version: 0 } } },
  { id: 'c3', name: 'Mid-Term Examinations – October 2026', dates: '12 to 17 Oct 2026', counts: { PG: 92, UG: 176 }, initial: { PG: { state: 'published', version: 1 }, UG: { state: 'published', version: 1 } } },
];
export const cycleById = (id: string) => CYCLES.find((c) => c.id === id);
export const FULL_CYCLE = 'c1';

/* ── Rules ── */
export type RuleKind = 'locked' | 'policy' | 'last' | 'preset';
export type Rule = { id: string; kind: RuleKind; label: string; mode?: 'Must' | 'Prefer'; why: string };
export const LOCKED_RULES: Rule[] = [
  { id: 'student', kind: 'locked', label: 'No student has two exams at once', why: 'Always on' },
  { id: 'faculty', kind: 'locked', label: 'No faculty clash', why: 'Always on' },
  { id: 'capacity', kind: 'locked', label: 'Rooms never over capacity, every student gets a seat', why: 'Always on' },
  { id: 'sf', kind: 'locked', label: 'Rooms only used when free in Salesforce', why: 'Always on' },
];
export const POLICY_RULES: Rule[] = [
  { id: 'own', kind: 'policy', label: 'Faculty don’t invigilate their own course', why: 'On by default. Turning it off needs a reason' },
  { id: 'duration', kind: 'policy', label: 'Exam duration fits the slot', why: 'On by default. Turning it off needs a reason' },
  { id: 'gap', kind: 'policy', label: 'At least 1 h between a student’s exams on the same day', why: 'On by default. Turning it off needs a reason' },
];
export const LAST_RULES: Rule[] = [
  { id: 'slots', kind: 'last', label: 'Two slots (template “Exam slots”)', why: 'Last cycle' },
  { id: 'perroom', kind: 'last', label: 'At least 1 invigilator per room', why: 'Last cycle' },
  { id: 'maxday', kind: 'last', label: 'At most 2 exams a student a day', why: 'Last cycle' },
];
export const PRESET_RULES: Rule[] = [
  { id: 'years', kind: 'preset', label: 'First years morning, second years evening', mode: 'Prefer', why: 'Spreads the big halls across both slots' },
  { id: 'corefirst', kind: 'preset', label: 'Core first slot, electives second', mode: 'Prefer', why: 'Core papers get the morning' },
  { id: 'sameseat', kind: 'preset', label: 'Same seat for every exam', mode: 'Must', why: 'Each student keeps one seat across the cycle' },
  { id: 'pgweek', kind: 'preset', label: 'PG exams finish in the first 5 days', mode: 'Must', why: 'PG results go out a week earlier' },
  { id: 'nosat', kind: 'preset', label: 'No exams on Saturdays', mode: 'Must', why: 'The window has no Saturdays, so this holds already' },
];
export const ruleLabel = (id: string) => [...LOCKED_RULES, ...POLICY_RULES, ...LAST_RULES, ...PRESET_RULES].find((r) => r.id === id)?.label ?? id;
