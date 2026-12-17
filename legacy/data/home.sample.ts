/**
 * SAMPLE DATA for 01 Home (Figma 10:3). Not real records.
 * Replace with API data; keep the shapes.
 */
import type { IconName } from '@/components/Icon';
import type { BadgeTone, ProgressTone } from '@/components/primitives';
import type { StatData } from '@/components/composites';

export const sampleHome = {
  greetingName: 'Mallika',
  dateLine: 'Tuesday, 24 Nov · Week 6 of 16',

  brief: {
    text: "Three things before your 11:00 class. Yesterday's Environmental Psychology session is still unmarked, 12 Assignment 2 submissions have rubric scores drafted, and 6 Cognitive Psychology students slipped below 75%. A note for each is ready to review.",
    source: 'Updated 08:02 · from attendance, submissions and your timetable',
  },

  stats: [
    { label: 'Sessions this week', value: '9', meta: '2 today' },
    { label: 'Avg attendance', value: '83%', meta: 'down 2% from last week' },
    { label: 'Grading queue', value: '12', meta: 'due Friday' },
    { label: 'Advisees', value: '18', meta: '1 thesis review overdue' },
  ] satisfies StatData[],

  attention: [
    {
      id: 'mark-env-psy',
      icon: 'attendance',
      title: 'Mark Environmental Psychology',
      meta: 'Mon 23 Nov · 09:00 · 24 students',
      status: { label: 'Not marked', tone: 'warning' },
      action: { label: 'Mark now', to: '/attendance/mark', primary: true },
    },
    {
      id: 'grade-a2',
      icon: 'exam',
      title: 'Grade Assignment 2 · Cognitive',
      meta: '12 submissions · rubric scores drafted by KAI',
      status: { label: 'Drafted', tone: 'ai' },
      action: { label: 'Review scores', to: '/internal-marks/entry' },
    },
    {
      id: 'at-risk',
      icon: 'message',
      title: 'Check in with 6 at-risk students',
      meta: 'Cognitive Psychology · attendance below 75%',
      status: { label: '6 drafts', tone: 'ai' },
      action: { label: 'Review drafts', to: '/students' },
    },
    {
      id: 'thesis-priya',
      icon: 'thesis',
      title: "Review Priya N's thesis, chapter 3",
      meta: '8 days overdue · KAI pre-read ready (4 min)',
      status: { label: 'Overdue', tone: 'danger' },
      action: { label: 'Open pre-read', to: '/thesis' },
    },
    {
      id: 'leave',
      icon: 'calendar',
      title: '2 leave requests',
      meta: 'Both within policy · attendance impact checked',
      status: { label: 'Pre-checked', tone: 'success' },
      action: { label: 'Approve both', to: '/attendance' },
    },
  ] satisfies {
    id: string;
    icon: IconName;
    title: string;
    meta: string;
    status: { label: string; tone: BadgeTone };
    action: { label: string; to: string; primary?: boolean };
  }[],

  pacing: [
    {
      course: 'Cognitive Psychology',
      meta: 'PSY-301 · Week 6 · Module 3',
      status: { label: '1 week behind', tone: 'warning' },
      covered: 58,
      plan: 66,
      tone: 'warning',
    },
    {
      course: 'Environmental Psychology',
      meta: 'PSY-512 · Week 6 · Module 2',
      status: { label: 'On plan', tone: 'success' },
      covered: 64,
      plan: 64,
      tone: 'neutral',
    },
    {
      course: 'Research Methods',
      meta: 'PSY-503 · Week 6 · Module 3',
      status: { label: 'Ahead', tone: 'success' },
      covered: 70,
      plan: 66,
      tone: 'neutral',
    },
  ] satisfies {
    course: string;
    meta: string;
    status: { label: string; tone: BadgeTone };
    covered: number;
    plan: number;
    tone: ProgressTone;
  }[],

  pacingNote: 'Merging sessions 14 and 15 of Cognitive Psychology keeps IA-1 on 12 Dec.',

  today: [
    { time: '09:00', title: 'Cognitive Psychology', meta: 'Lecture · Room 201', now: true, kaiPrep: 'Prep brief ready' },
    { time: '11:00', title: 'Environmental Psychology', meta: 'Lecture · Lab 3B', kaiPrep: '3 doubts to cover' },
    { time: '15:00', title: 'Mentorship · Group 4', meta: 'Cabin 12' },
    { time: '16:00', title: 'Department meeting', meta: 'Conf Room A' },
  ],

  insight: {
    source: 'from Ask-this-course questions',
    title: '11 students are stuck on working memory',
    body: "This week's questions in Cognitive Psychology cluster around Baddeley's model. A 10-minute recap on Wednesday would answer most of them.",
    action: 'Draft a recap',
  },

  prompts: [
    'Which students need attention this week?',
    'Draft a message to students below 75% attendance',
    'Summarize Assignment 2 submissions',
  ],
};
