/**
 * SAMPLE DATA · Course workspace → Course home (faculty), following the KAI LMS reference: KPI cards, Needs your
 * attention, Recent activity in this course. Syllabus coverage by unit is computed from the approved syllabus and
 * the session plan (plan/sessionKai datedRows), next sessions come from courseOverview.sample.ts. Not real records.
 */
import type { BadgeTone } from '@/components/primitives';
import type { IconName } from '@/components/Icon';

export type HomeKpi = { value: string; unit?: string; label: string; meta: string; icon: IconName };
export type AttentionItem = { id: string; title: string; meta: string; badge: { label: string; tone: BadgeTone }; action: { label: string; to: string } };
export type ActivityItem = { id: string; text: string; when: string; tone: 'warning' | 'info' | 'success' };
export type CourseHome = { kpis: Omit<HomeKpi, 'icon'>[]; attention: AttentionItem[]; activity: ActivityItem[] };

const ICONS: IconName[] = ['book', 'task', 'chart', 'users'];
export const kpiIcon = (i: number) => ICONS[i % ICONS.length];

export const courseHomes: Record<string, CourseHome> = {
  'psy-301': {
    kpis: [
      { value: '', label: 'Syllabus covered', meta: '' },
      { value: '5', label: 'Pending grading', meta: 'Oldest: Assignment 1' },
      { value: '74%', label: 'Class average', meta: '2 graded activities' },
      { value: '88%', label: 'Quiz participation', meta: 'Avg of open quizzes' },
    ],
    attention: [
      { id: 'grade', title: '5 submissions waiting on Assignment 1', meta: 'Oldest waiting 6 days', badge: { label: 'Grade now', tone: 'warning' }, action: { label: 'Open grading', to: '/courses/psy-301/assessments/a1/evaluate' } },
      { id: 'drafts', title: '3 KAI drafts waiting for your review', meta: 'Quiz 2 · Assignment 2 · Practice quiz', badge: { label: 'Draft', tone: 'ai' }, action: { label: 'Review', to: '/courses/psy-301/quiz' } },
      { id: 'plan', title: 'Unit 4 needs 9 more hours before exams', meta: 'End-semester exams from 27 Jan', badge: { label: 'Behind plan', tone: 'danger' }, action: { label: 'Open plan', to: '/courses/psy-301/lesson-planning' } },
      { id: 'forum', title: 'Baddeley’s model thread needs your reply', meta: '2 unanswered threads', badge: { label: 'Reply due', tone: 'neutral' }, action: { label: 'Open forum', to: '/courses/psy-301/forum' } },
    ],
    activity: [
      { id: 'a0', text: 'New reply in “Baddeley’s model”', when: '24 Nov, 08:10', tone: 'info' },
      { id: 'a1', text: 'Farhan Qureshi submitted Assignment 1 late', when: '24 Nov, 06:42', tone: 'warning' },
      { id: 'a2', text: 'KAI drafted material for S15', when: '23 Nov, 17:20', tone: 'info' },
      { id: 'a4', text: 'Session “Working memory: Baddeley’s model” marked delivered', when: '23 Nov, 11:55', tone: 'success' },
      { id: 'a3', text: 'You replied in “Phonological loop vs sketchpad”', when: '22 Nov, 16:05', tone: 'success' },
    ],
  },
  'psy-512': {
    kpis: [
      { value: '', label: 'Syllabus covered', meta: '' },
      { value: '0', label: 'Pending grading', meta: 'Nothing waiting' },
      { value: '—', label: 'Class average', meta: 'No graded activities yet' },
      { value: '60%', label: 'Quiz participation', meta: 'Avg of open quizzes' },
    ],
    attention: [
      { id: 'att', title: 'Mark yesterday’s session', meta: 'Session 13 · Noise and stress', badge: { label: 'Now', tone: 'warning' }, action: { label: 'Mark attendance', to: '/attendance' } },
      { id: 'forum', title: 'Consent for field study thread needs a reply', meta: '1 unanswered', badge: { label: 'Reply due', tone: 'neutral' }, action: { label: 'Open forum', to: '/courses/psy-512/forum' } },
    ],
    activity: [{ id: 'a1', text: 'Week 1 material drafted with KAI (not yet reviewed)', when: 'Yesterday', tone: 'info' }],
  },
  'psy-503': {
    kpis: [
      { value: '', label: 'Syllabus covered', meta: '' },
      { value: '0', label: 'Pending grading', meta: 'Nothing waiting' },
      { value: '68%', label: 'Class average', meta: '1 graded activity' },
      { value: '80%', label: 'Quiz participation', meta: 'Avg of open quizzes' },
    ],
    attention: [
      { id: 'forum', title: 'Sampling methods thread needs a reply', meta: '1 unanswered', badge: { label: 'Reply due', tone: 'neutral' }, action: { label: 'Open forum', to: '/courses/psy-503/forum' } },
    ],
    activity: [{ id: 'a1', text: '2 students attempted the sampling quiz', when: 'Yesterday', tone: 'info' }],
  },
  'psy-305l': {
    kpis: [
      { value: '', label: 'Syllabus covered', meta: '' },
      { value: '0', label: 'Pending grading', meta: 'No students enrolled yet' },
      { value: '—', label: 'Class average', meta: 'No marks yet' },
      { value: '—', label: 'Quiz participation', meta: 'No quizzes yet' },
    ],
    attention: [
      { id: 'mat', title: 'Upload Lab 1 material before enrolment closes', meta: 'Batch B · enrolment open', badge: { label: 'Set up', tone: 'info' }, action: { label: 'Prepare session', to: '/courses/psy-305l/create-resource' } },
    ],
    activity: [],
  },
};
