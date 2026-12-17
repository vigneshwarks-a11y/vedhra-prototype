/**
 * SAMPLE DATA for F02.4–F02.7 Course · Prepare session with KAI (Figma 91:9306, 91:9617, 91:9866, 91:10197).
 * Not real records. Copy follows the Figma frames; slides and questions beyond the ones shown in Figma
 * are invented in the same voice so the previews can be paged.
 */

export type DraftKind = 'outline' | 'slides' | 'reading' | 'quiz' | 'announcement';

export type SampleUpload = { id: string; name: string; size: number; progress: number; status: 'uploading' | 'ready' };

/** Files shown in the upload list when the flow starts (F02.4). */
export const sampleUploads: SampleUpload[] = [
  { id: 'u-outline', name: 'PSY-512 course outline.pdf', size: 2.1 * 1024 * 1024, progress: 100, status: 'ready' },
  { id: 'u-notes', name: 'Week 1 notes - human-environment interaction.docx', size: 640 * 1024, progress: 62, status: 'uploading' },
  { id: 'u-slides', name: '2025 lecture slides - Week 1.pptx', size: 8.4 * 1024 * 1024, progress: 100, status: 'ready' },
];

export const existingMaterial = [
  { id: 'e-syllabus', name: 'Syllabus 2026-27', meta: 'Published · used by KAI' },
  { id: 'e-reading', name: 'Reading list (draft)', meta: 'Not published · not used' },
];

/** "What KAI will draft" options, in Figma order. */
export const draftOptions: { kind: DraftKind; label: string }[] = [
  { kind: 'outline', label: 'Week 1 lecture outline' },
  { kind: 'slides', label: 'Slides (12 to 15)' },
  { kind: 'reading', label: 'Reading list' },
  { kind: 'quiz', label: '5-question quiz' },
  { kind: 'announcement', label: 'Welcome announcement' },
];

/** Page header for the flow ("Prepare Session N with KAI"). Other sessions use their own code, title and topic. */
export const materialHeader = {
  subtitle: 'PSY-512 · Environmental Psychology · Week 1 · notes, slides, reading, practice quiz and welcome note',
  /** What gets prepared, appended to other sessions' subtitles */
  contents: 'notes, slides, reading, practice quiz and welcome note',
};

/* ── F02.5 KAI reading ── */
export const structureSource = 'From PSY-512 course outline.pdf';

/** Weeks KAI finds in the outline. `at` = reading progress (%) at which the row appears. */
export const structureFound = [
  { week: 'Week 1', title: 'Human-environment interaction: an introduction', meta: 'Found in outline, notes and slides', at: 20 },
  { week: 'Week 2', title: 'Perception of environments', meta: 'Found in outline', at: 35 },
  { week: 'Week 3', title: 'Environmental stress: noise and crowding', meta: 'Found in outline', at: 45 },
  { week: 'Week 4', title: 'Restorative environments', meta: 'Found in outline', at: 55 },
];

export const readingGap = {
  at: 60,
  title: '1 gap found',
  body: 'The outline lists a Week 1 reading by Gifford (2014) but no file or link was added. KAI will suggest it in the reading list as “to confirm”.',
};

export const outcomesMapped = {
  at: 80,
  items: ['CO1 · Explain how people and environments shape each other', 'CO2 · Describe key environmental stressors'],
};

/* ── F02.6 Review drafts ── */
export type DraftPage = { heading: string; lines: string[]; sources: string[] };
export type DraftFlag = {
  id: string;
  page: number;
  text: string;
  /** Labels for the two ways to resolve the flag */
  keepLabel: string;
  removeLabel: string;
  /** Line index removed from the page when the faculty picks "remove" */
  line: number;
};

export type SampleDraft = {
  id: string;
  kind: DraftKind;
  /** Name in the draft list, e.g. "Slides · 14" */
  listLabel: string;
  /** Title above the preview, e.g. "Slides · Week 1" (also used on the Publish step) */
  title: string;
  /** What one page is called in the pager ("Slide 4 of 14"); omitted for single-page drafts */
  pageNoun?: string;
  approveLabel: string;
  pages: DraftPage[];
  flags: DraftFlag[];
  /** KAI's other version of one page, offered after "Regenerate" (inserted only on a click). */
  alternative?: { page: number; version: DraftPage };
  /** Default release on the Publish step */
  release: { verb: 'Release' | 'Opens' | 'Send'; date: string; time: string; closes?: string };
};

const slide = (heading: string, lines: string[], sources: string[]): DraftPage => ({ heading, lines, sources });

export const sampleDrafts: SampleDraft[] = [
  {
    id: 'd-slides',
    kind: 'slides',
    listLabel: 'Slides · 14',
    title: 'Slides · Week 1',
    pageNoun: 'Slide',
    approveLabel: 'Approve slides',
    pages: [
      slide('Week 1 · Human-environment interaction', ['PSY-512 Environmental Psychology', 'Open elective · Semester 5'], ['Course outline · p. 1']),
      slide('What environmental psychology studies', ['· How people shape places and how places shape people', '· Built, natural and social environments', '· Why it matters for engineers who design spaces'], ['Course outline · p. 1', 'Week 1 notes · section 1.1']),
      slide('A short history', ['· 1960s: architectural psychology in hospitals and housing', '· 1970s: noise, crowding and energy use', '· Today: climate, cities and wellbeing'], ['Week 1 notes · section 1.1', '2025 slides · slide 3']),
      slide('Why environments shape behaviour', ['· Barker’s behaviour settings: places come with expected behaviour', '· Lewin’s B = f(P, E): behaviour depends on person and environment', '· Example: how a quiet library changes how loudly people talk'], ['Course outline · p. 2', 'Week 1 notes · section 1.2', '2025 slides · slide 6']),
      slide('Person and environment as one system', ['· Transactional view: neither side acts alone', '· The same room feels different to different people'], ['Week 1 notes · section 1.2']),
      slide('Levels of environment', ['· Micro: your desk and your room', '· Meso: the campus and the neighbourhood', '· Macro: the city and the climate'], ['Week 1 notes · section 1.3', '2025 slides · slide 8']),
      slide('Perceiving a place', ['· We notice change more than steady states', '· Familiar places fade into the background'], ['Week 1 notes · section 1.3']),
      slide('Place attachment', ['· Bonds people form with meaningful places', '· Why moving hostels can feel like a loss'], ['2025 slides · slide 10']),
      slide('Personal space and territory', ['· Invisible bubble around each person', '· Territories: primary, secondary and public'], ['Week 1 notes · section 1.4', '2025 slides · slide 11']),
      slide('Environmental stressors, a preview', ['· Noise, crowding, heat and air quality', '· Covered in depth in Week 3'], ['Course outline · p. 3']),
      slide('Methods in the field', ['· Observation, behaviour mapping, surveys', '· Field experiments versus lab studies'], ['Week 1 notes · section 1.5']),
      slide('Ethics of studying people in places', ['· Consent in public spaces', '· Privacy when mapping behaviour'], ['Week 1 notes · section 1.5']),
      slide('Activity: map a space on campus', ['· Pick a corridor, canteen or lab', '· Note who uses it, when and how', '· Bring three observations to Week 2'], ['Course outline · p. 2']),
      slide('Summary and what’s next', ['· Places and people shape each other', '· Next week: perception of environments', '· Reading: Gifford (2014), chapter 1'], ['Course outline · p. 2', 'Course outline · p. 3']),
    ],
    flags: [
      {
        id: 'f-slide-example',
        page: 3,
        text: 'The example on this slide is new. It is not in your notes or last year’s slides, so check it fits your class.',
        keepLabel: 'Keep example',
        removeLabel: 'Remove example',
        line: 2,
      },
    ],
    alternative: {
      page: 3,
      version: slide('Why environments shape behaviour', ['· Barker’s behaviour settings: places come with expected behaviour', '· Lewin’s B = f(P, E): behaviour depends on person and environment', '· Example from your notes: students lower their voices when they enter the reading room'], ['Course outline · p. 2', 'Week 1 notes · section 1.2']),
    },
    release: { verb: 'Release', date: '2026-08-03', time: '08:00' },
  },
  {
    id: 'd-outline',
    kind: 'outline',
    listLabel: 'Lecture outline',
    title: 'Lecture outline',
    approveLabel: 'Approve outline',
    pages: [
      slide('Week 1 · Human-environment interaction (60 minutes)', ['1. Welcome and course overview · 10 min', '2. What environmental psychology studies · 10 min', '3. Behaviour settings and B = f(P, E) · 15 min', '4. Levels of environment and place attachment · 15 min', '5. Activity brief: map a space on campus · 10 min'], ['Course outline · p. 2', 'Week 1 notes · sections 1.1 to 1.5']),
    ],
    flags: [],
    alternative: {
      page: 0,
      version: slide('Week 1 · Human-environment interaction (60 minutes)', ['1. Welcome and course overview · 5 min', '2. Warm-up: your favourite place on campus · 10 min', '3. Behaviour settings and B = f(P, E) · 20 min', '4. Levels of environment and place attachment · 15 min', '5. Activity brief: map a space on campus · 10 min'], ['Course outline · p. 2', 'Week 1 notes · sections 1.1 to 1.5']),
    },
    release: { verb: 'Release', date: '2026-08-03', time: '08:00' },
  },
  {
    id: 'd-reading',
    kind: 'reading',
    listLabel: 'Reading list · 5',
    title: 'Reading list · 5',
    approveLabel: 'Approve reading list',
    pages: [
      slide('Week 1 readings', ['1. Gifford, R. (2014). Environmental psychology matters. Annual Review of Psychology, 65. (to confirm)', '2. Barker, R. (1968). Ecological psychology, chapter 1.', '3. Lewin, K. (1936). Principles of topological psychology, chapter 2 (extract).', '4. Week 1 notes: human-environment interaction (your file).', '5. Altman, I. (1975). The environment and social behavior, chapter 1.'], ['Course outline · p. 2', 'Week 1 notes · references']),
    ],
    flags: [
      {
        id: 'f-reading-gifford',
        page: 0,
        text: 'Gifford (2014) is listed in your outline but no file or link was added. Confirm it, or remove it from the list.',
        keepLabel: 'Confirm reading',
        removeLabel: 'Remove reading',
        line: 0,
      },
    ],
    release: { verb: 'Release', date: '2026-08-03', time: '08:00' },
  },
  {
    id: 'd-quiz',
    kind: 'quiz',
    listLabel: 'Quiz · 5 questions',
    title: 'Quiz · 5 questions',
    pageNoun: 'Question',
    approveLabel: 'Approve quiz',
    pages: [
      slide('In Lewin’s B = f(P, E), what does E stand for?', ['A. Emotion', 'B. Environment (correct)', 'C. Effort', 'D. Experience'], ['Week 1 notes · section 1.2']),
      slide('A behaviour setting is best described as…', ['A. A place with expected patterns of behaviour (correct)', 'B. A room with fixed furniture', 'C. A person’s habits at home', 'D. A lab experiment'], ['Course outline · p. 2', '2025 slides · slide 6']),
      slide('Which is a macro-level environment?', ['A. Your desk', 'B. A classroom', 'C. A city (correct)', 'D. A hostel room'], ['Week 1 notes · section 1.3']),
      slide('Place attachment refers to…', ['A. Fear of new places', 'B. Bonds people form with meaningful places (correct)', 'C. The size of a room', 'D. Personal space'], ['2025 slides · slide 10']),
      slide('Which method records where people go and what they do in a space?', ['A. Behaviour mapping (correct)', 'B. Reaction-time tests', 'C. Brain imaging', 'D. Personality inventories'], ['Week 1 notes · section 1.5']),
    ],
    flags: [],
    release: { verb: 'Opens', date: '2026-08-05', time: '09:00', closes: '23:59' },
  },
  {
    id: 'd-announcement',
    kind: 'announcement',
    listLabel: 'Welcome announcement',
    title: 'Welcome announcement',
    approveLabel: 'Approve announcement',
    pages: [
      slide('Welcome to PSY-512 Environmental Psychology', ['Hello everyone, and welcome to the course.', 'Over the next weeks we will look at how the places around us shape how we think, feel and behave, and how we shape them in return.', 'Before our first class, please skim the Week 1 slides and the reading list. The Week 1 quiz opens on Wednesday.', 'See you in class. Mallika K'], ['Course outline · p. 1', 'Syllabus 2026-27']),
    ],
    flags: [],
    alternative: {
      page: 0,
      version: slide('Welcome to PSY-512 Environmental Psychology', ['Hello everyone, welcome to PSY-512.', 'This course is about how places shape people and how people shape places, from your hostel room to the whole city.', 'Before Monday, skim the Week 1 slides and readings. The quiz opens on Wednesday at 09:00.', 'Looking forward to meeting you. Mallika K'], ['Course outline · p. 1', 'Syllabus 2026-27']),
    },
    release: { verb: 'Send', date: '2026-08-01', time: '10:00' },
  },
];

/* ── F02.7 Publish ── */
export const audienceOptions = [
  { value: 'all', label: 'All students · 24', count: 24 },
  { value: 'ece', label: 'B.Tech ECE only · 18', count: 18 },
  { value: 'other', label: 'Other branches · 6', count: 6 },
] as const;

export const publishCourseLabel = 'PSY-512 · Elective group 2';

export const releaseNote = {
  text: 'Most of your students open material between 19:00 and 22:00. A 08:00 release gives them the full day before class.',
  source: 'from LMS activity in your other courses',
};

export const launcherPrompts: [string, string] = ['What will students see first in Week 1?', 'Which slides came from last year’s deck?'];
