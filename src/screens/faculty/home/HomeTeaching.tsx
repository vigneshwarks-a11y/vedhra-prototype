import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Card } from '@/components/composites';
import { KpiCards, type Kpi } from '@/components/KpiCards';
import { courses } from '@/data/courses.sample';
import { useCourseAssessments } from '../courses/workspace/assessmentStore';
import { IconButton } from '@/components/primitives';
import { nextTeaching, recentActivity, WEEK, weekEvents, type WeekEvent } from '@/data/homeTeaching.sample';
import { HOME_TODAY } from '@/data/homeDate.sample';
import { attendance } from './today/facultyData';
import { sessionMaterials, useCourseResources } from '../courses/workspace/resourcesStore';
import s from './HomeTeaching.module.css';

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const parse = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
};
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = (s0: string, n: number) => {
  const d = parse(s0);
  d.setDate(d.getDate() + n);
  return iso(d);
};
const todayIso = () => HOME_TODAY;

/** Unreviewed KAI drafts for a PSY-301 session (drives “Notes awaiting review”). */
function useAwaitingReview() {
  const res = useCourseResources('psy-301');
  return (e: { course?: string; session?: number }) => e.course === 'psy-301' && !!e.session && sessionMaterials(res, e.session).some((m) => m.kai && m.hidden);
}

const TERMS = [
  { id: 'odd-2026', label: 'Odd semester 2026–27', range: 'Jul – Dec 2026', current: true },
  { id: 'even-2026', label: 'Even semester 2025–26', range: 'Jan – May 2026' },
  { id: 'odd-2025', label: 'Odd semester 2025–26', range: 'Jul – Dec 2025' },
] as const;
type TermId = (typeof TERMS)[number]['id'];

/** Closed terms: final figures (sample). */
const PAST: Record<Exclude<TermId, 'odd-2026'>, string[]> = {
  'even-2026': ['3', '96', '9', '86.2%', '0', '86%'],
  'odd-2025': ['4', '118', '11', '82.7%', '0', '82%'],
};
/** Current-term attendance: one source with Today's "Class attendance" KPI (facultyData.attendance over the roster) */
const liveAttendance = () => {
  const a = attendance('all');
  return { value: Math.round(a.avg * 10) / 10, below: a.below };
};
/** SAMPLE: scores waiting for your review (matches the morning brief) */
const LIVE_TO_MARK = 12;

/**
 * Teaching this term (KAI LMS reference Home): an Academic term card with a term picker (every figure below is scoped to
 * it) and seven KPI cards with icons. The current term is live from the course stores; closed terms show final figures.
 */
export function TeachingTermStrip() {
  const [term, setTerm] = useState<TermId>('odd-2026');
  const active = courses.slice(0, 4);
  const stores = [useCourseAssessments(active[0].id), useCourseAssessments(active[1].id), useCourseAssessments(active[2].id), useCourseAssessments(active[3].id)];
  const items = stores.flatMap((st) => st.items);
  const quizzes = items.filter((i) => i.kind === 'quiz' && i.status !== 'draft' && i.status !== 'scheduled');
  const withSubs = quizzes.filter((q) => q.submissions && q.submissions.total > 0);
  const participation = withSubs.length ? Math.round((withSubs.reduce((n, q) => n + q.submissions!.done / q.submissions!.total, 0) / withSubs.length) * 100) : 0;
  const teaching = active.filter((c) => !/no students/i.test(c.students.label)).length;
  const students = active.reduce((n, c) => n + (parseInt(c.students.label, 10) || 0), 0);
  const sessions = weekEvents.filter((e) => e.kind === 'Session').length;
  const att = liveAttendance();
  const live = [String(active.length), String(students), String(sessions), `${att.value.toFixed(1)}%`, String(LIVE_TO_MARK), `${participation}%`];
  const current = term === 'odd-2026';
  const values = current ? live : PAST[term];
  const t = TERMS.find((x) => x.id === term)!;
  const stats: Kpi[] = [
    { label: 'Courses', icon: 'book', value: values[0], meta: current ? `${teaching} active` : 'Taught this term', to: '/courses' },
    { label: 'Students', icon: 'users', value: values[1], meta: current ? `${teaching} active courses` : 'Across all your courses', to: '/students' },
    { label: current ? 'This week' : 'Sessions', icon: 'calendar', value: values[2], meta: current ? 'Sessions' : 'Quizzes conducted', to: '/timetable' },
    {
      label: 'Attendance',
      icon: 'attendance',
      value: values[3],
      ring: parseFloat(values[3]),
      meta: current ? `${att.below} below 75%` : 'Term average',
      metaTone: current ? 'danger' : undefined,
      to: '/attendance',
    },
    {
      label: 'To mark',
      icon: 'edit',
      value: values[4],
      meta: current ? 'To review' : 'All marked',
      tone: current && LIVE_TO_MARK > 0 ? 'warning' : undefined,
      to: '/courses/psy-301/assessments/a1/evaluate',
    },
    { label: 'Quiz participation', icon: 'quiz', value: values[5], ring: parseFloat(values[5]), meta: `${quizzes.length} quizzes`, to: '/courses' },
  ];
  return (
    <section className={s.termBlock} aria-labelledby="term-title">
      {/* Just the term dropdown, right-aligned above the figures it scopes (no card: it took a whole row) */}
      <div className={s.termRow}>
        <h2 id="term-title" className="heading-sm text-primary">
          This term
        </h2>
        <label className={s.termPick} title="Every figure below is for the selected term">
          <span className="visually-hidden">Academic term · every figure below is for this term</span>
          <Icon name="calendar" size={14} />
          <select className={s.termSelect} value={term} onChange={(e) => setTerm(e.target.value as TermId)}>
            {TERMS.map((x) => (
              <option key={x.id} value={x.id}>
                {x.label}
                {'current' in x ? ' (current)' : ''}
              </option>
            ))}
          </select>
          <span className={s.termShown} aria-hidden="true">
            <span className="label-md text-primary">{t.label}</span>
            <span className="body-sm text-secondary">· {t.range}</span>
          </span>
          <Icon name="chevron-down" size={14} />
        </label>
      </div>
      <KpiCards label={`Teaching figures for ${t.label}`} items={stats} />
    </section>
  );
}

/** Next teaching session (KAI LMS reference Home): when, what, ✦ Prepare session and Open. */
export function NextTeachingCard() {
  const awaiting = useAwaitingReview();
  const base = `/courses/${nextTeaching.course}`;
  const drafts = awaiting(nextTeaching);
  return (
    <Card className={s.card} aria-labelledby="next-teach-title">
      <h2 id="next-teach-title" className="heading-sm text-primary">
        Next teaching session · <span className="text-brand">{nextTeaching.when}</span>
      </h2>
      <div className={s.nextRow}>
        <div className={s.nextText}>
          <p className="heading-sm text-primary">{nextTeaching.title}</p>
          <p className="body-xs text-secondary">{nextTeaching.meta}</p>
          {drafts && (
            <Link to={`${base}/create-resource?session=${nextTeaching.session}&step=review`} className={cx('label-sm', s.flag)}>
              <Icon name="sparkles" size={12} /> Notes awaiting review
            </Link>
          )}
        </div>
        <div className={s.actions}>
          <Button variant="ai" size="sm" to={`${base}/create-resource?session=${nextTeaching.session}${drafts ? '&step=review' : ''}`}>
            Prepare session
          </Button>
          <Button size="sm" to={`${base}/lesson-planning/${nextTeaching.session}`}>
            Open
          </Button>
        </div>
      </div>
    </Card>
  );
}

/** Teaching Schedule for the week (KAI LMS reference Home): day strip, the chosen day, then Coming up. */
export function TeachingScheduleCard() {
  const today = todayIso();
  const [week, setWeek] = useState(0);
  const start = addDays(WEEK.start, week * 7);
  const days = DAYS.map((_, i) => addDays(start, i));
  const [sel, setSel] = useState(today);
  const day = days.includes(sel) ? sel : days[0];
  const awaiting = useAwaitingReview();
  const on = (d: string) => weekEvents.filter((e) => e.date === d);
  const upcoming = weekEvents.filter((e) => e.date > day && days.includes(e.date)).slice(0, 3);
  const end = parse(days[5]);
  const label = `${parse(start).getDate()} ${MONTHS[parse(start).getMonth()]} – ${end.getDate()} ${MONTHS[end.getMonth()]} ${end.getFullYear()}`;
  const dd = parse(day);

  return (
    <Card className={s.card} aria-labelledby="sched-title">
      <div className={s.head}>
        <h2 id="sched-title" className={cx('heading-sm text-primary', s.titleIcon)}>
          <Icon name="calendar" size={16} /> Teaching Schedule
        </h2>
        <IconButton icon="chevron-left" iconSize={16} aria-label="Previous week" onClick={() => setWeek((w) => w - 1)} />
        <IconButton icon="chevron-right" iconSize={16} aria-label="Next week" onClick={() => setWeek((w) => w + 1)} />
      </div>
      <p className="body-xs text-secondary">{label}</p>
      <div className={s.days} role="group" aria-label="Pick a day">
        {days.map((d, i) => {
          const n = on(d).length;
          return (
            <button
              key={d}
              type="button"
              className={cx(s.day, d === day && s.dayOn)}
              aria-pressed={d === day}
              onClick={() => setSel(d)}
              aria-label={`${DAYS[i]} ${parse(d).getDate()}${n ? `, ${n} ${n === 1 ? 'item' : 'items'}` : ''}`}
            >
              <span className="body-xs">{DAYS[i]}</span>
              <span className="label-md tabular">{parse(d).getDate()}</span>
              <span className={s.dots} aria-hidden="true">
                {Array.from({ length: Math.min(n, 3) }, (_, k) => (
                  <span key={k} className={s.dot} />
                ))}
              </span>
            </button>
          );
        })}
      </div>
      <p className="label-md text-primary">
        {DAYS[(dd.getDay() + 6) % 7]}, {dd.getDate()} {MONTHS[dd.getMonth()]}
        {day === today && ' · Today'}
      </p>
      <ul className={s.list}>
        {on(day).map((e) => (
          <EventRow key={e.id} e={e} flag={awaiting(e)} />
        ))}
        {on(day).length === 0 && <li className="body-sm text-secondary">No classes or deadlines.</li>}
      </ul>
      {upcoming.length > 0 && (
        <>
          <p className="label-md text-primary">Coming up</p>
          <ul className={s.list}>
            {upcoming.map((e) => (
              <EventRow key={e.id} e={e} flag={awaiting(e)} showDay />
            ))}
          </ul>
        </>
      )}
      <Link to="/timetable" className={cx('label-sm', s.more)}>
        Open full schedule →
      </Link>
    </Card>
  );
}

function EventRow({ e, flag, showDay }: { e: WeekEvent; flag: boolean; showDay?: boolean }) {
  const d = parse(e.date);
  return (
    <li className={s.eventWrap}>
      <Link to={e.to} className={s.event}>
        <span className={cx('label-sm tabular', s.time)}>
          {showDay ? `${DAYS[(d.getDay() + 6) % 7]} ${d.getDate()}` : (e.time ?? 'All day')}
          <span className="body-xs text-tertiary">{showDay ? (e.time ?? '') : e.end ? `to ${e.end}` : ''}</span>
        </span>
        <span className={s.eventText}>
          <span className="label-md text-primary">{e.title}</span>
          <span className="body-xs text-secondary">{e.meta}</span>
        </span>
        <Icon name="chevron-right" size={16} />
      </Link>
      {flag && (
        <Link to={`/courses/${e.course}/create-resource?session=${e.session}&step=review`} className={cx('label-sm', s.flag, s.flagIndent)}>
          <Icon name="sparkles" size={12} /> Notes awaiting review
        </Link>
      )}
    </li>
  );
}

/** Recent activity (KAI LMS reference Home). */
export function RecentActivityCard() {
  return (
    <Card className={s.card} aria-labelledby="recent-title">
      <div className={s.head}>
        <h2 id="recent-title" className="heading-sm text-primary">
          Recent activity
        </h2>
        <Link to="/students/activity" className={cx('label-sm', s.more)}>
          View all →
        </Link>
      </div>
      <ul className={s.list}>
        {recentActivity.slice(0, 2).map((a) => (
          <li key={a.id} className={s.activity}>
            <span className={cx(s.bullet, s[`bullet_${a.tone}`])} aria-hidden="true" />
            <span className={s.eventText}>
              <span className="body-sm text-primary">{a.text}</span>
              <span className="body-xs text-tertiary">{a.when}</span>
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
