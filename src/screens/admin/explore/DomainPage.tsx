import { Fragment, useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Card } from '@/components/composites';
import { Icon } from '@/components/Icon';
import { Tabs, type TabItem } from '@/components/controls';
import { KpiCards } from '@/components/KpiCards';
import t from '@/components/table.module.css';
import { DataSource, EmptyState } from '@/components/dataTrust';
import { useKai } from '@/layout/KaiContext';
import { useLinkGuard } from '@/layout/linkGuard';
import { useAdminRole } from '@/screens/admin/adminRole';
import { chairParts } from '@/screens/admin/chair/chairApi';
import { DATA_AS_OF } from '@/data/admin/institutionOps.sample';
import { programmeRows, totals, usePlacement } from '@/data/shared/placement';
import { sla, useDesk } from '@/screens/admin/serviceDesk/store';
import { FollowButton } from '@/screens/admin/following/FollowButton';
import { assign, forItem, shortName, useAssignments } from '@/screens/admin/assign/assignStore';
import { ownerKeyOf } from '@/screens/admin/priorities/priorityStore';
import { Toast } from '@/components/controls';
import { AttendancePass } from './AttendancePass';
import { DOMAIN_ROLES, buildDomain, domainCards, type Slug, type Tone } from './domains';
import { DEPT, isDeptScoped, scopeCard, scopeDomain } from './deptScope';
import { Crumbs, Eyebrow, PairBars, Pill, StatusNote, TrendLine } from './exploreKit';
import s from './explore.module.css';

/**
 * Explore domain page (Rubina's /explore/domain/:slug): analysis and recommended actions with owner and impact, four
 * stat cards, a trend, the institution comparison, the constituent-institutions table with status and note, and the
 * underlying records, with Ask Vedhra and Follow. Figures come from the same sources as the Intelligence pages it
 * links to. Budget and Rankings have their own modules, so their slugs open those. UI pass (21 Dec): compact stat cards on
 * top, Analysis and Recommended actions as two separate cards, then charts, institutions and records in tabs.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
type DomainTab = 'charts' | 'constituents' | 'records';
const TONE_PILL: Record<Tone, 'success' | 'warning' | 'danger' | 'info'> = { success: 'success', warning: 'warning', danger: 'danger', info: 'info' };

/** **bold** in a finding */
function Rich({ text }: { text: string }) {
  const parts = text.split('**');
  return (
    <>
      {parts.map((p, i) => (i % 2 ? <b key={i}>{p}</b> : <Fragment key={i}>{p}</Fragment>))}
    </>
  );
}

export default function DomainPage() {
  const { slug = '' } = useParams();
  const role = useAdminRole();
  const canOpen = useLinkGuard();
  const { openPanel } = useKai();
  const P = chairParts();
  const ch = P.useST();
  const pst = usePlacement();
  const desk = useDesk();
  const live = useMemo(() => {
    const tt = totals(pst);
    const within = desk.list.filter((x: any) => ['ok', 'met'].includes(sla(x).k)).length;
    const total = desk.list.filter((x: any) => sla(x).k !== 'none' && sla(x).k !== 'paused').length;
    return {
      placement: { pct: tt.pct, placed: tt.placed, offers: tt.offers, ready: tt.ready, coach: tt.coach },
      placementRows: programmeRows(pst).map((r) => ({ name: r.p.name, finalYear: r.p.finalYear, placed: r.placed, pct: r.pct, avg: r.avg, need: r.need })),
      sla: { within, total },
      goalHistory: (id: string) => (ch.goals as any[]).find((g) => g.id === id)?.history as number[] | undefined,
      role: role.key,
    };
  }, [pst, desk, ch, role.key]);

  // ?record=<first cell> (from global search, e.g. a capital project) opens Underlying records on that row
  const [sp] = useSearchParams();
  const record = sp.get('record');
  const [tab, setTab] = useState<DomainTab>(record ? 'records' : 'charts');
  useEffect(() => {
    if (!record) return;
    setTab('records');
    const id = window.setTimeout(() => document.querySelector('[data-record-hit="1"]')?.scrollIntoView({ block: 'center' }), 50);
    return () => window.clearTimeout(id);
  }, [record]);
  const asg = useAssignments();
  const [toast, setToast] = useState<string | null>(null);
  // The HOD sees the department (School of Computing) with the University as the labelled benchmark
  const deptView = isDeptScoped(role.key);
  const card0 = domainCards().find((d) => d.slug === slug);
  const card = card0 && deptView ? scopeCard(card0) : card0;
  const scopeName = deptView ? ` · ${DEPT.name}` : '';
  if (slug === 'budget') return <Navigate to="/admin/budget" replace />;
  if (slug === 'rankings') return <Navigate to="/admin/rankings" replace />;
  const d0 = card ? buildDomain(slug as Slug, live) : null;
  const d = d0 && deptView ? scopeDomain(d0) : d0;

  if (!card || !d)
    return (
      <div className={s.page}>
        <Crumbs items={[{ label: 'Explore', to: '/admin/explore' }, { label: 'Not found' }]} />
        <Card>
          <EmptyState title="This domain does not exist" hint="Open Explore to see the domains in your area." />
          <div>
            <Button to="/admin/explore">Back to Explore</Button>
          </div>
        </Card>
      </div>
    );
  if (!DOMAIN_ROLES[d.slug].includes(role.key))
    return (
      <div className={s.page}>
        <Crumbs items={[{ label: 'Explore', to: '/admin/explore' }, { label: card.title }]} />
        <Card>
          <EmptyState title="This domain is not in your access" hint="Your role sees the domains its duties cover. Ask the Vice-Chancellor’s office for a report if you need it." />
          <div>
            <Button to="/admin/explore">Back to Explore</Button>
          </div>
        </Card>
      </div>
    );

  const tabItems: TabItem<DomainTab>[] = [
    { id: 'charts', label: 'Charts' },
    { id: 'constituents', label: 'Constituent institutions', count: d.table.rows.length },
    { id: 'records', label: 'Underlying records', count: d.records.reduce((n, r) => n + r.rows.length, 0) },
  ];

  return (
    <div className={s.page}>
      <div className={s.stack}>
        <Crumbs items={[{ label: 'Explore', to: '/admin/explore' }, { label: d.title }]} />
        <p className={s.overline}>{d.eyebrow}</p>
        <div className={s.titleRow}>
          <h1 className="heading-xl text-primary">{d.title}</h1>
          <div className={s.actions}>
            {d.external && (
              <Pill tone="info" dot>
                External estimate
              </Pill>
            )}
            <FollowButton subject={{ id: `domain:${d.slug}`, title: `${card.title}${scopeName}`, subjectType: 'Domain', latestSignal: card.metric, targetRoute: `/admin/explore/domain/${d.slug}`, scope: deptView ? DEPT.scope : 'group' }} />
            <Button size="sm" variant="ai" onClick={() => openPanel(`About ${card.title}${deptView ? ` for ${DEPT.name}, ${DEPT.instName}` : ''}: what changed, why, and what should we do first?`)}>
              Ask Vedhra
            </Button>
          </div>
        </div>
      </div>

      <KpiCards items={d.kpis} label={`${card.title} figures`} className={`${s.kpis4} ${s.kpiCompact}`} />

      <div className={s.analysis}>
        <Card className={s.sectionCard} aria-labelledby="analysis">
          <Eyebrow id="analysis" hint={`${d.findings.length} key findings`}>
            Analysis
          </Eyebrow>
          <ul className={s.findings}>
            {d.findings.map((f, i) => (
              <li key={i}>
                <Rich text={f} />
              </li>
            ))}
          </ul>
        </Card>
        <Card className={s.sectionCard} aria-labelledby="recs">
          <Eyebrow id="recs" hint="Owner · expected impact">
            Recommended actions
          </Eyebrow>
          <ol className={s.recs}>
            {d.recs.map((r, i) => (
              <li key={i}>
                <span className={s.num}>{i + 1}</span>
                <span className={s.recText}>
                  {r.action}
                  <span className={s.recPills}>
                    <Pill>
                      <Icon name="user" size={12} /> {r.owner}
                    </Pill>
                    <Pill tone="success">{r.impact}</Pill>
                  </span>
                </span>
                <span className={s.recAct}>
                  {r.to && canOpen(r.to) && (
                    <Link className={s.link} to={r.to} aria-label={`Open: ${r.action}`}>
                      Act <Icon name="arrow-right" size={14} />
                    </Link>
                  )}
                  {(() => {
                    // Every recommendation can go to its owner as a task (Tasks, with the origin back here); once sent it
                    // shows who holds it, so the same action is never assigned twice
                    const itemId = `explore-${slug}-${i}${deptView ? `-${DEPT.id}` : ''}`;
                    const sent = forItem(itemId, asg);
                    const to = ownerKeyOf(r.owner) ?? 'vc';
                    if (sent)
                      return (
                        <Link className={s.link} to={`/admin/assigned/${sent.id}`} aria-label={`Assigned: ${r.action}`}>
                          With {shortName(sent.holder)} <Icon name="arrow-right" size={14} />
                        </Link>
                      );
                    if (role.key !== 'super' && role.key !== 'vc' && ownerKeyOf(r.owner) !== role.key) return null;
                    return (
                      <button
                        type="button"
                        className={s.link}
                        aria-label={`Assign: ${r.action}`}
                        onClick={() => {
                          assign({ itemId, kind: 'action', topic: `${d.title}${scopeName}`, title: r.action, area: `${d.title}${scopeName}`, happened: `Recommended in Explore · ${d.title}${scopeName}.`, recommend: r.action, impact: r.impact, link: `/admin/explore/domain/${slug}` }, role.key, to, `From Explore · ${d.title}`);
                          setToast(`Assigned to ${shortName(to)}${scopeName} · in Tasks`);
                        }}
                      >
                        Assign <Icon name="arrow-right" size={14} />
                      </button>
                    );
                  })()}
                </span>
              </li>
            ))}
          </ol>
        </Card>
      </div>

      <Card className={s.sectionCard} aria-label="Charts, institutions and records">
        <Tabs items={tabItems} value={tab} onChange={setTab} label="Charts, institutions and records" />
        {tab === 'charts' && (
          <div className={s.tabPanel}>
            <div className={s.split}>
              <div className={s.chart}>
                <div className={s.chartHead}>
                  <h2 className="heading-sm" style={{ margin: 0 }}>
                    {d.compare.title}
                  </h2>
                  <span className="body-xs text-tertiary">{d.period}</span>
                </div>
                <PairBars rows={d.compare.rows} a={d.compare.a} b={d.compare.b} label={d.compare.title} unit={d.compare.unit} />
              </div>
              {d.trend ? (
                <div className={s.chart}>
                  <div className={s.chartHead}>
                    <h2 className="heading-sm" style={{ margin: 0 }}>
                      {d.trend.title}
                    </h2>
                  </div>
                  <TrendLine points={d.trend.points} labels={d.trend.labels} target={d.trend.target} label={d.trend.title} unit={d.trend.unit} />
                </div>
              ) : (
                <EmptyState title="No trend yet" hint="The trend appears once two periods are recorded." />
              )}
            </div>
            {d.attendancePass && <AttendancePass only={role.key === 'dept' ? (sc) => sc === 'Computing' : undefined} />}
          </div>
        )}

        {tab === 'constituents' && (
          <section className={s.tableWrap} aria-labelledby="constituents">
            <h2 id="constituents" className="visually-hidden">
              Constituent institutions
            </h2>
            <table className={`${t.table} ${t.dense}`} aria-label="Constituent institutions">
              <thead>
                <tr>
                  {d.table.cols.map((c, i) => (
                    <th key={c} className={i > 0 && i < d.table.cols.length - 1 ? t.num : undefined}>
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {d.table.rows.map((r) => (
                  <tr key={r.name}>
                    <td>
                      <span className="label-md">{r.name}</span>
                      {r.sub && <span className="body-xs text-tertiary"> {r.sub}</span>}
                    </td>
                    {r.cells.map((c, i) => (
                      <td key={i} className={t.num}>
                        {c}
                      </td>
                    ))}
                    <td>
                      <StatusNote tone={TONE_PILL[r.tone]}>{r.note}</StatusNote>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        {tab === 'records' &&
          d.records.map((rec) => (
            <section key={rec.title} className={s.stack} aria-label={rec.title}>
              <Eyebrow hint={rec.to && canOpen(rec.to.to) ? <Link className={s.link} to={rec.to.to}>{rec.to.label} →</Link> : undefined}>{`Underlying records · ${rec.title}`}</Eyebrow>
              <div className={s.tableWrap}>
                {rec.rows.length === 0 ? (
                  <EmptyState title="No records in your scope" />
                ) : (
                  <table className={`${t.table} ${t.dense}`} aria-label={rec.title}>
                    <thead>
                      <tr>
                        {rec.cols.map((c, i) => (
                          <th key={c} className={i >= rec.numFrom ? t.num : undefined}>
                            {c}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {rec.rows.map((row, ri) => (
                        <tr key={ri} data-record-hit={record && String(row[0]) === record ? '1' : undefined} aria-current={record && String(row[0]) === record ? 'true' : undefined} style={record && String(row[0]) === record ? { background: 'var(--color-bg-brand-subtle, #EEF2FF)' } : undefined}>
                          {row.map((c, i) => (
                            <td key={i} className={i >= rec.numFrom ? t.num : i === 0 ? 'label-md' : undefined}>
                              {c}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </section>
          ))}
      </Card>

      <div className={s.footer}>
        <DataSource source={d.source} updated={DATA_AS_OF.label} stale={false} />
        <span className={s.actions}>
          {d.modules
            .filter((m) => canOpen(m.to))
            .map((m) => (
              <Button key={m.to} size="sm" to={m.to}>
                {`Open ${m.label}`}
              </Button>
            ))}
        </span>
      </div>
      {toast && <Toast tone="success" message={toast} onClose={() => setToast(null)} />}
    </div>
  );
}
