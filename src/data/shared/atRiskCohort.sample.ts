import { CAMPUS, SCHOOLS } from '@/data/admin/group.sample';
import { AT_RISK_BY_CAMPUS, AT_RISK_BY_YEAR, CAMPUS_IDS, type CampusId } from '@/data/admin/institutionOps.sample';
import { CAUSE_OF, COHORT, GROUP_AT_RISK, MENTOR, SIGNALS, riskOf, type Cause } from '@/data/shared/retentionJourney';

/**
 * Students at risk (KAI early warning, Rubina's "Students at risk" page): the whole flagged cohort, one row per student.
 * SAMPLE data, generated once and deterministically so every portal sees the same students:
 * - the count by campus and cause equals AT_RISK_BY_CAMPUS, and by campus and year AT_RISK_BY_YEAR
 *   (institutionOps.sample.ts), which add up to the retention journey's GROUP_AT_RISK (142);
 * - the six School of Computing students of the retention journey (COHORT, Dr. Mallika K's mentees, Arjun R among
 *   them) are in it unchanged, with their own signals (SIGNALS) and risk score (riskOf);
 * - enrolment per programme adds up to each campus's students in group.sample.js and each school's students in SCHOOLS.
 */

export type Driver = 'Attendance' | 'Academic' | 'Fee dues' | 'Engagement';
/** Rubina's driver names for our early-warning causes (CAUSE_GROUPS) */
export const DRIVER_OF_CAUSE: Record<Cause, Driver> = {
  'Attendance falling': 'Attendance',
  'Failed or missed assessments': 'Academic',
  'Fee stress': 'Fee dues',
  'Low LMS activity and logins': 'Engagement',
};
export const DRIVERS: Driver[] = ['Attendance', 'Academic', 'Fee dues', 'Engagement'];
export const DRIVER_HINT: Record<Driver, string> = {
  Attendance: 'Attendance below 75% or falling',
  Academic: 'Failed or missed assessments, low marks',
  'Fee dues': 'Fee overdue more than 30 days',
  Engagement: 'Low LMS activity and logins',
};

export type Programme = {
  id: string;
  name: string;
  dept: string;
  campus: CampusId;
  enrolled: number;
  years: number;
};
/** Departments are the schools of SCHOOLS (group.sample.js); enrolment by programme adds up to the campus and school totals */
export const PROGRAMMES: Programme[] = [
  {
    id: 'cse',
    name: 'B.Tech CSE',
    dept: 'comp',
    campus: 'ku-blr',
    enrolled: 560,
    years: 4,
  },
  {
    id: 'aiml',
    name: 'B.Tech CSE (AI & ML)',
    dept: 'comp',
    campus: 'ku-blr',
    enrolled: 340,
    years: 4,
  },
  {
    id: 'bca',
    name: 'BCA',
    dept: 'comp',
    campus: 'ku-blr',
    enrolled: 220,
    years: 3,
  },
  {
    id: 'msds',
    name: 'M.Sc Data Science',
    dept: 'comp',
    campus: 'ku-blr',
    enrolled: 60,
    years: 2,
  },
  {
    id: 'mech',
    name: 'B.Tech Mechanical',
    dept: 'eng',
    campus: 'ku-blr',
    enrolled: 110,
    years: 4,
  },
  {
    id: 'civil',
    name: 'B.Tech Civil',
    dept: 'eng',
    campus: 'ku-blr',
    enrolled: 70,
    years: 4,
  },
  {
    id: 'mba',
    name: 'MBA',
    dept: 'mgmt',
    campus: 'ku-blr',
    enrolled: 85,
    years: 2,
  },
  {
    id: 'llb',
    name: 'BA LL.B.',
    dept: 'law',
    campus: 'ku-blr',
    enrolled: 175,
    years: 4,
  },
  {
    id: 'ece',
    name: 'B.Tech ECE',
    dept: 'eng',
    campus: 'ku-pune',
    enrolled: 220,
    years: 4,
  },
  {
    id: 'eee',
    name: 'B.Tech EEE',
    dept: 'eng',
    campus: 'ku-pune',
    enrolled: 120,
    years: 4,
  },
  {
    id: 'bba',
    name: 'BBA',
    dept: 'mgmt',
    campus: 'ku-pune',
    enrolled: 185,
    years: 3,
  },
  {
    id: 'bcom',
    name: 'B.Com (Hons.)',
    dept: 'mgmt',
    campus: 'ku-pune',
    enrolled: 120,
    years: 3,
  },
  {
    id: 'bdes',
    name: 'B.Des.',
    dept: 'des',
    campus: 'sod',
    enrolled: 760,
    years: 4,
  },
  {
    id: 'mdes',
    name: 'M.Des.',
    dept: 'des',
    campus: 'sod',
    enrolled: 177,
    years: 2,
  },
  {
    id: 'omba',
    name: 'Online MBA',
    dept: 'onl',
    campus: 'onl',
    enrolled: 310,
    years: 2,
  },
  {
    id: 'obba',
    name: 'Online BBA',
    dept: 'onl',
    campus: 'onl',
    enrolled: 213,
    years: 3,
  },
  {
    id: 'obca',
    name: 'Online BCA (Hons.)',
    dept: 'onl',
    campus: 'onl',
    enrolled: 180,
    years: 4,
  },
];
type School = { id: string; inst: string; name: string; students: number };
export const DEPTS: {
  id: string;
  name: string;
  inst: string;
  students: number;
}[] = (SCHOOLS as School[]).map((x) => ({
  id: x.id,
  name: x.id === 'onl' ? 'Ken42 Online' : x.name,
  inst: x.inst,
  students: x.students,
}));
type Campus = {
  id: CampusId;
  inst: string;
  name: string;
  full: string;
  students: number;
};
export const CAMPUSES = CAMPUS as Campus[];

/** Faculty advisors per school (the six journey students have their mentor, Dr. Mallika K) */
const ADVISORS: Record<string, string[]> = {
  comp: ['Dr. Ravi Shankar', 'Prof. Rahul Desai', 'Dr. Kavya Menon', 'Dr. Neha Gupta', 'Prof. Rahul Shetty', MENTOR],
  eng: ['Dr. A. Nambiar', 'Dr. R. Iyer', 'Dr. P. Shah', 'Prof. S. Kulkarni'],
  mgmt: ['Dr. A. Kumar', 'Prof. V. Rao', 'Dr. S. Bhat'],
  law: ['Prof. M. Thomas', 'Dr. K. Sen'],
  des: ['Ms. K. Rao', 'Dr. T. D’Souza', 'Prof. R. Mehra'],
  onl: ['Ms. Anita Pillai', 'Mr. Ajay Menon', 'Dr. L. Fernandes'],
};
export const advisorsOf = (dept: string) => ADVISORS[dept] ?? [];

export type Intervention = 'Unassigned' | 'Assigned' | 'In progress' | 'Resolved';
export type RiskStudent = {
  id: string;
  name: string;
  campus: CampusId;
  inst: string;
  dept: string;
  prog: string;
  year: number;
  attendance: number;
  cgpa: number;
  /** Fee overdue, ₹ lakh (0 = none) */
  feeDue: number;
  feeOverdueDays: number;
  lmsIdleDays: number;
  cause: Cause;
  /** Primary driver first; more than one = "Multiple" */
  drivers: Driver[];
  score: number;
  tier: 'High' | 'Medium';
  advisor: string;
  /** Why KAI flagged the student, one line */
  reason: string;
  /** Intervention status when the early warning ran (before anyone acted in this browser) */
  seedStatus: Intervention;
  seedAt: number;
  /** One of the retention journey's six students (Journey 1) */
  journey?: boolean;
};

/* ── deterministic generation ── */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const FIRST = [
  'Aditya',
  'Ananya',
  'Rahul',
  'Priya',
  'Karthik',
  'Neha',
  'Ishaan',
  'Diya',
  'Varun',
  'Kavya',
  'Nikhil',
  'Sneha',
  'Rohit',
  'Pooja',
  'Siddharth',
  'Tanvi',
  'Harsh',
  'Riya',
  'Manav',
  'Shreya',
  'Yash',
  'Aisha',
  'Kunal',
  'Meghna',
  'Arnav',
  'Lavanya',
  'Dev',
  'Nandini',
  'Pranav',
  'Zoya',
  'Abhishek',
  'Kriti',
  'Vivek',
  'Ritika',
  'Samar',
  'Anjali',
  'Omkar',
  'Farah',
  'Tejas',
  'Mira',
];
const LAST = [
  'Sharma',
  'Nair',
  'Reddy',
  'Kulkarni',
  'Iyer',
  'Banerjee',
  'Patil',
  'Deshmukh',
  'Gupta',
  'Hegde',
  'Menon',
  'Joshi',
  'Shetty',
  'Rao',
  'Pillai',
  'Khan',
  'Bhat',
  'Chopra',
  'Das',
  'Verma',
  'Mishra',
  'Kapoor',
  'Fernandes',
  'Thomas',
  'Singh',
];
const CODE: Record<string, string> = {
  cse: 'CS',
  aiml: 'AI',
  bca: 'BCA',
  msds: 'DS',
  mech: 'ME',
  civil: 'CE',
  mba: 'MBA',
  llb: 'LAW',
  ece: 'EC',
  eee: 'EE',
  bba: 'BBA',
  bcom: 'BCM',
  bdes: 'DES',
  mdes: 'MDS',
  omba: 'OMB',
  obba: 'OBB',
  obca: 'OBC',
};
const REASON: Record<Cause, (x: { att: number; days: number; idle: number }) => string> = {
  'Attendance falling': ({ att }) => `Attendance ${att}% and falling over 4 weeks`,
  'Failed or missed assessments': () => 'Failed or missed internal assessments this term',
  'Fee stress': ({ days }) => `Fee instalment overdue ${days} days; attendance slipping`,
  'Low LMS activity and logins': ({ idle }) => `No LMS activity for ${idle} days; few logins`,
};
/** Today's early-warning run (06:00); interventions already under way were started in the weeks before */
export const EW_RUN = new Date(new Date().setHours(6, 0, 0, 0)).getTime();
const DAY = 86_400_000;

function build(): RiskStudent[] {
  const r = rng(42);
  const pick = <T>(xs: T[]) => xs[Math.floor(r() * xs.length)];
  const used = new Set<string>(COHORT.map((m) => m.name));
  const out: RiskStudent[] = [];
  // The six journey students first (School of Computing, Bengaluru)
  for (const m of COHORT) {
    const x = SIGNALS[m.id];
    const prog = /AI/.test(m.programme) ? 'aiml' : /BCA/.test(m.programme) ? 'bca' : 'cse';
    const sem = Number(/Semester (\d+)/.exec(m.programme)?.[1] ?? 5);
    const cause = CAUSE_OF[m.id];
    const drivers = new Set<Driver>([DRIVER_OF_CAUSE[cause]]);
    if (x.attendance < 75) drivers.add('Attendance');
    if (x.failed || x.marks < 45) drivers.add('Academic');
    if (x.feeOverdueDays > 30) drivers.add('Fee dues');
    if (x.lmsIdleDays >= 10) drivers.add('Engagement');
    out.push({
      id: m.id,
      name: m.name,
      campus: 'ku-blr',
      inst: 'ku',
      dept: 'comp',
      prog,
      year: Math.ceil(sem / 2),
      attendance: x.attendance,
      cgpa: Math.round((x.marks / 10 + 1.4) * 10) / 10,
      feeDue: x.feeOverdueDays ? 0.86 : 0,
      feeOverdueDays: x.feeOverdueDays,
      lmsIdleDays: x.lmsIdleDays,
      cause,
      drivers: [...drivers],
      score: riskOf(m.id).score,
      tier: m.risk === 'High' ? 'High' : 'Medium',
      advisor: MENTOR,
      reason: m.reason,
      seedStatus: 'Unassigned',
      seedAt: EW_RUN,
      journey: true,
    });
  }
  for (const c of CAMPUS_IDS) {
    const causes: Cause[] = [];
    Object.entries(AT_RISK_BY_CAMPUS[c]).forEach(([k, v]) => {
      const taken = out.filter((s) => s.campus === c && s.cause === k).length;
      for (let i = taken; i < v; i++) causes.push(k as Cause);
    });
    const years: number[] = [];
    AT_RISK_BY_YEAR[c].forEach((v, i) => {
      const taken = out.filter((s) => s.campus === c && s.year === i + 1).length;
      for (let j = taken; j < v; j++) years.push(i + 1);
    });
    // shuffle the causes, keep years in order so year 1 (the largest) spreads over every programme
    for (let i = causes.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [causes[i], causes[j]] = [causes[j], causes[i]];
    }
    causes.forEach((cause, i) => {
      const year = years[i];
      const progs = PROGRAMMES.filter((p) => p.campus === c && p.years >= year);
      const tot = progs.reduce((n, p) => n + p.enrolled, 0);
      let w = r() * tot;
      const p = progs.find((x) => (w -= x.enrolled) < 0) ?? progs[0];
      let name = '';
      do name = `${pick(FIRST)} ${pick(LAST)}`;
      while (used.has(name));
      used.add(name);
      const batch = 26 - year + 1;
      const n = out.filter((s) => s.prog === p.id).length + 1;
      // Signals: the cause always shows; a second driver for about a third of students
      const att = cause === 'Attendance falling' ? 55 + Math.round(r() * 18) : 66 + Math.round(r() * 20);
      const cgpa = cause === 'Failed or missed assessments' ? Math.round((4.2 + r() * 1.3) * 10) / 10 : Math.round((5.4 + r() * 2.6) * 10) / 10;
      const days = cause === 'Fee stress' ? 31 + Math.round(r() * 60) : r() < 0.12 ? 34 + Math.round(r() * 30) : 0;
      const idle = cause === 'Low LMS activity and logins' ? 10 + Math.round(r() * 12) : Math.round(r() * 8);
      const drivers = new Set<Driver>([DRIVER_OF_CAUSE[cause]]);
      if (att < 75) drivers.add('Attendance');
      if (cgpa < 5.5) drivers.add('Academic');
      if (days > 30) drivers.add('Fee dues');
      if (idle >= 10) drivers.add('Engagement');
      const score = Math.min(96, Math.round(Math.max(0, 75 - att) * 2.2 + Math.max(0, 6 - cgpa) * 9 + (days > 30 ? 14 : 0) + (idle >= 10 ? 12 : 0) + drivers.size * 6 + 18));
      const st = r();
      const seedStatus: Intervention = st < 0.3 ? 'Unassigned' : st < 0.66 ? 'Assigned' : 'In progress';
      out.push({
        id: `${CODE[p.id]}${batch}-${String(100 + n * 7 + Math.floor(r() * 6)).padStart(3, '0')}`,
        name,
        campus: c,
        inst: CAMPUSES.find((x) => x.id === c)!.inst,
        dept: p.dept,
        prog: p.id,
        year,
        attendance: att,
        cgpa,
        feeDue: days ? Math.round((0.35 + r() * 1.4) * 100) / 100 : 0,
        feeOverdueDays: days,
        lmsIdleDays: idle,
        cause,
        drivers: [...drivers],
        score,
        tier: score >= 55 ? 'High' : 'Medium',
        advisor: pick(advisorsOf(p.dept).filter((a) => a !== MENTOR)),
        reason: REASON[cause]({ att, days, idle }),
        seedStatus,
        seedAt: EW_RUN - Math.round(4 + r() * 20) * DAY,
      });
    });
  }
  return out;
}

export const RISK_COHORT: RiskStudent[] = build();
export const RISK_BY_ID: Record<string, RiskStudent> = Object.fromEntries(RISK_COHORT.map((s) => [s.id, s]));
export const progOf = (id: string) => PROGRAMMES.find((p) => p.id === id)!;
export const deptOf = (id: string) => DEPTS.find((d) => d.id === id)!;
export const campusOf = (id: string) => CAMPUSES.find((c) => c.id === id)!;

/** Students KAI flagged earlier this academic year who have since recovered (not in the cohort above) */
export const RESOLVED_EARLIER = 31;
/** Flagged and resolved in the last two academic years (SLcM early-warning archive) */
export const RISK_HISTORY = [
  { year: '2024-25', atRisk: 196, resolved: 129 },
  { year: '2025-26', atRisk: 171, resolved: 124 },
];
export const AY = '2026-27';
export const RISK_SOURCE = 'KAI early warning · SLcM attendance, marks, fees and LMS';
export const RISK_UPDATED = 'today, 06:00 IST';

if (import.meta.env?.DEV && RISK_COHORT.length !== GROUP_AT_RISK) console.warn('atRiskCohort: cohort size does not match GROUP_AT_RISK');
