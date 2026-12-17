import { useMemo, useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { KaiNote } from '@/components/composites';
import { Dialog, EmptyState, Toast } from '@/components/controls';
import { Icon } from '@/components/Icon';
import { Badge, type BadgeTone } from '@/components/primitives';
import t from '@/components/table.module.css';
import { useKaiLauncher } from '@/layout/KaiContext';
import type { Assessment } from '@/data/courseAssessments.sample';
import type { Course } from '@/data/courses.sample';
import {
  assessmentTitle,
  assignmentPath,
  createAssignment,
  createQuiz,
  editorPath,
  evaluatePath,
  formatDay,
  quizPath,
  removeAssessment,
  restoreAssessment,
  updateAssessment,
  useCourseAssessments,
  type SubmissionState,
} from './assessmentStore';
import { CourseNotFound, CourseShell, findCourse } from './CourseShell';
import { WorkspaceMenu, type WorkspaceMenuItem } from './WorkspaceMenu';
import { AssignmentDetail, NotificationLog, QuizResults } from './AssessmentPanels';
import { quizStage, resultsOf } from './quizAttempts';
import p from './AssessmentPanels.module.css';
import s from './CourseAssessments.module.css';
import l from './lms.module.css';

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');
import { useKaiParam } from '@/layout/kaiActions';
import { CreateQuizKai } from './kaiBuilders/QuizChat';
import { CreateAssignmentKai } from './kaiBuilders/AssignmentChat';

type Kind = Assessment['kind'];
type Filter = 'all' | 'pending' | 'completed' | 'upcoming';

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'pending', label: 'Pending' },
  { id: 'completed', label: 'Completed' },
  { id: 'upcoming', label: 'Upcoming' },
];
/** As in the KAI LMS reference: Pending = open or being graded · Completed = closed or released · Upcoming = draft or scheduled. */
const bucket = (a: Assessment): Filter =>
  a.status === 'closed' || a.status === 'released' ? 'completed' : a.status === 'draft' || a.status === 'scheduled' ? 'upcoming' : 'pending';
const PAGE = 6;

/**
 * Quiz tab (`/courses/:courseId/quiz`) and Assignment tab (`/courses/:courseId/assignment`), following the KAI LMS
 * faculty portal: a header with CO attainment · Question banks · ✦ Create … with KAI · Create manually, All /
 * Pending / Completed pills, and one card per quiz or assignment with its status, counts and actions. Quizzes show
 * how they were made; assignments open Grade submissions (Evaluate with KAI) and the Plagiarism report (similarity
 * check, advisory). Drafts stay private until the faculty approves and publishes them.
 */
export function CourseQuizzes() {
  const course = findCourse(useParams().courseId);
  if (!course) return <CourseNotFound />;
  return <AssessmentList key={course.id} course={course} kind="quiz" />;
}

export function CourseAssignments() {
  const course = findCourse(useParams().courseId);
  if (!course) return <CourseNotFound />;
  return <AssessmentList key={course.id} course={course} kind="assignment" />;
}

/** Older route (/assessments) is a redirect now; kept for imports. */
export const CourseAssessments = CourseQuizzes;

function AssessmentList({ course, kind }: { course: Course; kind: Kind }) {
  const navigate = useNavigate();
  const { items: all, submissions } = useCourseAssessments(course.id);
  const items = all.filter((i) => i.kind === kind);
  const isQuiz = kind === 'quiz';
  const nouns = isQuiz ? 'quizzes' : 'assignments';
  const [filter, setFilter] = useState<Filter>('all');
  const [sortDir, setSortDir] = useState<'asc' | 'desc' | null>(null);
  const [toast, setToast] = useState<{ message: string; undo?: () => void } | null>(null);
  // “Create … with KAI”: the guided chat (`?kai=create`); `?form=1` reopens the form version
  const [params] = useSearchParams();
  const [wizard, setWizard] = useState(() => params.get('form') === '1');
  const [logOpen, setLogOpen] = useState(false);
  const [page, setPage] = useState(0);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Assessment | null>(null);
  const { quizMarks } = useCourseAssessments(course.id);

  useKaiLauncher({
    context: `About ${course.title} ${nouns}`,
    suggestions: isQuiz ? ['Which quiz drafts still need my review?', 'Who has not attempted Quiz 2?'] : ['Who has not submitted Assignment 1?', 'Which submissions are flagged?'],
  });

  const rows = useMemo(() => {
    const list = items.filter((i) => filter === 'all' || bucket(i) === filter);
    if (!sortDir) return list;
    return [...list].sort((a, b) => (dateOf(a) < dateOf(b) ? -1 : 1) * (sortDir === 'asc' ? 1 : -1));
  }, [items, filter, sortDir]);

  const drafts = items.filter((i) => i.status === 'draft' && i.createdWithKai);
  const [coOpen, setCoOpen] = useState(false);

  // Create … with KAI opens the 3-step wizard (Requirements → Generate and review → Save); nothing is created until Save.
  useKaiParam('quiz', () => isQuiz && navigate(quizPath(course.id, createQuiz(course.id, course.title, true)) + '?kai=quiz', { replace: true }));
  useKaiParam('assignment', () => !isQuiz && navigate(assignmentPath(course.id, createAssignment(course.id)) + '?kai=assignment', { replace: true }));
  useKaiParam('create', () => setWizard(true));

  /** Create manually: an empty draft written by the faculty (no KAI), opened in the editor. */
  const createManually = () => {
    if (isQuiz) {
      const id = createQuiz(course.id, course.title, true);
      updateAssessment(course.id, id, { createdWithKai: false, drafting: false, topic: 'New quiz', sources: [] });
      navigate(quizPath(course.id, id));
    } else {
      const id = createAssignment(course.id);
      updateAssessment(course.id, id, { createdWithKai: false, drafting: false, topic: 'New assignment' });
      navigate(assignmentPath(course.id, id));
    }
  };

  const deleteDraft = (a: Assessment) => {
    const index = all.findIndex((i) => i.id === a.id);
    removeAssessment(course.id, a.id);
    setToast({ message: `${assessmentTitle(a)} deleted`, undo: () => restoreAssessment(course.id, a, index) });
  };

  const count = (f: Filter) => items.filter((i) => f === 'all' || bucket(i) === f).length;
  const total = course.roster.length;
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const pageNo = Math.min(page, pages - 1);
  const shown = rows.slice(pageNo * PAGE, pageNo * PAGE + PAGE);
  const submittedOf = (a: Assessment) => (a.kind === 'quiz' ? (a.status === 'draft' || a.status === 'scheduled' ? 0 : a.submissions?.done ?? total) : submissions[a.id]?.length ?? a.submissions?.done ?? 0);

  const exportResults = (q: Assessment) => {
    if (q.kind !== 'quiz') return;
    const { rows: rs, max } = resultsOf(q, course, quizMarks?.[q.id]);
    const csv = [['Student', 'Roll', 'Total', 'Out of', 'Outcome'], ...rs.map((r) => [r.student.name, r.student.roll, r.total ?? '', max, r.outcome])]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const el = document.createElement('a');
    el.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    el.download = `${course.code}-${q.label.replace(/\s+/g, '-').toLowerCase()}-results.csv`;
    el.click();
    URL.revokeObjectURL(el.href);
    setToast({ message: 'Results exported as CSV (sample data)' });
  };

  return (
    <CourseShell course={course} tab={kind} crumb={isQuiz ? 'Quiz' : 'Assignment'}>
      <section className={l.listCard} aria-labelledby="assess-title">
        <div className={s.head}>
          <div className={l.listHeadText}>
            <h2 id="assess-title" className="heading-md text-primary">
              {isQuiz ? 'Quizzes' : 'Assignments'}
            </h2>
          </div>
          <div className={l.listHeadActions}>
            <Button size="sm" icon="bell" onClick={() => setLogOpen(true)}>
              Notification log
            </Button>
            {isQuiz && (
              <>
                <Button size="sm" icon={null} onClick={() => setCoOpen(true)}>
                  CO attainment
                </Button>
                <Button size="sm" icon={null} to="/question-bank">
                  Question banks
                </Button>
              </>
            )}
            <Button size="sm" variant="ai" onClick={() => setWizard(true)}>
              {isQuiz ? 'Create Quiz with KAI' : 'Create Assignment with KAI'}
            </Button>
            <Button size="sm" variant="primary" icon="plus" onClick={createManually}>
              {isQuiz ? 'Create manually' : 'New assignment'}
            </Button>
          </div>
        </div>

        <div className={s.toolbar}>
          <div className={s.pills} role="group" aria-label={`Filter ${nouns}`}>
            {FILTERS.map((f) => (
              <button key={f.id} type="button" className={cx('label-md', s.pill, s.pillSm, filter === f.id && s.pillOn)} aria-pressed={filter === f.id} onClick={() => (setFilter(f.id), setPage(0))}>
                {f.label} <span className={cx('label-sm tabular', s.pillCount)}>{count(f.id)}</span>
              </button>
            ))}
          </div>
          <span className={l.spacer} />
          <button type="button" className={cx('label-sm', s.sortButton)} onClick={() => setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))}>
            {isQuiz ? 'Sort by opening date' : 'Sort by due date'}
            {sortDir ? (sortDir === 'asc' ? ' · earliest first' : ' · latest first') : ''}
            <Icon name={sortDir === 'desc' ? 'chevron-up' : 'chevron-down'} size={12} />
          </button>
        </div>

        {drafts.length > 0 && (filter === 'all' || filter === 'upcoming') && (
          <div className={s.note}>
            <KaiNote source={`Create ${isQuiz ? 'Quiz' : 'Assignment'} with KAI · drafts only`}>
              {drafts.length} {drafts.length === 1 ? 'draft' : 'drafts'} to review
            </KaiNote>
          </div>
        )}

        {rows.length === 0 ? (
          <div className={s.emptyWrap}>
            <EmptyState
              icon={isQuiz ? 'quiz' : 'task'}
              title={items.length === 0 ? `No ${nouns} yet` : `No ${FILTERS.find((f) => f.id === filter)!.label.toLowerCase()} ${nouns}`}
              body={items.length === 0 ? 'Create one with KAI or manually. Drafts stay private until you approve and publish them.' : 'Switch to All to see every one.'}
              action={items.length === 0 ? undefined : <Button onClick={() => setFilter('all')}>Show all</Button>}
            />
          </div>
        ) : (
          <>
            <ul className={s.cards}>
              {shown.map((a) => {
                const subs = submissions[a.id];
                const isOpen = expanded === a.id;
                const toggle = () => setExpanded(isOpen ? null : a.id);
                const evalTo = a.kind === 'quiz' ? `${quizPath(course.id, a.id)}?view=evaluate` : `${evaluatePath(course.id, a.id)}?flow=evaluate`;
                const menu: WorkspaceMenuItem[] =
                  a.kind === 'quiz'
                    ? [
                        { label: 'Evaluate', icon: 'check', disabled: a.status === 'draft' || a.status === 'scheduled', hint: a.status === 'draft' || a.status === 'scheduled' ? 'No attempts yet' : undefined, to: evalTo },
                        { label: 'Results', icon: 'chart', disabled: a.status === 'draft' || a.status === 'scheduled', hint: a.status === 'draft' || a.status === 'scheduled' ? 'No attempts yet' : undefined, onClick: toggle },
                        { label: a.status === 'draft' ? 'Review and edit' : 'Edit', icon: 'edit', to: editorPath(course.id, a) },
                        { label: 'Notification log', icon: 'bell', onClick: () => setLogOpen(true) },
                        { label: 'Delete', icon: 'delete' as const, danger: true, onClick: () => (a.status === 'draft' ? deleteDraft(a) : setConfirmDelete(a)) },
                      ]
                    : [
                        { label: 'Similarity check', icon: 'shield', disabled: !subs?.length, hint: subs?.length ? undefined : 'No submissions yet', to: `${evaluatePath(course.id, a.id)}?flow=similarity` },
                        { label: 'Evaluate with KAI', icon: 'sparkles' as const, ai: true, disabled: !subs?.length, hint: subs?.length ? undefined : 'No submissions yet', to: evalTo },
                        { label: 'Copy check', icon: 'copy' as const, disabled: !subs?.length, hint: subs?.length ? undefined : 'No submissions yet', to: `${evaluatePath(course.id, a.id)}?flow=copy` },
                        ...(a.status === 'open'
                          ? [
                              {
                                label: 'Close',
                                icon: 'lock' as const,
                                onClick: () => {
                                  updateAssessment(course.id, a.id, { status: 'closed' });
                                  setToast({ message: `${a.label} closed to new submissions`, undo: () => updateAssessment(course.id, a.id, { status: 'open' }) });
                                },
                              },
                            ]
                          : []),
                        { label: a.status === 'draft' ? 'Review and edit' : 'Edit', icon: 'edit', to: editorPath(course.id, a) },
                        { label: 'Notification log', icon: 'bell', onClick: () => setLogOpen(true) },
                        { label: 'Delete', icon: 'delete' as const, danger: true, onClick: () => (a.status === 'draft' ? deleteDraft(a) : setConfirmDelete(a)) },
                      ];
                return a.kind === 'quiz' ? (
                  <QuizCard key={a.id} courseId={course.id} q={a} total={total} menu={menu} open={isOpen} onToggle={toggle} onRelease={() => navigate(evalTo)}>
                    {isOpen && <QuizResults quiz={a} course={course} saved={quizMarks?.[a.id]} onExport={() => exportResults(a)} />}
                  </QuizCard>
                ) : (
                  <AssignmentCard key={a.id} courseId={course.id} a={a} subs={subs} total={total} menu={menu} open={isOpen} onToggle={toggle}>
                    {isOpen && (
                      <AssignmentDetail
                        course={course}
                        a={a}
                        subs={subs ?? []}
                        onEdit={() => navigate(editorPath(course.id, a))}
                        onDelete={() => (a.status === 'draft' ? deleteDraft(a) : setConfirmDelete(a))}
                        onToast={(message) => setToast({ message })}
                      />
                    )}
                  </AssignmentCard>
                );
              })}
            </ul>
            {pages > 1 && <div className={p.pager}>
              <span className="body-sm text-secondary tabular">
                {pageNo * PAGE + 1}–{pageNo * PAGE + shown.length} of {rows.length}
              </span>
              <span className={l.spacer} />
              <Button size="sm" icon="chevron-left" disabled={pageNo === 0} onClick={() => setPage(pageNo - 1)}>
                Previous
              </Button>
              <Button size="sm" disabled={pageNo >= pages - 1} onClick={() => setPage(pageNo + 1)}>
                Next →
              </Button>
            </div>}
          </>
        )}
      </section>
      {isQuiz ? (
        <CreateQuizKai open={wizard} onClose={() => setWizard(false)} course={course} />
      ) : (
        <CreateAssignmentKai open={wizard} onClose={() => setWizard(false)} course={course} />
      )}
      {logOpen && (
        <NotificationLog
          items={all}
          course={course}
          submitted={submittedOf}
          onClose={() => setLogOpen(false)}
          onResend={(n) => setToast({ message: `Resent to ${n} ${n === 1 ? 'student' : 'students'} whose delivery failed` })}
        />
      )}
      {confirmDelete && (
        <Dialog
          open
          onClose={() => setConfirmDelete(null)}
          title={`Delete ${assessmentTitle(confirmDelete)}?`}
          description="Students lose access to it and its submissions are archived. You can undo this right after."
          footer={
            <>
              <Button onClick={() => setConfirmDelete(null)}>Cancel</Button>
              <Button
                variant="danger"
                onClick={() => {
                  deleteDraft(confirmDelete);
                  setConfirmDelete(null);
                }}
              >
                Delete
              </Button>
            </>
          }
        >
          <p className="body-sm text-secondary">Marks already released stay in the gradebook history.</p>
        </Dialog>
      )}
      {coOpen && <CoAttainment items={items} onClose={() => setCoOpen(false)} />}
      {toast && (
        <Toast
          message={toast.message}
          onClose={() => setToast(null)}
          action={toast.undo ? { label: 'Undo', onClick: () => (toast.undo?.(), setToast(null)) } : undefined}
        />
      )}
    </CourseShell>
  );
}

type Quiz = Extract<Assessment, { kind: 'quiz' }>;
type Assignment = Extract<Assessment, { kind: 'assignment' }>;

/** Assignment status, as in the reference: Draft (KAI) · Upcoming · Open · Grading · Closed */
const ASG_STATE: Record<Assessment['status'], { label: string; tone: BadgeTone }> = {
  draft: { label: 'Draft', tone: 'warning' },
  scheduled: { label: 'Upcoming', tone: 'info' },
  open: { label: 'Open', tone: 'success' },
  closed: { label: 'Closed', tone: 'neutral' },
  evaluating: { label: 'Grading', tone: 'warning' },
  released: { label: 'Closed', tone: 'neutral' },
};

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className={s.stat}>
      <span className="heading-sm text-primary tabular">{value}</span>
      <span className="body-xs text-tertiary">{label}</span>
    </div>
  );
}

function QuizCard({
  courseId,
  q,
  total,
  menu,
  open,
  onToggle,
  onRelease,
  children,
}: {
  courseId: string;
  q: Quiz;
  total: number;
  menu: WorkspaceMenuItem[];
  open: boolean;
  onToggle: () => void;
  onRelease: () => void;
  children?: ReactNode;
}) {
  const n = q.questions.length;
  const attempts = q.submissions?.done ?? total;
  const of = q.submissions?.total ?? total;
  const avg = q.result?.match(/Average ([\d.]+) of (\d+)/);
  const average = avg ? `${Math.round((Number(avg[1]) / Number(avg[2])) * 100)}%` : '—';
  const notStarted = q.status === 'draft' || q.status === 'scheduled';
  const pct = of && !notStarted ? Math.round((attempts / of) * 100) : 0;
  const draft = q.status === 'draft';
  const st = quizStage(q);
  const evalTo = `${quizPath(courseId, q.id)}?view=evaluate`;
  return (
    <li className={s.card}>
      <div className={cx(s.cardTop, s.cardTopTight)}>
        <div className={s.cardMain}>
          <div className={s.titleRow}>
            <Link to={editorPath(courseId, q)} className={cx('heading-sm', s.title)}>
              {q.practice ? 'Practice quiz' : q.label} · {q.topic}
            </Link>
            <Badge tone={st.tone}>{st.label}</Badge>
            <Badge tone={st.subTone}>{st.sub}</Badge>
          </div>
          <p className="body-sm text-secondary tabular">
            {q.unit ?? 'All units'} · {n} {n === 1 ? 'question' : 'questions'} · {q.minutes} min
          </p>
        </div>
        <div className={s.stats}>
          <Stat value={notStarted ? `0 / ${of}` : `${attempts} / ${of}`} label="Attempts" />
          <Stat value={notStarted ? '—' : average} label="Class average" />
        </div>
        <div className={s.cardActions}>
          {q.status === 'evaluating' ? (
            <Button size="sm" variant="primary" icon={null} onClick={onRelease}>
              Release results ({attempts})
            </Button>
          ) : notStarted ? (
            <Button size="sm" to={editorPath(courseId, q)}>
              {draft && q.createdWithKai ? 'Review draft' : 'Edit'}
            </Button>
          ) : q.status === 'open' ? (
            <Button size="sm" variant="primary" icon={null} to={evalTo}>
              Evaluate
            </Button>
          ) : (
            <Button size="sm" onClick={onToggle} aria-expanded={open}>
              {open ? 'Hide results' : 'Results'}
            </Button>
          )}
          <WorkspaceMenu label={`More actions for ${assessmentTitle(q)}`} items={menu} />
        </div>
      </div>
      {/* One line: description · tags · attempts bar */}
      <div className={cx(s.cardBody, s.cardBodyTight)}>
        <div className={l.tags}>
          <Badge tone={q.mode === 'Overall' ? 'warning' : 'neutral'}>{q.mode ?? 'Individual'}</Badge>
          {outcomesOf(q).length > 0 && <Badge tone="info">{outcomesOf(q).join(' · ')}</Badge>}
        </div>
        <div className={s.track} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={`${assessmentTitle(q)} attempts`}>
          {pct > 0 && <span className={s.fill} style={{ width: `${pct}%` }} />}
        </div>
      </div>
      {children}
    </li>
  );
}

function AssignmentCard({
  courseId,
  a,
  subs,
  total,
  menu,
  open,
  onToggle,
  children,
}: {
  courseId: string;
  a: Assignment;
  subs?: SubmissionState[];
  total: number;
  menu: WorkspaceMenuItem[];
  open: boolean;
  onToggle: () => void;
  children?: ReactNode;
}) {
  const marks = a.rubric.reduce((sum, r) => sum + r.marks, 0);
  const submitted = subs?.length ?? a.submissions?.done ?? 0;
  const of = a.submissions?.total ?? total;
  const graded = subs ? subs.filter((x) => x.status === 'confirmed' || x.released).length : 0;
  const draft = a.status === 'draft';
  const upcoming = draft || a.status === 'scheduled';
  const st = ASG_STATE[a.status];
  return (
    <li className={s.card}>
      <div className={cx(s.cardTop, s.cardTopTight)}>
        <div className={s.cardMain}>
          {/* Title and status on one line */}
          <div className={s.titleRow}>
            <Link to={editorPath(courseId, a)} className={cx('heading-sm', s.title)}>
              {a.label}: {a.topic}
            </Link>
            <Badge tone={draft && a.createdWithKai ? 'ai' : st.tone}>{draft && a.createdWithKai ? 'Draft (KAI)' : st.label}</Badge>
          </div>
          <p className="body-sm text-secondary tabular">
            {a.unit ?? 'All units'} · {marks} marks · Due {formatDay(a.due.date)}
          </p>
        </div>
        <div className={s.stats}>
          <Stat value={`${upcoming ? 0 : submitted} / ${of}`} label="Submissions" />
          <Stat value={upcoming || !submitted ? '—' : `${graded} of ${submitted}`} label="Graded" />
        </div>
        <div className={s.cardActions}>
          {a.status === 'evaluating' && subs?.length ? (
            <Button size="sm" variant="ai" to={`${evaluatePath(courseId, a.id)}?flow=evaluate`}>
              Evaluate with KAI
            </Button>
          ) : null}
          <Button size="sm" onClick={onToggle} aria-expanded={open}>
            {open ? 'Close' : 'Open'}
          </Button>
          <WorkspaceMenu label={`More actions for ${assessmentTitle(a)}`} items={menu} />
        </div>
      </div>
      {children}
    </li>
  );
}

/** CO attainment across quizzes: questions per outcome and the class result where a quiz has closed (sample). */
function CoAttainment({ items, onClose }: { items: Assessment[]; onClose: () => void }) {
  const rows = new Map<string, { questions: number; quizzes: Set<string>; scores: number[] }>();
  for (const a of items) {
    if (a.kind !== 'quiz') continue;
    const avg = a.result?.match(/Average ([\d.]+) of (\d+)/);
    for (const q of a.questions) {
      const co = q.outcome.split(' ')[0];
      if (!/^CO\d/.test(co)) continue;
      const r = rows.get(co) ?? { questions: 0, quizzes: new Set<string>(), scores: [] };
      r.questions += 1;
      r.quizzes.add(a.label);
      if (avg && (a.status === 'closed' || a.status === 'released')) r.scores.push(Number(avg[1]) / Number(avg[2]));
      rows.set(co, r);
    }
  }
  const list = [...rows.entries()].sort(([x], [y]) => x.localeCompare(y));
  return (
    <Dialog
      open
      onClose={onClose}
      width={640}
      title="CO attainment"
      description="How each course outcome is covered by your quizzes, and the class result where a quiz has closed. Target attainment is 60%."
      footer={<Button onClick={onClose}>Close</Button>}
    >
      {list.length === 0 ? (
        <EmptyState icon="target" title="No outcomes tagged yet" body="Tag quiz questions with a course outcome to see attainment here." />
      ) : (
        <table className={t.table}>
          <thead>
            <tr>
              <th scope="col">Outcome</th>
              <th scope="col">Quizzes</th>
              <th scope="col" className={t.num}>
                Questions
              </th>
              <th scope="col" className={t.num}>
                Attainment
              </th>
            </tr>
          </thead>
          <tbody>
            {list.map(([co, r]) => {
              const pct = r.scores.length ? Math.round((r.scores.reduce((n, x) => n + x, 0) / r.scores.length) * 100) : null;
              return (
                <tr key={co}>
                  <td className="label-md">{co}</td>
                  <td className="body-xs">{[...r.quizzes].join(', ')}</td>
                  <td className={t.num}>{r.questions}</td>
                  <td className={t.num}>{pct === null ? <span className="text-tertiary">Not assessed yet</span> : <Badge tone={pct >= 60 ? 'success' : 'warning'}>{pct}%</Badge>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </Dialog>
  );
}

function outcomesOf(a: Assessment): string[] {
  if (a.kind === 'assignment') return a.outcomes.map((o) => o.split(' ')[0]).filter((o) => /^CO\d/.test(o));
  return [...new Set(a.questions.map((q) => q.outcome.split(' ')[0]).filter((o) => /^CO\d/.test(o)))];
}



const dateOf = (a: Assessment) => (a.kind === 'quiz' ? a.opens.date : a.due.date);



