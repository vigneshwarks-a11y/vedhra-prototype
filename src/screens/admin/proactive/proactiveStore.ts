import { useSyncExternalStore } from 'react';
import type { Category } from '@/data/admin/brief.sample';
import { DEPTS, HEADS, LINES, SPEND_ALERTS } from '@/data/admin/budget.sample';
import { budgetNow } from '@/screens/admin/intel/budget/budgetStore';
import { riskRowsNow } from '@/store/atRisk';
import { COACH_BELOW, kaiPicks, placementNow, totals as placementTotals } from '@/data/shared/placement';
import { groupCollections, nirfKu, seatFill } from './metrics';
import { ADMISSIONS, CAMPUS, HISTORY, INSTX } from '@/data/admin/group.sample';
import { incomeOf } from '@/data/admin/groupFinance';
import { AGEING, FEE, ROLE_K } from '@/data/admin/intel.sample';
import { EXAM_FACTS as XF, ctl } from '@/data/admin/examFacts';
import { COHORT, GROUP_AT_RISK, MENTOR, journeyNow, outcomeOf } from '@/data/shared/retentionJourney';
import { assignmentsNow, holderIsMe, person, shortName, type Assignment } from '@/screens/admin/assign/assignStore';
import { targetDef, targetsNow } from '@/screens/admin/targets/targetStore';
import { gatewayFailing, systemsVersion, unmatchedNow } from '@/screens/admin/systems/systemsStore';

/**
 * Make Vedhra proactive (review, 18 Dec 2026): KAI watches the app's own figures and raises an alert without anyone
 * asking. Each alert names the evidence, the predicted impact, the recommended action and who is responsible, and
 * climbs an escalation ladder (responsible → the next person up → the Chairman) while no one acts. Acknowledging it or
 * making it a task stops the climb. The seven situations are worked out from the same data the modules show.
 * What people did is saved in this browser (prototype).
 */
export type Level = {
  /** Persona key ('finance'), department ('dept:ece') or a leader without a login ('ext:onl') */
  key: string;
  /** "Ms. Priya Nair, Finance Head" */
  name: string;
  /** "the Finance Head" */
  role: string;
  /** Days without action before it reaches this level */
  after: number;
};
/** What the one primary button on a Home insight does for a persona: assign it (a shared task) or open a screen */
export type InsightAct = { label: string; /** holders the task goes to (yourself: a task under With me) */ to?: string[]; /** or open this screen */ go?: string };
export type ProactiveAlert = {
  id: string;
  kind: number;
  kindLabel: string;
  /** One-line fact for the Home card (section F: evidence with its source) */
  fact: string;
  /** Where the fact comes from: "Fees and Collections · ERP ledger" */
  source: string;
  /** Personas who see it on Home from the start without being on the ladder (e.g. Finance for a department overspend) */
  watchers?: string[];
  /** The primary button per persona key; '*' for everyone else. Default: responsible makes a task, others ask the responsible person */
  acts?: Record<string, InsightAct>;
  /** Home cards ("For you today") this alert stands behind: they show as this insight */
  cards?: string[];
  area: string;
  /** Brief category, for the Chairman's priority order */
  cat: Category;
  title: string;
  evidence: { label: string; value: string }[];
  impact: string;
  action: string;
  /** Who a task goes to by default (persona key, department or 'ext:onl') */
  holder: string;
  link: string;
  linkLabel: string;
  raisedAt: number;
  ladder: Level[];
  /** Someone acted on it outside the alert (e.g. the HOD gave the cohort to a mentor): escalation stops then */
  actedAt?: number;
  actedLabel?: string;
  /** The underlying data no longer shows the problem: the alert closes with this line */
  resolved?: string;
};

/**
 * LMS and login signals by school (SAMPLE): students still above 75% attendance with no LMS login in 14 days or two or
 * more late or missing submissions. Totals match KAI's risk driver "Low engagement with KAI and LMS" (96).
 */
export const LMS_SIGNALS = [
  { school: 'School of Computing', dept: 'dept:cse', students: 31, noLogin: 19, lateWork: 23 },
  { school: 'School of Engineering', dept: 'dept:ece', students: 24, noLogin: 15, lateWork: 17 },
  { school: 'School of Business', dept: 'dept:mgmt', students: 17, noLogin: 10, lateWork: 12 },
  { school: 'School of Law', dept: 'dept:law', students: 8, noLogin: 5, lateWork: 6 },
  { school: 'School of Arts', dept: 'dept:psy', students: 16, noLogin: 9, lateWork: 13 },
];

const DAY = 86400000;
const LOADED = Date.now();
/** Raised this many days ago (plus two hours, so "1 day ago" reads right all day) */
const ago = (d: number) => LOADED - d * DAY - 2 * 3600000;
const nf = (n: number) => new Intl.NumberFormat('en-IN').format(Math.round(n));
const cr = (x: number) => `₹${x.toFixed(2)} Cr`;
/** ₹ Cr amount: lakh below ₹1 Cr */
const money = (x: number) => (Math.abs(x) >= 1 ? cr(x) : `₹${Math.round(x * 100)} lakh`);
const pct = (x: number) => `${x.toFixed(1)}%`;
const sum = <T,>(xs: T[], f: (x: T) => number) => xs.reduce((a, x) => a + f(x), 0);
const daysTo = (iso: string) => Math.max(0, Math.ceil((new Date(`${iso}T00:00:00`).getTime() - Date.now()) / DAY));
/* eslint-disable @typescript-eslint/no-explicit-any */
const C = CAMPUS as any[];
const X = INSTX as any;

const lv = (key: string, after: number): Level => {
  const r = person(key);
  return { key, after, name: r ? `${r.name}, ${r.level}` : key, role: r ? (key === 'dept' ? 'the HOD' : `the ${r.level}`) : key };
};

function build(): ProactiveAlert[] {
  const out: ProactiveAlert[] = [];

  // 1 · Fees: collected against amounts due (the approved target) and the quarter's trend
  {
    const now = targetDef('collection').now();
    const target = targetsNow().collection.value;
    const collected = sum(C, (c) => c.fee.collected);
    const due = collected + sum(C, (c) => c.fee.overdue);
    const short = (target / 100) * due - collected;
    const over90 = AGEING.filter((a) => /^(91|180)/.test(a.band));
    const q = HISTORY.collectionRate as number[];
    const more = (FEE.gross - FEE.adj - FEE.collected) * (0.76 - 0.55);
    out.push({
      id: 'fees-quarter',
      kind: 1,
      kindLabel: 'Fee collections',
      fact: `${groupCollections().label} of amounts due collected against a ${target}% target; ${groupCollections().overdueLabel} overdue, mostly ${groupCollections().topInst}`,
      source: 'Fees and Collections · ERP ledger',
      watchers: ['super'],
      cards: ['ch-collect'],
      acts: { finance: { label: 'Start the 90-day follow-up', to: ['finance'] } },
      area: 'Fees',
      cat: 'fees',
      title: `Fee collections are likely to miss the ${target}% target this quarter`,
      evidence: [
        { label: 'Collected against amounts due', value: `${pct(now)} (target ${target}%)` },
        { label: 'Collected so far', value: `${cr(collected)} of ${cr(due)} fallen due` },
        { label: 'Last three quarters', value: `${q.slice(-3).map((x) => pct(x)).join(', ')}: falling` },
        { label: 'Overdue more than 90 days', value: `${cr(sum(over90, (a) => a.amount))} · ${nf(sum(over90, (a) => a.students))} students` },
      ],
      impact: `The quarter closes on 31 Dec (${daysTo('2026-12-31')} days) at about ${pct(now)}: ${cr(short)} short of ${target}%. Hall-ticket holds in January will rise.`,
      action: `Start the 90-day follow-up this week and offer instalment plans to high-risk students. KAI’s plan can collect ${cr(more)} more by 31 March.`,
      holder: 'finance',
      link: '/admin/intel/fees?tab=collections',
      linkLabel: 'Fees and Collections',
      raisedAt: ago(3),
      ladder: [lv('finance', 0), lv('vc', 2), lv('super', 6)],
    });
  }

  // 2 · Admissions: a programme behind last year's seat fill (same rule as the Admissions page)
  {
    const rows = (ADMISSIONS as any[]).filter((p) => p.inst === 'ku' && p.accepted / p.seats < (p.last / 100) * 0.75);
    const p = rows.sort((a, b) => a.fill - b.fill)[0] ?? (ADMISSIONS as any[]).find((x) => x.prog === 'MBA');
    const need = Math.ceil((p.last / 100) * p.seats) - p.accepted;
    const acc = p.accepted / p.offered;
    const empty = p.seats - p.accepted;
    out.push({
      id: `intake-${p.prog.toLowerCase().replace(/[^a-z]+/g, '-')}`,
      kind: 2,
      kindLabel: 'Enrolment',
      fact: `${p.prog}: ${nf(p.accepted)} of ${nf(p.seats)} seats filled (${pct(p.fill)}) against ${p.last}% at this time last year; ${seatFill().label} of seats filled across Ken42 University and School of Design programmes`,
      source: 'Admissions · Salesforce funnel',
      watchers: ['vc'],
      cards: ['vc-adm', 'adm-seats'],
      acts: { admissions: { label: 'Plan the webinar and calls', to: ['admissions'] } },
      area: 'Admissions',
      cat: 'student',
      title: `${p.prog} is unlikely to meet its enrolment target`,
      evidence: [
        { label: 'Seats filled', value: `${nf(p.accepted)} of ${nf(p.seats)} (${pct(p.fill)})` },
        { label: 'Same time last year', value: `${p.last}% filled` },
        { label: 'Offers accepted', value: `${nf(p.accepted)} of ${nf(p.offered)} (${pct(acc * 100)})` },
        { label: 'Applications', value: nf(p.applied) },
      ],
      impact: `${nf(need)} more students must accept to match last year. At today’s acceptance rate that needs about ${nf(need / acc)} more offers. Each empty seat is ₹${p.fee} lakh a year in fees: up to ${money((empty * p.fee) / 100)} a year if ${nf(empty)} seats stay empty.`,
      action: `Run a scholarship webinar for ${p.prog} offer holders this week and have counsellors call everyone who has not accepted.`,
      holder: 'admissions',
      link: '/admin/intel/admissions?tab=programmes',
      linkLabel: 'Admissions · Seats by programme',
      raisedAt: ago(0),
      ladder: [lv('admissions', 0), lv('vc', 3), lv('super', 7)],
    });
  }

  // 3 · Student success: the HOD's B.Tech CS students on KAI's early-warning list
  {
    // Live: the at-risk store (intervention status) and the journey (sessions, plans) move the evidence and impact
    const live = outcomeOf(journeyNow()).rows;
    const risk = riskRowsNow();
    const cs = COHORT.filter((m) => m.programme.startsWith('B.Tech CS')).map((m) => {
      const r = risk.find((x) => x.id === m.id);
      const o = live.find((x) => x.id === m.id);
      return { ...m, now: o?.now ?? m.attendance, status: r?.status ?? 'Unassigned' };
    });
    const open = cs.filter((m) => m.status !== 'Resolved');
    const below = open.filter((m) => m.now < 75);
    const fixed = cs.length - open.length;
    const j = journeyNow();
    const handed = risk.filter((r) => cs.some((m) => m.id === r.id) && r.status !== 'Unassigned').flatMap((r) => r.history.filter((h) => h.what === 'Assigned').map((h) => h.at));
    const actedAt = [j.facultyAt, ...handed].filter((x): x is number => !!x).sort((a, b) => a - b)[0];
    out.push({
      id: 'cohort-btech-cs',
      kind: 3,
      kindLabel: 'Student disengagement',
      fact: `${below.length} of ${cs.length} B.Tech CS students on KAI’s list are below 75% attendance${fixed ? `; ${fixed} resolved by their mentor` : '; 2 have late or missed work'}`,
      source: 'Attendance and LMS · early-warning list',
      acts: { dept: { label: 'Assign a mentor', go: '/admin/intel/academic?tab=risk' } },
      area: 'Academic',
      cat: 'student',
      title: 'B.Tech Computer Science students are showing early signs of disengagement',
      evidence: [
        ...cs.map((m) => ({ label: `${m.name} · ${m.programme.replace('B.Tech CS · ', '')}`, value: m.status === 'Resolved' ? `Resolved · attendance ${m.now}%` : m.now !== m.attendance ? `${m.reason} · now ${m.now}%` : m.reason })),
        { label: 'Early-warning list, all institutions', value: `${nf(GROUP_AT_RISK)} students` },
      ],
      impact: below.length
        ? `${below.length} of ${cs.length} are below the 75% attendance needed to sit the end-semester exams; hall tickets are issued on 15 Jan. Students who drift like this are the ones who do not return for the next year.`
        : open.length
          ? `None of the ${cs.length} is below 75% now; ${open.length} still being supported. KAI keeps watching attendance until hall tickets on 15 Jan.`
          : `All ${cs.length} interventions are resolved by their mentor. KAI keeps watching attendance until hall tickets on 15 Jan.`,
      action: `Give these students to a faculty mentor this week (KAI suggests ${MENTOR}), book remedial sessions and send each a personal plan.`,
      holder: 'dept:cse',
      link: '/admin/intel/academic?tab=risk',
      linkLabel: 'Academic · Students at risk',
      raisedAt: ago(1),
      ladder: [lv('dept', 0), lv('dean', 3), lv('vc', 7)],
      actedAt,
      actedLabel: `Students given to ${MENTOR}`,
      resolved: open.length === 0 ? `All ${cs.length} students resolved by their mentor` : undefined,
    });
  }

  // 4 · Budget: a whole department (not one head) likely to exceed its annual budget. KAI forecasts every Ken42
  // University department to 31 March: each line follows its head's group forecast (HEADS), scaled by how fast the
  // department is spending that line compared with the head as a whole (8 of 12 months gone).
  {
    const H = new Map(HEADS.map((h) => [h.head, h]));
    const rows = DEPTS.filter((d) => d.instId === 'ku').map((d) => {
      const ls = LINES.filter((l) => l.deptId === d.id);
      const budget = sum(ls, (l) => l.approved26);
      // Spend recorded in Budgeting: payments Finance held after KAI's spend alerts come off this year's spend
      const held = SPEND_ALERTS.filter((x) => x.deptId === d.id && budgetNow().alerts[x.id]?.state === 'held');
      const back = sum(held, (x) => x.atRisk);
      const heldAt = held.map((x) => budgetNow().alerts[x.id]!.at).sort((a, b) => a - b)[0];
      const spent = sum(ls, (l) => l.actual26) - back;
      const year =
        sum(ls, (l) => {
          const h = H.get(l.head)!;
          return l.approved26 * (h.forecast / h.budget) * (l.actual26 / l.approved26 / (h.spent / h.budget));
        }) - back;
      return { d, ls, budget, spent, year, back, heldAt };
    });
    const over = rows.filter((r) => r.year > r.budget).sort((a, b) => b.year / b.budget - a.year / a.budget);
    // Which department the alert is about is fixed by the ledger forecast before any held payment (a stable alert)
    const raw = (r: (typeof rows)[number]) => (r.year + r.back) / r.budget;
    const w = [...rows].sort((a, b) => raw(b) - raw(a))[0];
    const spare = rows.filter((r) => r.d.academic && r.year < r.budget).sort((a, b) => b.budget - b.year - (a.budget - a.year))[0];
    const top = [...w.ls].sort((a, b) => b.actual26 / b.approved26 - a.actual26 / a.approved26)[0];
    const hod = `the Head of ${w.d.name}`;
    out.push({
      id: `budget-${w.d.id}`,
      kind: 4,
      kindLabel: 'Department budget',
      fact: `${w.d.name} has spent ${money(w.spent)} of ${money(w.budget)} (${pct((w.spent / w.budget) * 100)}) with 4 months to go; forecast ${money(w.year)} by 31 March`,
      source: 'Budgeting · department forecast from the ERP ledger',
      watchers: ['finance'],
      acts: { finance: { label: `Alert ${hod}`, to: [`dept:${w.d.id}`] } },
      area: 'Budgeting',
      cat: 'risk',
      title: `${w.d.name} is likely to exceed its annual budget`,
      evidence: [
        { label: 'Spent so far', value: `${money(w.spent)} of ${money(w.budget)} (${pct((w.spent / w.budget) * 100)})` },
        { label: 'Expected by now', value: 'About 67% (8 of 12 months gone)' },
        { label: 'KAI forecast to 31 March', value: `${money(w.year)} (${pct((w.year / w.budget) * 100)} of budget)` },
        { label: 'Furthest ahead', value: `${top.name}: ${pct((top.actual26 / top.approved26) * 100)} used` },
        ...(w.back ? [{ label: 'Payments held after KAI’s spend alerts', value: `${money(w.back)} taken off the forecast` }] : []),
        { label: 'Other departments over', value: over.length > 1 ? over.slice(1, 4).map((r) => `${r.d.name} ${pct((r.year / r.budget) * 100)}`).join(', ') : 'None' },
      ],
      impact: `About ${money(w.year - w.budget)} over budget by 31 March, which comes out of the university’s surplus unless it is covered.`,
      action: `Hold new ${top.name.toLowerCase()} orders in ${w.d.name} until April unless they are urgent${spare ? `, and cover the rest from ${spare.d.name}, on course to finish ${money(spare.budget - spare.year)} under` : ''}.`,
      holder: `dept:${w.d.id}`,
      link: '/admin/budget?tab=bva',
      linkLabel: 'Budgeting · Budget vs Actuals',
      raisedAt: ago(4),
      // HOD → Dean → Finance Head → Vice-Chancellor (Finance watches from the start)
      ladder: [{ key: `dept:${w.d.id}`, name: `Head of ${w.d.name}`, role: hod, after: 0 }, lv('dean', 2), lv('finance', 5), lv('vc', 7)],
      resolved: w.year <= w.budget ? `Forecast now ${money(w.year)}, within the ${money(w.budget)} budget` : undefined,
    });
    // The School of Computing HOD (who has a login) also hears about his own department nearest its limit
    const own = rows
      .filter((r) => r.d.schoolId === 'computing' && r.d.id !== w.d.id && raw(r) >= 0.97)
      .sort((a, b) => raw(b) - raw(a))[0];
    if (own) {
      const t = [...own.ls].sort((a, b) => b.actual26 / b.approved26 - a.actual26 / a.approved26)[0];
      const left = own.budget - own.year;
      out.push({
        id: `budget-${own.d.id}`,
        kind: 4,
        kindLabel: 'Department budget',
        fact: `${own.d.name} is forecast to use ${pct((own.year / own.budget) * 100)} of its ${money(own.budget)} budget by 31 March; ${t.name.toLowerCase()} is ${pct((t.actual26 / t.approved26) * 100)} used`,
        source: 'Budgeting · department forecast from the ERP ledger',
        watchers: ['finance'],
        acts: { finance: { label: 'Alert the HOD', to: [`dept:${own.d.id}`] }, dept: { label: 'Review my orders', to: [`dept:${own.d.id}`] } },
        area: 'Budgeting',
        cat: 'risk',
        title: `${own.d.name} is likely to exceed its annual budget`,
        evidence: [
          { label: 'Spent so far', value: `${money(own.spent)} of ${money(own.budget)} (${pct((own.spent / own.budget) * 100)})` },
          { label: 'KAI forecast to 31 March', value: `${money(own.year)} (${pct((own.year / own.budget) * 100)})` },
          { label: 'Room left', value: money(left) },
          ...(own.back ? [{ label: 'Payments held after KAI’s spend alerts', value: `${money(own.back)} taken off the forecast` }] : []),
          { label: 'Furthest ahead', value: `${t.name}: ${pct((t.actual26 / t.approved26) * 100)} used` },
        ],
        impact: `Only ${money(left)} is left for 4 months; one more order of that size or a late invoice takes the department over budget.`,
        action: `Check open ${t.name.toLowerCase()} orders and move anything not urgent to April.`,
        holder: `dept:${own.d.id}`,
        link: '/admin/budget?tab=bva',
        linkLabel: 'Budgeting · Budget vs Actuals',
        raisedAt: ago(1),
        ladder: [lv('dept', 0), lv('dean', 2), lv('finance', 5), lv('vc', 7)],
        resolved: own.year / own.budget < 0.97 ? `Forecast now ${pct((own.year / own.budget) * 100)} of budget after held payments` : undefined,
      });
    }
  }

  // 5 · Examinations: question papers not approved (Ken42 University figures, as the Exam Controller sees them)
  {
    const k = ROLE_K.admin;
    const S = (v: number) => Math.round(v * k);
    out.push({
      id: 'exam-papers',
      kind: 5,
      kindLabel: 'Exam preparation',
      fact: `${nf(S(XF.papersApproved))} of ${nf(S(XF.exams))} question papers approved; ${nf(S(XF.papersLate))} are ${XF.daysLate} days late`,
      source: 'Examination · paper workflow',
      acts: { exams: { label: 'Remind the paper setters', to: ['exams'] } },
      area: 'Examination',
      cat: 'exams',
      title: 'Exam preparation for END-ODD-26 is behind schedule',
      evidence: [
        { label: 'Question papers approved', value: `${nf(S(XF.papersApproved))} of ${nf(S(XF.exams))}` },
        { label: 'Not approved', value: `${nf(S(XF.papersLate))}, ${XF.daysLate} days late (most in Law, ECE and Mechanical)` },
        { label: 'First exam', value: `${XF.start} (${daysTo(XF.startIso)} days)` },
        { label: 'Printing needs papers by', value: `${XF.printBy} (${daysTo(XF.printByIso)} days)` },
      ],
      impact: `If the ${nf(S(XF.papersLate))} papers are not approved by ${XF.printBy}, printing slips and exams starting ${XF.start} in those schools may have to move.`,
      action: 'Remind the paper setters today, ask each HOD to approve their papers by 8 Jan, and build the exam timetable with KAI.',
      holder: 'exams',
      link: '/admin/intel/exams',
      linkLabel: 'Examination overview',
      raisedAt: ago(2),
      ladder: [lv('exams', 0), lv('vc', 3), lv('super', 7)],
    });
  }

  // 6 · Rankings: the NIRF data file (Reports) with sections not ready
  {
    const r = X.ku.research;
    const nirf = X.ku.nirf;
    out.push({
      id: 'nirf-evidence',
      kind: 6,
      kindLabel: 'Ranking submission',
      fact: `2 of 5 NIRF sections ready, due ${nirfKu().dueLabel}; estimate ${nirfKu().score} (${nirfKu().rank}) against ${nirfKu().goal} for the ${nirfKu().goalLabel.toLowerCase()}`,
      source: 'Rankings · NIRF data file',
      watchers: ['super', 'vc', 'dean'],
      cards: ['ch-nirf', 'vc-nirf'],
      acts: { research: { label: 'Plan the evidence', to: ['research'] }, dean: { label: 'Ask the Dean of Research to act', to: ['research'] } },
      area: 'Rankings',
      cat: 'rankings',
      title: 'The NIRF data file is due on 15 Jan and evidence is incomplete',
      evidence: [
        { label: 'Due', value: `15 Jan 2027 (${daysTo('2027-01-15')} days)` },
        { label: 'Sections ready', value: '2 of 5 (teaching, research and perception not ready)' },
        { label: 'Student count', value: 'Portal 2,265 against 2,198 in AISHE' },
        { label: 'Papers not linked to Scopus', value: `${nf(r.pubs - r.linked)} of ${nf(r.pubs)}` },
        { label: 'Alumni and employer survey', value: 'Runs until 20 Jan, after the deadline' },
      ],
      impact: `The three sections carry 70% of the NIRF score. Today’s estimate is ${nirf.today} (${nirf.predicted}) against ${nirf.goal} for the ${String(nirf.goalLabel).toLowerCase()}; filing with gaps puts the move from ${nirf.predicted} into the top 10 out of reach this cycle.`,
      action: 'Get the student count signed by the Registrar by 10 Jan, link the remaining papers, and close the survey by 12 Jan with what has come in.',
      holder: 'research',
      link: '/admin/rankings?tab=reports',
      linkLabel: 'Rankings · Reports',
      raisedAt: ago(6),
      ladder: [lv('research', 0), lv('vc', 2), lv('super', 5)],
    });
  }

  // 7 · Strategy: Rubina's "Online learner re-engagement campaign", behind its expected retention
  {
    const o = C.find((c) => c.id === 'onl');
    const ret = (o.retained / o.cohort) * 100;
    const need = Math.ceil(0.92 * o.cohort) - o.retained;
    const perLearner = o.fee.net / o.students; // ₹ Cr a year
    const inc = incomeOf('onl');
    out.push({
      id: 'initiative-online',
      kind: 7,
      kindLabel: 'Strategic initiative',
      fact: `Ken42 Online first-year retention ${pct(ret)} against 92% expected; the campaign is 70% done, due 31 Dec`,
      source: 'Strategic Goals · initiative tracker',
      area: 'Strategy',
      cat: 'student',
      title: 'The online learner re-engagement campaign is not delivering its expected impact',
      evidence: [
        { label: 'First-year retention, Ken42 Online', value: `${pct(ret)} against 92% expected (last year ${pct(o.retentionPrev)})` },
        { label: 'Campaign progress', value: '70% · due 31 Dec · approved by you on 21 Oct' },
        { label: 'Weekly live sessions', value: 'Behind' },
        { label: 'Online income forecast', value: `${cr(inc.forecast)} against ${cr(inc.budget)} budget` },
      ],
      impact: `${nf(need)} more learners must stay to reach 92%, about ${money(need * perLearner)} a year in fees. The goal to grow Ken42 Online to 1,200 learners slips further.`,
      action: 'Ask Mr. Karthik Rao to restart the weekly live sessions and call every learner inactive for 14 days before 31 Dec, and review it at the 21 Dec goal review.',
      holder: 'ext:onl',
      link: '/admin/chair/goals',
      linkLabel: 'Strategic Goals',
      raisedAt: ago(5),
      ladder: [{ key: 'ext:onl', name: 'Mr. Karthik Rao, Chief Executive, Ken42 Online', role: 'Mr. Karthik Rao', after: 0 }, lv('super', 2)],
    });
  }

  // 8 · Early disengagement from LMS and login signals, not attendance: students still above 75% who have stopped
  // logging in or handing work in (KAI's risk driver "Low engagement with KAI and LMS", by school)
  {
    const total = LMS_SIGNALS.reduce((n, x) => n + x.students, 0);
    const noLogin = LMS_SIGNALS.reduce((n, x) => n + x.noLogin, 0);
    const late = LMS_SIGNALS.reduce((n, x) => n + x.lateWork, 0);
    const cs = LMS_SIGNALS.find((x) => x.dept === 'dept:cse')!;
    out.push({
      id: 'lms-disengagement',
      kind: 8,
      kindLabel: 'Early disengagement',
      fact: `${nf(noLogin)} students have not logged in to the LMS for 14 days and ${nf(late)} have 2 or more late or missing submissions, though their attendance is still above 75%`,
      source: 'LMS logins and submissions · last 14 days',
      watchers: ['dept', 'faculty'],
      acts: {
        dean: { label: 'Send each HOD their list', to: LMS_SIGNALS.map((x) => x.dept) },
        dept: { label: `Assign mentors to my ${cs.students}`, to: ['dept:cse'] },
        faculty: { label: 'Check in with my mentees', go: '/students/mentoring' },
      },
      area: 'Academic',
      cat: 'student',
      title: `${nf(total)} students are drifting away online before their attendance shows it`,
      evidence: [
        { label: 'No LMS login in 14 days', value: `${nf(noLogin)} students` },
        { label: 'Two or more late or missing submissions', value: `${nf(late)} students` },
        { label: 'Attendance', value: 'Still above 75% for all of them, so the attendance list does not show them' },
        ...LMS_SIGNALS.map((x) => ({ label: x.school, value: `${x.students} students · ${x.noLogin} no login · ${x.lateWork} late work` })),
      ],
      impact: `In past terms about 1 in 3 students with these signals fell below 75% attendance within 6 weeks, about ${nf(total / 3)} students before the end-semester exams; they are the next ones to leave.`,
      action: 'Give each HOD their list today so a mentor contacts every student this week; KAI drafts a short check-in message and books a remedial slot for anyone with missing work.',
      holder: 'dean',
      link: '/admin/intel/academic?tab=risk',
      linkLabel: 'Academic · Students at risk',
      raisedAt: ago(2),
      ladder: [lv('dean', 0), lv('vc', 3)],
    });
  }

  // Home cards that are KAI insights ("For you today"), each now with an owner, a due date and an escalation ladder
  {
    const over = HEADS.filter((h) => h.forecast > h.budget);
    const gap = sum(over, (h) => h.forecast - h.budget);
    out.push({
      id: 'budget-heads',
      kind: 9,
      kindLabel: 'Budget heads',
      fact: `${over.length} budget heads are forecast ${money(gap)} over: ${over.map((h) => `${h.head} ${money(h.forecast - h.budget)}`).join('; ')}`,
      source: 'Budgeting · group forecast by head',
      watchers: ['super'],
      cards: ['ch-budget'],
      acts: { finance: { label: 'Prepare the reallocation', go: '/admin/budget' } },
      area: 'Budgeting',
      cat: 'fees',
      title: `${over.length} budget heads will overrun by ${money(gap)}`,
      evidence: over.map((h) => ({ label: h.head, value: `${money(h.forecast)} forecast against ${money(h.budget)}` })),
      impact: `Without a reallocation and an order hold, the group finishes ${money(gap)} over the approved total.`,
      action: 'Move unspent research matching and scholarship funds to labs and IT, and hold new lab orders above ₹5 lakh until April.',
      holder: 'finance',
      link: '/admin/budget',
      linkLabel: 'Budgeting',
      raisedAt: ago(1),
      ladder: [lv('finance', 0), lv('vc', 3), lv('super', 6)],
    });
  }
  out.push({
    id: 'adm-decisions',
    kind: 10,
    kindLabel: 'Applications',
    fact: '412 applications are waiting for a decision; 138 have waited more than 7 days',
    source: 'Admissions · Salesforce applications',
    cards: ['adm-apps'],
    acts: { admissions: { label: 'Decide the oldest 138', go: '/admin/intel/admissions' } },
    area: 'Admissions',
    cat: 'student',
    title: 'Applications are waiting too long for a decision',
    evidence: [
      { label: 'Waiting for a decision', value: '412 applications' },
      { label: 'Waiting more than 7 days', value: '138' },
    ],
    impact: 'Applicants who wait more than a week accept a rival offer about twice as often; that could cost 40 to 50 seats.',
    action: 'Decide the 138 oldest applications this week; KAI has pre-sorted them by eligibility.',
    holder: 'admissions',
    link: '/admin/intel/admissions',
    linkLabel: 'Admissions intelligence',
    raisedAt: ago(0),
    ladder: [lv('admissions', 0), lv('vc', 3)],
  });
  out.push({
    id: 'exam-eligibility',
    kind: 11,
    kindLabel: 'Exam eligibility',
    fact: `${nf(ctl(XF.toDecide))} students still need an eligibility decision for the end-semester exams; ${nf(ctl(XF.condonationBand))} are in the condonation band; hall tickets on ${XF.hallTickets}`,
    source: 'Examination · attendance and fee eligibility',
    cards: ['ex-elig'],
    acts: { exams: { label: 'Prepare the eligibility list', go: '/admin/exams/eligibility' } },
    area: 'Examination',
    cat: 'exams',
    title: `${nf(ctl(XF.toDecide))} students still need an exam eligibility decision`,
    evidence: [
      { label: 'To decide', value: `${nf(ctl(XF.toDecide))} students (attendance or fees)` },
      { label: 'In the condonation band (65–75%)', value: `${nf(ctl(XF.condonationBand))} students` },
      { label: 'Hall tickets', value: `${XF.hallTickets} (${daysTo(XF.hallTicketsIso)} days)` },
    ],
    impact: 'Students barred now carry a backlog into next term and are more likely to leave.',
    action: `Ask HODs to confirm condonation cases and Finance to clear fee holds before hall tickets on ${XF.hallTickets}.`,
    holder: 'exams',
    link: '/admin/exams/eligibility',
    linkLabel: 'Eligibility',
    raisedAt: ago(1),
    ladder: [lv('exams', 0), lv('dean', 2), lv('vc', 5)],
  });
  out.push({
    id: 'faculty-feedback',
    kind: 12,
    kindLabel: 'Faculty feedback',
    fact: '4 faculty in 3 schools scored below 3.2 of 5 in student feedback this term',
    source: 'Academic · student feedback survey',
    cards: ['dean-fb'],
    acts: { dean: { label: 'Plan check-ins', to: ['dean'] } },
    area: 'Academic',
    cat: 'faculty',
    title: '4 faculty have low student feedback',
    evidence: [{ label: 'Below 3.2 of 5', value: '4 faculty across 3 schools' }],
    impact: 'Low feedback courses have lower pass rates and pull down NAAC Criterion 2.',
    action: 'Plan a supportive check-in with each, with their HOD, before classes start on 6 Jan.',
    holder: 'dean',
    link: '/admin/intel/academic',
    linkLabel: 'Academic intelligence',
    raisedAt: ago(3),
    ladder: [lv('dean', 0), lv('vc', 5)],
  });
  out.push({
    id: 'naac-proof',
    kind: 13,
    kindLabel: 'NAAC evidence',
    fact: '38 of 96 NAAC metrics still need proof; HODs have 6 items overdue',
    source: 'Rankings · NAAC evidence tracker',
    cards: ['dean-naac'],
    acts: { dean: { label: 'Remind the HODs', to: ['dept:cse'] } },
    area: 'Rankings',
    cat: 'rankings',
    title: 'NAAC evidence is behind',
    evidence: [
      { label: 'Metrics needing proof', value: '38 of 96' },
      { label: 'HOD items overdue', value: '6' },
    ],
    impact: 'Metrics without proof score zero at the visit; the A+ goal needs CGPA 3.26 against 3.18 today.',
    action: 'Remind each HOD of their overdue items and set a 10 Jan cut-off.',
    holder: 'dean',
    link: '/admin/rankings?tab=gaps',
    linkLabel: 'Rankings · Gaps',
    raisedAt: ago(4),
    ladder: [lv('dean', 0), lv('vc', 3)],
  });
  out.push({
    id: 'internal-marks',
    kind: 14,
    kindLabel: 'Internal marks',
    fact: '11 School of Computing courses have not sent internal marks; due 22 Dec',
    source: 'Examination · internal marks entry',
    cards: ['hod-marks'],
    acts: { dept: { label: 'Remind the teachers', go: '/admin/exams/internal' } },
    area: 'Examination',
    cat: 'exams',
    title: 'Internal marks are late in 11 courses',
    evidence: [{ label: 'Courses without marks', value: '11, due 22 Dec' }],
    impact: 'Late internal marks hold up eligibility and the results date for the whole school.',
    action: 'Remind each course teacher today and approve marks as they arrive.',
    holder: 'dept:cse',
    link: '/admin/exams/internal',
    linkLabel: 'Internal marks',
    raisedAt: ago(1),
    ladder: [lv('dept', 0), lv('dean', 2), lv('vc', 5)],
  });
  // Raised only while the gateway sync is failing (Systems and Access → Retry clears it); the count is Finance's unmatched payments
  if (gatewayFailing()) out.push({
    id: 'gateway-sync',
    kind: 15,
    kindLabel: 'Data sync',
    fact: `The payment gateway sync failed twice since 06:10; ${unmatchedNow().txns} payments are not matched`,
    source: 'Systems · connector log',
    watchers: ['finance'],
    cards: ['cio-sync'],
    acts: { cio: { label: 'Retry the sync', to: ['cio'] }, finance: { label: 'Ask the CIO to fix it', to: ['cio'] } },
    area: 'Systems',
    cat: 'support',
    title: 'Payment gateway sync is failing',
    evidence: [
      { label: 'Failed runs', value: '2 since 06:10' },
      { label: 'Payments not matched', value: String(unmatchedNow().txns) },
    ],
    impact: 'Students who have paid keep getting reminders, and Finance cannot close the day.',
    action: `Rotate the gateway key and re-run the sync; KAI then matches the ${unmatchedNow().txns} payments.`,
    holder: 'cio',
    link: '/admin/systems',
    linkLabel: 'Systems and Access',
    raisedAt: LOADED - 5 * 3600000,
    ladder: [lv('cio', 0), lv('vc', 1)],
  });
  out.push({
    id: 'nirf-data-checks',
    kind: 16,
    kindLabel: 'Data quality',
    fact: `3 NIRF fields fail KAI’s checks; the student count is ${nf(2265)} in the portal against ${nf(2198)} in AISHE`,
    source: 'Systems · data quality check',
    cards: ['cio-data'],
    acts: { cio: { label: 'Assign the fixes', go: '/admin/systems?tab=data' } },
    area: 'Rankings',
    cat: 'rankings',
    title: 'NIRF data fails 3 checks',
    evidence: [
      { label: 'Fields failing', value: '3 of 45' },
      { label: 'Student count', value: 'Portal 2,265 against 2,198 in AISHE' },
    ],
    impact: `A mismatched student count can be rejected at upload on ${nirfKu().dueLabel}, which delays the whole NIRF file.`,
    action: 'Reconcile the student count with the Registrar and fix the other two fields.',
    holder: 'cio',
    link: '/admin/systems?tab=data',
    linkLabel: 'Systems · Data quality',
    raisedAt: ago(2),
    ladder: [lv('cio', 0), lv('dean', 2), lv('vc', 4)],
  });
  // Placement readiness (Rubina's placement readiness and career agent, Placement Head): unplaced final-year
  // students below readiness with drives in January. Live from the placement store: coaching assigned stops it.
  {
    const pst = placementNow();
    const t = placementTotals(pst);
    const picks = kaiPicks(pst);
    const coached = Object.values(pst.coached);
    const firstCoached = coached.map((c) => c.at).sort((a, b) => a - b)[0];
    out.push({
      id: 'placement-readiness',
      kind: 17,
      kindLabel: 'Placement readiness',
      fact: `${nf(picks.length)} unplaced final-year students need coaching (${nf(t.coach)} below readiness ${COACH_BELOW}); ${nf(t.placed)} placed (${pct(t.pct)})${coached.length ? `; ${nf(coached.length)} being coached` : ''}`,
      source: 'Placements · readiness scores (aptitude, CGPA, résumé, mock interviews, internships)',
      cards: ['pl-coach'],
      acts: { placement: { label: 'Pick students to coach', go: '/admin/placement/readiness?coach=1' } },
      area: 'Placements',
      cat: 'student',
      title: `${nf(picks.length)} final-year students need coaching before January drives`,
      evidence: [
        { label: 'Placed so far', value: `${nf(t.placed)} (${pct(t.pct)})` },
        { label: `Below readiness ${COACH_BELOW}`, value: `${nf(t.coach)} unplaced students` },
        { label: 'Nearly ready', value: `${nf(t.nearly)} students` },
        { label: 'Being coached', value: nf(coached.length) },
      ],
      impact: `Students below readiness ${COACH_BELOW} rarely clear the first round; without coaching before January drives about ${nf(picks.length * 0.6)} of them are likely to stay unplaced, keeping the placement goal out of reach.`,
      action: 'Give each student a mentor for mock interviews and a résumé review before the January drives.',
      holder: 'placement',
      link: '/admin/placement/readiness?coach=1',
      linkLabel: 'Placements · Readiness',
      raisedAt: ago(1),
      ladder: [lv('placement', 0), lv('vc', 2), lv('super', 6)],
      actedAt: firstCoached,
      actedLabel: 'Coaching assigned',
      resolved: picks.length === 0 ? 'Every student KAI picked is being coached' : undefined,
    });
  }
  return out;
}

/**
 * The alerts, rebuilt whenever the data behind them changes (Garima, 21 Dec: resolving at-risk interventions or recording
 * spend changes the insight, its predicted impact and its escalation). Same array object, refreshed in place.
 */
export const ALERTS: ProactiveAlert[] = [];
let deps: unknown[] = [];
const depsNow = (): unknown[] => [budgetNow(), journeyNow(), riskRowsNow(), placementNow(), targetsNow(), assignmentsNow(), systemsVersion()];
function rebuild() {
  deps = depsNow();
  ALERTS.splice(0, ALERTS.length, ...build());
}
rebuild();
/** Re-read the data behind the alerts; true (and subscribers told) when it changed */
export function refreshAlerts(): boolean {
  const d = depsNow();
  if (d.length === deps.length && d.every((x, i) => x === deps[i])) return false;
  rebuild();
  stampRaised();
  queueMicrotask(() => {
    state = { ...state };
    subs.forEach((f) => f());
  });
  return true;
}
export const alertById = (id: string) => ALERTS.find((a) => a.id === id);
/** The task made from an alert carries this item id */
export const itemIdOf = (id: string) => `kai-${id}`;

/* ── What people did, saved in this browser ── */
type Mark = { by: string; at: number };
type Entry = { ack?: Mark & { note?: string }; snoozed?: Record<string, number>; /** When KAI first raised it in this browser */ raisedAt?: number };
type State = Record<string, Entry>;
const KEY = 'vedhra.admin.proactive.v1';
let state: State = (() => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}');
  } catch {
    return {};
  }
})();
const subs = new Set<() => void>();
function save(next: State) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* this visit only */
  }
  subs.forEach((f) => f());
}
export const proactiveNow = () => state;

/*
 * KAI raises each alert once and remembers when (so the escalation clock really runs: the ladder moves on its due
 * date even across visits). To try an escalation, move `raisedAt` back in localStorage 'vedhra.admin.proactive.v1'.
 */
function stampRaised() {
  let changed = false;
  const next: State = { ...state };
  for (const a of ALERTS) {
    const at = next[a.id]?.raisedAt;
    if (typeof at === 'number') a.raisedAt = at;
    else {
      next[a.id] = { ...next[a.id], raisedAt: a.raisedAt };
      changed = true;
    }
  }
  if (changed) {
    state = next;
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* this visit only */
    }
  }
}
stampRaised();
if (typeof window !== 'undefined') {
  // Another tab (or a test) changed the record: pick up the new times
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY) return;
    try {
      state = JSON.parse(e.newValue ?? '{}');
    } catch {
      state = {};
    }
    stampRaised();
    subs.forEach((f) => f());
  });
  // The ladder moves with the clock: re-read once a minute so an alert reaches the next person on time
  window.setInterval(() => {
    state = { ...state };
    subs.forEach((f) => f());
  }, 60000);
  // The data behind the alerts (spend, interventions, coaching, targets, tasks) changed: rebuild them
  window.setInterval(() => void refreshAlerts(), 1000);
}
export const useProactive = () =>
  useSyncExternalStore(
    (f) => (subs.add(f), () => subs.delete(f)),
    () => state,
  );

export function acknowledge(id: string, by: string, note?: string) {
  save({ ...state, [id]: { ...state[id], ack: { by, at: Date.now(), note: note?.trim() || undefined } } });
}
/** Out of this person's bell and list for a day; the escalation clock keeps running */
export function snooze(id: string, by: string) {
  save({ ...state, [id]: { ...state[id], snoozed: { ...state[id]?.snoozed, [by]: Date.now() + DAY } } });
}
export function unsnooze(id: string, by: string) {
  const sn = { ...state[id]?.snoozed };
  delete sn[by];
  save({ ...state, [id]: { ...state[id], snoozed: sn } });
}
export const snoozedFor = (id: string, roleKey: string, st = state) => (st[id]?.snoozed?.[roleKey] ?? 0) > Date.now();

/* ── Where each alert is now ── */
export type AlertStatus = 'open' | 'ack' | 'task' | 'done';
export type AlertView = {
  alert: ProactiveAlert;
  status: AlertStatus;
  /** Index into the ladder it has reached */
  level: number;
  /** When it reached each level (undefined: not yet) */
  reached: (number | undefined)[];
  /** The task made from it, if any */
  task?: Assignment;
  /** One line: "With the Finance Head" · "Escalated to the Vice-Chancellor 2 days ago" */
  label: string;
  /** Next step if no one acts: "Goes to the Vice-Chancellor in 1 day" */
  next?: string;
  /** Due date: when it moves to the next person if no one acts (open alerts below the top of the ladder) */
  dueAt?: number;
  /** Who it goes to then */
  nextLevel?: Level;
  stoppedAt?: number;
};

export const agoLabel = (t: number) => {
  const d = Math.floor((Date.now() - t) / DAY);
  if (d <= 0) {
    const h = Math.floor((Date.now() - t) / 3600000);
    return h < 1 ? 'just now' : `${h} ${h === 1 ? 'hour' : 'hours'} ago`;
  }
  return d === 1 ? '1 day ago' : `${d} days ago`;
};
const inLabel = (t: number) => {
  const d = Math.ceil((t - Date.now()) / DAY);
  return d <= 1 ? 'tomorrow' : `in ${d} days`;
};

export function viewOf(a: ProactiveAlert, st = state, ast = assignmentsNow()): AlertView {
  const task = Object.values(ast)
    .filter((x) => x.itemId === itemIdOf(a.id) && !x.parentId)
    .sort((x, y) => y.steps[0].at - x.steps[0].at)[0];
  const ack = st[a.id]?.ack;
  // Acted on outside the alert (the HOD handed the cohort to a mentor, the Placement Head assigned coaching)
  const mentor = a.actedAt;
  const stops = [ack?.at, task?.steps[0].at, mentor].filter((x): x is number => !!x);
  const stoppedAt = stops.length ? Math.min(...stops) : undefined;
  const until = stoppedAt ?? Date.now();
  const reached = a.ladder.map((l) => {
    const t = a.raisedAt + l.after * DAY;
    return t <= until ? t : undefined;
  });
  const level = reached.reduce<number>((m, t, i) => (t !== undefined ? i : m), 0);
  const at = a.ladder[level];
  const status: AlertStatus = task?.status === 'done' || a.resolved ? 'done' : task || mentor ? 'task' : ack ? 'ack' : 'open';
  let label: string;
  let next: string | undefined;
  if (status === 'done') label = task?.status === 'done' ? `Done · ${task.steps[task.steps.length - 1].note ?? ''}`.replace(/ · $/, '') : `Resolved · ${a.resolved}`;
  else if (status === 'task') label = task ? `Task with ${shortName(task.holder)} · escalation stopped` : `${a.actedLabel ?? `Students given to ${MENTOR}`} · escalation stopped`;
  else if (status === 'ack') label = `Acknowledged by ${shortName(ack!.by)} ${agoLabel(ack!.at)} · escalation stopped`;
  else {
    label = level === 0 ? `With ${at.role}` : `Escalated to ${at.role} ${agoLabel(reached[level]!)}`;
    const up = a.ladder[level + 1];
    if (up) next = `Goes to ${up.role} ${inLabel(a.raisedAt + up.after * DAY)} if no one acts`;
  }
  const up = status === 'open' ? a.ladder[level + 1] : undefined;
  return { alert: a, status, level, reached, task, label, next, stoppedAt, dueAt: up ? a.raisedAt + up.after * DAY : undefined, nextLevel: up };
}

/** Is this persona on the alert's ladder, at or below where it has got to? */
export const seesAlert = (v: AlertView, roleKey: string) => v.alert.ladder.some((l, i) => i <= v.level && holderIsMe(l.key, roleKey)) || !!v.alert.watchers?.includes(roleKey);
/** The rung this persona holds on the ladder (-1: none) */
export const rungOf = (a: ProactiveAlert, roleKey: string) => a.ladder.findIndex((l) => holderIsMe(l.key, roleKey));

/** Alerts for this persona: theirs, and the ones escalated to them */
export function alertsFor(roleKey: string, st = state, ast = assignmentsNow()): AlertView[] {
  refreshAlerts();
  const rank: Record<AlertStatus, number> = { open: 0, ack: 1, task: 2, done: 3 };
  return ALERTS.map((a) => viewOf(a, st, ast))
    .filter((v) => seesAlert(v, roleKey))
    .sort((x, y) => rank[x.status] - rank[y.status] || y.level - x.level || y.alert.raisedAt - x.alert.raisedAt);
}
/** Open and not snoozed: the count on the KAI alerts tab */
export const openCount = (roleKey: string, st = state, ast = assignmentsNow()) => alertsFor(roleKey, st, ast).filter((v) => v.status === 'open' && !snoozedFor(v.alert.id, roleKey, st)).length;

/** Escalated to the Chairman and no one has acted yet, or he made it a task himself: his cockpit lists these */
export const escalatedToChairman = (st = state, ast = assignmentsNow(), _r = refreshAlerts()) =>
  ALERTS.map((a) => viewOf(a, st, ast)).filter((v) => v.alert.ladder[v.level].key === 'super' && v.level > 0 && (v.status === 'open' || (v.status === 'task' && v.task?.steps[0].by === 'super')));
