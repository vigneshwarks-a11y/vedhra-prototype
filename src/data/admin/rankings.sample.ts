/** Sample data for Admin · Rankings and accreditation. Modelled on Ken42's KenAccredit prototype. All numbers are KAI estimates. */
export type Evidence = 'complete' | 'partial' | 'missing';

export type NirfParam = { key: string; short: string; name: string; weight: number; last: number; today: number; goal: number; evidence: Evidence; plan: string; suggest: string; dept: boolean };

export const NIRF_PARAMS: NirfParam[] = [
  { key: 'TLR', short: 'TLR', name: 'Teaching, learning and resources', weight: 30, last: 23.7, today: 24.0, goal: 24.6, evidence: 'partial', plan: 'phd', suggest: 'Add PhD faculty data for 2 programmes', dept: true },
  { key: 'RPC', short: 'RPC', name: 'Research and professional practice', weight: 30, last: 16.4, today: 16.8, goal: 17.7, evidence: 'partial', plan: 'scopus', suggest: 'Link 38 Scopus-indexed papers', dept: true },
  { key: 'GO', short: 'GO', name: 'Graduation outcomes', weight: 20, last: 14.0, today: 14.2, goal: 14.7, evidence: 'partial', plan: 'salary', suggest: 'Pull median salary from placement records', dept: true },
  { key: 'OI', short: 'OI', name: 'Outreach and inclusivity', weight: 10, last: 5.5, today: 5.6, goal: 5.9, evidence: 'missing', plan: 'sust', suggest: 'Upload sustainability and accessibility proof', dept: false },
  { key: 'PR', short: 'PR', name: 'Perception', weight: 10, last: 2.8, today: 2.9, goal: 3.2, evidence: 'missing', plan: 'survey', suggest: 'Run the alumni and employer survey', dept: false },
];

export type GoalId = 'none' | 'top15' | 'top10' | 'top5';
export const NIRF_GOALS: { id: GoalId; label: string; score: number | null }[] = [
  { id: 'none', label: 'Not set', score: null },
  { id: 'top15', label: 'Top 15', score: 65.6 },
  { id: 'top10', label: 'Top 10', score: 68.0 },
  { id: 'top5', label: 'Top 5', score: 72.0 },
];

export type Plan = { id: string; title: string; gain: number; param: string; owner: string; have: string[]; missing: string[]; steps: string[]; dept: boolean };

export const PLANS: Plan[] = [
  {
    id: 'scopus',
    title: 'Link publications indexed in Scopus',
    gain: 0.9,
    param: 'RPC',
    owner: 'Prof. Farhan Qureshi · Dean of Research',
    dept: true,
    have: ['212 papers in the faculty records', '174 matched to Scopus IDs'],
    missing: ['38 papers indexed but not linked', 'Author IDs for 9 faculty'],
    steps: ['Export the 38 unlinked papers', 'Collect Scopus author IDs from 9 faculty', 'Match papers to authors', 'Upload the linked list as evidence', 'Dean signs off the list'],
  },
  {
    id: 'phd',
    title: 'Add PhD faculty data for 2 programmes',
    gain: 0.6,
    param: 'TLR',
    owner: 'Prof. Anil Das · HR',
    dept: true,
    have: ['PhD count for 6 of 8 programmes', 'Faculty–student ratio is current'],
    missing: ['PhD degree proof for 14 faculty in M.Tech and MCA', 'Joining dates for 5 of them'],
    steps: ['List faculty with missing PhD proof', 'Ask each for the degree certificate', 'Scan and upload certificates', 'Enter joining dates', 'HR verifies the two programmes'],
  },
  {
    id: 'salary',
    title: 'Median salary data from placement records',
    gain: 0.5,
    param: 'GO',
    owner: 'Placement cell · Mr. Rohit Verma',
    dept: true,
    have: ['Offers recorded for 412 students', 'Employer names are complete'],
    missing: ['Salary missing on 61 offers', 'Higher-study exits not tagged'],
    steps: ['Pull offers with no salary', 'Collect offer letters from the 61 students', 'Tag higher-study exits', 'Compute the median per programme', 'Placement head approves'],
  },
  {
    id: 'sust',
    title: 'Sustainability and accessibility evidence',
    gain: 0.3,
    param: 'OI',
    owner: 'Estates · Ms. Latha Pillai',
    dept: false,
    have: ['Solar plant capacity log', 'Ramp and lift list for 3 of 5 blocks'],
    missing: ['Audit report for accessibility', 'Water recycling meter readings'],
    steps: ['Commission the accessibility audit', 'Collect meter readings for 12 months', 'Photograph ramps and lifts in 2 blocks', 'Upload all proof', 'Registrar signs off'],
  },
  {
    id: 'survey',
    title: 'Alumni and employer perception survey',
    gain: 0.3,
    param: 'PR',
    owner: 'Alumni office · Ms. Divya Rao',
    dept: false,
    have: ['Alumni list with 3,840 emails', '22 employer contacts'],
    missing: ['Survey not sent this cycle', 'Employer contacts are thin'],
    steps: ['Approve the survey form', 'Send to alumni', 'Send to employers', 'Chase the non-responders', 'Share results with the Registrar'],
  },
];

export type Inst = { name: string; category: string; band: string; last: number; today: number; goalLabel: string; goal: number | null };
export const INSTITUTIONS: Inst[] = [
  { name: 'Ken42 University', category: 'University', band: '11–25', last: 62.4, today: 63.5, goalLabel: 'Top 10', goal: 68.0 },
  { name: 'Ken42 School of Design', category: 'Architecture and planning', band: '51–75', last: 61.2, today: 62.0, goalLabel: 'Top 50', goal: 64.5 },
  { name: 'Ken42 Online', category: 'Not in NIRF yet', band: '—', last: 0, today: 38.1, goalLabel: 'Not set', goal: null },
];

export type NaacCriterion = { n: number; name: string; weight: number; last: number; today: number; dept: boolean };
export const NAAC_CRITERIA: NaacCriterion[] = [
  { n: 1, name: 'Curricular aspects', weight: 100, last: 72, today: 76, dept: false },
  { n: 2, name: 'Teaching-learning and evaluation', weight: 350, last: 245, today: 252, dept: true },
  { n: 3, name: 'Research, innovations and extension', weight: 110, last: 62, today: 66, dept: true },
  { n: 4, name: 'Infrastructure and learning resources', weight: 100, last: 72, today: 73, dept: false },
  { n: 5, name: 'Student support and progression', weight: 140, last: 98, today: 102, dept: true },
  { n: 6, name: 'Governance, leadership and management', weight: 100, last: 82, today: 84, dept: false },
  { n: 7, name: 'Institutional values and best practices', weight: 100, last: 79, today: 80, dept: false },
];
export const NAAC_GOALS = [
  { id: 'none', label: 'Not set', cgpa: null as number | null },
  { id: 'a', label: 'A', cgpa: 3.01 },
  { id: 'aplus', label: 'A+', cgpa: 3.26 },
] as const;
export type NaacGoalId = (typeof NAAC_GOALS)[number]['id'];
export const naacGrade = (cgpa: number) => (cgpa >= 3.51 ? 'A++' : cgpa >= 3.26 ? 'A+' : cgpa >= 3.01 ? 'A' : cgpa >= 2.76 ? 'B++' : cgpa >= 2.51 ? 'B+' : 'B');

export type WeakStatus = 'open' | 'partly' | 'addressed';
export const PEER_WEAK: { area: string; metrics: string; status: WeakStatus; criterion: number; dept: boolean }[] = [
  { area: 'Low research output', metrics: '3.3.1, 3.1.1', status: 'partly', criterion: 3, dept: true },
  { area: 'MoUs with little activity', metrics: '3.5.1', status: 'open', criterion: 3, dept: false },
  { area: 'Feedback collected without an action-taken report', metrics: '1.4.1', status: 'addressed', criterion: 1, dept: false },
  { area: 'NET/GATE results not tracked', metrics: '5.2.3', status: 'open', criterion: 5, dept: true },
];

export const NAAC_STEPS = ['IIQA', 'SSR', 'Data check (DVV)', 'Peer team visit', 'Result'];
export const NAAC_CURRENT = 1;
export const NAAC_STEP_META = ['Submitted Mar 2026', 'Due 30 Jan 2027', 'After SSR', 'After DVV', 'After visit'];

export type GapStatus = 'open' | 'requested' | 'overdue' | 'done';
export type Gap = { id: string; fw: 'NIRF' | 'NAAC'; metric: string; expects: string; have: string; gap: string; owner: string; due: string; status: GapStatus; plan?: string; dept: boolean; criterion?: number };
export const GAPS: Gap[] = [
  {
    id: 'g1',
    fw: 'NIRF',
    metric: 'Scopus-linked publications',
    expects: 'All papers linked to an author ID',
    have: '174 of 212',
    gap: '38 papers',
    owner: 'Prof. Farhan Qureshi',
    due: '15 Jan',
    status: 'open',
    plan: 'scopus',
    dept: true,
  },
  { id: 'g2', fw: 'NIRF', metric: 'Faculty with PhD', expects: 'Degree proof per faculty', have: '112 of 126', gap: '14 faculty', owner: 'Prof. Anil Das', due: '10 Jan', status: 'requested', plan: 'phd', dept: true },
  {
    id: 'g3',
    fw: 'NIRF',
    metric: 'Median salary of graduates',
    expects: 'Salary on every offer',
    have: '351 of 412',
    gap: '61 offers',
    owner: 'Mr. Rohit Verma',
    due: '20 Jan',
    status: 'open',
    plan: 'salary',
    dept: true,
  },
  {
    id: 'g4',
    fw: 'NIRF',
    metric: 'Accessibility facilities',
    expects: 'Audit report and photos',
    have: '3 of 5 blocks',
    gap: '2 blocks',
    owner: 'Ms. Latha Pillai',
    due: '05 Jan',
    status: 'overdue',
    plan: 'sust',
    dept: false,
  },
  { id: 'g5', fw: 'NIRF', metric: 'Perception survey', expects: 'Alumni and employer responses', have: 'Not run', gap: 'Whole survey', owner: 'Ms. Divya Rao', due: '28 Feb', status: 'open', plan: 'survey', dept: false },
  {
    id: 'g6',
    fw: 'NAAC',
    metric: '3.3.1 Papers per teacher',
    expects: 'Indexed list with DOI',
    have: '0.8 per teacher',
    gap: 'List incomplete',
    owner: 'Prof. Farhan Qureshi',
    due: '25 Jan',
    status: 'requested',
    criterion: 3,
    dept: true,
  },
  { id: 'g7', fw: 'NAAC', metric: '3.5.1 Active MoUs', expects: 'Activity report per MoU', have: '4 of 19', gap: '15 MoUs', owner: 'Dean, Partnerships', due: '30 Jan', status: 'overdue', criterion: 3, dept: false },
  { id: 'g8', fw: 'NAAC', metric: '5.2.3 NET/GATE qualifiers', expects: 'Scorecards on file', have: 'Not tracked', gap: 'All batches', owner: 'Student affairs', due: '30 Jan', status: 'open', criterion: 5, dept: true },
  {
    id: 'g9',
    fw: 'NAAC',
    metric: '2.6.1 Learning outcomes shown',
    expects: 'Outcomes on the website for every programme',
    have: '6 of 8',
    gap: '2 programmes',
    owner: 'IQAC · Dr. Sunita Rao',
    due: '12 Jan',
    status: 'open',
    criterion: 2,
    dept: true,
  },
];
