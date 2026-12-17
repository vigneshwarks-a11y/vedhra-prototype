import { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { IconName } from '@/components/Icon';
import { examPapers } from '@/data/student/exams.sample';
import { isStudentPath } from './studentNav';

/**
 * “What KAI can do here”: the guided builders offered first in the Ask KAI window, per page.
 * Each action goes to the page that owns the builder with `?kai=<id>`; that page opens it (useKaiParam).
 * Raise a request is added by the panel as the last option on every page.
 */
export type KaiAction = { id: string; label: string; hint: string; icon: IconName; to: string };

const FACULTY_DEFAULT_COURSE = 'psy-301';
const STUDENT_DEFAULT_COURSE = 'cs-601';

const facultyCourse = (c: string): KaiAction[] => [
  { id: 'resource', label: 'Create slides, notes or a narrated video', hint: 'Also PDF handouts and summaries, from your files', icon: 'video', to: `/courses/${c}/create-resource` },
  { id: 'plan', label: 'Plan Course with KAI', hint: 'Whole-term session plan from the syllabus, timetable and exam dates', icon: 'calendar', to: `/courses/${c}/plan-course` },
  { id: 'quiz', label: 'Generate a quiz', hint: 'You pick lessons, question types and difficulty', icon: 'quiz', to: `/courses/${c}/quiz?kai=quiz` },
  { id: 'assignment', label: 'Create an assignment with rubric', hint: 'Brief, outcomes and marking rubric', icon: 'task', to: `/courses/${c}/assignment?kai=assignment` },
  { id: 'internal', label: 'Draft an internal exam paper', hint: 'Sections, marks and outcome coverage checked', icon: 'exam', to: '/exams/papers?kai=paper' },
];
const facultyPaper: KaiAction = { id: 'paper', label: 'Build an end-sem question paper', hint: 'Blueprint by unit, marks and Bloom level', icon: 'exam', to: '/exams/papers?kai=paper' };

const facultyTimetable: KaiAction = { id: 'timetable', label: 'Create the exam timetable with KAI', hint: 'Scope, last cycle’s rules, your rules; conflicts checked before any draft', icon: 'calendar', to: '/exams/timetable/new' };

/** Study planning with KAI: offered on every student page that lists KAI actions. */
const studentStudyPlan: KaiAction = { id: 'studyplan', label: 'Plan my study with KAI', hint: 'Goal, courses, topics and your free time; tasks go into My Study Plan', icon: 'calendar', to: '/student/study-plan/new' };

const paperFor = (courseId: string) => examPapers.find((p) => p.code.toLowerCase() === courseId.toLowerCase() && p.type !== 'Lab exam')?.id ?? 'ds';
const studentCourse = (c: string): KaiAction[] => [
  { id: 'quiz', label: 'Make a practice quiz', hint: 'Units, difficulty and feedback your way', icon: 'quiz', to: `/student/courses/${c}?kai=quiz` },
  { id: 'cards', label: 'Make flashcards', hint: 'Flip, then review the ones you missed', icon: 'layers', to: `/student/courses/${c}?kai=cards` },
  { id: 'summary', label: 'Summarise a unit on one page', hint: 'With page sources from your material', icon: 'file', to: `/student/courses/${c}?kai=summary` },
  { id: 'paper', label: 'Make a practice paper', hint: 'Same format and timing as the real paper', icon: 'exam', to: `/student/exams?view=prepare&paper=${paperFor(c)}&kai=paper` },
];

export function kaiActionsFor(pathname: string): KaiAction[] {
  if (isStudentPath(pathname)) {
    const m = pathname.match(/^\/student\/courses\/([^/]+)/);
    if (m) return [...studentCourse(m[1]), studentStudyPlan];
    if (pathname.startsWith('/student/study-plan') || pathname.startsWith('/student/timetable') || pathname.startsWith('/student/progress')) return [studentStudyPlan];
    if (pathname.startsWith('/student/startups'))
      return [{ id: 'startup', label: 'Plan my startup with KAI', hint: 'Turns your idea into a plan with alumni founders to meet and campus support', icon: 'idea', to: '/student/startups/new' }];
    if (/^\/student\/(career|internships|placements)/.test(pathname)) {
      const base = pathname.startsWith('/student/internships') ? '/student/internships' : pathname.startsWith('/student/placements') ? '/student/placements' : '/student/career';
      return [
        { id: 'tailor', label: 'Tailor my résumé to a job', hint: 'Paste a company’s job description; KAI shows what to add or change', icon: 'file', to: `${base}?kai=tailor` },
        { id: 'resume', label: 'Improve my résumé', hint: 'Impact, numbers and action verbs, from your verified record', icon: 'edit', to: '/student/career?view=resume' },
        { id: 'startup', label: 'Plan my startup with KAI', hint: 'Alumni founders to meet and campus support for your idea', icon: 'idea', to: '/student/startups/new' },
        ...(base === '/student/placements'
          ? [
              { id: 'profile', label: 'Summarise my profile', hint: '2 or 3 lines from your verified record; you edit before saving', icon: 'file', to: '/student/placements?kai=profile' } as KaiAction,
              { id: 'compare', label: 'Compare my offers', hint: 'Side by side with the tier rule. KAI won’t pick for you', icon: 'layers', to: '/student/placements?tab=offers&kai=compare' } as KaiAction,
              { id: 'proof', label: 'Submit an internship proof', hint: '5 steps; checks the duration against the requirement', icon: 'upload', to: '/student/placements/proofs/new' } as KaiAction,
            ]
          : []),
      ];
    }
    if (pathname === '/student' || pathname.startsWith('/student/courses') || pathname.startsWith('/student/exams') || pathname.startsWith('/student/results'))
      return [studentStudyPlan, ...studentCourse(STUDENT_DEFAULT_COURSE)];
    return [studentStudyPlan];
  }
  const m = pathname.match(/^\/courses\/([^/]+)/);
  if (m) {
    // Already in a quiz or assignment: KAI works on that one instead of starting a new one
    const here = pathname.match(/\/assessments\/(quiz|assignment)\/[^/]+$/)?.[1];
    return facultyCourse(m[1]).map((a) => (a.id === here ? { ...a, label: here === 'quiz' ? 'Generate questions for this quiz' : 'Draft this assignment and rubric', to: `${pathname}?kai=${here}` } : a));
  }
  if (pathname === '/' || pathname === '/courses') return [...facultyCourse(FACULTY_DEFAULT_COURSE), facultyPaper];
  if (pathname.startsWith('/question-bank'))
    return [
      { id: 'qbgen', label: 'Generate questions with KAI', hint: 'By unit, CO, Bloom level and difficulty', icon: 'sparkles', to: '/question-bank/psy-301?kai=generate' },
      { id: 'qbimport', label: 'Import an old paper', hint: 'KAI splits it into tagged questions', icon: 'upload', to: '/question-bank/psy-301?kai=import' },
    ];
  if (pathname.startsWith('/exams')) return [facultyTimetable, facultyPaper, facultyCourse(FACULTY_DEFAULT_COURSE)[4]];
  if (pathname.startsWith('/internal-exam')) return [facultyCourse(FACULTY_DEFAULT_COURSE)[4], facultyPaper];
  return [];
}

/** Opens a page’s builder when the URL carries `?kai=<id>` (from Ask KAI), then clears the param. */
export function useKaiParam(id: string, open: () => void) {
  const [params, setParams] = useSearchParams();
  const hit = params.get('kai') === id;
  useEffect(() => {
    if (!hit) return;
    setParams(
      (p) => {
        const n = new URLSearchParams(p);
        n.delete('kai');
        return n;
      },
      { replace: true },
    );
    open(); // after clearing, so a builder page that navigates elsewhere wins
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hit]);
}
