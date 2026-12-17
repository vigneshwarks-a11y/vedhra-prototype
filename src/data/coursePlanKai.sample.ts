/**
 * SAMPLE DATA for "Plan course with KAI" (whole-course plan, /courses/:courseId/plan-course) and the session-level KAI
 * helpers on the Sessions tab (Refine with KAI, Add unit, Assist with KAI, Spotlight). Not real records.
 *
 * Calendar: the shared sample "today" is Tue 24 Nov 2026 (HOME_TODAY) and the semester runs 19 Oct 2026 to 19 Feb 2027
 * (homeDate.sample SEMESTER). PSY-301 meets Mon and Wed 09:00 and Fri 11:00 (courses.sample). With the Diwali break
 * (9 to 11 Nov) that gives exactly 14 delivered sessions up to Mon 23 Nov, the last being S14 · Working memory:
 * Baddeley’s model, as in courseSessions.sample. Mid-semester exams (9 to 18 Dec) were added to the academic calendar
 * after plan v1 was approved, so four upcoming PSY-301 sessions fall inside them: that is the conflict KAI flags.
 */
import { HOME_TODAY, SEMESTER } from './homeDate.sample';
import type { Bloom } from './courseSessions.sample';

export const PLAN_TODAY = HOME_TODAY; // '2026-11-24'
export const TERM_LABEL = 'Odd 2026';

export type Weekday = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat';
export const WEEKDAYS: Weekday[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export type PlanUnit = { no: string; name: string; hours: number; co: string; topics: string };
export type PlanOutcome = { id: string; text: string };
export type PlanSlot = { day: Weekday; start: string; end: string; room: string };
export type BlockedDates = { from: string; to: string; label: string; /** added to the calendar after plan v1 was approved */ late?: boolean };
export type Division = { id: string; label: string; meta: string; defaultOn: boolean };

export type CourseKaiPlan = {
  syllabus: string;
  units: PlanUnit[];
  outcomes: PlanOutcome[];
  term: { start: string; end: string };
  slots: PlanSlot[];
  blocked: BlockedDates[];
  divisions: Division[];
  /** The approved session plan on record, or null when none exists yet (then publishing creates version 1). */
  approved: { version: number; by: string; on: string } | null;
  note: string;
  /** Lesson planning with KAI: the confirmed syllabus on record (version + date), or null when none is confirmed yet. */
  confirmed?: { version: number; on: string } | null;
};

const HOD = 'Dr. Leela Nair (HoD, Psychology)';
const TERM = { start: SEMESTER.start, end: SEMESTER.end };
const BLOCKED: BlockedDates[] = [
  { from: '2026-11-09', to: '2026-11-11', label: 'Diwali break' },
  { from: '2026-12-09', to: '2026-12-18', label: 'Mid-semester exams', late: true },
  { from: '2026-12-24', to: '2027-01-01', label: 'Winter break' },
  { from: '2027-01-26', to: '2027-01-26', label: 'Republic Day' },
];
const lines = (...t: string[]) => t.join('\n');

export const courseKaiPlans: Record<string, CourseKaiPlan> = {
  'psy-301': {
    syllabus: 'PSY-301 syllabus 2026-27 (BoS approved, Jun 2026).pdf',
    term: TERM,
    units: [
      { no: 'Unit 1', name: 'Foundations of cognitive psychology', hours: 6, co: 'CO1', topics: lines('What cognitive psychology studies', 'From behaviourism to the cognitive revolution', 'Research methods in cognition', 'Information-processing models', 'Cognitive neuroscience basics', 'Unit 1 review') },
      { no: 'Unit 2', name: 'Attention and perception', hours: 5, co: 'CO2', topics: lines('Selective attention: filter models', 'Divided attention and multitasking', 'Perceptual organisation', 'Object and face recognition', 'Attention in everyday life') },
      { no: 'Unit 3', name: 'Working memory', hours: 4, co: 'CO2', topics: lines('Short-term memory and its limits', 'Working memory components', 'Working memory: Baddeley’s model', 'Working memory recap and practice') },
      { no: 'Unit 4', name: 'Long-term memory', hours: 11, co: 'CO3', topics: lines('Long-term memory: encoding', 'Retrieval and forgetting', 'Memory lab: levels of processing', 'Memory in everyday life', 'Semantic and episodic memory', 'False memories and eyewitness testimony', 'Study strategies that use memory research', 'Autobiographical memory', 'Unit 4 review', 'Prospective memory', 'Memory and ageing') },
      { no: 'Unit 5', name: 'Language and thought', hours: 7, co: 'CO4', topics: lines('The structure of language', 'Speech perception', 'Reading and word recognition', 'Linguistic relativity', 'Concepts and categories', 'Bilingual cognition', 'Unit 5 review') },
      { no: 'Unit 6', name: 'Problem solving and decision making', hours: 6, co: 'CO5', topics: lines('Problem-solving strategies', 'Insight and creativity', 'Deductive and inductive reasoning', 'Heuristics and biases', 'Decisions under uncertainty', 'Course review and exam practice') },
    ],
    outcomes: [
      { id: 'CO1', text: 'Explain the core methods and models of cognitive psychology' },
      { id: 'CO2', text: 'Describe how attention and working memory limit everyday performance' },
      { id: 'CO3', text: 'Analyse how memories are encoded, stored and retrieved' },
      { id: 'CO4', text: 'Evaluate theories of language, concepts and thought' },
      { id: 'CO5', text: 'Apply research on reasoning and decisions to real problems' },
    ],
    slots: [
      { day: 'Mon', start: '09:00', end: '10:00', room: 'Room 201' },
      { day: 'Wed', start: '09:00', end: '10:00', room: 'Room 201' },
      { day: 'Fri', start: '11:00', end: '12:00', room: 'Room 201' },
    ],
    blocked: BLOCKED,
    divisions: [
      { id: 'A', label: 'Section A', meta: '8 students · timetable as above', defaultOn: true },
      { id: 'B', label: 'Section B', meta: '36 students · Tue, Thu 10:00 and Fri 14:00', defaultOn: false },
    ],
    approved: { version: 1, by: HOD, on: '12 Oct 2026' },
    note: 'Add a lab activity in Unit 4 and keep Fridays for tutorials',
    confirmed: { version: 2, on: '12 Jun 2026' },
  },
  'psy-512': {
    syllabus: 'PSY-512 syllabus 2026-27 (BoS approved, Jun 2026).pdf',
    term: TERM,
    units: [
      { no: 'Unit 1', name: 'Human-environment interaction', hours: 6, co: 'CO1', topics: lines('Human-environment interaction: an introduction', 'Behaviour settings and B = f(P, E)', 'Activity: map a space on campus') },
      { no: 'Unit 2', name: 'Perceiving environments', hours: 6, co: 'CO2', topics: lines('Perception of environments', 'Campus walk: what makes a place readable', 'Units 1 and 2 review') },
      { no: 'Unit 3', name: 'Stress and the built environment', hours: 6, co: 'CO3', topics: lines('Noise, crowding and stress', 'Restorative environments', 'Designing for wellbeing') },
      { no: 'Unit 4', name: 'Sustainable behaviour', hours: 6, co: 'CO4', topics: lines('Pro-environmental behaviour', 'Nudges and norms', 'Course review') },
    ],
    outcomes: [
      { id: 'CO1', text: 'Explain how people and settings shape each other' },
      { id: 'CO2', text: 'Analyse how people perceive and navigate places' },
      { id: 'CO3', text: 'Evaluate environmental sources of stress and restoration' },
      { id: 'CO4', text: 'Design a small intervention for sustainable behaviour' },
    ],
    slots: [
      { day: 'Mon', start: '11:00', end: '12:00', room: 'Lab 3B' },
      { day: 'Thu', start: '14:00', end: '16:00', room: 'Lab 3B' },
    ],
    blocked: BLOCKED,
    divisions: [{ id: 'E', label: 'Open elective', meta: '5 students · timetable as above', defaultOn: true }],
    approved: null,
    note: 'Keep the first session light and add a campus walk in Unit 2',
    confirmed: { version: 1, on: '18 Jun 2026' },
  },
  'psy-503': {
    syllabus: 'PSY-503 syllabus 2026-27 (BoS approved, Jun 2026).pdf',
    term: TERM,
    units: [
      { no: 'Unit 1', name: 'Measurement and scales', hours: 4, co: 'CO1', topics: lines('Why measure: constructs and indicators', 'Levels of measurement', 'Scaling methods', 'Writing good items') },
      { no: 'Unit 2', name: 'Reliability', hours: 5, co: 'CO2', topics: lines('Classical test theory', 'Test-retest reliability', 'Inter-rater reliability', 'Internal consistency', 'Reliability: split-half and Cronbach’s alpha') },
      { no: 'Unit 3', name: 'Item analysis', hours: 4, co: 'CO2', topics: lines('Item difficulty and discrimination', 'Distractor analysis', 'Item analysis lab', 'Unit 3 review') },
      { no: 'Unit 4', name: 'Validity', hours: 5, co: 'CO3', topics: lines('Content and construct validity', 'Criterion validity and prediction', 'Validity studies in practice', 'Bias and fairness in tests', 'Course review') },
    ],
    outcomes: [
      { id: 'CO1', text: 'Describe how psychological constructs are measured' },
      { id: 'CO2', text: 'Compute and interpret reliability and item statistics' },
      { id: 'CO3', text: 'Evaluate the validity of a test for a purpose' },
      { id: 'CO4', text: 'Report a psychometric analysis clearly' },
    ],
    slots: [
      { day: 'Tue', start: '10:00', end: '11:00', room: 'Room 105' },
      { day: 'Thu', start: '10:00', end: '11:00', room: 'Room 105' },
    ],
    blocked: BLOCKED,
    divisions: [{ id: 'A', label: 'Section A', meta: '5 students · timetable as above', defaultOn: true }],
    approved: { version: 1, by: HOD, on: '14 Oct 2026' },
    note: '',
    confirmed: { version: 1, on: '16 Jun 2026' },
  },
  'psy-305l': {
    syllabus: 'PSY-305L lab syllabus 2026-27 (BoS approved, Jun 2026).pdf',
    term: TERM,
    units: [
      { no: 'Practical 1', name: 'Attitude scales', hours: 2, co: 'CO1', topics: lines('Practical 1 · Administering a Likert attitude scale') },
      { no: 'Practical 2', name: 'Reliability', hours: 2, co: 'CO2', topics: lines('Practical 2 · Reliability with split-half and Cronbach’s alpha') },
      { no: 'Practical 3', name: 'Item analysis', hours: 2, co: 'CO3', topics: lines('Practical 3 · Item analysis on a 20-item aptitude test') },
      { no: 'Practical 4', name: 'Norms and scoring', hours: 4, co: 'CO3', topics: lines('Practical 4 · Building local norms', 'Practical 4 · Scoring and report writing') },
    ],
    outcomes: [
      { id: 'CO1', text: 'Administer a standard psychological scale ethically' },
      { id: 'CO2', text: 'Compute reliability from a real dataset' },
      { id: 'CO3', text: 'Analyse and report test items and norms' },
    ],
    slots: [{ day: 'Fri', start: '15:00', end: '17:00', room: 'Psych Lab 2' }],
    blocked: BLOCKED,
    divisions: [{ id: 'B', label: 'Batch B', meta: 'Enrolment open · timetable as above', defaultOn: true }],
    approved: null,
    note: '',
    /** The lab syllabus has not been confirmed for Lesson planning with KAI yet: it starts with the upload step. */
    confirmed: null,
  },
};

/* ── What KAI writes (sample generation, no AI service is connected) ── */

/** Activity + Bloom level KAI cycles through when it writes a session. */
export const KAI_ACTIVITIES: [string, Bloom][] = [
  ['Lecture with examples, then a two-question check', 'Understand'],
  ['Short demonstration experiment, then discuss the results', 'Apply'],
  ['Case discussion in small groups', 'Analyse'],
  ['Think-pair-share on a research finding', 'Analyse'],
  ['Short quiz, then discuss the most-missed item', 'Evaluate'],
];
export const ACTIVE_ACTIVITIES: [string, Bloom][] = [
  ['Pair task on a classic study, then report back', 'Apply'],
  ['Mini-experiment in class with the group’s own data', 'Analyse'],
  ['Jigsaw reading in groups of three', 'Analyse'],
  ['Debate: two research claims, one verdict', 'Evaluate'],
];
export const KAI_VERBS: [string, Bloom][] = [
  ['explain', 'Understand'],
  ['apply', 'Apply'],
  ['analyse', 'Analyse'],
  ['compare', 'Analyse'],
  ['evaluate', 'Evaluate'],
];

/** Quick instructions offered when regenerating one unit. */
export const UNIT_REGEN_CHIPS = ['More active learning', 'Add a practice quiz', 'Add a lab activity', 'Keep Fridays for tutorials'];

/** Teaching approaches offered in Refine with KAI. */
export const REFINE_APPROACHES = ['Lecture with examples', 'Active learning', 'Flipped class', 'Case discussion', 'Demonstration experiment', 'Lab activity'];

export const PLAN_SOURCE = 'From the approved syllabus 2026-27, your timetable and the academic calendar · sample output';

/** Topic-specific drafts for "Assist with KAI" in the session editor. Others are written from the topic. */
export const ASSIST_DRAFTS: Record<string, { desc: string; outcomes: string[]; summary: string }> = {
  'Long-term memory: encoding': {
    desc: 'How experiences become lasting memories. We compare shallow and deep processing, look at the generation and self-reference effects, and ask why rehearsal alone is a weak strategy.\n\nIn class: a 10-word recall demonstration in two conditions, then we compare the class results with Craik and Lockhart (1972).\n\nAfter the session: try the self-reference technique on one page of your notes and note what you still recall two days later.',
    outcomes: ['Explain the levels-of-processing account of encoding', 'Compare shallow and deep encoding using class data', 'Apply one encoding strategy to your own study'],
    summary: 'This week we look at how memories are formed. You will take part in a short recall demonstration and see why thinking about meaning beats repeating words. Bring your notes on working memory from S14.',
  },
  'Retrieval and forgetting': {
    desc: 'Why we forget, and why “forgotten” is often “not retrieved”. We cover decay and interference, encoding specificity and the testing effect.\n\nIn class: a short case discussion on a student who studied hard but blanked in an exam.\n\nAfter the session: write three retrieval-practice questions for this unit.',
    outcomes: ['Distinguish decay and interference accounts of forgetting', 'Analyse a forgetting case using encoding specificity', 'Use retrieval practice to plan revision'],
    summary: 'We look at why we forget and what helps us remember at the right moment. You will work on a short case in groups. Useful for your exam revision too.',
  },
  'False memories and eyewitness testimony': {
    desc: 'Memory is reconstructive. We look at the misinformation effect, the DRM paradigm and what this means for eyewitness evidence in court.\n\nIn class: a short video case, then group discussion of how the questions changed what people reported.\n\nAfter the session: read the Loftus and Palmer (1974) summary on the course page.',
    outcomes: ['Explain the misinformation effect', 'Analyse how question wording shapes recall', 'Evaluate the reliability of an eyewitness account'],
    summary: 'Can you remember something that never happened? This session shows how memories are rebuilt each time we recall them, with a video case and a group discussion.',
  },
};

/** Add unit dialog defaults. */
export const NEW_UNIT_DEFAULT_HOURS = 6;

/* ── Lesson planning with KAI (the guided chat on /courses/:courseId/plan-course) ── */

/** Wishes KAI offers in step 5 (multi-select). */
export const PLAN_WISHES: { value: string; label: string }[] = [
  { value: 'lab', label: 'A lab every week' },
  { value: 'revision', label: 'A revision session before exams' },
  { value: 'practice', label: 'More practice sessions' },
  { value: 'cases', label: 'Case studies' },
];

/** Teaching methods offered as pills when a session is edited on the review. */
export const PLAN_METHODS = ['Lecture with examples', 'Case discussion', 'Lab activity', 'Practice session', 'Think-pair-share', 'Demonstration', 'Flipped class', 'Revision'];

/** ✦ rewrite chips on the review, per unit and per session. */
export const PLAN_UNIT_REWRITES = ['More active learning', 'Add a practice quiz', 'Add a lab activity', 'Simpler language'];
export const PLAN_SESSION_REWRITES = ['Make it more active', 'Add a short quiz', 'Simpler language'];

/** What KAI "finds" when a syllabus file is read (sample: no file is really parsed). */
export const SYLLABUS_READ_NOTES: Record<string, string[]> = {
  'psy-301': ['Unit 4 lists 11 topics for 11 hours. Check that the hours are right.'],
  'psy-305l': ['The hours for Practical 4 were not stated clearly, so I read them as 4 h.'],
};

/** Unfinished plans already saved for a course (sample), shown under “Your unfinished plans”. */
export const SAMPLE_PLAN_DRAFTS: Record<string, { id: string; savedAt: string; at: number; units: string[] }[]> = {
  'psy-301': [{ id: 'g-sample-1', savedAt: '23/11/26, 16:20', at: 1, units: ['Unit 5', 'Unit 6'] }],
};

/** Example rows for Lesson Planning › Add › Bulk upload from spreadsheet (PSY-301 Units 5 and 6). */
export const BULK_SAMPLE_ROWS =
  'Session no, Dates, Unit, Topic, Outcomes (separate with |), Method, Planned hours, Session type\n' +
  '26, 14 Dec, Unit 5, Language and thought: an overview, CO4 · Explain how language shapes thought | Compare linguistic relativity claims, Lecture with examples, 1, In-campus\n' +
  '27, 16 Dec, Unit 5, Concepts and categorisation, CO4 · Distinguish prototype and exemplar models, Case discussion, 1, Hybrid\n' +
  '28, 18 Dec, Unit 6, Problem solving: heuristics and insight, CO5 · Apply problem-solving heuristics | Analyse insight problems, Practice session, 1, In-campus\n' +
  '29, 21 Dec, Unit 6, Decision making and biases, CO5 · Evaluate common decision biases, Flipped class, 1, Online';
