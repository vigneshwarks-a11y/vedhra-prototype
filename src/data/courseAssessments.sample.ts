/**
 * SAMPLE DATA for the course workspace Assessments tab:
 * the tab index (no Figma frame), F02.8 Create quiz with KAI (113:15608), F02.9 Create assignment with KAI (113:16047)
 * and F02.10 Evaluate with KAI (113:16321). Not real records. Names match the PSY-301 roster in courses.sample.ts.
 * Today in the prototype is Tue 24 Nov 2026.
 */

export type Bloom = 'Remember' | 'Understand' | 'Apply' | 'Analyse' | 'Evaluate' | 'Create';
export const BLOOM_LEVELS: Bloom[] = ['Remember', 'Understand', 'Apply', 'Analyse', 'Evaluate', 'Create'];

/** draft = created with KAI, not reviewed. Students only ever see approved, published work. */
export type AssessmentStatus = 'draft' | 'scheduled' | 'open' | 'closed' | 'evaluating' | 'released';

export type QuestionOrigin = 'kai' | 'bank' | 'import' | 'faculty';

export type QuizQuestion = {
  id: string;
  text: string;
  outcome: string;
  bloom: Bloom;
  origin: QuestionOrigin;
  status: 'draft' | 'approved';
  /** Set once the faculty edits the wording or answer */
  edited?: boolean;
  /** Something KAI could not confirm; the faculty picks the expected answer in the answer key */
  check?: { note: string; question: string; options: string[] };
  answer: string;
  explanation: string;
  /** Other wordings KAI can regenerate to, in order */
  alternates?: string[];
  /** Create quiz with KAI: answer options (MCQ / true-false) and the correct one */
  options?: string[];
  correct?: number;
  difficulty?: 'Easy' | 'Medium' | 'Hard';
  marks?: number;
  /** KAI re-solved the answer and it matched ("Answer verified"); false = "Check answer" */
  verified?: boolean;
  /** "MCQ", "True or false", "Short answer" */
  qtype?: string;
};

export type Quiz = {
  id: string;
  kind: 'quiz';
  /** "Quiz 2" */
  label: string;
  /** "Working memory" */
  topic: string;
  practice?: boolean;
  minutes: number;
  attempts: string;
  opens: { date: string; time: string };
  closes?: string;
  sources: string[];
  questions: QuizQuestion[];
  status: AssessmentStatus;
  createdWithKai: boolean;
  submissions?: { done: number; total: number };
  /** Short result line for open or closed quizzes */
  result?: string;
  /** New quizzes start with KAI drafting (simulated), then show the drafted questions */
  drafting?: boolean;
  /** Quiz tab row meta (KAI LMS reference): "Unit 3", "weight 5%" or "Ungraded", Individual / Group / Overall */
  unit?: string;
  weight?: string;
  mode?: AssessmentMode;
};

export type AssessmentMode = 'Individual' | 'Group' | 'Overall';
/** A file attached for students ("2 files attached for students") */
export type BriefFile = { name: string; type: string; size: string };

export type RubricRow = { id: string; criterion: string; excellent: string; adequate: string; needsWork: string; marks: number };

export type Assignment = {
  id: string;
  kind: 'assignment';
  /** "Assignment 2" */
  label: string;
  topic: string;
  brief: string;
  due: { date: string; time: string };
  outcomes: string[];
  rubric: RubricRow[];
  /** Student AI use rules, from the course settings */
  aiPolicy: string[];
  status: AssessmentStatus;
  createdWithKai: boolean;
  /** The faculty changed the brief or rubric by hand (the ✦ tag goes away) */
  edited?: boolean;
  submissions?: { done: number; total: number };
  /** Versions "Refine with KAI" can propose, keyed by the refine prompt */
  refinements: { prompt: string; brief: string }[];
  drafting?: boolean;
  /** Assignment tab row and detail (KAI LMS reference) */
  unit?: string;
  weight?: string;
  mode?: AssessmentMode;
  files?: BriefFile[];
  /** "8 individual briefs": each student gets their own brief */
  individualBriefs?: boolean;
};

export type Assessment = Quiz | Assignment;

export type SubmissionSample = {
  studentId: string;
  name: string;
  submittedOn: string;
  words: number;
  /** Scores per rubric criterion, drafted by KAI from the rubric */
  scores: number[];
  comments: string[];
  /** A second KAI draft of the comments, used by "Redraft feedback" */
  redraft: string[];
  status: 'draft' | 'confirmed' | 'flagged';
  flag?: { title: string; body: string; source: string };
  excerpt: string[];
};

export const quizSourcesDefault = ['Approved syllabus · Unit 3', 'Session 14 slides', 'Question bank · 12 approved items'];

/* ── PSY-301 Cognitive Psychology ── */

const workingMemoryRubric: RubricRow[] = [
  {
    id: 'r1',
    criterion: 'Use of models',
    excellent: 'Applies the right model to each entry and explains why',
    adequate: 'Names a model but links it loosely',
    needsWork: 'No clear model',
    marks: 6,
  },
  { id: 'r2', criterion: 'Evidence from the diary', excellent: 'Specific, dated entries', adequate: 'General description', needsWork: 'Entries missing', marks: 4 },
  { id: 'r3', criterion: 'Clarity and referencing', excellent: 'Clear, cites course material', adequate: 'Mostly clear', needsWork: 'Hard to follow, no references', marks: 5 },
];

const aiPolicy = ['Course tutor can explain the models', 'Tutor will not write or rewrite answers', 'Students see their own AI use log'];

const quiz2: Quiz = {
  id: 'q2',
  kind: 'quiz',
  label: 'Quiz 2',
  topic: 'Working memory',
  unit: 'Unit 3',
  weight: '5%',
  mode: 'Individual',
  minutes: 20,
  attempts: 'one attempt',
  opens: { date: '2026-11-30', time: '09:00' },
  sources: quizSourcesDefault,
  status: 'draft',
  createdWithKai: true,
  questions: [
    {
      id: 'q2-1',
      text: 'Which component of Baddeley’s model stores verbal information for a short time?',
      outcome: 'CO2',
      bloom: 'Remember',
      origin: 'kai',
      status: 'approved',
      answer: 'The phonological loop (phonological store)',
      explanation: 'The phonological store holds speech-based information for about two seconds unless it is rehearsed.',
      alternates: ['Name the working memory component that holds speech-based information for about two seconds.'],
    },
    {
      id: 'q2-2',
      text: 'A student repeats a phone number to remember it. Which process is this?',
      outcome: 'CO2',
      bloom: 'Apply',
      origin: 'kai',
      status: 'draft',
      answer: 'Articulatory rehearsal (maintenance rehearsal in the phonological loop)',
      explanation: 'Repeating the number refreshes it in the phonological store through the articulatory control process.',
      alternates: [
        'Before dialling, Kavya says a new phone number under her breath again and again. Which working memory process is she using?',
        'Which process keeps a phone number available while you look for a pen to write it down?',
      ],
    },
    {
      id: 'q2-3',
      text: 'Why does articulatory suppression reduce recall of word lists but not of shapes?',
      outcome: 'CO2',
      bloom: 'Analyse',
      origin: 'kai',
      status: 'draft',
      check: {
        note: 'KAI could not confirm whether the expected answer should mention the phonological store or the rehearsal loop. Check the answer key.',
        question: 'The expected answer should mention',
        options: ['The rehearsal loop', 'The phonological store', 'Both, with rehearsal as the key point'],
      },
      answer: 'Suppression occupies articulatory rehearsal, so words cannot be refreshed; shapes are held in the visuospatial sketchpad, which suppression does not load.',
      explanation: 'Dual-task evidence for separate verbal and visuospatial subsystems.',
      alternates: ['Saying “the, the, the” while learning a list lowers recall of words but not of shapes. Explain why.'],
    },
    {
      id: 'q2-4',
      text: 'Match each task to the subsystem it loads most.',
      outcome: 'CO2',
      bloom: 'Understand',
      origin: 'kai',
      status: 'draft',
      answer: 'Mental rotation: visuospatial sketchpad · Counting backwards: phonological loop · Switching between rules: central executive',
      explanation: 'Each task maps to the subsystem whose capacity it uses most.',
      alternates: ['For each everyday task, choose the working memory component it relies on most.'],
    },
    {
      id: 'q2-5',
      text: 'Design a dual-task study that separates the visuospatial sketchpad from the central executive.',
      outcome: 'CO2',
      bloom: 'Create',
      origin: 'kai',
      status: 'draft',
      answer: 'A spatial tapping task with and without random number generation, comparing a spatial span measure across conditions.',
      explanation: 'A good design isolates one subsystem per secondary task and names the measure and the predicted pattern.',
      alternates: ['Outline an experiment that would show the central executive is separate from the visuospatial sketchpad.'],
    },
  ],
};

const quiz1: Quiz = {
  id: 'q1',
  kind: 'quiz',
  label: 'Quiz 1',
  topic: 'Sensory memory and attention',
  minutes: 20,
  attempts: 'one attempt',
  opens: { date: '2026-11-09', time: '09:00' },
  closes: '2026-11-13',
  sources: ['Approved syllabus · Units 1 and 2', 'Sessions 4 to 9 slides'],
  status: 'closed',
  createdWithKai: false,
  submissions: { done: 8, total: 8 },
  result: 'Average 7.1 of 10 · Q4 and Q7 were most missed',
  unit: 'Unit 1',
  weight: '5%',
  mode: 'Individual',
  questions: [
    { id: 'q1-1', text: 'What is the approximate duration of iconic memory?', outcome: 'CO1', bloom: 'Remember', origin: 'faculty', status: 'approved', answer: 'About 250 to 500 ms', explanation: 'Sperling’s partial report studies.', marks: 2 },
    { id: 'q1-2', text: 'Explain the difference between early and late selection theories of attention.', outcome: 'CO1', bloom: 'Understand', origin: 'faculty', status: 'approved', answer: 'Early selection filters before meaning is processed; late selection after.', explanation: 'Broadbent versus Deutsch and Deutsch.', marks: 3 },
    { id: 'q1-3', text: 'Why does the cocktail party effect challenge Broadbent’s filter model?', outcome: 'CO1', bloom: 'Analyse', origin: 'bank', status: 'approved', answer: 'Meaningful unattended input (your name) still breaks through.', explanation: 'Shows some semantic processing of the unattended channel.', marks: 3 },
    { id: 'q1-4', text: 'A driver misses a cyclist while talking on the phone. Which concept explains this?', outcome: 'CO1', bloom: 'Apply', origin: 'faculty', status: 'approved', answer: 'Inattentional blindness under divided attention', explanation: 'Limited attentional capacity.', marks: 2 },
  ],
};

/** "Draft practice quiz" on the Overview (Figma F02.1 KAI teaching recommendations) opens this one. */
const practiceQuiz: Quiz = {
  id: 'q3',
  kind: 'quiz',
  label: 'Practice quiz',
  topic: 'Phonological loop and sketchpad',
  practice: true,
  unit: 'Unit 3',
  weight: 'Ungraded',
  mode: 'Individual',
  minutes: 10,
  attempts: 'unlimited attempts',
  opens: { date: '2026-11-25', time: '09:00' },
  sources: ['Quiz 1 results · Q4 and Q7', 'Session 14 slides', 'Approved syllabus · Unit 3'],
  status: 'draft',
  createdWithKai: true,
  drafting: true,
  questions: [
    {
      id: 'q3-1',
      text: 'Which working memory component holds the layout of a room you have just left?',
      outcome: 'CO2',
      bloom: 'Remember',
      origin: 'kai',
      status: 'draft',
      answer: 'The visuospatial sketchpad',
      explanation: 'Spatial layout is visuospatial information.',
      alternates: ['Where in working memory is a mental map of a room held?'],
    },
    {
      id: 'q3-2',
      text: 'Counting the windows in your house uses which two components together?',
      outcome: 'CO2',
      bloom: 'Understand',
      origin: 'kai',
      status: 'draft',
      answer: 'The visuospatial sketchpad (imagery) and the phonological loop (counting)',
      explanation: 'A classic example of the two slave systems working together under the central executive.',
      alternates: ['Imagining your house and counting its windows: which subsystems are involved?'],
    },
    {
      id: 'q3-3',
      text: 'Tapping a pattern on the desk makes it harder to remember a route. Why?',
      outcome: 'CO2',
      bloom: 'Apply',
      origin: 'kai',
      status: 'draft',
      answer: 'Both tasks load the visuospatial sketchpad, so they compete for the same capacity.',
      explanation: 'Selective interference within one subsystem.',
      alternates: ['Why does spatial tapping interfere with remembering directions but not a word list?'],
    },
    {
      id: 'q3-4',
      text: 'Which result would show the phonological loop and the sketchpad are separate?',
      outcome: 'CO2',
      bloom: 'Analyse',
      origin: 'kai',
      status: 'draft',
      answer: 'Verbal suppression lowers word recall but not spatial recall, and spatial tapping does the reverse (a double dissociation).',
      explanation: 'Double dissociation is the key evidence.',
      alternates: ['Describe the pattern of results that separates the two subsystems.'],
    },
    {
      id: 'q3-5',
      text: 'True or false: the word length effect disappears under articulatory suppression.',
      outcome: 'CO2',
      bloom: 'Remember',
      origin: 'kai',
      status: 'draft',
      answer: 'True',
      explanation: 'With rehearsal blocked, longer words no longer take longer to rehearse.',
      alternates: ['What happens to the word length effect when rehearsal is blocked?'],
    },
  ],
};

/** Assignment 1 is marked question by question (Q1 descriptive, Q2 numerical, Q3 code), so its rubric rows are the questions. */
const attentionRubric: RubricRow[] = [
  {
    id: 'r1',
    criterion: 'Q1 · Theory applied to a log entry',
    excellent: 'Names the right theory and uses it to explain the slip',
    adequate: 'Names a theory but links it loosely',
    needsWork: 'Describes the slip without a theory',
    marks: 6,
  },
  { id: 'r2', criterion: 'Q2 · Stroop interference', excellent: 'Correct value with working', adequate: 'Right method, small slip', needsWork: 'Wrong method', marks: 4 },
  { id: 'r3', criterion: 'Q3 · stroop_effect() function', excellent: 'Passes every test, readable', adequate: 'Passes most tests', needsWork: 'Does not run', marks: 5 },
];

const assignment1: Assignment = {
  id: 'a1',
  kind: 'assignment',
  label: 'Assignment 1',
  topic: 'Attention in everyday life',
  brief:
    'Part A: keep a two-day log of moments when your attention slipped or held, and explain one entry using a theory from Units 1 and 2. Part B: run the Stroop mini-task, report the interference in milliseconds and submit a Python function stroop_effect() that computes it.',
  due: { date: '2026-11-09', time: '23:59' },
  outcomes: ['CO1', 'CO2'],
  rubric: attentionRubric,
  aiPolicy,
  status: 'evaluating',
  createdWithKai: false,
  submissions: { done: 8, total: 8 },
  refinements: [],
  unit: 'Unit 2',
  weight: '10%',
  mode: 'Individual',
  files: [
    { name: 'attention-log-template.docx', type: 'DOCX', size: '18 KB' },
    { name: 'stroop_starter.py', type: 'PY', size: '2 KB' },
  ],
};

const assignment2: Assignment = {
  id: 'a2',
  kind: 'assignment',
  label: 'Assignment 2',
  topic: 'Memory in everyday life',
  brief:
    'Keep a three-day diary of moments when you forgot or remembered something unexpectedly. Pick two entries and explain each using one model from Units 3 and 4. 800 to 1,000 words.',
  due: { date: '2026-12-11', time: '23:59' },
  outcomes: ['CO2', 'CO3'],
  rubric: workingMemoryRubric,
  aiPolicy,
  status: 'draft',
  createdWithKai: true,
  unit: 'Unit 3',
  weight: '10%',
  mode: 'Individual',
  files: [{ name: 'memory-diary-template.docx', type: 'DOCX', size: '16 KB' }],
  refinements: [
    {
      prompt: 'Make it shorter',
      brief:
        'Keep a three-day memory diary. Explain two entries, each with one model from Units 3 and 4. 800 to 1,000 words.',
    },
    {
      prompt: 'Add a worked example',
      brief:
        'Keep a three-day diary of moments when you forgot or remembered something unexpectedly. Pick two entries and explain each using one model from Units 3 and 4. Example: forgetting why you walked into a room can be read as context-dependent retrieval failure. 800 to 1,000 words.',
    },
    {
      prompt: 'Ask for a reflection paragraph',
      brief:
        'Keep a three-day diary of moments when you forgot or remembered something unexpectedly. Pick two entries and explain each using one model from Units 3 and 4. End with one paragraph on what you would change in your own study habits. 900 to 1,100 words.',
    },
  ],
};

/** Upcoming items, so the Quiz and Assignment tabs' Upcoming filter has something scheduled. */
const quiz3: Quiz = {
  id: 'q4',
  kind: 'quiz',
  label: 'Quiz 3',
  topic: 'Long-term memory',
  minutes: 15,
  attempts: 'one attempt',
  opens: { date: '2026-12-03', time: '10:00' },
  closes: '2026-12-05',
  sources: ['Approved syllabus · Unit 4', 'Question bank · 4 approved items'],
  status: 'scheduled',
  createdWithKai: false,
  unit: 'Unit 4',
  weight: '5%',
  mode: 'Group',
  questions: [
    { id: 'q4-1', text: 'What is the capacity of working memory according to Cowan?', outcome: 'CO2', bloom: 'Remember', origin: 'bank', status: 'approved', answer: 'About 4 chunks', explanation: 'Cowan (2001).', options: ['About 4 chunks', '7 ± 2 items', 'Unlimited', '2 chunks'], correct: 0, marks: 1, qtype: 'MCQ' },
    { id: 'q4-2', text: 'Explain the role of the episodic buffer.', outcome: 'CO2', bloom: 'Understand', origin: 'bank', status: 'approved', answer: 'It binds information from the subsystems and long-term memory into episodes.', explanation: 'Added by Baddeley in 2000.', marks: 4, qtype: 'Short answer' },
    { id: 'q4-3', text: 'Why are deeply processed words recalled better than shallowly processed ones?', outcome: 'CO3', bloom: 'Understand', origin: 'faculty', status: 'approved', answer: 'Semantic processing creates richer, more distinctive traces.', explanation: 'Craik and Lockhart (1972).', options: ['Semantic processing creates richer traces', 'They are shorter', 'They are rehearsed less', 'They are seen first'], correct: 0, marks: 1, qtype: 'MCQ' },
  ],
};

const assignment3: Assignment = {
  id: 'a3',
  kind: 'assignment',
  label: 'Assignment 3',
  topic: 'Levels of processing replication',
  brief:
    'Run a short levels-of-processing replication with three classmates (shallow, phonemic and semantic conditions), report recall per condition and explain the pattern with Craik and Lockhart. 1,000 to 1,200 words.',
  due: { date: '2026-12-04', time: '23:59' },
  outcomes: ['CO3'],
  rubric: workingMemoryRubric,
  aiPolicy,
  status: 'scheduled',
  createdWithKai: false,
  refinements: [],
  unit: 'Unit 4',
  weight: '15%',
  mode: 'Individual',
  individualBriefs: true,
  files: [{ name: 'lop-word-lists.pdf', type: 'PDF', size: '64 KB' }],
};

/* ── PSY-503 Research Methods ── (invented in the same shape) */
const sampling: Quiz = {
  id: 'q1',
  kind: 'quiz',
  label: 'Quiz 3',
  topic: 'Sampling',
  minutes: 15,
  attempts: 'one attempt',
  opens: { date: '2026-11-27', time: '11:00' },
  sources: ['Approved syllabus · Module 3', 'Session 11 slides'],
  status: 'draft',
  createdWithKai: true,
  questions: [
    { id: 's-1', text: 'What is a sampling frame?', outcome: 'CO2', bloom: 'Remember', origin: 'kai', status: 'draft', answer: 'The list of the population from which the sample is drawn.', explanation: 'Defines who can be selected.', alternates: ['Define a sampling frame in one sentence.'] },
    { id: 's-2', text: 'Why does stratified sampling reduce sampling error for known subgroups?', outcome: 'CO2', bloom: 'Understand', origin: 'kai', status: 'draft', answer: 'Each stratum is represented in proportion, so subgroup variance does not add to error.', explanation: 'Proportional allocation.', alternates: ['Explain how stratifying by year of study lowers sampling error.'] },
    { id: 's-3', text: 'A survey is posted in a campus Instagram story. Name the sampling method and one bias.', outcome: 'CO2', bloom: 'Apply', origin: 'kai', status: 'draft', answer: 'Convenience (self-selected) sampling; volunteer bias.', explanation: 'Only followers who choose to respond are included.', alternates: ['Which sampling method is a link shared in a class group chat, and what is its main bias?'] },
    { id: 's-4', text: 'Compare cluster and stratified sampling for a 40-college survey.', outcome: 'CO3', bloom: 'Analyse', origin: 'kai', status: 'draft', answer: 'Cluster samples whole colleges (cheaper, more error); stratified samples within every college (more precise).', explanation: 'Cost versus precision.', alternates: ['When would cluster sampling be better than stratified sampling across 40 colleges?'] },
  ],
};

const placeQuiz: Quiz = {
  id: 'q1',
  kind: 'quiz',
  label: 'Quiz 1',
  topic: 'Place attachment',
  minutes: 15,
  attempts: 'one attempt',
  opens: { date: '2026-11-23', time: '10:00' },
  closes: '2026-11-28',
  sources: ['Approved syllabus · Unit 2'],
  status: 'open',
  createdWithKai: false,
  submissions: { done: 3, total: 5 },
  unit: 'Unit 2',
  weight: '5%',
  mode: 'Individual',
  result: '3 of 5 attempted · closes Sat 28 Nov',
  questions: [
    { id: 'p-1', text: 'Define place attachment in one sentence.', outcome: 'CO1', bloom: 'Remember', origin: 'faculty', status: 'approved', answer: 'An emotional bond between a person and a place.', explanation: 'Low and Altman.' },
    { id: 'p-2', text: 'Give one reason residents resist relocation after a flood.', outcome: 'CO1', bloom: 'Understand', origin: 'faculty', status: 'approved', answer: 'Place identity and social ties are bound to the location.', explanation: 'Place identity.' },
  ],
};

export const sampleAssessments: Record<string, Assessment[]> = {
  'psy-301': [quiz1, assignment1, quiz2, assignment2, practiceQuiz, quiz3, assignment3],
  'psy-503': [sampling],
  'psy-512': [placeQuiz],
  'psy-305l': [],
};

/** Approved items in the course question bank ("Add from question bank") */
export const questionBank: Record<string, QuizQuestion[]> = {
  'psy-301': [
    { id: 'b-1', text: 'What is the capacity of working memory according to Cowan?', outcome: 'CO2', bloom: 'Remember', origin: 'bank', status: 'approved', answer: 'About 4 chunks', explanation: 'Cowan (2001).' },
    { id: 'b-2', text: 'Explain the role of the episodic buffer.', outcome: 'CO2', bloom: 'Understand', origin: 'bank', status: 'approved', answer: 'It binds information from the subsystems and long-term memory into episodes.', explanation: 'Added by Baddeley in 2000.' },
    { id: 'b-3', text: 'Why do people with a larger working memory span read faster?', outcome: 'CO2', bloom: 'Analyse', origin: 'bank', status: 'approved', answer: 'They can hold more of the sentence while integrating meaning.', explanation: 'Daneman and Carpenter.' },
    { id: 'b-4', text: 'Evaluate one weakness of the multi-store model.', outcome: 'CO2', bloom: 'Evaluate', origin: 'bank', status: 'approved', answer: 'It treats short-term memory as a single store, which dual-task studies contradict.', explanation: 'Leads to the working memory model.' },
  ],
};

/** Questions KAI "finds" in an imported paper (simulated) */
export const importedQuestions: QuizQuestion[] = [
  { id: 'imp-1', text: 'State two differences between the phonological loop and the visuospatial sketchpad.', outcome: 'CO2', bloom: 'Understand', origin: 'import', status: 'draft', answer: 'Type of information (verbal versus visual and spatial) and rehearsal mechanism.', explanation: 'Answer drafted by KAI; the paper had none.' },
  { id: 'imp-2', text: 'Evaluate the evidence for a separate central executive.', outcome: 'CO2', bloom: 'Evaluate', origin: 'import', status: 'draft', answer: 'Random generation tasks impair executive control; the dysexecutive syndrome supports separation, but the construct is broad.', explanation: 'Answer drafted by KAI; the paper had none.' },
];

/** Drafting steps shown while KAI creates a new quiz or assignment */
export const quizDraftSteps = ['Reading the approved syllabus and session slides', 'Drafting questions mapped to outcomes', 'Writing the answer key and explanations'];
export const assignmentDraftSteps = ['Reading the approved syllabus and outcomes', 'Drafting the brief', 'Drafting a rubric from the outcomes'];

/** Templates for "Create quiz with KAI" / "Create assignment with KAI" */
export function newQuizTemplate(id: string, number: number, courseTitle: string): Quiz {
  const base = practiceQuiz.questions;
  return {
    id,
    kind: 'quiz',
    label: `Quiz ${number}`,
    topic: courseTitle === 'Cognitive Psychology' ? 'Long-term memory' : 'Next unit',
    minutes: 20,
    attempts: 'one attempt',
    opens: { date: '2026-12-07', time: '09:00' },
    sources: ['Approved syllabus', 'Latest session slides'],
    status: 'draft',
    createdWithKai: true,
    drafting: true,
    questions: base.map((q, i) => ({ ...q, id: `${id}-${i + 1}` })),
  };
}

export function newAssignmentTemplate(id: string, number: number): Assignment {
  return {
    ...assignment2,
    id,
    label: `Assignment ${number}`,
    topic: 'Long-term memory in practice',
    brief:
      'Pick one study habit you use and explain, with one model from Unit 4, why it helps or hurts long-term retention. Suggest one change and how you would test it. 800 to 1,000 words.',
    due: { date: '2026-12-18', time: '23:59' },
    outcomes: ['CO3'],
    drafting: true,
    refinements: [],
  };
}

/* ── Submissions for evaluation (F02.10) ── keyed by course, then assessment id */
export const sampleSubmissions: Record<string, Record<string, SubmissionSample[]>> = {
  'psy-301': {
    a1: [
      {
        studentId: 'psy23-014',
        name: 'Aarav Mehta',
        submittedOn: '9 Nov',
        words: 920,
        scores: [3, 4, 3],
        comments: [
          'You describe the bus-stop slip well, but name the theory: limited capacity fits better than “just distracted”.',
          'Correct interference of 102 ms with the working shown.',
          'Runs and passes 2 of 3 tests. An empty list raises an error.',
        ],
        redraft: [
          'Strong description of the slip. Say which theory explains it (for example limited capacity) and why.',
          'Right value and clear working.',
          'Handle empty lists so the third test passes.',
        ],
        status: 'draft',
        excerpt: [
          'Day 1, 08:40. At the bus stop I tried to remember the new route number the driver shouted while reading a notice. I lost the number as soon as I started reading.',
          'This fits the idea of limited capacity: reading and holding the number both needed the same resources, so one pushed the other out.',
        ],
      },
      {
        studentId: 'psy23-031',
        name: 'Niharika S',
        submittedOn: '8 Nov',
        words: 1010,
        scores: [5, 4, 5],
        comments: ['Applies early selection accurately to the lecture example.', 'Correct value and working.', 'Passes every test and is easy to read.'],
        redraft: ['Accurate use of early selection.', 'Correct and clearly worked.', 'All tests pass; clean code.'],
        status: 'confirmed',
        excerpt: ['Day 2, 19:15. In the canteen I followed one conversation and missed my name being called until the second time.'],
      },
      {
        studentId: 'psy23-007',
        name: 'Rohan Iyer',
        submittedOn: '9 Nov',
        words: 840,
        scores: [2, 2, 3],
        comments: ['The theory is named but not applied to the entry.', 'Used medians instead of means, so the value is off.', 'Runs, but rounding is missing.'],
        redraft: ['Show how the theory explains the slip, step by step.', 'Use the mean of each condition.', 'Round to one decimal as the brief asks.'],
        status: 'draft',
        excerpt: ['Sometimes I lose focus when I am busy, for example when studying for exams.'],
      },
      {
        studentId: 'psy23-022',
        name: 'Kavya Raman',
        submittedOn: '7 Nov',
        words: 980,
        scores: [6, 4, 5],
        comments: ['Excellent application of load theory with clear reasons.', 'Correct and well laid out.', 'All tests pass; good variable names.'],
        redraft: ['Strong, well-argued use of load theory.', 'Correct value.', 'Clean, tested code.'],
        status: 'confirmed',
        excerpt: ['Day 1, 07:30. While reversing out of the gate I did not notice the cyclist until my brother shouted.'],
      },
      {
        studentId: 'psy23-045',
        name: 'Ishaan Kapoor',
        submittedOn: '9 Nov',
        words: 1060,
        scores: [4, 3, 3],
        comments: ['Applies a theory to the entry; the second half is descriptive.', 'Right method, but 101 ms is a rounding slip.', 'Section 2 reads differently from the rest. See the flag.'],
        redraft: ['The first half applies the theory well; finish the argument.', 'Check the rounding.', 'Check section 2 against the flag before scoring.'],
        status: 'flagged',
        flag: {
          title: 'Possible copied text',
          body: 'Two paragraphs in section 2 closely match a public study-skills blog (about 68% overlap). This is a prompt to check, not a finding.',
          source: 'from the similarity check on submission · 9 Nov',
        },
        excerpt: ['Attention is a limited capacity system that selects information available for processing, and it is essential for reasoning and decision making.'],
      },
      {
        studentId: 'psy23-052',
        name: 'Meera Pillai',
        submittedOn: '6 Nov',
        words: 990,
        scores: [6, 4, 5],
        comments: ['Excellent application and reasoning.', 'Correct and clearly worked.', 'Passes every test.'],
        redraft: ['Outstanding use of the theory.', 'Correct value.', 'Exemplary code.'],
        status: 'confirmed',
        excerpt: ['Day 3, 21:00. I heard my favourite song on the radio in the next room while reading and lost my place twice.'],
      },
      {
        studentId: 'psy23-018',
        name: 'Tanvi Deshpande',
        submittedOn: '9 Nov · paper',
        words: 900,
        scores: [5, 4, 4],
        comments: ['Good application of divided attention.', 'Correct value.', 'Passes 2 of 3 tests on the scanned code.'],
        redraft: ['Divided attention is applied well.', 'Correct.', 'Check the empty-list case.'],
        status: 'draft',
        excerpt: ['Day 2, 13:10. During the lab I lost track of the instructions while also counting trials.'],
      },
      {
        studentId: 'psy23-036',
        name: 'Farhan Qureshi',
        submittedOn: '8 Nov · paper',
        words: 950,
        scores: [4, 4, 4],
        comments: ['Accurate, but the theory is only named in the last line.', 'Correct value.', 'Pages 3 and 4 of the scan are hard to read.'],
        redraft: ['Bring the theory in earlier.', 'Correct.', 'Mark the code from the paper script.'],
        status: 'draft',
        excerpt: ['Day 1, 18:45. I could not find my keys and realised I had put them down while on a call.'],
      },
    ],
  },
};

/* ───────────────────────── Evaluate with KAI (3 steps) ─────────────────────────
 * Answer key per question type, KAI's suggested marks per submission (lowest confidence first),
 * scanned-script legibility, similarity and copy checks, and drafted feedback. SAMPLE DATA only:
 * no grading model, OCR or similarity service is connected. KAI never releases a mark.
 */

export type EvalKind = 'descriptive' | 'numerical' | 'code';

export type EvalQuestion = {
  id: string;
  kind: EvalKind;
  title: string;
  marks: number;
  /** Model answer (descriptive and numerical) or reference solution (code) */
  model: string;
  /** Descriptive: one key concept per line, equal marks each */
  concepts?: string[];
  /** Numerical */
  expected?: number;
  unit?: string;
  tolerance?: number;
  steps?: string;
  /** Code: one test per line, "call → expected" */
  tests?: string[];
};

/** The empty key the faculty starts from, and what "✦ Draft answer key" proposes. */
export const evaluationKeys: Record<string, Record<string, { empty: EvalQuestion[]; draft: EvalQuestion[]; source: string }>> = {
  'psy-301': {
    a1: {
      source: 'from the Assignment 1 brief, the rubric and Unit 1–2 slides',
      empty: [
        { id: 'Q1', kind: 'descriptive', title: 'Explain one attention slip from your log using a theory from Units 1–2', marks: 6, model: '', concepts: [] },
        { id: 'Q2', kind: 'numerical', title: 'Stroop interference: congruent mean 640 ms, incongruent mean 742 ms', marks: 4, model: '', expected: undefined, unit: 'ms', tolerance: 2, steps: '' },
        { id: 'Q3', kind: 'code', title: 'Write stroop_effect(congruent, incongruent) in Python', marks: 5, model: '', tests: [] },
      ],
      draft: [
        {
          id: 'Q1',
          kind: 'descriptive',
          title: 'Explain one attention slip from your log using a theory from Units 1–2',
          marks: 6,
          model:
            'Names a selection or capacity theory (for example Broadbent’s early selection, Treisman’s attenuation or Lavie’s load theory), describes the slip in the log, and explains which input was filtered or why capacity ran out.',
          concepts: ['Names a theory from Units 1–2', 'Describes the slip from the log', 'Explains what was filtered or why capacity ran out', 'Links back to the evidence for the theory'],
        },
        {
          id: 'Q2',
          kind: 'numerical',
          title: 'Stroop interference: congruent mean 640 ms, incongruent mean 742 ms',
          marks: 4,
          model: '742 − 640 = 102 ms',
          expected: 102,
          unit: 'ms',
          tolerance: 2,
          steps: 'Method 1 · substitution 1 · final value 2',
        },
        {
          id: 'Q3',
          kind: 'code',
          title: 'Write stroop_effect(congruent, incongruent) in Python',
          marks: 5,
          model: 'def stroop_effect(congruent, incongruent):\n    if not congruent or not incongruent:\n        return None\n    return round(sum(incongruent) / len(incongruent) - sum(congruent) / len(congruent), 1)',
          tests: ['stroop_effect([600, 680], [700, 784]) → 102.0', 'stroop_effect([500], [500]) → 0.0', 'stroop_effect([], [700]) → None'],
        },
      ],
    },
  },
};

export type ConceptCheck = { concept: string; state: 'match' | 'partial' | 'missing' | 'wrong'; note: string };

export type EvalDetail = {
  /** Anonymous label while marking ("S-02") */
  anon: string;
  /** Per-question confidence, 0–100 */
  confidence: number[];
  /** Overall similarity %, null = could not check */
  similarity: number | null;
  responses: string[];
  /** Q1 concept checklist */
  checks: ConceptCheck[];
  /** Q2 reading of the student's value */
  numeric: string;
  /** Q3 test results */
  tests: { name: string; pass: boolean }[];
  feedback: string;
  /** Paper script: legibility from the scan, 0–100 */
  scan?: { file: string; pages: number; legibility: number; note: string };
};

export const evaluationDetail: Record<string, Record<string, Record<string, EvalDetail>>> = {
  'psy-301': {
    a1: {
      'psy23-014': {
        anon: 'S-01',
        confidence: [52, 95, 88],
        similarity: 10,
        responses: [
          'At the bus stop I lost the route number while reading a notice. Reading and holding the number used the same resources, so one pushed the other out.',
          'about 102 ms (742 − 640)',
          'def stroop_effect(c, i):\n    return round(sum(i)/len(i) - sum(c)/len(c), 1)',
        ],
        checks: [
          { concept: 'Names a theory from Units 1–2', state: 'partial', note: 'Says “same resources” but never names limited capacity or load theory' },
          { concept: 'Describes the slip from the log', state: 'match', note: 'Matched “lost the route number while reading a notice”' },
          { concept: 'Explains what was filtered or why capacity ran out', state: 'match', note: 'Matched “one pushed the other out”' },
          { concept: 'Links back to the evidence for the theory', state: 'missing', note: 'Not found in the answer' },
        ],
        numeric: 'Read “102 ms”; key 102 ms ± 2%',
        tests: [
          { name: 'stroop_effect([600, 680], [700, 784]) → 102.0', pass: true },
          { name: 'stroop_effect([500], [500]) → 0.0', pass: true },
          { name: 'stroop_effect([], [700]) → None', pass: false },
        ],
        feedback: 'Good description of the slip. Name the theory you are using and link it to the evidence from class. Your function needs to handle an empty list.',
      },
      'psy23-031': {
        anon: 'S-02',
        confidence: [86, 97, 96],
        similarity: 5,
        responses: ['Broadbent’s early selection filter explains why I missed my name the first time: the unattended channel was filtered by voice before meaning.', '102 ms', 'def stroop_effect(congruent, incongruent):\n    if not congruent or not incongruent: return None\n    ...'],
        checks: [
          { concept: 'Names a theory from Units 1–2', state: 'match', note: 'Matched “Broadbent’s early selection filter”' },
          { concept: 'Describes the slip from the log', state: 'match', note: 'Matched “missed my name the first time”' },
          { concept: 'Explains what was filtered or why capacity ran out', state: 'match', note: 'Matched “filtered by voice before meaning”' },
          { concept: 'Links back to the evidence for the theory', state: 'partial', note: 'Mentions dichotic listening without a result' },
        ],
        numeric: 'Read “102 ms”; key 102 ms ± 2%',
        tests: [
          { name: 'stroop_effect([600, 680], [700, 784]) → 102.0', pass: true },
          { name: 'stroop_effect([500], [500]) → 0.0', pass: true },
          { name: 'stroop_effect([], [700]) → None', pass: true },
        ],
        feedback: 'Clear use of early selection. Add the dichotic-listening result to complete the link to evidence.',
      },
      'psy23-007': {
        anon: 'S-03',
        confidence: [38, 71, 80],
        similarity: 9,
        responses: ['Sometimes I lose focus when I am busy, for example when studying. This is attention.', 'median 705 − 610 = 95 ms', 'def stroop_effect(c, i):\n    return sum(i)/len(i) - sum(c)/len(c)'],
        checks: [
          { concept: 'Names a theory from Units 1–2', state: 'missing', note: 'Not found in the answer' },
          { concept: 'Describes the slip from the log', state: 'partial', note: 'General (“when I am busy”), no dated entry' },
          { concept: 'Explains what was filtered or why capacity ran out', state: 'missing', note: 'Not found in the answer' },
          { concept: 'Links back to the evidence for the theory', state: 'missing', note: 'Not found in the answer' },
        ],
        numeric: 'Read “95 ms” from medians; key 102 ms ± 2%: outside tolerance',
        tests: [
          { name: 'stroop_effect([600, 680], [700, 784]) → 102.0', pass: true },
          { name: 'stroop_effect([500], [500]) → 0.0', pass: true },
          { name: 'stroop_effect([], [700]) → None', pass: false },
        ],
        feedback: 'Pick one dated entry and explain it with a named theory. Use the mean of each condition for Part B, and handle empty lists.',
      },
      'psy23-022': {
        anon: 'S-04',
        confidence: [91, 98, 97],
        similarity: 6,
        responses: ['Lavie’s load theory: reversing out of the gate was a high perceptual load task, so the cyclist, outside the focus, was not processed.', '102 ms', 'def stroop_effect(congruent, incongruent): ...'],
        checks: [
          { concept: 'Names a theory from Units 1–2', state: 'match', note: 'Matched “Lavie’s load theory”' },
          { concept: 'Describes the slip from the log', state: 'match', note: 'Matched “reversing out of the gate”' },
          { concept: 'Explains what was filtered or why capacity ran out', state: 'match', note: 'Matched “high perceptual load”' },
          { concept: 'Links back to the evidence for the theory', state: 'match', note: 'Cites Lavie (1995)' },
        ],
        numeric: 'Read “102 ms”; key 102 ms ± 2%',
        tests: [
          { name: 'stroop_effect([600, 680], [700, 784]) → 102.0', pass: true },
          { name: 'stroop_effect([500], [500]) → 0.0', pass: true },
          { name: 'stroop_effect([], [700]) → None', pass: true },
        ],
        feedback: 'All key points covered. Well done.',
      },
      'psy23-045': {
        anon: 'S-05',
        confidence: [44, 82, 61],
        similarity: 36,
        responses: ['Attention is a limited capacity system that selects information available for processing… (section 2 matches a public blog).', '101 ms', 'def stroop(c, i): return round(mean(i) - mean(c))'],
        checks: [
          { concept: 'Names a theory from Units 1–2', state: 'match', note: 'Matched “limited capacity system”' },
          { concept: 'Describes the slip from the log', state: 'partial', note: 'Entry is described only in the first paragraph' },
          { concept: 'Explains what was filtered or why capacity ran out', state: 'wrong', note: 'Incorrect reasoning: “attention stores information”' },
          { concept: 'Links back to the evidence for the theory', state: 'missing', note: 'Not found in the answer' },
        ],
        numeric: 'Read “101 ms”; key 102 ms ± 2%: within tolerance, rounding slip',
        tests: [
          { name: 'stroop_effect([600, 680], [700, 784]) → 102.0', pass: false },
          { name: 'stroop_effect([500], [500]) → 0.0', pass: true },
          { name: 'stroop_effect([], [700]) → None', pass: false },
        ],
        feedback: 'Write the theory in your own words and finish the argument. The function name must be stroop_effect and round to one decimal.',
      },
      'psy23-052': {
        anon: 'S-06',
        confidence: [93, 98, 97],
        similarity: 5,
        responses: ['Treisman’s attenuation: the song in the next room was weakened, not blocked, so its familiar words still broke through and I lost my place.', '102 ms', 'def stroop_effect(congruent, incongruent): ...'],
        checks: [
          { concept: 'Names a theory from Units 1–2', state: 'match', note: 'Matched “Treisman’s attenuation”' },
          { concept: 'Describes the slip from the log', state: 'match', note: 'Matched “lost my place”' },
          { concept: 'Explains what was filtered or why capacity ran out', state: 'match', note: 'Matched “weakened, not blocked”' },
          { concept: 'Links back to the evidence for the theory', state: 'match', note: 'Cites shadowing studies' },
        ],
        numeric: 'Read “102 ms”; key 102 ms ± 2%',
        tests: [
          { name: 'stroop_effect([600, 680], [700, 784]) → 102.0', pass: true },
          { name: 'stroop_effect([500], [500]) → 0.0', pass: true },
          { name: 'stroop_effect([], [700]) → None', pass: true },
        ],
        feedback: 'All key points covered. Well done.',
      },
      'psy23-018': {
        anon: 'S-07',
        confidence: [74, 93, 66],
        similarity: 15,
        responses: ['Divided attention: counting trials and following instructions both needed the central resource, so I lost the instructions.', '102 ms', 'def stroop_effect(c, i):\n    return round(sum(i)/len(i) - sum(c)/len(c), 1)'],
        checks: [
          { concept: 'Names a theory from Units 1–2', state: 'match', note: 'Matched “divided attention”' },
          { concept: 'Describes the slip from the log', state: 'match', note: 'Matched “lost track of the instructions”' },
          { concept: 'Explains what was filtered or why capacity ran out', state: 'match', note: 'Matched “needed the central resource”' },
          { concept: 'Links back to the evidence for the theory', state: 'missing', note: 'Not found in the answer' },
        ],
        numeric: 'Read “102 ms” from the scan; key 102 ms ± 2%',
        tests: [
          { name: 'stroop_effect([600, 680], [700, 784]) → 102.0', pass: true },
          { name: 'stroop_effect([500], [500]) → 0.0', pass: true },
          { name: 'stroop_effect([], [700]) → None', pass: false },
        ],
        feedback: 'Good use of divided attention. Add one piece of evidence from class, and handle the empty-list case.',
        scan: { file: 'tanvi_a1_scan.pdf', pages: 4, legibility: 94, note: 'All pages legible' },
      },
      'psy23-036': {
        anon: 'S-08',
        confidence: [0, 0, 0],
        similarity: null,
        responses: ['', '', ''],
        checks: [],
        numeric: '',
        tests: [],
        feedback: '',
        scan: { file: 'farhan_a1_scan.pdf', pages: 4, legibility: 31, note: 'Pages 3–4 unreadable: faint pencil and a fold' },
      },
    },
  },
};

/** Students who handed in paper scripts for this assignment (Upload scanned scripts) */
export const paperScripts: Record<string, Record<string, string[]>> = { 'psy-301': { a1: ['psy23-018', 'psy23-036'] } };

export const SECOND_EVALUATOR = 'Dr. Arvind Rao';

/* ── Similarity check (advisory) ── */
export type SimilaritySource = { source: string; kind: 'peer' | 'batch' | 'material' | 'quote' | 'reference' | 'template' | 'short' | 'web'; share: number; passage: string };

export type SimilarityRow = {
  studentId: string;
  file: string;
  extraction: 'ok' | 'failed';
  sources: SimilaritySource[];
  /** AI-writing indicator: advisory, not conclusive */
  aiIndicator: 'low' | 'moderate' | 'high';
  highlights: { text: string; source?: string; excluded?: boolean }[];
  failNote?: string;
};

const simSrc = (source: string, kind: SimilaritySource['kind'], share: number, passage: string): SimilaritySource => ({ source, kind, share, passage });

export const similarityRows: Record<string, Record<string, SimilarityRow[]>> = {
  'psy-301': {
    a1: [
      {
        studentId: 'psy23-045',
        file: 'a1_ishaan.pdf',
        extraction: 'ok',
        aiIndicator: 'moderate',
        sources: [
          simSrc('Web · study-skills blog', 'web', 22, 'a limited capacity system that selects information available for processing'),
          simSrc('Other submission · S-01 (this class)', 'peer', 8, 'reading and holding the number both needed the same resources'),
          simSrc('Course material · Unit 2 slide deck', 'material', 5, 'attention selects some inputs and filters others'),
          simSrc('Quotation (marked in submission)', 'quote', 3, '“We cannot attend to everything at once”'),
          simSrc('Reference list', 'reference', 2, 'Lavie, N. (1995). Perceptual load as a necessary condition…'),
          simSrc('Assignment template', 'template', 2, 'Part A: keep a two-day log of moments when your attention slipped'),
          simSrc('Short match (< 8 words)', 'short', 1, 'in the lecture we saw'),
        ],
        highlights: [
          { text: 'Attention is a limited capacity system that selects information available for processing', source: 'Web · study-skills blog' },
          { text: 'and it is essential for reasoning and decision making.', source: 'Web · study-skills blog' },
          { text: 'reading and holding the number both needed the same resources', source: 'Other submission · S-01 (this class)' },
          { text: 'attention selects some inputs and filters others', source: 'Course material · Unit 2 slide deck' },
          { text: '“We cannot attend to everything at once”', source: 'Quotation (marked in submission)', excluded: true },
          { text: 'Lavie, N. (1995). Perceptual load as a necessary condition…', source: 'Reference list', excluded: true },
          { text: 'Part A: keep a two-day log of moments when your attention slipped', source: 'Assignment template', excluded: true },
          { text: 'in the lecture we saw', source: 'Short match (< 8 words)' },
        ],
      },
      {
        studentId: 'psy23-014',
        file: 'a1_aarav.pdf',
        extraction: 'ok',
        aiIndicator: 'low',
        sources: [
          simSrc('Other submission · S-05 (this class)', 'peer', 6, 'reading and holding the number both needed the same resources'),
          simSrc('Course material · Unit 2 slide deck', 'material', 3, 'limited capacity'),
          simSrc('Assignment template', 'template', 2, 'Part A: keep a two-day log'),
          simSrc('Short match (< 8 words)', 'short', 1, 'at the bus stop'),
        ],
        highlights: [
          { text: 'reading and holding the number both needed the same resources', source: 'Other submission · S-05 (this class)' },
          { text: 'limited capacity', source: 'Course material · Unit 2 slide deck' },
          { text: 'Part A: keep a two-day log', source: 'Assignment template', excluded: true },
          { text: 'at the bus stop', source: 'Short match (< 8 words)' },
        ],
      },
      {
        studentId: 'psy23-018',
        file: 'tanvi_a1_scan.pdf',
        extraction: 'ok',
        aiIndicator: 'low',
        sources: [
          simSrc('Earlier batch · 2025 submission', 'batch', 9, 'counting trials and following instructions both needed the central resource'),
          simSrc('Course material · Unit 2 slide deck', 'material', 4, 'divided attention'),
          simSrc('Assignment template', 'template', 2, 'run the Stroop mini-task'),
          simSrc('Short match (< 8 words)', 'short', 2, 'during the lab'),
        ],
        highlights: [
          { text: 'counting trials and following instructions both needed the central resource', source: 'Earlier batch · 2025 submission' },
          { text: 'divided attention', source: 'Course material · Unit 2 slide deck' },
          { text: 'run the Stroop mini-task', source: 'Assignment template', excluded: true },
          { text: 'during the lab', source: 'Short match (< 8 words)' },
        ],
      },
      {
        studentId: 'psy23-031',
        file: 'a1_niharika.pdf',
        extraction: 'ok',
        aiIndicator: 'low',
        sources: [simSrc('Course material · Unit 1 slide deck', 'material', 5, 'early selection filter'), simSrc('Reference list', 'reference', 3, 'Broadbent, D. (1958). Perception and communication.')],
        highlights: [
          { text: 'early selection filter', source: 'Course material · Unit 1 slide deck' },
          { text: 'Broadbent, D. (1958). Perception and communication.', source: 'Reference list', excluded: true },
        ],
      },
      { studentId: 'psy23-036', file: 'farhan_a1_scan.pdf', extraction: 'failed', aiIndicator: 'low', sources: [], highlights: [], failNote: 'Pages 3–4 of the scan are unreadable; text could not be extracted.' },
    ],
  },
};

/* ── Copy check (pairwise, within the class) ── */
export type CopyPair = { a: string; b: string; match: number; what: string; passages: { a: string; b: string }[] };

export const copyPairs: Record<string, Record<string, CopyPair[]>> = {
  'psy-301': {
    a1: [
      {
        a: 'psy23-045',
        b: 'psy23-014',
        match: 34,
        what: 'Same bus-stop example wording and the same function body with a missing empty-list check.',
        passages: [
          { a: 'reading and holding the number both needed the same resources, so one pushed the other out', b: 'Reading and holding the number used the same resources, so one pushed the other out.' },
          { a: 'def stroop(c, i): return round(mean(i) - mean(c))', b: 'def stroop_effect(c, i):\n    return round(sum(i)/len(i) - sum(c)/len(c), 1)' },
        ],
      },
      {
        a: 'psy23-018',
        b: 'psy23-036',
        match: 21,
        what: 'Similar Stroop working layout; the explanations differ.',
        passages: [{ a: '742 − 640 = 102 ms (means of each condition)', b: '742 − 640 = 102 ms, using the mean of each condition' }],
      },
      { a: 'psy23-022', b: 'psy23-052', match: 7, what: 'Only the starter code matches.', passages: [{ a: 'def stroop_effect(congruent, incongruent):', b: 'def stroop_effect(congruent, incongruent):' }] },
    ],
  },
};

/* ── ✦ Draft feedback (grading drawer) ── per tone, per rubric criterion + an overall note */
export type FeedbackTone = 'Encouraging' | 'Direct' | 'Detailed';

export function draftFeedback(name: string, criteria: { criterion: string; marks: number }[], scores: number[], tone: FeedbackTone, variant = 0) {
  const first = name.split(' ')[0];
  const lines = criteria.map((c, i) => {
    const got = Number.isFinite(scores[i]) ? scores[i] : 0;
    const ratio = c.marks ? got / c.marks : 0;
    const what = c.criterion.replace(/^Q\d+ · /, '').toLowerCase();
    const strong = ratio >= 0.85;
    const mid = ratio >= 0.55;
    const pick = (opts: string[]) => opts[variant % opts.length];
    if (tone === 'Encouraging')
      return strong
        ? pick([`Great work on ${what}: this meets the top band.`, `Your ${what} is a real strength here.`])
        : mid
          ? pick([`Good start on ${what}. One more step would lift it to the top band.`, `Solid ${what}; tighten one detail to move up.`])
          : pick([`${what[0].toUpperCase()}${what.slice(1)} is the place to focus next. Revisit the class example and try again.`, `Let’s build up your ${what}: start from the worked example.`]);
    if (tone === 'Direct') return strong ? 'Meets the criterion.' : mid ? `Partly met: fix one gap in ${what}.` : `Not yet met: ${what} needs a rework.`;
    return strong
      ? `Meets the “excellent” band: ${what} is clear and supported. Keep this approach.`
      : mid
        ? `Meets “adequate”. To reach “excellent” in ${what}, link each claim to the evidence from class.`
        : `In the “needs work” band for ${what}. Re-read the rubric row and compare your answer with the worked example from class.`;
  });
  const total = scores.reduce((a, b) => a + (Number.isFinite(b) ? b : 0), 0);
  const max = criteria.reduce((a, c) => a + c.marks, 0);
  const overall =
    tone === 'Encouraging'
      ? `Nice work, ${first}. ${total >= max * 0.8 ? 'This is a strong submission.' : 'You are on the right track.'} ${variant % 2 ? 'Pick the lowest criterion above and redo that part first.' : 'To lift it further, focus on the one criterion marked as the place to grow.'}`
      : tone === 'Direct'
        ? `${first}: ${total} / ${max}. Address the criteria marked partly met or not met.`
        : `${first}, your total is ${total} / ${max}. Each comment above names the rubric band you reached and the one step to the next band. Bring questions to Friday’s tutorial.`;
  return { lines, overall, total, max };
}

/* ── Term calendar used for scheduling checks ── */
export const TERM = {
  name: 'Odd 2026',
  start: '2026-07-27',
  end: '2026-12-11',
  label: '27 Jul – 11 Dec',
  exam: ['2026-12-07', '2026-12-11'] as [string, string],
  examLabel: 'end-semester exams (7 – 11 Dec)',
  holidays: { '2026-12-01': 'Foundation Day' } as Record<string, string>,
};
