/**
 * Sample data for the NIRF goal flow and the Data and actions tab (Admin · Rankings).
 * Modelled on the KenAccredit goal review; every number is an invented sample for Ken42 University, not an official figure.
 */
import type { GoalId } from './rankings.sample';

/** Today in the prototype, used to decide what is overdue. */
export const PLAN_TODAY = '2026-12-17';

/* ── Predicted rank ── */
/** Peers' NIRF 2025 scores, with the assumed gain already NOT added (it is added by the peer assumption). */
export const PEERS: { name: string; rank25: number; score25: number; avg: [number, number, number, number, number] }[] = [
  { name: 'Cauvery University', rank25: 9, score25: 68.4, avg: [25.4, 19.6, 14.8, 5.6, 3.0] },
  { name: 'Nilgiri Institute of Technology', rank25: 12, score25: 66.6, avg: [25.0, 18.8, 14.6, 5.4, 2.8] },
  { name: 'Deccan University', rank25: 15, score25: 65.0, avg: [24.6, 18.0, 14.4, 5.4, 2.6] },
  { name: 'Malabar Technological University', rank25: 21, score25: 62.6, avg: [23.8, 16.6, 14.0, 5.4, 2.8] },
  { name: 'Konkan Institute of Science', rank25: 24, score25: 61.6, avg: [23.4, 16.2, 13.8, 5.4, 2.8] },
];
/** Average of the NIRF University top 10, per parameter (TLR, RPC, GO, OI, PR), NIRF 2025: the target Ken42 University is closing on. */
export const PEER_AVG: Record<string, number> = { TLR: 25.5, RPC: 20.5, GO: 14.8, OI: 6.1, PR: 4.1 };

/** Peer scores for 2026 (NIRF 2025 score + assumed gain) against the rank they would hold. Score above first row = rank 5. */
const CURVE: [number, number][] = [
  [72.0, 5],
  [68.0, 10],
  [66.0, 13],
  [64.8, 16],
  [63.5, 18],
  [62.4, 20],
  [61.0, 24],
  [59.0, 30],
  [56.0, 50],
  [52.5, 75],
  [49.5, 100],
];
const baseRank = (score: number) => {
  if (score >= CURVE[0][0]) return CURVE[0][1];
  for (let i = 1; i < CURVE.length; i++) {
    const [s1, r1] = CURVE[i - 1];
    const [s2, r2] = CURVE[i];
    if (score >= s2) return r1 + ((s1 - score) / (s1 - s2)) * (r2 - r1);
  }
  return CURVE[CURVE.length - 1][1];
};
/** Predicted rank, with a likely range of about three places either side of it. `peerGain` is the assumed yearly gain of peers (the curve assumes +0.5). */
export function rankBand(score: number, peerGain = 0.5): { lo: number; hi: number; mid: number; label: string } {
  const mid = Math.round(baseRank(score - (peerGain - 0.5)));
  const lo = Math.max(1, mid - 1);
  const hi = mid + 1;
  return { lo, hi, mid, label: `#${mid}` };
}

/** Score needed to hold a given rank (inverse of the curve above). */
export function scoreForRank(rank: number): number {
  if (rank <= CURVE[0][1]) return CURVE[0][0];
  for (let i = 1; i < CURVE.length; i++) {
    const [s1, r1] = CURVE[i - 1];
    const [s2, r2] = CURVE[i];
    if (rank <= r2) return s1 - ((rank - r1) / (r2 - r1)) * (s1 - s2);
  }
  return CURVE[CURVE.length - 1][0];
}

export const PREV_RANK = { rank: 20, band: '11–25', score: 62.4, year: 'NIRF 2025' };
/** Parameter scores last year (NIRF 2025) are in NIRF_PARAMS; sample weights below mirror them. */

/* ── Goal flow ── */
export type GoalOption = { id: GoalId; label: string; score: number; tag?: 'KAI pick' | 'Stretch' };
export const GOAL_OPTIONS: GoalOption[] = [
  { id: 'top15', label: 'Top 15', score: 65.6 },
  { id: 'top10', label: 'Top 10', score: 68.0, tag: 'KAI pick' },
  { id: 'top5', label: 'Top 5', score: 72.0, tag: 'Stretch' },
];
export const BY_OPTIONS = [
  { id: 'nirf27', label: 'NIRF 2027 data window', meta: 'Closes 31 Mar 2027' },
  { id: 'nirf28', label: 'NIRF 2028 data window', meta: 'Closes 31 Mar 2028' },
  { id: 'six', label: 'Within 6 months', meta: 'By 17 Jun 2027' },
];
export type LimitId = 'posts' | 'intake' | 'budget' | 'research' | 'teaching';
export const LIMIT_OPTIONS: { id: LimitId; label: string }[] = [
  { id: 'posts', label: 'No new faculty posts' },
  { id: 'intake', label: 'Keep intake as it is' },
  { id: 'budget', label: 'Budget cap ₹50 lakh' },
  { id: 'research', label: 'Focus on research' },
  { id: 'teaching', label: 'Focus on teaching' },
];
export const PEER_OPTIONS = [
  { id: '0.5', gain: 0.5, label: 'Peers gain +0.5', meta: 'Their average over the last 3 years', tag: 'KAI pick' as const },
  { id: '0', gain: 0, label: 'Peers stand still', meta: 'Best case' },
  { id: '1', gain: 1, label: 'Peers gain +1.0', meta: 'If they also push hard' },
];
export type Goal = { label: string; score: number; by: string; limits: LimitId[]; limitsNote?: string; peerGain: number };

/* ── People ── */
export type Person = { id: string; name: string; role: string };
export const PEOPLE: Person[] = [
  { id: 'mn', name: 'Prof. Farhan Qureshi', role: 'Dean of Research' },
  { id: 'ad', name: 'Prof. Anil Das', role: 'HR' },
  { id: 'rv', name: 'Mr. Rohit Verma', role: 'Placement cell' },
  { id: 'ki', name: 'Dr. Kavitha Iyer', role: 'Registrar' },
  { id: 'sr', name: 'Dr. Suresh Rao', role: 'Head, School of Computing' },
  { id: 'sh', name: 'Prof. Sunita Hegde', role: 'Controller of Examinations' },
  { id: 'lp', name: 'Ms. Latha Pillai', role: 'Estates' },
  { id: 'rk', name: 'Dr. Ravi Kulkarni', role: 'Dean, Academics' },
];
export const personName = (id: string) => PEOPLE.find((p) => p.id === id)?.name ?? id;

/* ── Actions KAI can propose (each one belongs to one parameter and one data field) ── */
export type PlanAction = {
  id: string;
  param: 'TLR' | 'RPC' | 'GO' | 'OI';
  field: string;
  title: string;
  /** Plain-words effect with the number it moves */
  change: string;
  /** Weighted points added to the NIRF total if the action lands */
  gain: number;
  /** ₹ lakh, one time or per year as written in costNote */
  cost: number;
  costNote: string;
  /** Extra fee income in ₹ lakh a year */
  fee: number;
  timeline: string;
  /** Latest sensible finish date, ISO */
  due: string;
  owner: string;
  ownerWhy: string;
  why: string;
  limits?: LimitId[];
};
export const ACTIONS: PlanAction[] = [
  {
    id: 'r1',
    param: 'RPC',
    field: 'f10',
    title: 'Fix the 9 papers missing our affiliation in Scopus',
    change: 'Papers 44 → 53',
    gain: 0.5,
    cost: 0,
    costNote: 'No cost',
    fee: 0,
    timeline: '1–2 months',
    due: '2027-02-15',
    owner: 'mn',
    ownerWhy: 'Owns the Scopus profiles',
    why: '9 published papers carry a wrong or missing affiliation. Correcting them is free and they count straight away.',
  },
  {
    id: 'r2',
    param: 'RPC',
    field: 'f10',
    title: 'Build research groups around the 22 active researchers',
    change: 'Papers +6 in 12 months',
    gain: 0.4,
    cost: 11,
    costNote: '₹11 lakh seed grants',
    fee: 0,
    timeline: 'Start this semester',
    due: '2027-06-30',
    owner: 'mn',
    ownerWhy: 'Runs research seed funding',
    why: '22 faculty produce 60% of output. A group of 2 PhD scholars and a small seed grant each should add about one paper per group a year.',
    limits: ['research'],
  },
  {
    id: 'r3',
    param: 'RPC',
    field: 'f13',
    title: 'Review panel and writing support for 12 grant proposals',
    change: 'Grants ₹2.00 → ₹2.50 crore',
    gain: 0.5,
    cost: 3,
    costNote: '₹3 lakh',
    fee: 0,
    timeline: 'Next call cycle',
    due: '2027-03-31',
    owner: 'mn',
    ownerWhy: 'Chairs the research board',
    why: '18 proposals went out last year and 3 were funded (17%). Two internal reviewers per proposal and a writing workshop aim for 30%.',
  },
  {
    id: 'r4',
    param: 'RPC',
    field: 'f12',
    title: 'Answer examiner reports on 11 pending patent filings',
    change: 'Patents granted 2 → 5',
    gain: 0.4,
    cost: 1.5,
    costNote: '₹1.5 lakh attorney fees',
    fee: 0,
    timeline: '6–9 months',
    due: '2027-09-30',
    owner: 'mn',
    ownerWhy: 'IPR cell sits under Research',
    why: 'The gap is follow-up, not filing: 11 applications are waiting on replies to examiners.',
  },
  {
    id: 't1',
    param: 'TLR',
    field: 'f4',
    title: 'Hire 18 PhD-qualified faculty',
    change: 'Full-time faculty 318 → 336',
    gain: 0.9,
    cost: 252,
    costNote: '₹252 lakh a year',
    fee: 0,
    timeline: 'Approval + 6 months',
    due: '2027-08-31',
    owner: 'ad',
    ownerWhy: 'Runs recruitment',
    why: 'Student load is above 1:12 in Mechanical, Civil and Electrical. 18 hires bring the university ratio to 1:14.6 and also lift the PhD share. Needs approval for new posts.',
    limits: ['posts'],
  },
  {
    id: 't2',
    param: 'TLR',
    field: 'f5',
    title: 'Support the 21 faculty in the final year of a PhD',
    change: 'Faculty with a PhD 126 → 147',
    gain: 0.5,
    cost: 10.5,
    costNote: '₹10.5 lakh',
    fee: 0,
    timeline: '12 months',
    due: '2027-11-30',
    owner: 'ad',
    ownerWhy: 'Holds service and leave records',
    why: '21 faculty expect to submit within 12 months. Study leave of 2 days a week and thesis-fee support make it likely.',
  },
  {
    id: 't3',
    param: 'TLR',
    field: 'f2',
    title: 'Lower the cut-off by 2 points in Mechanical and Civil, add a bridge course',
    change: 'Students enrolled 4,900 → 4,960',
    gain: 0.4,
    cost: 2,
    costNote: '₹2 lakh bridge course',
    fee: 108,
    timeline: 'Before counselling (May)',
    due: '2027-05-15',
    owner: 'rk',
    ownerWhy: 'Runs admissions policy',
    why: 'Only 700 of 1,500 Mechanical applicants meet the cut-off. A 2-point change stays above the AICTE minimum, and a 4-week maths bridge course protects pass rates.',
    limits: ['intake'],
  },
  {
    id: 'g1',
    param: 'GO',
    field: 'f15',
    title: 'Remedial classes for 2 backlog courses',
    change: 'Graduating on time 910 → 968',
    gain: 0.4,
    cost: 19.2,
    costNote: '₹19.2 lakh',
    fee: 0,
    timeline: 'Next semester',
    due: '2027-04-30',
    owner: 'rk',
    ownerWhy: 'Owns academic support',
    why: '96 of the 140 delayed students have backlogs in Engineering Mathematics II or Engineering Mechanics. Remedial classes and an extra supplementary slot before the final semester.',
    limits: ['teaching'],
  },
  {
    id: 'g2',
    param: 'GO',
    field: 'f16',
    title: 'Register every final-year student and train the 85 with no offer',
    change: 'Placed or higher studies 840 → 905',
    gain: 0.6,
    cost: 6,
    costNote: '₹6 lakh',
    fee: 0,
    timeline: 'Jul–Sep',
    due: '2027-09-30',
    owner: 'rv',
    ownerWhy: 'Runs the placement drive',
    why: '95 graduates never registered with the placement cell, so they never got interviews. Aptitude and interview training in the 3 months before the drive.',
  },
  {
    id: 'g3',
    param: 'GO',
    field: 'f18',
    title: 'Clear the 18 theses waiting for external examiners',
    change: 'PhDs awarded 8 → 18',
    gain: 0.3,
    cost: 1,
    costNote: '₹1 lakh honoraria',
    fee: 0,
    timeline: '6 months',
    due: '2027-05-31',
    owner: 'sh',
    ownerWhy: 'Appoints examiners',
    why: '18 theses are ready and the delay is examiner appointment. Widen the panel and set a 60-day reminder schedule.',
  },
  {
    id: 'g4',
    param: 'GO',
    field: 'f17',
    title: 'Bring in 10 core-sector recruiters',
    change: 'Median salary ₹4.3 → ₹4.8 lakh',
    gain: 0.3,
    cost: 4,
    costNote: '₹4 lakh industry connect',
    fee: 0,
    timeline: 'This placement season',
    due: '2027-08-31',
    owner: 'rv',
    ownerWhy: 'Owns recruiter relations',
    why: '70% of offers come from 3 mass recruiters at entry salaries.',
  },
  {
    id: 'o1',
    param: 'OI',
    field: 'f19',
    title: 'Outreach in 4 more states with a hostel guarantee',
    change: 'Students from other states 920 → 1,050',
    gain: 0.3,
    cost: 6,
    costNote: '₹6 lakh',
    fee: 90,
    timeline: 'Jan–May',
    due: '2027-05-15',
    owner: 'rk',
    ownerWhy: 'Runs admissions outreach',
    why: '85% of applications come from Karnataka and outreach runs in only 2 other states.',
    limits: ['intake'],
  },
  {
    id: 'o2',
    param: 'OI',
    field: 'f22',
    title: 'Close the 8 accessibility gaps in the old block',
    change: 'Accessibility items 12 → 20 of 20',
    gain: 0.3,
    cost: 18,
    costNote: '₹18 lakh',
    fee: 0,
    timeline: '6 months',
    due: '2027-06-30',
    owner: 'lp',
    ownerWhy: 'Estates owns the buildings',
    why: 'Lifts, accessible toilets and signage in the old block.',
  },
];
export const actionById = (id: string) => ACTIONS.find((a) => a.id === id)!;
export const PARAM_ORDER: PlanAction['param'][] = ['TLR', 'RPC', 'GO', 'OI'];

/** Priority in words, never a bare number */
export const priorityWord = (shareOfGain: number) => (shareOfGain >= 0.35 ? 'Needs the most action' : shareOfGain >= 0.15 ? 'Needs some action' : shareOfGain > 0 ? 'Light touch' : 'No action needed');

/** Which actions KAI recommends for a goal, within the limits. Greedy by gain per rupee until the score needed is covered with a 0.3 margin. */
export function recommend(goal: Goal, today: number): string[] {
  const need = goal.score - today + 0.3 + (goal.peerGain - 0.5);
  let pool = ACTIONS.filter((a) => !a.limits?.some((l) => (l === 'posts' || l === 'intake') && goal.limits.includes(l)));
  const capped = goal.limits.includes('budget');
  const weight = (a: PlanAction) => {
    let w = a.gain / (a.cost + 5);
    if (goal.limits.includes('research') && a.param === 'RPC') w *= 2.5;
    if (goal.limits.includes('teaching') && (a.param === 'TLR' || a.param === 'GO')) w *= 2.5;
    return w;
  };
  pool = pool.slice().sort((a, b) => weight(b) - weight(a));
  const out: string[] = [];
  let gain = 0;
  let spend = 0;
  for (const a of pool) {
    if (gain >= need) break;
    if (capped && spend + a.cost > 50) continue;
    out.push(a.id);
    gain += a.gain;
    spend += a.cost;
  }
  return out;
}

/* ── Data fields ── */
export type FieldKind = 'count' | 'crore' | 'lakh' | 'items';
export type DataField = {
  id: string;
  param: 'TLR' | 'RP' | 'GO' | 'OI';
  /** Plain name */
  name: string;
  /** NIRF's own field name */
  nirf: string;
  kind: FieldKind;
  now: number;
  last: number;
  target: number;
  /** Denominator shown as "x of y" */
  of?: number;
  /** false = an institution-level figure that is not split by school */
  split: boolean;
  owner: string;
  evidence: string;
  source: string;
  /** What KAI sees: data and root cause */
  sees: string[];
  cause: string;
};
export const FIELDS: DataField[] = [
  {
    id: 'f2',
    param: 'TLR',
    name: 'Students enrolled',
    nirf: 'Total student strength',
    kind: 'count',
    now: 4900,
    last: 4820,
    target: 5000,
    split: true,
    owner: 'ki',
    evidence: 'Admission register 2026',
    source: 'College ERP',
    sees: ['4,900 students including 275 PhD scholars; 4,820 last year', 'Mechanical filled 201 of 240 first-year seats and Civil 136 of 180', 'Only 47% of Mechanical applicants meet the cut-off'],
    cause: 'Eligible applicants, not demand, limit intake in Mechanical and Civil. CSE is full.',
  },
  {
    id: 'f4',
    param: 'TLR',
    name: 'Full-time faculty',
    nirf: 'Full-time regular faculty',
    kind: 'count',
    now: 318,
    last: 312,
    target: 336,
    split: true,
    owner: 'ad',
    evidence: 'HR census Nov 2026',
    source: 'HR records',
    sees: ['318 full-time faculty for 4,900 students (1:15.4)', '15 approved posts are vacant, 18 more are needed to reach 1:14.6', 'Mechanical, Civil and Electrical carry the highest load'],
    cause: 'Hiring has not kept up with intake growth over three years.',
  },
  {
    id: 'f5',
    param: 'TLR',
    name: 'Faculty with a PhD',
    nirf: 'Faculty with Ph.D',
    kind: 'count',
    now: 126,
    last: 119,
    target: 159,
    of: 318,
    split: true,
    owner: 'ad',
    evidence: 'Degree certificates (14 missing)',
    source: 'HR records',
    sees: ['126 of 318 faculty hold a PhD (40%)', '21 are in the final year of a PhD and 38 are registered', 'Degree proof is missing for 14 faculty in M.Tech and MCA'],
    cause: 'Many faculty joined before the PhD requirement and no support was offered to finish.',
  },
  {
    id: 'f10',
    param: 'RP',
    name: 'Research papers',
    nirf: 'Publications (last 3 years)',
    kind: 'count',
    now: 44,
    last: 41,
    target: 55,
    split: true,
    owner: 'mn',
    evidence: 'Scopus export, 9 papers unlinked',
    source: 'Scopus',
    sees: ['44 indexed papers in 3 years for 318 faculty (0.14 each)', '22 researchers produce 60% of the output', '9 papers carry a wrong or missing affiliation'],
    cause: 'Output is concentrated in a few people and some papers are not credited to the university.',
  },
  {
    id: 'f12',
    param: 'RP',
    name: 'Patents granted',
    nirf: 'IPR: patents granted',
    kind: 'count',
    now: 2,
    last: 1,
    target: 5,
    split: false,
    owner: 'mn',
    evidence: 'Patent office certificates',
    source: 'IPR cell',
    sees: ['2 patents granted, 11 filed and waiting', 'No reply sent on 11 examiner reports'],
    cause: 'Filing is healthy; replies to examiners are slow.',
  },
  {
    id: 'f13',
    param: 'RP',
    name: 'Research grants',
    nirf: 'Sponsored research funding',
    kind: 'crore',
    now: 2.0,
    last: 1.84,
    target: 2.5,
    split: true,
    owner: 'mn',
    evidence: 'Sanction letters',
    source: 'Finance',
    sees: ['₹2.00 crore in 3 years; 3 of 18 proposals funded', 'No consultancy income recorded'],
    cause: 'Few proposals and little internal review before submission.',
  },
  {
    id: 'f15',
    param: 'GO',
    name: 'Students graduating on time',
    nirf: 'Graduating in minimum time',
    kind: 'count',
    now: 910,
    last: 892,
    target: 968,
    of: 1050,
    split: true,
    owner: 'rk',
    evidence: 'Result gazette 2025–26',
    source: 'Exam cell',
    sees: ['910 of 1,050 graduated on time (87%)', '96 of the 140 delayed students have backlogs in two courses', '28 final-year students are below 75% attendance'],
    cause: 'Two gateway courses hold most students back.',
  },
  {
    id: 'f16',
    param: 'GO',
    name: 'Placed or in higher studies',
    nirf: 'Placement and higher studies',
    kind: 'count',
    now: 840,
    last: 820,
    target: 905,
    of: 1020,
    split: true,
    owner: 'rv',
    evidence: 'Offer letters (61 missing)',
    source: 'Placement cell',
    sees: ['840 of 1,020 eligible students (82%)', '95 graduates never registered with the placement cell', 'Higher-study exits are not all tagged'],
    cause: 'Students who never register get no interviews, and some exits are not recorded.',
  },
  {
    id: 'f17',
    param: 'GO',
    name: 'Median salary',
    nirf: 'Median salary of placed graduates',
    kind: 'lakh',
    now: 4.3,
    last: 4.2,
    target: 4.8,
    split: false,
    owner: 'rv',
    evidence: 'Offer letters',
    source: 'Placement cell',
    sees: ['Median ₹4.3 lakh a year', '70% of offers come from 3 mass recruiters'],
    cause: 'Few core-sector recruiters visit, so offers stay at entry level.',
  },
  {
    id: 'f18',
    param: 'GO',
    name: 'PhDs awarded',
    nirf: 'Ph.D students graduated',
    kind: 'count',
    now: 8,
    last: 7,
    target: 18,
    split: true,
    owner: 'mn',
    evidence: 'Notification of awards',
    source: 'Research office',
    sees: ['8 PhDs awarded this year', '18 theses are ready and waiting for external examiners', '40 scholars are past year 5'],
    cause: 'Examiner appointment, not research, is the bottleneck.',
  },
  {
    id: 'f19',
    param: 'OI',
    name: 'Students from other states',
    nirf: 'Region diversity',
    kind: 'count',
    now: 920,
    last: 900,
    target: 1050,
    split: true,
    owner: 'rk',
    evidence: 'Admission register',
    source: 'College ERP',
    sees: ['920 students from other states and countries (19%)', '85% of applications come from Karnataka'],
    cause: 'Outreach covers only 2 other states.',
  },
  {
    id: 'f22',
    param: 'OI',
    name: 'Facilities for students with disabilities',
    nirf: 'Facilities for physically challenged',
    kind: 'items',
    now: 12,
    last: 12,
    target: 20,
    of: 20,
    split: false,
    owner: 'lp',
    evidence: 'Accessibility audit (missing)',
    source: 'Estates',
    sees: ['12 of 20 NIRF items met', '8 gaps in the old block: lifts, toilets, signage'],
    cause: 'No accessibility audit has been done for the old block.',
  },
];
export const fieldById = (id: string) => FIELDS.find((f) => f.id === id);
export const PARAM_LABEL: Record<DataField['param'], string> = { TLR: 'TLR', RP: 'RP', GO: 'GO', OI: 'OI' };
export const PARAM_FULL: Record<DataField['param'], string> = { TLR: 'Teaching, learning and resources', RP: 'Research and professional practice', GO: 'Graduation outcomes', OI: 'Outreach and inclusivity' };
/** NIRF_PARAMS key for each field param */
export const PARAM_KEY: Record<DataField['param'], string> = { TLR: 'TLR', RP: 'RPC', GO: 'GO', OI: 'OI' };

const inr = (n: number, d = 0) => n.toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d });
/** Share of the university figure shown to a department head */
export const SCHOOL_SHARE = 0.3;
export function fmtField(f: DataField, v: number, dept = false): string {
  const scaled = dept && f.split ? Math.round(v * SCHOOL_SHARE * (f.kind === 'count' ? 1 : 100)) / (f.kind === 'count' ? 1 : 100) : v;
  const of = f.of !== undefined && dept && f.split ? Math.round(f.of * SCHOOL_SHARE) : f.of;
  if (f.kind === 'crore') return `₹${(f.split && dept ? v * SCHOOL_SHARE : v).toFixed(2)} crore`;
  if (f.kind === 'lakh') return `₹${v.toFixed(1)} lakh`;
  if (f.kind === 'items') return `${v} of ${f.of}`;
  return of !== undefined && f.id !== 'f5' ? `${inr(Math.round(scaled))} of ${inr(of)}` : inr(Math.round(scaled));
}

/* ── Seeded action state (work already under way before a goal is approved) ── */
export type ActStatus = 'todo' | 'progress' | 'blocked' | 'done';
export type ActUpdate = { by: string; at: string; text: string; evidence: string; progress: number; pending: boolean; asked?: boolean };
export type ActState = { owner: string; due: string; status: ActStatus; progress: number; update?: ActUpdate; goal?: boolean; blockedWhy?: string };
export const SEED_ACTS: Record<string, ActState> = {
  r1: {
    owner: 'mn',
    due: '2027-01-15',
    status: 'progress',
    progress: 45,
    update: { by: 'mn', at: '14 Dec', text: '9 corrections raised with Scopus support. 6 accepted so far and 3 waiting on the publishers.', evidence: 'Scopus ticket export.pdf', progress: 70, pending: true },
  },
  t2: {
    owner: 'ad',
    due: '2026-11-30',
    status: 'progress',
    progress: 30,
    update: { by: 'ad', at: '2 Dec', text: 'Study leave approved for 9 of 21. The other 12 files are with the Dean for sign-off.', evidence: 'Leave approvals.xlsx', progress: 35, pending: false },
  },
  g2: {
    owner: 'rv',
    due: '2027-09-30',
    status: 'progress',
    progress: 40,
    update: { by: 'rv', at: '15 Dec', text: 'All 412 final-year students registered. Aptitude training for the 85 starts in January.', evidence: 'Registration list.csv', progress: 55, pending: true },
  },
  g3: { owner: 'mn', due: '2027-05-31', status: 'blocked', progress: 15, blockedWhy: 'Two external examiners declined. The wider panel needs Dean approval.' },
  r4: { owner: 'mn', due: '2027-09-30', status: 'progress', progress: 25 },
  g1: {
    owner: 'rk',
    due: '2027-04-30',
    status: 'progress',
    progress: 10,
    update: { by: 'rk', at: '9 Dec', text: 'Timetable slots found for both remedial courses from February.', evidence: 'Timetable draft.pdf', progress: 10, pending: false },
  },
};

/* ── Department breakdowns ── */
export const DEPTS = ['CSE', 'ECE', 'EEE', 'MECH', 'CIVIL', 'MBA', 'MATH'];
export type Breakdown = { title: string; cols: string[]; rows: (string | number)[][]; total?: boolean; note?: string };
const D = DEPTS;
const faculty = [84, 60, 44, 58, 40, 18, 14];
const phd = [36, 24, 16, 21, 14, 8, 7];
const stu = [1498, 952, 630, 850, 575, 370, 25];
const vacant = [4, 2, 2, 2, 2, 2, 1];
export const BREAKDOWNS: Record<string, Breakdown> = {
  f2: {
    title: 'Seats and admission funnel by department',
    cols: ['Department', 'First-year seats', 'Filled', 'Empty', 'Applications', 'Meet cut-off'],
    rows: [
      ['CSE', 360, 357, 3, 4100, '56%'],
      ['ECE', 240, 226, 14, 2100, '57%'],
      ['EEE', 180, 150, 30, 1350, '47%'],
      ['MECH', 240, 201, 39, 1500, '47%'],
      ['CIVIL', 180, 136, 44, 900, '42%'],
      ['MBA', 90, 86, 4, 520, '58%'],
    ],
    total: true,
  },
  f4: {
    title: 'Faculty ratio by department',
    cols: ['Department', 'Students', 'Faculty', 'Students per faculty', 'Vacant posts'],
    rows: D.map((d, i) => [d, stu[i], faculty[i], (stu[i] / faculty[i]).toFixed(1), vacant[i]]),
    total: true,
  },
  f5: {
    title: 'Faculty with a PhD by department',
    cols: ['Department', 'Faculty', 'With a PhD', 'Share', 'Finishing within 12 months'],
    rows: D.map((d, i) => [d, faculty[i], phd[i], `${Math.round((100 * phd[i]) / faculty[i])}%`, [5, 4, 3, 4, 2, 2, 1][i]]),
    total: true,
  },
  f10: {
    title: 'Papers by department (3 years)',
    cols: ['Department', 'Papers', 'Faculty', 'Papers per faculty'],
    rows: D.map((d, i) => [d, [13, 8, 6, 7, 5, 3, 2][i], faculty[i], ([13, 8, 6, 7, 5, 3, 2][i] / faculty[i]).toFixed(2)]),
    total: true,
  },
  f15: {
    title: 'Graduating on time by department',
    cols: ['Department', 'Graduating', 'On time', 'Share'],
    rows: [
      ['CSE', 290, 255, '88%'],
      ['ECE', 190, 165, '87%'],
      ['EEE', 130, 112, '86%'],
      ['MECH', 160, 130, '81%'],
      ['CIVIL', 110, 90, '82%'],
      ['MBA', 170, 158, '93%'],
    ],
    total: true,
  },
  f16: {
    title: 'Placed or in higher studies by department',
    cols: ['Department', 'Eligible', 'Placed or higher studies', 'Share'],
    rows: [
      ['CSE', 280, 250, '89%'],
      ['ECE', 190, 160, '84%'],
      ['EEE', 130, 105, '81%'],
      ['MECH', 150, 120, '80%'],
      ['CIVIL', 100, 75, '75%'],
      ['MBA', 170, 130, '76%'],
    ],
    total: true,
  },
};
