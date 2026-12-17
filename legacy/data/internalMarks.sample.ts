/**
 * SAMPLE DATA for 13 Internal Marks (Figma 22:2291). Not real records.
 */
export type MarksStatus = 'not-started' | 'draft' | 'no-students' | 'submitted';

export type MarksCourse = {
  code: string;
  name: string;
  format: string;
  semester: string;
  students: number;
  status: MarksStatus;
  /** Rows entered so far, for drafts */
  entered?: number;
};

export const sampleMarksCourses: MarksCourse[] = [
  { code: 'PSY-301', name: 'Cognitive Psychology', format: 'Written + Quiz', semester: 'Sem 3', students: 8, status: 'not-started' },
  { code: 'PSY-512', name: 'Environmental Psychology', format: 'Project + Written', semester: 'Sem 5', students: 5, status: 'not-started' },
  { code: 'PSY-503', name: 'Research Methods', format: 'Written + Lab', semester: 'Sem 5', students: 5, status: 'draft', entered: 3 },
  { code: 'PSY-305L', name: 'Psychometrics Practicum', format: 'Practical', semester: 'Sem 3', students: 0, status: 'no-students' },
];

export const sampleMarksMeta = {
  lockDays: 4,
  lockAt: '16 Dec, 17:00',
  prompts: ['Generate marks moderation summary', 'Summarize borderline-eligibility students', 'Compare IA-1 across sections'],
};
