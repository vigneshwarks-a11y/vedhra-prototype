import { useCallback, useMemo, useState } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { EmptyState, Toast } from '@/components/controls';
import t from '@/components/table.module.css';
import { useKai, useKaiLauncher } from '@/layout/KaiContext';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import type { CourseId } from '@/data/attendance.sample';
import { KaiInsight } from '@/components/composites';
import { KaiTaskPanel } from '@/components/kai/KaiTaskPanel';
import { TextArea } from '@/components/controls';
import { AttendanceHeader } from './AttendanceChrome';
import { countStatuses, effectiveSessions, pct, studentRate, useAttendanceState, useCourseParam } from './attendanceStore';
import s from './AttendanceHistory.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

const LAUNCHER = {
  context: 'About attendance history',
  suggestions: ['Why are Wednesdays low?', 'Who missed the most sessions this term?'] as [string, string],
};

type SortKey = 'date' | 'present' | 'absent' | 'leave';

/** F03.3 Attendance · History (Figma 75:2690) */
export function AttendanceHistory() {
  usePageBreadcrumb('Attendance / History');
  useKaiLauncher(LAUNCHER);
  const { ask } = useKai();
  const { course, setCourse, query } = useCourseParam();
  const st = useAttendanceState();
  const sessions = useMemo(() => effectiveSessions(course, st), [course, st]);

  const [sort, setSort] = useState<{ key: SortKey; dir: 'asc' | 'desc' }>({ key: 'date', dir: 'desc' });
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [checkIn, setCheckIn] = useState('');
  const [dismissed, setDismissed] = useState<Set<CourseId>>(new Set());
  const [toast, setToast] = useState<{ message: string; undo?: () => void } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);

  const rows = useMemo(() => {
    const withCounts = sessions.map((x) => ({ ...x, counts: countStatuses(x.statuses) }));
    const dir = sort.dir === 'asc' ? 1 : -1;
    return withCounts.sort((p, q) => {
      const diff = sort.key === 'date' ? p.date.localeCompare(q.date) : p.counts[sort.key] - q.counts[sort.key];
      return diff !== 0 ? diff * dir : q.date.localeCompare(p.date);
    });
  }, [sessions, sort]);

  const insight = course.historyInsight && !dismissed.has(course.id) ? course.historyInsight : null;
  const highlightWed = !!insight;

  const toggleSort = (key: SortKey) =>
    setSort((cur) => (cur.key === key ? { key, dir: cur.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'desc' }));

  const dismiss = () => {
    const id = course.id;
    setDismissed((d) => new Set(d).add(id));
    setToast({
      message: 'Insight dismissed',
      undo: () => {
        setDismissed((d) => {
          const n = new Set(d);
          n.delete(id);
          return n;
        });
        setToast(null);
      },
    });
  };

  const header = (key: SortKey, label: string) => {
    const active = sort.key === key;
    return (
      <th scope="col" className={key === 'date' ? s.sessionCol : s.numCol} aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
        <button type="button" className={cx(s.sortButton, active && s.sortActive)} onClick={() => toggleSort(key)}>
          {label}
          {active && <Icon name={sort.dir === 'asc' ? 'chevron-up' : 'chevron-down'} size={12} />}
        </button>
      </th>
    );
  };

  return (
    <>
      <AttendanceHeader view="history" courseId={course.id} onCourseChange={setCourse} query={query} />

      {insight && (
        <KaiInsight
          headingLevel={2}
          source={insight.source}
          title={insight.title}
          action={{
            label: 'Draft check-ins with KAI',
            onClick: () => {
              setCheckIn(
                `Hi,\n\nI noticed you have missed a few of our Wednesday 09:00 ${course.code} lectures this term. Is anything making that slot hard to attend? If it helps, we can meet after Thursday's class to plan how to catch up.\n\nRegards`,
              );
              setCheckInOpen(true);
            },
          }}
          dismissLabel="Dismiss"
          onDismiss={dismiss}
        >
          {(
            <ul className={s.students} aria-label="Students with Wednesday absences">
              {insight.students.map((x) => {
                const stu = course.roster.find((r) => r.id === x.studentId)!;
                return (
                  <li key={x.studentId} className={s.studentRow}>
                    <div className={s.twoLine}>
                      <span className="label-md text-primary">{stu.name}</span>
                      <span className="body-xs text-secondary">
                        {stu.roll} · {x.detail} · {pct(studentRate(sessions, stu.id), 1)} overall
                      </span>
                    </div>
                    <Button size="sm" variant="secondary" onClick={() => ask(`Why does ${stu.name} miss Wednesday lectures?`)}>
                      Ask KAI why
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </KaiInsight>
      )}

      {insight && (
        <KaiTaskPanel
          open={checkInOpen}
          onClose={() => setCheckInOpen(false)}
          title="Check-ins for Wednesday absences"
          context={`Attendance · uses ${course.code} attendance and leave records`}
          command={`Draft a check-in to the ${insight.students.length} students who keep missing Wednesday lectures.`}
          steps={[
            { text: `Read ${sessions.length} recorded sessions for ${course.code}` },
            { text: `Found ${insight.students.length} students with repeated Wednesday absences` },
            { text: 'Checked approved leave so no one is flagged for an excused absence' },
          ]}
          resultTitle="Check-in draft"
          preview={
            <>
              <p className="body-xs text-secondary">
                To {insight.students.map((x) => course.roster.find((r) => r.id === x.studentId)?.name).filter(Boolean).join(', ')} · sent separately
              </p>
              <TextArea aria-label="Check-in message" rows={7} value={checkIn} onChange={(e) => setCheckIn(e.target.value)} />
            </>
          }
          confirmLabel="Save drafts"
          blocked={!checkIn.trim()}
          onConfirm={() => {
            setCheckInOpen(false);
            setToast({ message: `${insight.students.length} check-in drafts saved · nothing sent yet` });
          }}
          editLabel="Discard"
          onEdit={() => setCheckInOpen(false)}
          footnote="Nothing is sent until you send each draft."
        />
      )}

      {rows.length === 0 ? (
        <div className={t.wrap}>
          <EmptyState icon="calendar" title="No recorded sessions yet" body={`Sessions you mark for ${course.name} show up here.`} />
        </div>
      ) : (
        <div className={t.wrap}>
          <table className={t.table}>
            <caption className={s.srOnly}>
              {course.name} recorded sessions{highlightWed ? ', Wednesday sessions highlighted' : ''}
            </caption>
            <thead>
              <tr>
                {header('date', 'Session')}
                {header('present', 'Present')}
                {header('absent', 'Absent')}
                {header('leave', 'Leave')}
                <th scope="col" className={s.sourceCol}>
                  Source
                </th>
                <th scope="col" className={s.actionCol}>
                  <span className={s.srOnly}>Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className={cx(highlightWed && r.dateLabel.startsWith('Wed') && s.wedRow)}>
                  <th scope="row">
                    <span className={s.twoLine}>
                      <span className="label-md text-primary">{r.dateLabel}</span>
                      <span className="body-xs text-secondary">
                        {r.start} · {r.kind}
                      </span>
                    </span>
                  </th>
                  <td className="tabular">{r.counts.present}</td>
                  <td className="tabular">{r.counts.absent}</td>
                  <td className="tabular">{r.counts.leave}</td>
                  <td>
                    {r.local ? (
                      <Badge tone="info">Saved locally</Badge>
                    ) : r.edited ? (
                      <Badge tone="info">Edited (local)</Badge>
                    ) : (
                      <Badge tone="neutral">Demo record</Badge>
                    )}
                  </td>
                  <td>
                    <Button size="sm" variant="secondary" to={`/attendance/session/${r.id}${query}`} aria-label={`View or edit ${r.dateLabel} session`}>
                      View / edit
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {toast && (
        <Toast message={toast.message} action={toast.undo ? { label: 'Undo', onClick: toast.undo } : undefined} onClose={closeToast} />
      )}
    </>
  );
}
