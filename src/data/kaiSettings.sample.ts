/**
 * SAMPLE DATA. F13 KAI Settings (Figma 102:14491, page 03 Faculty Screens).
 * Copy follows the frame exactly. Settings changed on the screen are kept in this browser only.
 */

export type WritingStyle = 'formal' | 'warm' | 'brief';
export type Memory = { id: string; text: string };
export type PermissionId = 'draftMessages' | 'draftMaterial' | 'suggestScores' | 'sendWithoutReview';
export type Permission = {
  id: PermissionId;
  title: string;
  meta: string;
  /** Default state. */
  on: boolean;
  /** Locked off by product rule (DESIGN §2): cannot be changed by anyone. */
  locked?: boolean;
};

export const personalise = {
  title: 'Personalise KAI with my teaching data',
  meta: 'Lets KAI use your courses, timetable and class records to answer and draft.',
};

export const kaiCanUse = [
  'Your courses, syllabi and published material',
  'Timetable and academic calendar',
  'Attendance and marks you entered',
  'Submissions and leave requests',
];

export const neverShared = [
  'Students’ phone numbers and personal email',
  'Counselling and health records',
  'Salary details beyond your own payslip',
  'Private messages',
];

export const permissions: Permission[] = [
  { id: 'draftMessages', title: 'Draft messages and announcements', meta: 'You review every draft before it is sent', on: true },
  { id: 'draftMaterial', title: 'Draft course material and quizzes', meta: 'Nothing is published without you', on: true },
  { id: 'suggestScores', title: 'Suggest scores from your rubric', meta: 'You confirm every mark', on: true },
  {
    id: 'sendWithoutReview',
    title: 'Send to students without my review',
    meta: 'Always off. KAI never sends or publishes on its own',
    on: false,
    locked: true,
  },
];

export const memories: Memory[] = [
  { id: 'm1', text: 'You prefer short, formal messages to students' },
  { id: 'm2', text: 'Office hours are on Thursdays in Cabin 12' },
  { id: 'm3', text: 'Cognitive Psychology uses Baddeley’s model in Module 3' },
];

export const writingStyles: { id: WritingStyle; label: string }[] = [
  { id: 'formal', label: 'Formal' },
  { id: 'warm', label: 'Warm' },
  { id: 'brief', label: 'Brief' },
];

export const defaultWritingStyle: WritingStyle = 'formal';
