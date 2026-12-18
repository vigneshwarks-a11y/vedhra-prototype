import { useState } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge, type BadgeTone } from '@/components/primitives';
import { Card } from '@/components/composites';
import t from '@/components/table.module.css';
import { usePublishedTimetable, type Slot } from '@/data/shared/publishedTimetable';
import s from './journey.module.css';

export const fmtDate = (at: number) => new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

const KIND_TONE: Record<Slot['kind'], BadgeTone> = { Lecture: 'neutral', Lab: 'info', Tutorial: 'ai' };

/**
 * The timetable an admin approved and published (admin portal → Timetable agent → Publish). Shown on the faculty
 * and student timetable screens with the reader's own week; nothing renders until it is published.
 */
export function PublishedWeek({ who, defaultOpen = true }: { who: 'faculty' | 'student'; defaultOpen?: boolean }) {
  const tt = usePublishedTimetable();
  const [open, setOpen] = useState(defaultOpen);
  if (!tt) return null;
  const week = who === 'faculty' ? tt.facultyWeek : tt.studentWeek;
  return (
    <Card className={s.notice} aria-labelledby="published-tt">
      <div className={s.noticeHead}>
        <span className={s.noticeIcon} aria-hidden="true">
          <Icon name="calendar" size={16} />
        </span>
        <div className={s.noticeText}>
          <h2 id="published-tt" className="heading-sm text-primary">
            {tt.semester} timetable published by {tt.by} on {fmtDate(tt.at)}
          </h2>
          <p className="body-sm text-secondary">
            {who === 'faculty' ? 'Your teaching week' : 'Your class week'} · {week.length} {week.length === 1 ? 'class' : 'classes'}
            {tt.summary ? ` · ${tt.summary}` : ''}
          </p>
        </div>
        <Button size="sm" icon={open ? 'chevron-up' : 'chevron-down'} onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          {open ? 'Hide week' : 'Show week'}
        </Button>
      </div>
      {open && (
        <div className={t.wrap}>
          <table className={`${t.table} ${t.dense}`}>
            <thead>
              <tr>
                <th scope="col">Day</th>
                <th scope="col">Time</th>
                <th scope="col">Course</th>
                {who === 'student' && <th scope="col">Faculty</th>}
                <th scope="col">Room</th>
                <th scope="col">Type</th>
              </tr>
            </thead>
            <tbody>
              {week.map((w, i) => (
                <tr key={`${w.day}-${w.time}-${i}`}>
                  <td className={s.dayCell}>{w.day}</td>
                  <td className="tabular">{w.time}</td>
                  <td>{w.course}</td>
                  {who === 'student' && <td>{w.faculty}</td>}
                  <td>{w.room}</td>
                  <td>
                    <Badge tone={KIND_TONE[w.kind] ?? 'neutral'}>{w.kind}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
