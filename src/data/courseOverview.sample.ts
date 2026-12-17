/**
 * SAMPLE DATA for F02.1 Course · Overview (Figma 112:15213) and F02.2 · no roster (114:16662).
 * Not real records. PSY-301 and PSY-305L copy is taken from the frames; PSY-512 and PSY-503 are
 * invented in the same shape (DESIGN §10: other courses reuse the same layouts).
 */
import type { IconName } from '@/components/Icon';
import type { KaiPrompt } from '@/components/controls';
import type { StatTone } from '@/components/composites';
import type { CourseAreaId } from './courseSettings.sample';

export type OverviewStat = { label: string; value: string; meta: string; tone?: StatTone };

export type Recommendation = {
  id: string;
  icon: IconName;
  title: string;
  why: string;
  /** AI button label */
  action: string;
  /** Simulated KAI steps before landing on `to` */
  steps: string[];
  /** Where the draft opens (a route) */
  to: string;
  /** Settings area that must be on for KAI to draft this */
  requires?: CourseAreaId;
};

export type NextSessionStatus = 'ready' | 'draft' | 'none';
export type NextSession = { n: number; title: string; when: string; status: NextSessionStatus };

export type CoverageUnit = { label: string; pct: number };

export type CourseOverview = {
  prompts: KaiPrompt[];
  launcher: [string, string];
  stats: OverviewStat[];
  recommendationsSource: string;
  recommendations: Recommendation[];
  nextSessions: NextSession[];
  /** Shown instead of the sessions list when the course has no roster (F02.2) */
  sessionsEmpty?: { title: string; body: string };
  units: CoverageUnit[];
};

const REC_SOURCE = 'From your session plan, quiz results and forum · drafts only';

export const courseOverviews: Record<string, CourseOverview> = {
  'psy-301': {
    prompts: [
      'Which sessions are still drafts?',
      { label: 'Draft a practice quiz on Quiz 2 Q3', kind: 'draft' },
      'Who hasn’t attempted Quiz 2?',
    ],
    launcher: ['Which sessions are still drafts?', 'Draft a practice quiz on Quiz 2 Q3'],
    stats: [
      { label: 'SYLLABUS COVERED', value: '58%', meta: '7 of 12 topics' },
      { label: 'SESSIONS', value: '14 of 24', meta: '10 planned' },
      { label: 'QUIZ 2', value: '5 of 8', meta: 'attempted · closes Sat' },
      { label: 'AT RISK', value: '3', meta: 'below 75% or missed 2 of 3', tone: 'danger' },
    ],
    recommendationsSource: REC_SOURCE,
    recommendations: [
      {
        id: 'quiz',
        icon: 'quiz',
        title: 'Add a warm-up and a 5-question practice quiz',
        why: '3 students mixed up two concepts in Quiz 1',
        action: 'Draft practice quiz',
        steps: ['Reading Quiz 1 answers', 'Picking 5 questions from the approved bank', 'Drafting the warm-up'],
        to: '/courses/psy-301/assessments/quiz/q3',
        requires: 'quizzes',
      },
      {
        id: 'plan',
        icon: 'calendar',
        title: 'Plan Unit 4 and send for HoD approval',
        why: 'Unit 4 has no sessions yet',
        action: 'Plan Course with KAI',
        steps: ['Reading the Unit 4 syllabus', 'Matching topics to free sessions', 'Drafting the session plan'],
        to: '/courses/psy-301/lesson-planning',
        requires: 'prep',
      },
      {
        id: 'thread',
        icon: 'message',
        title: 'Summarise the thread and reply once for everyone',
        why: '9 replies, none from you',
        action: 'Summarise thread',
        steps: ['Reading 9 replies', 'Grouping the questions', 'Drafting one reply'],
        to: '/courses/psy-301/forum',
        requires: 'discussion',
      },
      {
        id: 'checkin',
        icon: 'users',
        title: 'Draft a check-in message for Aarav',
        why: 'Missed 2 of last 3 sessions',
        action: 'Draft check-in',
        steps: ['Reading Aarav’s attendance and activity', 'Drafting a short check-in'],
        to: '/students/psy-301/psy23-014',
      },
    ],
    nextSessions: [
      { n: 15, title: 'Session 15 · Working memory recap', when: 'Wed 25 Nov · 09:00', status: 'ready' },
      { n: 16, title: 'Session 16 · Long-term memory: encoding', when: 'Fri 27 Nov · 11:00', status: 'draft' },
      { n: 17, title: 'Session 17 · Retrieval and forgetting', when: 'Mon 30 Nov · 09:00', status: 'none' },
    ],
    units: [
      { label: 'Unit 1 · Foundations', pct: 100 },
      { label: 'Unit 2 · Attention', pct: 100 },
      { label: 'Unit 3 · Working memory', pct: 70 },
      { label: 'Unit 4 · Long-term memory', pct: 0 },
    ],
  },

  'psy-305l': {
    prompts: [
      'What should I prepare before enrolment closes?',
      { label: 'Draft lab sheets for the first 3 practicals', kind: 'draft' },
      'When does enrolment close?',
    ],
    launcher: ['What should I prepare before enrolment closes?', 'Draft lab sheets for the first 3 practicals'],
    stats: [
      { label: 'SYLLABUS COVERED', value: '0%', meta: '0 of 6 labs' },
      { label: 'SESSIONS', value: '0 of 12', meta: '1 planned' },
      { label: 'ASSESSMENTS', value: '–', meta: 'no roster yet' },
      { label: 'AT RISK', value: '0', meta: 'no students', tone: 'danger' },
    ],
    recommendationsSource: REC_SOURCE,
    recommendations: [
      {
        id: 'labsheets',
        icon: 'quiz',
        title: 'Draft lab sheets for the first 3 practicals',
        why: 'Lab 1 is on Fri 4 Dec',
        action: 'Draft lab sheets',
        steps: ['Reading the PSY-305L syllabus', 'Matching practicals to weeks 1–3', 'Drafting procedure and scoring keys'],
        to: '/courses/psy-305l/sessions/1/prepare/upload',
        requires: 'prep',
      },
    ],
    nextSessions: [],
    sessionsEmpty: {
      title: 'No students enrolled yet',
      body: 'Attendance, quizzes and messaging unlock once students are added to the roster. Weekly lab: Fri · 15:00-17:00 · Psych Lab 2.',
    },
    units: [
      { label: 'Lab 1 · Test construction', pct: 0 },
      { label: 'Lab 2 · Reliability', pct: 0 },
      { label: 'Lab 3 · Validity', pct: 0 },
      { label: 'Lab 4 · Norms and scoring', pct: 0 },
    ],
  },

  'psy-512': {
    prompts: [
      'Which sessions are still drafts?',
      { label: 'Draft a field-study checklist', kind: 'draft' },
      'Who missed yesterday’s session?',
    ],
    launcher: ['Who missed yesterday’s session?', 'Draft a field-study checklist'],
    stats: [
      { label: 'SYLLABUS COVERED', value: '46%', meta: '6 of 13 topics' },
      { label: 'SESSIONS', value: '12 of 24', meta: '8 planned' },
      { label: 'QUIZ 1', value: '4 of 5', meta: 'attempted · closes Fri' },
      { label: 'AT RISK', value: '0', meta: 'below 75% or missed 2 of 3', tone: 'danger' },
    ],
    recommendationsSource: REC_SOURCE,
    recommendations: [
      {
        id: 'plan',
        icon: 'calendar',
        title: 'Plan the Thursday field study',
        why: 'No plan or safety checklist yet',
        action: 'Plan with KAI',
        steps: ['Reading the field-study brief', 'Drafting the plan and checklist'],
        to: '/courses/psy-512/lesson-planning',
        requires: 'prep',
      },
      {
        id: 'quiz',
        icon: 'quiz',
        title: 'Publish a practice quiz on noise and stress',
        why: '2 of 5 missed one Quiz 1 question',
        action: 'Draft practice quiz',
        steps: ['Reading Quiz 1 answers', 'Picking 5 questions from the approved bank'],
        to: '/courses/psy-512/assessments/quiz/q2',
        requires: 'quizzes',
      },
    ],
    nextSessions: [
      { n: 13, title: 'Session 13 · Noise and stress', when: 'Thu 26 Nov · 14:00', status: 'ready' },
      { n: 14, title: 'Session 14 · Restorative environments', when: 'Mon 30 Nov · 11:00', status: 'none' },
    ],
    units: [
      { label: 'Unit 1 · Perceiving environments', pct: 100 },
      { label: 'Unit 2 · Stress and the environment', pct: 60 },
      { label: 'Unit 3 · Pro-environmental behaviour', pct: 0 },
    ],
  },

  'psy-503': {
    prompts: [
      'Which sessions are still drafts?',
      { label: 'Draft a quiz on sampling', kind: 'draft' },
      'Who is behind on the proposal?',
    ],
    launcher: ['Who is behind on the proposal?', 'Draft a quiz on sampling'],
    stats: [
      { label: 'SYLLABUS COVERED', value: '62%', meta: '8 of 13 topics' },
      { label: 'SESSIONS', value: '13 of 24', meta: '11 planned' },
      { label: 'QUIZ 2', value: '5 of 5', meta: 'attempted · closed' },
      { label: 'AT RISK', value: '0', meta: 'below 75% or missed 2 of 3', tone: 'danger' },
    ],
    recommendationsSource: REC_SOURCE,
    recommendations: [
      {
        id: 'quiz',
        icon: 'quiz',
        title: 'Publish the sampling quiz before Tuesday',
        why: 'One session ahead of plan',
        action: 'Draft quiz',
        steps: ['Reading Module 3 slides', 'Drafting 10 questions'],
        to: '/courses/psy-503/assessments/quiz/q3',
        requires: 'quizzes',
      },
    ],
    nextSessions: [
      { n: 14, title: 'Session 14 · Sampling methods', when: 'Tue 1 Dec · 10:00', status: 'draft' },
      { n: 15, title: 'Session 15 · Survey design', when: 'Thu 3 Dec · 10:00', status: 'none' },
    ],
    units: [
      { label: 'Unit 1 · Research questions', pct: 100 },
      { label: 'Unit 2 · Designs', pct: 100 },
      { label: 'Unit 3 · Sampling', pct: 40 },
      { label: 'Unit 4 · Analysis', pct: 0 },
    ],
  },
};
