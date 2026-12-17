import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/Button';
import { useChartTip } from '@/components/ChartTip';
import { Checkbox } from '@/components/Checkbox';
import { Icon } from '@/components/Icon';
import { InfoTip } from '@/components/InfoTip';
import { Badge } from '@/components/primitives';
import { EmptyState, Toast } from '@/components/controls';
import { StatStrip } from '@/components/composites';
import { courseOrder, courses, demoNow, todaySessions, type CourseId } from '@/data/attendance.sample';
import { AttendanceHeader } from './AttendanceChrome';
import { attendanceActions, courseStats, pct, pendingSessions, studentRate, useAttendanceState, useCourseParam, type StatusMap } from './attendanceStore';
import t from '@/components/table.module.css';
import s from './AttendanceViews.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');
const TODAY = '2026-11-24';
const withCourse = (id: CourseId) => (id === 'psy301' ? '' : `?course=${id}`);
const dayDiff = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);

/* ───────────────────────── Today ───────────────────────── */

export function TodayView() {
  const { course, setCourse, query } = useCourseParam();
  const st = useAttendanceState();
  // Earlier sessions still unmarked come first, then today's classes.
  const overdue = courseOrder
    .flatMap((id) => pendingSessions(courses[id], st).map((p) => ({ ...p, courseId: id, course: courses[id], status: 'not-marked' as const })))
    .sort((a, b) => a.date.localeCompare(b.date));
  const rows = [
    ...overdue,
    ...todaySessions.map((x) => {
      const c = courses[x.courseId];
      const marked = !!x.seedMarked || !!st.saved[x.id];
      const status: 'marked' | 'not-marked' | 'upcoming' = marked ? 'marked' : x.start <= demoNow ? 'not-marked' : 'upcoming';
      return { ...x, course: c, status };
    }),
  ];
  const today = rows.filter((r) => r.date === TODAY);
  const n = (k: string) => rows.filter((r) => r.status === k).length;
  return (
    <>
      <AttendanceHeader view="today" courseId={course.id} onCourseChange={setCourse} query={query} />
      <StatStrip
        variant="compact"
        label="Today's sessions"
        stats={[
          { label: 'Sessions today', value: String(today.length) },
          { label: 'Marked today', value: String(today.filter((r) => r.status === 'marked').length), tone: 'success' },
          { label: 'Not marked', value: String(n('not-marked')), tone: n('not-marked') ? 'warning' : undefined },
          { label: 'Upcoming', value: String(n('upcoming')) },
        ]}
      />
      <div className={t.wrap}>
        <table className={t.table}>
          <thead>
            <tr>
              <th scope="col">When</th>
              <th scope="col">Course</th>
              <th scope="col">Type</th>
              <th scope="col">Room</th>
              <th scope="col">Status</th>
              <th scope="col" className={s.actionCol}>
                <span className="visually-hidden">Action</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="tabular label-md">
                  {r.date === TODAY ? 'Today' : r.dateLabel} · {r.start}-{r.end}
                </td>
                <td>
                  <span className="label-md">{r.course.name}</span> <span className="body-xs text-secondary">{r.course.code}</span>
                </td>
                <td>{r.kind}</td>
                <td>{r.room}</td>
                <td>
                  <Badge tone={r.status === 'marked' ? 'success' : r.status === 'not-marked' ? 'warning' : 'neutral'}>{r.status === 'marked' ? 'Marked' : r.status === 'not-marked' ? (r.date === TODAY ? 'Not marked' : 'Overdue') : 'Upcoming'}</Badge>
                </td>
                <td className={s.actionCol}>
                  <Button size="sm" variant={r.status === 'not-marked' ? 'primary' : 'secondary'} icon={r.status === 'marked' ? 'edit' : undefined} to={`/attendance/session/${r.id}${withCourse(r.courseId)}`}>
                    {r.status === 'marked' ? 'Edit' : r.status === 'upcoming' ? 'Mark early' : 'Mark'}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/* ───────────────────────── Pending ───────────────────────── */

export function PendingView() {
  const { course, setCourse, query } = useCourseParam();
  const st = useAttendanceState();
  const rows = useMemo(() => courseOrder.flatMap((id) => pendingSessions(courses[id], st).map((p) => ({ ...p, course: courses[id] }))).sort((a, b) => a.date.localeCompare(b.date)), [st]);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<string | null>(null);
  const closeToast = useCallback(() => setToast(null), []);
  const sel = rows.filter((r) => picked.has(r.id));
  const allOn = rows.length > 0 && sel.length === rows.length;

  const toggle = (id: string) =>
    setPicked((p) => {
      const n = new Set(p);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const markPresent = () => {
    sel.forEach((r) => {
      const map: StatusMap = {};
      r.course.roster.forEach((x) => (map[x.id] = 'present'));
      attendanceActions.saveSession(r.id, map);
    });
    setToast(`${sel.length} ${sel.length === 1 ? 'session' : 'sessions'} submitted with everyone present`);
    setPicked(new Set());
  };

  return (
    <>
      <AttendanceHeader view="pending" courseId={course.id} onCourseChange={setCourse} query={query} />
      {rows.length === 0 ? (
        <div className={s.card}>
          <EmptyState icon="check" title="Nothing pending" />
        </div>
      ) : (
        <>
          <div className={s.bulk}>
            <span className="label-md text-primary tabular" aria-live="polite">
              {sel.length ? `${sel.length} selected` : `${rows.length} not marked`}
            </span>
            <InfoTip>Oldest sessions first. Tick sessions to mark everyone present at once, or open one to mark students individually.</InfoTip>
            <span className={s.spacer} />
            <Button variant="primary" icon="check" disabled={!sel.length} onClick={markPresent}>
              Mark all present
            </Button>
          </div>
          <div className={t.wrap}>
            <table className={t.table}>
              <thead>
                <tr>
                  <th scope="col" className={s.checkCol}>
                    <Checkbox aria-label="Select all pending sessions" checked={allOn} indeterminate={sel.length > 0 && !allOn} onChange={() => setPicked(allOn ? new Set() : new Set(rows.map((r) => r.id)))} />
                  </th>
                  <th scope="col">Date</th>
                  <th scope="col">Course</th>
                  <th scope="col">Time</th>
                  <th scope="col">Type</th>
                  <th scope="col">Room</th>
                  <th scope="col">Overdue</th>
                  <th scope="col" className={s.actionCol}>
                    <span className="visually-hidden">Action</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const late = dayDiff(r.date, TODAY);
                  return (
                    <tr key={r.id}>
                      <td className={s.checkCol}>
                        <Checkbox aria-label={`Select ${r.course.name} ${r.dateLabel}`} checked={picked.has(r.id)} onChange={() => toggle(r.id)} />
                      </td>
                      <td className="label-md">{r.dateLabel}</td>
                      <td>
                        {r.course.name} <span className="body-xs text-secondary">{r.course.code}</span>
                      </td>
                      <td className="tabular">
                        {r.start}-{r.end}
                      </td>
                      <td>{r.kind}</td>
                      <td>{r.room}</td>
                      <td>
                        <Badge tone={late >= 3 ? 'danger' : 'warning'}>
                          {late} {late === 1 ? 'day' : 'days'}
                        </Badge>
                      </td>
                      <td className={s.actionCol}>
                        <Button size="sm" variant="primary" to={`/attendance/session/${r.id}${withCourse(r.course.id)}`}>
                          Mark
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
      {toast && <Toast message={toast} tone="success" onClose={closeToast} />}
    </>
  );
}

/* ───────────────────────── Trend ───────────────────────── */

const WEEKS = ['2026-10-19', '2026-10-26', '2026-11-02', '2026-11-09', '2026-11-16', '2026-11-23'];
const SERIES: Record<CourseId, string> = { psy301: 'var(--brand-600)', psy512: '#0d9488', psy503: '#9333ea' };
const monday = (iso: string) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
};
const weekLabel = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

const W = 720;
const H = 260;
const PAD = { l: 40, r: 16, t: 12, b: 28 };
const Y0 = 40;

export function TrendView() {
  const { course, setCourse, query } = useCourseParam();
  const st = useAttendanceState();
  const { bind, tipEl, activeId } = useChartTip();
  const hover = activeId === null ? null : Number(activeId);

  const data = useMemo(
    () =>
      courseOrder.map((id) => {
        const c = courses[id];
        const sessions = courseStats(c, st).sessions;
        const points = WEEKS.map((w) => {
          const inWeek = sessions.filter((x) => monday(x.date) === w);
          if (!inWeek.length) return null;
          const marks = inWeek.length * c.roster.length;
          const ok = inWeek.reduce((n, x) => n + Object.values(x.statuses).filter((v) => v === 'present' || v === 'late').length, 0);
          return ok / marks;
        });
        return { id, course: c, points };
      }),
    [st],
  );

  const risk = useMemo(
    () =>
      courseOrder
        .flatMap((id) => {
          const c = courses[id];
          const sessions = courseStats(c, st).sessions;
          return c.roster.map((stu) => ({ stu, course: c, rate: studentRate(sessions, stu.id) })).filter((r) => r.rate !== null && r.rate < 0.75);
        })
        .sort((a, b) => (a.rate ?? 0) - (b.rate ?? 0)),
    [st],
  );

  const x = (i: number) => PAD.l + ((W - PAD.l - PAD.r) * (i + 0.5)) / WEEKS.length;
  const y = (v: number) => PAD.t + (H - PAD.t - PAD.b) * (1 - (Math.max(v * 100, Y0) - Y0) / (100 - Y0));

  return (
    <>
      <AttendanceHeader view="trend" courseId={course.id} onCourseChange={setCourse} query={query} />
      <section className={s.card} aria-labelledby="att-trend">
        <div className={s.chartHead}>
          <h2 id="att-trend" className="heading-sm text-primary">
            Attendance by week
          </h2>
          <InfoTip>Share of marks present or late per course, by teaching week. Dashed line is the 75% exam threshold.</InfoTip>
          <ul className={s.legend}>
            {data.map((d) => (
              <li key={d.id} className="body-xs text-secondary">
                <span className={s.swatch} style={{ background: SERIES[d.id] }} />
                {d.course.code}
              </li>
            ))}
          </ul>
        </div>
        <div className={s.chartWrap}>
          <svg viewBox={`0 0 ${W} ${H}`} className={s.chart} role="img" aria-label="Weekly attendance percentage per course">
            {[50, 75, 100].map((v) => (
              <g key={v}>
                <line x1={PAD.l} x2={W - PAD.r} y1={y(v / 100)} y2={y(v / 100)} className={v === 75 ? s.threshold : s.grid} />
                <text x={PAD.l - 8} y={y(v / 100) + 4} textAnchor="end" className={s.axis}>
                  {v}%
                </text>
              </g>
            ))}
            {WEEKS.map((w, i) => (
              <text key={w} x={x(i)} y={H - 8} textAnchor="middle" className={s.axis}>
                {weekLabel(w)}
              </text>
            ))}
            {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={PAD.t} y2={H - PAD.b} className={s.cursor} />}
            {data.map((d) => {
              const pts = d.points.map((p, i) => (p === null ? null : ([x(i), y(p)] as const)));
              const path = pts
                .filter(Boolean)
                .map((p, i) => `${i ? 'L' : 'M'}${p![0]},${p![1]}`)
                .join(' ');
              return (
                <g key={d.id}>
                  <path d={path} fill="none" stroke={SERIES[d.id]} strokeWidth={2} strokeLinejoin="round" />
                  {pts.map((p, i) => p && <circle key={i} cx={p[0]} cy={p[1]} r={hover === i ? 5 : 3.5} fill="#fff" stroke={SERIES[d.id]} strokeWidth={2} />)}
                </g>
              );
            })}
            {WEEKS.map((w, i) => (
              <rect
                key={w}
                x={x(i) - (W - PAD.l - PAD.r) / WEEKS.length / 2}
                y={PAD.t}
                width={(W - PAD.l - PAD.r) / WEEKS.length}
                height={H - PAD.t - PAD.b}
                fill="transparent"
                {...bind(String(i), {
                  title: `Week of ${weekLabel(w)}`,
                  rows: data.map((d) => ({ label: d.course.code, value: pct(d.points[i]), color: SERIES[d.id] })),
                })}
              />
            ))}
          </svg>
          {tipEl}
        </div>
      </section>

      <section aria-labelledby="att-risk" className={s.riskBlock}>
        <div className={s.chartHead}>
          <h2 id="att-risk" className="heading-sm text-primary">
            Below 75%
          </h2>
          <Badge tone={risk.length ? 'danger' : 'success'}>{risk.length}</Badge>
        </div>
        <div className={t.wrap}>
          <table className={t.table}>
            <thead>
              <tr>
                <th scope="col">Student</th>
                <th scope="col">Course</th>
                <th scope="col">Attendance</th>
                <th scope="col" className={s.actionCol}>
                  <span className="visually-hidden">View</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {risk.map((r) => (
                <tr key={`${r.course.id}-${r.stu.id}`}>
                  <td>
                    <span className="label-md">{r.stu.name}</span> <span className="body-xs text-secondary">{r.stu.roll}</span>
                  </td>
                  <td>{r.course.code}</td>
                  <td className={cx('label-md tabular', (r.rate ?? 0) < 0.6 ? 'text-danger' : 'text-warning')}>{pct(r.rate, 1)}</td>
                  <td className={s.actionCol}>
                    <Link to={`/attendance/history${withCourse(r.course.id)}`} className={s.eye} aria-label={`View ${r.stu.name} in history`}>
                      <EyeGlyph />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

function EyeGlyph() {
  return <Icon name="eye" size={16} />;
}
