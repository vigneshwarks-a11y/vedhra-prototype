import { KaiTaskButton } from '@/screens/shared/kaiTask/KaiTaskButton';
import { InfoTip } from '@/components/InfoTip';
import { useCallback, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { Avatar, Badge } from '@/components/primitives';
import { StatStrip } from '@/components/composites';
import { Dialog, EmptyState, Toast, Tabs } from '@/components/controls';
import t from '@/components/table.module.css';
import { useKaiLauncher } from '@/layout/KaiContext';
import type { Course } from '@/data/courses.sample';
import { CourseNotFound, CourseShell, findCourse } from './CourseShell';
import { useCourseAssessments } from './assessmentStore';
import { participantsOf, type Participant } from './participants';
import l from './lms.module.css';
import s from './CourseParticipants.module.css';
import { DateField } from '@/components/DateField';

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');
type Role = 'all' | 'students' | 'staff';
type ToastState = { message: string; undo?: () => void } | null;
type Enrolment = { role: Participant['role']; group: string; status: 'Active' | 'Suspended'; ends: string };

const GROUPS = ['Group 1', 'Group 2'];

/**
 * Participants tab (`/courses/:courseId/participants`), following the KAI LMS faculty portal: a stat strip (students
 * enrolled, teaching assistants, average progress, below 50% progress), then "Participants · Showing N of N" with All ·
 * Students · Teaching staff, and one table with name and role, quizzes and assignments done out of those published,
 * forum posts, last access, progress and Enrolment (Edit · Remove, both confirmed).
 */
export function CourseParticipants() {
  const course = findCourse(useParams().courseId);
  if (!course) return <CourseNotFound />;
  return <Participants key={course.id} course={course} />;
}

function Participants({ course }: { course: Course }) {
  const [people, setPeople] = useState<Participant[]>(() => participantsOf(course));
  const { items, submissions } = useCourseAssessments(course.id);
  const [role, setRole] = useState<Role>('all');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [editing, setEditing] = useState<Participant | null>(null);
  const [removing, setRemoving] = useState<Participant | null>(null);
  const [toast, setToast] = useState<ToastState>(null);
  const closeToast = useCallback(() => setToast(null), []);
  useKaiLauncher({ context: `About ${course.code} participants`, suggestions: ['Who has not logged in this week?', 'Who is below 50% progress?'] });

  const quizzes = items.filter((i) => i.kind === 'quiz' && i.status !== 'draft');
  const assignments = items.filter((i) => i.kind === 'assignment' && i.status !== 'draft');
  const students = people.filter((p) => p.role === 'Student');
  const tas = people.filter((p) => p.role === 'TA');
  const rows = people.filter((p) => role === 'all' || (role === 'students' ? p.role === 'Student' : p.role !== 'Student'));
  const withProgress = students.filter((p) => p.progress !== null);
  const avg = withProgress.length ? Math.round(withProgress.reduce((n, p) => n + (p.progress ?? 0), 0) / withProgress.length) : null;
  const below50 = withProgress.filter((p) => (p.progress ?? 0) < 50).length;

  /** Quizzes attempted: closed or open quizzes, less for students with low attendance (sample). */
  const quizDone = (p: Participant) => {
    const open = quizzes.filter((q) => q.status !== 'scheduled');
    return (p.attendance ?? 100) < 70 ? Math.max(0, open.length - 1) : open.length;
  };
  /** Assignments submitted: from the submissions on each published assignment. */
  const asgDone = (p: Participant) => assignments.filter((a) => (submissions[a.id] ?? []).some((x) => x.studentId === p.id)).length;
  const low = (done: number, of: number) => of > 0 && done / of < 0.5;

  const toggle = (id: string) =>
    setSelected((cur) => {
      const next = new Set(cur);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const allOn = rows.length > 0 && rows.every((p) => selected.has(p.id));

  const saveEnrolment = (p: Participant, e: Enrolment) => {
    const before = people;
    setPeople((list) =>
      list.map((x) =>
        x.id === p.id ? { ...x, role: e.role, group: e.group, detail: x.role === 'Student' && e.role === 'Student' ? x.detail.replace(/Group \d/, e.group) : x.detail, suspended: e.status === 'Suspended' } : x,
      ),
    );
    setEditing(null);
    setToast({ message: `Enrolment updated for ${p.name}`, undo: () => setPeople(before) });
  };
  const remove = (p: Participant) => {
    const before = people;
    setPeople((list) => list.filter((x) => x.id !== p.id));
    setSelected((cur) => {
      const next = new Set(cur);
      next.delete(p.id);
      return next;
    });
    setRemoving(null);
    setToast({ message: `${p.name} removed from ${course.code}`, undo: () => setPeople(before) });
  };

  return (
    <CourseShell course={course} tab="participants" crumb="Participants" actions={<KaiTaskButton task={`${course.id}-participants`} />}>
      <StatStrip
        label={`${course.code} participants at a glance`}
        stats={[
          { label: 'Students enrolled', value: String(students.length) },
          { label: 'Teaching assistants', value: String(tas.length) },
          { label: 'Average progress', value: avg === null ? '—' : `${avg}%` },
          { label: 'Below 50% progress', value: String(below50), tone: below50 ? 'warning' : undefined },
        ]}
      />
      <section className={l.listCard} aria-labelledby="ppl-title">
        <div className={s.head}>
          <div className={s.headText}>
            <h2 id="ppl-title" className="heading-sm text-primary">
              Participants
            </h2>
            <p className="body-sm text-secondary">
              {rows.length} of {people.length}
              {selected.size > 0 ? ` · ${selected.size} selected` : ''} <InfoTip>Progress = sessions attended, materials opened and assessments attempted.</InfoTip>
            </p>
          </div>
          <Tabs<Role>
            label="Show"
            value={role}
            onChange={setRole}
            items={[
              { id: 'all', label: 'All' },
              { id: 'students', label: 'Students' },
              { id: 'staff', label: 'Teaching staff' },
            ]}
          />
        </div>
        {rows.length === 0 ? (
          <div className={l.empty}>
            <EmptyState
              icon="users"
              title={role === 'staff' ? 'No teaching staff listed' : 'No students enrolled yet'}
              body={role === 'staff' ? 'Teaching staff appear here once the academic office assigns them.' : 'Students appear here when enrolment closes.'}
            />
          </div>
        ) : (
          <div className={s.frame}>
            <div className={l.tableWrap}>
              <table className={cx(t.table, s.table, s.tableTight)}>
                <thead>
                  <tr>
                    <th scope="col" className={s.checkCol}>
                      <Checkbox
                        checked={allOn}
                        indeterminate={!allOn && rows.some((p) => selected.has(p.id))}
                        onChange={() => setSelected(allOn ? new Set() : new Set(rows.map((p) => p.id)))}
                        aria-label="Select all participants"
                      />
                    </th>
                    <th scope="col">Name</th>
                    <th scope="col" className={t.num}>
                      Quizzes
                    </th>
                    <th scope="col" className={t.num}>
                      Assignments
                    </th>
                    <th scope="col" className={t.num}>
                      Forum posts
                    </th>
                    <th scope="col">Last access</th>
                    <th scope="col">Progress</th>
                    <th scope="col">Enrolment</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((p) => {
                    const student = p.role === 'Student';
                    const q = quizDone(p);
                    const a = asgDone(p);
                    const detail = student ? `${p.roll} · ${p.group}` : p.detail;
                    return (
                      <tr key={p.id}>
                        <td className={s.checkCol}>
                          <Checkbox checked={selected.has(p.id)} onChange={() => toggle(p.id)} aria-label={`Select ${p.name}`} />
                        </td>
                        <td>
                          <div className={l.person}>
                            <Avatar initials={p.initials} size="md" className={cx(s.avatar, !student && s.avatarStaff)} />
                            <div className={cx(s.nameCell, s.nameTight)}>
                              {student ? (
                                <Link to={`/students/${course.id}/${p.id}`} className={cx('label-md', l.titleLink)}>
                                  {p.name}
                                </Link>
                              ) : (
                                <span className="label-md text-primary">{p.name}</span>
                              )}
                              <span className={s.roleLine}>
                                <Badge tone={p.role === 'Faculty' ? 'info' : p.role === 'TA' ? 'success' : 'neutral'}>{p.role}</Badge>
                                <span className="body-xs text-tertiary">{detail}</span>
                                {p.suspended && <Badge tone="warning">Suspended</Badge>}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className={cx(t.num, student && low(q, quizzes.length) && 'text-danger')}>{student ? `${q} / ${quizzes.length}` : '—'}</td>
                        <td className={cx(t.num, student && low(a, assignments.length) && 'text-danger')}>{student ? `${a} / ${assignments.length}` : '—'}</td>
                        <td className={cx(t.num, student && p.posts <= 1 && 'text-warning')}>{student ? `${p.posts} ${p.posts === 1 ? 'post' : 'posts'}` : '—'}</td>
                        <td className={cx('tabular', l.nowrap)}>{p.lastAccess}</td>
                        <td>
                          {p.progress === null ? (
                            <span className="text-tertiary">—</span>
                          ) : (
                            <div className={l.progressCell}>
                              <span className={s.track} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={p.progress} aria-label={`${p.name} progress`}>
                                <span className={cx(s.fill, p.progress < 50 ? s.fillBad : p.progress < 75 ? s.fillWarn : undefined)} style={{ width: `${p.progress}%` }} />
                              </span>
                              <span className="body-xs tabular text-secondary">{p.progress}%</span>
                            </div>
                          )}
                        </td>
                        <td>
                          <div className={s.enrolActions}>
                            <Button size="sm" onClick={() => setEditing(p)} aria-label={`Edit enrolment · ${p.name}`}>
                              Edit
                            </Button>
                            <Button
                              size="sm"
                              className={s.danger}
                              onClick={() => setRemoving(p)}
                              aria-label={`Remove ${p.name}`}
                              disabled={p.id === 'staff-mk'}
                              title={p.id === 'staff-mk' ? 'The course lead can’t be removed here' : undefined}
                            >
                              Remove
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {editing && <EnrolmentDialog course={course} p={editing} onClose={() => setEditing(null)} onSave={(e) => saveEnrolment(editing, e)} />}
      {removing && (
        <Dialog
          open
          onClose={() => setRemoving(null)}
          title="Delete participant?"
          description={`“${removing.name}” will be removed from this course. They lose access to this course but keep their account.`}
          footer={
            <>
              <Button onClick={() => setRemoving(null)}>Cancel</Button>
              <Button variant="danger" onClick={() => remove(removing)}>
                Delete
              </Button>
            </>
          }
        />
      )}
      {toast && <Toast message={toast.message} tone="success" onClose={closeToast} action={toast.undo ? { label: 'Undo', onClick: () => (toast.undo?.(), setToast(null)) } : undefined} />}
    </CourseShell>
  );
}

function EnrolmentDialog({ course, p, onClose, onSave }: { course: Course; p: Participant; onClose: () => void; onSave: (e: Enrolment) => void }) {
  const [role, setRole] = useState<Participant['role']>(p.role);
  const [group, setGroup] = useState(GROUPS.includes(p.group) ? p.group : GROUPS[0]);
  const [status, setStatus] = useState<Enrolment['status']>(p.suspended ? 'Suspended' : 'Active');
  const [ends, setEnds] = useState('2027-02-28');
  return (
    <Dialog
      open
      onClose={onClose}
      title={`Edit enrolment · ${p.name}`}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={() => onSave({ role, group, status, ends })}>
            Save changes
          </Button>
        </>
      }
    >
      <div className={s.form}>
        <label className={s.field}>
          <span className="label-md text-primary">Role in {course.code}</span>
          <select className={s.control} value={role} onChange={(e) => setRole(e.target.value as Participant['role'])}>
            <option value="Student">Student</option>
            <option value="TA">TA</option>
            <option value="Faculty">Faculty</option>
          </select>
        </label>
        <label className={s.field}>
          <span className="label-md text-primary">Tutorial group</span>
          <select className={s.control} value={group} onChange={(e) => setGroup(e.target.value)}>
            {GROUPS.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </label>
        <label className={s.field}>
          <span className="label-md text-primary">Enrolment status</span>
          <select className={s.control} value={status} onChange={(e) => setStatus(e.target.value as Enrolment['status'])}>
            <option value="Active">Active</option>
            <option value="Suspended">Suspended (keeps work, no access)</option>
          </select>
        </label>
        <div className={s.field}>
          <DateField label="Access ends" value={ends} onChange={setEnds} />
        </div>
        <InfoTip>Changing the group moves the student to the other group’s quiz windows and lab slots from today. Past marks don’t change.</InfoTip>
      </div>
    </Dialog>
  );
}
