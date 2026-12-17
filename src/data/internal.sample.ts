/**
 * SAMPLE DATA · Internal exam (F07 course table, F07.1 Enter marks).
 * Courses, students and the simulated KAI photo read follow the faculty HTML prototype as mirrored in Figma.
 * Nothing here is real; marks entered on screen are kept only in this browser.
 */

export type InternalStatus = 'not-started' | 'no-students' | 'drafted';

export type MarkComponent = { key: string; label: string; max: number };

export type InternalStudent = { roll: string; name: string };

/** A KAI-drafted cell: value read by KAI, `unsure` when the read needs a human check. */
export type KaiDraftCell = { roll: string; component: string; value: number; unsure?: boolean; reason?: string };

export type InternalCourse = {
  id: string;
  name: string;
  code: string;
  format: string;
  semester: number;
  program: string;
  /** Copy as in the prototype ("Section Section A") */
  section: string;
  components: MarkComponent[];
  students: InternalStudent[];
  status: InternalStatus;
  /** Drafts already prepared by KAI (from uploaded scripts) */
  kaiDrafts?: { source: string; cells: KaiDraftCell[] };
};

const PSY301_STUDENTS: InternalStudent[] = [
  { roll: 'PSY23-014', name: 'Aarav Mehta' },
  { roll: 'PSY23-031', name: 'Niharika S' },
  { roll: 'PSY23-007', name: 'Rohan Iyer' },
  { roll: 'PSY23-022', name: 'Kavya Raman' },
  { roll: 'PSY23-045', name: 'Ishaan Kapoor' },
  { roll: 'PSY23-052', name: 'Meera Pillai' },
  { roll: 'PSY23-018', name: 'Tanvi Deshpande' },
  { roll: 'PSY23-036', name: 'Farhan Qureshi' },
];

export const INTERNAL_COURSES: InternalCourse[] = [
  {
    id: 'psy-301',
    name: 'Cognitive Psychology',
    code: 'PSY-301',
    format: 'Written + Quiz',
    semester: 3,
    program: 'BA Psychology',
    section: 'Section Section A',
    components: [
      { key: 'quiz', label: 'Quiz', max: 10 },
      { key: 'assignment', label: 'Assignment', max: 15 },
      { key: 'midterm', label: 'Mid-term', max: 25 },
    ],
    students: PSY301_STUDENTS,
    status: 'not-started',
  },
  {
    id: 'psy-512',
    name: 'Environmental Psychology',
    code: 'PSY-512',
    format: 'Project + Written',
    semester: 5,
    program: 'MA Psychology',
    section: 'Section Section A',
    components: [
      { key: 'project', label: 'Project', max: 20 },
      { key: 'written', label: 'Written', max: 30 },
    ],
    students: [
      { roll: 'PSY21-003', name: 'Ananya Rao' },
      { roll: 'PSY21-011', name: 'Dev Malhotra' },
      { roll: 'PSY21-019', name: 'Sara Thomas' },
      { roll: 'PSY21-024', name: 'Kabir Sethi' },
      { roll: 'PSY21-030', name: 'Riya Nair' },
    ],
    status: 'not-started',
  },
  {
    id: 'psy-305l',
    name: 'Psychometrics Practicum',
    code: 'PSY-305L',
    format: 'Practical',
    semester: 3,
    program: 'BA Psychology',
    section: 'Section Section A',
    components: [
      { key: 'record', label: 'Lab record', max: 20 },
      { key: 'practical', label: 'Practical', max: 30 },
    ],
    students: [],
    status: 'no-students',
  },
  {
    id: 'psy-503',
    name: 'Research Methods',
    code: 'PSY-503',
    format: 'Written + Lab',
    semester: 5,
    program: 'MA Psychology',
    section: 'Section Section A',
    components: [
      { key: 'lab', label: 'Lab', max: 10 },
      { key: 'assignment', label: 'Assignment', max: 15 },
      { key: 'internal1', label: 'Internal 1', max: 25 },
    ],
    students: [
      { roll: 'PSY21-005', name: 'Aditi Kulkarni' },
      { roll: 'PSY21-008', name: 'Nikhil Bose' },
      { roll: 'PSY21-014', name: 'Pooja Menon' },
      { roll: 'PSY21-021', name: 'Varun Shetty' },
      { roll: 'PSY21-027', name: 'Zoya Khan' },
    ],
    status: 'drafted',
    kaiDrafts: {
      source: 'from uploaded Internal 1 scripts and your rubric · updated 08:02',
      cells: [
        { roll: 'PSY21-005', component: 'internal1', value: 21 },
        { roll: 'PSY21-008', component: 'internal1', value: 17 },
        { roll: 'PSY21-014', component: 'internal1', value: 23, unsure: true, reason: 'Answer 4 cites a study the rubric does not list' },
        { roll: 'PSY21-021', component: 'internal1', value: 14 },
        { roll: 'PSY21-027', component: 'internal1', value: 19 },
      ],
    },
  },
];

/**
 * Simulated KAI read of a photo of the paper register. Values per roll, in component order.
 * `unsure` lists the cells KAI could not read with confidence.
 */
export const PHOTO_READS: Record<string, { file: string; rows: Record<string, number[]>; unsure: { roll: string; component: string; reason: string }[] }> = {
  'psy-301': {
    file: 'register_psy301_internal.jpg',
    rows: {
      'PSY23-014': [8, 12, 21],
      'PSY23-031': [9, 14, 23],
      'PSY23-007': [6, 10, 17],
      'PSY23-022': [7, 13, 19],
      'PSY23-045': [5, 9, 15],
      'PSY23-052': [10, 14, 22],
      'PSY23-018': [7, 11, 18],
      'PSY23-036': [8, 12, 20],
    },
    unsure: [
      { roll: 'PSY23-045', component: 'midterm', reason: 'Smudged digit, could be 15 or 16' },
      { roll: 'PSY23-018', component: 'assignment', reason: 'Overwritten entry, could be 11 or 17' },
    ],
  },
  'psy-512': {
    file: 'register_psy512_internal.jpg',
    rows: {
      'PSY21-003': [16, 24],
      'PSY21-011': [14, 21],
      'PSY21-019': [18, 26],
      'PSY21-024': [12, 19],
      'PSY21-030': [17, 25],
    },
    unsure: [{ roll: 'PSY21-024', component: 'written', reason: 'Faint pencil mark' }],
  },
  'psy-503': {
    file: 'register_psy503_internal.jpg',
    rows: {
      'PSY21-005': [8, 12, 21],
      'PSY21-008': [7, 11, 17],
      'PSY21-014': [9, 13, 23],
      'PSY21-021': [6, 9, 14],
      'PSY21-027': [8, 12, 19],
    },
    unsure: [{ roll: 'PSY21-021', component: 'assignment', reason: 'Two numbers written in the same box' }],
  },
};
