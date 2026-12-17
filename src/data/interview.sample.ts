/**
 * SAMPLE DATA for F08 Interview and F08.1 Scoresheet (Figma 65:2541, 79:4617 and states 79:4961–79:6136),
 * F08.1b KAI scores from transcript (125:17220) and F08.1c Record or upload offline (125:17550).
 * Not real applicants or transcripts. Copy follows the faculty HTML prototype and the Figma frames.
 */

export type InterviewStatus = 'scheduled' | 'pending' | 'completed' | 'absent';
export type InterviewMode = 'In person' | 'Virtual';
export type CriterionId = 'reasoning' | 'readiness' | 'knowledge' | 'communication';
export type Recommendation = 'yes' | 'no';

export type Criterion = { id: CriterionId; label: string; max: number };

/** 4 rubric criteria. With the recommendation (Yes adds 5) the total is out of 40. */
export const interviewCriteria: Criterion[] = [
  { id: 'reasoning', label: 'Problem-solving & logical reasoning', max: 10 },
  { id: 'readiness', label: 'Academic readiness', max: 10 },
  { id: 'knowledge', label: 'Core subject knowledge', max: 10 },
  { id: 'communication', label: 'Communication & presentation skills', max: 5 },
];
export const RECOMMENDATION_POINTS = 5;
export const SCORESHEET_MAX = interviewCriteria.reduce((n, c) => n + c.max, 0) + RECOMMENDATION_POINTS;

/** "Today" in the prototype. */
export const INTERVIEW_TODAY = '2026-11-24';

export type DraftSuggestion = { score: number; why: string };

/** Where a transcript came from: a connected meeting app, a browser recording or an uploaded file. */
export type TranscriptSource = 'meet' | 'zoom' | 'recording' | 'upload';
export type TranscriptLine = { id: string; /** mm:ss from the start */ at: string; speaker: string; text: string };
/** KAI's suggested score for one criterion, with the transcript moment it is based on. */
export type TranscriptEvidence = { score: number; why: string; lineId: string; /** short quote shown on the evidence link */ quote: string };
export type InterviewTranscript = {
  minutes: number;
  panel: number;
  lines: TranscriptLine[];
  scores: Record<CriterionId, TranscriptEvidence>;
  recommendation: Recommendation;
};

export type Applicant = {
  id: string;
  name: string;
  initials: string;
  appNo: string;
  program: string;
  /** ISO date */
  date: string;
  /** 24-hour HH:MM */
  time: string;
  mode: InterviewMode;
  /** Room name, or "Online" for virtual interviews */
  location: string;
  /** Video link, if provided */
  link?: string;
  status: InterviewStatus;
  /** Where the applicant goes back to when "Undo absent" is used on a sample that starts absent */
  statusBeforeAbsent?: InterviewStatus;
  /** KAI brief from the application file */
  brief: string;
  /** Suggested questions for the Next interview card */
  questions: string[];
  /** Existing panel notes (pending evaluations have notes but no scores) */
  notes?: string;
  /** Simulated dictation transcript for this applicant */
  transcript: string;
  /** What KAI proposes per criterion when asked to draft scores from notes */
  draft: Record<CriterionId, DraftSuggestion>;
  /** Submitted sample scoresheet (completed applicants) */
  submitted?: { scores: Record<CriterionId, number>; recommendation: Recommendation };
  wat?: { score: number; max: number };
  statement: string;
  /** Connected meeting app: the transcript arrives automatically after the interview (F08.1b) */
  meeting?: 'meet' | 'zoom';
  /** What KAI hears in this interview: from the meeting app, or after recording / uploading (F08.1c) */
  transcriptSample?: InterviewTranscript;
  /** KAI transcribes and scores only when consent to record is on file. Defaults to true. */
  consentOnFile?: boolean;
};

/** Program interview rubric questions (Applicant brief card on the scoresheet). */
export const rubricQuestions: Record<string, string[]> = {
  'MA Clinical Psychology': [
    'How would you approach a first session with an anxious client?',
    'Which research method suits a small clinical sample, and why?',
    'Tell us about a time you explained a hard idea simply.',
  ],
  'BA Psychology': [
    'What first got you interested in psychology?',
    'How would you check whether a claim you read online is true?',
    'Tell us about a time you worked through a disagreement in a group.',
  ],
  'PhD Psychology': [
    'What question would your first study try to answer?',
    'How would you handle a result that contradicts your hypothesis?',
    'Which supervisor here fits your research, and why?',
  ],
};

export const interviewApplicants: Applicant[] = [
  {
    id: 'app-10377',
    name: 'Siddharth Rao',
    initials: 'SR',
    appNo: 'APP-26-10377',
    program: 'MA Clinical Psychology',
    date: '2026-11-24',
    time: '12:30',
    mode: 'In person',
    location: 'Interview Room 3',
    status: 'scheduled',
    brief:
      'Statement of purpose focuses on child anxiety. Undergraduate research on CBT outcomes. Gap year spent at a community clinic.',
    questions: [
      'Walk me through one case at the community clinic.',
      'How would you measure progress in a CBT plan?',
      'Which ethical issue worries you most with minors?',
    ],
    transcript:
      'Clear account of the community clinic case, structured and calm. Explained CBT progress measures with examples (SUDS ratings, homework completion). Some gaps on research design for small samples. Good awareness of consent and confidentiality with minors.',
    draft: {
      reasoning: { score: 8, why: 'Structured walk-through of the clinic case' },
      readiness: { score: 7, why: 'Gaps on small-sample research design' },
      knowledge: { score: 8, why: 'Named concrete CBT progress measures' },
      communication: { score: 4, why: 'Calm, clear answers' },
    },
    statement: 'Wants to work with children and adolescents with anxiety. Plans a thesis on school-based CBT.',
    meeting: 'meet',
    transcriptSample: {
      minutes: 22,
      panel: 2,
      lines: [
        { id: 'l1', at: '00:12', speaker: 'Panel', text: 'Thanks for joining, Siddharth. Why clinical psychology?' },
        { id: 'l2', at: '00:31', speaker: 'Siddharth', text: 'My gap year at a community clinic. I sat in on intake sessions with anxious children and wanted to be the person running them.' },
        { id: 'l3', at: '06:02', speaker: 'Panel', text: 'Which studies shaped your undergraduate project?' },
        { id: 'l4', at: '06:10', speaker: 'Siddharth', text: 'Kendall’s Coping Cat trials and a 2019 meta-analysis of school-based CBT. Both tracked SUDS ratings, so I used them too.' },
        { id: 'l5', at: '12:38', speaker: 'Panel', text: 'How would you handle a client who misses three sessions?' },
        { id: 'l6', at: '12:40', speaker: 'Siddharth', text: 'First I would rule out practical reasons like travel, then check if avoidance is part of the anxiety itself…' },
        { id: 'l7', at: '12:58', speaker: 'Panel', text: 'Anything else you would consider?' },
        { id: 'l8', at: '13:04', speaker: 'Siddharth', text: 'I think that covers it. I would raise it in supervision.' },
        { id: 'l9', at: '15:18', speaker: 'Panel', text: 'How do you tell generalised anxiety apart from panic disorder?' },
        { id: 'l10', at: '15:22', speaker: 'Siddharth', text: 'GAD is mainly panic attacks… sorry, no. Panic disorder is recurrent unexpected attacks; GAD is persistent worry across many areas.' },
        { id: 'l11', at: '18:01', speaker: 'Panel', text: 'A parent asks what their child said in session. What do you do?' },
        { id: 'l12', at: '18:05', speaker: 'Siddharth', text: '(long pause) I would explain the confidentiality limits we agreed at the start and share only what the child agreed to, unless there is a risk.' },
        { id: 'l13', at: '21:40', speaker: 'Panel', text: 'Thank you. Any questions for us?' },
        { id: 'l14', at: '21:46', speaker: 'Siddharth', text: 'Is there supervised practicum in the first year?' },
      ],
      scores: {
        reasoning: { score: 7, why: 'Structured the case in steps but skipped alternative explanations.', lineId: 'l6', quote: 'First I would rule out…' },
        readiness: { score: 8, why: 'Clear grasp of research methods; cited two studies accurately.', lineId: 'l4', quote: 'Kendall’s Coping Cat trials…' },
        knowledge: { score: 6, why: 'Mixed up GAD and panic disorder criteria once, then corrected.', lineId: 'l10', quote: 'GAD is mainly panic attacks… sorry, no.' },
        communication: { score: 4, why: 'Concise and calm; long pause on the ethics question.', lineId: 'l12', quote: '(long pause) I would explain…' },
      },
      recommendation: 'yes',
    },
  },
  {
    id: 'app-10521',
    name: 'Fatima Sheikh',
    initials: 'FS',
    appNo: 'APP-26-10521',
    program: 'BA Psychology',
    date: '2026-11-25',
    time: '09:45',
    mode: 'Virtual',
    location: 'Online',
    status: 'scheduled',
    brief: 'Class 12 project on screen time and sleep. Volunteers with a peer-support helpline. Strong essay on memory.',
    questions: [
      'What did your screen time project find?',
      'What have you learned from the helpline work?',
      'How would you test whether a memory trick works?',
    ],
    transcript:
      'Explained her screen time project clearly, including what she would change. Thoughtful about the limits of peer support. Needed prompting on how to design a fair test.',
    draft: {
      reasoning: { score: 6, why: 'Needed prompting on a fair test' },
      readiness: { score: 7, why: 'Completed an independent project' },
      knowledge: { score: 6, why: 'Basic but accurate concepts' },
      communication: { score: 4, why: 'Clear, reflective answers' },
    },
    wat: { score: 31, max: 40 },
    statement: 'Interested in sleep and adolescent wellbeing. First in family to apply to university.',
    transcriptSample: {
      minutes: 9,
      panel: 2,
      lines: [
        { id: 'l1', at: '00:08', speaker: 'Panel', text: 'Welcome, Fatima. Tell us about your screen time project.' },
        { id: 'l2', at: '00:20', speaker: 'Fatima', text: 'I asked 40 classmates to log screen time and sleep for two weeks. Later bedtimes went with more evening screen time.' },
        { id: 'l3', at: '02:05', speaker: 'Panel', text: 'What would you change if you ran it again?' },
        { id: 'l4', at: '02:12', speaker: 'Fatima', text: 'Use phone usage data instead of self-report, and include weekends separately.' },
        { id: 'l5', at: '04:30', speaker: 'Panel', text: 'What have you learned from the helpline work?' },
        { id: 'l6', at: '04:41', speaker: 'Fatima', text: 'That listening is a skill. And that peer supporters must know when to hand a caller over to a professional.' },
        { id: 'l7', at: '06:48', speaker: 'Panel', text: 'How would you test whether a memory trick works?' },
        { id: 'l8', at: '06:55', speaker: 'Fatima', text: 'Teach it to some students and see if they remember more… and I suppose compare them with students who did not learn it.' },
        { id: 'l9', at: '08:30', speaker: 'Panel', text: 'Thank you, Fatima. That is all from us.' },
      ],
      scores: {
        reasoning: { score: 6, why: 'Reached a control group only after prompting.', lineId: 'l8', quote: 'I suppose compare them…' },
        readiness: { score: 7, why: 'Ran an independent two-week study and named concrete improvements.', lineId: 'l4', quote: 'Use phone usage data…' },
        knowledge: { score: 6, why: 'Accurate but basic account of sleep and screen time.', lineId: 'l2', quote: 'Later bedtimes went with…' },
        communication: { score: 4, why: 'Clear and reflective about the limits of peer support.', lineId: 'l6', quote: 'Listening is a skill.' },
      },
      recommendation: 'yes',
    },
  },
  {
    id: 'app-10288',
    name: 'Neel Banerjee',
    initials: 'NB',
    appNo: 'APP-26-10288',
    program: 'PhD Psychology',
    date: '2026-11-26',
    time: '14:00',
    mode: 'In person',
    location: 'Dean’s Conference Room',
    status: 'scheduled',
    brief: 'MPhil on decision fatigue in nurses. One conference paper. Proposes a field study across three hospitals.',
    questions: [
      'How will you get access to three hospitals?',
      'What did the MPhil data not let you answer?',
      'How would you measure decision fatigue on shift?',
    ],
    transcript:
      'Well-argued proposal with a realistic access plan. Clear on limits of the MPhil data. Measurement plan for fatigue on shift needs more thought.',
    draft: {
      reasoning: { score: 8, why: 'Realistic access plan' },
      readiness: { score: 9, why: 'MPhil and a conference paper' },
      knowledge: { score: 7, why: 'Measurement plan needs work' },
      communication: { score: 4, why: 'Well-argued proposal' },
    },
    statement: 'Field study on decision fatigue in nurses across three hospitals.',
    consentOnFile: false,
  },
  {
    id: 'app-10133',
    name: 'Ishita Varma',
    initials: 'IV',
    appNo: 'APP-26-10133',
    program: 'BA Psychology',
    date: '2026-11-23',
    time: '15:30',
    mode: 'Virtual',
    location: 'Online',
    status: 'pending',
    brief: 'Debate club captain. School project on bystander behaviour. Wants to study social psychology.',
    questions: [],
    notes:
      'Confident and articulate. Bystander project well explained, knew the Darley and Latané study. Weaker on numbers: unsure how to read a simple bar chart. Asked good questions about the course.',
    transcript: 'Follow-up: keen on social psychology electives. Would benefit from the statistics bridge course.',
    draft: {
      reasoning: { score: 6, why: 'Unsure reading a simple bar chart' },
      readiness: { score: 7, why: 'Independent school project' },
      knowledge: { score: 7, why: 'Knew the Darley and Latané study' },
      communication: { score: 5, why: 'Confident and articulate' },
    },
    wat: { score: 28, max: 40 },
    statement: 'Interested in why people help, or do not, in groups.',
  },
  {
    id: 'app-10412',
    name: 'Riya Nair',
    initials: 'RN',
    appNo: 'APP-26-10412',
    program: 'MA Clinical Psychology',
    date: '2026-11-24',
    time: '10:30',
    mode: 'Virtual',
    location: 'Online',
    status: 'pending',
    brief: 'Two years as a school counsellor. BA with a minor in statistics.',
    questions: [],
    notes:
      'Strong practical examples from school counselling. Good grasp of assessment tools. Research answers were brief. Calm and warm manner.',
    transcript: 'Follow-up: asked about supervised practicum hours. Interested in the assessment lab.',
    draft: {
      reasoning: { score: 7, why: 'Sound reasoning on counselling cases' },
      readiness: { score: 8, why: 'Two years of practice, statistics minor' },
      knowledge: { score: 8, why: 'Good grasp of assessment tools' },
      communication: { score: 4, why: 'Calm and warm; research answers brief' },
    },
    statement: 'School counsellor moving into clinical practice.',
    meeting: 'zoom',
    transcriptSample: {
      minutes: 18,
      panel: 3,
      lines: [
        { id: 'l1', at: '00:10', speaker: 'Panel', text: 'Good morning, Riya. Tell us about your counselling work.' },
        { id: 'l2', at: '00:22', speaker: 'Riya', text: 'Two years at a secondary school. Mostly exam stress, friendship problems and a few referrals for self-harm.' },
        { id: 'l3', at: '04:15', speaker: 'Panel', text: 'Which assessment tools do you use?' },
        { id: 'l4', at: '04:21', speaker: 'Riya', text: 'The SDQ for screening, and the RCADS when anxiety looks likely. I score them and discuss the results with parents.' },
        { id: 'l5', at: '08:40', speaker: 'Panel', text: 'A student’s scores improve but the teacher says nothing has changed. What do you do?' },
        { id: 'l6', at: '08:47', speaker: 'Riya', text: 'Ask the teacher for specific examples, observe a class, and check whether the student is under-reporting.' },
        { id: 'l7', at: '12:30', speaker: 'Panel', text: 'How would you design a small study on your intervention?' },
        { id: 'l8', at: '12:36', speaker: 'Riya', text: 'A pre and post test, I think. I have not planned research before.' },
        { id: 'l9', at: '17:20', speaker: 'Panel', text: 'Any questions for us?' },
        { id: 'l10', at: '17:26', speaker: 'Riya', text: 'How many supervised practicum hours are there?' },
      ],
      scores: {
        reasoning: { score: 7, why: 'Checked the conflicting reports from more than one angle.', lineId: 'l6', quote: 'Ask the teacher for specific examples…' },
        readiness: { score: 7, why: 'Practical experience is strong; research design was brief.', lineId: 'l8', quote: 'A pre and post test, I think.' },
        knowledge: { score: 8, why: 'Named and used standard screening tools correctly.', lineId: 'l4', quote: 'The SDQ for screening…' },
        communication: { score: 4, why: 'Calm and warm; short answers on research.', lineId: 'l2', quote: 'Two years at a secondary school.' },
      },
      recommendation: 'yes',
    },
  },
  {
    id: 'app-10061',
    name: 'Pooja Menon',
    initials: 'PM',
    appNo: 'APP-26-10061',
    program: 'MA Clinical Psychology',
    date: '2026-11-21',
    time: '12:00',
    mode: 'Virtual',
    location: 'Online',
    status: 'completed',
    brief: 'Psychology graduate with an internship at a de-addiction centre.',
    questions: [],
    notes: 'Excellent case reasoning. Clear on ethics. Slightly rushed answers on research.',
    transcript: '',
    draft: {
      reasoning: { score: 9, why: 'Excellent case reasoning' },
      readiness: { score: 8, why: 'Relevant internship' },
      knowledge: { score: 8, why: 'Clear on ethics' },
      communication: { score: 4, why: 'Slightly rushed' },
    },
    submitted: { scores: { reasoning: 9, readiness: 8, knowledge: 8, communication: 4 }, recommendation: 'yes' },
    statement: 'Wants to specialise in addiction counselling.',
  },
  {
    id: 'app-10094',
    name: 'Aditya Kulkarni',
    initials: 'AK',
    appNo: 'APP-26-10094',
    program: 'PhD Psychology',
    date: '2026-11-22',
    time: '10:00',
    mode: 'In person',
    location: 'Interview Room 3',
    status: 'completed',
    brief: 'MSc in cognitive science. Proposes an eye-tracking study on reading in two scripts.',
    questions: [],
    notes: 'Clear proposal, strong methods. Needs a plan for participant recruitment.',
    transcript: '',
    draft: {
      reasoning: { score: 8, why: 'Clear proposal' },
      readiness: { score: 8, why: 'MSc in cognitive science' },
      knowledge: { score: 9, why: 'Strong methods' },
      communication: { score: 4, why: 'Clear answers' },
    },
    submitted: { scores: { reasoning: 8, readiness: 8, knowledge: 9, communication: 4 }, recommendation: 'yes' },
    statement: 'Eye-tracking study on reading in Devanagari and Latin scripts.',
  },
  {
    id: 'app-10017',
    name: 'Harsh Vardhan',
    initials: 'HV',
    appNo: 'APP-26-10017',
    program: 'BA Psychology',
    date: '2026-11-22',
    time: '16:00',
    mode: 'In person',
    location: 'Interview Room 1',
    status: 'absent',
    statusBeforeAbsent: 'pending',
    brief: 'Commerce stream student switching to psychology. Essay on workplace stress.',
    questions: [],
    transcript: '',
    draft: {
      reasoning: { score: 6, why: '' },
      readiness: { score: 6, why: '' },
      knowledge: { score: 5, why: '' },
      communication: { score: 3, why: '' },
    },
    statement: 'Moving from commerce to psychology. Interested in workplace stress.',
  },
];

/** Free slot KAI found for rescheduling absent applicants (from timetable and room bookings). */
export const rescheduleSlot = { label: 'Friday 27 Nov at 10:00', room: 'Interview Room 1' };

/** Free slots KAI suggests when rescheduling (you free, interview room open, no class). SAMPLE. */
export const rescheduleSlots = [
  { label: 'Fri 27 Nov, 10:00 · Interview Room 1', why: 'You and the panel are free · room open', value: { day: 'Friday 27 Nov', time: '10:00', room: 'Interview Room 1' } },
  { label: 'Fri 27 Nov, 15:00 · Interview Room 2', why: 'You and the panel are free', value: { day: 'Friday 27 Nov', time: '15:00', room: 'Interview Room 2' } },
  { label: 'Mon 30 Nov, 11:30 · Interview Room 1', why: '2 of 3 panel members free · Dr. Rao joins online', value: { day: 'Monday 30 Nov', time: '11:30', room: 'Interview Room 1' } },
];
export type RescheduleSlotValue = (typeof rescheduleSlots)[number]['value'];
