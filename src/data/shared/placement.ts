import { useSyncExternalStore } from 'react';
import { CAMPUS } from '@/data/admin/group.sample';
import { MENTEES } from '@/data/placements.sample';
import { assign, assignmentsNow, complete, sendUp, setProgress, type Assignment } from '@/screens/admin/assign/assignStore';

/**
 * Placements at Ken42 University (overall user flow, Placement Head row and the student's Placements screen): ONE
 * source for readiness, drives, applications, offers and the 90% goal. The Placement Head's screens, the student's
 * screen, the faculty mentor's coaching task and the Placement Readiness agent all read from here, so a figure is the
 * same everywhere. Totals match the group data the cockpit shows (Ken42 University: 530 final-year students, 315
 * placed). Companies and Arjun R's applications are the ones in the student portal. What people do is saved in this
 * browser (prototype). SAMPLE data.
 */

/* eslint-disable @typescript-eslint/no-explicit-any */
const KU = (CAMPUS as any[]).filter((c) => c.inst === 'ku');
/** The goal the Chairman's cockpit and the agent use */
export const PLACEMENT_GOAL = 90;
export const FINAL_YEAR = KU.reduce((s, c) => s + c.finalYear, 0); // 530
export const BASE_PLACED = KU.reduce((s, c) => s + c.placed, 0); // 315
export const TOPIC = 'Placement to 90%';
/** Placed at the board review (20 Nov 2026): the group was at 412 then (cockpit snapshot); Ken42 University's share 262 of 530 */
export const BASELINE_PCT = 49.4;
export const STUDENT_ID = 'CS23-018';
export const MENTOR_NAME = 'Dr. Mallika K';
/** Today in the admin demo (the cockpit's report date) */
export const TODAY_ISO = '2026-12-17';

/* ───────── Programmes (final year, Ken42 University) ───────── */
export type Programme = { id: string; name: string; short: string; school: string; finalYear: number; placed: number; pune: number; punePlaced: number };
export const PROGRAMMES: Programme[] = [
  { id: 'cse', name: 'B.Tech Computer Science', short: 'B.Tech CSE', school: 'School of Computing', finalYear: 140, placed: 108, pune: 40, punePlaced: 26 },
  { id: 'it', name: 'B.Tech Information Technology', short: 'B.Tech IT', school: 'School of Computing', finalYear: 40, placed: 28, pune: 11, punePlaced: 7 },
  { id: 'bca', name: 'BCA', short: 'BCA', school: 'School of Computing', finalYear: 60, placed: 31, pune: 17, punePlaced: 7 },
  { id: 'mca', name: 'MCA', short: 'MCA', school: 'School of Computing', finalYear: 45, placed: 27, pune: 13, punePlaced: 6 },
  { id: 'ece', name: 'B.Tech Electronics and Communication', short: 'B.Tech ECE', school: 'School of Engineering', finalYear: 55, placed: 30, pune: 16, punePlaced: 7 },
  { id: 'mech', name: 'B.Tech Mechanical', short: 'B.Tech Mech', school: 'School of Engineering', finalYear: 50, placed: 22, pune: 14, punePlaced: 5 },
  { id: 'mba', name: 'MBA', short: 'MBA', school: 'School of Management', finalYear: 85, placed: 52, pune: 24, punePlaced: 12 },
  { id: 'law', name: 'BA LLB', short: 'BA LLB', school: 'School of Law', finalYear: 55, placed: 17, pune: 15, punePlaced: 4 },
];
export const programmeById = (id: string) => PROGRAMMES.find((p) => p.id === id)!;
const COMPUTING = new Set(['cse', 'it', 'bca', 'mca']);

/* ───────── Students and readiness ───────── */
/** Who a mentor's coaching task goes to: the faculty login, the HOD (to pass on), or the Dean (no login in this demo) */
export type MentorHolder = 'faculty' | 'dept' | 'dean';
export type FYStudent = {
  id: string;
  name: string;
  programme: string;
  campus: 'Bengaluru' | 'Pune';
  cgpa: number;
  /** 0 to 100 */
  aptitude: number;
  resume: number;
  mock: number;
  internship: string | null;
  mentor: string;
  mentorHolder: MentorHolder;
  placed: boolean;
  /** An interview in the next two weeks */
  interviewSoon?: string;
  note?: string;
};
export const WEIGHTS = { aptitude: 0.25, cgpa: 0.2, resume: 0.2, mock: 0.2, internship: 0.15 };
export const READY = 70;
export const COACH_BELOW = 55;
export function readinessOf(s: Pick<FYStudent, 'aptitude' | 'cgpa' | 'resume' | 'mock' | 'internship'>) {
  return Math.round(WEIGHTS.aptitude * s.aptitude + WEIGHTS.cgpa * s.cgpa * 10 + WEIGHTS.resume * s.resume + WEIGHTS.mock * s.mock + WEIGHTS.internship * (s.internship ? 100 : 40));
}
export const bandOf = (r: number) => (r >= READY ? 'Ready' : r >= COACH_BELOW ? 'Nearly ready' : 'Needs coaching');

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
const clamp = (x: number, lo = 20, hi = 98) => Math.max(lo, Math.min(hi, Math.round(x)));
const FIRST = ['Aarav', 'Diya', 'Ishaan', 'Sneha', 'Rahul', 'Pooja', 'Karthik', 'Nandini', 'Vivek', 'Aditi', 'Manoj', 'Shreya', 'Harish', 'Lakshmi', 'Tarun', 'Ritika', 'Gautam', 'Anjali', 'Naveen', 'Kriti', 'Suraj', 'Bhavana', 'Akash', 'Megha', 'Deepak', 'Swati', 'Nikhil', 'Pallavi', 'Varun', 'Sanjana', 'Abhinav', 'Tanvi', 'Rohan', 'Keerthi', 'Pranav', 'Isha', 'Yash', 'Sahana', 'Kunal', 'Neha'];
const LAST = ['Sharma', 'Patel', 'Reddy', 'Nair', 'Iyer', 'Menon', 'Gupta', 'Rao', 'Kulkarni', 'Joshi', 'Shetty', 'Pillai', 'Desai', 'Bhat', 'Verma', 'Hegde', 'Naidu', 'Kamath', 'Chopra', 'Agarwal', 'Pandey', 'Mehta', 'Krishnan', 'Das'];
const OTHER_MENTOR: Record<string, string[]> = {
  computing: ['Dr. Anika Rao', 'Dr. Prakash Hegde', 'Dr. Vinay Shetty'],
  ece: ['Dr. Ramesh Iyengar'],
  mech: ['Prof. Sunil Patil'],
  mba: ['Dr. Neha Kapoor'],
  law: ['Prof. Rekha Menon'],
};

/** Named students from the faculty portal (Dr. Mallika K's placement mentees) and the demo student */
type Seed = { id: string; name: string; programme: string; cgpa: number; readiness: number; internship: string | null; placed: boolean; note?: string; interviewSoon?: string };
const PROG_OF: Record<string, string> = { 'B.Tech CSE': 'cse', 'B.Tech ECE': 'ece', 'B.Tech IT': 'it', 'B.Tech Mech': 'mech' };
const CGPA_OF: Record<string, number> = { m1: 9.1, m2: 7.6, m3: 8.2, m4: 6.8, m5: 7.7, m6: 6.9, m7: 6.6, m8: 6.4, m9: 7.4, m10: 8.0, m11: 7.1 };
const SEEDS: Seed[] = MENTEES.map((m) => ({
  id: m.roll,
  name: m.name,
  programme: PROG_OF[m.programme] ?? 'cse',
  cgpa: CGPA_OF[m.id] ?? 7.5,
  readiness: m.readiness,
  internship: m.internship?.company ?? null,
  placed: m.status === 'placed',
  note: m.atRisk,
  interviewSoon: m.nextInterview ? `${m.nextInterview.company} · ${m.nextInterview.when}` : undefined,
}));

function buildRoster(): FYStudent[] {
  const r = rng(42);
  const out: FYStudent[] = [];
  // Arjun R: CGPA 8.80 and the Razorpay internship from his record; resume 1 of 3 reviewed; mock interview 58
  out.push({ id: STUDENT_ID, name: 'Arjun R', programme: 'cse', campus: 'Bengaluru', cgpa: 8.8, aptitude: 74, resume: 70, mock: 58, internship: 'Razorpay', mentor: MENTOR_NAME, mentorHolder: 'faculty', placed: false, interviewSoon: 'Goldman Sachs · Technical 1', note: 'Two offers waiting for his reply' });
  for (const s of SEEDS) {
    const I = s.internship ? 100 : 40;
    // Solve the equal remaining parts so the formula gives the readiness the faculty portal shows
    const x = clamp((s.readiness - WEIGHTS.cgpa * s.cgpa * 10 - WEIGHTS.internship * I) / 0.65, 10, 99);
    out.push({ id: s.id, name: s.name, programme: s.programme, campus: 'Bengaluru', cgpa: s.cgpa, aptitude: x, resume: x, mock: x, internship: s.internship, mentor: MENTOR_NAME, mentorHolder: 'faculty', placed: s.placed, note: s.note, interviewSoon: s.interviewSoon });
  }
  let nameI = 0;
  for (const p of PROGRAMMES) {
    const have = out.filter((s) => s.programme === p.id);
    const havePlaced = have.filter((s) => s.placed).length;
    const need = p.finalYear - have.length;
    // Exact counts per programme: placed or not, Bengaluru or Pune (the seeded students study in Bengaluru)
    const placedNew = p.placed - havePlaced;
    const cats: [boolean, boolean][] = [];
    for (let k = 0; k < p.punePlaced; k++) cats.push([true, true]);
    for (let k = 0; k < placedNew - p.punePlaced; k++) cats.push([true, false]);
    for (let k = 0; k < p.pune - p.punePlaced; k++) cats.push([false, true]);
    while (cats.length < need) cats.push([false, false]);
    for (let k = cats.length - 1; k > 0; k--) {
      const j = Math.floor(r() * (k + 1));
      [cats[k], cats[j]] = [cats[j], cats[k]];
    }
    const comp = COMPUTING.has(p.id);
    const pool = comp ? OTHER_MENTOR.computing : OTHER_MENTOR[p.id];
    const code = p.id.toUpperCase().slice(0, 3);
    for (let i = 0; i < need; i++) {
      const [placed, pune] = cats[i];
      const ability = placed ? 66 + r() * 26 : 34 + r() * 44 - (pune ? 4 : 0);
      const cgpa = Math.round(Math.min(9.7, Math.max(5.9, 5.6 + ability / 22 + (r() - 0.5) * 0.9)) * 10) / 10;
      const intern = r() < (placed ? 0.7 : 0.35) ? ['Infosys', 'Freshworks', 'Bosch', 'TCS', 'Deloitte', 'Zoho', 'HDFC Bank', 'a law firm'][Math.floor(r() * 8)] : null;
      // Unique first and last name pairs for up to 24 blocks of 40
      const nm = `${FIRST[nameI % FIRST.length]} ${LAST[(nameI + 7 * Math.floor(nameI / FIRST.length)) % LAST.length]}`;
      nameI++;
      const useMallika = comp && i % 6 === 0;
      out.push({
        id: `${code}22-${String(100 + i).padStart(3, '0')}`,
        name: nm,
        programme: p.id,
        campus: pune ? 'Pune' : 'Bengaluru',
        cgpa,
        aptitude: clamp(ability + (r() - 0.5) * 18),
        resume: clamp(ability + 6 + (r() - 0.5) * 22),
        mock: clamp(ability - 4 + (r() - 0.5) * 22),
        internship: p.id === 'law' && intern ? 'a law firm' : intern === 'a law firm' ? null : intern,
        mentor: useMallika ? MENTOR_NAME : pool[i % pool.length],
        mentorHolder: useMallika ? 'faculty' : comp ? 'dept' : 'dean',
        placed,
      });
    }
  }
  // Seeded students take the first Pune slots' place in Bengaluru; keep campus totals exact
  return out;
}
export const ROSTER: FYStudent[] = buildRoster();

/* ───────── Drives and employers ───────── */
export type Tier = 'Regular' | 'Dream' | 'Super-Dream';
export type DriveStatus = 'completed' | 'confirmed' | 'in-talks';
export type Drive = {
  id: string;
  company: string;
  role: string;
  ctc: number;
  tier: Tier;
  date: string;
  programmes: string[];
  minCgpa: number;
  status: DriveStatus;
  /** Offers the employer expects to make (from their brief or last year) */
  expected: number;
  /** Applications already in before this demo */
  seedApplied: number;
  mode?: string;
  scheduledBy?: string;
};
const ALL = PROGRAMMES.map((p) => p.id);
const TECH = ['cse', 'it', 'bca', 'mca', 'ece', 'mech'];
export const BASE_DRIVES: Drive[] = [
  { id: 'zoho', company: 'Zoho Corporation', role: 'Member Technical Staff', ctc: 10.5, tier: 'Regular', date: '2026-10-20', programmes: ['cse', 'it', 'bca', 'mca'], minCgpa: 6.5, status: 'completed', expected: 22, seedApplied: 64 },
  { id: 'cred', company: 'CRED', role: 'Backend Engineer', ctc: 18, tier: 'Dream', date: '2026-10-18', programmes: ['cse', 'it'], minCgpa: 7.5, status: 'completed', expected: 3, seedApplied: 22 },
  { id: 'thoughtworks', company: 'ThoughtWorks', role: 'Graduate Consultant · Developer', ctc: 13.2, tier: 'Dream', date: '2026-11-05', programmes: ['cse', 'it', 'mca'], minCgpa: 7, status: 'completed', expected: 9, seedApplied: 40 },
  { id: 'goldman', company: 'Goldman Sachs', role: 'Technology Analyst', ctc: 24, tier: 'Super-Dream', date: '2026-11-12', programmes: ['cse', 'it'], minCgpa: 8, status: 'completed', expected: 5, seedApplied: 31 },
  { id: 'razorpay', company: 'Razorpay', role: 'SDE-1', ctc: 24, tier: 'Super-Dream', date: '2026-11-20', programmes: ['cse', 'it', 'ece'], minCgpa: 7, status: 'completed', expected: 6, seedApplied: 38 },
  { id: 'sprinklr', company: 'Sprinklr', role: 'Product Engineer Intern → full-time', ctc: 22, tier: 'Super-Dream', date: '2026-11-25', programmes: ['cse', 'it'], minCgpa: 7.5, status: 'completed', expected: 4, seedApplied: 26 },
  { id: 'amazon', company: 'Amazon', role: 'Software Development Engineer I', ctc: 32, tier: 'Super-Dream', date: '2026-12-21', programmes: ['cse', 'it', 'ece'], minCgpa: 8, status: 'confirmed', expected: 6, seedApplied: 9, mode: 'On campus, Bengaluru' },
  { id: 'morgan', company: 'Morgan Stanley', role: 'Technology Analyst', ctc: 28, tier: 'Super-Dream', date: '2026-12-22', programmes: ['cse', 'it', 'mca'], minCgpa: 9, status: 'confirmed', expected: 2, seedApplied: 6, mode: 'Video interviews' },
  { id: 'phonepe', company: 'PhonePe', role: 'Software Engineer', ctc: 21, tier: 'Super-Dream', date: '2026-12-23', programmes: ['cse', 'it'], minCgpa: 7.5, status: 'confirmed', expected: 5, seedApplied: 34, mode: 'On campus, Bengaluru' },
  { id: 'ti', company: 'Texas Instruments', role: 'Digital Design Engineer', ctc: 26, tier: 'Super-Dream', date: '2027-01-06', programmes: ['ece'], minCgpa: 7.5, status: 'confirmed', expected: 3, seedApplied: 14 },
  { id: 'bain', company: 'Bain & Company', role: 'Associate Consultant', ctc: 19, tier: 'Dream', date: '2027-01-08', programmes: ALL, minCgpa: 8, status: 'confirmed', expected: 3, seedApplied: 22 },
  { id: 'flipkart', company: 'Flipkart', role: 'Business Analyst', ctc: 16, tier: 'Dream', date: '2027-01-12', programmes: ALL, minCgpa: 7, status: 'confirmed', expected: 10, seedApplied: 41 },
  { id: 'deloitte', company: 'Deloitte USI', role: 'Analyst · Risk Advisory', ctc: 11.5, tier: 'Regular', date: '2027-01-15', programmes: ALL, minCgpa: 6.5, status: 'confirmed', expected: 24, seedApplied: 46 },
  { id: 'infosys', company: 'Infosys', role: 'Digital Specialist Engineer', ctc: 9.5, tier: 'Regular', date: '2027-01-20', programmes: TECH, minCgpa: 6.5, status: 'confirmed', expected: 40, seedApplied: 58 },
  { id: 'tcs', company: 'TCS', role: 'Systems Engineer · Digital', ctc: 7.5, tier: 'Regular', date: '2027-01-22', programmes: TECH, minCgpa: 6, status: 'confirmed', expected: 35, seedApplied: 0 },
  { id: 'bosch', company: 'Bosch', role: 'Graduate Engineer Trainee', ctc: 7.2, tier: 'Regular', date: '2027-02-03', programmes: ['ece', 'mech'], minCgpa: 6.5, status: 'in-talks', expected: 18, seedApplied: 0 },
  { id: 'lt', company: 'L&T', role: 'Graduate Engineer Trainee', ctc: 6.8, tier: 'Regular', date: '2027-02-10', programmes: ['mech', 'ece'], minCgpa: 6, status: 'in-talks', expected: 15, seedApplied: 0 },
  { id: 'hdfc', company: 'HDFC Bank', role: 'Management Trainee', ctc: 9, tier: 'Regular', date: '2027-02-15', programmes: ['mba'], minCgpa: 6.5, status: 'in-talks', expected: 14, seedApplied: 0 },
  { id: 'khaitan', company: 'Khaitan & Co', role: 'Associate', ctc: 12, tier: 'Dream', date: '2027-02-24', programmes: ['law'], minCgpa: 6.5, status: 'in-talks', expected: 8, seedApplied: 0 },
];
export const tierOf = (ctc: number): Tier => (ctc >= 20 ? 'Super-Dream' : ctc >= 12 ? 'Dream' : 'Regular');
export const DRIVE_STATUS: Record<DriveStatus, string> = { completed: 'Completed', confirmed: 'Confirmed', 'in-talks': 'In talks' };

/* ───────── Applications ───────── */
export type AppStatus = 'applied' | 'shortlisted' | 'interview' | 'offer' | 'not-selected';
export const APP_STATUS: Record<AppStatus, string> = { applied: 'Applied', shortlisted: 'Shortlisted', interview: 'Interviewing', offer: 'Offer', 'not-selected': 'Not selected' };
export type App = { id: string; studentId: string; driveId: string; status: AppStatus; at: number; by: 'seed' | 'student' };
const appId = (driveId: string, studentId: string) => `pa-${driveId}-${studentId}`;
/** Arjun R's applications as the student portal shows them */
const ARJUN_APPS: [string, AppStatus][] = [
  ['zoho', 'offer'],
  ['thoughtworks', 'offer'],
  ['cred', 'not-selected'],
  ['goldman', 'interview'],
  ['razorpay', 'interview'],
  ['sprinklr', 'applied'],
];
const SEED_AT = new Date('2026-12-01T09:00:00').getTime();

/* ───────── Saved state ───────── */
export type OfferRec = { id: string; studentId: string; driveId: string; at: number; by: string };
export type PState = {
  drives: Drive[];
  apps: App[];
  appStatus: Record<string, AppStatus>;
  offers: OfferRec[];
  coached: Record<string, { at: number; holder: string; taskId?: string; sessions: number }>;
  boosts: Record<string, { resume?: number; mock?: number; aptitude?: number }>;
  nudged: Record<string, number>;
  planDone: number[];
  programmeId?: string;
  reports: { at: number; pct: number; to: string; approvalId: string }[];
  agentAt?: number;
  /** Student actions: résumé reviewed with KAI, mock interviews practised */
  resumeChecks: number;
  mocks: { at: number; score: number; q: string }[];
};
const KEY = 'vedhra.placement.v1';
const empty = (): PState => ({ drives: [], apps: [], appStatus: {}, offers: [], coached: {}, boosts: {}, nudged: {}, planDone: [], reports: [], resumeChecks: 0, mocks: [] });
function load(): PState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...empty(), ...JSON.parse(raw) };
  } catch {
    /* start fresh */
  }
  return empty();
}
let state: PState = load();
const listeners = new Set<() => void>();
function save(next: PState) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
  syncPlacedObjectives();
}
/** The Chairman's placement objective and its plan carry the measured final-year placed figure (Gap 1: one value) */
function syncPlacedObjectives() {
  const t = totals();
  for (const a of Object.values(assignmentsNow()).filter((x) => x.metric?.label === 'Final-year placed' && (x.kind === 'objective' || x.kind === 'plan') && x.metric.current !== t.pct))
    setProgress(a.id, t.pct, 'placement', `Final-year placed: ${t.pct}% measured (${t.placed} of ${FINAL_YEAR})`, false);
}
if (typeof window !== 'undefined')
  window.addEventListener('storage', (e) => {
    if (e.key === KEY) {
      state = load();
      listeners.forEach((l) => l());
    }
  });
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
export const usePlacement = () => useSyncExternalStore(subscribe, () => state);
export const placementNow = () => state;

/* ───────── Derived views (memoised on the state object) ───────── */
let memo: { st: PState; students: FYStudent[]; drives: Drive[]; apps: App[] } | null = null;
function derive(st = state) {
  if (memo && memo.st === st) return memo;
  const offered = new Set(st.offers.map((o) => o.studentId));
  const students = ROSTER.map((s) => {
    const b = st.boosts[s.id];
    const x = b ? { ...s, resume: clamp(s.resume + (b.resume ?? 0), 0, 99), mock: clamp(s.mock + (b.mock ?? 0), 0, 99), aptitude: clamp(s.aptitude + (b.aptitude ?? 0), 0, 99) } : s;
    return offered.has(s.id) && s.id !== STUDENT_ID ? { ...x, placed: true } : x;
  });
  const drives = [...BASE_DRIVES, ...st.drives].sort((a, b) => a.date.localeCompare(b.date));
  // Seed applications: Arjun's as in the student portal; for the rest, the most ready eligible students applied
  const seed: App[] = ARJUN_APPS.map(([d, s]) => ({ id: appId(d, STUDENT_ID), studentId: STUDENT_ID, driveId: d, status: s, at: SEED_AT, by: 'seed' as const }));
  for (const d of BASE_DRIVES) {
    if (!d.seedApplied) continue;
    const el = ROSTER.filter((s) => s.id !== STUDENT_ID && eligibleBase(s, d))
      .map((s) => ({ s, r: readinessOf(s) }))
      .sort((a, b) => b.r - a.r || a.s.id.localeCompare(b.s.id));
    const n = d.seedApplied - (ARJUN_APPS.some(([x]) => x === d.id) ? 1 : 0);
    // Spread across readiness: every other eligible student while there are enough
    const pick = (el.length >= n * 2 ? el.filter((_, i) => i % 2 === 0) : el).slice(0, n);
    let offers = 0;
    pick.forEach(({ s }, i) => {
      let status: AppStatus = 'applied';
      if (d.status === 'completed') {
        if (s.placed && offers < d.expected) {
          status = 'offer';
          offers++;
        } else status = 'not-selected';
      } else if (d.date < '2027-01-01' && i < Math.round(n * 0.3)) status = 'shortlisted';
      seed.push({ id: appId(d.id, s.id), studentId: s.id, driveId: d.id, status, at: SEED_AT - i * 3600000, by: 'seed' });
    });
  }
  const all = [...st.apps, ...seed.filter((a) => !st.apps.some((x) => x.id === a.id))].map((a) => (st.appStatus[a.id] ? { ...a, status: st.appStatus[a.id] } : a));
  memo = { st, students, drives, apps: all };
  return memo;
}
/** Eligible: programme and CGPA cut-off; for a drive still to run, not yet placed */
function eligibleBase(s: FYStudent, d: Drive) {
  return d.programmes.includes(s.programme) && s.cgpa >= d.minCgpa && (d.status === 'completed' || !s.placed);
}
export const studentsNow = (st = state) => derive(st).students;
export const drivesNow = (st = state) => derive(st).drives;
export const appsNow = (st = state) => derive(st).apps;
export const studentById = (id: string, st = state) => studentsNow(st).find((s) => s.id === id);
export const driveById = (id: string, st = state) => drivesNow(st).find((d) => d.id === id);
export const eligibleFor = (d: Drive, st = state) => studentsNow(st).filter((s) => eligibleBase(s, d));
export const appsFor = (driveId: string, st = state) => appsNow(st).filter((a) => a.driveId === driveId);
export const appsOf = (studentId: string, st = state) => appsNow(st).filter((a) => a.studentId === studentId);

export function totals(st = state) {
  const students = studentsNow(st);
  const placed = students.filter((s) => s.placed).length;
  const pct = Math.round((placed / FINAL_YEAR) * 1000) / 10;
  const need = Math.ceil(FINAL_YEAR * (PLACEMENT_GOAL / 100)) - placed;
  const scores = students.filter((s) => !s.placed).map(readinessOf);
  const ready = scores.filter((r) => r >= READY).length;
  const nearly = scores.filter((r) => r >= COACH_BELOW && r < READY).length;
  const coach = scores.filter((r) => r < COACH_BELOW).length;
  const avg = Math.round(students.map(readinessOf).reduce((a, b) => a + b, 0) / students.length);
  // 352 offers had been made to the 315 placed students before today
  const offers = 352 + st.offers.length;
  return { placed, pct, need, unplaced: FINAL_YEAR - placed, ready, nearly, coach, avg, offers };
}
export function programmeRows(st = state) {
  const students = studentsNow(st);
  return PROGRAMMES.map((p) => {
    const xs = students.filter((s) => s.programme === p.id);
    const placed = xs.filter((s) => s.placed).length;
    const un = xs.filter((s) => !s.placed);
    const scores = un.map(readinessOf);
    return {
      p,
      placed,
      pct: Math.round((placed / p.finalYear) * 100),
      avg: Math.round(xs.map(readinessOf).reduce((a, b) => a + b, 0) / xs.length),
      ready: scores.filter((r) => r >= READY).length,
      coach: scores.filter((r) => r < COACH_BELOW).length,
      need: Math.max(0, Math.ceil(p.finalYear * 0.9) - placed),
      pipeline: drivesNow(st)
        .filter((d) => d.status !== 'completed' && d.programmes.includes(p.id))
        .reduce((a, d) => a + d.expected / d.programmes.length, 0),
    };
  });
}
export function campusRows(st = state) {
  const students = studentsNow(st);
  return KU.map((c: any) => {
    const xs = students.filter((s) => s.campus === c.name);
    return { name: c.name as string, finalYear: c.finalYear as number, placed: xs.filter((s) => s.placed).length };
  });
}
/** Expected offers from drives still to run, against the placements still needed */
export function pipeline(st = state) {
  const ds = drivesNow(st).filter((d) => d.status !== 'completed');
  const confirmed = ds.filter((d) => d.status === 'confirmed').reduce((a, d) => a + d.expected, 0);
  const talks = ds.filter((d) => d.status === 'in-talks').reduce((a, d) => a + d.expected, 0);
  return { confirmed, talks, need: totals(st).need, drives: ds };
}
/**
 * The students KAI suggests coaching: below 55, or an interview soon with a weak mock score. Most urgent first (an
 * interview soon, then lowest readiness), whoever mentors them: each goes to their own programme's mentor.
 */
export const kaiPicks = (st = state) =>
  studentsNow(st)
    .filter((s) => !s.placed && !st.coached[s.id] && (readinessOf(s) < COACH_BELOW || (s.interviewSoon && s.mock < 60)))
    .sort((a, b) => (a.id === STUDENT_ID ? -1 : b.id === STUDENT_ID ? 1 : 0) || (a.interviewSoon ? -1 : 0) - (b.interviewSoon ? -1 : 0) || readinessOf(a) - readinessOf(b));
/** The weakest part of a student's readiness, in words */
export function gapOf(s: FYStudent) {
  const parts: [string, number][] = [
    ['aptitude practice', s.aptitude],
    ['résumé review', s.resume],
    ['mock interviews', s.mock],
    ['CGPA (below most cut-offs)', s.cgpa * 10],
  ];
  if (!s.internship) parts.push(['an internship or live project', 45]);
  return parts.sort((a, b) => a[1] - b[1])[0][0];
}

/* ───────── Dates ───────── */
export const fmtDay = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
const addDays = (iso: string, n: number) => {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};
export const WEEK_END = addDays(TODAY_ISO, 7);
export const thisWeek = (d: Drive) => d.date >= TODAY_ISO && d.date <= WEEK_END;

/* ───────── The programme every piece of placement work hangs under (shared work model) ───────── */
export function programmeItem(st = state): Assignment | undefined {
  const all = assignmentsNow();
  if (st.programmeId && all[st.programmeId]) return all[st.programmeId];
  // One a leader already assigned to the Placement Head with an outcome metric (from the VC or the Chairman)
  // (an objective, not an evidence task such as the NIRF graduation-outcomes evidence the ranking journey sends)
  return Object.values(all).find((a) => a.holder === 'placement' && !a.parentId && a.metric && (a.itemId === 'placement-90' || (a.kind === 'objective' && /plac/i.test(`${a.title} ${a.topic ?? ''}`))));
}
export function ensureProgramme(by: string) {
  const have = programmeItem();
  if (have) {
    if (state.programmeId !== have.id) save({ ...state, programmeId: have.id });
    return have.id;
  }
  const t = totals();
  const id = assign(
    {
      itemId: 'placement-90',
      title: 'Place 90% of final-year students',
      area: 'Placements',
      happened: `${t.placed} of ${FINAL_YEAR} final-year students at Ken42 University are placed (${t.pct}%).`,
      recommend: 'Coach students below readiness 55, fill the January to March drives, and report progress to the Vice-Chancellor each fortnight.',
      impact: `${t.need} more placements reach the goal.`,
      link: '/admin/placement/readiness',
      kind: 'objective',
      topic: TOPIC,
      metric: { label: 'Final-year placed', unit: '%', baseline: BASELINE_PCT, target: PLACEMENT_GOAL, current: t.pct },
    },
    by,
    'placement',
    'Placement goal for 2026-27, tracked against offers',
    new Date('2027-06-30T12:00:00').getTime(),
  );
  save({ ...state, programmeId: id });
  return id;
}

/* ───────── Actions ───────── */
export const PLAN_STEPS = [
  'Book a mock interview with your mentor before your Goldman Sachs Technical 1',
  'Practise one system design question with KAI (bill-splitting app)',
  'Get your Software Engineer résumé reviewed (2 of 3 still to review)',
  'Reply to the Zoho and ThoughtWorks offers by their dates',
  'Apply to the Amazon SDE drive on Mon 21 Dec (you are eligible)',
];
const HOLDER_TEXT: Record<MentorHolder, string> = {
  faculty: 'their faculty mentor',
  dept: 'the HOD, to pass to each mentor (mentors have no login in this demo)',
  dean: 'the Dean of Academics, to pass to each school’s mentors (mentors have no login in this demo)',
};
/** Coach these students: a task to each mentor (through the HOD or Dean where the mentor has no login), a plan to the student */
export function coach(ids: string[], by: string, note?: string) {
  if (!ids.length) return [];
  const prog = ensureProgramme(by);
  const students = ids.map((id) => studentById(id)!).filter(Boolean);
  const groups: Partial<Record<MentorHolder, FYStudent[]>> = {};
  students.forEach((s) => (groups[s.mentorHolder] ??= []).push(s));
  const at = Date.now();
  const coached = { ...state.coached };
  const sent: string[] = [];
  (Object.keys(groups) as MentorHolder[]).forEach((h) => {
    const xs = groups[h]!;
    const taskId = assign(
      {
        itemId: `placement-coach-${h}-${at.toString(36)}`,
        title: `Coach ${xs.length} final-year student${xs.length === 1 ? '' : 's'} for placements`,
        area: 'Placements',
        happened: `Readiness ${xs.map((s) => readinessOf(s)).sort((a, b) => a - b)[0]} to ${Math.max(...xs.map((s) => readinessOf(s)))} of 100; drives run January to March.`,
        recommend: xs.map((s) => `${s.name} (${programmeById(s.programme).short}, readiness ${readinessOf(s)}): ${gapOf(s)}${h !== 'faculty' ? ` · mentor ${s.mentor}` : ''}`).join('; '),
        impact: 'Each student coached to readiness 70 adds about one placement at a 70% offer rate.',
        link: '/admin/assigned',
        kind: 'task',
        topic: TOPIC,
        parentId: prog,
        data: { kind: 'placement-coach', students: xs.map((s) => s.id) },
      },
      by,
      h,
      note || `Sent to ${HOLDER_TEXT[h]}. Log each coaching session on this task; readiness updates for the Placement Head.`,
    );
    xs.forEach((s) => (coached[s.id] = { at, holder: h, taskId, sessions: 0 }));
    sent.push(h);
  });
  if (ids.includes(STUDENT_ID)) {
    assign(
      {
        itemId: `placement-plan-${at.toString(36)}`,
        title: 'Your placement prep plan',
        area: 'Placements',
        happened: `Your readiness is ${readinessOf(studentById(STUDENT_ID)!)} of 100; your mock interview score (58) is the part to lift before Goldman Sachs.`,
        recommend: PLAN_STEPS.join('; '),
        link: '/student/placements?tab=readiness',
        kind: 'plan',
        topic: TOPIC,
        parentId: prog,
        data: { kind: 'placement-plan', steps: PLAN_STEPS },
      },
      by,
      'student',
      'From the Placement Head with your mentor, Dr. Mallika K. Tick each step in Placements.',
    );
    sent.push('student');
  }
  save({ ...state, coached });
  return sent;
}
/** A mentor logs a coaching session: the student's mock and résumé parts rise */
export function logCoaching(studentId: string, what: 'mock' | 'resume' | 'aptitude') {
  const b = { ...(state.boosts[studentId] ?? {}) };
  b[what] = (b[what] ?? 0) + (what === 'mock' ? 10 : 8);
  const c = state.coached[studentId];
  save({ ...state, boosts: { ...state.boosts, [studentId]: b }, coached: c ? { ...state.coached, [studentId]: { ...c, sessions: c.sessions + 1 } } : state.coached });
}
export function scheduleDrive(d: Omit<Drive, 'id' | 'seedApplied' | 'status'> & { status?: DriveStatus }, by: string) {
  const id = `dr-${Date.now().toString(36)}`;
  save({ ...state, drives: [...state.drives, { ...d, id, status: d.status ?? 'confirmed', seedApplied: 0, scheduledBy: by }] });
  return id;
}
export function applyTo(driveId: string, studentId = STUDENT_ID) {
  const id = appId(driveId, studentId);
  if (appsNow().some((a) => a.id === id)) return id;
  save({ ...state, apps: [{ id, studentId, driveId, status: 'applied', at: Date.now(), by: 'student' }, ...state.apps] });
  return id;
}
export function setAppStatus(ids: string[], status: AppStatus, by = 'placement') {
  const appStatus = { ...state.appStatus };
  const offers = [...state.offers];
  ids.forEach((id) => {
    appStatus[id] = status;
    const a = appsNow().find((x) => x.id === id);
    if (status === 'offer' && a && !offers.some((o) => o.studentId === a.studentId && o.driveId === a.driveId)) offers.push({ id: `of-${id}`, studentId: a.studentId, driveId: a.driveId, at: Date.now(), by });
  });
  save({ ...state, appStatus, offers });
}
export function nudgeDrive(driveId: string) {
  save({ ...state, nudged: { ...state.nudged, [driveId]: Date.now() } });
}
export function togglePlanStep(i: number, planId?: string) {
  const planDone = state.planDone.includes(i) ? state.planDone.filter((x) => x !== i) : [...state.planDone, i];
  save({ ...state, planDone });
  if (planId && planDone.length === PLAN_STEPS.length) {
    const a = assignmentsNow()[planId];
    if (a && a.status === 'open') complete(planId, 'student', 'Every step of my placement prep plan is done.');
  }
}
export function resumeChecked() {
  const b = { ...(state.boosts[STUDENT_ID] ?? {}) };
  b.resume = Math.min(24, (b.resume ?? 0) + 8);
  save({ ...state, resumeChecks: state.resumeChecks + 1, boosts: { ...state.boosts, [STUDENT_ID]: b } });
}
export function mockDone(score: number, q: string) {
  const b = { ...(state.boosts[STUDENT_ID] ?? {}) };
  const base = ROSTER.find((s) => s.id === STUDENT_ID)!.mock;
  b.mock = Math.max(b.mock ?? 0, Math.min(36, Math.round((base + (b.mock ?? 0)) * 0.6 + score * 0.4) - base));
  save({ ...state, mocks: [{ at: Date.now(), score, q }, ...state.mocks].slice(0, 10), boosts: { ...state.boosts, [STUDENT_ID]: b } });
}
/** Report progress up: move the programme's metric (the cockpit shows it) and send a progress note for the leader's review */
export function reportUp(by: string, to: 'vc' | 'super', note?: string) {
  const prog = ensureProgramme(by);
  const t = totals();
  const p = pipeline();
  setProgress(prog, t.pct, by, `Final-year placed: ${t.pct}% (${t.placed} of ${FINAL_YEAR})`);
  // The same measure on the Chairman's placement objective and its plan: one measured figure everywhere (Gap 1)
  for (const a of Object.values(assignmentsNow()).filter((x) => x.id !== prog && x.metric?.label === 'Final-year placed' && (x.kind === 'objective' || x.kind === 'plan') && x.metric.current !== t.pct))
    setProgress(a.id, t.pct, by, `Final-year placed: ${t.pct}% measured (${t.placed} of ${FINAL_YEAR})`, false);
  const approvalId = sendUp(
    {
      itemId: 'placement-report',
      title: `Placement progress: ${t.pct}% placed against ${PLACEMENT_GOAL}%`,
      area: 'Placements',
      happened: `${t.placed} of ${FINAL_YEAR} final-year students placed; ${t.offers} offers so far. ${t.coach} unplaced students are below readiness ${COACH_BELOW}; ${Object.keys(state.coached).length} are being coached.`,
      recommend: `Note the progress and back the plan: confirmed drives expect ${p.confirmed} offers and drives in talks ${p.talks}, against ${t.need} still needed.`,
      impact: `${t.need} more placements reach ${PLACEMENT_GOAL}%.`,
      link: '/admin/placement/readiness',
      topic: TOPIC,
      metric: { label: 'Final-year placed', unit: '%', baseline: programmeItem()?.metric?.baseline ?? BASELINE_PCT, target: PLACEMENT_GOAL, current: t.pct },
    },
    by,
    to,
    note,
  );
  save({ ...state, reports: [{ at: Date.now(), pct: t.pct, to, approvalId }, ...state.reports] });
  return approvalId;
}
export function markAgentApproved() {
  save({ ...state, agentAt: Date.now() });
}
export const resetPlacement = () => save(empty());
