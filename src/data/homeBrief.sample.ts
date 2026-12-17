/**
 * SAMPLE DATA for the KAI morning brief (F01g on login 122:16502 · F01h header dropdown 122:16933 · F01i Tune 122:17390).
 * Not real records. Each item is a candidate for the brief; the Tune settings (focus areas, length) pick what is shown.
 * Items are listed in priority order: the first three with the default focus areas are the Figma brief.
 */
import type { Phase } from '@/layout/PortalContext';

export type BriefArea = 'attendance' | 'grading' | 'risk' | 'exams' | 'thesis' | 'campus';

/** Tune panel rows (F01i), in Figma order, with their default on/off state. */
export const BRIEF_AREAS: { id: BriefArea; label: string; description: string; defaultOn: boolean }[] = [
  { id: 'attendance', label: 'Attendance', description: 'Unmarked sessions, students near 75%', defaultOn: true },
  { id: 'grading', label: 'Grading', description: 'Drafted scores and pending submissions', defaultOn: true },
  { id: 'risk', label: 'Students at risk', description: 'Missed work, low attendance, no logins', defaultOn: true },
  { id: 'exams', label: 'Exams and invigilation', description: 'Duties and paper deadlines', defaultOn: true },
  { id: 'thesis', label: 'Thesis supervision', description: 'Chapters waiting and milestones', defaultOn: false },
  { id: 'campus', label: 'Campus updates', description: 'Circulars and events for you', defaultOn: false },
];

export type BriefItem = {
  id: string;
  /** Focus area. Items without one (setup and closure checklist steps) are always in the brief. */
  area?: BriefArea;
  title: string;
  meta: string;
  /** Extra sentence shown when Length is "Detailed" */
  detail: string;
  /** Button label in the login pop-up; the route is where the item and the dropdown row lead */
  action: { label: string; to: string };
  /** What KAI read to write this item, e.g. "attendance" (joined into the "from …" source line) */
  source: string;
};

export const BRIEF_FIRST_NAME = 'Mallika';
export const BRIEF_UPDATED = '08:02';
export const BRIEF_NEXT_REFRESH = '12:00';
/** Shown when Length is "3 items" */
export const BRIEF_SHORT_LENGTH = 3;

export const briefPool: Record<Phase, BriefItem[]> = {
  teaching: [
    {
      id: 'env-attendance',
      area: 'attendance',
      title: 'Mark yesterday’s Environmental Psychology session',
      meta: 'Still unmarked · 24 students',
      detail: 'The Mon 23 Nov session in Lab 3B has no attendance yet. Marking closes after 48 hours.',
      action: { label: 'Mark attendance', to: '/attendance/mark' },
      source: 'attendance',
    },
    {
      id: 'a2-scores',
      area: 'grading',
      title: 'Review 12 drafted rubric scores',
      meta: 'Assignment 2 · Cognitive Psychology',
      detail: 'KAI scored each submission against your rubric. Nothing reaches students until you approve.',
      action: { label: 'Review scores', to: '/exams/evaluation' },
      source: 'submissions',
    },
    {
      id: 'below-75',
      area: 'risk',
      title: 'Check in with 6 students below 75%',
      meta: 'Cognitive Psychology · notes drafted',
      detail: 'A short check-in note is drafted for each student. Edit and send them yourself.',
      action: { label: 'Open drafts', to: '/students/psy-301/message' },
      source: 'attendance',
    },
    {
      id: 'leave',
      area: 'attendance',
      title: 'Answer 2 leave requests',
      meta: 'Cognitive Psychology · both cover today’s class',
      detail: 'Approving both keeps the students above 75%. KAI shows the impact on each record.',
      action: { label: 'Review leave', to: '/attendance/leave' },
      source: 'leave requests',
    },
    {
      id: 'niharika',
      area: 'risk',
      title: 'Niharika S missed 2 submissions',
      meta: 'Cognitive Psychology · no login for 6 days',
      detail: 'Both were due last week. A check-in message is drafted for you to review.',
      action: { label: 'Open profile', to: '/students/psy-301/psy23-031' },
      source: 'submissions',
    },
    {
      id: 'ia2-paper',
      area: 'exams',
      title: 'Upload the IA-2 question paper',
      meta: 'Research Methods · due Fri 27 Nov',
      detail: 'A KAI draft of the paper and model answer is ready to edit before you upload.',
      action: { label: 'Upload paper', to: '/exams/papers/upload' },
      source: 'exam calendar',
    },
    {
      id: 'invigilation',
      area: 'exams',
      title: 'Confirm your invigilation duty',
      meta: 'Sem 5 ECE · Hall B · Thu 26 Nov, 9:30 AM',
      detail: 'The exam cell asks for confirmation by tomorrow. Swaps close 24 hours before the duty.',
      action: { label: 'View duty', to: '/exams/invigilation' },
      source: 'exam duties',
    },
    {
      id: 'priya',
      area: 'thesis',
      title: 'Priya N’s chapter 3 is waiting',
      meta: 'Thesis · review 8 days overdue · pre-read ready',
      detail: 'KAI pre-read the chapter and drafted comments. They stay private until you share them.',
      action: { label: 'Open pre-read', to: '/thesis' },
      source: 'thesis tracker',
    },
    {
      id: 'circular',
      area: 'campus',
      title: 'New circular: grading lock on Mon 30 Nov',
      meta: 'Examination office · applies to IA-1',
      detail: 'Marks for IA-1 must be submitted before the lock. One of your courses is pending.',
      action: { label: 'Open events', to: '/events' },
      source: 'campus circulars',
    },
  ],
  setup: [
    {
      id: 'week1',
      title: 'Upload Week 1 material for Environmental Psychology',
      meta: 'Missing · classes begin in 5 days',
      detail: 'KAI can draft the Week 1 reading pack from your outline for you to check.',
      action: { label: 'Upload material', to: '/courses/psy-512/sessions/1/prepare/upload' },
      source: 'your setup checklist',
    },
    {
      id: 'outline',
      title: 'Upload the pending course outline',
      meta: '1 of 3 courses · Research Methods',
      detail: 'The department needs every outline before the timetable is frozen.',
      action: { label: 'Upload outline', to: '/courses/psy-512/sessions/1/prepare/upload' },
      source: 'course outlines',
    },
    {
      id: 'plan',
      area: 'exams',
      title: 'Assessment plan is waiting on department review',
      meta: 'Cognitive Psychology · sent 3 days ago',
      detail: 'Nothing to do yet. KAI will tell you when the head of department replies.',
      action: { label: 'Open plan', to: '/timetable/plan' },
      source: 'the academic calendar',
    },
    {
      id: 'welcome',
      area: 'risk',
      title: 'Send a welcome message to 230 students',
      meta: 'Suggested · draft ready',
      detail: 'A welcome note with the first week’s plan is drafted. Edit it and send it yourself.',
      action: { label: 'Open draft', to: '/students/psy-301/message' },
      source: 'your setup checklist',
    },
    {
      id: 'campus-orientation',
      area: 'campus',
      title: 'Faculty orientation on Thursday',
      meta: 'Conf Room A · 10:00 AM',
      detail: 'New assessment rules are on the agenda.',
      action: { label: 'Open events', to: '/events' },
      source: 'campus circulars',
    },
  ],
  closure: [
    {
      id: 'lock',
      area: 'attendance',
      title: 'Lock Cognitive Psychology attendance',
      meta: 'Due in 2 days · 14 sessions reconciled',
      detail: 'After the lock, changes need a request to the department.',
      action: { label: 'Lock attendance', to: '/attendance' },
      source: 'attendance',
    },
    {
      id: 'grade',
      area: 'grading',
      title: 'Grade 8 pending submissions',
      meta: 'Assignment 3 · scores drafted',
      detail: 'KAI drafted rubric scores for each. Approve or edit them before marks upload.',
      action: { label: 'Review scores', to: '/exams/evaluation' },
      source: 'submissions',
    },
    {
      id: 'borderline',
      area: 'risk',
      title: 'Decide on 3 borderline students',
      meta: 'Eligibility · summary ready',
      detail: 'A summary for the moderation meeting is ready to check.',
      action: { label: 'Open roster', to: '/students/psy-301' },
      source: 'marks',
    },
    {
      id: 'marks',
      area: 'exams',
      title: 'Upload internal marks',
      meta: '1 of 3 courses pending',
      detail: 'KAI can read the marks from a photo of your register.',
      action: { label: 'Upload marks', to: '/internal-exam' },
      source: 'marks',
    },
    {
      id: 'viva',
      area: 'thesis',
      title: 'Book viva slots for thesis batch A',
      meta: '3 slots · this week',
      detail: 'Students are waiting for their slot to prepare.',
      action: { label: 'Open thesis', to: '/thesis' },
      source: 'thesis tracker',
    },
  ],
};
