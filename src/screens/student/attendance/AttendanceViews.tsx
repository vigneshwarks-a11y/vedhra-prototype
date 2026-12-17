import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '@/components/Icon';
import { Badge, IconButton, type BadgeTone } from '@/components/primitives';
import { Card, CardHeader } from '@/components/composites';
import { EmptyState, SelectField, InfoTip } from '@/components/controls';
import { Pager, usePaged } from '@/components/Pager';
import t from '@/components/table.module.css';
import { studentCourses } from '@/data/student/courses.sample';
import { TODAY } from '@/data/student/timetable.sample';
import { WEEK_MAX, WEEK_MIN, dateWiseRows, dayLabel, getLeaves, isoLabel, slotsFor, weekRange, type LogStatus } from '@/data/student/attendanceLog.sample';
import s from './attendanceViews.module.css';
import { DateField } from '@/components/DateField';

const TONE: Record<LogStatus, BadgeTone> = { Present: 'success', Absent: 'danger', Late: 'warning', 'Duty leave': 'info', Upcoming: 'neutral' };

/** Week view: this week's timetable with attendance per class */
export function WeekView() {
  const [week, setWeek] = useState(0);
  const rows = slotsFor(week);
  const days = [0, 1, 2, 3, 4].map((d) => rows.filter((r) => (r.date.getDay() + 6) % 7 === d));
  const count = (st: LogStatus) => rows.filter((r) => r.status === st).length;
  return (
    <Card>
      <div className={s.weekHead}>
        <IconButton icon="chevron-left" iconSize={20} appearance="secondary" aria-label="Previous week" disabled={week <= WEEK_MIN} onClick={() => setWeek(week - 1)} />
        <h2 className="heading-sm text-primary tabular">{weekRange(week)}</h2>
        <IconButton icon="chevron-right" iconSize={20} appearance="secondary" aria-label="Next week" disabled={week >= WEEK_MAX} onClick={() => setWeek(week + 1)} />
        {week !== 0 && (
          <button type="button" className={`label-sm ${s.link}`} onClick={() => setWeek(0)}>
            This week
          </button>
        )}
        <span className={s.grow} />
        <div className={s.legend}>
          {(['Present', 'Absent', 'Late', 'Duty leave'] as const).map((st) => (
            <Badge key={st} tone={TONE[st]}>
              {st} {count(st)}
            </Badge>
          ))}
        </div>
      </div>
      <div className={s.grid}>
        {days.map((list, d) => {
          const date = new Date(2026, 10, 30 + week * 7 + d);
          const today = week === 0 && d === TODAY;
          return (
            <div key={d} className={s.col}>
              <div className={`${s.colHead} ${today ? s.today : ''}`}>
                <span className="label-md text-primary">{dayLabel(date)}</span>
                {today && <Badge tone="info">Today</Badge>}
              </div>
              {list.map((r) => (
                <div key={r.id} className={`${s.slot} ${r.status === 'Absent' ? s.slotAbsent : ''}`}>
                  <span className="body-xs text-tertiary tabular">{r.time}</span>
                  <span className="label-md text-primary">{r.course}</span>
                  <span className="body-xs text-tertiary">{r.room}</span>
                  <Badge tone={TONE[r.status]}>{r.status}</Badge>
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </Card>
  );
}

/** Date-wise view: filterable table of every held session */
export function DateWiseView({ course, onCourse }: { course: string; onCourse: (id: string) => void }) {
  const [status, setStatus] = useState('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const list = dateWiseRows.filter((r) => (course === 'all' || r.courseId === course) && (status === 'all' || r.status === status) && (!from || r.iso >= from) && (!to || r.iso <= to));
  const paged = usePaged(list, [course, status, from, to], 10);
  const filtered = course !== 'all' || status !== 'all' || from || to;
  return (
    <Card>
      <CardHeader title="Sessions" />
      <div className={s.filters}>
        <SelectField label="Course" value={course} onChange={onCourse} options={[{ value: 'all', label: 'All courses' }, ...studentCourses.map((c) => ({ value: c.id, label: c.title }))]} active={course !== 'all'} />
        <SelectField
          label="Status"
          value={status}
          onChange={setStatus}
          options={[{ value: 'all', label: 'All statuses' }, ...(['Present', 'Absent', 'Late', 'Duty leave'] as const).map((x) => ({ value: x, label: x }))]}
          active={status !== 'all'}
        />
        <DateField label="From date" value={from} onChange={setFrom} max={to || undefined} />
        <DateField label="To date" value={to} onChange={setTo} min={from || undefined} />
        {filtered && (
          <button
            type="button"
            className={`label-sm ${s.link}`}
            onClick={() => {
              onCourse('all');
              setStatus('all');
              setFrom('');
              setTo('');
            }}
          >
            Clear
          </button>
        )}
        <span className={s.grow} />
        <span className="body-sm text-secondary tabular">{list.length} sessions</span>
      </div>
      {list.length === 0 ? (
        <EmptyState icon="calendar" title="No sessions match" />
      ) : (
        <>
          <table className={t.table}>
            <thead>
              <tr>
                <th>Date</th>
                <th>Course</th>
                <th>Session</th>
                <th>Faculty</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {paged.rows.map((r) => (
                <tr key={r.id}>
                  <td className="tabular">{dayLabel(r.date)}</td>
                  <td>{r.course}</td>
                  <td className="tabular">
                    {r.time} <span className="text-tertiary">· {r.kind}</span>
                  </td>
                  <td>{r.faculty}</td>
                  <td>
                    <Badge tone={TONE[r.status]}>{r.status}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pager paged={paged} noun="sessions" />
        </>
      )}
    </Card>
  );
}

const LEAVE_TONE = { Pending: 'warning', Approved: 'success', Rejected: 'danger' } as const;
const range = (a: string, b: string) => (a === b ? isoLabel(a) : `${isoLabel(a)} to ${isoLabel(b)}`);

/** Leave tab: my requests */
export function LeaveTab({ refresh }: { refresh?: number }) {
  const [, force] = useState(0);
  useEffect(() => force((n) => n + 1), [refresh]);
  const rows = getLeaves();
  return (
    <Card>
      <CardHeader title="My leave requests" />
      {rows.length === 0 ? (
        <EmptyState icon="calendar" title="No leave requests yet" />
      ) : (
        <table className={t.table}>
          <thead>
            <tr>
              <th>Type</th>
              <th>Dates</th>
              <th className={t.num}>Days</th>
              <th>
                <span className={s.reasonHead}>
                  Reason <InfoTip size={14}>Shown to your approver, Dr. Rao (HOD).</InfoTip>
                </span>
              </th>
              <th>Status</th>
              <th>
                <span className="visually-hidden">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((l) => (
              <tr key={l.id}>
                <td>
                  <span className="label-md text-primary">{l.type}</span>
                </td>
                <td className="tabular">{range(l.from, l.to)}</td>
                <td className={t.num}>{l.days}</td>
                <td className={s.reason}>{l.reason}</td>
                <td>
                  <Badge tone={LEAVE_TONE[l.status]}>{l.status}</Badge>
                </td>
                <td>
                  <div className={s.actions}>
                    <Link to={`/student/attendance/leave/${l.id}`} className={s.iconLink} aria-label={`View ${l.type} leave`}>
                      <Icon name="eye" size={16} />
                    </Link>
                    {l.status === 'Pending' && (
                      <Link to={`/student/attendance/leave/${l.id}?edit=1`} className={s.iconLink} aria-label={`Edit ${l.type} leave`}>
                        <Icon name="edit" size={16} />
                      </Link>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Card>
  );
}
