import type { StudentCourse } from '@/data/student/courses.sample';
import { runningTotal, sessionsFor } from '@/data/student/learn.sample';
import { assignmentsFor, daysUntil, isoFromLabel, quizzesFor, type CourseAssignment, type OfficialQuiz } from '@/data/student/lms.sample';
import { gradesFor } from '@/screens/student/learn/CourseGrades';
import type { AsgDraft, Attempt } from './lmsStore';

export type DueItem = { key: string; kind: 'Quiz' | 'Assignment' | 'Exam' | 'Lab'; title: string; meta: string; iso: string; action?: { label: string; to: string; primary?: boolean } };

const base = (c: StudentCourse) => `/student/courses/${c.id}`;
export const quizKey = (c: StudentCourse, q: OfficialQuiz) => `${c.id}:${q.id}`;
export const asgKey = (c: StudentCourse, a: CourseAssignment) => `${c.id}:${a.id}`;

/** A session counts as completed when marked in this browser; plan-only sessions of other courses use their sample status. */
export const sessionDone = (courseId: string, x: { id: string; status: string }, completed: Record<string, boolean>) => !!completed[`${courseId}:${x.id}`] || (courseId !== 'cs-601' && x.status === 'done');

/** Live quiz state: the stored attempt overrides the sample state. */
export function quizState(c: StudentCourse, q: OfficialQuiz, attempts: Record<string, Attempt>): OfficialQuiz['state'] {
  const a = attempts[quizKey(c, q)];
  if (q.state === 'open' && a?.submittedAt) return 'submitted';
  return q.state;
}
export function asgSubmitted(c: StudentCourse, a: CourseAssignment, drafts: Record<string, AsgDraft>) {
  return a.state !== 'pending' && a.state !== 'upcoming' ? true : !!drafts[asgKey(c, a)]?.submittedAt;
}

/** Everything a course home / My progress row needs, from sample data plus this browser's state. */
export function courseSummary(c: StudentCourse, completed: Record<string, boolean>, attempts: Record<string, Attempt>, drafts: Record<string, AsgDraft>) {
  const sessions = sessionsFor(c.id);
  const done = sessions.filter((x) => sessionDone(c.id, x, completed)).length;
  const grades = gradesFor(c);
  const released = grades.filter((g) => g.status === 'released');
  const { pct, assessed } = runningTotal(grades);
  const quizzes = quizzesFor(c);
  const asgs = assignmentsFor(c);

  const dueNext: DueItem[] = [
    ...asgs
      .filter((a) => a.state === 'pending' && !asgSubmitted(c, a, drafts))
      .map<DueItem>((a) => ({ key: `a-${a.id}`, kind: 'Assignment', title: a.title, meta: `${c.code} · Due ${a.due} · Not submitted`, iso: a.dueIso, action: { label: 'Open', to: `${base(c)}/assignments/${a.id}`, primary: true } })),
    ...quizzes
      .filter((q) => quizState(c, q, attempts) === 'open')
      .map<DueItem>((q) => ({ key: `q-${q.id}`, kind: 'Quiz', title: q.title, meta: `${c.code} · Due ${q.closes ?? q.availability} · Not attempted`, iso: isoFromLabel(q.closes ?? '') ?? '2026-12-06', action: { label: 'Start', to: `${base(c)}/quizzes/${q.id}/attempt`, primary: true } })),
  ].sort((a, b) => a.iso.localeCompare(b.iso));

  const comingUp: DueItem[] = [
    ...quizzes.filter((q) => q.state === 'upcoming').map<DueItem>((q) => ({ key: `q-${q.id}`, kind: 'Quiz', title: q.title, meta: `${c.code} · ${q.availability} · ${q.weight}`, iso: isoFromLabel(q.availability) ?? '2026-12-03' })),
    ...asgs.filter((a) => a.state === 'upcoming').map<DueItem>((a) => ({ key: `a-${a.id}`, kind: 'Assignment', title: a.title, meta: `${c.code} · Due ${a.due} · Not open yet`, iso: a.dueIso, action: { label: 'Open', to: `${base(c)}/assignments/${a.id}` } })),
    ...grades.filter((g) => g.type === 'Exam' && g.status === 'upcoming').map<DueItem>((g) => ({ key: `g-${g.id}`, kind: 'Exam', title: g.title, meta: `${c.code} · ${g.due} · ${g.weight}%`, iso: isoFromLabel(g.due) ?? '2027-01-01' })),
  ].sort((a, b) => a.iso.localeCompare(b.iso));

  const marksReleased: DueItem[] = [
    ...quizzes.filter((q) => q.state === 'released').map<DueItem>((q) => ({ key: `q-${q.id}`, kind: 'Quiz', title: q.title, meta: `${c.code} · ${q.availability} · Your score ${q.score}%`, iso: '', action: q.reviewId ? { label: 'Review', to: `${base(c)}/quizzes/${q.reviewId}` } : undefined })),
    ...asgs.filter((a) => a.state === 'released').map<DueItem>((a) => ({ key: `a-${a.id}`, kind: 'Assignment', title: a.title, meta: `${c.code} · Released · ${a.mark}`, iso: '', action: { label: 'Open', to: `${base(c)}/assignments/${a.id}` } })),
  ];

  const dueThisWeek = dueNext.filter((d) => daysUntil(d.iso) >= 0 && daysUntil(d.iso) <= 7).length;
  return { sessions, done, learningPct: sessions.length ? Math.round((done / sessions.length) * 100) : 0, grades, released, runningPct: pct, assessed, dueNext, comingUp, marksReleased, dueThisWeek, next: dueNext[0] ?? comingUp[0] };
}
