import { useCallback, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Badge } from '@/components/primitives';
import { Card } from '@/components/composites';
import { BackLink, EmptyState, PageHeader, Toast } from '@/components/controls';
import { useKaiLauncher } from '@/layout/KaiContext';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { findStudentCourse } from '@/data/student/courses.sample';
import { dayLabel, practiceTopics, quizReviews } from '@/data/student/learn.sample';
import { gradesFor } from './CourseGrades';
import { addConceptToPlan } from './planActions';
import { learn } from './store';
import s from './learn.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

/** Quiz review: released results only, question by question, with Review session · Practise · Add to plan. */
export function QuizReview() {
  const { courseId, quizId } = useParams();
  const c = findStudentCourse(courseId);
  const item = c ? gradesFor(c).find((g) => g.id === quizId) : undefined;
  usePageBreadcrumb(`My Courses / ${c?.title ?? 'Course'} / ${item?.title.split(' · ')[0] ?? 'Quiz'} review`);
  useKaiLauncher({ context: 'About this quiz', suggestions: ['Explain question 2 again', 'What should I revise first?'] });
  const [added, setAdded] = useState<Record<number, boolean>>({});
  const [toast, setToast] = useState<{ msg: string; undo?: () => void } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);
  if (!c || !item) return <EmptyState icon="quiz" title="Quiz not found" />;
  const back = <BackLink to={`/student/courses/${c.id}?tab=grades`}>{c.title} · grades</BackLink>;
  if (item.status !== 'released')
    return (
      <div className={s.page}>
        {back}
        <EmptyState icon="clock" title="Not released yet" body={`${c.facultyShort} hasn’t released ${item.title}. Your mark and the review appear here once it is.`} action={<Button size="sm" to={`/student/courses/${c.id}?tab=grades`}>Back to grades</Button>} />
      </div>
    );
  const qs = quizReviews[item.id];
  return (
    <div className={s.page}>
      {back}
      <PageHeader
        title={`${item.title} · review`}
        subtitle={`Released by ${c.faculty} · your mark ${item.mine} / ${item.of}${item.avg ? ` · class average ${item.avg}` : ''}`}
        actions={<Badge tone="success">Released</Badge>}
      />
      {!qs ? (
        <EmptyState icon="file" title="Question review not shared" body={`${c.facultyShort} hasn’t shared question-by-question review for this quiz. Your mark is in Grades.`} action={<Button size="sm" to={`/student/courses/${c.id}?tab=grades`}>Back to grades</Button>} />
      ) : (
        <>
          {qs.map((q) => {
            const ok = q.got >= q.of;
            const t = practiceTopics.find((p) => p.key === q.topic);
            return (
              <Card key={q.no} className={cx(s.reviewRow, ok ? s.rowOk : q.got > 0 ? s.rowPart : s.rowBad)} aria-label={`Question ${q.no}`}>
                <div className={s.navRow}>
                  <p className="label-md text-primary">
                    {q.no}. {q.q}
                  </p>
                  <span className={s.grow} />
                  <Badge tone={ok ? 'success' : q.got > 0 ? 'warning' : 'danger'}>
                    {q.got} / {q.of}
                  </Badge>
                </div>
                <p className="body-sm text-primary">
                  Your answer: {q.mine} · Correct: {q.correct}
                </p>
                <p className="body-sm text-secondary">
                  <span className="label-sm text-primary">{c.facultyShort}’s note: </span>
                  {q.note}
                </p>
                {!ok && (
                  <div className={s.chips}>
                    <Button size="sm" icon="video" to={`/student/courses/${c.id}/${q.reviewTo}`}>
                      {q.reviewLabel}
                    </Button>
                    <Button size="sm" variant="ai" icon="quiz" to={`/student/courses/${c.id}/practice?topic=${q.topic}`}>
                      Practise
                    </Button>
                    <Button
                      size="sm"
                      icon={added[q.no] ? 'check' : 'calendar'}
                      disabled={added[q.no]}
                      onClick={() => {
                        const task = addConceptToPlan(c.id, `${t?.label.split(' · ')[1] ?? q.topic} (Quiz 3, Q${q.no})`, q.topic);
                        setAdded((a) => ({ ...a, [q.no]: true }));
                        setToast({
                          msg: `Added to My Study Plan · ${dayLabel(task.iso)}, ${task.time}`,
                          undo: () => {
                            learn.removeTasks([task.id]);
                            setAdded((a) => ({ ...a, [q.no]: false }));
                          },
                        });
                      }}
                    >
                      {added[q.no] ? 'Added to plan' : 'Add to plan'}
                    </Button>
                  </div>
                )}
              </Card>
            );
          })}
          <div className={s.navRow}>
            <Button icon="message" to="/student/faculty">
              Message {c.facultyShort}
            </Button>
            <span className={s.grow} />
            <Button variant="primary" to="/student/study-plan">
              Open my study plan
            </Button>
          </div>
        </>
      )}
      {toast && <Toast tone="success" message={toast.msg} action={toast.undo ? { label: 'Undo', onClick: () => { toast.undo?.(); setToast(null); } } : undefined} onClose={closeToast} />}
    </div>
  );
}
