import type { BadgeTone } from '@/components/primitives';
import type { Assessment, Quiz, QuizQuestion } from '@/data/courseAssessments.sample';
import type { Course, RosterStudent } from '@/data/courses.sample';
import { assessmentTitle, formatDay } from './assessmentStore';

/**
 * SAMPLE attempt data for the Quiz tab (KAI LMS reference): who attempted, what they answered, the KAI auto-mark
 * against the key, results by student and the notification log. Deterministic per student and question, so every
 * screen shows the same figures. Not real records.
 */

const hash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return Math.abs(h);
};

export const initialsOf = (name: string) =>
  name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

export const isMcq = (q: QuizQuestion) => !!q.options?.length && q.correct !== undefined;
export const marksOf = (q: QuizQuestion) => q.marks ?? (isMcq(q) ? 1 : 2);
export const quizMax = (quiz: Quiz) => quiz.questions.reduce((n, q) => n + marksOf(q), 0);

export type Attempt = { student: RosterStudent; attempted: boolean; answers: Record<string, string>; auto: Record<string, number> };

/** Attempts for a quiz: the first `done` students on the roster attempted it; drafts and scheduled quizzes have none. */
export function attemptsOf(quiz: Quiz, course: Course): Attempt[] {
  if (quiz.status === 'draft' || quiz.status === 'scheduled') return [];
  const done = quiz.submissions?.done ?? course.roster.length;
  return course.roster.map((student, i) => {
    const attempted = i < done;
    const answers: Record<string, string> = {};
    const auto: Record<string, number> = {};
    if (attempted)
      quiz.questions.forEach((q) => {
        const h = hash(student.id + q.id);
        if (isMcq(q)) {
          const right = h % 10 < 7;
          const pick = right ? q.correct! : (q.correct! + 1 + (h % (q.options!.length - 1))) % q.options!.length;
          answers[q.id] = q.options![pick];
          auto[q.id] = right ? marksOf(q) : 0;
        } else {
          const level = h % 10 < 6 ? 0 : h % 10 < 9 ? 1 : 2;
          const model = q.answer.replace(/\.$/, '');
          answers[q.id] = level === 0 ? q.answer : level === 1 ? `${model.split(' ').slice(0, Math.max(4, Math.ceil(model.split(' ').length / 2))).join(' ')}…` : 'I think it depends on how much attention you pay to it.';
          auto[q.id] = level === 0 ? marksOf(q) : level === 1 ? Math.round(marksOf(q) * 0.5 * 2) / 2 : 0;
        }
      });
    return { student, attempted, answers, auto };
  });
}

/** Released or closed quizzes count the auto-mark as the confirmed mark; otherwise only marks the faculty entered. */
export function markFor(quiz: Quiz, a: Attempt, q: QuizQuestion, saved?: Record<string, Record<string, number>>) {
  const m = saved?.[a.student.id]?.[q.id];
  if (m !== undefined) return m;
  if (quiz.status === 'closed' || quiz.status === 'released') return a.auto[q.id];
  return undefined;
}

export type ResultRow = { student: RosterStudent; objective: number | null; descriptive: number | null; total: number | null; outcome: 'Pass' | 'Needs support' | 'Absent' };

export function resultsOf(quiz: Quiz, course: Course, saved?: Record<string, Record<string, number>>) {
  const max = quizMax(quiz);
  const objMax = quiz.questions.filter(isMcq).reduce((n, q) => n + marksOf(q), 0);
  const rows: ResultRow[] = attemptsOf(quiz, course).map((a) => {
    if (!a.attempted) return { student: a.student, objective: null, descriptive: null, total: null, outcome: 'Absent' };
    let objective = 0;
    let descriptive = 0;
    quiz.questions.forEach((q) => {
      const m = markFor(quiz, a, q, saved) ?? a.auto[q.id] ?? 0;
      if (isMcq(q)) objective += m;
      else descriptive += m;
    });
    const total = objective + descriptive;
    return { student: a.student, objective, descriptive, total, outcome: total >= max / 2 ? 'Pass' : 'Needs support' };
  });
  rows.sort((x, y) => (y.total ?? -1) - (x.total ?? -1));
  return { rows, max, objMax, descMax: max - objMax };
}

/** Quiz row status and its second line, as in the reference ("Closed · Awaiting evaluation"). */
export function quizStage(q: Quiz): { label: string; tone: BadgeTone; sub: string; subTone: BadgeTone } {
  switch (q.status) {
    case 'draft':
      return { label: q.createdWithKai ? 'Draft · created with KAI' : 'Draft', tone: q.createdWithKai ? 'ai' : 'warning', sub: 'Not published', subTone: 'info' };
    case 'scheduled':
      return { label: 'Scheduled', tone: 'info', sub: 'Not started', subTone: 'neutral' };
    case 'open':
      return { label: 'Open now', tone: 'success', sub: 'Attempts in progress', subTone: 'warning' };
    case 'evaluating':
      return { label: 'Closed', tone: 'neutral', sub: 'Awaiting evaluation', subTone: 'success' };
    default:
      return { label: 'Closed', tone: 'neutral', sub: 'Results released', subTone: 'success' };
  }
}

const short = (iso: string) => formatDay(iso).split(' ').slice(1).join(' ');

/** Availability column: "Closes 5 Dec, 23:59" · "Opens 3 Dec, 10:00" · "Closed 13 Nov" · "Not published" */
export function availabilityOf(a: Assessment) {
  if (a.status === 'draft') return 'Not published';
  if (a.kind === 'assignment') return a.status === 'open' || a.status === 'scheduled' ? `Due ${short(a.due.date)}, ${a.due.time}` : `Closed ${short(a.due.date)}`;
  if (a.status === 'scheduled') return `Opens ${short(a.opens.date)}, ${a.opens.time}`;
  if (a.status === 'open') return a.closes ? `Closes ${short(a.closes)}, 23:59` : 'Open now';
  return `Closed ${short(a.closes ?? a.opens.date)}`;
}

/** Days from the prototype's today (Tue 24 Nov 2026) to an ISO date */
export function daysUntil(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  return Math.round((new Date(y, m - 1, d).getTime() - new Date(2026, 10, 24).getTime()) / 86400000);
}

/** ISO date moved by n days */
export function shiftDays(iso: string, n: number) {
  const [y, m, d] = iso.split('-').map(Number);
  const t = new Date(y, m - 1, d + n);
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
}

/* ── Notification log ── */

export type NotificationRow = {
  id: string;
  when: string;
  title: string;
  to: string;
  sent: number;
  delivered: number;
  opened: number;
  acted: string;
  failed: number;
  verb: 'Attempted' | 'Submitted';
  students: { name: string; app: string; email: string; opened: boolean; acted: boolean }[];
};

/** One row per message students were sent about a quiz or an assignment. Drafts and scheduled items send nothing yet. */
export function notificationRows(items: Assessment[], course: Course, submitted: (a: Assessment) => number): NotificationRow[] {
  const n = course.roster.length;
  const section = course.roster.length ? `Section A (${n})` : 'Section A (0)';
  return items
    .filter((a) => a.status !== 'draft' && a.status !== 'scheduled')
    .map((a) => {
      const quiz = a.kind === 'quiz';
      const title = assessmentTitle(a);
      const verb = quiz ? 'Attempted' : 'Submitted';
      const message = quiz
        ? a.status === 'open'
          ? `${title} is open`
          : a.status === 'evaluating'
            ? `${title}: results pending`
            : `${title}: results released`
        : `${title} published`;
      const when = quiz ? `${formatDay(a.status === 'open' ? a.opens.date : a.closes ?? a.opens.date)}, ${a.opens.time}` : `${formatDay(shiftDays(a.due.date, -14))}, 18:30`;
      const acted = submitted(a);
      const bounce = !quiz ? course.roster.findIndex((s) => s.id === 'psy23-045') : -1;
      const students = course.roster.map((s, i) => {
        const h = hash(s.id + a.id);
        const failed = i === bounce;
        return { name: s.name, app: 'Delivered', email: failed ? 'Bounced · mailbox full' : 'Delivered', opened: !failed && h % 5 !== 0, acted: i < acted };
      });
      const failed = students.filter((s) => s.email !== 'Delivered').length;
      return {
        id: a.id,
        when,
        title: message,
        to: section,
        sent: n,
        delivered: n - failed,
        opened: students.filter((s) => s.opened).length,
        acted: `${acted} ${quiz ? 'attempted' : 'submitted'}`,
        failed,
        verb,
        students,
      };
    });
}
