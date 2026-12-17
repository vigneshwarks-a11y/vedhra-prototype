/**
 * SAMPLE DATA · Top bar notifications (Figma F01b Home · Notifications, 101:16246).
 * Copy follows the Figma frame. Read state is local to the browser tab only.
 */
import type { IconName } from '@/components/Icon';

export type NotificationSample = {
  id: string;
  icon: IconName;
  title: string;
  meta: string;
  time: string;
  /** Existing route the row opens */
  to: string;
  unread: boolean;
  /** KAI-generated: icon uses the KAI colour */
  kai?: boolean;
};

export const notificationsSample: NotificationSample[] = [
  { id: 'n-solved', icon: 'check', title: 'Facilities marked SR-2039 solved', meta: 'Lab 3B projector · did this fix it?', time: '1 h ago', to: '/support/SR-2039', unread: true },
  {
    id: 'n-invigilation',
    icon: 'alert',
    title: 'Invigilation duty assigned · Exam Hall 2',
    meta: 'Tue, 24 Nov · 10:00 to 11:30 · from Exam cell',
    time: '8 min ago',
    to: '/exams/invigilation',
    unread: true,
  },
  {
    id: 'n-paper',
    icon: 'file',
    title: 'Question paper due Thu, 26 Nov',
    meta: 'PSY-301 End-term · Controller of Examinations',
    time: '1 h ago',
    to: '/exams/papers/upload',
    unread: true,
  },
  {
    id: 'n-leave',
    icon: 'users',
    title: 'Niharika S requested leave',
    meta: 'Wed 25 to Thu 26 Nov · Family function',
    time: 'Yesterday',
    to: '/attendance/leave',
    unread: false,
  },
  {
    id: 'n-kai-drafts',
    icon: 'sparkles',
    title: 'KAI: Week 1 material drafts are ready',
    meta: 'PSY-512 · 5 items to review',
    time: 'Yesterday',
    to: '/courses/psy-512/sessions/1/prepare/review',
    unread: false,
    kai: true,
  },
  /* Course (LMS) notifications from the KAI LMS reference, adapted to PSY-301 / PSY-512 */
  { id: 'n-late', icon: 'task', title: 'Farhan Qureshi submitted Assignment 1 after the deadline', meta: 'PSY-301 Cognitive Psychology', time: '6 hours ago', to: '/courses/psy-301/assignment', unread: true },
  { id: 'n-quiz-attempts', icon: 'quiz', title: 'Quiz 1 has 3 of 5 attempts · 4 days left', meta: 'PSY-512 Environmental Psychology · closes Sat 28 Nov', time: 'Yesterday', to: '/courses/psy-512/quiz', unread: false },
  { id: 'n-hod-plan', icon: 'check', title: 'HoD approved your lesson plan for Unit 3', meta: 'PSY-301 · Dr. Leela Nair (HoD, Psychology)', time: '2 days ago', to: '/courses/psy-301/lesson-planning', unread: false },
  { id: 'n-bounce', icon: 'mail', title: 'Assignment 1 notice: 1 email bounced (Aarav Mehta). See Notification log', meta: 'PSY-301 · re-send from the Assignment tab', time: 'Mon 23 Nov', to: '/courses/psy-301/assignment', unread: false },
];

/** Footer link. There is no notification settings screen yet, so it opens KAI settings. */
export const notificationSettingsRoute = '/settings/kai';

/** SAMPLE · Student portal notifications (persona Arjun R; today Wed 25 Nov 2026). */
export const studentNotificationsSample: NotificationSample[] = [
  { id: 's-solved', icon: 'check', title: 'Hostel office marked SR-3099 solved', meta: 'Ceiling fan in C-214 · did this fix it?', time: '3 h ago', to: '/student/support/SR-3099', unread: true },
  { id: 's-assign', icon: 'task', title: 'Assignment due today · Trees & searching', meta: 'CS-601 · closes 23:59', time: '12 min ago', to: '/student/courses/cs-601/assignments/trees', unread: true },
  // Course (LMS) notifications, as in the reference student LMS
  { id: 's-ps-closes', icon: 'quiz', title: 'Practice set · AVL rotations closes Sun 23:59', meta: 'CS-601 · 1 attempt', time: '2 hours ago', to: '/student/courses/cs-601?tab=quiz', unread: false },
  { id: 's-l14-summary', icon: 'video', title: 'Lecture 14 recording and summary shared', meta: 'CS-601 · Dr. Iyer', time: '5 hours ago', to: '/student/courses/cs-601/sessions/l14', unread: false },
  { id: 's-graded', icon: 'check', title: 'Assignment 1 graded · you scored 18 / 20', meta: 'CS-601 · feedback from Dr. Iyer', time: 'Yesterday', to: '/student/courses/cs-601/assignments/ll', unread: false },
  { id: 's-reply', icon: 'message', title: 'Dr. Iyer replied in Lecture 14', meta: 'CS-601 forum', time: '22 hours ago', to: '/student/courses/cs-601?tab=forum&thread=t-avl', unread: false },
  { id: 's-finance', icon: 'wallet', title: 'Finance office replied on SR-3102', meta: 'Upload your income certificate', time: '1 h ago', to: '/student/support/SR-3102', unread: true },
  { id: 's-quiz', icon: 'quiz', title: 'Quiz on Friday · Computer Networks', meta: 'CS-604 · unit 3 · 10 marks', time: 'Yesterday', to: '/student/courses/cs-604', unread: false },
  { id: 's-kai', icon: 'sparkles', title: 'KAI: your mid-sem study plan is ready', meta: '12 days planned', time: 'Yesterday', to: '/student/exams?view=planner', unread: false, kai: true },
  { id: 's-hall', icon: 'exam', title: 'Mid-sem hall tickets are out', meta: 'From Exam cell', time: 'Mon 23 Nov', to: '/student/exams', unread: false },
];
export const studentNotificationSettingsRoute = '/student/settings/kai';
