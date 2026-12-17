import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '@/components/Icon';
import { Badge, IconButton, type BadgeTone } from '@/components/primitives';
import { Card, CardHeader } from '@/components/composites';
import { EmptyState, SegmentedControl, SelectField, InfoTip } from '@/components/controls';
import { Pager, usePaged } from '@/components/Pager';
import t from '@/components/table.module.css';
import { studentCourses } from '@/data/student/courses.sample';
import { TODAY } from '@/data/student/timetable.sample';
import { WEEK_MAX, WEEK_MIN, dateWiseRows, dayLabel, getLeaves, iso, isoLabel, slotsFor, weekRange, type LogRow, type LogStatus } from '@/data/student/attendanceLog.sample';
import s from './attendanceViews.module.css';
import { DateField } from '@/components/DateField';

const TONE: Record<LogStatus, BadgeTone> = { Present: 'success', Absent: 'danger', Late: 'warning', 'Duty leave': 'info', Upcoming: 'neutral' };

/** Calendar: Month or Week, like a calendar app. Month shows each day's classes as coloured marks; pick a day to see them. */
export function CalendarView() {
  const [mode, setMode] = useState<'month' | 'week'>('month');
  const [week, setWeek] = useState(0);
  return (
    <div className={s.calWrap}>
      <SegmentedControl<'month' | 'week'>
        label="Calendar view"
        value={mode}
        onChange={setMode}
        items={[
          { id: 'month', label: 'Month' },
          { id: 'week', label: 'Week' },
        ]}
      />
      {mode === 'month' ? (
        <MonthView
          onWeek={(w) => {
            setWeek(w);
            setMode('week');
          }}
        />
      ) : (
        <WeekView week={week} setWeek={setWeek} />
      )}
    </div>
  );
}

// Every class in the log (2 Nov to 11 Dec), by date
const ALL_ROWS: LogRow[] = Array.from({ length: WEEK_MAX - WEEK_MIN + 1 }, (_, i) => slotsFor(WEEK_MIN + i)).flat();
const BY_DAY = ALL_ROWS.reduce<Record<string, LogRow[]>>((m, r) => ((m[r.iso] ??= []).push(r), m), {});
const MONTHS = [new Date(2026, 10, 1), new Date(2026, 11, 1)];
const TODAY_ISO = '2026-12-02';

function MonthView({ onWeek }: { onWeek: (week: number) => void }) {
  const [mi, setMi] = useState(1);
  const [picked, setPicked] = useState(TODAY_ISO);
  const first = MONTHS[mi];
  const lead = (first.getDay() + 6) % 7; // Monday first
  const daysIn = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const cells = Array.from({ length: Math.ceil((lead + daysIn) / 7) * 7 }, (_, i) => {
    const day = i - lead + 1;
    return day >= 1 && day <= daysIn ? new Date(first.getFullYear(), first.getMonth(), day) : null;
  });
  const monthRows = ALL_ROWS.filter((r) => r.date.getMonth() === first.getMonth() && r.status !== 'Upcoming');
  const count = (st: LogStatus) => monthRows.filter((r) => r.status === st).length;
  const dayRows = BY_DAY[picked] ?? [];
  const weekOf = (d: Date) => Math.floor((d.getTime() - new Date(2026, 10, 30).getTime()) / (7 * 864e5));

  return (
    <div className={s.monthLayout}>
      <Card>
        <div className={s.weekHead}>
          <IconButton icon="chevron-left" iconSize={20} appearance="secondary" aria-label="Previous month" disabled={mi === 0} onClick={() => setMi(mi - 1)} />
          <h2 className="heading-sm text-primary">{first.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</h2>
          <IconButton icon="chevron-right" iconSize={20} appearance="secondary" aria-label="Next month" disabled={mi === MONTHS.length - 1} onClick={() => setMi(mi + 1)} />
          <span className={s.grow} />
          <div className={s.legend}>
            {(['Present', 'Absent', 'Late', 'Duty leave'] as const).map((st) => (
              <Badge key={st} tone={TONE[st]}>
                {st} {count(st)}
              </Badge>
            ))}
          </div>
        </div>
        <div className={s.month} role="grid" aria-label="Attendance by day">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
            <span key={d} className={`caption-overline text-tertiary ${s.dow}`} role="columnheader">
              {d}
            </span>
          ))}
          {cells.map((d, i) => {
            if (!d) return <span key={i} className={s.dayEmpty} />;
            const k = iso(d);
            const rows = BY_DAY[k] ?? [];
            const absent = rows.some((r) => r.status === 'Absent');
            return (
              <button
                key={k}
                type="button"
                role="gridcell"
                aria-selected={picked === k}
                className={`${s.day} ${picked === k ? s.daySel : ''} ${k === TODAY_ISO ? s.dayToday : ''} ${absent ? s.dayAbsent : ''}`}
                onClick={() => setPicked(k)}
                aria-label={`${dayLabel(d)}: ${rows.length ? rows.map((r) => `${r.course} ${r.status}`).join(', ') : 'no classes'}`}
              >
                <span className="label-sm tabular">{d.getDate()}</span>
                {rows.length > 0 && (
                  <span className={s.marks}>
                    {rows.map((r) => (
                      <span key={r.id} className={s.mark} data-status={r.status} />
                    ))}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </Card>
      <Card>
        <CardHeader title={isoLabel(picked)} />
        <div className={s.dayList}>
          {dayRows.length === 0 ? (
            <p className="body-sm text-secondary">No classes on this day.</p>
          ) : (
            dayRows.map((r) => (
              <div key={r.id} className={`${s.slot} ${r.status === 'Absent' ? s.slotAbsent : ''}`}>
                <span className="body-xs text-tertiary tabular">
                  {r.time} · {r.room}
                </span>
                <span className="label-md text-primary">{r.course}</span>
                <Badge tone={TONE[r.status]}>{r.status}</Badge>
              </div>
            ))
          )}
          {dayRows.length > 0 && (
            <button type="button" className={`label-sm ${s.link}`} onClick={() => onWeek(weekOf(new Date(`${picked}T00:00`)))}>
              See this week
            </button>
          )}
        </div>
      </Card>
    </div>
  );
}

/** Week view: one week's timetable with attendance per class */
export function WeekView({ week, setWeek }: { week: number; setWeek: (w: number) => void }) {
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
