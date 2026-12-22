import type { IconName } from '@/components/Icon';
import { EXAM_FACTS, ctl } from '@/data/admin/examFacts';
import type { Phase } from '@/layout/PortalContext';
import { SUPPORT, fmtN, impactLabel, awaitingMe, briefFor, recById, viewFor, decisionFor, getBriefState } from '@/screens/admin/brief/briefStore';
import type { AdminRole } from '@/screens/admin/adminRole';
import { approvesForOthers, briefFocus, inFocus } from '@/screens/admin/roleAccess';
import { actorFor, budgetNow, canAct, statusOf } from '@/screens/admin/intel/budget/budgetStore';
import { scopeDepts, scopedAlerts } from '@/screens/admin/intel/budget/budgetKit';
import { fmtTarget, targetsNow, waitingFor } from '@/screens/admin/targets/targetStore';
import { assignmentsNow, levelOf, personName, shortName } from '@/screens/admin/assign/assignStore';
import { upOf } from '@/screens/admin/proactive/overdue';
import { GOALS, applyBriefPrefs, loadBriefPrefs } from '@/data/student/briefPrefs';
import { applyBriefPrefs as applyFacultyBriefPrefs, loadFacultyBriefPrefs } from '@/data/faculty/briefPrefs';
import { COHORT, MENTOR, STUDENT_ID, journeyNow, mentorTasks } from '@/data/shared/retentionJourney';
import { planTaskOf } from '@/data/shared/learning/actions';
import { publishedNow } from '@/data/shared/publishedTimetable';
import { daysUntil, groupCollections, nirfKu, seatFill } from '@/screens/admin/proactive/metrics';
import { gatewayFailing, unmatchedNow } from '@/screens/admin/systems/systemsStore';
import { COACH_BELOW, FINAL_YEAR, kaiPicks, placementNow, totals as placementTotals } from '@/data/shared/placement';
import { RESEARCH, RESEARCH_RPC } from '@/screens/admin/journeys/ranking/researchData';
import { placementGoalNow } from '@/screens/admin/today/placementGoal';
import { researchMeasures } from '@/screens/admin/journeys/ranking/rankingJourney';

export type CardTone = 'danger' | 'warning' | 'info' | 'success' | 'ai';
/** The five parts of a KAI insight (section F) when a "For you today" card is one: evidence and its source, impact, who is responsible, escalation */
export type CardInsight = { evidence: string; source: string; impact: string; responsible: string; escalation: string; /** For a table column: "→ Chairman, Fri 18 Dec" */ short?: string };
export type HomeCard = { id: string; icon: IconName; tone: CardTone; title: string; line: string; cta: string; to: string; urgency: number; category?: string; course?: string; insight?: CardInsight };

export type HomeModel = {
  portal: 'faculty' | 'student' | 'admin';
  firstName: string;
  /** One short line from data under the greeting */
  line: string;
  cards: HomeCard[];
  /** Task the weekly brief opens as a report */
  reportTask: string;
  includeOptions: { id: string; label: string }[];
  suggestions: [string, string];
};

const rank = (cards: HomeCard[]) => [...cards].sort((a, b) => b.urgency - a.urgency).slice(0, 6);

/** Teaching-phase candidates for Dr. Mallika's Home; "Tune my brief" decides which six show. */
export const facultyCandidateCards = (): HomeCard[] => [
  {
    id: 'grade',
    icon: 'check',
    tone: 'danger',
    title: 'Grade 5 Assignment 1 scripts',
    line: 'PSY-301 · overdue since 20 Nov',
    cta: 'Grade now',
    to: '/courses/psy-301/assignment',
    urgency: 100,
    category: 'Grading & evaluation',
    course: 'PSY-301',
  },
  {
    id: 'mark',
    icon: 'attendance',
    tone: 'danger',
    title: 'Mark yesterday’s PSY-512 session',
    line: 'Attendance not marked',
    cta: 'Mark session',
    to: '/attendance/mark',
    urgency: 92,
    category: 'Attendance to mark',
    course: 'PSY-512',
  },
  {
    id: 'below75',
    icon: 'users',
    tone: 'warning',
    title: 'Check in with 6 students below 75%',
    line: 'PSY-301 · notes drafted',
    cta: 'Check in',
    to: '/kai/follow-ups',
    urgency: 80,
    category: 'At-risk students',
    course: 'PSY-301',
  },
  {
    id: 'relief',
    icon: 'exam',
    tone: 'warning',
    title: 'Ask for a relief invigilator',
    line: 'Exam Hall 2 · today 10:00, before your 11:00 class',
    cta: 'Ask relief',
    to: '/kai/exam-work',
    urgency: 74,
    category: 'Exam duties & invigilation',
  },
  { id: 'leave', icon: 'mail', tone: 'info', title: 'Answer 2 leave requests', line: 'Both cover today’s class', cta: 'Review leave', to: '/attendance/leave', urgency: 60, category: 'Leave & approvals' },
  { id: 'plan', icon: 'calendar', tone: 'ai', title: 'Plan this week’s teaching', line: '3 classes · 2 PSY-301 sessions', cta: 'Plan week', to: '/kai/plan-week', urgency: 40, category: 'Teaching plan & prep' },
  {
    id: 'scholar',
    icon: 'users',
    tone: 'info',
    title: 'Check in with your scholar',
    line: 'Thesis chapter 2 draft · due Fri',
    cta: 'Open',
    to: '/students',
    urgency: 30,
    category: 'Research & scholars',
    course: 'PSY-503',
  },
  { id: 'fdp', icon: 'event', tone: 'info', title: 'FDP on assessment design', line: 'Registration closes Mon', cta: 'See details', to: '/kai/follow-ups', urgency: 25, category: 'Events, FDPs & grants' },
  {
    id: 'grant',
    icon: 'briefcase',
    tone: 'info',
    title: 'Grant call matches your research',
    line: 'Environmental psychology · closes 20 Dec',
    cta: 'See call',
    to: '/kai/follow-ups',
    urgency: 22,
    category: 'Events, FDPs & grants',
  },
];

/**
 * Cards other portals put on this Home (retention journey and the published timetable). They lead the brief, ahead
 * of "Tune my brief" ranking, and keep the number of cards the same.
 */
const pinFirst = (pinned: HomeCard[], cards: HomeCard[]) => (pinned.length ? [...pinned, ...cards.filter((c) => !pinned.some((p) => p.id === c.id))].slice(0, Math.max(cards.length, pinned.length)) : cards);

function facultyPinned(): HomeCard[] {
  const j = journeyNow();
  const tt = publishedNow();
  const out: HomeCard[] = [];
  // The HOD's mentee tasks show in "Assigned to you" above; this card only stands in when there are none
  if (j.facultyAt && !mentorTasks().length) {
    const held = Object.values(j.sessions).reduce((n, x) => n + x.length, 0);
    const sent = Object.keys(j.planSent).length;
    out.push({
      id: 'mentoring',
      icon: 'users',
      tone: 'warning',
      title: `Your HOD assigned you ${COHORT.length} at-risk students to mentor`,
      line: `From HOD · Retention to 96% · ${held || sent ? `${held} sessions held · ${sent} of ${COHORT.length} plans sent` : 'KAI drafted a plan for each'}`,
      cta: 'Open mentoring',
      to: '/students/mentoring',
      urgency: 99,
    });
  }
  if (tt) out.push({ id: 'tt-published', icon: 'calendar', tone: 'info', title: `The ${tt.semester} timetable is out`, line: `Published by ${tt.by} · ${tt.facultyWeek.length} classes a week`, cta: 'See timetable', to: '/timetable', urgency: 98 });
  return out;
}

function studentPinned(): HomeCard[] {
  const j = journeyNow();
  const tt = publishedNow();
  const out: HomeCard[] = [];
  // The plan task shows in "Your to-dos" above; this card only stands in when there is none
  if (j.planSent[STUDENT_ID] && !planTaskOf()) {
    const steps = COHORT.find((m) => m.id === STUDENT_ID)?.plan.length ?? 0;
    const done = j.steps[STUDENT_ID]?.length ?? 0;
    out.push({
      id: 'support-plan',
      icon: 'target',
      tone: 'ai',
      title: `${MENTOR} sent you a personal plan`,
      line: `From your mentor · ${done ? `${done} of ${steps} steps done` : `${steps} small steps · KAI will help`}`,
      cta: 'Open plan',
      to: '/student/support-plan',
      urgency: 99,
    });
  }
  if (tt) out.push({ id: 'tt-published', icon: 'calendar', tone: 'info', title: `The ${tt.semester} timetable is out`, line: `Published by ${tt.by} · ${tt.studentWeek.length} classes a week`, cta: 'See timetable', to: '/student/timetable', urgency: 98 });
  return out;
}

/* ── Faculty · Dr. Mallika (SAMPLE DATA: teachingTasks, homeBrief, examTimetable, attendance) ── */
export function facultyHome(phase: Phase): HomeModel {
  const setup: HomeCard[] = [
    { id: 'courses', icon: 'book', tone: 'warning', title: 'Set up your courses', line: 'PSY-301 and PSY-512 need outlines', cta: 'Set up', to: '/kai/courses', urgency: 90 },
    { id: 'plan', icon: 'calendar', tone: 'ai', title: 'Plan week 1 teaching', line: 'First class Mon 08:30', cta: 'Plan week', to: '/kai/plan-week', urgency: 70 },
    { id: 'tt', icon: 'clock', tone: 'info', title: 'Check your timetable', line: '2 courses · 5 sessions a week', cta: 'Open', to: '/timetable', urgency: 50 },
    { id: 'students', icon: 'users', tone: 'info', title: 'See your students', line: 'PSY-301 · PSY-512 rosters', cta: 'Open', to: '/students', urgency: 40 },
  ];
  const closure: HomeCard[] = [
    { id: 'grade', icon: 'check', tone: 'danger', title: 'Finish Assignment 1 grading', line: 'PSY-301 · 5 scripts left', cta: 'Grade now', to: '/courses/psy-301/assignment', urgency: 95 },
    { id: 'marks', icon: 'chart', tone: 'warning', title: 'Close internal marks', line: 'Borderline cases to review', cta: 'Review marks', to: '/exams/evaluation', urgency: 85 },
    { id: 'relief', icon: 'exam', tone: 'warning', title: 'Ask for a relief invigilator', line: 'Exam Hall 2 · today 10:00, before your 11:00 class', cta: 'Ask relief', to: '/kai/exam-work', urgency: 70 },
    { id: 'below75', icon: 'users', tone: 'info', title: 'Check in with 6 students below 75%', line: 'PSY-301 · notes drafted', cta: 'Check in', to: '/kai/follow-ups', urgency: 55 },
  ];
  const line = phase === 'setup' ? '2 courses to set up · first class Mon' : phase === 'closure' ? '5 scripts to grade · marks close soon' : '1 class today · 5 scripts to grade';
  return {
    portal: 'faculty',
    firstName: 'Dr. Mallika',
    line,
    cards: pinFirst(facultyPinned(), phase === 'setup' ? rank(setup) : phase === 'closure' ? rank(closure) : applyFacultyBriefPrefs(facultyCandidateCards(), loadFacultyBriefPrefs())),
    reportTask: phase === 'teaching' ? 'plan-day' : 'courses',
    includeOptions: [
      { id: 'classes', label: 'Classes and timetable' },
      { id: 'grading', label: 'Grading to do' },
      { id: 'risk', label: 'Students at risk' },
      { id: 'deadlines', label: 'Exam duties and deadlines' },
    ],
    suggestions: ['Which students need attention this week?', 'What should I do first today?'],
  };
}

/* ── Student · Arjun (SAMPLE DATA: student home, attendance, fees, askkai) ── */
export const studentCandidateCards = (): HomeCard[] => [
  { id: 'assign', icon: 'file', tone: 'danger', title: 'Submit Assignment 2', line: 'Data Structures · due Sun', cta: 'Submit', to: '/student/courses', urgency: 100, category: 'Assignments & deadlines' },
  { id: 'os', icon: 'attendance', tone: 'danger', title: 'Get Operating Systems above 75%', line: 'At 71.4% · attend the next 4', cta: 'See plan', to: '/student/attendance', urgency: 92, category: 'Attendance' },
  { id: 'fees', icon: 'wallet', tone: 'warning', title: 'Pay fees', line: '₹34,200 due 15 Dec', cta: 'Pay fees', to: '/student/kai/fees', urgency: 84, category: 'Fees & dues' },
  { id: 'mid', icon: 'exam', tone: 'warning', title: 'Prepare for end-sems', line: 'Start Wed 27 Jan · 5 subjects', cta: 'Prepare', to: '/student/kai/courses', urgency: 76, category: 'Exams & results' },
  {
    id: 'cn',
    icon: 'quiz',
    tone: 'info',
    title: 'Revise Computer Networks',
    line: '12 flashcards ready',
    cta: 'Start cards',
    to: '/student/courses/cs-604?kai=cards',
    urgency: 55,
    category: 'Exams & results',
    course: 'CS-604',
  },
  {
    id: 'sgpa',
    icon: 'target',
    tone: 'ai',
    title: 'Set your SGPA goal for this term',
    line: '8.81 on released marks · end-sems in 40 days',
    cta: 'Set goal',
    to: '/student/progress/goals/new',
    urgency: 58,
    category: 'Goals & study plan',
  },
  { id: 'week', icon: 'calendar', tone: 'ai', title: 'Plan my week', line: '9 free hours Wed to Fri', cta: 'Plan week', to: '/student/kai/day', urgency: 45, category: 'Goals & study plan' },
  {
    id: 'placement',
    icon: 'briefcase',
    tone: 'info',
    title: 'Apply to Infosys SE drive',
    line: 'Matches your profile · closes Fri',
    cta: 'Apply',
    to: '/student/placements',
    urgency: 50,
    category: 'Placements & career',
  },
  { id: 'event', icon: 'event', tone: 'info', title: 'Hackathon sign-ups close Thu', line: 'Tech club · 2 seats left', cta: 'Sign up', to: '/student/events', urgency: 35, category: 'Events & clubs' },
  { id: 'mess', icon: 'restaurant', tone: 'info', title: 'Lunch menu changed', line: 'Paneer today at Mess 2', cta: 'See menu', to: '/student/mess', urgency: 20, category: 'Campus life (mess, hostel)' },
];

export function studentHome(): HomeModel {
  const cards = studentCandidateCards();
  const prefs = loadBriefPrefs();
  const goal = GOALS.find((g) => g.id === prefs.goal);
  return {
    portal: 'student',
    firstName: 'Arjun',
    // The goal set in Tune my brief leads the line, so the brief reads as built around it
    line: `${goal ? `Goal: ${goal.label} · CGPA ${prefs.targetCgpa} · ` : ''}3 classes today · Assignment 2 due Sun`,
    cards: pinFirst(studentPinned(), applyBriefPrefs(cards, prefs)),
    reportTask: 'day',
    includeOptions: [
      { id: 'classes', label: 'Classes and timetable' },
      { id: 'deadlines', label: 'Assignments and deadlines' },
      { id: 'attendance', label: 'Attendance warnings' },
      { id: 'fees', label: 'Fees and dues' },
    ],
    suggestions: ['What should I do first today?', 'Plan my week around the end-sems'],
  };
}

export const greetingFor = (d = new Date()) => {
  const h = d.getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
};

/* ── Admin · Chairman / Registrar / Head (SAMPLE DATA: admin brief, support, intel) ── */
const REC_CARD: Record<string, { icon: IconName; tone: CardTone; title: string; cta: string }> = {
  'r-attn': { icon: 'attendance', tone: 'warning', title: 'Help students clear attendance', cta: 'Open' },
  'r-mech': { icon: 'attendance', tone: 'warning', title: 'Review Mechanical attendance', cta: 'Open' },
  'r-faculty': { icon: 'users', tone: 'warning', title: 'Chase unmarked sessions', cta: 'Open' },
  'r-papers': { icon: 'file', tone: 'danger', title: 'Approve pending question papers', cta: 'Review' },
  'r-seating': { icon: 'exam', tone: 'danger', title: 'Fix exam seating', cta: 'Check' },
  'r-supp': { icon: 'exam', tone: 'warning', title: 'Protect the 20 Dec results date', cta: 'Open' },
  'r-unrec': { icon: 'wallet', tone: 'warning', title: 'Reconcile gateway payments', cta: 'Reconcile' },
  'r-overdue90': { icon: 'wallet', tone: 'danger', title: 'Follow up on 90-day overdue fees', cta: 'Open' },
  'r-fee-escal': { icon: 'support', tone: 'warning', title: 'Clear escalated fee questions', cta: 'Review' },
  'r-nirf': { icon: 'trophy', tone: 'info', title: 'Complete NIRF data', cta: 'Open' },
  'r-timetable': { icon: 'calendar', tone: 'warning', title: 'Close timetable clashes', cta: 'Open' },
};

/** Placement Head: the goal is placementGoalNow() (assigned objective, else the Chairman's g-place goal, 90% by default) */
function placementNowFor() {
  const st = placementNow();
  const t = placementTotals(st);
  const target = placementGoalNow().target;
  return { st, t, target, need: Math.max(0, Math.ceil(FINAL_YEAR * (target / 100)) - t.placed), picks: kaiPicks(st), last: st.reports[0] };
}
/** Dean of Research: publication output (tasks never add papers), target and evidence readiness (one source: researchMeasures) */
function researchNowFor() {
  const m = researchMeasures(assignmentsNow());
  return { plan: m.plan, pubs: m.pubs, target: m.target, unlinked: m.unlinked, tasks: m.tasks };
}
const FORTNIGHT = 14 * 86400000;

/** Cards only one persona gets (role-based brief, 17 Dec 2026). The shared recommendations are filtered by roleAccess focus. */
const PERSONA_CARDS = (): Record<string, HomeCard[]> => {
  const col = groupCollections();
  const nirf = nirfKu();
  const seats = seatFill();
  const nirfDays = daysUntil(nirf.due);
  return {
  super: [
    { id: 'ch-collect', icon: 'wallet', tone: 'danger', title: `Group collections at ${col.label}, goal ${col.targetLabel}`, line: `${col.overdueLabel} overdue · mostly ${col.topInst}`, cta: 'Open fees', to: '/admin/intel/fees', urgency: 99 },
    { id: 'ch-budget', icon: 'chart', tone: 'warning', title: '3 budget heads will overrun by ₹2.40 Cr', line: 'KAI’s reallocation and an order hold cover it; needs your approval', cta: 'Open Budgeting', to: '/admin/budget', urgency: 97 },
    { id: 'ch-nirf', icon: 'trophy', tone: 'info', title: `Ken42 University ${nirf.gap} points from the NIRF ${nirf.goalLabel.toLowerCase()}`, line: `Score ${nirf.score} · predicted ${nirf.rank} (was #${nirf.prevRank}) · School of Design ${nirf.design.gap} from its top 50`, cta: 'Open ranking', to: '/admin/rankings', urgency: 94 },
  ],
  dean: [
    { id: 'dean-tt', icon: 'calendar', tone: 'warning', title: 'Even 2027 timetable not built', line: 'Classes start 6 Jan · all schools', cta: 'Build with KAI', to: '/admin/kai/timetable', urgency: 99 },
    { id: 'dean-fb', icon: 'users', tone: 'info', title: '4 faculty with low student feedback', line: 'Across 3 schools · below 3.2 of 5', cta: 'Open', to: '/admin/intel/academic', urgency: 95 },
    { id: 'dean-naac', icon: 'trophy', tone: 'info', title: 'NAAC: 38 of 96 metrics need proof', line: 'HODs have 6 items overdue', cta: 'Open', to: '/admin/rankings?tab=gaps', urgency: 92 },
  ],
  admin: [
    { id: 'rg-tt', icon: 'calendar', tone: 'warning', title: 'Even 2027 timetable not built', line: 'Classes start 6 Jan', cta: 'Build with KAI', to: '/admin/kai/timetable', urgency: 97 },
  ],
  dept: [
    { id: 'hod-marks', icon: 'check', tone: 'danger', title: '11 courses have not sent internal marks', line: 'School of Computing · due 22 Dec', cta: 'Open marks', to: '/admin/exams/internal', urgency: 99 },
    { id: 'hod-risk', icon: 'users', tone: 'warning', title: '126 of your students need attention', line: 'Attendance and backlogs, Year 2 worst', cta: 'See students', to: '/admin/intel/academic?tab=risk', urgency: 96 },
    { id: 'hod-concern', icon: 'shield', tone: 'info', title: '2 complaints about teachers to handle', line: 'Confidential · the teachers cannot see them', cta: 'Handle', to: '/admin/requests', urgency: 93 },
  ],
  vc: [
    { id: 'vc-nirf', icon: 'trophy', tone: 'warning', title: `NIRF data closes in ${nirfDays} days`, line: `Research and placement figures still missing · estimate ${nirf.score}, predicted ${nirf.rank}`, cta: 'Open ranking', to: '/admin/rankings', urgency: 97 },
    { id: 'vc-adm', icon: 'student', tone: 'info', title: `Seat fill at ${seats.label} for 2027`, line: `${seats.behind.slice(0, 2).join(' and ') || 'No programme'} behind last year`, cta: 'Open admissions', to: '/admin/intel/admissions', urgency: 88 },
  ],
  finance: [
    { id: 'fin-forecast', icon: 'trend-up', tone: 'warning', title: '₹39.94 Cr still to collect by 31 March', line: 'Compare plans: reminders, instalments, 90-day follow-up', cta: 'See scenarios', to: '/admin/intel/fees?tab=forecast', urgency: 96 },
  ],
  exams: [
    { id: 'ex-elig', icon: 'users', tone: 'danger', title: `${ctl(EXAM_FACTS.toDecide).toLocaleString('en-IN')} students still need an eligibility decision`, line: `Hall tickets on ${EXAM_FACTS.hallTickets}`, cta: 'Open eligibility', to: '/admin/exams/eligibility', urgency: 99 },
    { id: 'ex-tt', icon: 'calendar', tone: 'warning', title: 'Build the Even 2027 exam timetable', line: 'KAI asks a few questions, then drafts it', cta: 'Start with KAI', to: '/admin/kai/exam-schedule', urgency: 94 },
  ],
  admissions: [
    { id: 'adm-apps', icon: 'student', tone: 'danger', title: '412 applications waiting for a decision', line: '138 over 7 days, offers lose to rivals', cta: 'Review', to: '/admin/intel/admissions', urgency: 99 },
    { id: 'adm-seats', icon: 'chart', tone: 'warning', title: 'MBA seats 54% filled', line: '96 seats left, 9 weeks to the deadline', cta: 'Open funnel', to: '/admin/intel/admissions', urgency: 93 },
    { id: 'adm-leads', icon: 'support', tone: 'info', title: '1,240 new enquiries this week', line: '310 not contacted in 48 hours', cta: 'Assign', to: '/admin/intel/admissions', urgency: 86 },
  ],
  placement: (() => {
    const p = placementNowFor();
    const out: HomeCard[] = [];
    if (p.picks.length)
      out.push({ id: 'pl-coach', icon: 'users', tone: 'danger', title: `${p.picks.length} final-year students need coaching before January drives`, line: `${p.t.coach} below readiness ${COACH_BELOW} · KAI raises it with the VC on 23 Dec`, cta: 'Pick students to coach', to: '/admin/placement/readiness?coach=1', urgency: 99 });
    if (!p.last || Date.now() - p.last.at > FORTNIGHT)
      out.push({ id: 'pl-report', icon: 'send', tone: 'warning', title: 'Report placement progress to the Vice-Chancellor', line: `${p.t.pct}% placed · ${p.last ? `last reported ${new Date(p.last.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}` : 'not reported yet'}`, cta: 'Report up', to: '/admin?report=1', urgency: 94 });
    out.push({ id: 'pl-nearly', icon: 'target', tone: 'info', title: `${p.t.nearly} students are nearly ready`, line: `A mock interview or résumé review moves them to ready · ${p.need} placements still needed for ${p.target}%`, cta: 'See them', to: '/admin/placement/readiness?band=nearly', urgency: 86 });
    return out;
  })(),
  research: (() => {
    const r = researchNowFor();
    const out: HomeCard[] = [];
    if (r.unlinked)
      out.push({ id: 'rs-unlinked', icon: 'file', tone: 'danger', title: `${r.unlinked} papers are not linked to Scopus author IDs`, line: `About +0.9 on NIRF research · data window closes ${nirfKu().dueLabel}`, cta: 'Assign to faculty', to: '/admin/research/assign?fix=PU', urgency: 99 });
    out.push(
      r.plan
        ? { id: 'rs-plan', icon: 'chart', tone: 'info', title: `Track the ${r.target}-paper target`, line: `${r.pubs} of ${r.target} papers · ${r.tasks.length} tasks with faculty and departments`, cta: 'Open progress', to: '/admin/research/progress', urgency: 92 }
        : { id: 'rs-plan', icon: 'idea', tone: 'warning', title: `Output is ${r.pubs} papers against the ${r.target} target`, line: `${RESEARCH.pubsPrev} last year · no research plan yet`, cta: 'Plan with KAI', to: '/admin/research/dashboard', urgency: 94 },
    );
    out.push({ id: 'rs-rpc', icon: 'trophy', tone: 'info', title: `NIRF research at ${RESEARCH_RPC.today} of 30`, line: `KAI target ${RESEARCH_RPC.target} · gap ${(RESEARCH_RPC.target - RESEARCH_RPC.today).toFixed(1)}`, cta: 'See gaps', to: '/admin/research/gaps', urgency: 88 });
    return out;
  })(),
  cio: [
    ...(gatewayFailing() ? [{ id: 'cio-sync', icon: 'refresh', tone: 'danger', title: 'Payment gateway sync failed twice', line: `Since 06:10 · ${unmatchedNow().txns} payments unmatched`, cta: 'Open systems', to: '/admin/systems', urgency: 99 } as HomeCard] : []),
    { id: 'cio-access', icon: 'shield', tone: 'warning', title: '6 access requests waiting', line: '2 ask for fee data', cta: 'Review', to: '/admin/systems?tab=access', urgency: 92 },
    { id: 'cio-data', icon: 'file', tone: 'info', title: 'NIRF data: 3 fields fail checks', line: 'Student count differs from AISHE', cta: 'Fix', to: '/admin/systems?tab=data', urgency: 84 },
  ],
};
};
const PERSONA_LINE = (): Record<string, string> => {
  const col = groupCollections();
  const seats = seatFill();
  const nirfDays = daysUntil(nirfKu().due);
  return {
  super: `3 institutions · ${col.overdueLabel} overdue · NIRF data closes in ${nirfDays} days`,
  vc: `NIRF data closes in ${nirfDays} days · ${seats.label} of 2027 seats filled`,
  dept: 'School of Computing · 126 students need attention · 11 courses without marks',
  dean: 'All schools · classes start 6 Jan · 699 students need attention',
  finance: `${col.overdueLabel} overdue · ${unmatchedNow().txns ? `${unmatchedNow().txns} payments not matched` : 'every payment matched'}`,
  exams: `End-semester exams start ${EXAM_FACTS.start} · ${ctl(EXAM_FACTS.papersLate)} papers waiting`,
  admissions: `412 applications waiting · ${seats.label} of seats filled`,
  cio: '1 system failing · 6 access requests',
  placement: (() => {
    const p = placementNowFor();
    return `Ken42 University · ${p.t.pct}% of final-year students placed · goal ${p.target}% · ${p.t.coach} need coaching`;
  })(),
  research: (() => {
    const r = researchNowFor();
    return `Ken42 University · ${r.pubs} of ${r.target} papers · ${r.unlinked} not linked · NIRF data closes in ${nirfDays} days`;
  })(),
};
};
const PERSONA_ASK: Record<string, [string, string]> = {
  super: ['How is each institution doing this month?', 'Where will we miss this year’s goals?'],
  dept: ['Which of my students are at risk?', 'Which courses are late with marks?'],
  dean: ['Which schools are behind on outcomes?', 'Which HODs have overdue NAAC evidence?'],
  vc: ['How are we doing against this year’s goals?', 'Where are we weakest for NAAC?'],
  finance: ['What will we collect by 31 March?', 'Which payments are not matched?'],
  exams: ['Which question papers are late?', 'Who is not eligible for exams?'],
  admissions: ['Which programmes are behind on seats?', 'Which enquiries need a call today?'],
  cio: ['What failed overnight?', 'Who has access to fee data?'],
  placement: ['Which programmes are furthest from the placement goal?', 'Who needs coaching before the January drives?'],
  research: ['Which departments are behind on publications?', 'Where is our NIRF research gap?'],
};

export function adminHome(role: AdminRole): HomeModel {
  const st = getBriefState();
  const sup = SUPPORT(role.id);
  const approvals = approvesForOthers(role.key) ? awaitingMe(st, role.id) : [];
  const f = briefFocus(role.key);
  const cards: HomeCard[] =
    role.key !== 'super' && (f === 'all' || f.includes('support'))
      ? [{ id: 'support', icon: 'support', tone: 'danger', title: `Review ${fmtN(sup.escalated)} escalated questions`, line: `${fmtN(sup.pastSla)} open past SLA`, cta: 'Open queue', to: '/admin/requests', urgency: 100 }]
      : [];
  approvals.forEach((d, i) => {
    const rec = recById(d.recId);
    const view = rec && viewFor(rec, d.owner);
    if (rec && view)
      cards.push({
        id: `ap-${rec.id}`,
        icon: 'shield',
        tone: 'info',
        title: `Approve: ${view.title}`,
        line: `Sent up by ${d.owner === 'dept' ? 'the HOD, School of Computing' : 'the Vice-Chancellor'}`,
        cta: 'Review',
        to: `/admin/decisions/${rec.id}`,
        urgency: 95 - i,
      });
  });
  (PERSONA_CARDS()[role.key] ?? []).forEach((c) => cards.push(c));
  const bc = budgetCard(role.key);
  if (bc) cards.push(bc);
  const ac = alertCard(role.key);
  if (ac) cards.push(ac);
  targetCards(role.key).forEach((c) => cards.push(c));
  assignCards(role.key).forEach((c) => cards.push(c));
  briefFor(st, role.id).filter((r) => inFocus(role.key, r.rec.category)).forEach((r, i) => {
    if (approvals.some((d) => d.recId === r.rec.id)) return;
    const m = REC_CARD[r.rec.id] ?? { icon: 'idea' as IconName, tone: 'info' as CardTone, title: 'Review recommendation', cta: 'Open' };
    const pending = decisionFor(st, role.id, r.rec.id);
    // A KAI recommendation is an insight: it carries its evidence, impact, owner and who hears if it is not done
    const up = upOf(role.key);
    const insight: CardInsight = {
      evidence: r.view.happened,
      source: r.rec.raisedBy,
      impact: impactLabel(r.rec, r.value),
      responsible: r.view.owner,
      escalation: up ? `Due ${r.view.due}. If not acted on by then, KAI raises it with ${personName(up)}.` : `Due ${r.view.due}. It stays on your cockpit until it is decided.`,
      short: up ? `→ ${levelOf(up)}, ${r.view.due}` : `Due ${r.view.due} · last step`,
    };
    cards.push({ id: r.rec.id, icon: m.icon, tone: m.tone, title: m.title, line: r.view.title, cta: m.cta, to: pending?.status === 'pending' ? `/admin/decisions/${r.rec.id}` : r.view.link.to, urgency: 90 - i, insight });
  });
  return {
    portal: 'admin',
    firstName: role.name
      .replace(/^Dr\.\s*/, 'Dr. ')
      .split(' ')
      .slice(0, 2)
      .join(' '),
    line: PERSONA_LINE()[role.key] ?? `${fmtN(sup.pastSla)} late replies${approvals.length ? ` · ${approvals.length} approval${approvals.length === 1 ? '' : 's'} waiting` : ''}`,
    cards: rank(cards),
    reportTask: 'brief',
    includeOptions: [],
    suggestions: PERSONA_ASK[role.key] ?? ['Which requests are past SLA?', 'What is overdue in fees?'],
  };
}

/** KAI's spend alerts: Finance checks the payments, the HOD answers for their departments. */
function alertCard(roleKey: string): HomeCard | null {
  if (roleKey !== 'finance' && roleKey !== 'dept') return null;
  const st = budgetNow();
  const open = scopedAlerts(roleKey).filter((a) => (roleKey === 'dept' ? st.alerts[a.id]?.state !== 'replied' : !st.alerts[a.id] || ['asked', 'replied'].includes(st.alerts[a.id].state)));
  if (!open.length) return null;
  const n = open.length === 1 ? '1 payment' : `${open.length} payments`;
  const atRisk = open.reduce((x, a) => x + a.atRisk, 0);
  const insight: CardInsight = {
    evidence: `${n} in ${new Set(open.map((a) => a.deptId)).size} departments look wrong: ${[...new Set(open.map((a) => a.kind.toLowerCase()))].join(', ')}`,
    source: 'Budgeting · ERP payments checked by KAI',
    impact: `₹${(atRisk * 100).toFixed(2)} lakh could be paid in error at the next payment run`,
    responsible: roleKey === 'finance' ? 'Ms. Priya Nair, Finance Head' : 'Dr. Suresh Rao, HOD',
    escalation: roleKey === 'finance' ? 'Not cleared within 3 days: KAI lists them on the Chairman’s cockpit and holds the payments.' : 'No answer within 3 days: Finance holds the payment and tells the Dean.',
    short: roleKey === 'finance' ? '→ Chairman, in 3 days' : '→ Finance and Dean, in 3 days',
  };
  return roleKey === 'finance'
    ? { id: 'budget-alerts', icon: 'alert', tone: 'warning', title: `KAI flagged ${n} to check`, line: ((x) => x.charAt(0).toUpperCase() + x.slice(1))(open.map((a) => a.kind.toLowerCase()).filter((x, i, xs) => xs.indexOf(x) === i).join(', ')), cta: 'Check them', to: '/admin/budget?tab=actuals', urgency: 92, insight }
    : { id: 'budget-alerts', icon: 'alert', tone: 'warning', title: `Finance may ask about ${n} in your departments`, line: open.map((a) => a.title).slice(0, 1).join(''), cta: 'Answer', to: '/admin/budget?tab=actuals', urgency: 88, insight };
}

/** Work the Chairman assigned that is with this person now; for the Chairman, replies that came back. */
function assignCards(roleKey: string): HomeCard[] {
  if (roleKey === 'super') {
    const week = Date.now() - 7 * 86400000;
    return Object.values(assignmentsNow())
      .filter((a) => !a.parentId && a.status === 'done' && a.steps[a.steps.length - 1].at > week)
      .map((a) => {
        const last = a.steps[a.steps.length - 1];
        return { id: `assign-${a.id}`, icon: 'check', tone: 'success', title: `Done: ${a.title}`, line: `${shortName(last.by)}: ${last.note ?? ''}`, cta: 'See the reply', to: `/admin/assigned/${a.id}`, urgency: 98 };
      });
  }
  // Work with this person is shown once, in "Assigned to you" above For you today (shared work model)
  return [];
}

/** A 2027-28 target waiting for this role: the VC reviews, the Chairman approves, the owner revises one sent back. */
function targetCards(roleKey: string): HomeCard[] {
  const st = targetsNow();
  return waitingFor(roleKey, st).map((d) => {
    const e = st[d.id];
    const v = fmtTarget(d.id, e.proposed ?? e.value);
    const from = d.ownerName.split(',')[0];
    return roleKey === 'super'
      ? { id: `target-${d.id}`, icon: 'target', tone: 'warning', title: `Approve the 2027-28 target: ${d.label.toLowerCase()}`, line: `${v} · from ${from}${e.status === 'withChairman' && d.owner !== 'vc' ? ', reviewed by the Vice-Chancellor' : ''}`, cta: 'Review', to: d.module, urgency: 91 }
      : roleKey === 'vc'
        ? { id: `target-${d.id}`, icon: 'target', tone: 'info', title: `Review the 2027-28 target: ${d.label.toLowerCase()}`, line: `${v} proposed by ${from}`, cta: 'Review', to: d.module, urgency: 89 }
        : { id: `target-${d.id}`, icon: 'target', tone: 'danger', title: `Your 2027-28 target was sent back`, line: `${d.label}: ${e.note ?? 'see the note'}`, cta: 'Revise', to: d.module, urgency: 93 };
  });
}

/** The 2027-28 budget step waiting for this role, counted live from the budget cycle (none for the Chairman: his own card covers it). */
function budgetCard(roleKey: string): HomeCard | null {
  const actor = actorFor(roleKey);
  if (!actor || roleKey === 'super') return null;
  const st = budgetNow();
  const n = scopeDepts(roleKey).filter((d) => canAct(actor, statusOf(st, d.id))).length;
  if (!n) return null;
  const many = n === 1 ? '1 department' : `${n} departments`;
  const c =
    actor === 'hod'
      ? { title: 'Submit your 2027-28 budget proposal', line: `${many} not sent · due 15 Jan · KAI can fill it`, cta: 'Open Budgeting', tone: 'warning' as const, urgency: 94 }
      : actor === 'dean'
        ? { title: `${n} budget ${n === 1 ? 'proposal' : 'proposals'} to review`, line: '2027-28 · your review is due 22 Jan', cta: 'Review', tone: 'info' as const, urgency: 90 }
        : actor === 'finance'
          ? { title: `${many} waiting for your budget figures`, line: '2027-28 · above expected income, KAI suggests cuts', cta: 'Set figures', tone: 'warning' as const, urgency: 90 }
          : { title: `${many} ready for budget approval`, line: '2027-28 · Finance has set the figures', cta: 'Review', tone: 'info' as const, urgency: 89 };
  return { id: 'budget-step', icon: 'wallet', to: '/admin/budget?tab=planning', ...c };
}
