import { useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/Button';
import { useChartTip } from '@/components/ChartTip';
import { Icon, type IconName } from '@/components/Icon';
import { InfoTip } from '@/components/InfoTip';
import { KpiCards, type Kpi } from '@/components/KpiCards';
import { Pager, usePaged } from '@/components/Pager';
import { EmptyState, Input, PageHeader, SegmentedControl, SelectField } from '@/components/controls';
import { Badge } from '@/components/primitives';
import { CYCLES, DAYS, FULL_CYCLE, LAST_RULES, LOCKED_RULES, POLICY_RULES, PRESET_RULES, SLOTS, TOTAL_SEATS, cohortOf, type Level } from '@/data/admin/examSchedule.sample';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { allPlacements, partOf, useExamSchedule } from '@/store/examSchedule';
import { LevelTile, PartBadge, whenText } from './shared';
import { buildReport, downloadCsv, pct, plural, reportCsv, type Report } from './reportData';
import tb from '@/components/table.module.css';
import s from './reports.module.css';

type Scope = 'all' | Level;

function Section({ icon, title, info, children, tone }: { icon: IconName; title: string; info?: ReactNode; children: ReactNode; tone?: 'ok' | 'warn' }) {
  return (
    <section className={s.sec} aria-label={title}>
      <div className={s.secHead}>
        <span className={`${s.tile} ${tone === 'ok' ? s.tileOk : tone === 'warn' ? s.tileWarn : ''}`} aria-hidden="true">
          <Icon name={icon} size={20} />
        </span>
        <h2 className={s.secTitle}>
          {title}
          {info && <InfoTip label={`About ${title}`}>{info}</InfoTip>}
        </h2>
      </div>
      {children}
    </section>
  );
}

/** Horizontal bar chart with a hover tip on every row */
function Bars({ rows, max }: { rows: { label: string; value: number; text: string; tip: { label: string; value: string }[]; tone?: 'warn' | 'bad' }[]; max: number }) {
  const { bind, tipEl } = useChartTip();
  return (
    <div className={s.bars}>
      {tipEl}
      {rows.map((r) => (
        <div key={r.label} className={s.barRow} {...bind(r.label, { title: r.label, rows: r.tip.map((t) => ({ ...t, color: 'var(--brand-500)' })) })}>
          <span className="body-sm text-secondary">{r.label}</span>
          <span className={s.track}>
            <span className={`${s.fill} ${r.tone === 'warn' ? s.fillWarn : r.tone === 'bad' ? s.fillBad : ''}`} style={{ width: `${Math.min(100, (r.value / Math.max(1, max)) * 100)}%` }} />
          </span>
          <span className="body-sm tabular text-primary" style={{ textAlign: 'right' }}>
            {r.text}
          </span>
        </div>
      ))}
    </div>
  );
}

/**
 * Admin · Exam scheduling · Scheduling reports (/admin/exams/reports). One page of stacked reports for a cycle and part,
 * all read from the draft or published timetable. Nothing is edited here.
 */
export function SchedulingReports() {
  usePageBreadcrumb('Exam scheduling / Scheduling reports');
  const st = useExamSchedule();
  const [cycle, setCycle] = useState(FULL_CYCLE);
  const [scope, setScope] = useState<Scope>('all');
  const [q, setQ] = useState('');

  const parts: Level[] = scope === 'all' ? ['PG', 'UG'] : [scope];
  const stateOf = parts.map((p) => partOf(cycle, p, st));
  const built = stateOf.filter((p) => p.state !== 'none');
  const hasDraft = built.length > 0;
  const rep: Report = useMemo(() => buildReport(allPlacements(cycle, st), parts), [st, cycle, scope]); // eslint-disable-line react-hooks/exhaustive-deps
  const cfgPart = built[0];
  const cycleName = CYCLES.find((c) => c.id === cycle)?.name ?? '';

  const courses = rep.scope.filter((e) => `${e.code} ${e.name} ${e.teacher}`.toLowerCase().includes(q.trim().toLowerCase()));
  const paged = usePaged(courses, [cycle, scope, q]);
  const pagedBacklog = usePaged([...rep.backlog.map((b) => ({ kind: 'backlog' as const, ...b })), ...rep.conflicts.map((c) => ({ kind: 'conflict' as const, ...c }))], [cycle, scope], 8);

  const header = (
    <PageHeader
      title="Scheduling reports"
      kaiLine={false}
      actions={
        <>
          <Button icon="download" disabled={!hasDraft} onClick={() => downloadCsv(reportCsv(rep), `exam-schedule-${cycle}-${scope}.csv`)}>
            Download report
          </Button>
          <Button variant="ai" to="/admin/kai/exam-schedule">
            Summarise reports with KAI
          </Button>
        </>
      }
    />
  );
  const filters = (
    <div className={s.toolbar}>
      <SelectField label="Exam cycle" value={cycle} onChange={setCycle} options={CYCLES.map((c) => ({ value: c.id, label: c.name }))} />
      <SegmentedControl<Scope>
        label="Part"
        value={scope}
        onChange={setScope}
        items={[
          { id: 'all', label: 'All' },
          { id: 'PG', label: 'PG' },
          { id: 'UG', label: 'UG' },
        ]}
      />
      {hasDraft && parts.map((lv, i) => (stateOf[i].state !== 'none' ? <PartBadge key={lv} part={lv} state={stateOf[i].state} version={stateOf[i].version} /> : null))}
    </div>
  );

  if (!hasDraft) {
    return (
      <div className={s.page}>
        {header}
        {filters}
        <section className={s.sec}>
          <EmptyState icon="calendar" title={`No timetable for ${cycleName}${scope === 'all' ? '' : ` ${scope}`} yet`} action={<Button to="/admin/exams/cycles">Open exam cycles</Button>} />
        </section>
      </div>
    );
  }

  const { stats } = rep;
  const seatUse = pct(rep.seated, rep.booked);
  const kpis: Kpi[] = [
    { label: 'Scheduled', icon: 'exam', value: `${stats.scheduled}/${stats.inScope}`, meta: 'in scope', ring: pct(stats.scheduled, stats.inScope) },
    { label: 'Backlog', icon: 'clock', value: String(stats.backlog), tone: stats.backlog ? 'warning' : undefined, meta: stats.backlog ? 'need a slot' : 'none', metaTone: stats.backlog ? 'warning' : 'success' },
    { label: 'Conflicts', icon: 'alert', value: String(stats.conflicts), tone: stats.conflicts ? 'danger' : undefined, meta: stats.conflicts ? 'to resolve' : 'none', metaTone: stats.conflicts ? 'danger' : 'success' },
    { label: 'Seat use', icon: 'users', value: `${seatUse}%`, meta: 'of booked seats', ring: seatUse },
    { label: 'Invigilator duties', icon: 'user', value: String(stats.duties), meta: `${plural(rep.faculty.length, 'faculty member')}` },
  ];

  const maxRoom = Math.max(1, ...rep.rooms.map((r) => r.bookings));
  const roomRows = [...rep.rooms]
    .filter((r) => r.bookings)
    .sort((a, b) => b.bookings - a.bookings)
    .slice(0, 12);
  const maxDuty = Math.max(1, ...rep.faculty.map((f) => f.duties));
  const avgDuty = rep.faculty.length ? (stats.duties / rep.faculty.length).toFixed(1) : '0';
  const facRows = rep.faculty.slice(0, 12);

  const off = new Set(cfgPart?.off ?? []);
  const presets = new Set(cfgPart?.cfg?.presets ?? []);
  const rules = [
    ...LOCKED_RULES.map((r) => ({ r, on: true, note: 'Always on' })),
    ...POLICY_RULES.map((r) => ({ r, on: !off.has(r.id), note: off.has(r.id) ? 'Turned off for this timetable' : 'Policy' })),
    ...LAST_RULES.map((r) => ({ r, on: !off.has(r.id), note: off.has(r.id) ? 'Turned off for this timetable' : 'Last cycle' })),
    ...PRESET_RULES.map((r) => ({ r, on: presets.has(r.id), note: r.mode ?? '' })),
  ];

  const checks = [
    { label: 'Every exam has a slot', ok: stats.backlog === 0, value: stats.backlog ? plural(stats.backlog, 'exam') + ' left' : 'Done' },
    { label: 'No clashes for students, rooms or faculty', ok: stats.conflicts === 0, value: stats.conflicts ? plural(stats.conflicts, 'conflict') : 'Clear' },
    { label: 'Every room has an invigilator', ok: stats.duties >= stats.bookings, value: `${stats.duties} duties, ${plural(stats.bookings, 'booking')}` },
    { label: 'Every student has a seat', ok: rep.seated >= rep.scope.filter((e) => rep.pl[e.id]).reduce((n, e) => n + e.students, 0), value: `${rep.seated.toLocaleString()} seated` },
    { label: 'Rules unchanged since the draft was built', ok: !stateOf.some((p) => p.edited), value: stateOf.some((p) => p.edited) ? 'Rebuild or review' : 'Current' },
    { label: 'Published', ok: built.every((p) => p.state === 'published'), value: built.every((p) => p.state === 'published') ? 'Live' : 'Draft' },
  ];
  const ready = checks.filter((c) => c.ok).length;

  return (
    <div className={s.page}>
      {header}
      {filters}
      <KpiCards label="Scheduling overview" items={kpis} className={s.kpis5} />

      <Section icon="calendar" title="Timetable" info="Exams per day and slot. The bar is the share of all seats in the campus booked in that slot; slots are capped at 90%.">
        <table className={tb.table} aria-label="Timetable by day and slot">
          <thead>
            <tr>
              <th scope="col">Day</th>
              {SLOTS.map((sl) => (
                <th key={sl.id} scope="col">
                  {sl.label}
                  <span className="body-xs text-tertiary"> {sl.time}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {DAYS.map((d, i) => (
              <tr key={d}>
                <th scope="row" className={s.nowrap}>
                  {d}
                </th>
                {SLOTS.map((sl) => {
                  const c = rep.cells.find((x) => x.day === i && x.slot === sl.id)!;
                  return (
                    <td key={sl.id}>
                      <div className={s.cell}>
                        <span className="body-sm text-primary tabular">{c.exams ? plural(c.exams, 'exam') : <span className={s.muted}>Empty</span>}</span>
                        <span className={s.cellBar}>
                          <span className={`${s.fill} ${c.use > 85 ? s.fillWarn : ''}`} style={{ width: `${c.use}%` }} />
                        </span>
                        <span className="body-xs text-tertiary tabular">{`${c.use}% of seats`}</span>
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      <Section icon="grid" title="Cohorts" info="Where each cohort sits in the window. Backlog exams have no slot yet.">
        <table className={tb.table} aria-label="Cohort view">
          <thead>
            <tr>
              <th scope="col">Cohort</th>
              <th scope="col" className={s.num}>
                Students
              </th>
              <th scope="col" className={s.num}>
                Scheduled
              </th>
              <th scope="col">First exam</th>
              <th scope="col">Last exam</th>
              <th scope="col" className={s.num}>
                Backlog
              </th>
            </tr>
          </thead>
          <tbody>
            {rep.cohorts.map(({ c, total, placed, backlog, first, last }) => (
              <tr key={c.id}>
                <td>
                  <span className={s.toolbar}>
                    <LevelTile level={c.level} />
                    {c.name}
                  </span>
                </td>
                <td className={s.num}>{c.students.toLocaleString()}</td>
                <td className={s.num}>{`${placed}/${total}`}</td>
                <td className={s.nowrap}>{first >= 0 ? DAYS[first] : '·'}</td>
                <td className={s.nowrap}>{last >= 0 ? DAYS[last] : '·'}</td>
                <td className={`${s.num} ${backlog ? s.warn : s.muted}`}>{backlog}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      <Section icon="book" title="Courses">
        <div className={s.body}>
          <div className={s.toolbar}>
            <Input className={s.search} icon="search" aria-label="Search courses" placeholder="Search course, code or teacher" value={q} onChange={(e) => setQ(e.target.value)} />
            <span className={s.grow} />
            <span className="body-sm text-tertiary">{plural(courses.length, 'course')}</span>
          </div>
        </div>
        <table className={tb.table} aria-label="Course view">
          <thead>
            <tr>
              <th scope="col">Course</th>
              <th scope="col">Cohort</th>
              <th scope="col">When</th>
              <th scope="col" className={s.num}>
                Students
              </th>
              <th scope="col" className={s.num}>
                Rooms
              </th>
              <th scope="col" aria-label="Open" />
            </tr>
          </thead>
          <tbody>
            {paged.rows.map((e) => {
              const p = rep.pl[e.id];
              return (
                <tr key={e.id}>
                  <td>
                    {e.name}
                    <span className="body-xs text-tertiary"> {e.code}</span>
                  </td>
                  <td>{cohortOf(e.cohort).name}</td>
                  <td className={s.nowrap}>{p ? whenText(p.day, p.slot) : <Badge tone="warning">Backlog</Badge>}</td>
                  <td className={s.num}>{e.students}</td>
                  <td className={s.num}>{p ? p.rooms.length : '·'}</td>
                  <td>
                    <Link to={`/admin/exams/cycles/${cycle}/exams/${e.id}`} aria-label={`View ${e.code}`}>
                      <Icon name="eye" size={20} />
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <Pager paged={paged} noun="courses" />
      </Section>

      <div className={s.grid2}>
        <Section icon="building" title="Room use" info="The 12 most used rooms. Bar is bookings across the window; hover for seats filled.">
          <div className={s.body}>
            <Bars
              max={maxRoom}
              rows={roomRows.map((r) => ({
                label: r.name,
                value: r.bookings,
                text: plural(r.bookings, 'booking'),
                tip: [
                  { label: 'Bookings', value: String(r.bookings) },
                  { label: 'Students seated', value: String(r.students) },
                  { label: 'Seats filled', value: `${r.fill}%` },
                ],
                tone: r.fill < 50 ? 'warn' : undefined,
              }))}
            />
          </div>
        </Section>
        <Section icon="user" title="Invigilation load" info={`The 12 busiest of ${plural(rep.faculty.length, 'invigilator')}. Average ${avgDuty} duties each.`}>
          <div className={s.body}>
            <Bars
              max={maxDuty}
              rows={facRows.map((f) => ({
                label: f.name,
                value: f.duties,
                text: plural(f.duties, 'duty', 'duties'),
                tip: [
                  { label: 'Duties', value: String(f.duties) },
                  { label: 'Days on duty', value: String(f.days) },
                ],
                tone: f.duties > maxDuty * 0.9 && f.duties > Number(avgDuty) * 1.5 ? 'warn' : undefined,
              }))}
            />
          </div>
        </Section>
      </div>

      <Section icon="users" title="Seating summary" info="Seats booked and students seated each day. Roll-level seating is on the exam record.">
        <div className={s.body}>
          <div className={s.stats}>
            {[
              ['Rooms booked', String(stats.bookings)],
              ['Students seated', rep.seated.toLocaleString()],
              ['Seats booked', rep.booked.toLocaleString()],
              ['Seat use', `${seatUse}%`],
              ['Campus seats', TOTAL_SEATS.toLocaleString()],
            ].map(([l, v]) => (
              <div key={l} className={s.stat}>
                <span className="body-sm text-secondary">{l}</span>
                <span className="numeric-lg tabular">{v}</span>
              </div>
            ))}
          </div>
        </div>
        <table className={tb.table} aria-label="Seating by day">
          <thead>
            <tr>
              <th scope="col">Day</th>
              <th scope="col" className={s.num}>
                Exams
              </th>
              <th scope="col" className={s.num}>
                Rooms
              </th>
              <th scope="col" className={s.num}>
                Students
              </th>
              <th scope="col" className={s.num}>
                Seats
              </th>
              <th scope="col" className={s.num}>
                Fill
              </th>
            </tr>
          </thead>
          <tbody>
            {rep.byDay.map((d) => (
              <tr key={d.label}>
                <td className={s.nowrap}>{d.label}</td>
                <td className={s.num}>{d.exams}</td>
                <td className={s.num}>{d.rooms}</td>
                <td className={s.num}>{d.students.toLocaleString()}</td>
                <td className={s.num}>{d.seats.toLocaleString()}</td>
                <td className={s.num}>{pct(d.students, d.seats)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      <Section icon="alert" title="Conflicts and backlog" tone={rep.backlog.length + rep.conflicts.length ? 'warn' : 'ok'}>
        {pagedBacklog.total === 0 ? (
          <EmptyState icon="check" title="No conflicts or backlog" />
        ) : (
          <>
            <table className={tb.table} aria-label="Conflicts and backlog">
              <thead>
                <tr>
                  <th scope="col">Exam</th>
                  <th scope="col">Type</th>
                  <th scope="col">Cohort</th>
                  <th scope="col" aria-label="Why" />
                  <th scope="col" aria-label="Open" />
                </tr>
              </thead>
              <tbody>
                {pagedBacklog.rows.map((r, i) => (
                  <tr key={`${r.exam.id}-${i}`}>
                    <td>
                      {r.exam.name}
                      <span className="body-xs text-tertiary"> {r.exam.code}</span>
                    </td>
                    <td>{r.kind === 'backlog' ? <Badge tone="warning">Backlog</Badge> : <Badge tone="danger">Conflict</Badge>}</td>
                    <td>{cohortOf(r.exam.cohort).name}</td>
                    <td>
                      <InfoTip label="Why and how to fix">{r.kind === 'backlog' ? `${r.reason}. ${r.fix}.` : r.msg}</InfoTip>
                    </td>
                    <td>
                      <Link to={`/admin/exams/cycles/${cycle}/exams/${r.exam.id}`} aria-label={`View ${r.exam.code}`}>
                        <Icon name="eye" size={20} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Pager paged={pagedBacklog} noun="items" />
          </>
        )}
      </Section>

      <Section icon="settings" title="Rules applied" info="Read from the timetable’s settings. Fixed rules are always on; the rest can be turned off per timetable.">
        <table className={tb.table} aria-label="Rules applied">
          <thead>
            <tr>
              <th scope="col">Rule</th>
              <th scope="col">Type</th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            {rules.map(({ r, on, note }) => (
              <tr key={r.id}>
                <td>{r.label}</td>
                <td className="text-secondary">{note}</td>
                <td>{on ? <Badge tone="success">On</Badge> : <Badge tone="neutral">Off</Badge>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      <Section icon="task" title="Readiness" tone={ready === checks.length ? 'ok' : 'warn'} info={`${ready} of ${checks.length} checks pass for ${cycleName}.`}>
        <div className={s.body}>
          {checks.map((c) => (
            <div key={c.label} className={s.check}>
              <span className={`${s.tile} ${c.ok ? s.tileOk : s.tileWarn}`} aria-hidden="true">
                <Icon name={c.ok ? 'check' : 'alert'} size={16} />
              </span>
              <span className="body text-primary">{c.label}</span>
              <span className={`body-sm tabular ${c.ok ? s.ok : s.warn}`}>{c.value}</span>
            </div>
          ))}
        </div>
      </Section>
    </div>
  );
}
