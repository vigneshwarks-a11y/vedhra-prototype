import { KaiTaskButton } from '@/screens/shared/kaiTask/KaiTaskButton';
import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { EmptyState, Toast } from '@/components/controls';
import { useKaiLauncher } from '@/layout/KaiContext';
import type { Course } from '@/data/courses.sample';
import { CourseNotFound, CourseShell, findCourse } from './CourseShell';
import { rubricTotal, submissionTotal, useCourseAssessments } from './assessmentStore';
import { componentScore, gradeComponents, participantsOf } from './participants';
import l from './lms.module.css';
import s from './CourseReport.module.css';

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

type Column = { id: string; kind: string; title: string; outOf: number; marks: Record<string, number | null> };

const fmt = (n: number | null | undefined) => (n === null || n === undefined ? '—' : String(Math.round(n * 100) / 100));

/**
 * Course report (`/courses/:courseId/report`), following the KAI LMS faculty portal: marks each student received
 * in every quiz, assignment and graded forum discussion, one column per activity with its maximum, a Total row and
 * Export all (CSV). Quizzes and assignments come from the Quiz and Assignment tabs; only confirmed marks show.
 */
export function CourseReport() {
  const course = findCourse(useParams().courseId);
  if (!course) return <CourseNotFound />;
  return <Report key={course.id} course={course} />;
}

function Report({ course }: { course: Course }) {
  useKaiLauncher({ context: `About ${course.code} marks`, suggestions: ['Who is below 50% across all activities?', 'Which activity had the lowest average?'] });
  const { items, submissions } = useCourseAssessments(course.id);
  const students = useMemo(() => participantsOf(course).filter((p) => p.role === 'Student').sort((a, b) => a.name.localeCompare(b.name)), [course]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<string | null>(null);

  const columns = useMemo<Column[]>(() => {
    const cols: Column[] = [];
    let q = 0;
    let a = 0;
    for (const it of [...items.filter((x) => x.kind === 'quiz'), ...items.filter((x) => x.kind === 'assignment')]) {
      if (it.kind === 'quiz') {
        q += 1;
        const attempted = it.status === 'closed' || it.status === 'released' || it.status === 'open';
        cols.push({
          id: it.id,
          kind: `Quiz ${q}`,
          title: it.topic,
          outOf: 10,
          marks: Object.fromEntries(students.map((p, i) => [p.id, attempted && (p.attendance ?? 100) >= 70 ? componentScore(p, i % 3) : null])),
        });
      } else {
        a += 1;
        const subs = submissions[it.id] ?? [];
        cols.push({
          id: it.id,
          kind: `Assignment ${a}`,
          title: it.topic,
          outOf: rubricTotal(it),
          marks: Object.fromEntries(
            students.map((p) => {
              const sub = subs.find((x) => x.studentId === p.id);
              return [p.id, sub && (sub.status === 'confirmed' || sub.released) ? submissionTotal(sub) : null];
            }),
          ),
        });
      }
    }
    const forum = gradeComponents(course.id).find((c) => c.id === 'forum');
    forum?.items.forEach((name, i) =>
      cols.push({
        id: `forum-${i}`,
        kind: `Forum ${i + 1}`,
        title: name.replace(/^Forum · /, ''),
        outOf: 5,
        marks: Object.fromEntries(students.map((p) => [p.id, p.posts > i ? Math.round(componentScore(p, 2 + i) * 5) / 10 : null])),
      }),
    );
    return cols;
  }, [items, submissions, students, course.id]);

  const total = (c: Column) => {
    const vals = Object.values(c.marks).filter((v): v is number => v !== null);
    return vals.length ? vals.reduce((n, v) => n + v, 0) : null;
  };

  const allOn = students.length > 0 && selected.size === students.length;
  const someOn = selected.size > 0 && !allOn;

  const exportCsv = () => {
    const rows = selected.size ? students.filter((p) => selected.has(p.id)) : students;
    const header = ['Student', 'Roll no', ...columns.map((c) => `${c.kind} · ${c.title} (out of ${c.outOf})`)];
    const body = rows.map((p) => [p.name, p.roll, ...columns.map((c) => fmt(c.marks[p.id]))]);
    const csv = [header, ...body].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const el = document.createElement('a');
    el.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    el.download = `${course.code}-course-report.csv`;
    el.click();
    URL.revokeObjectURL(el.href);
    setToast(`Course report exported · ${rows.length} ${rows.length === 1 ? 'student' : 'students'} (sample data)`);
  };

  return (
    <CourseShell course={course} tab="report" crumb="Report" actions={<KaiTaskButton task={`${course.id}-report`} />}>
      <section className={l.listCard} aria-labelledby="report-title">
        <div className={cx(l.listHead, s.head)}>
          <div className={l.listHeadText}>
            <h2 id="report-title" className="heading-md text-primary">
              Course report
            </h2>
          </div>
          <Button size="sm" icon="download" onClick={exportCsv} disabled={students.length === 0}>
            {selected.size ? `Export selected (${selected.size})` : 'Export all (CSV)'}
          </Button>
        </div>
        {students.length === 0 ? (
          <div className={l.empty}>
            <EmptyState icon="users" title="No students enrolled yet" body="Marks appear here once students are enrolled and attempt an activity." />
          </div>
        ) : (
          <div className={s.frame}>
            <div className={s.scroll}>
              <table className={s.table}>
                <thead>
                  <tr>
                    <th scope="col" className={cx(s.stickyCol, s.studentCol)}>
                      <span className={s.studentHead}>
                        <Checkbox
                          aria-label="Select all students"
                          checked={allOn}
                          indeterminate={someOn}
                          onChange={() => setSelected(allOn ? new Set() : new Set(students.map((p) => p.id)))}
                        />
                        Student
                      </span>
                    </th>
                    <th scope="col" className={s.rollCol}>
                      Roll no
                    </th>
                    {columns.map((c) => (
                      <th key={c.id} scope="col" className={s.markHead}>
                        <span className={s.markKind}>{c.kind}</span>
                        <span className={cx('body-xs text-tertiary', s.markTitle)} title={c.title}>
                          {c.title}
                        </span>
                        <span className={cx('body-xs text-tertiary', s.markTitle)}>out of {c.outOf}</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {students.map((p) => {
                    const on = selected.has(p.id);
                    return (
                      <tr key={p.id} className={cx(on && s.rowOn)}>
                        <th scope="row" className={cx(s.stickyCol, s.studentCol)}>
                          <span className={s.studentHead}>
                            <Checkbox
                              aria-label={`Select ${p.name}`}
                              checked={on}
                              onChange={() =>
                                setSelected((cur) => {
                                  const next = new Set(cur);
                                  if (next.has(p.id)) next.delete(p.id);
                                  else next.add(p.id);
                                  return next;
                                })
                              }
                            />
                            <span className="label-md text-primary">{p.name}</span>
                          </span>
                        </th>
                        <td className={cx('tabular', s.rollCol)}>{p.roll}</td>
                        {columns.map((c) => (
                          <td key={c.id} className={cx('tabular', s.num, c.marks[p.id] === null && 'text-tertiary')}>
                            {fmt(c.marks[p.id])}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr>
                    <th scope="row" className={cx(s.stickyCol, s.studentCol, 'label-md')}>
                      Total
                    </th>
                    <td className={s.rollCol} />
                    {columns.map((c) => (
                      <td key={c.id} className={cx('label-md tabular', s.num)}>
                        {fmt(total(c))}
                      </td>
                    ))}
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}
        <p className={cx('body-xs text-tertiary', l.empty)}>Only confirmed marks are shown · “—” means not attempted or not graded yet · sample figures.</p>
      </section>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
    </CourseShell>
  );
}
