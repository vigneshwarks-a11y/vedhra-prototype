import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { Badge, Progress, type ProgressTone } from '@/components/primitives';
import { StatStrip } from '@/components/composites';
import { BackLink, EmptyState } from '@/components/controls';
import { attendancePct, formatPct, isAtRisk, type RosterCourse, type StudentSample } from '@/data/students.sample';
import { cx } from './parts';
import s from './students.module.css';

/** Router state carried from the roster to New message. */
export type MessageState = { recipients: string[] };

export function toneFor(pct: number): ProgressTone {
  if (pct < 75) return 'danger';
  if (pct < 80) return 'warning';
  return 'success';
}

/** Back link, course title and summary strip (shared by F05.1 and F05.2). */
export function CourseTop({ course }: { course: RosterCourse }) {
  const atRisk = course.students.filter((st) => isAtRisk(st, course)).length;
  return (
    <>
      {/* Figma F05.1a page header: back link, title (heading-xl), meta, 4px apart */}
      <div className={s.courseHeading}>
        <BackLink to="/students">My Students</BackLink>
        <h1 className="heading-xl text-primary">{course.name}</h1>
        <p className="body-xs text-secondary">
          {course.code} · {course.section} · Semester {course.semester}
        </p>
      </div>
      <StatStrip
        variant="compact"
        label={`${course.name} summary`}
        stats={[
          { label: 'Students', value: String(course.students.length) },
          { label: 'Sessions marked', value: String(course.sessionsMarked) },
          { label: 'At risk', value: String(atRisk), meta: 'Below 75%', tone: atRisk ? 'danger' : undefined },
        ]}
      />
    </>
  );
}

/** Roster card: selection bar (select all with indeterminate state) + one row per student. */
export function RosterTable({
  course,
  selected,
  onSelect,
}: {
  course: RosterCourse;
  selected: string[];
  onSelect: (ids: string[]) => void;
}) {
  const navigate = useNavigate();
  const all = course.students.map((st) => st.id);
  const count = selected.length;
  const allOn = count > 0 && count === all.length;

  const toggle = (id: string) => onSelect(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  const send = (ids: string[]) => navigate(`/students/${course.id}/message`, { state: { recipients: ids } satisfies MessageState });

  if (!course.students.length) {
    return (
      <div className={s.emptyCard}>
        <EmptyState icon="users" title="No students yet" body="The roster for this course is not published yet. Students will appear here once enrolment closes." />
      </div>
    );
  }

  return (
    <section className={s.roster} aria-label={`${course.name} roster`}>
      <div className={s.selectionBar}>
        {/* Figma F05.1 / F05.1a (94:10840): text actions, no header checkbox */}
        <button type="button" className={cx('label-md', s.textButton, s.linkButton)} onClick={() => onSelect(all)} aria-disabled={allOn || undefined}>
          Select all
        </button>
        <button type="button" className={cx('label-md', s.textButton)} onClick={() => onSelect([])} disabled={count === 0}>
          Clear
        </button>
        <span className={cx('body-sm text-secondary', s.grow)} aria-live="polite">
          {count} selected
          {count === 0 && <span className="text-tertiary"> · tick students to send to a few</span>}
        </span>
        <Button size="sm" icon="send" onClick={() => send(selected)} disabled={count === 0} title={count === 0 ? 'Select students first' : undefined}>
          Send to selected
        </Button>
        <Button size="sm" icon="message" onClick={() => send(all)}>
          Send to all
        </Button>
      </div>
      <table className={s.rosterTable}>
        <thead className="visually-hidden">
          <tr>
            <th scope="col">Select</th>
            <th scope="col">Student</th>
            <th scope="col">Attendance</th>
            <th scope="col">Details</th>
          </tr>
        </thead>
        <tbody>
          {course.students.map((st) => (
            <StudentRow
              key={st.id}
              st={st}
              course={course}
              checked={selected.includes(st.id)}
              onToggle={() => toggle(st.id)}
              onOpen={() => navigate(`/students/${course.id}/${st.id}`)}
            />
          ))}
        </tbody>
      </table>
    </section>
  );
}

function StudentRow({
  st,
  course,
  checked,
  onToggle,
  onOpen,
}: {
  st: StudentSample;
  course: RosterCourse;
  checked: boolean;
  onToggle: () => void;
  onOpen: () => void;
}) {
  const pct = attendancePct(st, course);
  const risk = isAtRisk(st, course);
  return (
    <tr className={s.row} onClick={onOpen}>
      <td className={s.cellCheck} onClick={(e) => e.stopPropagation()}>
        <Checkbox aria-label={`Select ${st.name}`} checked={checked} onChange={onToggle} />
      </td>
      <th scope="row" className={s.cellName}>
        <span className={s.nameLine}>
          <span className="label-md text-primary">{st.name}</span>
          {risk && <Badge tone="danger">At risk</Badge>}
        </span>
        <span className="body-xs text-secondary">
          {st.roll} · {st.email}
        </span>
      </th>
      <td className={s.cellAttendance}>
        <span className={s.attendance}>
          <Progress value={pct} tone={toneFor(pct)} width={120} label={`${st.name} attendance`} />
          <span className={cx('label-md tabular', s.pct, risk ? 'text-danger' : 'text-primary')}>{formatPct(pct)}</span>
        </span>
      </td>
      <td className={s.cellAction} onClick={(e) => e.stopPropagation()}>
        <Button size="sm" to={`/students/${course.id}/${st.id}`} aria-label={`View details for ${st.name}`}>
          View details
        </Button>
      </td>
    </tr>
  );
}
