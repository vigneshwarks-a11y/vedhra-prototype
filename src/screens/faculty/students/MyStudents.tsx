import { useMemo, useState } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { InfoTip } from '@/components/InfoTip';
import { Avatar, Badge } from '@/components/primitives';
import { KaiNote, sampleTrend, StatStrip } from '@/components/composites';
import { EmptyState, Input, PageHeader, SelectField, Toast } from '@/components/controls';
import { useKaiLauncher, type LauncherConfig } from '@/layout/KaiContext';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { KaiTaskButton } from '@/screens/shared/kaiTask/KaiTaskButton';
import { AT_RISK_LINE, formatPct, rosterCourses } from '@/data/students.sample';
import { FLAG_LABEL, people, personPath, type Enrolment, type Person } from '@/data/myStudents.sample';
import { formatActivityTime, useActivity } from './activityLog';
import { paperTicket, useEligibilityState } from '@/store/eligibility';
import { cx } from './parts';
import { COHORT, useJourney } from '@/data/shared/retentionJourney';
import s from './students.module.css';

const LAUNCHER: LauncherConfig = {
  context: 'About My Students',
  suggestions: ['Which students need a follow-up this week?', 'Who is close to the 75% line?'],
};

/** F05 My Students (Ken42 structure): course cards, 5 stats and one student list per course enrolment. Activity keeps its own route. */
export function MyStudents({ tab = 'courses' }: { tab?: 'courses' | 'activity' }) {
  usePageBreadcrumb(tab === 'activity' ? 'My Students / Activity' : 'My Students');
  // Hall tickets the exam cell issued from the HOD's eligibility list (HOD portal → Exams → Exam eligibility)
  useEligibilityState();
  useKaiLauncher(LAUNCHER);
  const [toast, setToast] = useState<string | null>(null);
  // The HOD's at-risk cohort for mentoring (retention journey)
  const journey = useJourney();

  return (
    <>
      <PageHeader
        title="My Students"
        actions={
          <>
            <Button icon="download" onClick={() => setToast('List downloaded')}>
              Download list
            </Button>
            <KaiTaskButton task="follow-ups" />
          </>
        }
      />
      {tab === 'courses' && journey.facultyAt && (
        <KaiNote action={{ label: 'Open mentoring', to: '/students/mentoring' }}>
          Your HOD assigned you {COHORT.length} at-risk students to mentor · {Object.keys(journey.planSent).length} of {COHORT.length} plans sent
        </KaiNote>
      )}
      {tab === 'courses' ? (
        <StudentsTab />
      ) : (
        <>
          <Link to="/students" className={cx('label-sm text-link', s.msBack)}>
            ← Student list
          </Link>
          <ActivityTab />
        </>
      )}
      {toast && <Toast tone="success" message={toast} onClose={() => setToast(null)} />}
    </>
  );
}

/* ── Rows: one per student per course (Ken42), with sample marks and a KAI attention score ── */
type Level = 'high' | 'watch' | 'low';
type Row = { key: string; person: Person; e: Enrolment; marks: number | null; score: number; level: Level; why: string[] };
const LEVEL: Record<Level, { label: string; tone: 'danger' | 'warning' | 'success'; icon: 'alert' | 'eye' | 'check' }> = {
  high: { label: 'High', tone: 'danger', icon: 'alert' },
  watch: { label: 'Watch', tone: 'warning', icon: 'eye' },
  low: { label: 'Low', tone: 'success', icon: 'check' },
};
const hash = (str: string) => [...str].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 997, 7);
const statusOf = (pct: number) => (pct < 65 ? { label: 'Critical', tone: 'danger' as const } : pct < AT_RISK_LINE ? { label: 'At risk', tone: 'warning' as const } : { label: 'On track', tone: 'success' as const });

const ROWS: Row[] = people
  .flatMap((p) => p.courses.map((e) => ({ p, e })))
  .map(({ p, e }) => {
    const h = hash(p.id + e.course.id);
    const marks = h % 5 === 0 ? null : 18 + (h % 21);
    const why: string[] = [];
    let score = 8 + (h % 6);
    if (e.pct < AT_RISK_LINE) ((score += Math.round((AT_RISK_LINE - e.pct) * 1.6) + 12), why.push(`Attendance ${formatPct(e.pct)}, below 75%`));
    if (e.pct < 65) score += 10;
    if (marks !== null && marks < 24) ((score += 10), why.push(`Marks ${marks} / 40`));
    if (marks === null) why.push('No marks entered yet');
    for (const f of p.flags) if (f !== 'risk') ((score += 6), why.push(FLAG_LABEL[f]));
    score = Math.min(99, score);
    const level: Level = score >= 45 ? 'high' : score >= 25 ? 'watch' : 'low';
    return { key: `${p.id}-${e.course.id}`, person: p, e, marks, score, level, why: why.length ? why : ['Nothing unusual'] };
  })
  .sort((a, b) => a.e.pct - b.e.pct);

const COURSES = rosterCourses.filter((c) => c.students.length);
type StatusF = 'any' | 'risk' | 'ok';
type LevelF = 'any' | Level;
const PAGE = 10;

function StudentsTab() {
  const [params, setParams] = useSearchParams();
  const course = params.get('course') ?? 'all';
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<StatusF>('any');
  const [level, setLevel] = useState<LevelF>('any');
  const [shown, setShown] = useState(PAGE);
  const pickCourse = (id: string) => {
    const next = new URLSearchParams(params);
    if (id === 'all') next.delete('course');
    else next.set('course', id);
    setParams(next, { replace: true });
    setShown(PAGE);
  };

  const inCourse = ROWS.filter((r) => course === 'all' || r.e.course.id === course);
  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return inCourse.filter(
      (r) =>
        (!needle || r.person.name.toLowerCase().includes(needle) || r.person.roll.toLowerCase().includes(needle)) &&
        (status === 'any' || (status === 'risk' ? r.e.pct < AT_RISK_LINE : r.e.pct >= AT_RISK_LINE)) &&
        (level === 'any' || r.level === level),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [course, q, status, level]);

  const scope = course === 'all' ? COURSES : COURSES.filter((c) => c.id === course);
  const atRisk = inCourse.filter((r) => r.e.pct < AT_RISK_LINE).length;
  const avg = inCourse.length ? inCourse.reduce((n, r) => n + r.e.pct, 0) / inCourse.length : 0;
  const held = scope.reduce((n, c) => n + c.sessionsMarked, 0);
  const attention = inCourse.filter((r) => r.level !== 'low').length;
  const clear = () => (setQ(''), setStatus('any'), setLevel('any'));

  return (
    <>
      <div className={s.msCourses} role="tablist" aria-label="Courses">
        {[{ id: 'all', code: 'All', name: 'All my courses', count: ROWS.length }, ...COURSES.map((c) => ({ id: c.id, code: c.code, name: c.name, count: ROWS.filter((r) => r.e.course.id === c.id).length }))].map((c) => (
          <button key={c.id} type="button" role="tab" aria-selected={course === c.id} className={cx(s.msCourse, course === c.id && s.msCourseOn)} onClick={() => pickCourse(c.id)}>
            <span className={s.msCourseBand}>
              <span className="label-md">{c.code}</span>
              <span className={cx('label-sm tabular', s.msCourseCount)}>{c.count}</span>
            </span>
            <span className={cx('label-md text-primary', s.msCourseName)}>{c.name}</span>
          </button>
        ))}
      </div>

      <StatStrip
        label="Student summary"
        variant="compact"
        stats={[
          // Trend lines: last 8 weeks (SAMPLE history ending at today's figure)
          { label: 'Students', value: inCourse.length, meta: `${inCourse.length} registrations`, trend: sampleTrend(inCourse.length) },
          { label: 'At risk', value: atRisk, meta: 'below 75%', tone: atRisk ? 'danger' : undefined, trend: sampleTrend(atRisk) },
          { label: 'Average attendance', value: formatPct(avg), meta: 'marked classes', trend: sampleTrend(avg) },
          { label: 'Classes held', value: held, meta: `${scope.length} class groups`, trend: sampleTrend(held, true) },
          { label: 'Need attention', value: attention, meta: 'KAI: watch or higher', tone: attention ? 'warning' : undefined, trend: sampleTrend(attention) },
        ]}
      />

      <section className={s.peopleCard} aria-labelledby="ms-list">
        <div className={s.peopleTools}>
          <h2 id="ms-list" className="heading-sm text-primary">
            Student list
          </h2>
          <span className={s.spacer} />
          <Input icon="search" aria-label="Search students" placeholder="Name or roll number" value={q} onChange={(e) => setQ(e.target.value)} width={240} />
          <SelectField<StatusF>
            size="sm"
            label="Status"
            value={status}
            active={status !== 'any'}
            onChange={setStatus}
            options={[
              { value: 'any', label: 'Any status' },
              { value: 'risk', label: 'At risk or critical' },
              { value: 'ok', label: 'On track' },
            ]}
          />
          <SelectField<LevelF>
            size="sm"
            label="KAI attention"
            value={level}
            active={level !== 'any'}
            onChange={setLevel}
            options={[
              { value: 'any', label: 'Any KAI level' },
              { value: 'high', label: 'High' },
              { value: 'watch', label: 'Watch' },
              { value: 'low', label: 'Low' },
            ]}
          />
        </div>
        {list.length === 0 ? (
          <EmptyState
            icon="users"
            title="No students match"
            action={
              <Button size="sm" onClick={clear}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <div className={s.peopleWrap}>
            <table className={s.peopleTable}>
              <thead>
                <tr>
                  {['Student', 'Course', 'Attendance', 'Marks so far', 'Status', 'KAI attention'].map((h) => (
                    <th key={h} scope="col" className="caption-overline text-tertiary">
                      {h}
                    </th>
                  ))}
                  <th scope="col">
                    <span className="visually-hidden">Record</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {list.slice(0, shown).map((r) => {
                  const st = statusOf(r.e.pct);
                  const lv = LEVEL[r.level];
                  const ticket = paperTicket(r.person.id, r.e.course.code);
                  return (
                    <tr key={r.key}>
                      <td>
                        <Link to={personPath(r.person)} className={s.personCell}>
                          <Avatar initials={r.person.initials} size="sm" />
                          <span className={s.grow}>
                            <span className={cx('label-md text-primary', s.personName)}>{r.person.name}</span>
                            <span className="body-xs text-tertiary">{r.person.roll}</span>
                          </span>
                        </Link>
                      </td>
                      <td className="body-sm text-primary" title={r.e.course.name}>
                        {r.e.course.code}
                      </td>
                      <td>
                        <span className={s.msAtt}>
                          <span className={s.msBar} aria-hidden="true">
                            <span className={cx(s.msFill, st.tone === 'danger' ? s.msFillDanger : st.tone === 'warning' ? s.msFillWarn : undefined)} style={{ width: `${Math.min(100, r.e.pct)}%` }} />
                          </span>
                          <span className="label-md text-primary tabular">{formatPct(r.e.pct)}</span>
                        </span>
                      </td>
                      <td className="body-sm tabular">{r.marks === null ? <span className="text-tertiary">None entered</span> : <span className="text-primary">{r.marks} / 40</span>}</td>
                      <td>
                        <span className={s.chips}>
                          <Badge tone={st.tone}>{st.label}</Badge>
                          {ticket && <Badge tone={ticket.tone}>{ticket.label}</Badge>}
                        </span>
                      </td>
                      <td>
                        <span className={s.msKai}>
                          <Badge tone={lv.tone}>
                            {lv.label} {r.score}
                          </Badge>
                          <InfoTip label={`Why ${lv.label.toLowerCase()} for ${r.person.name}`} size={14}>
                            {r.why.join(' · ')}
                          </InfoTip>
                        </span>
                      </td>
                      <td>
                        <Link to={personPath(r.person)} className={cx('label-sm text-link', s.msRecord)} aria-label={`Open record for ${r.person.name}`}>
                          Record <Icon name="chevron-right" size={14} />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {list.length > PAGE && (
          <div className={s.msFoot}>
            <span className="body-xs text-tertiary">
              Showing {Math.min(shown, list.length)} of {list.length}
            </span>
            {shown < list.length ? (
              <Button size="sm" onClick={() => setShown((n) => n + PAGE)}>
                Show more
              </Button>
            ) : (
              <Button size="sm" onClick={() => setShown(PAGE)}>
                Show fewer
              </Button>
            )}
          </div>
        )}
      </section>
    </>
  );
}

/** Old course-roster links (/students/psy-301) now open this list filtered to that course. */
export function RosterRedirect() {
  const { courseId } = useParams();
  return <Navigate to={`/students${courseId && courseId !== 'mentees' && courseId !== 'scholars' ? `?course=${courseId}` : courseId === 'scholars' ? '?group=scholar' : '?group=mentee'}`} replace />;
}

const TAG_TONE = { Leave: 'danger', Attendance: 'info', Message: 'neutral' } as const;

/** F05.4 Activity (77:3973) empty, F05.4a with entries (94:10618): local feed of attendance, leave and message actions. */
function ActivityTab() {
  const entries = useActivity();
  return (
    <>
      {entries.length === 0 ? (
        <div className={s.emptyCard}>
          <EmptyState icon="message" title="No activity yet" body="Message drafts, attendance drafts and leave decisions you save will appear here." />
        </div>
      ) : (
        <section className={s.activityCard} aria-label="Activity">
          <ul className={s.activityList}>
            {entries.map((e) => (
              <li key={e.id} className={s.activityRow}>
                <Badge tone={e.tag === 'Leave' ? e.tone : TAG_TONE[e.tag]}>{e.tag}</Badge>
                <div className={s.grow}>
                  <p className="label-md text-primary">{e.title}</p>
                  <p className="body-xs text-secondary">
                    {e.courseName} · {formatActivityTime(e.at)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
      <KaiNote source="about this view">KAI will also list follow-ups it suggests here, such as check-ins for students below 75%. Nothing is sent without you.</KaiNote>
    </>
  );
}
