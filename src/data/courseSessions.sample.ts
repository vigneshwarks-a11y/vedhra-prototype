/**
 * SAMPLE DATA for F02.3 Course · Plan course with KAI (Figma 112:15659), the Sessions tab of the course workspace.
 * Not real records. PSY-301 follows the Figma frame (S14 delivered, S15–S19 as shown); S20–S24 are invented in the
 * same voice so the plan holds the "10 sessions" the KAI summary mentions. Other courses use the same shape.
 */

export type Bloom = 'Remember' | 'Understand' | 'Apply' | 'Analyse' | 'Evaluate' | 'Create';
export const BLOOM_LEVELS: Bloom[] = ['Remember', 'Understand', 'Apply', 'Analyse', 'Evaluate', 'Create'];

export type PlanSession = {
  id: string;
  topic: string;
  co: string;
  bloom: Bloom;
  activity: string;
  /** Syllabus topic this session covers (used by the "all topics covered" check) */
  syllabus?: string;
  /** Needs a lab room; the check shows when the room is free */
  lab?: { room: string; freeOn: string; bookedActivity: string };
};

export type CoursePlan = {
  /** Number of the first session in the list (delivered ones included) */
  firstNumber: number;
  /** "Unit 3 · Working memory (finishing) and Unit 4 · Long-term memory" */
  scope: string;
  /** "Units 3 and 4", used in the KAI summary and the coverage check */
  units: string;
  /** Default text in "Additional instructions for KAI" */
  instructions: string;
  outcomes: string[];
  delivered: PlanSession[];
  /** KAI's first proposal */
  proposal: PlanSession[];
  /** What "Regenerate" returns (KAI applies the instructions again) */
  regenerated: PlanSession[];
  /** true = the course starts with a KAI draft already proposed (PSY-301 in Figma) */
  startsWithDraft: boolean;
  hod: string;
  source: string;
};

const s = (
  id: string,
  topic: string,
  co: string,
  bloom: Bloom,
  activity: string,
  extra: Partial<PlanSession> = {},
): PlanSession => ({ id, topic, co, bloom, activity, ...extra });

const MEMORY_LAB = { room: 'Psych Lab 2', freeOn: 'Fri 4 Dec', bookedActivity: 'Lab activity · Psych Lab 2, Fri 4 Dec' };

export const coursePlans: Record<string, CoursePlan> = {
  'psy-301': {
    firstNumber: 14,
    scope: 'Unit 3 · Working memory (finishing) and Unit 4 · Long-term memory',
    units: 'Units 3 and 4',
    instructions: 'Add a lab activity in Unit 4 and keep Fridays for tutorials',
    outcomes: ['CO1', 'CO2', 'CO3', 'CO4', 'CO5'],
    hod: 'Dr. Leela Nair (HoD, Psychology)',
    source: 'from the approved syllabus 2026-27 and your timetable',
    startsWithDraft: true,
    delivered: [s('p301-14', 'Working memory: Baddeley’s model', 'CO2', 'Understand', 'Lecture · delivered', { syllabus: 'Working memory' })],
    proposal: [
      s('p301-15', 'Working memory recap and practice', 'CO2', 'Apply', 'Short quiz, then discuss the most-missed item', { syllabus: 'Working memory' }),
      s('p301-16', 'Long-term memory: encoding', 'CO3', 'Understand', 'Lecture with examples', { syllabus: 'Encoding' }),
      s('p301-17', 'Retrieval and forgetting', 'CO3', 'Analyse', 'Case discussion', { syllabus: 'Retrieval and forgetting' }),
      s('p301-18', 'Memory lab: levels of processing', 'CO3', 'Apply', 'Lab activity · per your instruction', { lab: MEMORY_LAB }),
      s('p301-19', 'Tutorial: memory in everyday life', 'CO4', 'Evaluate', 'Friday tutorial'),
      s('p301-20', 'Semantic and episodic memory', 'CO3', 'Understand', 'Lecture with a short recall exercise', { syllabus: 'Semantic and episodic memory' }),
      s('p301-21', 'False memories and eyewitness testimony', 'CO4', 'Analyse', 'Video case, then group discussion', { syllabus: 'False memory' }),
      s('p301-22', 'Tutorial: study strategies that use memory research', 'CO4', 'Evaluate', 'Friday tutorial'),
      s('p301-23', 'Autobiographical memory', 'CO3', 'Understand', 'Lecture with examples', { syllabus: 'Autobiographical memory' }),
      s('p301-24', 'Unit 4 review and practice questions', 'CO3', 'Apply', 'Practice set before Internal 2'),
    ],
    regenerated: [
      s('p301-15b', 'Working memory recap and practice', 'CO2', 'Apply', 'Short quiz, then discuss the most-missed item', { syllabus: 'Working memory' }),
      s('p301-16b', 'Long-term memory: encoding and levels of processing', 'CO3', 'Understand', 'Lecture with examples', { syllabus: 'Encoding' }),
      s('p301-17b', 'Memory lab: levels of processing', 'CO3', 'Apply', 'Lab activity · Psych Lab 2, Fri 4 Dec'),
      s('p301-18b', 'Retrieval and forgetting', 'CO3', 'Analyse', 'Case discussion', { syllabus: 'Retrieval and forgetting' }),
      s('p301-19b', 'Tutorial: memory in everyday life', 'CO4', 'Evaluate', 'Friday tutorial'),
      s('p301-20b', 'Semantic and episodic memory', 'CO3', 'Understand', 'Lecture with a short recall exercise', { syllabus: 'Semantic and episodic memory' }),
      s('p301-21b', 'False memories and eyewitness testimony', 'CO4', 'Analyse', 'Video case, then group discussion', { syllabus: 'False memory' }),
      s('p301-22b', 'Tutorial: study strategies that use memory research', 'CO4', 'Evaluate', 'Friday tutorial'),
      s('p301-23b', 'Autobiographical memory', 'CO3', 'Understand', 'Lecture with examples', { syllabus: 'Autobiographical memory' }),
      s('p301-24b', 'Unit 4 review and practice questions', 'CO3', 'Apply', 'Practice set before Internal 2'),
    ],
  },
  'psy-512': {
    firstNumber: 1,
    scope: 'Unit 1 · Human-environment interaction and Unit 2 · Perceiving environments',
    units: 'Units 1 and 2',
    instructions: 'Keep the first session light and add a campus walk in Unit 2',
    outcomes: ['CO1', 'CO2', 'CO3', 'CO4'],
    hod: 'Dr. Leela Nair (HoD, Psychology)',
    source: 'from the approved syllabus 2026-27 and your timetable',
    startsWithDraft: true,
    delivered: [],
    proposal: [
      s('p512-1', 'Week 1 · Human-environment interaction: an introduction', 'CO1', 'Understand', 'Lecture, welcome and course overview', { syllabus: 'Human-environment interaction' }),
      s('p512-2', 'Behaviour settings and B = f(P, E)', 'CO1', 'Understand', 'Lecture with examples', { syllabus: 'Behaviour settings' }),
      s('p512-3', 'Activity: map a space on campus', 'CO1', 'Apply', 'Field activity in pairs'),
      s('p512-4', 'Perception of environments', 'CO2', 'Understand', 'Lecture with image examples', { syllabus: 'Perception of environments' }),
      s('p512-5', 'Campus walk: what makes a place readable', 'CO2', 'Analyse', 'Campus walk · per your instruction'),
      s('p512-6', 'Units 1 and 2 review', 'CO2', 'Evaluate', 'Discussion and practice quiz'),
    ],
    regenerated: [
      s('p512-1b', 'Week 1 · Human-environment interaction: an introduction', 'CO1', 'Understand', 'Short lecture and a welcome activity', { syllabus: 'Human-environment interaction' }),
      s('p512-2b', 'Behaviour settings and B = f(P, E)', 'CO1', 'Understand', 'Lecture with examples', { syllabus: 'Behaviour settings' }),
      s('p512-3b', 'Perception of environments', 'CO2', 'Understand', 'Lecture with image examples', { syllabus: 'Perception of environments' }),
      s('p512-4b', 'Campus walk: what makes a place readable', 'CO2', 'Analyse', 'Campus walk · per your instruction'),
      s('p512-5b', 'Activity: map a space on campus', 'CO1', 'Apply', 'Field activity in pairs'),
      s('p512-6b', 'Units 1 and 2 review', 'CO2', 'Evaluate', 'Discussion and practice quiz'),
    ],
  },
  'psy-503': {
    firstNumber: 9,
    scope: 'Unit 3 · Item analysis and Unit 4 · Validity',
    units: 'Units 3 and 4',
    instructions: '',
    outcomes: ['CO1', 'CO2', 'CO3', 'CO4'],
    hod: 'Dr. Leela Nair (HoD, Psychology)',
    source: 'from the approved syllabus 2026-27 and your timetable',
    startsWithDraft: false,
    delivered: [s('p503-9', 'Reliability: split-half and Cronbach’s alpha', 'CO2', 'Apply', 'Lecture · delivered', { syllabus: 'Reliability' })],
    proposal: [
      s('p503-10', 'Item difficulty and discrimination', 'CO2', 'Apply', 'Worked dataset in class', { syllabus: 'Item analysis' }),
      s('p503-11', 'Distractor analysis', 'CO2', 'Analyse', 'Small-group exercise', { syllabus: 'Distractor analysis' }),
      s('p503-12', 'Content and construct validity', 'CO3', 'Understand', 'Lecture with examples', { syllabus: 'Validity' }),
      s('p503-13', 'Criterion validity and prediction', 'CO3', 'Evaluate', 'Case discussion', { syllabus: 'Criterion validity' }),
    ],
    regenerated: [
      s('p503-10b', 'Item difficulty and discrimination', 'CO2', 'Apply', 'Worked dataset in class', { syllabus: 'Item analysis' }),
      s('p503-11b', 'Distractor analysis', 'CO2', 'Analyse', 'Small-group exercise', { syllabus: 'Distractor analysis' }),
      s('p503-12b', 'Content and construct validity', 'CO3', 'Understand', 'Lecture with a short quiz', { syllabus: 'Validity' }),
      s('p503-13b', 'Criterion validity and prediction', 'CO3', 'Evaluate', 'Case discussion', { syllabus: 'Criterion validity' }),
    ],
  },
  'psy-305l': {
    firstNumber: 1,
    scope: 'Practicals 1 to 3 · Attitude scales, reliability and item analysis',
    units: 'Practicals 1 to 3',
    instructions: '',
    outcomes: ['CO1', 'CO2', 'CO3'],
    hod: 'Dr. Leela Nair (HoD, Psychology)',
    source: 'from the approved lab syllabus 2026-27 and your timetable',
    startsWithDraft: false,
    delivered: [],
    proposal: [
      s('p305-1', 'Practical 1 · Administering a Likert attitude scale', 'CO1', 'Apply', 'Lab practical', { syllabus: 'Attitude scales' }),
      s('p305-2', 'Practical 2 · Reliability with split-half and Cronbach’s alpha', 'CO2', 'Apply', 'Lab practical with a worked dataset', { syllabus: 'Reliability' }),
      s('p305-3', 'Practical 3 · Item analysis on a 20-item aptitude test', 'CO3', 'Analyse', 'Lab practical', { syllabus: 'Item analysis' }),
    ],
    regenerated: [
      s('p305-1b', 'Practical 1 · Administering a Likert attitude scale', 'CO1', 'Apply', 'Lab practical in pairs', { syllabus: 'Attitude scales' }),
      s('p305-2b', 'Practical 2 · Reliability with split-half and Cronbach’s alpha', 'CO2', 'Apply', 'Lab practical with a worked dataset', { syllabus: 'Reliability' }),
      s('p305-3b', 'Practical 3 · Item analysis on a 20-item aptitude test', 'CO3', 'Analyse', 'Lab practical', { syllabus: 'Item analysis' }),
    ],
  },
};

/** Steps KAI shows while it drafts a new plan. */
export const planSteps = ['Reading the approved syllabus', 'Checking your timetable and room bookings', 'Applying your instructions', 'Drafting sessions'];

export const sessionLauncherPrompts: [string, string] = ['Which sessions cover CO3?', 'Is any Unit 4 topic missing from the plan?'];
