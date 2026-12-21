/**
 * Exam timetable with KAI (faculty · exam cell). Sample data for Ken University’s End-semester examinations,
 * January 2027, plus a small greedy scheduler that honours the rules the person picks. Prototype only:
 * confirm cohorts, rooms and invigilator pools with the exam cell.
 */

export type Level = 'PG' | 'UG';
export type CycleStatus = 'none' | 'draft' | 'published';
export type SlotId = 'M' | 'A';

export type Cycle = { id: string; name: string; short: string; dates: string; from: string; to: string };
export const CYCLES: Cycle[] = [
  { id: 'c1', name: 'End-semester examinations · January 2027', short: 'End-semester · Jan 2027', dates: '27 Jan – 05 Feb 2027', from: '27 Jan 2027', to: '05 Feb 2027' },
  { id: 'c2', name: 'Supplementary examinations · March 2027', short: 'Supplementary · Mar 2027', dates: '15–20 Mar 2027', from: '15 Mar 2027', to: '20 Mar 2027' },
  { id: 'c3', name: 'Mid-semester examinations · October 2026', short: 'Mid-semester · Oct 2026', dates: '12–17 Oct 2026', from: '12 Oct 2026', to: '17 Oct 2026' },
];
export const LAST_CYCLE = CYCLES[2];

/** Exam days in the window (Sat 30 Jan is a working Saturday unless a rule says otherwise). */
export const DAYS: { dow: string; date: string; sat?: boolean }[] = [
  { dow: 'Wed', date: '27 Jan' },
  { dow: 'Thu', date: '28 Jan' },
  { dow: 'Fri', date: '29 Jan' },
  { dow: 'Sat', date: '30 Jan', sat: true },
  { dow: 'Mon', date: '01 Feb' },
  { dow: 'Tue', date: '02 Feb' },
  { dow: 'Wed', date: '03 Feb' },
  { dow: 'Thu', date: '04 Feb' },
  { dow: 'Fri', date: '05 Feb' },
];
export const SLOTS: { id: SlotId; name: string; time: string }[] = [
  { id: 'M', name: 'Morning', time: '09:30–12:30' },
  { id: 'A', name: 'Afternoon', time: '14:00–17:00' },
];
export const dayLabel = (d: number) => `${DAYS[d].dow} ${DAYS[d].date}`;

export type Cohort = { id: string; lvl: Level; name: string; year: number; n: number; size: number; pre: string[]; base: number; note?: string };
export const COHORTS: Cohort[] = [
  { id: 'mba1', lvl: 'PG', name: 'MBA · Year 1', year: 1, n: 30, size: 480, pre: ['MGT', 'FIN', 'MKT', 'HRM', 'ECO'], base: 500 },
  { id: 'mapsy', lvl: 'PG', name: 'MA Psychology · Years 1–2', year: 1, n: 24, size: 140, pre: ['PSY'], base: 500, note: '6 of 24 exams are electives' },
  { id: 'mtech', lvl: 'PG', name: 'M.Tech CSE · Years 1–2', year: 2, n: 22, size: 96, pre: ['CS'], base: 700, note: 'Two lab exams need the computer labs' },
  { id: 'cse3', lvl: 'UG', name: 'B.Tech CSE · Year 3', year: 3, n: 40, size: 920, pre: ['CS', 'MA', 'HS'], base: 300, note: 'Largest cohort · needs the big halls' },
  { id: 'ece3', lvl: 'UG', name: 'B.Tech ECE · Year 3', year: 3, n: 36, size: 640, pre: ['EC', 'MA', 'HS'], base: 300 },
  { id: 'bapsy', lvl: 'UG', name: 'BA Psychology · Years 1–3', year: 1, n: 48, size: 780, pre: ['PSY', 'SOC', 'ENG'], base: 100 },
  { id: 'ug4', lvl: 'UG', name: 'All UG · Year 4', year: 4, n: 20, size: 410, pre: ['CS', 'EC', 'PSY'], base: 400, note: 'Only 2 exams per student · the rest is project work' },
];
export const cohortById = (id: string) => COHORTS.find((c) => c.id === id)!;

const NAMES: Record<string, string[]> = {
  PSY: ['Cognitive Psychology', 'Social Psychology', 'Developmental Psychology', 'Research Methods', 'Biopsychology', 'Abnormal Psychology', 'Psychometrics', 'Counselling Skills'],
  CS: ['Data Structures', 'Operating Systems', 'Computer Networks', 'Machine Learning', 'Database Systems', 'Compiler Design', 'Software Engineering'],
  MA: ['Probability and Statistics', 'Linear Algebra', 'Discrete Mathematics'],
  HS: ['Professional Ethics', 'Technical Communication'],
  EC: ['Signals and Systems', 'Digital Electronics', 'Analog Circuits', 'Communication Systems', 'VLSI Design', 'Microprocessors'],
  MGT: ['Organisational Behaviour', 'Strategic Management', 'Operations Management', 'Business Ethics'],
  FIN: ['Corporate Finance', 'Financial Accounting', 'Investment Analysis'],
  MKT: ['Marketing Management', 'Consumer Behaviour', 'Digital Marketing'],
  HRM: ['Human Resource Management', 'Labour Law'],
  ECO: ['Managerial Economics', 'Macroeconomics'],
  SOC: ['Sociology of India', 'Social Research'],
  ENG: ['Academic Writing', 'Indian Literature in English'],
};

export const ROOMS: { n: string; cap: number }[] = [
  ...['Main Hall A', 'Main Hall B'].map((n) => ({ n, cap: 150 })),
  ...['Seminar Hall 1', 'Seminar Hall 2'].map((n) => ({ n, cap: 120 })),
  ...Array.from({ length: 12 }, (_, i) => ({ n: `LT-${101 + i}`, cap: 60 })),
  ...Array.from({ length: 24 }, (_, i) => ({ n: `Room ${201 + i}`, cap: 40 })),
];
export const SEATS = ROOMS.reduce((a, r) => a + r.cap, 0);
export const FACULTY_COUNT = 172;
export const CLASS_OVERLAPS = 1180;

const FAC_FIRST = ['Anita', 'Vikram', 'Kavya', 'Meera', 'Priya', 'Rohan', 'Leena', 'Rahul', 'Sameer', 'Nisha', 'Arjun', 'Farah', 'Joseph', 'Sneha', 'Karthik', 'Divya', 'Manish', 'Ritu', 'Aditya', 'Swati'];
const FAC_LAST = ['Rao', 'Nair', 'Shah', 'Iyer', 'Menon', 'Das', 'Pillai', 'Bose', 'Kulkarni', 'Verma', 'Mehta', 'Khan', 'Mathew', 'Joshi', 'Raman', 'Hegde', 'Gupta', 'Saxena', 'Reddy', 'Desai'];
export const FACULTY = Array.from({ length: FACULTY_COUNT }, (_, i) => `${i % 2 ? 'Prof.' : 'Dr.'} ${FAC_FIRST[i % FAC_FIRST.length]} ${FAC_LAST[(i * 7 + Math.floor(i / FAC_FIRST.length)) % FAC_LAST.length]}`);

export type Exam = {
  id: string;
  code: string;
  name: string;
  coh: string;
  lvl: Level;
  year: number;
  core: boolean;
  grp: number;
  students: number;
  nofit?: string;
  fix?: string;
  fixAt?: [number, SlotId];
};
export type Placed = Exam & { day: number | null; slot: SlotId | null; rooms: string[]; inv: string[] };

function buildExams(): Exam[] {
  let seed = 11;
  const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const ex: Exam[] = [];
  COHORTS.forEach((c) => {
    for (let i = 0; i < c.n; i++) {
      const p = c.pre[i % c.pre.length];
      const names = NAMES[p];
      const k = Math.floor(i / c.pre.length);
      const core = i < Math.ceil(c.n * (c.id === 'mapsy' ? 0.75 : 0.55));
      ex.push({
        id: `${c.id}-${i}`,
        code: `${p}-${c.base + i + 1}`,
        name: names[k % names.length] + (k >= names.length ? ' II' : ''),
        coh: c.id,
        lvl: c.lvl,
        year: c.year,
        core,
        grp: i % 5,
        students: Math.round((core ? c.size / 6 : c.size / 14) * (0.7 + rnd() * 0.6)),
      });
    }
  });
  // Three exams that can’t fit with any rules (each comes with KAI’s suggested fix)
  const f = (coh: string, code: string, label: string, students: number, why: string, fix: string, at: [number, SlotId]) => {
    const e = ex.filter((x) => x.coh === coh && !x.core).slice(-1)[0];
    Object.assign(e, { code, name: `${e.name} · ${label}`, students, nofit: why, fix, fixAt: at });
  };
  f('mapsy', 'PSY-524', 'Viva', 12, 'No time when all 12 students and the external examiner are free', 'Tue 02 Feb · Afternoon. Everyone is free then', [5, 'A']);
  f('ug4', 'CS-418', 'Written', 68, 'Not enough free seats in the only slot these 68 students share', 'Split across LT-104 and Seminar Hall 2 on Thu 04 Feb · Morning', [7, 'M']);
  f('ece3', 'EC-334', 'Written', 34, 'No invigilator is free in any open slot', 'Dr. Swati Desai is free on Thu 04 Feb · Afternoon', [7, 'A']);
  return ex;
}
export const EXAMS: Exam[] = buildExams();

/* ── Rules ── */
export type InstRule = { id: string; kind: 'lock' | 'policy'; text: string };
export const INST_RULES: InstRule[] = [
  { id: 'h1', kind: 'lock', text: 'No student has two exams at the same time' },
  { id: 'h2', kind: 'lock', text: 'No faculty clash with classes or other duties' },
  { id: 'h3', kind: 'lock', text: 'Rooms never over capacity or double-booked; every student gets their own seat' },
  { id: 'h4', kind: 'lock', text: 'Rooms are only used when they’re free in room bookings' },
  { id: 'p1', kind: 'policy', text: 'Faculty don’t invigilate their own course' },
  { id: 'p2', kind: 'policy', text: 'Exam duration fits inside its slot' },
  { id: 'p3', kind: 'policy', text: 'At least 1 hour between a student’s exams on the same day' },
];
export const OFF_REASONS = ['Not enough invigilators this cycle', 'Short exam window', 'Exam cell decision', 'Other'];

export type RuleKey = 'slots' | 'ratio' | 'maxday' | 'firstyear' | 'core' | 'seat' | 'pgweek' | 'nosat' | 'blackout' | 'custom';
export type Rule = { id: string; kind: 'last' | 'you'; key: RuleKey; text: string; applies: string; str: 'Must' | 'Prefer'; day?: number };

export const LAST_RULES: Omit<Rule, 'id'>[] = [
  { kind: 'last', key: 'slots', text: 'Two slots: Morning 09:30–12:30 · Afternoon 14:00–17:00 (template “Exam slots”)', applies: 'Whole cycle', str: 'Must' },
  { kind: 'last', key: 'ratio', text: 'At least 1 invigilator for every 40 students in a room', applies: 'Whole cycle', str: 'Must' },
  { kind: 'last', key: 'maxday', text: 'A student has at most 2 exams a day', applies: 'Whole cycle', str: 'Must' },
];
export const PRESETS: Record<'firstyear' | 'core' | 'seat' | 'pgweek' | 'nosat', Omit<Rule, 'id' | 'kind'>> = {
  firstyear: { key: 'firstyear', text: 'First years in the morning slot, other years in the afternoon', applies: 'Year 1 cohorts', str: 'Prefer' },
  core: { key: 'core', text: 'Core subjects in the morning slot, electives in the afternoon', applies: 'All programs in scope', str: 'Prefer' },
  seat: { key: 'seat', text: 'Each student keeps the same room and seat for every exam', applies: 'All students in scope', str: 'Must' },
  pgweek: { key: 'pgweek', text: 'PG exams finish in the first 5 exam days (27 Jan – 01 Feb)', applies: 'PG programs', str: 'Must' },
  nosat: { key: 'nosat', text: 'No exams on Saturdays', applies: 'Whole cycle', str: 'Must' },
};

/** Reads a rule typed in plain words. Unknown text becomes a “Prefer” rule KAI flags rather than enforces. */
export function interpretRule(t: string): Omit<Rule, 'id' | 'kind'> {
  const s = t.toLowerCase();
  if (/seat/.test(s)) return { ...PRESETS.seat };
  if (/core|elective/.test(s)) return { ...PRESETS.core };
  if (/first.?year|1st year/.test(s)) return { ...PRESETS.firstyear };
  if (/\bpg\b/.test(s) && /week|first|finish/.test(s)) return { ...PRESETS.pgweek };
  if (/saturday/.test(s)) return { ...PRESETS.nosat };
  const m = s.match(/(?:no exams?|holiday|convocation|avoid|block).*?(\d{1,2})\s*(jan|feb)/) || s.match(/(\d{1,2})\s*(jan|feb).*?(?:no exams?|holiday|convocation|off)/);
  if (m) {
    const d = DAYS.findIndex((x) => parseInt(x.date, 10) === parseInt(m[1], 10) && x.date.toLowerCase().endsWith(m[2]));
    if (d >= 0) return { key: 'blackout', day: d, text: `No exams on ${dayLabel(d)} 2027`, applies: 'Whole cycle', str: 'Must' };
  }
  const clean = t.trim().replace(/\s+[-–—]\s+/g, ' · ');
  return { key: 'custom', text: clean.charAt(0).toUpperCase() + clean.slice(1), applies: 'Whole cycle', str: /at most|no exams|never|must/i.test(t) ? 'Must' : 'Prefer' };
}

/* ── Scope ── */
export type Scope = { kind: 'ALL' | 'PG' | 'UG' | 'COH'; cohorts: string[] };
export const inScope = (sc: Scope | null, e: Exam) => !!sc && (sc.kind === 'ALL' || e.lvl === sc.kind || (sc.kind === 'COH' && sc.cohorts.includes(e.coh)));
export const scopedExams = (sc: Scope | null) => (sc ? EXAMS.filter((e) => inScope(sc, e)) : EXAMS);
export const scopeCohorts = (sc: Scope | null) => COHORTS.filter((c) => scopedExams(sc).some((e) => e.coh === c.id));
export const scopeLevels = (sc: Scope | null): Level[] => (['PG', 'UG'] as Level[]).filter((l) => scopedExams(sc).some((e) => e.lvl === l));

/* ── Scheduler: greedy, honours rules; exams that can’t fit go to the backlog ── */
export function schedule(sc: Scope, rules: Rule[], fixed: Record<string, [number, SlotId]> = {}) {
  const has = (k: RuleKey) => rules.some((r) => r.key === k);
  const blackout = rules.filter((r) => r.key === 'blackout' && r.day != null).map((r) => r.day!);
  const list = scopedExams(sc);
  const pgFirst = has('pgweek');
  const order = list
    .filter((e) => !e.nofit)
    .sort((a, b) => Number(b.lvl === 'PG' && pgFirst) - Number(a.lvl === 'PG' && pgFirst) || Number(b.core) - Number(a.core) || b.students - a.students);
  const load: Record<string, number> = {};
  const coreBy: Record<string, true> = {};
  const cap = SEATS * 0.9;
  let soft = 0;
  const out: Record<string, Placed> = {};
  for (const e of order) {
    let days = DAYS.map((_, i) => i).filter((i) => !blackout.includes(i) && !(has('nosat') && DAYS[i].sat));
    if (e.lvl === 'PG' && pgFirst) days = days.filter((i) => i < 5);
    let pref: SlotId[] = ['M', 'A'];
    if (has('core')) pref = e.core ? ['M', 'A'] : ['A', 'M'];
    if (has('firstyear')) pref = e.year === 1 ? ['M', 'A'] : ['A', 'M'];
    let placed = false;
    const tryPlace = (d: number, sl: SlotId) => {
      const k = d + sl;
      if ((load[k] ?? 0) + e.students > cap) return false;
      if (e.core && coreBy[e.coh + e.grp + k]) return false;
      out[e.id] = { ...e, day: d, slot: sl, rooms: [], inv: [] };
      load[k] = (load[k] ?? 0) + e.students;
      if (e.core) coreBy[e.coh + e.grp + k] = true;
      return true;
    };
    // No slot preference: spread exams over every open slot, lightest first
    if (!has('core') && !has('firstyear')) {
      const cands = days.flatMap((d) => (['M', 'A'] as SlotId[]).map((sl) => [d, sl] as const)).sort((a, b) => (load[a[0] + a[1]] ?? 0) - (load[b[0] + b[1]] ?? 0) || a[0] - b[0]);
      placed = cands.some(([d, sl]) => tryPlace(d, sl));
    }
    for (const [pi, sl] of placed ? [] : pref.entries()) {
      const byLoad = days.slice().sort((a, b) => (load[a + sl] ?? 0) - (load[b + sl] ?? 0));
      for (const d of byLoad) {
        if (!tryPlace(d, sl)) continue;
        placed = true;
        if (pi > 0) soft++;
        break;
      }
      if (placed) break;
    }
    if (!placed) out[e.id] = { ...e, day: null, slot: null, rooms: [], inv: [], nofit: e.nofit ?? 'No slot left after your rules' };
  }
  for (const e of list.filter((x) => x.nofit)) {
    const f = fixed[e.id];
    out[e.id] = f ? { ...e, day: f[0], slot: f[1], rooms: [], inv: [], nofit: undefined } : { ...e, day: null, slot: null, rooms: [], inv: [] };
  }
  const plan = list.map((e) => out[e.id]);
  allocate(plan);
  return { plan, soft };
}

/** Rooms by size and one invigilator per room, nobody twice in the same slot. */
function allocate(plan: Placed[]) {
  const by: Record<string, Placed[]> = {};
  plan.forEach((e) => {
    if (e.day == null) return;
    (by[e.day + (e.slot ?? '')] ??= []).push(e);
  });
  Object.entries(by).forEach(([k, ex]) => {
    ex.sort((a, b) => b.students - a.students || (a.code < b.code ? -1 : 1));
    let r = 0;
    let left = ROOMS[0].cap;
    let f = (parseInt(k, 10) * 19 + (k.endsWith('A') ? 97 : 0)) % FACULTY.length;
    ex.forEach((e) => {
      e.rooms = [];
      let need = e.students;
      while (need > 0 && r < ROOMS.length) {
        const take = Math.min(need, left);
        if (!e.rooms.includes(ROOMS[r].n)) e.rooms.push(ROOMS[r].n);
        need -= take;
        left -= take;
        if (left === 0) {
          r++;
          left = r < ROOMS.length ? ROOMS[r].cap : 0;
        }
      }
      e.inv = e.rooms.map(() => FACULTY[f++ % FACULTY.length]);
    });
  });
}

export function planStats(sc: Scope | null, plan: Placed[]) {
  const placed = plan.filter((e) => e.day != null);
  const cohorts = scopeCohorts(sc);
  const studs = cohorts.reduce((a, c) => a + c.size, 0);
  const affected = plan.filter((e) => e.day == null).reduce((a, e) => a + Math.min(e.students, 40), 0);
  const rooms = placed.reduce((a, e) => a + e.rooms.length, 0);
  return { total: plan.length, placed: placed.length, backlog: plan.length - placed.length, studs, ok: studs - affected, affected, rooms, duties: rooms };
}

export const fmt = (n: number) => n.toLocaleString('en-IN');
