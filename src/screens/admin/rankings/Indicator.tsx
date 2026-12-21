import { Link, useParams } from 'react-router-dom';
import { Card } from '@/components/composites';
import { BackLink, PageHeader } from '@/components/controls';
import { Badge } from '@/components/primitives';
import { DataSource, EmptyState } from '@/components/dataTrust';
import { fmtInd, indicatorNow, useIndicators } from '@/store/indicators';
import { schoolCapacity, NORMS } from '@/store/capacityModel';
import { verifiedIds } from '@/store/indicators';
import { useRankingState } from './rankingModel';
import { AnalysisCard, ContextLine, DetailTabs, FollowButton, Kpis, LineChart, Panel, rk as s, timeNow } from './rkKit';
import { RecordsTable } from './VerifyRecords';

const FW_SLUG: Record<string, string> = { NIRF: 'nirf', QS: 'qs', NBA: 'nba', NAAC: 'naac', THE: 'the' };

/**
 * Indicator deep dive (/admin/rankings/indicator/:slug, Rubina R-4.6.1–10): current with status, previous, target,
 * peer median and who is responsible; the trend against the benchmark; how it is calculated; which frameworks use it;
 * and the contributing records, each verifiable — a verification recomputes every framework that uses the figure.
 * Generalises the NAAC metric page (NaacMetric) to every ranking indicator.
 */
export default function Indicator() {
  const { slug = '' } = useParams();
  const ist = useIndicators();
  const rk = useRankingState();
  const ind = indicatorNow(slug, ist);
  if (!ind)
    return (
      <div className={s.page}>
        <BackLink to="/admin/rankings">Ranking and Accreditation</BackLink>
        <Card>
          <EmptyState title="Indicator not found" hint="Open an indicator from a framework page or Needs attention." />
        </Card>
      </div>
    );
  const d = ind.def;
  const f = (v: number) => fmtInd(d, v);
  const vsPeer = Math.round(((ind.value - d.peer) / d.peer) * 100);
  const cap = d.capacity ? schoolCapacity(d.capacity, verifiedIds(ist)) : null;
  const statusLabel = ind.status === 'good' ? 'Healthy' : ind.status === 'pending' ? 'Pending verification' : 'Poor performance';
  const current = cap ? `${f(ind.value)} (${cap.eligible} eligible faculty)` : `${f(ind.value)}${d.lowerBetter ? '' : ` (${vsPeer >= 0 ? '+' : ''}${vsPeer}% vs peers)`}`;
  const targetText = cap ? `${f(d.target)} (${Math.ceil(cap.students / d.target)} eligible faculty)` : f(d.target);
  return (
    <div className={s.page}>
      <BackLink to="/admin/rankings">Ranking and Accreditation</BackLink>
      <PageHeader overline={d.eyebrow} title={d.title} kaiLine={false} icon={false} actions={<FollowButton subject={{ id: `ind-${d.slug}`, title: d.title, subjectType: 'Cross-functional indicator', targetRoute: `/admin/rankings/indicator/${d.slug}`, latestSignal: `${f(ind.value)} · target ${f(d.target)}` }} />} />
      <ContextLine period={d.period} scope={d.scope} benchmark={d.benchmark} />
      <Kpis
        label="Indicator"
        items={[
          { label: 'Current', icon: 'chart', value: f(ind.value), meta: statusLabel, metaTone: ind.status === 'good' ? 'success' : ind.status === 'pending' ? 'warning' : 'danger' },
          { label: 'Previous', icon: 'clock', value: f(ind.previous), meta: cap ? `${cap.years[1].eligible} eligible · ${cap.years[1].ay}` : d.previousNote ?? 'Last period' },
          { label: 'Target', icon: 'target', value: f(d.target), meta: cap ? `${Math.ceil(cap.students / d.target)} eligible faculty` : 'Approved target' },
          { label: 'Peer median', icon: 'users', value: f(d.peer), meta: d.peerNote },
          { label: 'Responsible', icon: 'user', value: d.responsible.split(' · ')[0].split(', ').slice(-1)[0], meta: [d.responsible.split(' · ')[0].split(', ')[0], ...d.responsible.split(' · ').slice(1)].join(' · ') },
        ]}
      />
      <AnalysisCard
        lines={[
          <>
            Current <b>{current}</b> vs target <b>{targetText}</b> (peer median {f(d.peer)}, {d.peerNote}).
          </>,
          <>
            {ind.pending} record{ind.pending === 1 ? '' : 's'} pending verification, {ind.vacant} vacant.
          </>,
          <>Feeds {d.usedBy.join(', ')}.</>,
        ]}
        actions={[
          ind.pending ? { title: `Verify the ${ind.pending} pending record${ind.pending === 1 ? '' : 's'}`, owner: d.responsible.split(' · ')[0].split(',')[0], tag: 'Immediate score lift', to: `/admin/rankings/indicator/${d.slug}?view=records` } : { title: 'All records are verified', owner: d.responsible.split(',')[0] },
          cap ? { title: 'Model the effect of verification and hiring', owner: 'Vice-Chancellor', to: '/admin/rankings/scenarios' } : { title: 'See the framework this moves most', to: `/admin/rankings/fw/${FW_SLUG[d.usedBy[0]]}` },
          { title: 'Ask what is blocking verification', ask: `What is blocking verification of the ${d.title.toLowerCase()} records, and who needs to act?` },
        ]}
      />
      <DetailTabs
        label="Indicator details"
        tabs={[
          { id: 'records', label: 'Contributing records', count: ind.pending || undefined, content: (
            <>
            <Panel title="Contributing records" sub={`${ind.pending} pending verification${ind.vacant ? ` · ${ind.vacant} vacant` : ''}`}>
              <RecordsTable records={ind.records} verifiers={d.verifiers} indicator={d.slug} />
            </Panel>
            </>
          ) },
          { id: 'trend', label: 'Trend and calculation', content: (
            <>
          <div className={s.grid2}>
            <Panel title="Trend" sub={`Period: ${d.period} · dashed line: ${d.lowerBetter ? `target ${f(d.target)}` : `peer median ${f(d.peer)}`}`}>
              <LineChart
                label={`${d.title} trend`}
                labels={ind.trend.map((t) => t.label)}
                series={[
                  { label: d.title.split(' · ')[0], values: ind.trend.map((t) => t.value), color: 'var(--brand-600)' },
                  { label: d.lowerBetter ? `Target ${f(d.target)}` : `Peer median`, values: ind.trend.map(() => (d.lowerBetter ? d.target : d.peer)), color: 'var(--text-danger)', dashed: true },
                  ...(cap ? [{ label: `AICTE ceiling ${NORMS.ceiling}:1`, values: ind.trend.map(() => NORMS.ceiling), color: '#94a3b8', dashed: true }] : []),
                ]}
                min={0}
              />
            </Panel>
            <Panel title="How this is calculated">
              <p className={s.formula}>{ind.formula}</p>
              <p className="body-sm text-secondary" style={{ marginTop: 12 }}>
                {d.formulaNote}
              </p>
              <p className="caption-overline text-tertiary" style={{ marginTop: 12 }}>
                Used by
              </p>
              <div className={s.chips} style={{ marginTop: 4 }}>
                {d.usedBy.map((u) => (
                  <Link key={u} to={`/admin/rankings/fw/${FW_SLUG[u]}`}>
                    <Badge tone="info">{u}</Badge>
                  </Link>
                ))}
              </div>
              {cap && (
                <p style={{ marginTop: 12 }}>
                  <Link to="/admin/rankings/capacity" className={s.link}>
                    Connected analysis · faculty capacity →
                  </Link>
                </p>
              )}
            </Panel>
          </div>
            </>
          ) },
        ]}
      />
      <DataSource source={d.source} updated={timeNow(rk.recomputedAt)} />
    </div>
  );
}
