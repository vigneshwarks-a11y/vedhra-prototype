/**
 * SAMPLE DATA for F02.13 Course · AI settings (Figma 113:17329). Not real records.
 * Defaults for "Where KAI appears in this course" and "For students". Choices are kept in this
 * browser only (see workspace/CourseSettingsStore.ts).
 */

export type CourseAreaId = 'pages' | 'prep' | 'quizzes' | 'grading' | 'discussion' | 'tutor' | 'endterm';
export type StudentRuleId = 'policy' | 'ownUse' | 'noGradedWork';
export type CourseSettingId = CourseAreaId | StudentRuleId;

export type CourseSettingRow<T extends string> = {
  id: T;
  label: string;
  /** Second line under the label (areas only) */
  description?: string;
  /** Locked rows cannot be changed here (DESIGN §2): the reason is shown to the user. */
  locked?: string;
};

export const COURSE_AREAS: CourseSettingRow<CourseAreaId>[] = [
  { id: 'pages', label: 'Course pages', description: 'Summarise and explain sessions for students' },
  { id: 'prep', label: 'Session preparation', description: 'Notes, slides, short video and practice drafts for you' },
  { id: 'quizzes', label: 'Question bank and quizzes', description: 'Draft questions; a ✦ tag stays until you approve' },
  { id: 'grading', label: 'Grading', description: 'Rubric-based feedback drafts; you confirm every mark' },
  { id: 'discussion', label: 'Discussion', description: 'Thread summaries and draft replies for you' },
  { id: 'tutor', label: 'Student course tutor', description: 'Answers only from published material, with sources' },
  {
    id: 'endterm',
    label: 'End-term quiz (Quiz 4)',
    description: 'KAI is off for this activity',
    locked: 'Locked off: KAI is not used on end-term assessments',
  },
];

export const STUDENT_RULES: CourseSettingRow<StudentRuleId>[] = [
  { id: 'policy', label: 'Ask students to accept the AI policy before first use' },
  { id: 'ownUse', label: 'Show students their own AI use' },
  {
    id: 'noGradedWork',
    label: 'Tutor never completes graded work',
    locked: 'Locked on: KAI coaches graded work and never writes it for students',
  },
];

export const ALWAYS_ON = [
  'Drafts are never sent or published without you',
  'Generated content is labelled “Created with KAI, reviewed by you”',
  'Every KAI step is in the activity log with its source',
];

export const SERVICE_NOTE = {
  text: 'If KAI is unavailable, teaching, grading and publishing keep working. Only KAI actions pause.',
  source: 'Service status',
};

export type CourseSettings = Record<CourseSettingId, boolean>;

export const DEFAULT_COURSE_SETTINGS: CourseSettings = {
  pages: true,
  prep: true,
  quizzes: true,
  grading: true,
  discussion: true,
  tutor: true,
  endterm: false,
  policy: true,
  ownUse: true,
  noGradedWork: true,
};
