import { useSyncExternalStore } from 'react';
import { CAMPUS } from '@/data/admin/group.sample';
import { assign, assignmentsNow, setProgress, type Assignment } from '@/screens/admin/assign/assignStore';

/**
 * The retention journey across every portal (review 18 Dec 2026, section 7: "demonstrate how they interact"):
 * Chairman sets retention 96% → Vice-Chancellor asks KAI for a recovery plan and approves it → Dean and HOD receive
 * department interventions and the at-risk cohort → HOD hands the cohort to a faculty mentor → faculty mentor holds
 * mentoring and remedial sessions and sends each student a personalised plan → the student works through the plan
 * in KAI → the Chairman's cockpit tracks what the interventions did to attendance and retention.
 *
 * One store in localStorage, read by the admin, faculty and student portals (same origin), kept in step across tabs.
 */

export type Mentee = {
  id: string;
  name: string;
  programme: string;
  /** Why KAI flagged the student */
  reason: string;
  /** Attendance when flagged, % */
  attendance: number;
  risk: 'High' | 'Medium';
  /** The personalised plan KAI drafts for the student, step by step */
  plan: string[];
};

/** The mentor the HOD assigns the cohort to: the faculty portal's own user */
export const MENTOR = 'Dr. Mallika K';
/** The student portal's own user is in the cohort */
export const STUDENT_ID = 'CS23-018';
/** KAI's group-wide early-warning count; the cohort below is the HOD's department share shown in full */
export const GROUP_AT_RISK = 142;
export const RETENTION_NOW = 94.2;
export const RETENTION_TARGET = 96;

export const COHORT: Mentee[] = [
  {
    id: 'CS23-018',
    name: 'Arjun R',
    programme: 'B.Tech CS · Semester 6',
    reason: 'Attendance fell from 82% to 71% in 4 weeks; 2 assignments late in Data Structures',
    attendance: 71,
    risk: 'High',
    plan: ['Meet your mentor, Dr. Mallika K, on Tuesday at 15:00', 'Attend the Data Structures remedial session on Thursday at 14:00', 'Finish the 20-question practice set KAI prepared on trees and graphs', 'Reach 75% attendance in every course by 20 January'],
  },
  {
    id: 'CS23-027',
    name: 'Aarav Mehta',
    programme: 'B.Tech CS · Semester 6',
    reason: 'Attendance 64.3% in Computer Networks; below the 65% minimum',
    attendance: 64,
    risk: 'High',
    plan: ['Meet your mentor weekly on Mondays', 'Attend two make-up sessions of Computer Networks', 'Apply for condonation with the medical note before 10 January', 'Reach 75% attendance by the end of term'],
  },
  {
    id: 'AI22-008',
    name: 'Sana Fernandes',
    programme: 'B.Tech AI and ML · Semester 5',
    reason: 'Attendance 66.7% in Machine Learning; approved OD not yet credited',
    attendance: 67,
    risk: 'Medium',
    plan: ['Upload the OD letter so it is credited', 'Attend the Machine Learning remedial session on Wednesday', 'Check in with your mentor every two weeks'],
  },
  {
    id: 'BCA22-015',
    name: 'Vikram Joshi',
    programme: 'BCA · Semester 5',
    reason: 'Two internal assessments missed; no LMS activity for 12 days',
    attendance: 69,
    risk: 'High',
    plan: ['Meet your mentor this week', 'Take the two missed internal assessments in the re-test window', 'Log in to the course page and finish week 9 and 10 materials', 'Reach 75% attendance by the end of term'],
  },
  {
    id: 'CS23-041',
    name: 'Meera Pillai',
    programme: 'B.Tech CS · Semester 6',
    reason: 'Fee instalment overdue 34 days and attendance down 9 points; possible financial stress',
    attendance: 73,
    risk: 'Medium',
    plan: ['Meet your mentor this week', 'Talk to the accounts office about an instalment plan (KAI booked a slot for Friday)', 'Attend the Operating Systems remedial session'],
  },
  {
    id: 'CS24-007',
    name: 'Rohan Das',
    programme: 'B.Tech CS · Semester 4',
    reason: 'Failed 2 mid-semester papers; attendance steady at 78%',
    attendance: 78,
    risk: 'Medium',
    plan: ['Attend the Discrete Mathematics remedial sessions on Tuesday and Friday', 'Finish the KAI practice sets before the end-semester exams', 'Meet your mentor every two weeks'],
  },
];

export type Session = { kind: 'Mentoring' | 'Remedial'; at: number; note?: string };
export type JourneyState = {
  /** Chairman approved the objective (Strategic Goals) */
  objectiveAt?: number;
  /** Vice-Chancellor approved KAI's recovery plan (Agentic Tasks) */
  planAt?: number;
  /** Dean and HOD received the department interventions and the cohort */
  deptsAt?: number;
  /** HOD assigned the cohort to the faculty mentor */
  facultyAt?: number;
  /** Faculty: sessions held, by student */
  sessions: Record<string, Session[]>;
  /** Faculty sent the personalised plan to the student */
  planSent: Record<string, number>;
  /** Student: plan steps done, by student */
  steps: Record<string, number[]>;
  /**
   * Weekly outcome records (Gap 2, 21 Dec): the measured attendance of each flagged student. Sessions and plan steps
   * never move attendance or retention by themselves; only a recorded week does. In this prototype the week is
   * SIMULATED from the work done (see recordWeek); production reads it from the attendance register.
   */
  weeks?: WeekRecord[];
};
/** One week's measured (simulated) attendance, by student */
export type WeekRecord = { at: number; by: string; attendance: Record<string, number>; simulated: true };

const KEY = 'vedhra.journey.retention.v1';
const empty = (): JourneyState => ({ sessions: {}, planSent: {}, steps: {}, weeks: [] });
function load(): JourneyState {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...empty(), ...JSON.parse(raw) } : empty();
  } catch {
    return empty();
  }
}
let state = load();
const subs = new Set<() => void>();
function save(next: JourneyState) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage full or blocked: keep it in memory */
  }
  subs.forEach((f) => f());
  // Sessions and plan steps move the shared outcome metrics (tasks → department action → plan → objective)
  syncShared();
}
// Another tab (the faculty or student portal) changed it
if (typeof window !== 'undefined')
  window.addEventListener('storage', (e) => {
    if (e.key === KEY) {
      state = load();
      subs.forEach((f) => f());
    }
  });
const subscribe = (f: () => void) => (subs.add(f), () => subs.delete(f));
export const journeyNow = () => state;
export const useJourney = () => useSyncExternalStore(subscribe, journeyNow, journeyNow);

export const markObjective = () => save({ ...state, objectiveAt: state.objectiveAt ?? Date.now() });
export const markPlan = () => save({ ...state, objectiveAt: state.objectiveAt ?? Date.now(), planAt: state.planAt ?? Date.now() });
export const markDepts = () => save({ ...state, deptsAt: state.deptsAt ?? Date.now() });
export const assignToFaculty = () => save({ ...state, facultyAt: state.facultyAt ?? Date.now() });
export function logSession(id: string, kind: Session['kind'], note?: string) {
  save({ ...state, sessions: { ...state.sessions, [id]: [...(state.sessions[id] ?? []), { kind, at: Date.now(), note: note?.trim() || undefined }] } });
}
export const sendPlan = (id: string) => save({ ...state, planSent: { ...state.planSent, [id]: state.planSent[id] ?? Date.now() } });
export function toggleStep(id: string, i: number) {
  const cur = state.steps[id] ?? [];
  save({ ...state, steps: { ...state.steps, [id]: cur.includes(i) ? cur.filter((x) => x !== i) : [...cur, i] } });
}
export const resetJourney = () => save(empty());

/** Where the journey has got to, as the six stages of the review */
export function stagesOf(st = state) {
  const held = Object.values(st.sessions).reduce((n, s) => n + s.length, 0);
  const sent = Object.keys(st.planSent).length;
  const started = Object.values(st.steps).filter((s) => s.length > 0).length;
  return [
    { who: 'Chairman', what: `Sets retention to ${RETENTION_TARGET}%`, done: !!st.objectiveAt },
    { who: 'Vice-Chancellor', what: 'Asks KAI for a recovery plan and approves it', done: !!st.planAt },
    { who: 'Dean and HOD', what: 'Receive department interventions and the at-risk cohort', done: !!st.deptsAt },
    { who: 'Faculty', what: `Mentoring and remedial sessions · ${held} held`, done: !!st.facultyAt && held > 0 },
    { who: 'Student', what: `Personalised plans · ${sent} sent, ${started} started`, done: started > 0 },
    { who: 'Chairman’s Cockpit', what: 'Tracks intervention effect on attendance and retention', done: started > 0 },
  ];
}

/* ── Predicted and achieved (Gap 2) ──
 * PREDICTED: KAI's estimate from the work done: a supported student (a session held and the plan sent) recovers +2
 * attendance points a session and +1.5 a plan step done, up to +12. It is a forecast and is shown dashed.
 * ACHIEVED: the measured attendance in the latest weekly record (simulated here: each supported student realises
 * REALISATION of the gain KAI predicted at the time of the record). Only achieved figures move retention, the targets,
 * the objective and the cockpit. */
export const REALISATION = 0.75;
/** At-risk students group-wide each cohort student stands for */
const SHARE = GROUP_AT_RISK / COHORT.length;
/** Of the at-risk students a recovered cohort student stands for, the share KAI expects to stay into year two */
const STAY = 0.25;
/** Group first-year cohort and retained students before the journey (group.sample.js: 1,390 of 1,476 = 94.2%) */
const BASE_COHORT = (CAMPUS as { cohort: number }[]).reduce((n, c) => n + c.cohort, 0);
const BASE_RETAINED = (CAMPUS as { retained: number }[]).reduce((n, c) => n + c.retained, 0);
/** The campus the cohort studies at (Computing, Ken42 University Bengaluru): measured gains are credited there */
export const COHORT_CAMPUS = 'ku-blr';
const r1 = (x: number) => Math.round(x * 10) / 10;
/** Students kept into year two group-wide for this many recovered cohort students */
const keptFor = (recovered: number) => Math.round(recovered * SHARE * STAY);
const retentionFor = (recovered: number) => r1(((BASE_RETAINED + keptFor(recovered)) / BASE_COHORT) * 100);

function predictedGain(st: JourneyState, id: string) {
  const n = st.sessions[id]?.length ?? 0;
  const done = st.steps[id]?.length ?? 0;
  return n > 0 && !!st.planSent[id] ? Math.min(12, n * 2 + done * 1.5) : 0;
}
/** Latest measured week, if any */
export const latestWeek = (st = state) => (st.weeks?.length ? st.weeks[st.weeks.length - 1] : undefined);

/**
 * Did the interventions work? Per student and in total, with predicted (KAI estimate) and achieved (measured) apart.
 * `now` is the measured attendance; `predicted` is KAI's estimate. `retention` is achieved first-year retention;
 * `predictedRetention` is what KAI expects if every prediction comes true.
 */
export function outcomeOf(st = state) {
  const wk = latestWeek(st);
  const rows = COHORT.map((m) => {
    const n = st.sessions[m.id]?.length ?? 0;
    const sent = !!st.planSent[m.id];
    const done = st.steps[m.id]?.length ?? 0;
    const supported = n > 0 && sent;
    const predicted = r1(m.attendance + predictedGain(st, m.id));
    const now = r1(wk?.attendance[m.id] ?? m.attendance);
    const target = Math.max(75, m.attendance + 5);
    return { ...m, sessions: n, planSent: sent, stepsDone: done, supported, predicted, now, target, measured: !!wk, resolved: now >= target };
  });
  const sup = rows.filter((r) => r.supported);
  const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
  const recovered = rows.filter((r) => r.attendance < 75 && r.now >= 75).length;
  const predictedRecovered = rows.filter((r) => r.attendance < 75 && r.predicted >= 75).length;
  return {
    rows,
    supported: sup.length,
    sessions: rows.reduce((n, r) => n + r.sessions, 0),
    /** Achieved: measured attendance change among supported students, students back above 75%, students resolved */
    gainSupported: r1(avg(sup.map((r) => r.now - r.attendance))),
    recovered,
    resolved: rows.filter((r) => r.resolved).length,
    retention: retentionFor(recovered),
    retentionDelta: r1(retentionFor(recovered) - RETENTION_NOW),
    kept: keptFor(recovered),
    /** Predicted (KAI estimate, not yet measured) */
    predictedGain: r1(avg(sup.map((r) => r.predicted - r.attendance))),
    predictedRecovered,
    predictedRetention: retentionFor(predictedRecovered),
    /** When the latest week was recorded (undefined: nothing measured since the journey started) */
    measuredAt: wk?.at,
    weeks: st.weeks?.length ?? 0,
  };
}
/** Extra students retained into year two on a campus because of the journey (measured): the cockpit and targets add them */
export const retainedExtra = (campusId: string, st = state) => (campusId === COHORT_CAMPUS ? keptFor(outcomeOf(st).recovered) : 0);

/**
 * Record this week's outcome (SIMULATED for the prototype; production reads the attendance register): each supported
 * student realises REALISATION of KAI's predicted gain; a student not supported stays where they were. Measured values
 * never go down because of a record (a later week starts from the higher of the two).
 */
export function recordWeek(by: string) {
  const prev = latestWeek();
  const attendance = Object.fromEntries(
    COHORT.map((m) => {
      const sim = r1(m.attendance + predictedGain(state, m.id) * REALISATION);
      return [m.id, Math.max(sim, prev?.attendance[m.id] ?? m.attendance)];
    }),
  );
  save({ ...state, weeks: [...(state.weeks ?? []), { at: Date.now(), by, attendance, simulated: true }] });
}

/* ───────────────────────── Journey 1 on the shared work model (section B) ─────────────────────────
 * The Chairman's objective, the VC's plan, the department actions and the mentor tasks are all items in assignStore.
 * Every item of this journey carries `topic` RETENTION_TOPIC and `data.journey`:
 *   'retention-objective'  the Chairman's objective, held by the VC (metric: first-year retention)
 *   'retention-plan'       the recovery plan, held by the Dean (metric: first-year retention, KAI estimate)
 *   'retention-action'     one department's intervention, held by its HOD (metric: cohort recovered, 0 → 100 %)
 *   'retention-mentee'     one student handed to a faculty mentor, held by 'faculty' (metric: the student's attendance)
 * Faculty and Student portals: read mentee tasks with `mentorTasks()` / `menteeTask(studentId)`; keep calling
 * logSession, sendPlan and toggleStep: each call moves the metrics up the chain (syncShared), so the HOD, Dean, VC and
 * the Chairman's cockpit see the outcome, not task counts.
 */
export const RETENTION_TOPIC = `Retention to ${RETENTION_TARGET}%`;
export type Slot = { course: string; day: string; time: string; room: string; teacher: string };
/** The data a mentee task carries (Assignment.data) */
export type MenteeData = { journey: 'retention-mentee'; studentId: string; mentor: string; slot: Slot; cause: Cause };

export type Cause = 'Attendance falling' | 'Failed or missed assessments' | 'Low LMS activity and logins' | 'Fee stress';
/** Group-wide early-warning groups (sum = GROUP_AT_RISK) */
export const CAUSE_GROUPS: { cause: Cause; students: number; intervention: string; owner: string }[] = [
  { cause: 'Attendance falling', students: 58, intervention: 'Mentor check-in within a week; make-up and remedial sessions', owner: 'HODs with faculty mentors' },
  { cause: 'Failed or missed assessments', students: 34, intervention: 'Remedial sessions before the re-test window; KAI practice sets', owner: 'HODs with course teachers' },
  { cause: 'Low LMS activity and logins', students: 29, intervention: 'Re-engagement call within 48 hours; weekly LMS goals', owner: 'Faculty mentors' },
  { cause: 'Fee stress', students: 21, intervention: 'Instalment talk with accounts; mentor check-in', owner: 'Finance Head with mentors' },
];
export const CAUSE_OF: Record<string, Cause> = {
  'CS23-018': 'Attendance falling',
  'CS23-027': 'Attendance falling',
  'AI22-008': 'Attendance falling',
  'BCA22-015': 'Low LMS activity and logins',
  'CS23-041': 'Fee stress',
  'CS24-007': 'Failed or missed assessments',
};
/** KAI's default remedial slot for each student (the HOD can change it) */
export const DEFAULT_SLOT: Record<string, Slot> = {
  'CS23-018': { course: 'Data Structures remedial', day: 'Thursday', time: '14:00', room: 'CS-204', teacher: 'Dr. Ravi Shankar' },
  'CS23-027': { course: 'Computer Networks make-up', day: 'Monday', time: '15:00', room: 'CS-204', teacher: 'Prof. Rahul Shetty' },
  'AI22-008': { course: 'Machine Learning remedial', day: 'Wednesday', time: '14:00', room: 'CS-206', teacher: 'Dr. Kavya Menon' },
  'BCA22-015': { course: 'Re-test preparation (internal assessments)', day: 'Tuesday', time: '15:00', room: 'CS-206', teacher: 'Dr. Neha Gupta' },
  'CS23-041': { course: 'Operating Systems remedial', day: 'Friday', time: '11:00', room: 'CS-204', teacher: 'Prof. Rahul Desai' },
  'CS24-007': { course: 'Discrete Mathematics remedial', day: 'Tuesday', time: '14:00', room: 'CS-206', teacher: 'Dr. Ravi Shankar' },
};

/** Early-warning signals per student, refreshed daily at 06:00 from attendance, marks, fees, LMS, logins and submissions */
export type Signals = { attendance: number; attDrop: number; marks: number; failed: number; feeOverdueDays: number; lmsIdleDays: number; logins14: number; lateSubs: number };
export const SIGNALS: Record<string, Signals> = {
  'CS23-018': { attendance: 71, attDrop: 11, marks: 48, failed: 0, feeOverdueDays: 0, lmsIdleDays: 4, logins14: 5, lateSubs: 2 },
  'CS23-027': { attendance: 64, attDrop: 6, marks: 61, failed: 0, feeOverdueDays: 0, lmsIdleDays: 6, logins14: 3, lateSubs: 1 },
  'AI22-008': { attendance: 67, attDrop: 4, marks: 66, failed: 0, feeOverdueDays: 0, lmsIdleDays: 2, logins14: 9, lateSubs: 0 },
  'BCA22-015': { attendance: 69, attDrop: 6, marks: 42, failed: 0, feeOverdueDays: 0, lmsIdleDays: 12, logins14: 1, lateSubs: 3 },
  'CS23-041': { attendance: 73, attDrop: 9, marks: 63, failed: 0, feeOverdueDays: 34, lmsIdleDays: 4, logins14: 7, lateSubs: 1 },
  'CS24-007': { attendance: 78, attDrop: 0, marks: 38, failed: 2, feeOverdueDays: 0, lmsIdleDays: 3, logins14: 8, lateSubs: 1 },
};
/** Daily risk score 0–100 and what drove it */
export function riskOf(id: string) {
  const x = SIGNALS[id];
  if (!x) return { score: 0, parts: [] as [string, number][] };
  const parts: [string, number][] = [
    ['Attendance', Math.min(35, Math.max(0, 75 - x.attendance) * 4 + x.attDrop * 1.5)],
    ['Marks', Math.min(20, x.marks < 50 ? (50 - x.marks) * 1.2 + 10 : x.marks < 60 ? 5 : 0) + x.failed * 5],
    ['Fees', x.feeOverdueDays > 30 ? 15 : x.feeOverdueDays > 0 ? 8 : 0],
    ['LMS activity', x.lmsIdleDays >= 10 ? 15 : x.lmsIdleDays >= 5 ? 8 : 0],
    ['Logins', x.logins14 < 4 ? 8 : 0],
    ['Submissions', Math.min(10, x.lateSubs * 4)],
  ];
  return { score: Math.round(Math.min(100, parts.reduce((n, [, v]) => n + v, 0))), parts };
}

const isJ = (a: Assignment, j: string) => (a.data as { journey?: string } | undefined)?.journey === j;
/** The Chairman's retention objective (held by the VC), the Dean's plan and the HODs' actions */
export const retentionObjective = (st = assignmentsNow()) => Object.values(st).find((a) => isJ(a, 'retention-objective'));
export const retentionPlan = (st = assignmentsNow()) => Object.values(st).find((a) => isJ(a, 'retention-plan'));
export const retentionActions = (st = assignmentsNow()) => Object.values(st).filter((a) => isJ(a, 'retention-action'));
/** The action the Computing HOD (the HOD with a login) holds, the parent of the mentee tasks */
export const hodAction = (st = assignmentsNow()) => retentionActions(st).find((a) => a.holder === 'dept');
/** Every mentee task (one per student) the HOD assigned to faculty; data is MenteeData */
export const mentorTasks = (st = assignmentsNow()) => Object.values(st).filter((a) => isJ(a, 'retention-mentee'));
/** A student's mentee task, if the HOD has assigned one */
export const menteeTask = (studentId: string, st = assignmentsNow()) => mentorTasks(st).find((a) => (a.data as MenteeData).studentId === studentId);

/**
 * HOD: hand students to a mentor with a remedial slot each. One shared `task` per student to the mentor ('faculty',
 * Dr. Mallika K), under the HOD's department action when the VC's plan created one.
 */
export function assignMentees(rows: { id: string; slot: Slot }[], by = 'dept') {
  const parent = hodAction();
  const ids = rows
    .filter((r) => !menteeTask(r.id))
    .map((r) => {
      const m = COHORT.find((c) => c.id === r.id)!;
      const data: MenteeData = { journey: 'retention-mentee', studentId: m.id, mentor: MENTOR, slot: r.slot, cause: CAUSE_OF[m.id] };
      return assign(
        {
          itemId: `ret-mentee-${m.id}`,
          kind: 'task',
          topic: RETENTION_TOPIC,
          parentId: parent?.id,
          title: `Mentor ${m.name} (${m.id}) and run the remedial slot`,
          area: 'Academic',
          happened: m.reason,
          recommend: `Mentoring weekly; remedial: ${r.slot.course}, ${r.slot.day} ${r.slot.time}, room ${r.slot.room} (${r.slot.teacher}). Open KAI’s plan, log each session and send the student the plan.`,
          link: '/students/mentoring',
          metric: { label: `Attendance of ${m.name}`, unit: '%', baseline: m.attendance, target: Math.max(75, m.attendance + 5), current: m.attendance },
          data,
        },
        by,
        'faculty',
        `Mentor: ${MENTOR}. Remedial slot ${r.slot.day} ${r.slot.time}, ${r.slot.room}.`,
      );
    });
  assignToFaculty();
  // The early warning's HOD task tracks how many flagged students now have a mentor
  const withMentor = mentorTasks().length;
  for (const t of Object.values(assignmentsNow()).filter((a) => isJ(a, 'ew-hod') && a.metric && a.metric.current !== Math.min(withMentor, a.metric.target)))
    setProgress(t.id, Math.min(withMentor, t.metric!.target), by, `${Math.min(withMentor, t.metric!.target)} of ${t.metric!.target} flagged students have a mentor and a remedial slot`);
  return ids;
}

/** Remedial and mentoring attendance against recovery, by cause group: achieved (measured) and predicted apart */
export function effectivenessByCause(st = state) {
  const out = outcomeOf(st);
  return (Object.keys(CAUSE_OF).length ? CAUSE_GROUPS : []).map((g) => {
    const rows = out.rows.filter((r) => CAUSE_OF[r.id] === g.cause);
    const remedial = rows.reduce((n, r) => n + (st.sessions[r.id] ?? []).filter((x) => x.kind === 'Remedial').length, 0);
    const mentoring = rows.reduce((n, r) => n + (st.sessions[r.id] ?? []).filter((x) => x.kind === 'Mentoring').length, 0);
    const mean = (f: (r: (typeof rows)[number]) => number) => (rows.length ? Math.round((rows.reduce((n, r) => n + f(r), 0) / rows.length) * 10) / 10 : 0);
    const gain = mean((r) => r.now - r.attendance);
    const predictedGain = mean((r) => r.predicted - r.attendance);
    const recovered = rows.filter((r) => r.resolved).length;
    const working = !rows.length ? 'No students here' : recovered > 0 ? 'Working' : gain > 0 ? 'Early signs' : predictedGain > 0 ? 'Predicted only' : remedial + mentoring > 0 ? 'Not measured yet' : 'Not started';
    return { ...g, cohort: rows.length, remedial, mentoring, gain, predictedGain, recovered, working };
  });
}

/** Every item that carries first-year retention as its measure (objective, plan, the Dean's early-warning task) */
export const RETENTION_METRIC = 'First-year retention';
/**
 * Move the shared metrics from what was MEASURED; runs after every change to this store. Sessions and plan steps
 * change only the predicted figures; a recorded week changes the measured attendance, the HOD's cohort recovered and
 * first-year retention on every item that measures it.
 */
let syncing = false;
function syncShared() {
  if (syncing) return;
  syncing = true;
  try {
    const out = outcomeOf(state);
    const note = out.measuredAt ? `Week recorded (simulated): ` : '';
    for (const t of mentorTasks()) {
      const r = out.rows.find((x) => x.id === (t.data as MenteeData).studentId);
      if (r && t.metric && t.metric.current !== r.now) setProgress(t.id, r.now, 'kai', `${note}${r.name}: attendance ${r.now}% measured (KAI predicted ${r.predicted}%)`, false);
    }
    // The student's learning plan (learning/actions.ts, item fs-plan-<id>) follows the same measured attendance
    for (const t of Object.values(assignmentsNow()).filter((x) => x.itemId.startsWith('fs-plan-') && x.metric && x.status === 'open')) {
      const r = out.rows.find((x) => t.itemId === `fs-plan-${x.id}`);
      if (r && t.metric!.current !== r.now) setProgress(t.id, r.now, 'kai', `${note}attendance ${r.now}% measured (KAI predicted ${r.predicted}%)`, false);
    }
    // The HOD's department action: share of its flagged students who reached their attendance target (measured)
    const act = hodAction();
    const pct = Math.round((out.resolved / COHORT.length) * 100);
    if (act?.metric && act.metric.current !== pct) setProgress(act.id, pct, 'kai', `${note}${out.resolved} of ${COHORT.length} flagged students reached their attendance target (measured)`, false);
    // First-year retention, achieved, on every item that measures it: one figure with the targets and the cockpit
    for (const a of Object.values(assignmentsNow()).filter((x) => x.metric?.label === RETENTION_METRIC && x.metric.current !== out.retention))
      setProgress(a.id, out.retention, 'kai', `${note}first-year retention ${out.retention}% achieved (${out.recovered} cohort students back above 75%; KAI predicts ${out.predictedRetention}%)`, false);
  } finally {
    syncing = false;
  }
}
/** Re-run the roll-up (after the HOD assigns, or the VC assigns the plan) */
export const syncRetention = () => syncShared();
