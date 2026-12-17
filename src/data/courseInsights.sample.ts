/**
 * SAMPLE DATA for F02.12 Course · AI Insights (Figma 113:16930). Not real records.
 * PSY-301 copy is from the frame; PSY-512 and PSY-503 are invented in the same shape. PSY-305L has
 * no roster, so it has no student signals yet.
 * Students are listed by rules the faculty member can change ("Change rules"); the list is
 * recomputed from these signals.
 */
import type { KaiPrompt } from '@/components/controls';

export type StudentSignal = {
  id: string;
  name: string;
  initials: string;
  attendance: number;
  /** Quizzes or assignments missed out of the last 3 */
  missedOfLast3: number;
  daysSinceLogin: number;
  /** Extra context KAI noticed, shown after the matched reasons (not a rule) */
  note?: string;
};

export type AttentionRules = {
  attendanceOn: boolean;
  attendanceBelow: number;
  missedOn: boolean;
  missedAtLeast: number;
  loginOn: boolean;
  loginDays: number;
};

export const DEFAULT_RULES: AttentionRules = {
  attendanceOn: true,
  attendanceBelow: 75,
  missedOn: true,
  missedAtLeast: 2,
  loginOn: true,
  loginDays: 10,
};

export type ItemAnalysis = {
  id: string;
  label: string;
  correct: number;
  /** KAI note under a weak item */
  note?: string;
};

export type SuggestedAction = {
  id: 'practice' | 'warmup' | 'checkins';
  title: string;
  meta: string;
  steps: string[];
  /** Where the draft opens; check-ins open the bulk draft dialog instead */
  to?: string;
};

export type AiUseEntry = { what: string; when: string };

export type CourseInsightsData = {
  prompts: KaiPrompt[];
  launcher: [string, string];
  students: StudentSignal[];
  quiz?: { title: string; meta: string; to: string; items: ItemAnalysis[] };
  actions: SuggestedAction[];
  aiUse: AiUseEntry[];
  checkInSource: string;
};

const checkin = (first: string, reason: string, course: string) =>
  `Hi ${first}, I noticed ${reason} in ${course}. Is anything getting in the way? Reply here or see me after the next lecture and we can work out a plan together.`;

export const draftCheckIn = (st: StudentSignal, reasons: string[], courseTitle: string) =>
  checkin(st.name.split(' ')[0], reasons.join(' and ') || 'you have been less active lately', courseTitle);

export const courseInsights: Record<string, CourseInsightsData> = {
  'psy-301': {
    prompts: [
      'Who needs attention this week?',
      'Which question did most students miss?',
      { label: 'Draft a practice quiz on Quiz 1 Q3', kind: 'draft' },
    ],
    launcher: ['Who needs attention this week?', 'Draft a practice quiz on Quiz 1 Q3'],
    students: [
      { id: 'psy23-014', name: 'Aarav Mehta', initials: 'AM', attendance: 64.3, missedOfLast3: 1, daysSinceLogin: 10 },
      { id: 'psy23-007', name: 'Rohan Iyer', initials: 'RI', attendance: 71.4, missedOfLast3: 1, daysSinceLogin: 2, note: 'missed Quiz 1' },
      {
        id: 'psy23-018',
        name: 'Tanvi Deshpande',
        initials: 'TD',
        attendance: 71.4,
        missedOfLast3: 0,
        daysSinceLogin: 1,
        note: 'rushing: quiz time under 30% of class average with low marks',
      },
      { id: 'psy23-045', name: 'Ishaan Kapoor', initials: 'IK', attendance: 78.6, missedOfLast3: 1, daysSinceLogin: 6 },
      { id: 'psy23-031', name: 'Niharika S', initials: 'NS', attendance: 85.7, missedOfLast3: 0, daysSinceLogin: 3 },
      { id: 'psy23-022', name: 'Kavya Raman', initials: 'KR', attendance: 92.9, missedOfLast3: 0, daysSinceLogin: 0 },
      { id: 'psy23-052', name: 'Meera Pillai', initials: 'MP', attendance: 100, missedOfLast3: 0, daysSinceLogin: 1 },
      { id: 'psy23-036', name: 'Farhan Qureshi', initials: 'FQ', attendance: 100, missedOfLast3: 0, daysSinceLogin: 4 },
    ],
    quiz: {
      title: 'Quiz 1 · item analysis',
      meta: '8 attempts · class average 6.4 / 10',
      to: '/courses/psy-301/assessments/quiz/q1',
      items: [
        { id: 'q1', label: 'Q1 · Phonological loop', correct: 88 },
        { id: 'q2', label: 'Q2 · Visuospatial sketchpad', correct: 75 },
        {
          id: 'q3',
          label: 'Q3 · Central executive',
          correct: 38,
          note: '5 of 8 chose “stores visual images”. They mixed it up with the sketchpad. KAI can draft a 5-question practice set on this item.',
        },
        { id: 'q4', label: 'Q4 · Dual-task design', correct: 63 },
      ],
    },
    actions: [
      {
        id: 'practice',
        title: 'Draft a practice set on Q3',
        meta: '5 questions · from approved bank',
        steps: ['Reading Q3 answers', 'Picking 5 questions from the approved bank'],
        to: '/courses/psy-301/assessments/quiz/q3',
      },
      {
        id: 'warmup',
        title: 'Add a 10-minute warm-up to Session 15',
        meta: 'On the central executive',
        steps: ['Reading Session 15 materials', 'Drafting a 10-minute warm-up'],
        to: '/courses/psy-301/sessions/15/prepare/upload',
      },
      { id: 'checkins', title: 'Draft 3 check-in messages', meta: 'For the students above', steps: ['Reading attendance and activity', 'Drafting check-ins'] },
    ],
    aiUse: [
      { what: 'Create quiz · Quiz 2', when: 'Today 08:40' },
      { what: 'Summarise thread · Discussion', when: 'Yesterday 17:12' },
      { what: 'Evaluate · Assignment 1', when: 'Mon 16:05' },
    ],
    checkInSource: 'from your roster, 14 marked sessions and quiz activity · updated 08:02',
  },

  'psy-512': {
    prompts: ['Who needs attention this week?', 'Which question did most students miss?', { label: 'Draft a practice quiz on noise and stress', kind: 'draft' }],
    launcher: ['Who needs attention this week?', 'Draft a practice quiz on noise and stress'],
    students: [
      { id: 'ece22-117', name: 'Sneha Kulkarni', initials: 'SK', attendance: 81.8, missedOfLast3: 2, daysSinceLogin: 4 },
      { id: 'ece22-140', name: 'Kabir Anand', initials: 'KA', attendance: 81.8, missedOfLast3: 0, daysSinceLogin: 12 },
      { id: 'ece22-104', name: 'Arjun R', initials: 'AR', attendance: 90.9, missedOfLast3: 0, daysSinceLogin: 1 },
      { id: 'ece22-121', name: 'Vikram Shah', initials: 'VS', attendance: 100, missedOfLast3: 0, daysSinceLogin: 0 },
      { id: 'ece22-132', name: 'Divya Menon', initials: 'DM', attendance: 90.9, missedOfLast3: 0, daysSinceLogin: 2 },
    ],
    quiz: {
      title: 'Quiz 1 · item analysis',
      meta: '5 attempts · class average 7.2 / 10',
      to: '/courses/psy-512/assessments/quiz/q1',
      items: [
        { id: 'q1', label: 'Q1 · Environmental perception', correct: 100 },
        { id: 'q2', label: 'Q2 · Stress appraisal', correct: 60, note: '2 of 5 confused primary and secondary appraisal. KAI can draft a short practice set.' },
        { id: 'q3', label: 'Q3 · Crowding', correct: 80 },
      ],
    },
    actions: [
      {
        id: 'practice',
        title: 'Draft a practice set on Q2',
        meta: '5 questions · from approved bank',
        steps: ['Reading Q2 answers', 'Picking 5 questions from the approved bank'],
        to: '/courses/psy-512/assessments/quiz/q2',
      },
      { id: 'checkins', title: 'Draft check-in messages', meta: 'For the students above', steps: ['Reading attendance and activity', 'Drafting check-ins'] },
    ],
    aiUse: [{ what: 'Prepare session · Session 13', when: 'Yesterday 15:20' }],
    checkInSource: 'from your roster, 11 marked sessions and quiz activity · updated 08:02',
  },

  'psy-503': {
    prompts: ['Who needs attention this week?', 'Who is behind on the proposal?', { label: 'Draft a quiz on sampling', kind: 'draft' }],
    launcher: ['Who needs attention this week?', 'Draft a quiz on sampling'],
    students: [
      { id: 'psy22-028', name: 'Nikhil Rao', initials: 'NR', attendance: 76.9, missedOfLast3: 2, daysSinceLogin: 5, note: 'proposal outline not submitted' },
      { id: 'psy22-015', name: 'Rahul Verma', initials: 'RV', attendance: 84.6, missedOfLast3: 1, daysSinceLogin: 3 },
      { id: 'psy22-009', name: 'Ananya Iyer', initials: 'AI', attendance: 92.3, missedOfLast3: 0, daysSinceLogin: 1 },
      { id: 'psy22-021', name: 'Fatima Sheikh', initials: 'FS', attendance: 100, missedOfLast3: 0, daysSinceLogin: 0 },
      { id: 'psy22-033', name: 'Simran Gill', initials: 'SG', attendance: 92.3, missedOfLast3: 0, daysSinceLogin: 2 },
    ],
    quiz: {
      title: 'Quiz 2 · item analysis',
      meta: '5 attempts · class average 7.8 / 10',
      to: '/courses/psy-503/assessments/quiz/q2',
      items: [
        { id: 'q1', label: 'Q1 · Research questions', correct: 100 },
        { id: 'q2', label: 'Q2 · Validity threats', correct: 80 },
        { id: 'q3', label: 'Q3 · Sampling frames', correct: 60 },
      ],
    },
    actions: [
      { id: 'checkins', title: 'Draft check-in messages', meta: 'For the students above', steps: ['Reading attendance and activity', 'Drafting check-ins'] },
    ],
    aiUse: [{ what: 'Create quiz · Quiz 3', when: 'Today 07:55' }],
    checkInSource: 'from your roster, 13 marked sessions and submissions · updated 08:02',
  },

  'psy-305l': {
    prompts: ['What should I prepare before enrolment closes?', { label: 'Draft lab sheets for the first 3 practicals', kind: 'draft' }],
    launcher: ['What should I prepare before enrolment closes?', 'Draft lab sheets for the first 3 practicals'],
    students: [],
    actions: [],
    aiUse: [],
    checkInSource: 'from the PSY-305L roster',
  },
};

/* ───────────── AI insights (summary + detailed): learner groups, evidence, predictions, interventions ─────────────
 * SAMPLE DATA. Groups follow rules the faculty can change (Thresholds) and use LMS data only. Groups and predictions
 * are visible to the faculty, mentors and the HoD only, never to students. Predictions are not official results.
 */

export type SignalDetail = {
  roll: string;
  overall: number;
  failedOfLast3: number;
  /** Activity percentile in the class (lower = less active) */
  activityPct: number;
  belowMedianUnits: number;
  /** % of session videos watched in their lowest-mark unit */
  lowUnitVideos: number;
  /** Time on quizzes compared with the class (1 = same) */
  quizTime: number;
  firstAttempt: number;
  activeWeeks: number;
  videos: number;
  resources: number;
  practiceSets: number;
  weakestCo: string;
  marks: { item: string; score: string }[];
  trend: string;
  topics: { topic: string; pct: number }[];
  predicted: 'A' | 'B' | 'C' | 'D' | 'E' | 'F';
};

export type GroupId = 'risk' | 'slow' | 'fast' | 'track';
export const GROUP_LABEL: Record<GroupId, string> = { risk: 'At risk', slow: 'Slow learners', fast: 'Fast learners', track: 'On track' };
export const GROUP_META: Record<GroupId, string> = { risk: 'Needs help soon', slow: 'Needs extra support', fast: 'Ready for harder work', track: 'No flag right now' };

export type GroupRules = {
  riskBelow: number;
  riskMissed: number;
  riskFailed: number;
  riskLogin: number;
  riskActivity: number;
  slowFrom: number;
  slowTo: number;
  slowMedianUnits: number;
  slowVideos: number;
  /** Quiz time at least this many times the class time, with below-average marks */
  slowQuizTime: number;
  fastFirst: number;
  fastTime: number;
  /** Good marks (75%+) in this many of the last 4 */
  fastGood: number;
  fastWeeks: number;
  /** Rushing (not fast): quiz time under this % of the class time with below-average marks */
  rushPct: number;
  /** No group until this many marked items */
  minItems: number;
};

export const PASS_MARK = 40;
export const DEFAULT_GROUP_RULES: GroupRules = {
  riskBelow: 40,
  riskMissed: 2,
  riskFailed: 2,
  riskLogin: 10,
  riskActivity: 10,
  slowFrom: 40,
  slowTo: 55,
  slowMedianUnits: 2,
  slowVideos: 50,
  slowQuizTime: 1.5,
  fastFirst: 80,
  fastTime: 1,
  fastGood: 3,
  fastWeeks: 4,
  rushPct: 25,
  minItems: 2,
};

export const RULE_ROWS: { key: keyof GroupRules | null; group: string; rule: string; fixed?: string; step?: number }[] = [
  { key: null, group: 'At risk', rule: 'Overall marks below the university’s pass mark', fixed: `${PASS_MARK}%` },
  { key: 'riskBelow', group: 'At risk', rule: 'Overall marks below (%)' },
  { key: 'riskMissed', group: 'At risk', rule: 'Missed this many of the last 3 quizzes or assignments' },
  { key: 'riskFailed', group: 'At risk', rule: 'Failed this many of the last 3' },
  { key: 'riskLogin', group: 'At risk', rule: 'Days without login' },
  { key: 'riskActivity', group: 'At risk', rule: 'Activity in the lowest (%) of the class' },
  { key: 'slowFrom', group: 'Slow learner', rule: 'Overall marks from (%)' },
  { key: 'slowTo', group: 'Slow learner', rule: 'Overall marks to (%)' },
  { key: 'slowMedianUnits', group: 'Slow learner', rule: 'Below the class median in this many units' },
  { key: 'slowVideos', group: 'Slow learner', rule: 'Watched less than (%) of videos in a low-mark unit' },
  { key: 'slowQuizTime', group: 'Slow learner', rule: 'Quiz time at least this many times the class time, with below-average marks', step: 0.1 },
  { key: 'fastFirst', group: 'Fast learner', rule: 'First-attempt score from (%)' },
  { key: 'fastTime', group: 'Fast learner', rule: 'Finishes early: quiz time at most this many times the class time', step: 0.1 },
  { key: 'fastGood', group: 'Fast learner', rule: 'Good marks (75%+) in this many of the last 4' },
  { key: 'fastWeeks', group: 'Fast learner', rule: 'On time and active in this many of the last 4 weeks' },
  { key: 'rushPct', group: 'Everyone', rule: 'Rushing (not fast): quiz time under (%) of the class time with below-average marks' },
  { key: 'minItems', group: 'Everyone', rule: 'No group until this many marked items' },
];

/** Class average used by the "below-average marks" rules (sample) */
const CLASS_AVERAGE = 64;
/** Share of a "7/10" style score */
const scorePct = (score: string) => {
  const [a, b] = score.split('/').map((n) => parseFloat(n));
  return b ? (a / b) * 100 : 0;
};

/** Which group a student falls in, with the evidence (the rules that matched). At risk wins over slow, slow over fast. */
export function classify(st: StudentSignal, d: SignalDetail | undefined, r: GroupRules): { group: GroupId; evidence: string[] } {
  const x = d ?? defaultDetail(st);
  if (x.marks.length > 0 && x.marks.length < r.minItems) return { group: 'track', evidence: ['not enough data'] };
  const risk: string[] = [];
  if (x.overall < PASS_MARK) risk.push(`overall ${x.overall}% is below the university pass mark (${PASS_MARK}%)`);
  else if (x.overall < r.riskBelow) risk.push(`overall ${x.overall}% is below ${r.riskBelow}%`);
  if (st.missedOfLast3 >= r.riskMissed) risk.push(`missed ${st.missedOfLast3} of the last 3 quizzes or assignments`);
  if (x.failedOfLast3 >= r.riskFailed) risk.push(`failed ${x.failedOfLast3} of the last 3`);
  if (st.daysSinceLogin >= r.riskLogin) risk.push(`no login for ${st.daysSinceLogin} days`);
  if (x.activityPct <= r.riskActivity) risk.push(`activity in the lowest ${r.riskActivity}% of the class`);
  if (risk.length) return { group: 'risk', evidence: risk };
  const slow: string[] = [];
  if (x.overall >= r.slowFrom && x.overall <= r.slowTo) slow.push(`overall ${x.overall}% (between ${r.slowFrom} and ${r.slowTo}%)`);
  if (x.belowMedianUnits >= r.slowMedianUnits) slow.push(`below the class median in ${x.belowMedianUnits} units`);
  if (x.lowUnitVideos < r.slowVideos) slow.push(`watched ${x.lowUnitVideos}% of session videos in a unit with low marks`);
  if (x.quizTime >= r.slowQuizTime && x.overall < CLASS_AVERAGE) slow.push(`takes ${x.quizTime}× the class time on quizzes and scores below average`);
  if (x.quizTime * 100 < r.rushPct && x.overall < CLASS_AVERAGE) slow.push(`rushing: quiz time ${Math.round(x.quizTime * 100)}% of the class time with below-average marks`);
  if (slow.length) return { group: 'slow', evidence: slow };
  const recent = x.marks.slice(-4);
  const good = recent.filter((m) => scorePct(m.score) >= 75).length;
  const goodNeeded = recent.length ? Math.min(r.fastGood, recent.length) : 0;
  if (x.firstAttempt >= r.fastFirst && x.quizTime <= r.fastTime && good >= goodNeeded && x.activeWeeks >= r.fastWeeks)
    return { group: 'fast', evidence: [`${x.firstAttempt}% on first attempts`, `finishes quizzes in ${x.quizTime}× the class time`, `active ${x.activeWeeks} of the last 4 weeks`] };
  return { group: 'track', evidence: ['no rule matched'] };
}

export function defaultDetail(st: StudentSignal): SignalDetail {
  const overall = Math.round(st.attendance * 0.8);
  return {
    roll: st.id.toUpperCase(),
    overall,
    failedOfLast3: st.missedOfLast3 > 1 ? 1 : 0,
    activityPct: Math.max(5, Math.round(st.attendance - 50)),
    belowMedianUnits: overall < 60 ? 2 : 0,
    lowUnitVideos: Math.round(st.attendance * 0.7),
    quizTime: 1,
    firstAttempt: overall,
    activeWeeks: st.daysSinceLogin > 7 ? 2 : 4,
    videos: Math.round(st.attendance * 0.7),
    resources: 6,
    practiceSets: 1,
    weakestCo: 'CO2',
    marks: [],
    trend: 'Steady across the last graded items.',
    topics: [],
    predicted: overall >= 85 ? 'A' : overall >= 70 ? 'B' : overall >= 55 ? 'C' : overall >= 45 ? 'D' : overall >= 40 ? 'E' : 'F',
  };
}

const sd = (o: Partial<SignalDetail> & Pick<SignalDetail, 'roll' | 'overall' | 'predicted'>): SignalDetail => ({
  failedOfLast3: 0,
  activityPct: 50,
  belowMedianUnits: 0,
  lowUnitVideos: 80,
  quizTime: 1,
  firstAttempt: o.overall,
  activeWeeks: 4,
  videos: 80,
  resources: 10,
  practiceSets: 2,
  weakestCo: 'CO2',
  marks: [],
  trend: 'Steady across the last three graded items.',
  topics: [],
  ...o,
});

export const signalDetail: Record<string, Record<string, SignalDetail>> = {
  'psy-301': {
    'psy23-014': sd({
      roll: 'PSY23-014',
      overall: 44,
      failedOfLast3: 2,
      activityPct: 8,
      belowMedianUnits: 2,
      lowUnitVideos: 20,
      quizTime: 0.6,
      firstAttempt: 40,
      activeWeeks: 1,
      videos: 22,
      resources: 3,
      practiceSets: 0,
      weakestCo: 'CO2 · 35%',
      marks: [
        { item: 'Quiz 1', score: '4/10' },
        { item: 'Assignment 1', score: '10/15' },
        { item: 'Lab record', score: '3/10' },
      ],
      trend: 'Dropping: from 6/10 in Week 2 to 3/10 in the last lab.',
      topics: [
        { topic: 'Perception', pct: 58 },
        { topic: 'Attention', pct: 46 },
        { topic: 'Working memory', pct: 30 },
      ],
      predicted: 'D',
    }),
    'psy23-007': sd({
      roll: 'PSY23-007',
      overall: 38,
      failedOfLast3: 1,
      activityPct: 20,
      belowMedianUnits: 2,
      lowUnitVideos: 40,
      quizTime: 0.9,
      firstAttempt: 35,
      activeWeeks: 2,
      videos: 41,
      resources: 4,
      practiceSets: 0,
      weakestCo: 'CO2 · 28%',
      marks: [
        { item: 'Quiz 1', score: 'missed' },
        { item: 'Assignment 1', score: '7/15' },
        { item: 'Lab record', score: '4/10' },
      ],
      trend: 'Steady but low across the last three graded items.',
      topics: [
        { topic: 'Perception', pct: 52 },
        { topic: 'Attention', pct: 40 },
        { topic: 'Working memory', pct: 28 },
      ],
      predicted: 'F',
    }),
    'psy23-018': sd({
      roll: 'PSY23-018',
      overall: 52,
      activityPct: 35,
      belowMedianUnits: 2,
      lowUnitVideos: 38,
      quizTime: 0.3,
      firstAttempt: 50,
      activeWeeks: 3,
      videos: 45,
      resources: 7,
      practiceSets: 1,
      weakestCo: 'CO2 · 48%',
      marks: [
        { item: 'Quiz 1', score: '5/10' },
        { item: 'Assignment 1', score: '13/15' },
        { item: 'Lab record', score: '5/10' },
      ],
      trend: 'Improving: lab marks up from 4/10 to 5/10. Rushes quizzes (0.3× the class time).',
      topics: [
        { topic: 'Perception', pct: 66 },
        { topic: 'Attention', pct: 60 },
        { topic: 'Working memory', pct: 44 },
      ],
      predicted: 'D',
    }),
    'psy23-045': sd({
      roll: 'PSY23-045',
      overall: 58,
      activityPct: 30,
      belowMedianUnits: 2,
      lowUnitVideos: 62,
      quizTime: 1.4,
      firstAttempt: 55,
      activeWeeks: 3,
      videos: 64,
      resources: 9,
      practiceSets: 1,
      weakestCo: 'CO1 · 52%',
      marks: [
        { item: 'Quiz 1', score: '6/10' },
        { item: 'Assignment 1', score: '9.5/15' },
        { item: 'Lab record', score: '6/10' },
      ],
      trend: 'Steady; takes 1.4× the class time on quizzes.',
      topics: [
        { topic: 'Perception', pct: 70 },
        { topic: 'Attention', pct: 52 },
        { topic: 'Working memory', pct: 55 },
      ],
      predicted: 'C',
    }),
    'psy23-031': sd({ roll: 'PSY23-031', overall: 74, firstAttempt: 72, quizTime: 0.9, videos: 82, predicted: 'B', marks: [{ item: 'Quiz 1', score: '8/10' }, { item: 'Assignment 1', score: '14/15' }], topics: [{ topic: 'Attention', pct: 78 }, { topic: 'Working memory', pct: 70 }] }),
    'psy23-036': sd({ roll: 'PSY23-036', overall: 70, firstAttempt: 76, quizTime: 0.85, activeWeeks: 3, videos: 70, predicted: 'B', marks: [{ item: 'Quiz 1', score: '7/10' }, { item: 'Assignment 1', score: '11/15' }], topics: [{ topic: 'Attention', pct: 72 }, { topic: 'Working memory', pct: 66 }] }),
    'psy23-022': sd({ roll: 'PSY23-022', overall: 91, firstAttempt: 88, quizTime: 0.7, activityPct: 90, videos: 96, predicted: 'A', marks: [{ item: 'Quiz 1', score: '9/10' }, { item: 'Assignment 1', score: '15/15' }], topics: [{ topic: 'Attention', pct: 92 }, { topic: 'Working memory', pct: 88 }] }),
    'psy23-052': sd({ roll: 'PSY23-052', overall: 94, firstAttempt: 92, quizTime: 0.65, activityPct: 95, videos: 100, predicted: 'A', marks: [{ item: 'Quiz 1', score: '10/10' }, { item: 'Assignment 1', score: '15/15' }], topics: [{ topic: 'Attention', pct: 95 }, { topic: 'Working memory', pct: 90 }] }),
  },
};

export type AssessmentInsight = {
  id: string;
  label: string;
  meta: string;
  /** Marks histogram: bin label → students */
  bins: { label: string; n: number }[];
  missed: { q: string; text: string; detail: string }[];
  groups: { name: string; students: string[]; action: string }[];
  /** "✦ Quiz 1 results: what KAI found" header line */
  found?: string;
  /** "7 of 8 attempted · class average 64%" */
  attempted?: string;
  /** Learner groups for this item: Fast learners / On track / Slow learners / At risk */
  learnerGroups?: { name: string; rule?: string; average: string; students: string[] }[];
};

export type InsightsExtra = {
  glance: { participation: string; participationMeta: string; average: string; averageMeta: string };
  weak: { tag: string; title: string; meta: string; practice?: string }[];
  assessments: AssessmentInsight[];
  topicStrengths: { topic: string; pct: number; n: number }[];
  /** `taught`: contact hours delivered for this CO, shown for context ("8 of 8 h") */
  outcomes: { co: string; text: string; pct: number; from: string; taught?: string }[];
  /** Engagement and progress: headline tiles and per-activity completion */
  engagement?: { tiles: { value: string; label: string; meta: string }[]; activity: { item: string; done: string; pct?: number; status: string }[] };
  weeks: { label: string; active: number }[];
  predicted: { grade: string; n: number }[];
  comparisons: { item: string; g1: string; g2: string; batch: string; note: string }[];
  interventions: { group: string; students: string[]; evidence: string; support: string; message: string }[];
  followUps: { what: string; students: string; date: string; status: string; outcome: string }[];
  digest: string[];
};

export const insightsExtra: Record<string, InsightsExtra> = {
  'psy-301': {
    glance: { participation: '94%', participationMeta: 'Quiz 1 (closed): 7 of 8 · Assignment 1: 8 of 8', average: '7.1 / 10', averageMeta: '3 released items' },
    weak: [
      { tag: 'Q3', title: 'Central executive vs sketchpad (5 of 8 wrong)', meta: 'Quiz 1 · 63% chose “stores visual images”', practice: '5 easy MCQs on the central executive, opening 1 Dec for 2 days' },
      { tag: 'Q4', title: 'Dual-task design: 63% correct', meta: 'Quiz 1 · re-show the dual-task demo in Session 15' },
    ],
    assessments: [
      {
        id: 'q1',
        label: 'Quiz 1 · Sensory memory and attention',
        meta: '7 attempts · average 6.4 / 10',
        found: 'Quiz 1 results: what KAI found',
        attempted: '7 of 8 attempted · class average 64%',
        learnerGroups: [
          { name: 'Fast learners', rule: 'High score on the first attempt, finished early', average: '93%', students: ['Kavya', 'Meera'] },
          { name: 'On track', average: '75%', students: ['Niharika', 'Farhan'] },
          { name: 'Slow learners', rule: '40–55%, or below the class median', average: '54%', students: ['Tanvi', 'Ishaan'] },
          { name: 'At risk', rule: 'Below 40%, 2 of the last 3 quizzes missed, or no login for 10+ days', average: '40%', students: ['Aarav', 'Rohan (no attempt)'] },
        ],
        bins: [
          { label: '0–2', n: 0 },
          { label: '3–4', n: 1 },
          { label: '5–6', n: 2 },
          { label: '7–8', n: 2 },
          { label: '9–10', n: 2 },
        ],
        missed: [
          { q: 'Q3', text: 'Central executive', detail: '5 of 8 chose “stores visual images” (the sketchpad’s job)' },
          { q: 'Q4', text: 'Dual-task design', detail: '3 of 8 picked two tasks that use different subsystems' },
        ],
        groups: [
          { name: 'Mixed up the central executive and the sketchpad', students: ['Aarav Mehta', 'Rohan Iyer', 'Tanvi Deshpande', 'Ishaan Kapoor', 'Farhan Qureshi'], action: '5-question practice set + 5-minute warm-up in Session 15' },
          { name: 'Ready for an extension', students: ['Kavya Raman', 'Meera Pillai'], action: 'Optional reading: Baddeley (2000) on the episodic buffer' },
        ],
      },
      {
        id: 'a1',
        label: 'Assignment 1 · Attention in everyday life',
        meta: '8 submissions · average 11.6 / 15',
        found: 'Assignment 1 marks: what KAI found',
        attempted: '8 of 8 submitted · class average 11.6 / 15',
        learnerGroups: [
          { name: 'Fast learners', rule: 'High score on the first attempt, finished early', average: '15 / 15', students: ['Kavya', 'Meera'] },
          { name: 'On track', average: '12.5 / 15', students: ['Niharika', 'Farhan'] },
          { name: 'Slow learners', rule: '40–55%, or below the class median', average: '10 / 15', students: ['Tanvi', 'Ishaan'] },
          { name: 'At risk', rule: 'Below 40%, 2 of the last 3 quizzes missed, or no login for 10+ days', average: '8 / 15', students: ['Aarav', 'Rohan'] },
        ],
        bins: [
          { label: '0–5', n: 0 },
          { label: '6–8', n: 1 },
          { label: '9–11', n: 3 },
          { label: '12–13', n: 1 },
          { label: '14–15', n: 3 },
        ],
        missed: [
          { q: 'Q1', text: 'Linking back to the evidence', detail: '5 of 8 named a theory but cited no study' },
          { q: 'Q3', text: 'Empty-list case', detail: '4 of 8 functions fail on an empty list' },
        ],
        groups: [
          { name: 'Named a theory without evidence', students: ['Aarav Mehta', 'Rohan Iyer', 'Ishaan Kapoor', 'Tanvi Deshpande', 'Farhan Qureshi'], action: 'Show one model answer in Friday’s tutorial' },
          { name: 'Code edge cases', students: ['Aarav Mehta', 'Rohan Iyer', 'Ishaan Kapoor', 'Tanvi Deshpande'], action: 'Two-minute demo: guard clauses' },
        ],
      },
    ],
    topicStrengths: [
      { topic: 'Working memory', pct: 52, n: 8 },
      { topic: 'Attention', pct: 63, n: 8 },
      { topic: 'Perception', pct: 72, n: 8 },
    ],
    outcomes: [
      { co: 'CO1', text: 'Explain theories of perception and attention', pct: 71, from: 'Quiz 1, Assignment 1 · 12 questions and parts', taught: '11 of 11 h' },
      { co: 'CO2', text: 'Apply working memory models', pct: 52, from: 'Quiz 1 Q3–Q4, lab record · 6 questions and parts', taught: '3 of 4 h' },
      { co: 'CO3', text: 'Analyse long-term memory', pct: 0, from: 'Nothing marked yet', taught: '0 of 9 h' },
      { co: 'CO4', text: 'Evaluate memory distortions', pct: 0, from: 'Nothing marked yet', taught: '0 of 6 h' },
    ],
    engagement: {
      tiles: [
        { value: '14 / 39 h', label: 'Syllabus delivered', meta: '14 of 24 sessions' },
        { value: '6 of 8', label: 'Watched the Session 14 recording', meta: '75% of the class' },
        { value: '1', label: 'No login for 10+ days', meta: 'Aarav Mehta' },
        { value: '11', label: 'Forum posts this week', meta: 'Baddeley’s model thread: 2 to mark' },
      ],
      activity: [
        { item: 'Quiz 1 · Sensory memory and attention', done: '7 / 8', pct: 88, status: 'Results released' },
        { item: 'Quiz 2 · Working memory', done: '0 / 8', pct: 0, status: 'Opens Mon 30 Nov' },
        { item: 'Assignment 1 · Attention in everyday life', done: '8 / 8', pct: 100, status: '5 to grade' },
        { item: 'Assignment 2 · Memory in everyday life', done: '0 / 8', pct: 0, status: 'Open until Fri 11 Dec' },
        { item: 'Baddeley’s model thread', done: '9 posts · 2 to mark', status: 'Graded forum' },
      ],
    },
    weeks: [
      { label: 'W9', active: 8 },
      { label: 'W10', active: 8 },
      { label: 'W11', active: 7 },
      { label: 'W12', active: 6 },
      { label: 'W13', active: 7 },
      { label: 'W14', active: 6 },
    ],
    predicted: [
      { grade: 'A', n: 2 },
      { grade: 'B', n: 2 },
      { grade: 'C', n: 1 },
      { grade: 'D', n: 2 },
      { grade: 'E', n: 0 },
      { grade: 'F', n: 1 },
    ],
    comparisons: [
      { item: 'Quiz 1 · Sensory memory and attention', g1: '68%', g2: '60%', batch: '62%', note: 'Both groups ahead of last year' },
      { item: 'Assignment 1', g1: '11.9 / 15', g2: '11.3 / 15', batch: '10.8 / 15', note: 'In line' },
      { item: 'CO2 attainment (to confirm)', g1: '56%', g2: '48%', batch: '55%', note: 'Gap of 8 points between groups' },
    ],
    interventions: [
      {
        group: 'At risk · missing work',
        students: ['Rohan Iyer', 'Aarav Mehta'],
        evidence: 'Rohan missed Quiz 1; Aarav failed 2 of the last 3 and has not logged in for 10 days.',
        support: 'Personal check-in, mentor alert if no reply in 3 days',
        message: 'Hi {first}, I noticed you have missed some recent work in Cognitive Psychology. Is anything getting in the way? Reply here or see me after Monday’s lecture and we will make a plan.',
      },
      {
        group: 'Slow learners · struggling with a topic',
        students: ['Tanvi Deshpande', 'Ishaan Kapoor'],
        evidence: 'Quiz 1 Q3: chose “stores visual images” for the central executive.',
        support: '5-question practice set + 5-minute warm-up in Session 15',
        message: 'Hi {first}, I have put a short practice set on the central executive in the course. It takes about 10 minutes and will help before Session 15.',
      },
      {
        group: 'Improving · any group',
        students: ['Ishaan Kapoor'],
        evidence: 'Quiz marks up from 5.5 to 7.0',
        support: 'Short note of encouragement',
        message: 'Hi {first}, nice improvement on your quiz marks, from 5.5 to 7.0. Keep it going; the practice sets before each session are helping.',
      },
      {
        group: 'Fast learners · ready for advanced material',
        students: ['Kavya Raman', 'Meera Pillai'],
        evidence: '88%+ on first attempts, finish early, active every week',
        support: 'Optional extension: Baddeley (2000) reading',
        message: 'Hi {first}, great work so far. If you would like a challenge, read Baddeley (2000) on the episodic buffer and bring one question to Friday’s tutorial.',
      },
    ],
    followUps: [
      { what: 'Check-in after missed quiz', students: 'Rohan Iyer', date: 'Mon 16 Nov', status: 'Sent · no reply', outcome: 'No reply after 8 days. KAI suggests a mentor alert; nothing is sent until you choose.' },
      { what: 'Extension reading', students: '2 students', date: 'Tue 17 Nov', status: 'Sent', outcome: 'Both opened the reading; Kavya posted a question in the forum.' },
    ],
    digest: [
      '2 students at risk (Rohan, Aarav)',
      'Assignment 1: 1 mark still to review before release',
      'Quiz 2 opens Mon 30 Nov: 5 questions still need your approval',
      '2 forum threads waiting for your reply',
      'Working memory is the weakest topic (52%): a recap is drafted for Session 15',
    ],
  },
};

/** "Draft a message" from AI insights: grammatical with any evidence, tuned to the learner group. Draft only. */
export function draftGroupMessage(name: string, group: GroupId, evidence: string[], courseTitle: string) {
  const first = name.split(' ')[0];
  const why = evidence.slice(0, 2).join('; ');
  if (group === 'risk')
    return `Hi ${first}, I looked at your progress in ${courseTitle} this week (the LMS shows: ${why}). Is anything getting in the way? Reply here or see me after Monday’s lecture and we will work out a plan together.`;
  if (group === 'slow')
    return `Hi ${first}, some topics in ${courseTitle} seem harder for you right now (the LMS shows: ${why}). A short practice set on working memory could help. Want to go through it together after Friday’s tutorial?`;
  if (group === 'fast')
    return `Hi ${first}, great work in ${courseTitle} so far. If you would like a challenge, read Baddeley (2000) on the episodic buffer and bring one question to Friday’s tutorial.`;
  return `Hi ${first}, a quick check-in on ${courseTitle}: how is the course going for you? Reply here if anything would help.`;
}
