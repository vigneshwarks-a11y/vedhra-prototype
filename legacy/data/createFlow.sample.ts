/**
 * SAMPLE DATA for the create flow 16.1 to 16.4 (Figma 39:4250, 40:4420, 33:3129, 40:4782).
 * Not real records. Replace with API data; keep the shapes.
 */

export const sampleCourse = {
  name: 'Cognitive Psychology',
  code: 'PSY-301',
  path: '/courses/psy-301',
  crumb: 'Courses / Cognitive Psychology / Upload and draft',
  subtitle: 'Cognitive Psychology · PSY-301 · KAI drafts from your own files. Nothing reaches students until you publish.',
};

export type UploadStatus = 'uploading' | 'uploaded' | 'failed';

export type UploadFile = {
  id: string;
  name: string;
  /** Bytes */
  size: number;
  status: UploadStatus;
  /** 0–100 while uploading */
  progress: number;
  /** Shown when status is failed */
  error?: string;
  /** Pages, for the reading step */
  pages: number;
};

const MB = 1024 * 1024;

export const sampleUploads: UploadFile[] = [
  { id: 'f-syllabus', name: 'PSY-301 syllabus.pdf', size: 1.2 * MB, status: 'uploaded', progress: 100, pages: 8 },
  { id: 'f-notes', name: 'Lecture notes, Weeks 1 to 6.docx', size: 4.8 * MB, status: 'uploaded', progress: 100, pages: 42 },
  { id: 'f-baddeley', name: 'Baddeley (2000).pdf', size: 2.1 * MB, status: 'uploading', progress: 72, pages: 31 },
];

/** What KAI says it found in each file once read (keyed by file id). Unknown files get a generic line. */
export const sampleReadSummaries: Record<string, string> = {
  'f-syllabus': '5 modules, 18 topics, 4 outcomes',
  'f-notes': '42 pages matched to Modules 1 to 3',
  'f-baddeley': 'Reading, linked to Module 3',
};

export type ExistingFile = { id: string; name: string; meta: string; included: boolean };

export const sampleExisting: ExistingFile[] = [
  { id: 'e-l9', name: 'Lecture 9 slides', meta: 'Shared 11 Nov', included: true },
  { id: 'e-l12', name: 'Lecture 12 slides', meta: 'Shared 18 Nov', included: true },
  { id: 'e-w5', name: 'Week 5 study notes', meta: 'Shared 13 Nov', included: true },
  { id: 'e-q2', name: 'Quiz 2 answers', meta: 'Private', included: false },
];

export const draftTypeOptions = ['Lesson plan', 'Slides', 'Study notes', 'Quiz', 'Class recap', 'Assignment + rubric'] as const;
export type DraftType = (typeof draftTypeOptions)[number];
export const sampleDraftTypes: DraftType[] = ['Lesson plan', 'Slides', 'Study notes', 'Quiz'];

export type CoverageTone = 'success' | 'warning';
export type CourseModule = {
  id: string;
  number: number;
  title: string;
  coverage: { label: string; tone: CoverageTone };
  /** Modules with notes get drafts first */
  hasNotes: boolean;
  topics: { id: string; title: string; included: boolean }[];
};

const topics = (prefix: string, list: string[]) => list.map((title, i) => ({ id: `${prefix}-${i}`, title, included: true }));

export const sampleModules: CourseModule[] = [
  {
    id: 'm1',
    number: 1,
    title: 'Foundations of cognition',
    coverage: { label: 'Notes + syllabus', tone: 'success' },
    hasNotes: true,
    topics: topics('m1', ['What cognition studies', 'Information processing', 'Research methods']),
  },
  {
    id: 'm2',
    number: 2,
    title: 'Perception',
    coverage: { label: 'Notes + syllabus', tone: 'success' },
    hasNotes: true,
    topics: topics('m2', ['Sensation and perception', 'Bottom-up and top-down', 'Gestalt principles', 'Object recognition']),
  },
  {
    id: 'm3',
    number: 3,
    title: 'Memory systems',
    coverage: { label: 'Notes + syllabus + reading', tone: 'success' },
    hasNotes: true,
    topics: topics('m3', ['Sensory and short-term memory', 'Working memory model', 'Long-term memory', 'Encoding and retrieval']),
  },
  {
    id: 'm4',
    number: 4,
    title: 'Attention',
    coverage: { label: 'Syllabus only', tone: 'warning' },
    hasNotes: false,
    topics: topics('m4', ['Attention models', 'Selective attention', 'Divided attention', 'Automaticity']),
  },
  {
    id: 'm5',
    number: 5,
    title: 'Problem solving',
    coverage: { label: 'Syllabus only', tone: 'warning' },
    hasNotes: false,
    topics: topics('m5', ['Problem representation', 'Heuristics', 'Insight']),
  },
];

export const sampleOutcomes = [
  { code: 'CO1', text: 'Explain core models of cognition' },
  { code: 'CO2', text: 'Compare memory systems with evidence' },
  { code: 'CO3', text: 'Apply attention theories to real tasks' },
  { code: 'CO4', text: 'Evaluate problem-solving strategies' },
];

export type DraftKind = 'slides' | 'notes' | 'quiz' | 'plan' | 'guide';
/** writing: KAI is still drafting · ready: waiting for review · approved · setAside: reviewed, not used */
export type DraftStatus = 'writing' | 'ready' | 'approved' | 'setAside';

export type PreviewCard = { label: string; title: string; source: string; isNew?: boolean };

export type Draft = {
  id: string;
  moduleId: string;
  kind: DraftKind;
  title: string;
  meta: string;
  status: DraftStatus;
  /** 0–100 while writing */
  progress: number;
  /** Lesson plans are only for the faculty, never shared */
  privateOnly?: boolean;
  /** Release when following the teaching plan (before each class) */
  planRelease: string;
  /** Sort key for the first release (minutes from Mon 30 Nov 00:00); 0 = now */
  releaseOrder: number;
  preview: PreviewCard[];
  kaiNote?: string;
  edited?: boolean;
};

export const sampleDrafts: Draft[] = [
  /* Module 1 and 2: reviewed earlier */
  {
    id: 'd-l2', moduleId: 'm1', kind: 'slides', title: 'Lecture 2 · Information processing', meta: '18 slides · 22 citations',
    status: 'approved', progress: 100, planRelease: 'Releases now · class already held', releaseOrder: 0,
    preview: [
      { label: 'Slide 1', title: 'The mind as an information processor', source: 'Notes p.4' },
      { label: 'Slide 2', title: 'Stages of processing', source: 'Notes p.5' },
      { label: 'Slide 3', title: 'Limits of the computer metaphor', source: 'Syllabus §1.2' },
    ],
  },
  {
    id: 'd-q1', moduleId: 'm1', kind: 'quiz', title: 'Quiz 1 · Foundations', meta: '8 questions · CO1',
    status: 'setAside', progress: 100, planRelease: 'Not used', releaseOrder: 0,
    preview: [{ label: 'Question 1', title: 'Which approach treats the mind as a processor?', source: 'Notes p.4' }],
  },
  {
    id: 'd-l5', moduleId: 'm2', kind: 'slides', title: 'Lecture 5 · Bottom-up and top-down', meta: '20 slides · 26 citations',
    status: 'approved', progress: 100, planRelease: 'Releases now · class already held', releaseOrder: 0,
    preview: [
      { label: 'Slide 1', title: 'Two routes to perception', source: 'Notes p.14' },
      { label: 'Slide 2', title: 'Context effects', source: 'Notes p.16' },
    ],
  },
  {
    id: 'd-sn2', moduleId: 'm2', kind: 'notes', title: 'Study notes · Perception', meta: '5 pages · 14 citations',
    status: 'approved', progress: 100, planRelease: 'Releases now · class already held', releaseOrder: 0,
    preview: [
      { label: 'Section 1', title: 'Sensation vs perception', source: 'Notes p.12' },
      { label: 'Section 2', title: 'Gestalt principles', source: 'Notes p.18' },
    ],
  },
  {
    id: 'd-q2', moduleId: 'm2', kind: 'quiz', title: 'Quiz 2 · Perception', meta: '10 questions · CO1',
    status: 'setAside', progress: 100, planRelease: 'Not used', releaseOrder: 0,
    preview: [{ label: 'Question 1', title: 'Name two Gestalt principles', source: 'Notes p.18' }],
  },
  {
    id: 'd-plan6', moduleId: 'm2', kind: 'plan', title: 'Lesson plan · Week 6', meta: '3 sessions · 4 hours',
    status: 'approved', progress: 100, privateOnly: true, planRelease: 'Only for you · never shared', releaseOrder: 0,
    preview: [{ label: 'Session 1', title: 'Encoding and retrieval', source: 'Teaching plan W6' }],
  },
  /* Module 3: the module in review */
  {
    id: 'd-l12', moduleId: 'm3', kind: 'slides', title: 'Lecture 12 · Working memory model', meta: '24 slides · 31 citations',
    status: 'approved', progress: 100, planRelease: 'Releases now · class already held', releaseOrder: 0,
    preview: [
      { label: 'Slide 1', title: 'Beyond the short-term store', source: 'Notes p.27' },
      { label: 'Slide 2', title: 'The phonological loop', source: 'Baddeley p.418' },
      { label: 'Slide 3', title: 'The episodic buffer', source: 'Baddeley p.421' },
      { label: 'Slide 4', title: 'Check: dual-task demo', source: 'Notes p.29' },
    ],
  },
  {
    id: 'd-l13', moduleId: 'm3', kind: 'slides', title: 'Lecture 13 · Long-term memory', meta: '22 slides · 27 citations',
    status: 'ready', progress: 100, planRelease: 'Releases Mon 30 Nov, 08:00 · before class', releaseOrder: 8 * 60,
    preview: [
      { label: 'Slide 1', title: 'What is long-term memory?', source: 'Notes p.31' },
      { label: 'Slide 2', title: 'Episodic vs. semantic', source: 'Notes p.33' },
      { label: 'Slide 3', title: 'Tulving’s classification', source: 'Baddeley p.424' },
      { label: 'Slide 4', title: 'Check: sort 6 examples', source: 'New, by KAI', isNew: true },
    ],
    kaiNote: 'Slide 4 is new. Your notes have no practice task for this topic, so KAI added a 3-minute sorting check.',
  },
  {
    id: 'd-sn3', moduleId: 'm3', kind: 'notes', title: 'Study notes · Memory systems', meta: '6 pages · 18 citations',
    status: 'ready', progress: 100, planRelease: 'Releases Mon 30 Nov, 11:00 · after class', releaseOrder: 11 * 60,
    preview: [
      { label: 'Section 1', title: 'Stores and processes', source: 'Notes p.24' },
      { label: 'Section 2', title: 'Working memory in practice', source: 'Baddeley p.419' },
      { label: 'Section 3', title: 'Remembering and forgetting', source: 'Notes p.35' },
      { label: 'Section 4', title: 'Self-check: 5 questions', source: 'New, by KAI', isNew: true },
    ],
    kaiNote: 'Section 4 is new. It reuses the outcomes CO2 and CO3 so students can check themselves before Quiz 3.',
  },
  {
    id: 'd-q3', moduleId: 'm3', kind: 'quiz', title: 'Quiz 3 · Memory systems', meta: '10 questions · CO2, CO3',
    status: 'approved', progress: 100, planRelease: 'Opens Wed 2 Dec · closes Fri 4 Dec', releaseOrder: 2 * 24 * 60 + 9 * 60,
    preview: [
      { label: 'Question 1', title: 'Which component holds visual images?', source: 'Baddeley p.419' },
      { label: 'Question 2', title: 'Give one example of episodic memory', source: 'Notes p.33' },
      { label: 'Question 3', title: 'Why does rehearsal help encoding?', source: 'Notes p.35' },
    ],
  },
  {
    id: 'd-rg', moduleId: 'm3', kind: 'guide', title: 'Reading guide · Baddeley (2000)', meta: '2 pages · 9 citations',
    status: 'ready', progress: 100, planRelease: 'Releases Mon 30 Nov, 08:00', releaseOrder: 8 * 60,
    preview: [
      { label: 'Part 1', title: 'Why a fourth component?', source: 'Baddeley p.417' },
      { label: 'Part 2', title: 'Key evidence', source: 'Baddeley p.420' },
      { label: 'Part 3', title: 'Questions to bring to class', source: 'New, by KAI', isNew: true },
    ],
    kaiNote: 'Part 3 is new. Three discussion questions drawn from the paper’s conclusion.',
  },
  {
    id: 'd-plan7', moduleId: 'm3', kind: 'plan', title: 'Lesson plan · Week 7', meta: '3 sessions · 4 hours',
    status: 'writing', progress: 60, privateOnly: true, planRelease: 'Only for you · never shared', releaseOrder: 0,
    preview: [
      { label: 'Session 1', title: 'Long-term memory', source: 'Teaching plan W7' },
      { label: 'Session 2', title: 'Episodic vs semantic', source: 'Teaching plan W7' },
      { label: 'Session 3', title: 'Recap + doubts', source: 'Teaching plan W7' },
    ],
  },
];

export const sampleAudiences = [
  { value: 'section-a', label: 'Section A', description: '8 students · Cognitive Psychology', students: 8 },
  { value: 'all', label: 'All my sections', description: '3 sections · 22 students', students: 22 },
] as const;

export const firstPlanRelease = 'Mon 30 Nov, 08:00';
