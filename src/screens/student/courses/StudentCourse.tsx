import { useCallback, useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { EmptyState, Toast } from '@/components/controls';
import { useKaiLauncher } from '@/layout/KaiContext';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { useKaiParam } from '@/layout/kaiActions';
import { findStudentCourse } from '@/data/student/courses.sample';
import { sessionsFor, threadsFor } from '@/data/student/learn.sample';
import { assignmentsFor, h5pFor, quizzesFor, scormFor } from '@/data/student/lms.sample';
import { FlashcardsBuilder, PracticeQuizBuilder, SummaryBuilder, type KitItem } from '@/screens/student/kai/StudentBuilders';
import { CourseTutor } from '@/screens/student/learn/CourseTutor';
import { CourseGrades, gradesFor } from '@/screens/student/learn/CourseGrades';
import { CourseForum } from '@/screens/student/learn/CourseForum';
import { CourseHome } from './tabs/CourseHome';
import { MyLearning } from './tabs/MyLearning';
import { CourseResources } from './tabs/CourseResources';
import { CourseQuiz } from './tabs/CourseQuiz';
import { CourseAssignments } from './tabs/CourseAssignments';
import { CourseInsights } from './tabs/CourseInsights';
import { StudentCourseShell } from './StudentCourseShell';
import { useLearn } from '@/screens/student/learn/store';

/** Course workspace tabs, in the reference LMS order. */
export type CourseTab = 'home' | 'learning' | 'resources' | 'quiz' | 'assignment' | 'forum' | 'grades' | 'insights';
const TABS: CourseTab[] = ['home', 'learning', 'resources', 'quiz', 'assignment', 'forum', 'grades', 'insights'];
/** Old `?tab=` values (Home cards, notifications, KAI answers, study plan tasks) → new tabs. */
const LEGACY: Record<string, CourseTab> = { overview: 'home', sessions: 'learning', materials: 'resources', assignments: 'assignment', discussion: 'forum', practice: 'quiz', ask: 'home' };
export const resolveTab = (raw: string | null): CourseTab => (raw && (TABS as string[]).includes(raw) ? (raw as CourseTab) : raw ? LEGACY[raw] ?? 'home' : 'home');

export type BuilderKind = 'quiz' | 'cards' | 'summary';
export type CourseCtx = {
  setTab: (t: CourseTab, extra?: Record<string, string>) => void;
  openTutor: (prefill?: string) => void;
  openBuilder: (b: BuilderKind) => void;
  toast: (msg: string, undo?: () => void) => void;
  kit: KitItem[];
};

/** Course workspace: Course home · My Learning · Resources · Quiz · Assignment · Discussion Forum · Grades · AI Insights. `?tab=` picks the tab. */
export function StudentCourse() {
  const { courseId } = useParams();
  const c = findStudentCourse(courseId);
  const [params, setParams] = useSearchParams();
  const rawTab = params.get('tab');
  const tab = resolveTab(rawTab);
  usePageBreadcrumb(`Learn / ${c?.code ?? 'Course'}`);
  useKaiLauncher({ context: `About ${c?.title ?? 'this course'}`, suggestions: c ? [c.prompts[0], c.prompts[1]] : ['What’s new this week?', 'What’s coming up?'] });

  const [toast, setToast] = useState<{ msg: string; undo?: () => void } | null>(null);
  const [builder, setBuilder] = useState<BuilderKind | null>(null);
  const [tutor, setTutor] = useState<{ open: boolean; prefill?: string }>({ open: false });
  const threadsExtra = useLearn((st) => st.threads);
  const [extraKit, setExtraKit] = useState<Record<string, KitItem[]>>({});
  useKaiParam('quiz', () => setBuilder('quiz'));
  useKaiParam('cards', () => setBuilder('cards'));
  useKaiParam('summary', () => setBuilder('summary'));

  const setTab = useCallback(
    (t: CourseTab, extra?: Record<string, string>) => setParams(t === 'home' && !extra ? {} : { ...(t === 'home' ? {} : { tab: t }), ...extra }, { replace: true }),
    [setParams],
  );
  // Legacy links: rewrite the URL to the new tab id; ?tab=ask opens the course tutor, ?tab=practice opens My KAI Practice.
  useEffect(() => {
    if (!rawTab || (TABS as string[]).includes(rawTab)) return;
    if (rawTab === 'ask') setTutor({ open: true });
    const next = new URLSearchParams(params);
    if (rawTab === 'practice') next.set('view', 'practice');
    if (LEGACY[rawTab] === 'home' || !LEGACY[rawTab]) next.delete('tab');
    else next.set('tab', LEGACY[rawTab]);
    setParams(next, { replace: true });
  }, [rawTab, params, setParams]);
  const consumeForum = useCallback(() => setParams({ tab: 'forum' }, { replace: true }), [setParams]);
  const closeToast = useCallback(() => setToast(null), []);

  if (!c) return <EmptyState icon="book" title="Course not found" body="This course isn’t in your list this term." action={<Button size="sm" to="/student/courses">Back to My Courses</Button>} />;

  const kit = [...c.studyKit, ...(extraKit[c.id] ?? [])];
  const saveToKit = (item: KitItem) => {
    setExtraKit((k) => ({ ...k, [c.id]: [...(k[c.id] ?? []), item] }));
    setToast({ msg: `Saved to your study kit · ${item.title}`, undo: () => setExtraKit((k) => ({ ...k, [c.id]: (k[c.id] ?? []).filter((x) => x !== item) })) });
  };
  const ctx: CourseCtx = {
    setTab,
    openTutor: (prefill) => setTutor({ open: true, prefill }),
    openBuilder: setBuilder,
    toast: (msg, undo) => setToast({ msg, undo }),
    kit,
  };
  const resourcesN = c.materials.length + h5pFor(c).length + scormFor(c).length;

  const extraThreads = threadsExtra.filter((x) => x.courseId === c.id).length;

  return (
    <StudentCourseShell
      course={c}
      tab={tab}
      onTutor={() => setTutor({ open: true })}
      kai={(() => {
        // One task-named KAI button per tab, top right of the course header (same as the faculty course tabs).
        // Each opens a KAI flow that asks its questions first: the course tutor chat or a builder.
        const next = c.assignments.find((a) => a.state === 'open');
        const map: Record<CourseTab, { label: string; run: () => void }> = {
          home: { label: 'Plan my week in this course with KAI', run: () => ctx.openTutor(`What should I focus on in ${c.code} this week, and when should I do it?`) },
          learning: { label: 'Catch up on lectures with KAI', run: () => ctx.openTutor('What did I miss in my recent lectures, and what should I watch next?') },
          resources: { label: 'Summarise with KAI', run: () => ctx.openBuilder('summary') },
          quiz: { label: 'Practise with KAI', run: () => ctx.openBuilder('quiz') },
          assignment: { label: 'Plan my assignment with KAI', run: () => ctx.openTutor(next ? `Help me plan “${next.title}” (${next.meta}): break it into steps with dates.` : `Help me plan my next ${c.code} assignment.`) },
          forum: { label: 'Write a question with KAI', run: () => ctx.openTutor('Help me write a clear forum question about ') },
          grades: { label: 'Understand my grades with KAI', run: () => ctx.openTutor(`Explain my marks in ${c.title} so far, and what would raise my grade the most.`) },
          insights: { label: 'Fix my weak topics with KAI', run: () => ctx.openTutor(`Which ${c.code} topics am I weakest on, and what should I do about each before the next quiz?`) },
        };
        return map[tab];
      })()}
      counts={{
        learning: sessionsFor(c.id).length,
        resources: resourcesN,
        quiz: quizzesFor(c).length,
        assignment: assignmentsFor(c).length,
        forum: threadsFor(c.id).length + extraThreads,
        grades: gradesFor(c).length,
      }}
    >
      {tab === 'home' && <CourseHome course={c} ctx={ctx} />}
      {tab === 'learning' && <MyLearning course={c} />}
      {tab === 'resources' && <CourseResources course={c} ctx={ctx} view={params.get('view')} />}
      {tab === 'quiz' && <CourseQuiz course={c} ctx={ctx} view={params.get('view')} />}
      {tab === 'assignment' && <CourseAssignments course={c} />}
      {tab === 'forum' && <CourseForum course={c} ask={params.get('ask')} threadId={params.get('thread')} onConsumed={consumeForum} />}
      {tab === 'grades' && <CourseGrades course={c} />}
      {tab === 'insights' && <CourseInsights course={c} ctx={ctx} />}

      <CourseTutor course={c} open={tutor.open} prefill={tutor.prefill} onClose={() => setTutor({ open: false })} />
      <PracticeQuizBuilder course={c} open={builder === 'quiz'} onClose={() => setBuilder(null)} onSave={saveToKit} />
      <FlashcardsBuilder course={c} open={builder === 'cards'} onClose={() => setBuilder(null)} onSave={saveToKit} />
      <SummaryBuilder course={c} open={builder === 'summary'} onClose={() => setBuilder(null)} onSave={saveToKit} />
      {toast && (
        <Toast
          tone={toast.undo ? 'success' : undefined}
          message={toast.msg}
          action={toast.undo ? { label: 'Undo', onClick: () => { toast.undo?.(); setToast(null); } } : undefined}
          onClose={closeToast}
        />
      )}
    </StudentCourseShell>
  );
}
