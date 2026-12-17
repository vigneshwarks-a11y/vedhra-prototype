import { useState } from 'react';
import { Button } from '@/components/Button';
import { Alert } from '@/components/composites';
import { KaiTaskPanel } from '@/components/kai/KaiTaskPanel';
import { Dialog, EmptyState, Toast } from '@/components/controls';
import { Avatar, Badge } from '@/components/primitives';
import t from '@/components/table.module.css';
import { useKaiLauncher } from '@/layout/KaiContext';
import type { Course } from '@/data/courses.sample';
import { assessmentTitle, setQuizMarks, updateAssessment, useAssessment, useCourseAssessments } from './assessmentStore';
import { CourseShell, coursePath } from './CourseShell';
import { attemptsOf, availabilityOf, initialsOf, isMcq, markFor, marksOf, quizStage } from './quizAttempts';
import l from './lms.module.css';
import p from './AssessmentPanels.module.css';

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

/**
 * Quiz Evaluate (KAI LMS reference, Quiz tab → Evaluate): grading question by question. MCQs show the key and
 * whether each answer matches it, with Auto-mark against key; descriptive questions show what to look for and are
 * marked by hand. Marks can be released only after the quiz closes and every attempt is marked.
 */
export function QuizEvaluate({ course, quizId }: { course: Course; quizId: string }) {
  const quiz = useAssessment(course.id, quizId, 'quiz');
  const { quizMarks } = useCourseAssessments(course.id);
  const saved = quizMarks?.[quizId];
  const [qi, setQi] = useState(() => Math.max(0, quiz?.questions.findIndex((q) => !isMcq(q)) ?? 0));
  const [toast, setToast] = useState<{ message: string; undo?: () => void } | null>(null);
  const [confirm, setConfirm] = useState(false);
  /** What the faculty is typing in a mark box; committed on blur so "1." can become "1.5" */
  const [typing, setTyping] = useState<Record<string, string>>({});
  useKaiLauncher({ context: quiz ? `About evaluating ${assessmentTitle(quiz)}` : 'About this quiz', suggestions: ['Which answers do not match the key?', 'Who has not attempted yet?'] });

  if (!quiz) {
    return (
      <CourseShell course={course} tab="quiz" crumb="Quiz / Evaluate">
        <EmptyState icon="quiz" title="Quiz not found" body="It may have been deleted, or the link is out of date." action={<Button to={coursePath(course.id, 'quiz')}>All quizzes</Button>} />
      </CourseShell>
    );
  }

  const attempts = attemptsOf(quiz, course);
  const attempted = attempts.filter((a) => a.attempted);
  const title = assessmentTitle(quiz);
  const stage = quizStage(quiz);
  const open = quiz.status === 'open';
  const released = quiz.status === 'closed' || quiz.status === 'released';
  const q = quiz.questions[qi];
  const pendingOn = (qq: typeof q) => attempted.filter((a) => markFor(quiz, a, qq, saved) === undefined).length;
  const markedOnQ = q ? attempted.length - pendingOn(q) : 0;
  const allMarked = quiz.questions.every((qq) => pendingOn(qq) === 0);
  const canRelease = !open && !released && allMarked && attempted.length > 0;

  const setMark = (studentId: string, value: string) => {
    const v = value.trim() === '' ? NaN : Number(value);
    if (!q) return;
    if (value.trim() !== '' && (!Number.isFinite(v) || v < 0 || v > marksOf(q))) return;
    setQuizMarks(course.id, quiz.id, { [studentId]: { [q.id]: Number.isFinite(v) ? v : (undefined as unknown as number) } });
  };

  const [autoOpen, setAutoOpen] = useState(false);
  const autoMark = () => {
    if (!q) return;
    const before = Object.fromEntries(attempted.map((a) => [a.student.id, { [q.id]: saved?.[a.student.id]?.[q.id] as number }]));
    setQuizMarks(course.id, quiz.id, Object.fromEntries(attempted.map((a) => [a.student.id, { [q.id]: a.auto[q.id] }])));
    setToast({ message: `Q${qi + 1} auto-marked against the key for ${attempted.length} attempts`, undo: () => setQuizMarks(course.id, quiz.id, before) });
  };

  const full = q ? marksOf(q) : 0;
  const right = q ? attempted.filter((a) => a.auto[q.id] === full).length : 0;
  const changes = q ? attempted.filter((a) => saved?.[a.student.id]?.[q.id] !== undefined && saved?.[a.student.id]?.[q.id] !== a.auto[q.id]).length : 0;

  return (
    <CourseShell course={course} tab="quiz" crumb="Quiz / Evaluate" title={`Evaluate · ${title}`}>
      <section className={l.listCard} aria-labelledby="qe-title">
        <div className={p.pageHead}>
          <Button size="sm" icon="chevron-left" to={coursePath(course.id, 'quiz')}>
            Back to quizzes
          </Button>
          <div className={p.panelTitle}>
            <h2 id="qe-title" className="heading-md text-primary">
              {title}
            </h2>
            <p className="body-xs text-secondary">
              {course.code} · {attempted.length} of {course.roster.length} attempted · {availabilityOf(quiz)}
            </p>
          </div>
          <Badge tone={stage.subTone}>{stage.sub}</Badge>
        </div>
        <div className={p.body}>
          {open && (
            <Alert tone="info" title="The quiz is still open.">
              You can mark the attempts submitted so far. Marks can be released only after it closes ({availabilityOf(quiz)}).
            </Alert>
          )}
          <div className={p.panelHead}>
            <div className={p.panelTitle}>
              <h3 className="label-lg text-primary">Evaluate · {title}</h3>
              <p className="body-xs text-secondary">
                Grading question by question · {markedOnQ} of {attempted.length} marked on Q{qi + 1}
              </p>
            </div>
            {q && isMcq(q) && attempted.length > 0 && (
              <Button size="sm" variant="ai" onClick={() => setAutoOpen(true)}>
                Auto-mark against key
              </Button>
            )}
            <Button
              size="sm"
              variant="primary"
              icon={null}
              disabled={!canRelease}
              title={released ? 'Marks already released' : open ? 'Release after the quiz closes' : !allMarked ? 'Mark every attempt first' : undefined}
              onClick={() => setConfirm(true)}
            >
              {released ? 'Marks released' : 'Release marks'}
            </Button>
          </div>

          {quiz.questions.length === 0 || attempted.length === 0 ? (
            <EmptyState icon="quiz" title="No attempts to evaluate yet" body="Attempts appear here once students start the quiz." />
          ) : (
            <>
              <div className={p.qTabs} role="tablist" aria-label="Questions">
                {quiz.questions.map((qq, i) => (
                  <button key={qq.id} type="button" role="tab" aria-selected={i === qi} className={cx(p.qTab, i === qi && p.qTabOn)} onClick={() => setQi(i)}>
                    <span className="label-md">
                      Q{i + 1} · {isMcq(qq) ? 'MCQ' : 'Descriptive'}
                    </span>
                    <span className="body-xs text-secondary">
                      {marksOf(qq)} {marksOf(qq) === 1 ? 'mark' : 'marks'} · {pendingOn(qq) ? `${pendingOn(qq)} pending` : 'all marked'}
                    </span>
                  </button>
                ))}
              </div>
              {q && (
                <div className={p.question}>
                  <span className={cx('label-sm text-secondary', p.eyebrow)}>
                    Q{qi + 1} · {isMcq(q) ? 'Multiple choice' : 'Descriptive'}, {marksOf(q)} {marksOf(q) === 1 ? 'mark' : 'marks'} · {isMcq(q) ? 'auto-markable' : 'manual review'}
                  </span>
                  <p className="label-lg text-primary">{q.text}</p>
                  {isMcq(q) ? (
                    <>
                      <p className="label-md text-primary">Key: {q.options![q.correct!]}</p>
                      <p className="body-sm text-secondary">{q.explanation}</p>
                    </>
                  ) : (
                    <p className="body-sm text-secondary">Look for: {q.answer}</p>
                  )}
                </div>
              )}
              {q && (
                <div className={l.tableWrap}>
                  <table className={t.table}>
                    <thead>
                      <tr>
                        <th scope="col">Student</th>
                        <th scope="col">Their answer</th>
                        <th scope="col">Marks</th>
                        <th scope="col">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {attempts.map((a) => {
                        const ans = a.answers[q.id];
                        const m = markFor(quiz, a, q, saved);
                        const matches = isMcq(q) && ans === q.options![q.correct!];
                        return (
                          <tr key={a.student.id}>
                            <th scope="row">
                              <div className={l.person}>
                                <Avatar initials={initialsOf(a.student.name)} size="sm" />
                                <div className={l.titleCell}>
                                  <span className="label-md">{a.student.name}</span>
                                  <span className="body-xs text-tertiary">{a.student.roll}</span>
                                </div>
                              </div>
                            </th>
                            <td>
                              <div className={p.answer}>
                                <span className="body-sm text-primary">{a.attempted ? ans : '—'}</span>
                                {isMcq(q) && a.attempted && <Badge tone={matches ? 'success' : 'danger'}>{matches ? 'Matches key' : 'Does not match'}</Badge>}
                              </div>
                            </td>
                            <td>
                              {a.attempted ? (
                                <span className={p.markCell}>
                                  <input
                                    className={cx(p.markInput, 'tabular')}
                                    inputMode="decimal"
                                    aria-label={`Marks for ${a.student.name} on Q${qi + 1}`}
                                    placeholder="–"
                                    value={typing[a.student.id + q.id] ?? (m === undefined ? '' : String(m))}
                                    disabled={released}
                                    aria-invalid={(() => {
                                      const v = typing[a.student.id + q.id];
                                      return v !== undefined && v.trim() !== '' && !(Number(v) >= 0 && Number(v) <= marksOf(q));
                                    })()}
                                    onChange={(e) => setTyping({ ...typing, [a.student.id + q.id]: e.target.value })}
                                    onBlur={(e) => {
                                      setMark(a.student.id, e.target.value);
                                      const v = e.target.value;
                                      if (v.trim() === '' || (Number(v) >= 0 && Number(v) <= marksOf(q))) {
                                        const next = { ...typing };
                                        delete next[a.student.id + q.id];
                                        setTyping(next);
                                      }
                                    }}
                                  />
                                  <span className="body-sm text-secondary">/ {marksOf(q)}</span>
                                </span>
                              ) : (
                                '—'
                              )}
                            </td>
                            <td>
                              <Badge tone={!a.attempted ? 'neutral' : m === undefined ? 'warning' : 'success'}>{!a.attempted ? 'No answer' : m === undefined ? 'Pending' : 'Marked'}</Badge>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
      </section>
      {confirm && (
        <Dialog
          open
          onClose={() => setConfirm(false)}
          title={`Release marks for ${title}?`}
          description={`${attempted.length} students see their marks and the answer key in their Grades tab. You can still correct a mark after release.`}
          footer={
            <>
              <Button onClick={() => setConfirm(false)}>Cancel</Button>
              <Button
                variant="primary"
                onClick={() => {
                  const prev = quiz.status;
                  updateAssessment(course.id, quiz.id, { status: 'released' });
                  setConfirm(false);
                  setToast({ message: `Marks released to ${attempted.length} students`, undo: () => updateAssessment(course.id, quiz.id, { status: prev }) });
                }}
              >
                Release marks
              </Button>
            </>
          }
        >
          <p className="body-sm text-secondary">Nothing is released until you confirm here.</p>
        </Dialog>
      )}
      {toast && <Toast message={toast.message} onClose={() => setToast(null)} action={toast.undo ? { label: 'Undo', onClick: () => (toast.undo?.(), setToast(null)) } : undefined} />}
      {autoOpen && q && (
        <KaiTaskPanel
          open
          onClose={() => setAutoOpen(false)}
          title={`Auto-mark Q${qi + 1}`}
          context={`${title} · uses the answer key and the submitted attempts`}
          command={`Auto-mark Q${qi + 1} against the key.`}
          steps={[
            { text: `Read the key for Q${qi + 1}: ${full} ${full === 1 ? 'mark' : 'marks'}` },
            { text: `Matched ${attempted.length} attempts against the key` },
            ...(changes ? [{ text: `${changes} ${changes === 1 ? 'mark you entered differs' : 'marks you entered differ'} from the key and would be replaced`, warn: true }] : []),
          ]}
          resultTitle={`Q${qi + 1} · ${attempted.length} attempts`}
          rows={[
            { label: 'Correct', value: `${right} · ${full} ${full === 1 ? 'mark' : 'marks'} each`, tone: 'success' },
            { label: 'Incorrect', value: `${attempted.length - right} · 0 marks` },
            { label: 'Released', value: 'No · marks stay with you until you release them' },
          ]}
          followUps={[{ label: 'Can I change a mark after?', reply: 'Yes. Every mark stays editable in the table, and you can undo the whole auto-mark right after.' }]}
          confirmLabel={`Apply marks to ${attempted.length} attempts`}
          onConfirm={() => {
            autoMark();
            setAutoOpen(false);
          }}
          footnote="Nothing is released to students until you choose Release marks."
        />
      )}
    </CourseShell>
  );
}
