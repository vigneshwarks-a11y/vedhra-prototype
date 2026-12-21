/* eslint-disable @typescript-eslint/no-explicit-any */
import { ADMISSIONS, CAMPUS, INSTX, SCHOOLS } from '@/data/admin/group.sample';
import { FEE, OVER90_CR } from '@/data/admin/intel.sample';
import { EXAM_FACTS as XF, ctl } from '@/data/admin/examFacts';
import { COHORT, GROUP_AT_RISK, MENTOR, RETENTION_NOW, RETENTION_TARGET, RETENTION_TOPIC, markDepts, markPlan, retentionObjective, retentionPlan, syncRetention } from '@/data/shared/retentionJourney';
import { approveEarlyWarning } from '@/screens/admin/journeys/retention/EarlyWarning';
import { assignDraft, dueOf, kaiPlanFor } from '@/screens/admin/journeys/retention/planStore';
import { WORKLOAD_METRIC, WORKLOAD_RULE, approveMoves, loads as facultyLoads, overNow, proposals as loadMoves, workloadMetric } from '@/screens/admin/journeys/retention/workload';
import { publishTimetable } from '@/data/shared/publishedTimetable';
import * as PL from '@/data/shared/placement';
import { adminRoleNow } from '@/screens/admin/adminRole';
import { COMPUTED_SCOPE, buildGrid, checkGrid, facultyWeek, rulesOf, weekOf, type TT } from './timetableModel';
// Admissions and Exams agents (overall user flow): intake model, counsellor log, exam scheduler and publishing
import { INTAKE_CHAIR_ITEM, PROGRAMMES, SEATS_NOW, defaultProposal, forecastOf, isBehind, type TargetLine } from '@/screens/admin/journeys/admissions/intakeModel';
import { assign, assignmentsNow, decisionOf, forItem, save as saveAssignments } from '@/screens/admin/assign/assignStore';
import { COUNSELLORS, sendPlan } from '@/screens/admin/journeys/admissions/admissionsStore';
import { proposeTarget, targetDef, targetsNow } from '@/screens/admin/targets/targetStore';
import { COHORTS, CYCLES, EXAMS, FACULTY, FULL_CYCLE, ROOMS as EXAM_ROOMS, UNFIT, type Level } from '@/data/admin/examSchedule.sample';
import { DEFAULT_CFG, buildSchedule, statsOf, type SchedCfg } from '@/screens/admin/examScheduler/engine';
import { allPlacements, createDrafts, partOf, publishCycle } from '@/store/examSchedule';
import { afterPublish } from '@/screens/admin/journeys/exams/examJourney';
import { RESEARCH_DEPTS, RESEARCH_RPC } from '@/screens/admin/journeys/ranking/researchData';
import { onResearchApproved } from '@/screens/admin/journeys/ranking/rankingJourney';

/**
 * KAI agents beyond Rubina's five (review 18 Dec 2026, sections 6 and 8): the Timetable and Resource Optimisation
 * Agent (flagship) and the ten agents to prioritise, each run by its primary stakeholder from Agentic Tasks. Every
 * agent follows the same lifecycle as hers (clarify → plan → tools → findings → deliverable → review → approve and
 * assign); figures come from the group data the rest of the app shows.
 */
export type Q = { id: string; q: string; type: 'number' | 'choice'; unit?: string; def: any; options?: string[] };
export type Sec = { h: string; table?: { cols: string[]; rows: (string | number)[][]; num?: number[] }; bullets?: string[]; note?: string };
export type Out = { title: string; summary: string; sections: Sec[]; limitations: string };
export type XAgent = {
  extra: true;
  key: string;
  name: string;
  icon: string;
  /** Primary stakeholder, as in the review's table */
  stakeholder: string;
  /** Persona keys that can run it here */
  roles: string[];
  example: string;
  match: RegExp;
  sources: string[];
  tools: string[];
  questions: Q[];
  plan: string[];
  toolLines: (p: any) => string[];
  findings: (p: any) => string[];
  title: (p: any) => string;
  deliverable: (p: any) => Out;
  assign: (p: any) => [string, string][];
  link: string;
  approveLabel?: string;
  onApprove?: (p: any, t?: any) => void;
  /** Why approval is blocked right now (a failing validation), or null; the approve button stays disabled until fixed */
  blocked?: (p: any) => string | null;
  /** Rendered by its own component instead of the generic deliverable */
  custom?: 'timetable';
};

const n = (x: number) => Math.round(x).toLocaleString('en-IN');
const cr = (x: number) => `₹${x.toFixed(2)} Cr`;
const pct = (x: number, d = 1) => `${x.toFixed(d)}%`;

/* ───────── Timetable and Resource Optimisation (flagship 3) ───────── */
const ROOMS = [
  { campus: 'Bengaluru', rooms: 48, labs: 22, useNow: 81, useAfter: [86, 84, 83] },
  { campus: 'Pune', rooms: 26, labs: 9, useNow: 57, useAfter: [72, 68, 76] },
  { campus: 'School of Design', rooms: 18, labs: 11, useNow: 74, useAfter: [79, 80, 77] },
];
export const TT_OPTIONS = [
  { id: 'A', name: 'Balanced week', clashes: 0, gaps: 41, util: 0, facultyMax: 16, note: 'Even spread Monday to Friday; no student has more than two free periods in a row.' },
  { id: 'B', name: 'Labs in blocks', clashes: 0, gaps: 58, util: 1, facultyMax: 16, note: 'Two-hour lab blocks on Tuesday and Thursday; frees Pune labs for the extra CS section.' },
  { id: 'C', name: 'Mornings first', clashes: 2, gaps: 33, util: 2, facultyMax: 18, note: 'Lectures before 13:00 so afternoons are free for remedial work; 2 elective clashes remain for 31 students.' },
] as const;
const timetable: XAgent = {
  extra: true,
  key: 'timetable',
  name: 'Timetable and Resource Optimisation Agent',
  icon: 'calendar',
  stakeholder: 'Dean, HOD, Registrar',
  roles: ['dean', 'dept', 'vc', 'super'],
  example: 'Generate the timetable for the next semester, considering faculty availability, room capacity, student electives and laboratory requirements.',
  match: /timetable|time table|class schedule|schedule (the )?(classes|semester)/,
  sources: ['Curriculum and credit structure (Academic Council)', 'Academic regulations 2024', 'Faculty availability and leave', 'Faculty workload', 'Rooms, labs and capacities by campus', 'Student elective choices (Even 2027)'],
  tools: ['Regulation checker', 'Contact-hour calculator', 'Faculty load model', 'Room and lab allocator', 'Clash resolver', 'Utilisation optimiser', 'Schedule composer'],
  questions: [
    { id: 'semester', q: 'Which semester?', type: 'choice', options: ['Even 2027 (Jan to May)', 'Odd 2027 (Jul to Nov)'], def: 'Even 2027 (Jan to May)' },
    { id: 'maxLoad', q: 'Most teaching hours a week (Assistant Professor; the workload rule sets 14 h for Associate, 12 h for Professor, 8 h for HOD)', type: 'number', unit: 'h', def: 16 },
    { id: 'labBlocks', q: 'Hold labs in two-hour blocks?', type: 'choice', options: ['Yes', 'No'], def: 'Yes' },
  ],
  plan: ['Read the curriculum, credits and regulations for Even 2027', 'Turn credits into weekly contact hours by section', 'Check faculty availability, leave and the load limit', 'Allocate rooms and labs by capacity and type', 'Resolve student, faculty and room clashes', 'Optimise room and lab use; prepare three alternative schedules'],
  toolLines: (p) => [
    `Regulations: lunch break 13:00 to 14:00; labs ${rulesOf(p).labBlocks ? 'in 2-hour blocks' : 'as single periods'}`,
    `Computed in this prototype: ${COMPUTED_SCOPE}. The school's other sections are sample data (full-scale scheduling needs the backend scheduler)`,
    `Workload limit ${rulesOf(p).maxLoad} h a week for an Assistant Professor (14 h Associate, 12 h Professor, 8 h HOD); no period is given to a teacher it would take over the limit`,
    '92 rooms and 42 labs across 3 campuses; capacities matched to section sizes',
    'Faculty, room, lab and elective clashes checked for sections A and B',
    'Room and lab use by campus: sample estimates (Pune 57% today → up to 76%)',
    'Composed 3 alternative schedules with per-section weeks',
  ],
  findings: (p) => {
    const r = rulesOf(p);
    const c = checkGrid(buildGrid({ option: 'A', seed: 1, locks: [], rules: r }), undefined, r);
    return [
      `Computed for ${COMPUTED_SCOPE}: schedule A has ${c.clashes.length} faculty or room clashes, ${c.short.length} courses short of their hours and ${c.overloaded.length} teachers over the limit${c.ok ? '; every check is met' : '; not validated until these are fixed'}.`,
      'Pune labs are the slack (sample estimate): 57% used today.',
      `Workload limit applied: ${r.maxLoad} h a week for an Assistant Professor; labs ${r.labBlocks ? 'in two-hour blocks' : 'as single periods'}.`,
    ];
  },
  title: (p) => `${String(p.semester ?? 'Even 2027').split(' (')[0]} timetable`,
  deliverable: () => ({
    title: 'Timetable',
    summary: '',
    sections: [
      { h: 'Rooms and labs', table: { cols: ['Campus', 'Rooms', 'Labs', 'Use today', 'A', 'B', 'C'], rows: ROOMS.map((r) => [r.campus, r.rooms, r.labs, `${r.useNow}%`, ...r.useAfter.map((u) => `${u}%`)]), num: [1, 2, 3, 4, 5, 6] } },
    ],
    limitations: 'Elective choices are as submitted by 15 Dec; late changes are re-run with partial regeneration.',
  }),
  assign: () => [
    ['Prof. Lakshmi Rao, Dean of Academics', 'Publish to schools; collect change requests in week 1'],
    ['Dr. Kavitha Iyer, Registrar', 'Room bookings and exam-hall holds for the semester'],
    ['Dr. Suresh Rao, Head of Computing', 'Brief faculty on the Pune lab batches'],
  ],
  link: '/admin/academics/timetable',
  approveLabel: 'Approve and publish',
  custom: 'timetable',
  // An invalid week (a failing check, a teacher over their workload limit included) is never approved or published
  blocked: (p) => {
    const tt0: TT = p.tt ?? { option: 'A', seed: 1, locks: [] };
    const tt: TT = { ...tt0, rules: tt0.rules ?? rulesOf(p) };
    const c = checkGrid((p.tt?.grid as ReturnType<typeof buildGrid>) ?? buildGrid(tt), tt.busy, tt.rules);
    return c.ok ? null : `Not validated, so it cannot be approved or published: ${c.failing.join('. ')}.`;
  },
  // Publishing: faculty and students see their week in their timetable and a KAI home card
  onApprove: (p) => {
    const tt0: TT = p.tt ?? { option: 'A', seed: 1, locks: [] };
    const tt: TT = { ...tt0, rules: tt0.rules ?? rulesOf(p) };
    const grid = (p.tt?.grid as ReturnType<typeof buildGrid>) ?? buildGrid(tt);
    const o = TT_OPTIONS.find((x) => x.id === tt.option)!;
    const who = adminRoleNow();
    publishTimetable({
      semester: String(p.semester ?? 'Even 2027').split(' (')[0],
      option: `${o.id} · ${o.name}`,
      at: Date.now(),
      by: `${who.name}, ${who.level}`,
      studentWeek: weekOf(grid),
      facultyWeek: facultyWeek(grid),
      summary: (() => {
        const c = checkGrid(grid, tt.busy, tt.rules ?? rulesOf(p));
        return `Computed for ${COMPUTED_SCOPE}: ${c.clashes.length} clashes, ${c.short.length} courses short, ${c.overloaded.length} over the workload limit; other sections are sample data`;
      })(),
    });
  },
};

/* ───────── 1 Student early warning and retention ───────── */
const retention: XAgent = {
  extra: true,
  key: 'retention',
  name: 'Student Early Warning and Retention Agent',
  icon: 'student',
  stakeholder: 'VC, Dean, HOD',
  roles: ['vc', 'dean', 'dept', 'super'],
  example: 'Prepare a recovery plan to raise first-year retention to 96%.',
  match: /retention|retain|drop ?out|at-risk|at risk|early warning|disengag/,
  sources: ['Attendance (all courses)', 'Internal marks and results', 'LMS activity', 'Fee dues', 'Counselling and mentoring notes', 'First-year retention by programme'],
  tools: ['Early-warning model', 'Cohort finder', 'Driver analysis', 'Intervention planner', 'Effect tracker'],
  questions: [{ id: 'target', q: 'Retention target', type: 'number', unit: '%', def: 96 }],
  plan: ['Score every student on attendance, marks, LMS activity and dues', 'Find at-risk cohorts by department', 'Find what drives drop-out in each', 'Plan department interventions and mentoring', 'Set up tracking of attendance and retention'],
  toolLines: () => [`Scored 3,905 students; ${GROUP_AT_RISK} at high or medium risk`, 'Cohorts: Computing 38, Engineering 29, Management 24, Design 22, Online 29', 'Drivers: attendance fall (61%), failed papers (24%), fee stress (15%)', 'Interventions: mentoring, remedial sessions, instalment talks, condonation help', 'Weekly effect tracking set up in the cockpit'],
  findings: (p) => [`${GROUP_AT_RISK} students are at risk of not continuing; most show an attendance fall of 8+ points in 4 weeks.`, `Reaching ${p.target ?? 96}% needs about 33 more first-year students to stay into year two.`, 'Mentoring plus remedial sessions recovered 7 in 10 students in last year’s pilot at the School of Design.'],
  title: (p) => `Retention recovery plan · ${p.target ?? 96}%`,
  deliverable: (p) => ({
    title: 'Retention',
    summary: `First-year retention is ${pct(RETENTION_NOW)} against ${p.target ?? 96}%. KAI found ${GROUP_AT_RISK} at-risk students across the group and plans department interventions: each HOD gets their cohort, a faculty mentor holds mentoring and remedial sessions, and each student gets a personalised plan through KAI. The cockpit tracks attendance and retention of supported students.`,
    sections: [
      { h: 'At-risk cohorts by department', table: { cols: ['Department', 'At risk', 'Main driver', 'Intervention', 'Owner'], rows: [['School of Computing', 38, 'Attendance fall in labs', 'Mentoring + Data Structures remedial', 'Dr. Suresh Rao'], ['School of Engineering', 29, 'Failed mid-semester papers', 'Remedial maths, peer tutors', 'HOD Engineering'], ['School of Management', 24, 'Fee stress', 'Instalment talks + mentoring', 'HOD Management'], ['School of Design', 22, 'Studio absences', 'Studio mentors', 'Director, SoD'], ['Ken42 Online', 29, 'No LMS activity 10+ days', 'Re-engagement calls', 'Online success team']], num: [1] } },
      { h: 'The HOD cohort (School of Computing share shown in full)', table: { cols: ['Student', 'Programme', 'Why KAI flagged them', 'Risk'], rows: COHORT.map((m) => [m.name, m.programme, m.reason, m.risk]) } },
      { h: 'What each person does', bullets: ['Vice-Chancellor: owns the target; reviews weekly in the cockpit.', 'Dean and HODs: receive their cohort and interventions; assign faculty mentors.', 'Faculty mentors: hold mentoring and remedial sessions; send each student their plan.', 'Students: get a personalised plan in KAI and tick off steps.', 'Cockpit: tracks attendance of supported students and the retention estimate.'] },
      { h: 'How the outcome is measured', bullets: ['Attendance of supported students against when they were flagged.', 'Students back above 75% attendance.', `First-year retention estimate against ${p.target ?? 96}%, refreshed weekly; final figure at year-two registration.`] },
    ],
    limitations: 'Risk scores are estimates from attendance, marks, LMS and dues; counselling notes are not read.',
  }),
  // Who gets what depends on who approves: the HOD assigns mentors himself; the Dean, VC or Chairman send the cohort to the HOD and fee stress to Finance
  assign: () =>
    adminRoleNow().key === 'dept'
      ? [
          ['Prof. Lakshmi Rao, Dean of Academics', 'Weekly review of the Computing cohort against the retention target'],
          [`${MENTOR}, faculty mentor`, `Mentor ${COHORT.length} flagged students and run their remedial slots`],
        ]
      : [
          ['Dr. Suresh Rao, Head of Computing', `Assign mentors and remedial slots for ${COHORT.length} flagged students`],
          ['Ms. Priya Nair, Finance Head', 'Instalment talks for students in fee stress'],
          ...(adminRoleNow().key === 'dean' ? [] : ([['Prof. Lakshmi Rao, Dean of Academics', 'Department interventions with the HODs; weekly review']] as [string, string][])),
        ],
  link: '/admin/retention?tab=early',
  approveLabel: 'Approve and assign',
  onApprove: (p, t) => {
    markPlan();
    markDepts();
    const me = adminRoleNow().key;
    // Journey 1 on the shared model: if the VC holds the Chairman's retention objective and has not assigned a plan,
    // KAI's plan by school is assigned as is (plan to the Dean, actions to the HODs and offices)
    const obj = retentionObjective();
    if (obj && !retentionPlan() && obj.holder === me) assignDraft(obj, me, kaiPlanFor(obj).map((r) => ({ ...r, due: dueOf(r) })));
    // The same loop as Retention → Early warning: HOD assigns mentors (attendance metric per student, workload check);
    // Dean, VC or Chairman send the HOD and Finance tasks, each with its outcome metric (upgrading the hand-off just sent)
    const sent = (k: string) => (t?.id ? forItem(`ag-${t.id}-${k}`) : undefined);
    approveEarlyWarning(me, 'all', 'Weekly', { hod: sent('dept')?.id, fin: sent('finance')?.id });
    // The Dean's review tracks first-year retention itself
    const dean = sent('dean');
    if (dean && !dean.metric) saveAssignments({ ...assignmentsNow(), [dean.id]: { ...dean, topic: RETENTION_TOPIC, link: '/admin/retention?tab=early', metric: { label: 'First-year retention', unit: '%', baseline: RETENTION_NOW, target: p.target ?? RETENTION_TARGET, current: RETENTION_NOW } } });
    syncRetention();
  },
};

/* ───────── 2 Fee recovery and collections ───────── */
// Same base as the headline (collected of amounts fallen due), then the share of the whole year's fees collected so far
const feeRows = CAMPUS.map((c: any) => [c.full, cr(c.fee.net), pct((c.fee.collected / (c.fee.collected + c.fee.overdue)) * 100), pct((c.fee.collected / c.fee.net) * 100), cr(c.fee.overdue)]);
const fees: XAgent = {
  extra: true,
  key: 'fees',
  name: 'Fee Recovery and Collections Agent',
  icon: 'wallet',
  stakeholder: 'Finance Head',
  roles: ['finance', 'vc', 'super'],
  example: 'Plan how to recover overdue fees and reach 95% collection by 31 March.',
  match: /fee|collection|overdue|dues|recover/,
  sources: ['Fee demand and receipts', 'Ageing of dues', 'Payment gateway and bank reconciliation', 'Scholarships and refunds', 'Student contact history'],
  tools: ['Ageing analyser', 'Payment-risk model', 'Reconciliation matcher', 'Outreach planner', 'Collection forecaster'],
  questions: [{ id: 'target', q: 'Collection target by 31 March', type: 'number', unit: '%', def: 95 }],
  plan: ['Read demand, receipts and ageing by campus', 'Match paid-but-unreconciled payments', 'Score payment risk by student', 'Plan outreach and instalments', 'Forecast collections to 31 March'],
  toolLines: () => [`${cr(OVER90_CR)} overdue beyond 90 days, part of ${cr(FEE.overdue)} overdue; Ken42 University holds 82%`, '₹4.12 Cr paid but not reconciled: removed from follow-up lists', '1,214 students scored; 186 high risk', 'Outreach: personal follow-up for 90+ days, instalments for 186', 'Forecast 93.1% by 31 March without action; 95.4% with the plan'],
  findings: () => ['Collections are 89.0% of amounts due against a 95% target.', 'Reconciling ₹4.12 Cr first stops reminders to students who already paid.', `Personal follow-up on 90+ day dues is the largest lever (up to ${cr(OVER90_CR)}).`],
  title: (p) => `Fee recovery plan · ${p.target ?? 95}% by 31 March`,
  deliverable: (p) => ({
    title: 'Fees',
    summary: `Collections are 89.0% of amounts due. Without action KAI expects 93.1% by 31 March; with this plan ${p.target ?? 95}% is reachable (95.4% expected).`,
    sections: [
      { h: 'By campus', table: { cols: ['Campus', 'Fees for the year', 'Collected of amounts due', 'Year’s fees collected so far', 'Overdue'], rows: feeRows, num: [1, 2, 3, 4] } },
      { h: 'Plan', table: { cols: ['Step', 'Who', 'When', 'Expected'], rows: [['Reconcile ₹4.12 Cr paid-but-unmatched', 'Accounts', 'By 31 Dec', 'No wrong reminders'], ['Personal follow-up on 90+ day dues', 'Registrars', 'Jan', `Up to ${cr(OVER90_CR)}`], ['Instalment plans for 186 high-risk students', 'Finance Head', 'Jan', '₹2.1 Cr'], ['Hall-ticket hold rule after 15 Feb', 'Controller of Examinations', '15 Feb', '₹1.4 Cr']] } },
      { h: 'Forecast to 31 March', table: { cols: ['Scenario', 'Collected', 'Overdue left'], rows: [['No action', '93.1%', cr(11.8)], ['Plan', '95.4%', cr(7.6)]] } },
    ],
    limitations: 'Payment-risk scores use history and dues only; family income is not known.',
  }),
  assign: () => [
    ['Ms. Priya Nair, Finance Head', 'Owns the 95% target; weekly forecast'],
    ['Dr. Kavitha Iyer, Registrar', 'Named follow-up owners for 90+ day dues'],
    ['Dr. Meera Kulkarni, Controller of Examinations', 'Hall-ticket hold rule after 15 Feb for unpaid dues'],
  ],
  link: '/admin/intel/fees?tab=collections',
  // The Finance Head owns the target: her own task carries the outcome (collected against amounts due), so the plan
  // is tracked on the collection rate, not on the task being ticked
  onApprove: (p) => {
    if (forItem('fee-recovery-plan')) return;
    const now = targetDef('collection').now();
    assign(
      {
        itemId: 'fee-recovery-plan',
        title: `Fee recovery plan · ${p.target ?? 95}% by 31 March`,
        area: 'Fees',
        recommend: 'Reconcile ₹4.12 Cr paid-but-unmatched by 31 Dec, personal follow-up on 90+ day dues in January, instalment plans for 186 high-risk students; report the collection rate weekly.',
        link: '/admin/intel/fees?tab=collections',
        topic: `Collections to ${p.target ?? 95}%`,
        metric: { label: 'Collected against amounts due', unit: '%', baseline: Math.round(now * 10) / 10, target: Number(p.target ?? 95), current: Math.round(now * 10) / 10 },
        approved: true,
      },
      'kai',
      'finance',
    );
  },
};

/* ───────── 3 Admissions growth and enrolment planning ───────── */
/** KAI's proposal by programme; a different group target moves the B.Tech CS line (the programme with spare demand) */
const INTAKE_LINES = (target?: number): TargetLine[] => {
  const lines = defaultProposal();
  const d = Number(target ?? 1580) - 1580;
  return d ? lines.map((l) => (l.prog === 'B.Tech Computer Science' ? { ...l, proposed: Math.max(0, l.proposed + d) } : l)) : lines;
};
const adm = ADMISSIONS as any[];
const admissions: XAgent = {
  extra: true,
  key: 'admissions',
  name: 'Admissions Growth and Enrolment Planning Agent',
  icon: 'student',
  stakeholder: 'Admissions Head',
  roles: ['admissions', 'vc', 'super'],
  example: 'Plan how to fill every programme for the 2027 intake and reach 1,580 new students.',
  match: /admission|enrol|intake|applicant|lead|seat/,
  sources: ['Admissions CRM: leads, applications, offers', 'Seats by programme', 'Conversion history', 'Fees and scholarships', 'Competitor intake (published)'],
  tools: ['Funnel analyser', 'Fill forecaster', 'Campaign planner', 'Scholarship optimiser'],
  questions: [
    { id: 'target', q: 'New-student target for 2027', type: 'number', def: 1580 },
    { id: 'scholar', q: 'Scholarship seats you can offer per programme behind', type: 'number', def: 10 },
    { id: 'send', q: 'Send the intake target for approval when you approve the plan?', type: 'choice', options: ['Yes, to the VC and then the Chairman', 'No, plan only'], def: 'Yes, to the VC and then the Chairman' },
  ],
  plan: ['Read the funnel by programme', 'Forecast fill against seats', 'Find programmes at risk', 'Plan offers, counsellor calls and campaigns', 'Propose the intake target by programme with capacity'],
  toolLines: () => [`${n(adm.reduce((s, a) => s + a.applied, 0))} applications, ${n(adm.reduce((s, a) => s + a.offered, 0))} offers, ${n(adm.reduce((s, a) => s + a.accepted, 0))} accepted`, `Forecast on the current pace: ${n(INTAKE_LINES().reduce((s, l) => s + l.forecast, 0))} for ${n(SEATS_NOW)} seats`, `Behind last year: ${PROGRAMMES.filter(isBehind).map((p) => p.prog).join(', ')}`, 'Plan: waiting-list offers, counsellor calls to offer holders, one campaign per programme behind'],
  findings: () => ['MBA (54% fill) and B.Des (46%) are unlikely to meet their targets without action.', 'B.Tech CS is on track (89%) and demand is above its 240 seats: 60 more at Pune fit capacity.'],
  title: (p) => `Enrolment plan · ${n(p.target ?? 1580)} for 2027`,
  deliverable: (p) => ({
    title: 'Admissions',
    summary: `This plan covers the ${PROGRAMMES.length} programmes with 2027 admissions open: ${n(SEATS_NOW)} of the ${n(p.target ?? 1580)} new students in the group target (the other ${n(Math.max(0, Number(p.target ?? 1580) - SEATS_NOW))} are in programmes that keep this year’s intake). Seat fill so far is ${n(adm.reduce((s, a) => s + a.accepted, 0))} of ${n(SEATS_NOW)}; on the current pace KAI forecasts ${n(INTAKE_LINES().reduce((s, l) => s + l.forecast, 0))}. ${PROGRAMMES.filter(isBehind).length} programmes need action now. On approval KAI sends the offers and campaigns, assigns the calls to counsellors${String(p.send ?? 'Yes').startsWith('Yes') ? ' and sends the intake target to the Vice-Chancellor, then the Chairman' : ''}; seat fill is tracked weekly.`,
    sections: [
      { h: `Fill by programme (${PROGRAMMES.length} programmes, ${n(SEATS_NOW)} seats)`, table: { cols: ['Programme', 'Seats', 'Accepted', 'Fill', 'Last year', 'KAI forecast', 'Outlook'], rows: adm.map((a) => [a.prog, a.seats, a.accepted, `${a.fill}%`, `${a.last}%`, forecastOf(a), a.fill < a.last - 15 ? 'At risk' : a.fill < a.last ? 'Behind' : 'On track']), num: [1, 2, 3, 4, 5] } },
      { h: 'Proposed intake target 2027-28', table: { cols: ['Programme', 'Seats 2026', 'Forecast', 'Capacity', 'Proposed'], rows: INTAKE_LINES(p.target).map((l) => [l.prog, l.seats, l.forecast, l.capacity, l.proposed]), num: [1, 2, 3, 4] } },
      { h: 'Actions', bullets: [...PROGRAMMES.filter(isBehind).map((x) => `${x.prog}: offers to the waiting list, calls to ${x.offered - x.accepted} open offer holders (${COUNSELLORS.join(', ')}), ${p.scholar ?? 10} scholarship seats.`), 'Counsellors have no login here: their calls are recorded under the Admissions Head in Enrolment planning.'] },
    ],
    limitations: 'Fill forecasts assume last year’s offer-to-join rate by programme.',
  }),
  assign: () => [['Mr. Ravi Kumar, Head of Admissions', 'Programme campaigns and weekly fill forecast'], ...COUNSELLORS.map((c): [string, string] => [`${c}, Admissions counsellor`, 'Calls to offer holders in the programmes behind'])],
  link: '/admin/intel/admissions?tab=plan',
  approveLabel: 'Approve, send and assign',
  onApprove: (p) => {
    PROGRAMMES.filter(isBehind).forEach((x) => sendPlan(x.prog, { offers: Math.min(x.applied - x.offered, Math.round(Math.max(0, x.seats - forecastOf(x)) / 0.4)), calls: Math.min(x.offered - x.accepted, Math.max(12, Math.round((x.offered - x.accepted) * 0.5))), campaign: 'Campaign planned by KAI', scholarships: Number(p.scholar ?? 10) }));
    const who = adminRoleNow();
    const t = targetsNow().intake;
    if (who.key === 'admissions' && String(p.send ?? 'Yes').startsWith('Yes') && t.status !== 'proposed' && !(t.status === 'withChairman' && decisionOf(INTAKE_CHAIR_ITEM)?.status === 'open')) {
      const lines = INTAKE_LINES(p.target);
      proposeTarget('intake', `${who.name}, Head of Admissions`, Number(p.target ?? 1580), 'From the enrolment planning agent: B.Tech CS demand is above its seats; other programmes stay at this year’s seats.', { lines });
    }
  },
};

/* ───────── 4 Examination scheduling and eligibility ───────── */
const exams: XAgent = {
  extra: true,
  key: 'exams',
  name: 'Examination Scheduling and Eligibility Agent',
  icon: 'exam',
  stakeholder: 'Controller of Examinations',
  roles: ['exams'],
  example: 'Schedule the end-semester exams and prepare the eligibility list.',
  match: /exam|eligib|question paper|invigilat|hall ticket/,
  sources: ['Exam cycles and registrations (Salesforce)', 'Question-paper status', 'Attendance and condonation', 'Seating capacity by campus', 'Invigilator availability'],
  tools: ['Exam scheduler', 'Seat planner', 'Eligibility checker', 'Paper tracker'],
  questions: [
    { id: 'parts', q: 'Which programmes should I schedule?', type: 'choice', options: ['All programmes', 'PG programmes', 'UG programmes'], def: 'All programmes' },
    { id: 'keep', q: 'Keep last cycle’s rules (slots, 2 exams a day at most)?', type: 'choice', options: ['Yes', 'No, physical limits only'], def: 'Yes' },
    { id: 'pgweek', q: 'Hold PG exams in the first week?', type: 'choice', options: ['Yes', 'No'], def: 'Yes' },
    { id: 'gap', q: 'Minimum days between a student’s exams', type: 'number', unit: 'days', def: 1 },
  ],
  plan: [`Pull the ${XF.cycle} cycle from Salesforce`, 'Schedule papers without student clashes', 'Plan seating by hall capacity and invigilation duties', 'Fix the exams that will not fit', 'Check eligibility (attendance, dues)', 'Publish to students after approval'],
  toolLines: (p) => {
    const st = examPlan(p).st;
    // One line per tool, in the order of `tools`
    return [
      `${EXAMS.length} exams across ${COHORTS.length} cohorts: ${st.scheduled} of ${st.inScope} placed, ${st.conflicts} student clashes; ${UNFIT.length} will not fit as asked (${UNFIT.map((u) => `${u.examId} → ${u.fix}`).join('; ')})`,
      `${st.bookings} room bookings in ${EXAM_ROOMS.length} rooms; ${st.duties} invigilation duties from ${FACULTY.length} faculty`,
      `${ctl(XF.toDecide).toLocaleString('en-IN')} students still to decide; ${ctl(XF.condonationBand).toLocaleString('en-IN')} in the condonation band (65–75%)`,
      `${ctl(XF.papersApproved)} of ${ctl(XF.exams)} question papers approved; ${ctl(XF.papersLate)} late by ${XF.daysLate} days`,
    ];
  },
  findings: (p) => {
    const st = examPlan(p).st;
    return [`${st.scheduled} of ${st.inScope} exams have a day, slot, room and invigilator; ${st.backlog} need the fixes KAI suggests.`, `Exam preparation is behind: ${ctl(XF.papersLate)} question papers are not approved, ${XF.daysLate} days late; exams start ${XF.start}.`];
  },
  title: () => 'End-semester exam schedule and eligibility',
  deliverable: (p) => {
    const { st, parts } = examPlan(p);
    return {
      title: 'Exams',
      summary: `A clash-free ${parts.join(' and ')} schedule for ${CYCLES.find((c) => c.id === FULL_CYCLE)!.name}: ${st.scheduled} of ${st.inScope} exams placed, seating and invigilation planned, and the eligibility list drafted. On approval KAI publishes it, so each student sees their date, time, room, seat and hall ticket. Question papers are the risk.`,
      sections: [
        { h: 'Readiness', table: { cols: ['Item', 'Status'], rows: [['Schedule', `${st.scheduled} of ${st.inScope} exams, ${st.conflicts} clashes`], ['Seating', `${st.bookings} room bookings`], ['Invigilation', `${st.duties} duties, one invigilator a room`], ['Will not fit', `${UNFIT.length}: ${UNFIT.map((u) => u.fix).join('; ')}`], ['Eligibility', `${ctl(XF.toDecide).toLocaleString('en-IN')} to decide; ${ctl(XF.condonationBand).toLocaleString('en-IN')} in the condonation band`], ['Question papers', `${ctl(XF.papersApproved)} of ${ctl(XF.exams)} approved; ${ctl(XF.papersLate)} late`]] } },
        { h: 'Actions', bullets: ['Remind 41 paper setters today; escalate those past 12 days to the Dean.', `Publish hall tickets on ${XF.hallTickets}, after condonation decisions.`] },
      ],
      limitations: 'Invigilator leave after 20 Dec is not yet in the system.',
    };
  },
  assign: () => [
    ['Dr. Meera Kulkarni, Controller of Examinations', 'Publish the schedule; chase late papers'],
    ['Prof. Lakshmi Rao, Dean of Academics', 'Late question papers: escalate setters past 12 days'],
  ],
  link: '/admin/exams/cycles',
  approveLabel: 'Approve and publish',
  onApprove: (p) => {
    const parts = examParts(p);
    const free = parts.filter((x) => partOf(FULL_CYCLE, x).state === 'none');
    if (free.length) createDrafts(FULL_CYCLE, free, examCfg(p));
    publishCycle(FULL_CYCLE);
    afterPublish(FULL_CYCLE);
  },
};
const examParts = (p: any): Level[] => (String(p.parts ?? 'All').startsWith('PG') ? ['PG'] : String(p.parts ?? 'All').startsWith('UG') ? ['UG'] : ['PG', 'UG']);
const examCfg = (p: any): SchedCfg => ({ ...DEFAULT_CFG, presets: p.pgweek === 'No' ? [] : ['pgweek'], off: String(p.keep ?? 'Yes').startsWith('No') ? ['slots', 'perroom', 'maxday'] : [] });
/** The schedule KAI would build (or the draft already built, e.g. the Dean's), and its numbers */
function examPlan(p: any) {
  const parts = examParts(p);
  const have = parts.every((x) => partOf(FULL_CYCLE, x).state !== 'none');
  const pl = have ? allPlacements(FULL_CYCLE) : buildSchedule(parts, examCfg(p), allPlacements(FULL_CYCLE));
  return { parts, st: statsOf(pl, parts) };
}

/* ───────── 5 Faculty workload optimisation ───────── */
const workload: XAgent = {
  extra: true,
  key: 'workload',
  name: 'Faculty Workload Optimisation Agent',
  icon: 'users',
  stakeholder: 'Dean, HOD',
  roles: ['dean', 'dept', 'vc'],
  example: 'Balance faculty workload across schools for next semester.',
  match: /workload|teaching load|faculty load|overload/,
  sources: ['Faculty timetable and load', 'Courses and sections', 'Research and admin duties', 'Leave'],
  tools: ['Load calculator', 'Rebalancer', 'Hiring gap finder'],
  questions: [{ id: 'limit', q: 'Teaching-load limit', type: 'number', unit: '%', def: 85 }],
  plan: ['Read load by faculty and school', 'Find overloaded and under-used faculty', 'Move sections within limits', 'Show hiring gaps'],
  toolLines: () => SCHOOLS.map((s: any) => `${s.name}: ${s.loadPct}% load, ${s.faculty} faculty`),
  findings: (p) => SCHOOLS.filter((s: any) => s.loadPct > (p.limit ?? 85)).map((s: any) => `${s.name} is at ${s.loadPct}% load (limit ${p.limit ?? 85}%).`),
  title: () => 'Faculty workload plan · next semester',
  deliverable: (p) => ({
    title: 'Workload',
    summary: `${SCHOOLS.filter((s: any) => s.loadPct > (p.limit ?? 85)).length} schools are over the ${p.limit ?? 85}% load limit. Moving sections and 6 visiting faculty brings every school under it.`,
    sections: [
      { h: 'Load by school', table: { cols: ['School', 'Faculty', 'Load', 'After plan', 'Hiring gap'], rows: SCHOOLS.map((s: any) => [s.name, s.faculty, `${s.loadPct}%`, `${Math.min(s.loadPct, (p.limit ?? 85) - 1)}%`, s.loadPct > (p.limit ?? 85) ? Math.ceil(((s.loadPct - (p.limit ?? 85)) / 100) * s.faculty) : 0]), num: [1, 2, 3, 4] } },
      { h: 'Moves', bullets: ['Computing: 4 elective sections to Engineering faculty with ML research.', 'Online: 6 visiting faculty for the Jan cohort.', 'Law: one section shared with Management for the business law course.'] },
      { h: 'Per teacher: teaching, mentoring, remedial and invigilation (hours a week)', table: { cols: ['Teacher', 'Teaching', 'Mentoring', 'Remedial', 'Invigilation', 'Total / limit'], rows: facultyLoads().map((l) => [l.name, l.teaching, l.mentoring, l.remedial, l.invigilation, `${l.total} / ${l.limit}${l.over ? ` (${l.over} h over)` : ''}`]), num: [1, 2, 3, 4] } },
      { h: 'Reassignments for the HOD to approve', bullets: loadMoves(facultyLoads()).map((m) => `Move ${m.hours} h of ${m.kind.toLowerCase()} from ${facultyLoads().find((l) => l.id === m.from)?.name} to ${facultyLoads().find((l) => l.id === m.to)?.name}: ${m.why}.`).concat(loadMoves(facultyLoads()).length ? [] : ['None: every teacher is within the limit.']) },
      { h: 'Workload rule', bullets: [`${WORKLOAD_RULE}. The timetable agent uses the same rule.`] },
      { h: 'How the outcome is measured', bullets: [`${WORKLOAD_METRIC}: ${overNow().length} now (${overNow().map((l) => `${l.name} by ${l.over} h`).join(', ') || 'none'}), target 0.`, 'The figure moves when the HOD approves the moves and again at each weekly load check.'] },
    ],
    limitations: 'Research and admin hours are as declared in the faculty profile.',
  }),
  assign: () => [['Prof. Lakshmi Rao, Dean of Academics', 'Approve section moves'], ['Dr. Suresh Rao, Head of Computing', 'Move 4 elective sections']],
  link: '/admin/people/faculty',
  get approveLabel() {
    return adminRoleNow().key === 'dept' ? 'Approve the moves' : 'Approve and send to the HOD';
  },
  // The HOD approves before anything changes; invigilation swaps go to the Exam Controller (shared task). Every item
  // the agent sends carries the outcome metric (teachers over the weekly limit, target 0), moved when the HOD approves.
  onApprove: (_p, t) => {
    const me = adminRoleNow().key;
    for (const k of ['dean', 'dept']) {
      const a = t?.id ? forItem(`ag-${t.id}-${k}`) : undefined;
      if (a && !a.metric) saveAssignments({ ...assignmentsNow(), [a.id]: { ...a, topic: 'Faculty workload', link: '/admin/retention?tab=workload', metric: workloadMetric(), data: { ...a.data, journey: 'workload' } } });
    }
    if (me === 'dept') approveMoves(loadMoves(facultyLoads()), me);
  },
};

/* ───────── 7 Programme viability and profitability ───────── */
// Answers: which institutions, the horizon, and how close to break-even counts as at risk
const vbRows = (p: any) =>
  adm
    .filter((a) => !p.scope || p.scope === 'All institutions' || (p.scope === 'Ken42 University' ? a.inst === 'ku' : a.inst === 'sod'))
    .map((a) => {
      const be = Math.round(48 + a.fee * 4);
      const view = a.fill < be ? 'Below break-even' : a.fill < be + (+p.buffer || 0) ? 'At risk' : 'Viable';
      return { ...a, be, view, contribution: ((a.fill - be) / 100) * a.seats * a.fee * 0.01 * 4 };
    });
const vbList = (rs: any[]) => (rs.length ? rs.map((r) => r.prog).join(' and ') : 'none');
const viability: XAgent = {
  extra: true,
  key: 'viability',
  name: 'Programme Viability and Profitability Agent',
  icon: 'chart',
  stakeholder: 'Chairman, VC',
  roles: ['super', 'vc'],
  example: 'Which of our programmes are not viable, and what should we do about them?',
  match: /viab|profitab|loss.making|programme p&l|contribution/,
  sources: ['Fee income by programme', 'Faculty and lab cost', 'Fill and conversion', 'Placement outcomes'],
  tools: ['Programme P&L model', 'Fill forecaster', 'Option evaluator'],
  questions: [
    { id: 'scope', q: 'Which institutions should I review?', type: 'choice', options: ['All institutions', 'Ken42 University', 'School of Design'], def: 'All institutions' },
    { id: 'horizon', q: 'Over what time horizon?', type: 'choice', options: ['This academic year', 'Next three years'], def: 'Next three years' },
    { id: 'buffer', q: 'Flag a programme as at risk when its fill is within this many points of break-even', type: 'number', unit: 'points', def: 5 },
  ],
  plan: ['Build a P&L per programme', 'Forecast fill over the chosen horizon', 'Find programmes below or near break-even', 'Recommend options'],
  toolLines: (p) => [`P&L for ${vbRows(p).length} programmes (${p.scope ?? 'All institutions'})`, `Fill forecast: ${(p.horizon ?? 'Next three years').toLowerCase()}`, 'Break-even fill per programme', 'Options: redesign, merge, re-price, close intake'],
  findings: (p) => {
    const rs = vbRows(p);
    const below = rs.filter((r) => r.view === 'Below break-even');
    const risk = rs.filter((r) => r.view === 'At risk');
    const top = [...rs].sort((a, b) => b.contribution - a.contribution)[0];
    return [
      below.length ? `${vbList(below)} ${below.length > 1 ? 'are' : 'is'} below break-even fill this year.` : 'No programme in scope is below break-even fill.',
      ...(risk.length ? [`${vbList(risk)} ${risk.length > 1 ? 'are' : 'is'} within ${p.buffer ?? 5} points of break-even.`] : []),
      ...(top ? [`${top.prog} makes the largest contribution in scope.`] : []),
    ];
  },
  title: (p) => `Programme viability review · ${p.scope ?? 'All institutions'}`,
  deliverable: (p) => {
    const rs = vbRows(p);
    const below = rs.filter((r) => r.view === 'Below break-even');
    const risk = rs.filter((r) => r.view === 'At risk');
    return {
      title: 'Viability',
      summary: `${below.length} of ${rs.length} programmes in ${p.scope ?? 'All institutions'} are below break-even fill${risk.length ? ` and ${risk.length} more ${risk.length > 1 ? 'are' : 'is'} within ${p.buffer ?? 5} points of it` : ''}. ${below.length ? 'KAI recommends redesign and re-pricing over closing intake' : 'No action on intake is needed'}, reviewed over ${(p.horizon ?? 'Next three years').toLowerCase()}.`,
      sections: [
        { h: 'Contribution by programme', table: { cols: ['Programme', 'Fill', 'Fee (₹ lakh/yr)', 'Break-even fill', 'Contribution', 'View'], rows: rs.map((a) => [a.prog, `${a.fill}%`, a.fee, `${a.be}%`, cr(a.contribution), a.view]), num: [1, 2, 3, 4] } },
        { h: 'Options', bullets: [...(rs.some((r) => r.prog === 'MBA' && r.view !== 'Viable') ? ['MBA: analytics specialisation and employer-sponsored seats; review again in Aug 2027.'] : []), ...(rs.some((r) => r.prog === 'B.Des' && r.view !== 'Viable') ? ['B.Des: portfolio-led admission and two industry studios.'] : []), ...(risk.length ? [`${vbList(risk)}: watch fill each admissions cycle; re-price if it falls below break-even.`] : []), 'No intake closures recommended this year.'] },
      ],
      limitations: 'Shared costs are spread by student numbers.',
    };
  },
  assign: () => [['Prof. Anil Deshpande, Vice-Chancellor', 'Programme redesigns to the Academic Council'], ['Ms. Priya Nair, Finance Head', 'Track contribution quarterly']],
  link: '/admin/intel/admissions?tab=programmes',
};

/* ───────── 8 Placement readiness and career (Placement Head; section G) ───────── */
// One source with the Placement Head's screens and the student's Placements (src/data/shared/placement.ts)
const plPicks = (p: any) =>
  PL.kaiPicks()
    .filter((s) => (p.rule === 'Below 55 only' ? PL.readinessOf(s) < PL.COACH_BELOW : true))
    .slice(0, Math.max(1, +(p.max ?? 12)));
const placement: XAgent = {
  extra: true,
  key: 'placement',
  name: 'Placement Readiness and Career Agent',
  icon: 'briefcase',
  stakeholder: 'Placement Head, Student',
  roles: ['placement', 'dean', 'vc', 'super'],
  example: 'Get the final-year batch ready for January to March placement drives.',
  match: /placement|career|recruit|employab|job/,
  sources: ['Placement records and offers', 'Readiness: aptitude, CGPA, résumé, mock interviews, internships', 'Faculty mentors'],
  tools: ['Readiness scorer', 'Skill-gap finder', 'Coaching planner', 'Career plan builder'],
  questions: [
    { id: 'target', q: 'Placement goal', type: 'number', unit: '%', def: PL.PLACEMENT_GOAL },
    { id: 'rule', q: 'Who should be coached first?', type: 'choice', options: ['Below 55, and anyone with an interview soon and a weak mock score', 'Below 55 only'], def: 'Below 55, and anyone with an interview soon and a weak mock score' },
    { id: 'max', q: 'Most students to coach in this round', type: 'number', def: 12 },
  ],
  plan: ['Score readiness of every final-year student', 'Group readiness by programme and find the weakest part per student', 'Pick students to coach and route each to their mentor', 'Give each student a career and preparation plan', 'Track placed share in the cockpit'],
  toolLines: (p) => {
    const t = PL.totals();
    return [
      `Scored ${PL.FINAL_YEAR} final-year students; ${t.placed} placed (${t.pct}%), average readiness ${t.avg}`,
      `${t.ready} ready, ${t.nearly} nearly ready, ${t.coach} below ${PL.COACH_BELOW} among the unplaced`,
      `${plPicks(p).length} students picked for coaching; tasks go to their mentors`,
      `${t.need} more placements needed for ${p.target ?? PL.PLACEMENT_GOAL}%; each picked student gets a preparation plan for their weakest part`,
      'Placed share will be reported to the Vice-Chancellor and shown in Decisions in motion',
    ];
  },
  findings: (p) => {
    const t = PL.totals();
    const worst = PL.programmeRows().sort((a, b) => a.pct - b.pct).slice(0, 2);
    return [`${t.pct}% placed so far against ${p.target ?? PL.PLACEMENT_GOAL}%; most drives run January to March.`, `${worst.map((r) => `${r.p.short} (${r.pct}%)`).join(' and ')} hold the largest gaps.`, `${t.coach} unplaced students are below readiness ${PL.COACH_BELOW}.`];
  },
  title: (p) => `Placement readiness plan · ${p.target ?? PL.PLACEMENT_GOAL}%`,
  deliverable: (p) => {
    const t = PL.totals();
    const picks = plPicks(p);
    const goal = +(p.target ?? PL.PLACEMENT_GOAL);
    const need = Math.max(0, Math.ceil((PL.FINAL_YEAR * goal) / 100) - t.placed);
    const where: Record<string, string> = { faculty: 'Dr. Mallika K (faculty mentor)', dept: 'HOD, School of Computing, to the mentor', dean: 'Dean of Academics, to the school’s mentor' };
    return {
      title: 'Placement',
      summary: `${t.placed} of ${PL.FINAL_YEAR} final-year students (${t.pct}%) are placed against ${goal}%; ${need} more are needed. KAI scored every student’s readiness, picked ${picks.length} to coach first and planned each one’s preparation. On approval each mentor gets a coaching task, students get a prep plan, and the placed share is tracked in the Chairman’s Decisions in motion.`,
      sections: [
        { h: 'Readiness by programme', table: { cols: ['Programme', 'Final year', 'Placed', 'Average readiness', 'Not placed, ready', 'Need coaching'], rows: PL.programmeRows().map((r) => [r.p.short, r.p.finalYear, `${r.placed} (${r.pct}%)`, r.avg, r.ready, r.coach]), num: [1, 3, 4, 5] } },
        { h: 'Coaching plan', table: { cols: ['Student', 'Programme', 'Readiness', 'Weakest part', 'Task goes to'], rows: picks.map((s) => [s.name, PL.programmeById(s.programme).short, PL.readinessOf(s), PL.gapOf(s), where[s.mentorHolder]]), num: [2] }, note: picks.length ? undefined : 'Everyone KAI would pick is already being coached.' },
        { h: 'How the outcome is tracked', bullets: [`Final-year placed share against ${goal}%, from offers in placement records.`, 'Readiness of coached students as mentors log sessions.', 'The Placement Head reports up from Home; the Vice-Chancellor and Chairman see it in Decisions in motion.'] },
      ],
      limitations: 'Off-campus offers are under-reported until students upload proof. Expected offers come from employer briefs and last year.',
    };
  },
  assign: () => [
    ['Faculty mentors (coaching tasks, through the HOD or Dean where the mentor has no login)', 'Coach the students picked; log each session'],
    ['Prof. Lakshmi Rao, Dean of Academics', 'Timetable slots for January prep sprints'],
  ],
  link: '/admin/placement/readiness',
  approveLabel: 'Approve and assign coaching',
  onApprove: (p) => {
    const by = adminRoleNow().key;
    PL.ensureProgramme(by);
    PL.coach(plPicks(p).map((s) => s.id), by, 'From the Placement Readiness agent plan. Log each coaching session on this task.');
    PL.markAgentApproved();
  },
};

/* ───────── 9 Research productivity (Dean of Research; journey 3, section G) ───────── */
const R = INSTX.ku.research;
const research: XAgent = {
  extra: true,
  key: 'research',
  name: 'Research Productivity Agent',
  icon: 'book',
  stakeholder: 'Dean of Research',
  roles: ['research', 'vc', 'dean', 'super'],
  example: 'How do we raise research output and grants next year?',
  match: /research|publication|grant|patent|scopus|citation/,
  sources: ['Publications (Scopus, linked)', 'Grants and projects', 'Patents', 'Faculty PhD and profiles', 'NIRF research parameter'],
  tools: ['Output analyser', 'NIRF gap calculator', 'Author-ID linker', 'Grant matcher', 'Incentive planner', 'Task planner'],
  questions: [
    { id: 'target', q: 'Publications target next year', type: 'number', def: 300 },
    { id: 'ceiling', q: 'Incentive budget ceiling', type: 'number', unit: '₹ Cr', def: 0.85 },
    { id: 'focus', q: 'Which departments should KAI start with?', type: 'choice', options: ['Departments furthest behind', 'Every department equally'], def: 'Departments furthest behind' },
  ],
  plan: ['Read output by department and faculty', 'Link unlinked papers to author IDs', 'Measure the gap on NIRF research (RPC)', 'Match open grant calls', 'Plan incentives within the ceiling', 'Assign tasks to faculty and departments'],
  toolLines: () => [`${R.pubs} publications (${R.pubsPrev} last year); ${R.pubs - R.linked} not linked to author IDs`, `NIRF research ${RESEARCH_RPC.today} of 30; KAI target ${RESEARCH_RPC.target}`, 'Linked papers raise the NIRF RPC score', '14 open grant calls match faculty profiles', 'Incentive scheme modelled', 'Tasks drafted for faculty and departments'],
  findings: (p) => [`${R.pubs - R.linked} papers are not linked to author IDs; linking them is the quickest NIRF gain (+0.9).`, `${RESEARCH_DEPTS.filter((d) => d.pubs / d.faculty < 0.8).length} departments publish under 0.8 papers per faculty member; ${p.focus === 'Every department equally' ? 'every department gets the same push' : 'KAI starts with them'}.`, `Grants ₹${R.grants} Cr (₹${R.grantsPrev} Cr last year).`],
  title: (p) => `Research plan · ${p.target ?? 300} publications`,
  deliverable: (p) => {
    const target = p.target ?? 300;
    const k = target / R.pubs;
    return {
      title: 'Research',
      summary: `Output is ${R.pubs} publications and ₹${R.grants} Cr in grants; NIRF research and professional practice is ${RESEARCH_RPC.today} of 30. Reaching ${target} needs ${target - R.pubs} more papers a year, mostly from the departments furthest behind, and linking ${R.pubs - R.linked} papers now. Incentive within ₹${(p.ceiling ?? 0.85).toFixed(2)} Cr.`,
      sections: [
        { h: 'By department', table: { cols: ['Department', 'Faculty', 'Publications', 'Per faculty', 'Not linked', 'Target'], rows: RESEARCH_DEPTS.map((d) => [d.name, d.faculty, d.pubs, (d.pubs / d.faculty).toFixed(2), d.unlinked, Math.round(d.pubs * k)]), num: [1, 2, 3, 4, 5] } },
        { h: 'Plan', bullets: [`Link ${R.pubs - R.linked} papers to author IDs by 8 Jan (tasks to faculty and HODs).`, 'Apply to 14 matching grant calls.', `Publication incentive from April (₹${(p.ceiling ?? 0.85).toFixed(2)} Cr, needs the Vice-Chancellor's approval).`] },
        { h: 'Tracking', bullets: ['Each task has a paper count; progress rolls up to the research plan, the NIRF programme and the Chairman’s cockpit.'] },
      ],
      limitations: 'Citations are from Scopus only. Figures are sample data for Ken42 University.',
    };
  },
  assign: () => [['Prof. Farhan Qureshi, Dean of Research', 'Research plan: tasks to faculty and departments, grant applications'], ['Faculty and HODs (School of Computing, Engineering)', 'Link papers to author IDs; papers submitted against department targets']],
  link: '/admin/research/progress',
  approveLabel: 'Approve and assign',
  onApprove: (p) => {
    onResearchApproved(p, R.pubs, R.pubs - R.linked);
  },
};

export const EXTRA_AGENTS: XAgent[] = [timetable, retention, fees, admissions, exams, workload, viability, placement, research];
export const EXTRA: Record<string, XAgent> = Object.fromEntries(EXTRA_AGENTS.map((a) => [a.key, a]));

/** Rubina's agents and who runs them here */
const RUBINA_ROLES: Record<string, string[]> = { budget: ['super'], ranking: ['super', 'vc'], growth: ['super', 'vc'], capacity: ['super', 'vc', 'dean'], board: ['super'] };
const can = (kind: string, role: string) => (EXTRA[kind] ? EXTRA[kind].roles : RUBINA_ROLES[kind] ?? []).includes(role);

/** Which agent a request goes to, for this person (Rubina's rules for hers, then the rest) */
export function classify(text: string, role: string): string {
  const t = text.toLowerCase();
  const pick = (k: string) => (can(k, role) ? k : null);
  if (/governing|board (update|report|pack)|board-ready|board report/.test(t)) return pick('board') ?? 'analysis';
  if (/budget/.test(t) && !/department.*exceed/.test(t)) return pick('budget') ?? 'analysis';
  if (/nirf|naac|nba|\bqs\b|\bthe\b ranking|times higher|rank|accredit/.test(t) && !/evidence plan/.test(t)) return pick('ranking') ?? 'analysis';
  if (EXTRA.timetable.match.test(t)) return pick('timetable') ?? 'analysis';
  if (/launch|new (academic )?programme|new (b\.?tech|m\.?tech|mba|msc|bsc|degree)|feasibility|programme expansion|growth plan|expansion/.test(t)) return pick('growth') ?? 'analysis';
  if (/infrastructure|capacity|campus(es)? support|underutil/.test(t)) return pick('capacity') ?? 'analysis';
  for (const a of EXTRA_AGENTS) if (a.key !== 'timetable' && a.match.test(t) && can(a.key, role)) return a.key;
  return 'analysis';
}

/** Ranking: which framework the request names */
export function parseExtra(kind: string, text: string) {
  if (kind !== 'ranking') return {};
  const t = text.toLowerCase();
  const fw = /naac/.test(t) ? 'NAAC' : /\bnba\b/.test(t) ? 'NBA' : /\bqs\b/.test(t) ? 'QS' : /times higher|\bthe\b (world )?ranking/.test(t) ? 'THE' : 'NIRF';
  return { framework: fw };
}

/** The review's table of agents, with Rubina's and the flagship ones first */
export const CATALOGUE: { group: string; items: { kind: string; name: string; stakeholder: string; example: string; where?: string }[] }[] = [
  {
    group: 'Flagship agents',
    items: [
      { kind: 'budget', name: 'Institutional Budget Creation Agent', stakeholder: 'Chairman, Finance Head', example: 'Create the FY 2027–28 institutional budget. Assume a 15% increase in student intake, a 7% faculty salary increment, two new programmes and no reduction in research investment.' },
      { kind: 'ranking', name: 'Institutional Ranking and Accreditation Agent', stakeholder: 'Chairman, VC', example: 'Develop a strategy to improve our NIRF ranking from 18 to 10 over the next two years.' },
      { kind: 'timetable', name: timetable.name, stakeholder: timetable.stakeholder, example: timetable.example },
    ],
  },
  {
    group: 'Agents by priority',
    items: [
      { kind: 'retention', name: retention.name, stakeholder: retention.stakeholder, example: retention.example },
      { kind: 'fees', name: fees.name, stakeholder: fees.stakeholder, example: fees.example },
      { kind: 'admissions', name: admissions.name, stakeholder: admissions.stakeholder, example: admissions.example },
      { kind: 'exams', name: exams.name, stakeholder: exams.stakeholder, example: exams.example },
      { kind: 'workload', name: workload.name, stakeholder: workload.stakeholder, example: workload.example },
      { kind: 'learning', name: 'Student Personalised Learning Agent', stakeholder: 'Student, Faculty', example: '', where: 'Runs in the faculty and student portals: mentors send each student a personalised plan, students work through it in KAI.' },
      { kind: 'viability', name: viability.name, stakeholder: viability.stakeholder, example: viability.example },
      { kind: 'placement', name: placement.name, stakeholder: placement.stakeholder, example: placement.example },
      { kind: 'research', name: research.name, stakeholder: research.stakeholder, example: research.example },
      { kind: 'board', name: 'Board Reporting and Strategic Planning Agent', stakeholder: 'Chairman', example: 'Prepare a governing board update for December, covering growth, finances, academic outcomes, rankings and the top strategic decisions.' },
    ],
  },
  {
    group: 'More',
    items: [
      { kind: 'growth', name: 'New Programme Feasibility Agent', stakeholder: 'Chairman, VC', example: 'Evaluate whether we should launch three new academic programmes.' },
      { kind: 'capacity', name: 'Resource and Infrastructure Optimisation Agent', stakeholder: 'Chairman, VC, Dean', example: 'Can our campuses support a 20% intake increase without new infrastructure?' },
    ],
  },
];
export const canRun = can;
export const examplesFor = (role: string) => CATALOGUE.flatMap((g) => g.items).filter((i) => i.example && can(i.kind, role)).map((i) => i.example).slice(0, 6);
export const canUseAgents = (role: string) => CATALOGUE.some((g) => g.items.some((i) => can(i.kind, role)));
