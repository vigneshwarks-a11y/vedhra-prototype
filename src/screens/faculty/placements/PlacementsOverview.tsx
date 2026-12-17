import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon, type IconName } from '@/components/Icon';
import { useChartTip, share } from '@/components/ChartTip';
import { InfoTip } from '@/components/InfoTip';
import { Avatar, Badge } from '@/components/primitives';
import { EmptyState, PageHeader, SegmentedControl, Toast } from '@/components/controls';
import { useKaiLauncher } from '@/layout/KaiContext';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { MENTEES, STATUS_LABEL, menteePath, type MenteeStatus } from '@/data/placements.sample';
import { GUIDANCE_WEEKLY, NEXT_SESSIONS, OFFERS_BY_TIER, PLACEMENT_ALERTS, READINESS_BANDS, STATUS_TONE, WAITING_TILES, isInterning, seasonFunnel } from '@/data/placements.overview.sample';
import s from './placements.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');
const byId = (id: string) => MENTEES.find((m) => m.id === id)!;

export function PlacementsOverview() {
  usePageBreadcrumb('Placements / Overview');
  useKaiLauncher(
    useMemo(
      () => ({
        context: 'About your mentees',
        suggestions: ['Who needs me most this week?', 'Which mentees could apply to the next Dream drive?'] as [string, string],
      }),
      [],
    ),
  );

  const stats: { icon: IconName; label: string; value: number; to: string; tone?: 'danger' }[] = [
    { icon: 'users', label: 'My mentees', value: MENTEES.length, to: '/placements/mentees' },
    { icon: 'check', label: 'Placed', value: MENTEES.filter((m) => m.status === 'placed').length, to: '/placements/mentees?filter=placed' },
    { icon: 'interview', label: 'In interviews', value: MENTEES.filter((m) => m.status === 'interviewing').length, to: '/placements/mentees?filter=interviewing' },
    { icon: 'search', label: 'Still searching', value: MENTEES.filter((m) => m.status === 'searching').length, to: '/placements/mentees?filter=searching' },
    { icon: 'briefcase', label: 'Interning now', value: MENTEES.filter(isInterning).length, to: '/placements/mentees?filter=interning' },
    { icon: 'alert', label: 'At risk', value: MENTEES.filter((m) => m.atRisk).length, to: '/placements/mentees?filter=at-risk', tone: 'danger' },
  ];

  return (
    <div className={s.page}>
      <PageHeader title="Placements" subtitle="2026-27 season" />

      <div className={s.statRow6}>
        {stats.map((st) => (
          <Link key={st.label} to={st.to} className={s.statCard}>
            <span className={s.statHead}>
              <span className={cx(s.tile, st.tone === 'danger' && s.tileDanger)}>
                <Icon name={st.icon} size={14} />
              </span>
              <span className="label-sm text-secondary">{st.label}</span>
            </span>
            <span className={cx('numeric-lg tabular', st.tone === 'danger' ? 'text-danger' : 'text-primary')}>{st.value}</span>
          </Link>
        ))}
      </div>

      <Alerts />

      <div className={s.grid3}>
        <StatusDonut />
        <Funnel />
        <Readiness />
      </div>

      <section className={s.card} aria-labelledby="waiting-h">
        <h2 id="waiting-h" className="heading-sm text-primary">
          Waiting for me
        </h2>
        <div className={s.waitGrid}>
          {WAITING_TILES.map((w) => (
            <Link key={w.id} to={w.to} className={cx(s.waitTile, w.count === 0 && s.waitDone)}>
              <span className={cx(s.tile, w.count > 0 && w.id !== 'all' && s.tileWarn)}>
                <Icon name={w.icon} size={14} />
              </span>
              <span className={s.waitText}>
                <span className="numeric-md text-primary tabular">{w.count}</span>
                <span className="body-xs text-secondary">{w.label}</span>
              </span>
              <Icon name="chevron-right" size={16} className={s.waitArrow} />
            </Link>
          ))}
        </div>
      </section>

      <div className={s.grid2wide}>
        <Watch />
        <Offers />
      </div>

      <div className={s.grid3}>
        <GuidanceChart />
        <Sessions />
        <Interviews />
      </div>
    </div>
  );
}

/* ── Alerts from the placement office ── */
function Alerts() {
  const [seen, setSeen] = useState<string[]>([]);
  const [toast, setToast] = useState<{ message: string; undo: () => void } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);
  const open = PLACEMENT_ALERTS.filter((a) => !seen.includes(a.id));
  const mark = (id: string) => {
    setSeen((x) => [...x, id]);
    setToast({ message: 'Marked seen', undo: () => setSeen((x) => x.filter((y) => y !== id)) });
  };
  return (
    <>
      {open.length > 0 && (
        <section className={s.card} aria-labelledby="alerts-h">
          <div className={s.cardHead}>
            <h2 id="alerts-h" className="heading-sm text-primary">
              Needs attention
            </h2>
            <Badge tone="danger">{open.length}</Badge>
          </div>
          <ul className={s.alertList}>
            {open.map((a) => (
              <li key={a.id} className={s.alertRow}>
                <span className={cx(s.tile, a.tone === 'danger' ? s.tileDanger : a.tone === 'warning' ? s.tileWarn : undefined)}>
                  <Icon name="alert" size={14} />
                </span>
                <Link to={a.to} className={cx('label-md text-primary', s.alertTitle)}>
                  {a.title}
                </Link>
                <InfoTip label={`About: ${a.title}`}>{a.detail}</InfoTip>
                <span className="body-xs text-tertiary">{a.meta}</span>
                <span className={s.spacer} />
                <Button size="sm" icon="check" onClick={() => mark(a.id)}>
                  Mark seen
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {toast && <Toast message={toast.message} action={{ label: 'Undo', onClick: () => (toast.undo(), setToast(null)) }} onClose={closeToast} />}
    </>
  );
}

/* ── Where my mentees stand: donut + legend ── */
function StatusDonut() {
  const order: MenteeStatus[] = ['placed', 'interviewing', 'searching', 'not-eligible', 'not-registered', 'on-hold'];
  const rows = order.map((st) => ({ st, n: MENTEES.filter((m) => m.status === st).length })).filter((r) => r.n > 0);
  const total = MENTEES.length;
  const R = 52;
  const C = 2 * Math.PI * R;
  let offset = 0;
  const { bind, tipEl, activeId } = useChartTip();
  return (
    <section className={s.card} aria-labelledby="stand-h">
      {tipEl}
      <h2 id="stand-h" className="heading-sm text-primary">
        Where my mentees stand
      </h2>
      <div className={s.donutRow}>
        <svg viewBox="0 0 140 140" className={s.donut} role="img" aria-label={rows.map((r) => `${STATUS_LABEL[r.st]} ${r.n}`).join(', ')}>
          <circle cx="70" cy="70" r={R} fill="none" stroke="var(--bg-subtle)" strokeWidth="16" />
          {rows.map((r) => {
            const len = (r.n / total) * C;
            const el = (
              <circle
                key={r.st}
                {...bind(r.st, {
                  title: STATUS_LABEL[r.st],
                  rows: [
                    { label: 'Mentees', value: `${r.n} of ${total}`, color: STATUS_TONE[r.st] },
                    { label: 'Share', value: share(r.n, total) },
                  ],
                })}
                className={s.hoverSeg}
                cx="70"
                cy="70"
                r={R}
                fill="none"
                stroke={STATUS_TONE[r.st]}
                strokeWidth={activeId === r.st ? 20 : 16}
                strokeDasharray={`${len - 2} ${C - len + 2}`}
                strokeDashoffset={-offset}
                transform="rotate(-90 70 70)"
              />
            );
            offset += len;
            return el;
          })}
          <text x="70" y="68" textAnchor="middle" className={s.donutNum}>
            {total}
          </text>
          <text x="70" y="86" textAnchor="middle" className={s.donutCap}>
            mentees
          </text>
        </svg>
        <ul className={s.legend}>
          {rows.map((r) => (
            <li key={r.st}>
              <Link to={`/placements/mentees?filter=${r.st}`} className={s.legendRow}>
                <span className={s.legendDot} style={{ background: STATUS_TONE[r.st] }} />
                <span className="body-sm text-secondary">{STATUS_LABEL[r.st]}</span>
                <span className="label-md text-primary tabular">{r.n}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ── Season funnel ── */
function Funnel() {
  const steps = seasonFunnel();
  const max = Math.max(1, steps[0].value);
  const { bind, tipEl } = useChartTip();
  return (
    <section className={s.card} aria-labelledby="funnel-h">
      {tipEl}
      <div className={s.cardHead}>
        <h2 id="funnel-h" className="heading-sm text-primary">
          Season funnel
        </h2>
        <InfoTip label="About the season funnel">All applications your mentees made this season, and how far they got.</InfoTip>
      </div>
      <ul className={s.funnel}>
        {steps.map((st, i) => (
          <li
            key={st.label}
            className={cx(s.funnelRow, s.hoverRow)}
            {...bind(st.label, {
              title: st.label,
              rows:
                i === 0
                  ? [{ label: 'Applications', value: String(st.value) }]
                  : [
                      { label: 'Mentees', value: String(st.value) },
                      { label: 'Of applications', value: share(st.value, max) },
                    ],
            })}
            role="listitem"
          >
            <span className="body-sm text-secondary">{st.label}</span>
            <span className={s.funnelTrack}>
              <span className={s.funnelBar} style={{ width: `${Math.max(4, (st.value / max) * 100)}%`, opacity: 1 - i * 0.18 }} />
            </span>
            <span className="label-md text-primary tabular">{st.value}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ── Placement readiness: gauge + bands ── */
function Readiness() {
  const avg = Math.round(MENTEES.reduce((a, m) => a + m.readiness, 0) / MENTEES.length);
  const bands = READINESS_BANDS.map((b) => ({ ...b, n: MENTEES.filter((m) => m.readiness >= b.min && m.readiness <= b.max).length }));
  const maxN = Math.max(1, ...bands.map((b) => b.n));
  const R = 54;
  const half = Math.PI * R;
  const { bind, tipEl } = useChartTip();
  return (
    <section className={s.card} aria-labelledby="ready-h">
      {tipEl}
      <div className={s.cardHead}>
        <h2 id="ready-h" className="heading-sm text-primary">
          Placement readiness
        </h2>
        <InfoTip label="About readiness">Average of resume, mock interviews, aptitude scores and profile completeness.</InfoTip>
      </div>
      <div className={s.readyRow}>
        <svg
          viewBox="0 0 140 80"
          className={cx(s.gauge, s.hoverSeg)}
          {...bind('avg', {
            title: 'Average readiness',
            rows: [
              { label: 'Average', value: `${avg}%`, color: 'var(--brand-600, #173b9b)' },
              { label: 'Mentees', value: String(MENTEES.length) },
            ],
          })}
        >
          <path d="M 16 72 A 54 54 0 0 1 124 72" fill="none" stroke="var(--bg-subtle)" strokeWidth="12" strokeLinecap="round" />
          <path d="M 16 72 A 54 54 0 0 1 124 72" fill="none" stroke="var(--brand-600, #173b9b)" strokeWidth="12" strokeLinecap="round" strokeDasharray={`${(avg / 100) * half} ${half}`} />
          <text x="70" y="66" textAnchor="middle" className={s.donutNum}>
            {avg}%
          </text>
        </svg>
        <div className={s.histo} aria-label="Mentees by readiness">
          {bands.map((b) => (
            <div
              key={b.label}
              className={cx(s.histoCol, s.hoverRow)}
              {...bind(b.label, {
                title: `Readiness ${b.label}`,
                rows: [
                  { label: 'Mentees', value: String(b.n), color: 'var(--brand-600, #173b9b)' },
                  { label: 'Share', value: share(b.n, MENTEES.length) },
                ],
              })}
            >
              <span className="label-sm text-primary tabular">{b.n}</span>
              <span className={s.histoBar} style={{ height: `${(b.n / maxN) * 56 + 4}px` }} />
              <span className="body-xs text-tertiary">{b.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ── Mentees to watch ── */
type WatchView = 'cutoff' | 'hold' | 'logs';
function Watch() {
  const [view, setView] = useState<WatchView>('cutoff');
  const lists: Record<WatchView, typeof MENTEES> = {
    cutoff: MENTEES.filter((m) => m.atRisk === 'Below cutoff'),
    hold: MENTEES.filter((m) => m.status === 'on-hold'),
    logs: MENTEES.filter((m) => m.internship?.state === 'log-overdue'),
  };
  const rows = lists[view];
  return (
    <section className={s.card} aria-labelledby="watch-h">
      <div className={s.cardHead}>
        <h2 id="watch-h" className="heading-sm text-primary">
          Mentees to watch
        </h2>
        <span className={s.spacer} />
        <SegmentedControl
          label="Mentees to watch"
          value={view}
          onChange={setView}
          items={[
            { id: 'cutoff', label: `Below cutoff · ${lists.cutoff.length}` },
            { id: 'hold', label: `On hold · ${lists.hold.length}` },
            { id: 'logs', label: `Logs overdue · ${lists.logs.length}` },
          ]}
        />
      </div>
      {rows.length ? (
        <ul className={s.personList}>
          {rows.map((m) => (
            <li key={m.id}>
              <Link to={menteePath(m.id)} className={s.personRow}>
                <Avatar initials={m.initials} size="sm" />
                <span className={s.personText}>
                  <span className="label-md text-primary">{m.name}</span>
                  <span className="body-xs text-tertiary">
                    {m.roll} · {m.programme}
                  </span>
                </span>
                <Badge tone={view === 'cutoff' ? 'danger' : 'warning'}>{view === 'logs' ? m.internship?.company : STATUS_LABEL[m.status]}</Badge>
                <Icon name="chevron-right" size={16} className={s.waitArrow} />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title="No one here" />
      )}
    </section>
  );
}

/* ── Offers by tier ── */
function Offers() {
  const total = OFFERS_BY_TIER.reduce((a, o) => a + o.count, 0);
  const { bind, tipEl } = useChartTip();
  return (
    <section className={s.card} aria-labelledby="offers-h">
      {tipEl}
      <div className={s.cardHead}>
        <h2 id="offers-h" className="heading-sm text-primary">
          Offers by tier
        </h2>
        <span className="body-xs text-tertiary">{total} offers</span>
      </div>
      <ul className={s.tierList}>
        {OFFERS_BY_TIER.map((o) => (
          <li
            key={o.tier}
            className={cx(s.tierRow, s.hoverRow)}
            {...bind(o.tier, {
              title: `${o.tier} · ${o.range}`,
              rows: [
                { label: 'Offers', value: String(o.count) },
                { label: 'Share', value: share(o.count, total) },
              ],
            })}
            role="listitem"
          >
            <span className={s.tierLabel}>
              <span className="label-md text-primary">{o.tier}</span>
              <span className="body-xs text-tertiary">{o.range}</span>
            </span>
            <span className={s.funnelTrack}>
              <span className={s.funnelBar} style={{ width: `${(o.count / Math.max(1, total)) * 100}%` }} />
            </span>
            <span className="label-md text-primary tabular">{o.count}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ── Guidance week by week (line chart) ── */
function GuidanceChart() {
  const W = 300;
  const H = 120;
  const pad = { l: 20, r: 20, t: 12, b: 22 };
  const max = Math.max(...GUIDANCE_WEEKLY.map((g) => g.sessions), 1);
  const x = (i: number) => pad.l + (i * (W - pad.l - pad.r)) / (GUIDANCE_WEEKLY.length - 1);
  const y = (v: number) => pad.t + (1 - v / max) * (H - pad.t - pad.b);
  const pts = GUIDANCE_WEEKLY.map((g, i) => `${x(i)},${y(g.sessions)}`).join(' ');
  const total = GUIDANCE_WEEKLY.reduce((a, g) => a + g.sessions, 0);
  const { bind, tipEl, activeId } = useChartTip();
  const step = (W - pad.l - pad.r) / (GUIDANCE_WEEKLY.length - 1);
  return (
    <section className={s.card} aria-labelledby="guide-h">
      {tipEl}
      <div className={s.cardHead}>
        <h2 id="guide-h" className="heading-sm text-primary">
          Guidance week by week
        </h2>
        <span className="body-xs text-tertiary">{total} sessions · 8 weeks</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className={s.line} role="img" aria-label={GUIDANCE_WEEKLY.map((g) => `${g.week}: ${g.sessions}`).join(', ')}>
        {[0, max / 2, max].map((v) => (
          <g key={v}>
            <line x1={pad.l} x2={W - pad.r} y1={y(v)} y2={y(v)} stroke="var(--border-subtle)" />
            <text x={pad.l - 6} y={y(v) + 3} textAnchor="end" className={s.axis}>
              {Math.round(v)}
            </text>
          </g>
        ))}
        <polyline points={pts} fill="none" stroke="var(--brand-600, #173b9b)" strokeWidth="2" strokeLinejoin="round" />
        {GUIDANCE_WEEKLY.map((g, i) => (
          <g key={g.week}>
            {activeId === g.week && <line x1={x(i)} x2={x(i)} y1={pad.t} y2={H - pad.b} stroke="var(--border-default)" strokeDasharray="3 3" />}
            <circle cx={x(i)} cy={y(g.sessions)} r={activeId === g.week ? 4.5 : 3} fill={activeId === g.week ? 'var(--brand-600, #173b9b)' : 'var(--bg-surface)'} stroke="var(--brand-600, #173b9b)" strokeWidth="2" />
            <rect
              x={x(i) - step / 2}
              y={pad.t}
              width={step}
              height={H - pad.t - pad.b}
              fill="transparent"
              className={s.hoverSeg}
              {...bind(g.week, { title: `Week of ${g.week}`, rows: [{ label: 'Sessions', value: String(g.sessions), color: 'var(--brand-600, #173b9b)' }] })}
            />
            {i % 2 === 1 && (
              <text x={x(i)} y={H - 6} textAnchor="middle" className={s.axis}>
                {g.week}
              </text>
            )}
          </g>
        ))}
      </svg>
    </section>
  );
}

/* ── My next sessions ── */
function Sessions() {
  return (
    <section className={s.card} aria-labelledby="sess-h">
      <div className={s.cardHead}>
        <h2 id="sess-h" className="heading-sm text-primary">
          My next sessions
        </h2>
        <span className={s.spacer} />
        <Link to="/placements/guidance" className="label-sm text-link">
          All
        </Link>
      </div>
      <ul className={s.personList}>
        {NEXT_SESSIONS.map((x) => {
          const m = byId(x.menteeId);
          return (
            <li key={x.id} className={s.sessionRow}>
              <span className={s.when}>
                <span className="label-sm text-primary">{x.day}</span>
                <span className="body-xs text-tertiary tabular">{x.time}</span>
              </span>
              <span className={s.personText}>
                <span className="label-md text-primary">{m.name}</span>
                <span className="body-xs text-tertiary">
                  {x.topic} · {x.mode}
                </span>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/* ── My mentees' next interviews ── */
function Interviews() {
  const rows = MENTEES.filter((m) => m.nextInterview);
  return (
    <section className={s.card} aria-labelledby="int-h">
      <h2 id="int-h" className="heading-sm text-primary">
        Next interviews
      </h2>
      {rows.length ? (
        <ul className={s.personList}>
          {rows.map((m) => (
            <li key={m.id}>
              <Link to={menteePath(m.id)} className={s.personRow}>
                <Avatar initials={m.initials} size="sm" />
                <span className={s.personText}>
                  <span className="label-md text-primary">{m.name}</span>
                  <span className="body-xs text-tertiary">{m.nextInterview!.company}</span>
                </span>
                <span className="label-sm text-secondary tabular">{m.nextInterview!.when}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState icon="calendar" title="No interviews booked" />
      )}
    </section>
  );
}
