import { useMemo, useState } from 'react';
import { Link, Navigate, useParams, useSearchParams, useLocation } from 'react-router-dom';
import { Button } from '@/components/Button';
import { useChartTip } from '@/components/ChartTip';
import { Icon, type IconName } from '@/components/Icon';
import { InfoTip } from '@/components/InfoTip';
import { Pager, usePaged } from '@/components/Pager';
import { StatStrip } from '@/components/composites';
import { BackLink, EmptyState, PageHeader, SegmentedControl, Toast } from '@/components/controls';
import { IconButton } from '@/components/primitives';
import { COHORTS, DAYS, EXAMS, FULL_CYCLE, SLOTS, TOTAL_SEATS, UNFIT, cohortOf, cycleById, examById, slotLabel, unfitOf, type Level } from '@/data/admin/examSchedule.sample';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { allPlacements, applyFix, partOf, rebalance, useExamSchedule } from '@/store/examSchedule';
import { busiest, cellKey, loadOf, statsOf } from './engine';
import { InvigilatorView } from './InvigilatorView';
import { SeatingView } from './SeatingView';
import { plural, slotCmp } from './seating';
import { PartBadge, whenText } from './shared';
import tb from '@/components/table.module.css';
import s from './examScheduler.module.css';

type Main = 'timetable' | 'seating' | 'invigilators';
type Mode = 'week' | 'list';
const WEEKS = [
  { label: '27 to 29 Jan', days: [0, 1, 2] },
  { label: '01 to 05 Feb', days: [3, 4, 5, 6, 7] },
  { label: '08 to 09 Feb', days: [8, 9] },
];
const num = (n: number) => n.toLocaleString('en-IN');

/**
 * Admin · Exam scheduling · Draft (/admin/exams/cycles/:cycleId/draft). The draft timetable for one part (PG or UG):
 * a week grid or list, the exams that didn't fit with a suggested fix each, and a readiness panel. Published parts open read-only.
 */
export function DraftBuilder() {
  const { cycleId = '' } = useParams();
  const cycle = cycleById(cycleId);
  usePageBreadcrumb(`Exam timetable / ${cycle?.name ?? 'Draft'}`);
  const st = useExamSchedule();
  const [qs, setQs] = useSearchParams();
  const loc = useLocation();
  const [main, setMain] = useState<Main>(qs.get('view') === 'invigilators' ? 'invigilators' : qs.get('view') === 'seating' ? 'seating' : 'timetable');
  const [mode, setMode] = useState<Mode>('week');
  const [week, setWeek] = useState(0);
  const [more, setMore] = useState<string[]>([]);
  const [toast, setToast] = useState<string | null>((loc.state as { toast?: string } | null)?.toast ?? null);
  const { bind, tipEl } = useChartTip();

  // No ?part (e.g. from the KAI chat): open PG if it has a draft, otherwise UG
  const asked = qs.get('part');
  const part: Level = asked === 'UG' || asked === 'PG' ? asked : cycle && partOf(cycle.id, 'PG', st)?.state === 'none' && partOf(cycle.id, 'UG', st)?.state !== 'none' ? 'UG' : 'PG';
  const p = cycle ? partOf(cycle.id, part, st) : undefined;
  const all = cycle ? allPlacements(cycle.id, st) : {};
  const mine = p?.placements ?? {};
  const scheduled = Object.keys(mine)
    .map((id) => examById(id)!)
    .sort((a, b) => mine[a.id].day - mine[b.id].day || slotCmp(mine[a.id].slot, mine[b.id].slot) || a.code.localeCompare(b.code));
  const paged = usePaged(scheduled, [part, mode]);
  const stats = useMemo(() => statsOf(all, [part]), [all, part]);
  const load = useMemo(() => loadOf(mine), [mine]);
  const top = useMemo(() => (Object.keys(mine).length ? busiest(mine) : null), [mine]);
  const backlog = EXAMS.filter((e) => e.level === part && !mine[e.id]);

  if (!cycle) return <Navigate to="/admin/exams/cycles" replace />;
  const head = (
    <PageHeader
      title={cycle.name}
      subtitle={p && p.state !== 'none' ? `${part} programs · ${p.state === 'published' ? `Published v${p.version}` : `Draft ${p.version} · Saved`}` : `${part} programs`}
      kaiLine={false}
      actions={
        p?.state === 'draft' && cycle.id === FULL_CYCLE ? (
          <Button variant="primary" to={`/admin/exams/cycles/${cycle.id}/publish`}>
            Publish
          </Button>
        ) : undefined
      }
    />
  );

  if (cycle.id !== FULL_CYCLE || !p || p.state === 'none') {
    return (
      <div className={s.page}>
        <BackLink to="/admin/exams/cycles">Exam timetable</BackLink>
        {head}
        <div className={s.card}>
          {cycle.id !== FULL_CYCLE ? (
            <EmptyState icon="calendar" title="Sample data covers the December cycle only" />
          ) : (
            <EmptyState icon="calendar" title={`${part} isn’t scheduled yet`} action={<Button to={`/admin/kai/exam-schedule?cycle=${cycle.id}&part=${part}`}>Schedule</Button>} />
          )}
        </div>
      </div>
    );
  }

  const readOnly = p.state === 'published';
  const recordTo = (id: string) => `/admin/exams/cycles/${cycle.id}/exams/${id}`;
  const days = WEEKS[week].days;
  const warns = [
    ...(backlog.length ? [{ k: 'backlog', icon: 'alert' as IconName, text: `${backlog.length} ${backlog.length === 1 ? 'exam is' : 'exams are'} unscheduled`, tone: 'warning' }] : []),
    ...(p.off.length ? [{ k: 'off', icon: 'alert' as IconName, text: `${plural(p.off.length, 'rule')} turned off`, tone: 'warning' }] : []),
    ...(p.edited ? [{ k: 'edited', icon: 'info' as IconName, text: 'Changed since the draft was built', tone: 'info' }] : []),
  ];

  const fix = (id: string) => {
    const ok = applyFix(cycle.id, part, id);
    const u = unfitOf(id)!;
    setToast(ok ? `${examById(id)!.code} placed on ${DAYS[u.day]} · ${slotLabel(u.slot)}. No clashes` : `${examById(id)!.code} can’t take that fix now`);
  };
  const reb = () => {
    const moved = rebalance(cycle.id, part);
    setToast(moved.length ? `Moved ${plural(moved.length, 'elective')} to lighter days` : 'No elective can move without a clash');
  };

  return (
    <div className={s.page}>
      <BackLink to="/admin/exams/cycles">Exam timetable</BackLink>
      {head}
      <StatStrip
        label="Draft summary"
        stats={[
          { label: 'In scope', value: stats.inScope },
          { label: 'Scheduled', value: stats.scheduled },
          { label: 'Backlog', value: stats.backlog, tone: stats.backlog ? 'warning' : undefined },
          { label: 'Conflicts', value: stats.conflicts, tone: stats.conflicts ? 'danger' : 'success' },
          { label: 'Students fully scheduled', value: `${num(stats.fully)} of ${num(stats.students)}` },
        ]}
      />
      <div className={s.split}>
        <section className={s.card} aria-label="Timetable">
          <div className={s.toolbar}>
            <SegmentedControl<Main>
              label="Draft view"
              value={main}
              onChange={setMain}
              items={[
                { id: 'timetable', label: 'Timetable' },
                { id: 'seating', label: 'Seating' },
                { id: 'invigilators', label: 'Invigilators' },
              ]}
            />
            <SegmentedControl<Level>
              label="Program"
              value={part}
              onChange={(v) => setQs({ part: v })}
              items={[
                { id: 'PG', label: 'PG' },
                { id: 'UG', label: 'UG' },
              ]}
            />
            <PartBadge state={p.state} version={p.version} />
            {main === 'timetable' && (
              <span className={`${s.grow} ${s.weekNav}`}>
                <SegmentedControl<Mode>
                  label="Timetable layout"
                  value={mode}
                  onChange={setMode}
                  items={[
                    { id: 'week', label: 'Week' },
                    { id: 'list', label: 'List' },
                  ]}
                />
                {mode === 'week' && (
                  <>
                    <IconButton icon="chevron-left" iconSize={16} appearance="secondary" aria-label="Previous week" disabled={week === 0} onClick={() => setWeek(week - 1)} />
                    <span className={s.weekLabel}>{WEEKS[week].label}</span>
                    <IconButton icon="chevron-right" iconSize={16} appearance="secondary" aria-label="Next week" disabled={week === WEEKS.length - 1} onClick={() => setWeek(week + 1)} />
                  </>
                )}
              </span>
            )}
          </div>

          {main === 'seating' && <SeatingView pl={mine} part={part} />}
          {main === 'invigilators' && <InvigilatorView mine={mine} all={all} cycleId={cycle.id} part={part} readOnly={readOnly} />}

          {main === 'timetable' && mode === 'week' && (
            <div className={s.weekScroll}>
              <div className={s.grid} style={{ ['--cols' as string]: days.length }}>
                <span />
                {days.map((d) => (
                  <span key={d} className={s.dayHead}>
                    {DAYS[d]}
                  </span>
                ))}
                {SLOTS.map((sl) => (
                  <WeekRow key={sl.id} slot={sl} days={days} load={load} more={more} setMore={setMore} recordTo={recordTo} />
                ))}
              </div>
            </div>
          )}

          {main === 'timetable' && mode === 'list' && (
            <>
              <table className={tb.table} aria-label="Scheduled exams">
                <thead>
                  <tr>
                    <th scope="col">Exam</th>
                    <th scope="col">Cohort</th>
                    <th scope="col">Type</th>
                    <th scope="col">Date and slot</th>
                    <th scope="col" className={tb.num}>
                      Students
                    </th>
                    <th scope="col">Rooms</th>
                    <th scope="col" aria-label="Actions" />
                  </tr>
                </thead>
                <tbody>
                  {paged.rows.map((e) => {
                    const pl = mine[e.id];
                    return (
                      <tr key={e.id}>
                        <td>
                          <span className={s.rowMain}>
                            <span className={s.rowTitle}>{e.code}</span>
                            <span className={s.rowMeta}>{e.name}</span>
                          </span>
                        </td>
                        <td>{cohortOf(e.cohort).name}</td>
                        <td>{e.core ? 'Core' : 'Elective'}</td>
                        <td className={s.nowrap}>{whenText(pl.day, pl.slot)}</td>
                        <td className={tb.num}>{e.students}</td>
                        <td>{pl.rooms.length}</td>
                        <td>
                          <span className={s.actions}>
                            <Link to={recordTo(e.id)} aria-label={`${readOnly ? 'View' : 'Edit'} ${e.code}`}>
                              <Icon name={readOnly ? 'eye' : 'edit'} size={16} />
                            </Link>
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <Pager paged={paged} noun="exams" />
            </>
          )}
        </section>

        <aside className={s.aside}>
          <section className={`${s.card} ${s.pad}`} aria-labelledby="unsched">
            <h2 id="unsched" className={s.h}>
              Unscheduled
            </h2>
            {backlog.length ? (
              <ul className={s.list}>
                {backlog.map((e) => {
                  const u = unfitOf(e.id) ?? UNFIT[0];
                  return (
                    <li key={e.id} className={s.backlogItem}>
                      <span className={s.backlogTop}>
                        <span className={s.rowMain}>
                          <span className={s.rowTitle}>
                            {e.code} {e.name}
                          </span>
                          <span className={s.rowMeta}>
                            {cohortOf(e.cohort).name} · {e.students} students
                          </span>
                        </span>
                        <InfoTip label={`Why ${e.code} didn’t fit`}>{u.reason}</InfoTip>
                      </span>
                      <span className="body-sm text-secondary">{u.fix}</span>
                      {!readOnly && (
                        <Button size="sm" onClick={() => fix(e.id)}>
                          Apply suggested fix
                        </Button>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className={s.empty}>
                <Icon name="check" size={16} /> Every exam has a slot.
              </p>
            )}
          </section>

          <section className={`${s.card} ${s.pad}`} aria-labelledby="ready">
            <h2 id="ready" className={s.h}>
              Readiness
            </h2>
            <ul className={s.list}>
              <li>
                <span className={`${s.iconTile} ${stats.conflicts ? s.tone_danger : s.tone_success}`}>
                  <Icon name={stats.conflicts ? 'alert' : 'check'} size={16} />
                </span>
                <span className={`${s.grow1} body-md`}>{stats.conflicts ? `${stats.conflicts} hard clashes` : 'Hard constraints OK'}</span>
              </li>
              {warns.map((w) => (
                <li key={w.k}>
                  <span className={`${s.iconTile} ${s[`tone_${w.tone}`]}`}>
                    <Icon name={w.icon} size={16} />
                  </span>
                  <span className={`${s.grow1} body-md`}>{w.text}</span>
                </li>
              ))}
              {top && (
                <li>
                  <span className={`${s.iconTile} ${top.pct > 85 ? s.tone_warning : s.tone_info}`}>
                    <Icon name="chart" size={16} />
                  </span>
                  <span className={`${s.grow1} body-md`}>Busiest slot {top.pct}% full</span>
                  {!readOnly && (
                    <Button size="sm" onClick={reb}>
                      Rebalance
                    </Button>
                  )}
                </li>
              )}
            </ul>
            <div className={s.slotBars} role="group" aria-label="Seats used in each slot">
              {tipEl}
              {DAYS.flatMap((_, di) =>
                SLOTS.map((sl) => {
                  const l = load[cellKey(di, sl.id)];
                  const pct = Math.round((l.seats / TOTAL_SEATS) * 100);
                  return (
                    <span
                      key={`${di}${sl.id}`}
                      className={`${s.slotBar} ${pct > 85 ? s.slotBarHot : ''}`}
                      style={{ height: `${Math.max(pct, 4)}%` }}
                      {...bind(`${di}${sl.id}`, {
                        title: `${DAYS[di]} · ${sl.label}`,
                        rows: [
                          { label: 'Exams', value: String(l.exams.length) },
                          { label: 'Seats used', value: `${num(l.seats)} of ${num(TOTAL_SEATS)}` },
                          { label: 'Full', value: `${pct}%` },
                        ],
                      })}
                    />
                  );
                }),
              )}
            </div>
            <p className={`${s.sub} body-sm`}>
              {COHORTS.filter((c) => c.level === part).length} cohorts in {part}
            </p>
          </section>
        </aside>
      </div>
      {toast && <Toast tone="success" message={toast} onClose={() => setToast(null)} />}
    </div>
  );
}

function WeekRow({
  slot,
  days,
  load,
  more,
  setMore,
  recordTo,
}: {
  slot: (typeof SLOTS)[number];
  days: number[];
  load: ReturnType<typeof loadOf>;
  more: string[];
  setMore: (f: (v: string[]) => string[]) => void;
  recordTo: (id: string) => string;
}) {
  return (
    <>
      <span className={s.slotHead}>
        {slot.label}
        <span>{slot.time}</span>
      </span>
      {days.map((d) => {
        const k = cellKey(d, slot.id);
        const l = load[k];
        const ids = l.exams.sort();
        const expanded = more.includes(k);
        const vis = expanded ? ids : ids.slice(0, 5);
        const hot = l.seats / TOTAL_SEATS > 0.85;
        return (
          <div key={k} className={`${s.cell} ${ids.length ? '' : s.cellEmpty} ${hot ? s.cellHot : ''}`}>
            <span className={s.cellHead}>{ids.length ? `${plural(ids.length, 'exam')} · ${num(l.seats)} seats` : 'No exams'}</span>
            {vis.map((id) => {
              const e = examById(id)!;
              return (
                <Link key={id} to={recordTo(id)} className={s.chip} aria-label={`${e.code}, ${e.students} students`}>
                  <span className={s.chipCode}>{e.code}</span>
                  <span>{e.students}</span>
                </Link>
              );
            })}
            {ids.length > 5 && (
              <button type="button" className={s.more} onClick={() => setMore((v) => (expanded ? v.filter((x) => x !== k) : [...v, k]))}>
                {expanded ? 'Show less' : `+${ids.length - 5} more`}
              </button>
            )}
          </div>
        );
      })}
    </>
  );
}
