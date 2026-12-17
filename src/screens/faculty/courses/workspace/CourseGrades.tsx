import { KaiTaskButton } from '@/screens/shared/kaiTask/KaiTaskButton';
import { Fragment, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Avatar, Badge, Progress, type BadgeTone } from '@/components/primitives';
import { Dialog, EmptyState, Input, SegmentedControl, SelectField, Toast } from '@/components/controls';
import t from '@/components/table.module.css';
import { useKaiLauncher } from '@/layout/KaiContext';
import type { Course } from '@/data/courses.sample';
import { TERM, type Assessment } from '@/data/courseAssessments.sample';
import { CourseNotFound, CourseShell, findCourse } from './CourseShell';
import { assessmentTitle, editorPath, evaluatePath, formatDay, rubricTotal, submissionTotal, updateAssessment, updateSubmission, useCourseAssessments, type SubmissionState } from './assessmentStore';
import { resultsOf } from './quizAttempts';
import p from './AssessmentPanels.module.css';
import { componentScore, gradeComponents, participantsOf, type Aggregation, type GradeComponent } from './participants';
import l from './lms.module.css';

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');
type View = 'student' | 'item';
const AGGREGATIONS: Aggregation[] = ['Best of two', 'Average', 'Highest', 'Sum'];

/**
 * Grades tab (`/courses/:courseId/grades`), following the KAI LMS reference gradebook: grading components with
 * aggregation and weight, the by-student table with the course total, a by-item view with released / not
 * released, and Export CSV. Marks are released only from Evaluate, after the faculty confirms.
 */
export function CourseGrades() {
  const course = findCourse(useParams().courseId);
  if (!course) return <CourseNotFound />;
  return <Gradebook key={course.id} course={course} />;
}

function Gradebook({ course }: { course: Course }) {
  const [view, setView] = useState<View>('student');
  const [components, setComponents] = useState<GradeComponent[]>(() => gradeComponents(course.id));
  const [edit, setEdit] = useState<GradeComponent | 'new' | null>(null);
  const [toast, setToast] = useState<{ message: string; undo?: () => void } | null>(null);
  const [marksFor, setMarksFor] = useState<string | null>(null);
  const { items, submissions } = useCourseAssessments(course.id);
  useKaiLauncher({ context: `About ${course.code} grades`, suggestions: ['Who is below 50% of the course total?', 'Which marks are not released yet?'] });

  const students = participantsOf(course).filter((p) => p.role === 'Student');
  const total = components.reduce((n, c) => n + c.weight, 0);
  const totalOf = (i: number) => components.reduce((n, c, ci) => n + (componentScore(students[i], ci) / 10) * c.weight, 0);

  const exportCsv = () => {
    const header = view === 'student' ? ['Student', 'Roll', ...components.map((c) => `${c.name} (${c.weight}%)`), `Course total (/${total})`] : ['Item', 'Type', 'Graded', 'Released'];
    const body =
      view === 'student'
        ? students.map((p, i) => [p.name, p.roll, ...components.map((_, ci) => componentScore(p, ci).toFixed(1)), totalOf(i).toFixed(1)])
        : items.map((a) => [assessmentTitle(a), a.kind, gradedOf(a).text, releaseOf(a).label]);
    const csv = [header, ...body].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const el = document.createElement('a');
    el.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    el.download = `${course.code}-gradebook-${view === 'student' ? 'by-student' : 'by-item'}.csv`;
    el.click();
    URL.revokeObjectURL(el.href);
    setToast({ message: 'Gradebook exported as CSV (sample data)' });
  };

  function gradedOf(a: Assessment): { text: string; avg: string } {
    const subs = submissions[a.id];
    if (a.kind === 'assignment' && subs?.length) {
      const done = subs.filter((x) => x.status === 'confirmed' || x.released);
      const avg = done.length ? done.reduce((n, x) => n + submissionTotal(x), 0) / done.length : null;
      return { text: `${done.length} / ${subs.length}`, avg: avg === null ? '—' : `${avg.toFixed(1)} / ${rubricTotal(a)}` };
    }
    if (a.kind === 'quiz' && (a.status === 'closed' || a.status === 'released')) return { text: `${a.submissions?.done ?? students.length} / ${a.submissions?.total ?? students.length}`, avg: a.result?.match(/Average ([\d.]+ of \d+)/)?.[1]?.replace(' of ', ' / ') ?? '—' };
    return { text: '—', avg: '—' };
  }
  function releaseOf(a: Assessment): { label: string; tone: BadgeTone } {
    const subs = submissions[a.id];
    if (a.kind === 'assignment') {
      const rel = subs?.filter((x) => x.released).length ?? 0;
      if (a.status === 'released' || (subs?.length && rel === subs.length)) return { label: 'Released', tone: 'success' };
      if (rel > 0) return { label: `${rel} released`, tone: 'info' };
      return { label: 'Not released', tone: 'neutral' };
    }
    return a.status === 'closed' || a.status === 'released' ? { label: 'Released', tone: 'success' } : { label: 'Not released', tone: 'neutral' };
  }

  /** By item (KAI LMS reference): every graded item plus the exams, with weight, due date, graded count, class average and status. */
  const itemRows = [
    ...items.map((a) => {
      const g = gradedOf(a);
      const st: { label: string; tone: BadgeTone } =
        a.status === 'draft'
          ? { label: 'Not published', tone: 'neutral' }
          : a.status === 'scheduled'
            ? { label: 'Upcoming', tone: 'info' }
            : a.status === 'open' || a.status === 'evaluating'
              ? { label: 'In progress', tone: 'warning' }
              : { label: 'Graded', tone: 'success' };
      return {
        id: a.id,
        a,
        title: assessmentTitle(a),
        type: a.kind === 'quiz' ? (a.practice ? 'Practice quiz' : 'Quiz') : 'Assignment',
        weight: a.weight ?? (a.kind === 'quiz' && a.practice ? 'Ungraded' : '—'),
        due: a.kind === 'quiz' ? (a.closes ? formatDay(a.closes) : formatDay(a.opens.date)) : formatDay(a.due.date),
        graded: g.text,
        avg: g.avg,
        status: st,
      };
    }),
    { id: 'end-sem', a: null, title: 'End-semester examination', type: 'Exam', weight: `${Math.max(0, 100 - total)}%`, due: formatDay(TERM.exam[0]), graded: '—', avg: '—', status: { label: 'Upcoming', tone: 'info' as BadgeTone } },
  ];
  const gradedWeight = itemRows.filter((r) => r.status.label === 'Graded').reduce((n, r) => n + (parseFloat(r.weight) || 0), 0);
  const avgOf = (ci: number | 'total') =>
    students.length ? students.reduce((n, p, i) => n + (ci === 'total' ? totalOf(i) : componentScore(p, ci)), 0) / students.length : 0;

  return (
    <CourseShell course={course} tab="grades" crumb="Grades" actions={<KaiTaskButton task={`${course.id}-grades`} />}>
      <section className={l.listCard} aria-labelledby="gb-title">
        <div className={l.listHead}>
          <div className={l.listHeadText}>
            <h2 id="gb-title" className="heading-sm text-primary">
              {view === 'student' ? 'Gradebook · by student' : 'Graded items'}
            </h2>
            <p className="body-xs text-secondary">
              {view === 'student'
                ? `${components.length} components · ${total}% of total`
                : `${itemRows.length} assessment items · ${gradedWeight}% of the course weight is graded`}
            </p>
          </div>
          <SegmentedControl<View>
            label="Gradebook view"
            value={view}
            onChange={setView}
            items={[
              { id: 'student', label: 'By student' },
              { id: 'item', label: 'By item' },
            ]}
          />
          <Button size="sm" icon="download" onClick={exportCsv} disabled={view === 'student' && students.length === 0}>
            Export CSV
          </Button>
        </div>

        <div className={l.components}>
          <div className={l.componentsHead}>
            <h3 className="label-md text-primary">Grading components</h3>
            <span className={l.spacer} />
            <span className={cx('body-xs tabular', total > 100 ? 'text-danger' : 'text-secondary')}>Total weight {total}%</span>
            <Button size="sm" icon="plus" onClick={() => setEdit('new')}>
              Add component
            </Button>
          </div>
          {components.map((c) => (
            <div key={c.id} className={cx(l.weightRow, l.weightRowTight)}>
              <span className="label-md text-primary">{c.name}</span>
              <Badge tone="info">{c.aggregation}</Badge>
              <span className={cx('body-xs text-secondary', l.truncate)} title={c.items.join(' · ')}>
                {c.items.join(' · ')}
              </span>
              <span className="label-md text-primary tabular">{c.weight}%</span>
              <span className={l.actions}>
                <Button size="sm" onClick={() => setEdit(c)}>
                  Edit
                </Button>
                <Button
                  size="sm"
                  onClick={() => {
                    const before = components;
                    setComponents(components.filter((x) => x.id !== c.id));
                    setToast({ message: `${c.name} removed from the gradebook`, undo: () => setComponents(before) });
                  }}
                >
                  Remove
                </Button>
              </span>
            </div>
          ))}
        </div>

        {view === 'student' ? (
          students.length === 0 ? (
            <div className={l.empty}>
              <EmptyState icon="users" title="No students enrolled yet" body="The gradebook fills in once students are enrolled and assessed." />
            </div>
          ) : (
            <div className={l.tableWrap}>
              {/* Dense rows: name and roll number on one line, total and bar side by side */}
              <table className={cx(t.table, t.dense)}>
                <thead>
                  <tr>
                    <th scope="col">Student</th>
                    {components.map((c) => (
                      <th key={c.id} scope="col" className={t.num}>
                        {c.name} · {c.weight}%<br />
                        <span className="body-xs text-tertiary">{c.aggregation}</span>
                      </th>
                    ))}
                    <th scope="col" className={t.num}>
                      Course total
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((p, i) => {
                    const sum = totalOf(i);
                    const pct = total ? (sum / total) * 100 : 0;
                    return (
                      <tr key={p.id}>
                        <th scope="row">
                          <div className={l.person}>
                            <Avatar initials={p.initials} size="sm" />
                            <div className={l.inlineCell}>
                              <span className="label-md">{p.name}</span>
                              <span className="body-xs text-tertiary">{p.roll}</span>
                            </div>
                          </div>
                        </th>
                        {components.map((c, ci) => (
                          <td key={c.id} className={t.num}>
                            {componentScore(p, ci).toFixed(1)}
                          </td>
                        ))}
                        <td className={t.num}>
                          <div className={cx(l.totalCell, l.totalInline)}>
                            <span className="label-md tabular">
                              {sum.toFixed(1)} / {total}
                            </span>
                            <Progress value={pct} tone={pct < 50 ? 'danger' : pct < 70 ? 'warning' : 'success'} width={88} label={`${p.name} course total`} />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr>
                    <th scope="row" className="label-md">
                      Class average · {students.length} students
                    </th>
                    {components.map((c, ci) => (
                      <td key={c.id} className={cx(t.num, 'label-md')}>
                        {avgOf(ci).toFixed(1)}
                      </td>
                    ))}
                    <td className={cx(t.num, 'label-md')}>
                      {avgOf('total').toFixed(1)} / {total}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )
        ) : (
          <div className={l.tableWrap}>
            <table className={t.table}>
              <thead>
                <tr>
                  <th scope="col">Assessment item</th>
                  <th scope="col">Type</th>
                  <th scope="col" className={t.num}>
                    Weight
                  </th>
                  <th scope="col">Due</th>
                  <th scope="col" className={t.num}>
                    Graded
                  </th>
                  <th scope="col" className={t.num}>
                    Class average
                  </th>
                  <th scope="col">Status</th>
                  <th scope="col" className={l.actionsCell}>
                    <span className="visually-hidden">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {itemRows.map((r) => {
                  const a = r.a;
                  const subs = a ? submissions[a.id] : undefined;
                  const rel = a ? releaseOf(a) : null;
                  const canMark = !!a && r.status.label !== 'Upcoming' && r.status.label !== 'Not published';
                  return (
                    <Fragment key={r.id}>
                      <tr>
                        <td className="label-md">{r.title}</td>
                        <td>
                          <Badge tone="neutral">{r.type}</Badge>
                        </td>
                        <td className={t.num}>{r.weight}</td>
                        <td className={cx('tabular', l.nowrap)}>{r.due}</td>
                        <td className={t.num}>{r.graded}</td>
                        <td className={t.num}>{r.avg}</td>
                        <td>
                          <Badge tone={r.status.tone}>{r.status.label}</Badge>
                        </td>
                        <td className={l.actionsCell}>
                          <div className={l.actions}>
                            {canMark && (
                              <Button size="sm" onClick={() => setMarksFor(marksFor === r.id ? null : r.id)} aria-expanded={marksFor === r.id}>
                                Marks
                              </Button>
                            )}
                            {a && a.kind === 'assignment' && subs?.length && rel?.label !== 'Released' ? (
                              <Button size="sm" to={evaluatePath(course.id, a.id)}>
                                Review and release
                              </Button>
                            ) : a ? (
                              <Button size="sm" to={editorPath(course.id, a)}>
                                Open
                              </Button>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                      {a && marksFor === r.id && (
                        <tr>
                          <td colSpan={8}>
                            <MarksEditor
                              course={course}
                              a={a}
                              subs={subs}
                              onPublish={(n) => {
                                setMarksFor(null);
                                setToast({ message: `Marks published to ${n} students` });
                              }}
                            />
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <p className={cx('body-xs text-tertiary', l.empty)}>Marks are released from Evaluate after you confirm them. KAI never changes a mark. Sample figures.</p>
      </section>

      {edit && (
        <ComponentDialog
          component={edit === 'new' ? null : edit}
          otherWeight={total - (edit === 'new' ? 0 : edit.weight)}
          onClose={() => setEdit(null)}
          onSave={(c) => {
            setComponents((cur) => (edit === 'new' ? [...cur, c] : cur.map((x) => (x.id === c.id ? c : x))));
            setEdit(null);
            setToast({ message: edit === 'new' ? `${c.name} added at ${c.weight}%` : `${c.name} updated` });
          }}
        />
      )}
      {toast && <Toast message={toast.message} onClose={() => setToast(null)} action={toast.undo ? { label: 'Undo', onClick: () => (toast.undo?.(), setToast(null)) } : undefined} />}
    </CourseShell>
  );
}

function ComponentDialog({ component, otherWeight, onClose, onSave }: { component: GradeComponent | null; otherWeight: number; onClose: () => void; onSave: (c: GradeComponent) => void }) {
  const [name, setName] = useState(component?.name ?? '');
  const [aggregation, setAggregation] = useState<Aggregation>(component?.aggregation ?? 'Average');
  const [weight, setWeight] = useState(String(component?.weight ?? 10));
  const w = Number(weight);
  const valid = name.trim() && Number.isFinite(w) && w > 0 && otherWeight + w <= 100;
  return (
    <Dialog
      open
      onClose={onClose}
      title={component ? `Edit ${component.name}` : 'Add grading component'}
      description="Weights apply to the course total. The configured components cannot add up to more than 100%."
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" disabled={!valid} onClick={() => onSave({ id: component?.id ?? `c-${Date.now()}`, name: name.trim(), aggregation, weight: w, items: component?.items ?? [] })}>
            Save
          </Button>
        </>
      }
    >
      <div className={l.dialogBody}>
        <label className={l.field}>
          <span className="label-sm text-primary">Name</span>
          <Input aria-label="Component name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Lab record" />
        </label>
        <div className={l.fieldRow}>
          <label className={l.field}>
            <span className="label-sm text-primary">Aggregation</span>
            <SelectField<Aggregation> label="Aggregation" value={aggregation} onChange={setAggregation} options={AGGREGATIONS.map((a) => ({ value: a, label: a }))} />
          </label>
          <label className={l.field}>
            <span className="label-sm text-primary">Weight (%)</span>
            <Input aria-label="Weight in percent" type="number" min={1} max={100} value={weight} onChange={(e) => setWeight(e.target.value)} />
          </label>
        </div>
        {otherWeight + (Number.isFinite(w) ? w : 0) > 100 && <p className="body-xs text-danger">Total would be {otherWeight + w}%. Lower this weight to {100 - otherWeight}% or less.</p>}
      </div>
    </Dialog>
  );
}

/**
 * Marks (By item, KAI LMS reference): edit marks inline, then publish to release them to students. Publishing is the
 * faculty's confirmation; KAI never changes a mark.
 */
function MarksEditor({ course, a, subs, onPublish }: { course: Course; a: Assessment; subs?: SubmissionState[]; onPublish: (n: number) => void }) {
  const { quizMarks } = useCourseAssessments(course.id);
  const max = a.kind === 'assignment' ? rubricTotal(a) : resultsOf(a, course, quizMarks?.[a.id]).max;
  const start: Record<string, string> = {};
  if (a.kind === 'assignment') (subs ?? []).forEach((x) => (start[x.studentId] = String(submissionTotal(x))));
  else resultsOf(a, course, quizMarks?.[a.id]).rows.forEach((r) => (start[r.student.id] = r.total === null ? '' : String(r.total)));
  const [marks, setMarks] = useState(start);
  const bad = Object.values(marks).some((v) => v !== '' && !(Number(v) >= 0 && Number(v) <= max));
  const publish = () => {
    let n = 0;
    if (a.kind === 'assignment') {
      (subs ?? []).forEach((x) => {
        const v = Number(marks[x.studentId]);
        if (marks[x.studentId] === '' || !Number.isFinite(v)) return;
        const per = a.rubric.map((r) => Math.round(((v * r.marks) / max) * 2) / 2);
        per[per.length - 1] += v - per.reduce((m, y) => m + y, 0);
        updateSubmission(course.id, a.id, x.studentId, { scores: per, status: 'confirmed', released: true, flagReviewed: true });
        n += 1;
      });
    } else {
      updateAssessment(course.id, a.id, { status: 'released' });
      n = Object.values(marks).filter((v) => v !== '').length;
    }
    onPublish(n);
  };
  return (
    <div className={p.box}>
      <div className={p.panelHead}>
        <div className={p.panelTitle}>
          <span className="label-md text-primary">{assessmentTitle(a)}</span>
          <span className="body-xs text-secondary">Edit marks inline, then publish to release them to students</span>
        </div>
        <Button size="sm" variant="primary" icon={null} disabled={bad} onClick={publish}>
          Publish marks
        </Button>
      </div>
      <div className={p.files}>
        {course.roster.map((r) => (
          <label key={r.id} className={p.file}>
            <Avatar initials={r.name.split(' ').map((w) => w[0]).join('').slice(0, 2)} size="sm" />
            <span className={p.fileText}>
              <span className="label-md">{r.name}</span>
              <span className="body-xs text-tertiary">{r.roll}</span>
            </span>
            <input
              className={cx(p.markInput, 'tabular')}
              inputMode="decimal"
              aria-label={`Mark for ${r.name}, out of ${max}`}
              placeholder="–"
              value={marks[r.id] ?? ''}
              disabled={!(r.id in marks)}
              onChange={(e) => setMarks({ ...marks, [r.id]: e.target.value })}
            />
            <span className="body-xs text-secondary">/ {max}</span>
          </label>
        ))}
      </div>
      {bad && <p className="body-xs text-danger">Marks must be between 0 and {max}.</p>}
    </div>
  );
}
