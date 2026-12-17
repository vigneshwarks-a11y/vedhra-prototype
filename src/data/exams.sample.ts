/**
 * SAMPLE DATA. Exams group (F06 Exams, F06.1 to F06.6, KAI checking F06.5b and F06.6b).
 * Copy follows the faculty HTML prototype as mirrored in Figma (03 Faculty Screens).
 * Nothing here is official: grades, booklets and KAI scores are representative only.
 */

/* ── Schedule strip (F06) ── */
export type ExamScheduleItem = { start: string; end?: string; title: string; place: string };
export type ExamDay = { key: string; dow: string; date: number; iso: string; items: ExamScheduleItem[] };

export const sampleExamWeek: ExamDay[] = [
  { key: 'sat', dow: 'Sat', date: 21, iso: '2026-11-21', items: [] },
  { key: 'sun', dow: 'Sun', date: 22, iso: '2026-11-22', items: [] },
  { key: 'mon', dow: 'Mon', date: 23, iso: '2026-11-23', items: [{ start: '11:00', end: '12:00', title: 'PSY-301 Internal 1 review', place: 'Room 201' }] },
  {
    key: 'tue',
    dow: 'Tue',
    date: 24,
    iso: '2026-11-24',
    items: [
      { start: '10:00', end: '11:30', title: 'Invigilation - PSY-301 Internal 2', place: 'Exam Hall 2' },
      { start: '14:00', end: '15:00', title: 'Evaluate PSY-503 Internal 1 scripts', place: 'Cabin 12' },
    ],
  },
  { key: 'wed', dow: 'Wed', date: 25, iso: '2026-11-25', items: [{ start: '09:30', end: '11:00', title: 'PSY-512 Mid-term (written)', place: 'Lab 3B' }] },
  { key: 'thu', dow: 'Thu', date: 26, iso: '2026-11-26', items: [{ start: '12:00', end: '13:00', title: 'Question paper due - PSY-301 End-term', place: 'Online' }] },
  { key: 'fri', dow: 'Fri', date: 27, iso: '2026-11-27', items: [] },
];
export const EXAM_TODAY_KEY = 'tue';

/** Upcoming items after the visible week, shown only in the "View all" list (Figma F06a 94:11118). */
export const sampleExamLater: ExamDay[] = [
  { key: 'sat28', dow: 'Sat', date: 28, iso: '2026-11-28', items: [{ start: '12:00', title: 'Invigilation - PSY-503 Internal 2', place: 'Room 114' }] },
];

/** KAI note per day (only days KAI has something useful to say). */
export const sampleScheduleNotes: Record<string, { text: string; source: string }> = {
  tue: {
    text: 'PSY-301 Internal 2 at 10:00. Seating and attendance sheet ready to print.',
    source: 'from the exam cell schedule and your roster · updated 08:02',
  },
};

/* ── Question papers (F06.1, F06.2) ── */
export type PaperStatus = 'pending' | 'alteration' | 'submitted';
export type QuestionPaper = {
  id: string;
  examType: string;
  className: string;
  courseCode: string;
  courseName: string;
  due: string;
  submittedOn: string | null;
  status: PaperStatus;
  /** Source office, shown in Needs Attention */
  from: string;
  term: string;
  format: string;
  /** KAI has a draft paper ready for this one */
  kaiDraft?: { questions: number; modules: string };
  /** Shown in the Needs Attention list on F06 */
  attention?: boolean;
};

export const sampleQuestionPapers: QuestionPaper[] = [
  {
    id: 'endterm-psy301',
    examType: 'End-term',
    className: 'Sem 3 · Sec Section A',
    courseCode: 'PSY-301',
    courseName: 'Cognitive Psychology',
    due: 'Thu, 26 Nov',
    submittedOn: null,
    status: 'pending',
    from: 'Controller of Examinations office',
    term: 'Semester 3 · 2026-27',
    format: 'Written + Quiz',
    kaiDraft: { questions: 8, modules: 'Modules 1 to 4' },
    attention: true,
  },
  {
    id: 'midterm-psy512',
    examType: 'Mid-term',
    className: 'Sem 5 · Sec Elective group 2',
    courseCode: 'PSY-512',
    courseName: 'Environmental Psychology',
    due: 'Sun, 29 Nov',
    submittedOn: null,
    status: 'pending',
    from: 'Elective coordinator',
    term: 'Semester 5 · 2026-27',
    format: 'Project + Written',
    attention: true,
  },
  {
    id: 'internal2-psy503',
    examType: 'Internal 2',
    className: 'Sem 5 · Sec Section A',
    courseCode: 'PSY-503',
    courseName: 'Research Methods',
    due: 'Mon, 30 Nov',
    submittedOn: null,
    status: 'alteration',
    from: 'Department of Psychology',
    term: 'Semester 5 · 2026-27',
    format: 'Written',
  },
  {
    id: 'practical-psy305l',
    examType: 'Practical',
    className: 'Sem 3 · Sec Batch B (enrolment open)',
    courseCode: 'PSY-305L',
    courseName: 'Psychometrics Practicum',
    due: 'Sat, 21 Nov',
    submittedOn: 'Thu, 19 Nov',
    status: 'submitted',
    from: 'Department of Psychology',
    term: 'Semester 3 · 2026-27',
    format: 'Practical + Viva',
  },
  {
    id: 'internal1-psy301',
    examType: 'Internal 1',
    className: 'Sem 3 · Sec Section A',
    courseCode: 'PSY-301',
    courseName: 'Cognitive Psychology',
    due: 'Mon, 2 Nov',
    submittedOn: 'Fri, 30 Oct',
    status: 'submitted',
    from: 'Department of Psychology',
    term: 'Semester 3 · 2026-27',
    format: 'Written',
  },
];

/** Files on record for already-submitted sample papers (View dialog). */
export const sampleSubmittedFiles: Record<string, { name: string; size: string }[]> = {
  'practical-psy305l': [
    { name: 'PSY-305L_Practical_question-paper.pdf', size: '412 KB' },
    { name: 'PSY-305L_Practical_model-answers.pdf', size: '388 KB' },
  ],
  'internal1-psy301': [
    { name: 'PSY-301_Internal1_question-paper.pdf', size: '296 KB' },
    { name: 'PSY-301_Internal1_model-answers.pdf', size: '341 KB' },
  ],
};

/* ── Invigilation (F06.3, F06.4) ── */
export type InvigilationRequest = {
  id: string;
  title: string;
  meta: string;
  dialogMeta: string;
  detail: string;
  clash: boolean;
  /** One-line clash check on the list */
  clashNote: string;
  /** Longer clash note in the dialog */
  dialogNote: string;
  /** What KAI drafts for "Draft relief request" */
  reliefDraft?: string;
};

export const sampleInvigilation: InvigilationRequest[] = [
  {
    id: 'inv-hall2',
    title: 'Invigilation duty - Exam Hall 2',
    meta: 'Invigilation · Due Tue, 24 Nov · Exam cell',
    dialogMeta: 'Invigilation · PSY-301 · Due Tue, 24 Nov · from Exam cell',
    detail: 'Room-level invigilation, 10:00-11:30. Report 20 minutes before start.',
    clash: true,
    clashNote: 'Clash: Environmental Psychology starts 11:00, Lab 3B',
    dialogNote: 'Clash: Environmental Psychology starts at 11:00 in Lab 3B. KAI can draft a note to the exam cell asking for relief from 10:50.',
    reliefDraft:
      'I can take the Exam Hall 2 duty on Tue 24 Nov from 10:00. My Environmental Psychology class starts at 11:00 in Lab 3B, so I request a relief invigilator from 10:50 to 11:30. Happy to swap for a later duty this week.',
  },
  {
    id: 'inv-room114',
    title: 'Invigilation duty - Room 114',
    meta: 'Invigilation · Due Sat, 28 Nov · Exam cell',
    // Dialog copy from Figma F06.4a (94:11887)
    dialogMeta: 'Invigilation · PSY-503 · Due Sat, 28 Nov · from Exam cell',
    detail: 'Relief invigilator for the PSY-503 internal, 10:00-12:00.',
    clash: false,
    clashNote: 'No clash: Saturday has no classes or meetings.',
    dialogNote: 'No clash: Saturday has no classes or meetings in your timetable.',
  },
];

/* ── Evaluation bundles and booklets (F06.5, F06.6, F06.5b, F06.6b) ── */
export const QUESTIONS = [
  { id: 'q1', label: 'Q1', max: 10, section: 'A' },
  { id: 'q2', label: 'Q2', max: 10, section: 'A' },
  { id: 'q3', label: 'Q3', max: 10, section: 'A' },
  { id: 'q4', label: 'Q4', max: 15, section: 'B' },
  { id: 'q5', label: 'Q5', max: 15, section: 'B' },
  { id: 'q6', label: 'Q6', max: 15, section: 'B' },
  { id: 'q7', label: 'Q7', max: 7.5, section: 'C' },
  { id: 'q8', label: 'Q8', max: 7.5, section: 'C' },
] as const;
export type QuestionId = (typeof QUESTIONS)[number]['id'];
export type Scores = Partial<Record<QuestionId, number>>;

export type Booklet = {
  id: string;
  barcode: string;
};

/* ── KAI checking (F06.5b set up, F06.6b review). KAI suggests; the faculty approves or edits every score. ── */
export type KaiQuestion = { prompt: string; model: string; points: string[] };
export type KaiFlag =
  /** Answer closely matches another booklet. `percentWithNotes` is the match when course-note wording is not excluded. */
  | { kind: 'similarity'; with: string; percent: number; percentWithNotes: number }
  | { kind: 'unclear'; note: string };
export type KaiAnswerNote = {
  /** What KAI read from the scan (otherwise built from the key points covered) */
  answer?: string;
  /** Overrides the generated reasoning */
  reason?: string;
  flag?: KaiFlag;
};
export type KaiSampleFile = { name: string; meta: string };
export type BundleKai = {
  /** Files already on record for this exam. `paperId` reuses the paper uploaded on Question papers. */
  files?: { paper: KaiSampleFile; model: KaiSampleFile };
  paperId?: string;
  scans: string;
  estimate: string;
  questions: Record<QuestionId, KaiQuestion>;
  /** KAI score per booklet, Q1 to Q8 in order */
  scores: Record<string, number[]>;
  /** Keyed `${bookletId}:${questionId}` */
  notes: Record<string, KaiAnswerNote>;
};

export type Bundle = {
  id: string;
  courseCode: string;
  courseName: string;
  exam: string;
  due: string;
  from: string;
  booklets: Booklet[];
  kai: BundleKai;
};

export const sampleBundles: Bundle[] = [
  {
    id: 'psy-503',
    courseCode: 'PSY-503',
    courseName: 'Research Methods',
    exam: 'Internal 1',
    due: 'Wed, 25 Nov',
    from: 'Department of Psychology',
    booklets: [
      { id: 'RESMETH-BF38991', barcode: '81896566963' },
      { id: 'RESMETH-BF38992', barcode: '81896566964' },
      { id: 'RESMETH-BF38993', barcode: '81896566965' },
      { id: 'RESMETH-BF38994', barcode: '81896566966' },
      { id: 'RESMETH-BF38995', barcode: '81896566967' },
    ],
    kai: {
      files: {
        paper: { name: 'Question paper · Internal 1.pdf', meta: '4 pages · 8 questions found' },
        model: { name: 'Model answer and marking scheme.pdf', meta: '6 pages · marks per point found' },
      },
      scans: '5 booklets · 3 pages each',
      estimate: 'About 2 minutes',
      questions: {
        q1: {
          prompt: 'Define internal and external validity',
          model: 'Internal validity: the design supports a causal conclusion. External validity: results generalise beyond the sample. One example of each and one threat.',
          points: ['internal validity', 'external validity', 'an example of each', 'one threat to validity'],
        },
        q2: {
          prompt: 'Compare probability and non-probability sampling',
          model: 'Probability sampling gives every member a known chance of selection; non-probability sampling does not. A worked example and one source of sampling bias.',
          points: ['probability sampling', 'non-probability sampling', 'a worked example', 'sampling bias'],
        },
        q3: {
          prompt: 'Operationalise the variables in a hypothesis',
          model: 'Name the independent and dependent variables, define each so it can be measured, and restate the hypothesis.',
          points: ['the independent variable', 'the dependent variable', 'a measurable definition', 'the restated hypothesis'],
        },
        q4: {
          prompt: 'Compare survey and experimental designs',
          model: 'Experiments control variables and support causal claims; surveys reach more people at lower cost. Illustrate with one study.',
          points: ['control over variables', 'causal inference', 'cost and scale', 'an example study'],
        },
        q5: {
          prompt: 'Design a study to test a causal claim',
          model: 'Random assignment, a control group, pre/post measures, and control of confounds such as practice effects.',
          points: ['random assignment', 'a control group', 'pre/post measures', 'a named confound beyond practice effects'],
        },
        q6: {
          prompt: 'Explain reliability and how to test it',
          model: "Test-retest, inter-rater and internal consistency (for example Cronbach's alpha), and how each is reported.",
          points: ['test-retest reliability', 'inter-rater reliability', 'internal consistency', 'how it is reported'],
        },
        q7: {
          prompt: 'Explain informed consent',
          model: 'Participation is voluntary, participants can withdraw at any time, and they are debriefed afterwards.',
          points: ['voluntary participation', 'the right to withdraw', 'debriefing'],
        },
        q8: {
          prompt: 'Distinguish Type I and Type II errors',
          model: 'A Type I error rejects a true null hypothesis; a Type II error misses a real effect. Alpha sets the Type I rate.',
          points: ['Type I error', 'Type II error', 'the role of alpha'],
        },
      },
      // Totals with best 2 of 3 in Section B: 58, 61, 44, 52, 66 (Figma F06.6b)
      scores: {
        'RESMETH-BF38991': [8, 7, 9, 12, 11, 10, 6, 5],
        'RESMETH-BF38992': [8, 8, 7, 13, 12, 8, 7, 6],
        'RESMETH-BF38993': [6, 5, 7, 8, 9, 6, 5, 4],
        'RESMETH-BF38994': [7, 6, 8, 10, 9, 7, 6, 6],
        'RESMETH-BF38995': [9, 9, 8, 14, 13, 12, 7, 6],
      },
      notes: {
        'RESMETH-BF38993:q5': {
          answer: 'Randomly assign participants to two groups… measure anxiety before and after… [illegible line] …control for practice effects.',
          reason: 'Covers random assignment, control group and pre/post. Misses a named confound beyond practice effects. One line is illegible, so check the scan.',
          flag: { kind: 'similarity', with: 'RESMETH-BF38991', percent: 72, percentWithNotes: 81 },
        },
        'RESMETH-BF38991:q5': {
          answer: 'Randomly assign participants to two groups, measure anxiety before and after the session, keep a control group with no intervention, and control for practice effects.',
          reason: 'Covers random assignment, a control group and pre/post measures. Misses a named confound beyond practice effects.',
        },
      },
    },
  },
  {
    id: 'psy-301',
    courseCode: 'PSY-301',
    courseName: 'Cognitive Psychology',
    exam: 'Internal 1',
    due: 'Fri, 27 Nov',
    from: 'Department of Psychology',
    booklets: [
      { id: 'COGPSY-BF41201', barcode: '81896570121' },
      { id: 'COGPSY-BF41202', barcode: '81896570122' },
      { id: 'COGPSY-BF41203', barcode: '81896570123' },
      { id: 'COGPSY-BF41204', barcode: '81896570124' },
    ],
    kai: {
      // Reuses the Internal 1 paper and model answer submitted on Question papers (F06.1)
      paperId: 'internal1-psy301',
      scans: '4 booklets · 3 pages each',
      estimate: 'About 2 minutes',
      questions: {
        q1: {
          prompt: 'Define selective attention',
          model: 'Focusing on one input while filtering out others, for example following one voice at a party.',
          points: ['a definition of selective attention', 'the filtering of other inputs', 'an everyday example'],
        },
        q2: {
          prompt: 'Explain the multi-store model of memory',
          model: 'Sensory, short-term and long-term stores, with rehearsal moving information between them.',
          points: ['sensory memory', 'short-term memory', 'long-term memory', 'rehearsal'],
        },
        q3: {
          prompt: 'What is a schema?',
          model: 'An organised knowledge structure that guides what we notice and recall, with an example.',
          points: ['a definition of a schema', 'how schemas guide recall', 'an example'],
        },
        q4: {
          prompt: "Compare Broadbent's and Treisman's models of attention",
          model: 'Early selection filter versus attenuation, evidence from dichotic listening, and a critique of each.',
          points: ['early selection', 'attenuation', 'evidence from dichotic listening', 'a critique of each'],
        },
        q5: {
          prompt: 'Describe working memory and its components',
          model: 'Central executive, phonological loop, visuospatial sketchpad and episodic buffer.',
          points: ['the central executive', 'the phonological loop', 'the visuospatial sketchpad', 'the episodic buffer'],
        },
        q6: {
          prompt: 'Evaluate levels of processing',
          model: 'Shallow versus deep processing, supporting evidence, one limitation and one application.',
          points: ['shallow and deep processing', 'supporting evidence', 'a limitation', 'an application'],
        },
        q7: {
          prompt: 'Define cognitive load',
          model: 'Intrinsic, extraneous and germane load.',
          points: ['intrinsic load', 'extraneous load', 'germane load'],
        },
        q8: {
          prompt: 'What is priming?',
          model: 'Exposure to one stimulus changes the response to a later one, for example semantic priming.',
          points: ['a definition of priming', 'semantic priming', 'an example'],
        },
      },
      scores: {
        'COGPSY-BF41201': [8, 7, 7, 12, 11, 10, 6, 6],
        'COGPSY-BF41202': [6, 7, 5, 10, 9, 11, 5, 5.5],
        'COGPSY-BF41203': [7, 4, 6, 9, 12, 10, 6, 5],
        'COGPSY-BF41204': [9, 8, 9, 13, 14, 12, 7, 6.5],
      },
      notes: {
        'COGPSY-BF41203:q2': {
          answer: 'Sensory memory holds input briefly… [smudged diagram] …long-term memory.',
          reason: 'Covers sensory and long-term memory. The diagram for short-term memory and rehearsal is smudged, so check the scan.',
          flag: { kind: 'unclear', note: 'The diagram on page 1 is smudged. KAI could not read the short-term memory part.' },
        },
      },
    },
  },
];

/* ── Grade distribution (F06) ── */
export const GRADES = ['O', 'A+', 'A', 'B+', 'B', 'C', 'F'] as const;
export type Grade = (typeof GRADES)[number];
export type Distribution = {
  courseId: string;
  course: string;
  semester: string;
  counts: Record<Grade, number>;
  insight?: { grade: Grade; title: string; body: string; source: string; action: string; prompt: string; studentsTo: string };
};

export const sampleDistributions: Distribution[] = [
  {
    courseId: 'psy-301',
    course: 'PSY-301 · Cognitive Psychology',
    semester: 'Semester 3',
    counts: { O: 1, 'A+': 1, A: 1, 'B+': 2, B: 0, C: 3, F: 0 },
    insight: {
      grade: 'C',
      title: '3 of 8 students are at C',
      body: 'All three lost marks on the working-memory answer',
      source: 'from Internal 1 scripts · PSY-301',
      action: 'Draft a recap',
      prompt: 'Draft a short working-memory recap for the 3 students at C in Cognitive Psychology before Internal 2',
      studentsTo: '/students/psy-301',
    },
  },
  {
    courseId: 'psy-503',
    course: 'PSY-503 · Research Methods',
    semester: 'Semester 5',
    counts: { O: 0, 'A+': 1, A: 2, 'B+': 1, B: 1, C: 0, F: 0 },
  },
  {
    courseId: 'psy-512',
    course: 'PSY-512 · Environmental Psychology',
    semester: 'Semester 5',
    counts: { O: 1, 'A+': 0, A: 1, 'B+': 1, B: 1, C: 1, F: 0 },
  },
];
