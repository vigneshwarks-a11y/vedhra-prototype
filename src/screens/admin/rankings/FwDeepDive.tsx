import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Card } from '@/components/composites';
import { BackLink, PageHeader, SegmentedControl } from '@/components/controls';
import { Badge } from '@/components/primitives';
import { DataSource, EmptyState } from '@/components/dataTrust';
import { NBA_PROGRAMMES, NIRF_CATS, NIRF_PEER_MEDIAN, NIRF_TOP10_LINE, QS_EXTRA, QS_PUBS, type NirfCat } from '@/data/admin/rankings.sample';
import { FRAMEWORKS } from '@/screens/admin/agents/rankingFw';
import { FrameworkView } from '@/screens/admin/journeys/ranking/RankingProgramme';
import { useAdminRole } from '@/screens/admin/adminRole';
import { indicatorNow, fmtInd, useIndicators } from '@/store/indicators';
import { schoolCapacity, NORMS } from '@/store/capacityModel';
import { verifiedIds } from '@/store/indicators';
import { NIRF_NOW } from './nirfNow';
import { CitationBreakdown } from './CitationBreakdown';
import { CustomIndicators } from './CustomIndicators';
import { fwBySlug, rankingNow, useRankingState } from './rankingModel';
import { AnalysisCard, ComboChart, ContextLine, DetailTabs, FollowButton, Kpis, LineChart, Panel, Section, StatusPill, rk as s, timeNow, type Status } from './rkKit';

/**
 * Rankings · framework deep dive (/admin/rankings/fw/:slug, Rubina R-4.5.18–28): NIRF (Overall / University /
 * Engineering), QS and NBA in full; NAAC, THE, the inactive and custom frameworks with their directory entry and the
 * ranking agent's methodology, parameters and initiatives.
 */
export default function FwDeepDive() {
  const { slug = '' } = useParams();
  const st = useRankingState();
  useIndicators();
  const f = fwBySlug(slug, st);
  if (!f)
    return (
      <div className={s.page}>
        <BackLink to="/admin/rankings?tab=frameworks">Ranking and Accreditation</BackLink>
        <Card>
          <EmptyState title="Framework not found" hint="It may have been a custom framework added in another browser. Open Frameworks to see the directory." />
        </Card>
      </div>
    );
  const subject = { id: `fw-${f.slug}`, title: `${f.name} · ${f.category}`, subjectType: f.type, targetRoute: `/admin/rankings/fw/${f.slug}`, latestSignal: f.current };
  return (
    <div className={s.page}>
      <BackLink to="/admin/rankings?tab=frameworks">Ranking and Accreditation</BackLink>
      {slug === 'nirf' ? <Nirf subject={subject} /> : slug === 'qs' ? <Qs subject={subject} /> : slug === 'nba' ? <Nba subject={subject} /> : <Generic slug={slug} subject={subject} />}
      <DataSource source={`${f.methodology} · Ken42 records (KAI estimate)`} updated={timeNow(st.recomputedAt)} stale={!f.active} />
    </div>
  );
}
type Subj = { id: string; title: string; subjectType: string; targetRoute: string; latestSignal: string };

function Head({ over, title, subject, period, scope, benchmark, extra }: { over: string; title: string; subject: Subj; period: string; scope: string; benchmark: string; extra?: React.ReactNode }) {
  return (
    <>
      <PageHeader overline={over} title={title} kaiLine={false} icon={false} actions={<>{extra}<FollowButton subject={subject} /></>} />
      <ContextLine period={period} scope={scope} benchmark={benchmark} />
    </>
  );
}

/* ── NIRF ── */
function Nirf({ subject }: { subject: Subj }) {
  const [cat, setCat] = useState<NirfCat>('university');
  const navigate = useNavigate();
  const c = NIRF_CATS[cat];
  const now = rankingNow(cat);
  const rows = now.nirf.rows;
  const [t23, t24, t25, tNow, tTarget] = now.nirf.totals;
  const gains = rows.filter((r) => r.key !== 'PR' && r.gain > 0).sort((a, b) => b.gain - a.gain);
  const maxGain = Math.max(0.01, ...gains.map((g) => g.gain));
  const ist = useIndicators();
  const rpInd = ['publications', 'research-citations', 'patents', 'sponsored-research'].map((x) => indicatorNow(x, ist)!);
  const off = tNow - (NIRF_NOW.score + now.nirf.boost);
  return (
    <>
      <Head
        over={`NIRF · ${c.label}`}
        title="NIRF deep dive"
        subject={subject}
        period="NIRF 2023–2025 published · 2026 current estimate"
        scope={`Ken42 University · NIRF · ${c.label}`}
        benchmark={`${c.peers} · top-${c.targetRank} threshold`}
        extra={
          <SegmentedControl<NirfCat>
            label="NIRF category"
            value={cat}
            onChange={setCat}
            items={[
              { id: 'overall', label: 'Overall' },
              { id: 'university', label: 'University' },
              { id: 'engineering', label: 'Engineering' },
            ]}
          />
        }
      />
      <Kpis
        label="NIRF position"
        items={[
          { label: 'Last published', icon: 'trophy', value: `#${c.last}`, meta: 'NIRF 2025' },
          { label: 'Previous', icon: 'clock', value: `#${c.prev}`, meta: 'NIRF 2024' },
          { label: 'Target', icon: 'target', value: c.target, meta: cat === 'university' ? `Score ${NIRF_NOW.goal} needed` : 'Configured in Frameworks' },
          { label: 'Methodology', icon: 'layers', value: 'NIRF 2025', meta: 'TLR 30 · RP 30 · GO 20 · OI 10 · PR 10' },
        ]}
      />
      <AnalysisCard
        lines={[
          gains[0] ? (
            <>
              Biggest lever: <b>{gains[0].name}</b> — <b>+{gains[0].gain.toFixed(1)}</b> weighted points if its target is reached.
            </>
          ) : (
            'Every parameter is at or above its target.'
          ),
          gains[1] ? (
            <>
              Next: {gains[1].name} at +{gains[1].gain.toFixed(1)}
              {gains[1].gain > 0 ? ` — about ${(gains[0].gain / gains[1].gain).toFixed(1)}× smaller` : ''}.
            </>
          ) : (
            ''
          ),
          <>
            Last published rank <b>#{c.last}</b> vs target <b>{c.target}</b>; estimate today {cat === 'university' ? NIRF_NOW.rank : `score ${tNow}`}
            {now.nirf.boost ? ` (+${now.nirf.boost} from records verified since the estimate)` : ''}.
          </>,
        ].filter(Boolean)}
        actions={[
          { title: gains[0] ? `Make ${gains[0].name} the lead NIRF workstream this cycle` : 'Keep every parameter on target', owner: gains[0]?.key === 'RPC' ? 'Dean of Research' : 'Dean of Academics', tag: gains[0] ? `+${gains[0].gain.toFixed(1)} pts` : undefined, to: gains[0]?.ind ? `/admin/rankings/indicator/${gains[0].ind}` : '/admin/rankings?tab=plans' },
          { title: 'Verify pending faculty records before the data window closes', owner: 'Dean of Academics, HOD', tag: 'FSR in TLR', to: '/admin/rankings/indicator/cs-faculty-capacity' },
          { title: `Ask what a top-5 rank would require`, ask: 'What would a top-5 NIRF University rank require for Ken42 University?' },
        ]}
      />
      <DetailTabs
        label="Details"
        tabs={[
          { id: 'parameters', label: 'Parameters', content: (
            <>
          <Panel title="Parameters" sub="Weighted points (out of each parameter's weight) · current estimate counts verified records only">
            <div className={s.tableWrap}>
              <table className={s.table}>
                <thead>
                  <tr>
                    <th>Parameter</th>
                    <th className={s.num}>Weight</th>
                    <th className={s.num}>2023</th>
                    <th className={s.num}>2024</th>
                    <th className={s.num}>2025</th>
                    <th className={s.num}>Current estimate</th>
                    <th className={s.num}>Target</th>
                    <th>Status</th>
                    <th aria-label="Investigate" />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.key}>
                      <td>
                        <b>{r.name}</b>
                        <span className={s.sub}>
                          {r.key} · {r.note}
                        </span>
                      </td>
                      <td className={s.num}>{r.weight}%</td>
                      <td className={s.num}>{r.y2023.toFixed(1)}</td>
                      <td className={s.num}>{r.y2024.toFixed(1)}</td>
                      <td className={s.num}>{r.y2025.toFixed(1)}</td>
                      <td className={s.num}>{r.key === 'PR' ? `${r.now.toFixed(1)} (external)` : r.now.toFixed(1)}</td>
                      <td className={s.num}>{r.target.toFixed(1)}</td>
                      <td>
                        <StatusPill status={r.status} />
                      </td>
                      <td>
                        {r.ind ? (
                          <Link className={s.link} to={`/admin/rankings/indicator/${r.ind}`}>
                            Investigate →
                          </Link>
                        ) : (
                          <Link className={s.link} to={`/admin/rankings?tab=data&param=${r.key}`}>
                            Data →
                          </Link>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td>Weighted total</td>
                    <td className={s.num}>100%</td>
                    <td className={s.num}>{t23}</td>
                    <td className={s.num}>{t24}</td>
                    <td className={s.num}>{t25}</td>
                    <td className={s.num}>{tNow} (PR estimated)</td>
                    <td className={s.num}>{tTarget}</td>
                    <td colSpan={2} />
                  </tr>
                </tfoot>
              </table>
            </div>
          </Panel>
            </>
          ) },
          { id: 'trend-and-opportunity', label: 'Trend and opportunity', content: (
            <>
          <div className={s.grid2}>
            <Panel title="Three-year trend vs peers" sub={`Weighted score · benchmark: ${c.peers} median and the top-${c.targetRank} threshold`}>
              <LineChart
                label="NIRF weighted score trend"
                labels={['2023', '2024', '2025', '2026 est.']}
                series={[
                  { label: 'Ken42 University', values: [t23, t24, t25, tNow], color: 'var(--brand-600)' },
                  { label: 'Peer median', values: [...NIRF_PEER_MEDIAN.map((v) => Math.round((v + off) * 10) / 10), null], color: '#94a3b8' },
                  { label: `Top-${c.targetRank} threshold`, values: [...NIRF_TOP10_LINE.map((v) => Math.round((v + off) * 10) / 10), Math.round((NIRF_TOP10_LINE[2] + off) * 10) / 10], color: 'var(--text-danger)', dashed: true },
                ]}
              />
            </Panel>
            <Panel title="Where we have the greatest opportunity" sub="Weighted gain if each parameter reaches its target · points out of 100">
              {gains.length === 0 ? (
                <EmptyState title="Every parameter is on target" />
              ) : (
                gains.map((g) => (
                  <div key={g.key} className={s.gainRow}>
                    <span>
                      <span className="label-sm">{g.name}</span>
                      <span className={s.sub}>
                        Weight {g.weight}% · now {g.now.toFixed(1)} → {g.target.toFixed(1)}
                      </span>
                    </span>
                    <span className={s.gainBar}>
                      <span style={{ width: `${(g.gain / maxGain) * 100}%` }} />
                    </span>
                    <span className="label-sm tabular">+{g.gain.toFixed(1)}</span>
                  </div>
                ))
              )}
            </Panel>
          </div>
            </>
          ) },
          { id: 'research-indicators', label: 'Research indicators', content: (
            <>
          <Panel title="Research and professional practice — indicators" sub="Period: calendar 2026 to date vs 2025 · scope: all schools · benchmark: NIRF top-10 peer median">
            <IndicatorRows inds={rpInd} />
          </Panel>
            </>
          ) },
          { id: 'strategy-ranking-agent', label: 'Strategy (Ranking agent)', content: (
            <>
          <Panel title="Strategy and initiatives (Ranking agent)" sub="Methodology, parameter gaps, initiatives and owners from the Institutional Ranking and Accreditation Agent" action={<Button size="sm" variant="secondary" onClick={() => navigate('/admin/rankings?tab=nirf')}>Score and goal</Button>}>
            <FrameworkView f={FRAMEWORKS.NIRF} />
          </Panel>
            </>
          ) },
        ]}
      />
    </>
  );
}

function IndicatorRows({ inds }: { inds: NonNullable<ReturnType<typeof indicatorNow>>[] }) {
  return (
    <div className={s.tableWrap}>
      <table className={s.table}>
        <thead>
          <tr>
            <th>Indicator</th>
            <th className={s.num}>Current</th>
            <th className={s.num}>Previous</th>
            <th className={s.num}>Growth</th>
            <th className={s.num}>Peer median</th>
            <th className={s.num}>Target</th>
            <th className={s.num}>Awaiting</th>
            <th>Office</th>
            <th>Status</th>
            <th aria-label="Investigate" />
          </tr>
        </thead>
        <tbody>
          {inds.map((i) => {
            const g = ((i.value - i.previous) / i.previous) * 100;
            const st: Status = i.status === 'good' ? 'Healthy' : i.status === 'pending' ? 'Pending verification' : 'Poor performance';
            return (
              <tr key={i.def.slug}>
                <td style={{ minWidth: 220 }}>
                  <b>{i.def.title}</b>
                  <span className={s.sub}>{i.def.usedBy.join(' · ')}</span>
                </td>
                <td className={s.num}>{fmtInd(i.def, i.value)}</td>
                <td className={s.num}>{fmtInd(i.def, i.previous)}</td>
                <td className={`${s.num} ${g >= 0 ? s.up : s.bad}`}>{`${g >= 0 ? '+' : ''}${g.toFixed(1)}%`}</td>
                <td className={s.num}>{fmtInd(i.def, i.def.peer)}</td>
                <td className={s.num}>{fmtInd(i.def, i.def.target)}</td>
                <td className={s.num}>{i.pending ? `${i.pending} record${i.pending === 1 ? '' : 's'}` : '—'}</td>
                <td className={s.nowrap}>{i.def.responsible.split(',').slice(-1)[0].trim()}</td>
                <td>
                  <StatusPill status={st} />
                </td>
                <td>
                  <Link className={s.link} to={`/admin/rankings/indicator/${i.def.slug}`}>
                    Investigate →
                  </Link>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/* ── QS ── */
function Qs({ subject }: { subject: Subj }) {
  const now = rankingNow();
  const rows = now.qs.rows;
  const strengths = rows.filter((r) => r.gap > 0).sort((a, b) => b.gap - a.gap);
  const lag = [...rows].sort((a, b) => a.gap - b.gap).slice(0, 2);
  /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
  return (
    <>
      <Head over="QS World University Rankings" title="QS World deep dive" subject={subject} period="Latest published cycle · next submission Feb 2027" scope="Ken42 University · institution-wide" benchmark="Median of configured QS peers" />
      <Kpis
        label="QS position"
        items={[
          { label: 'Last published band', icon: 'trophy', value: 'Not ranked', meta: 'KAI estimate 1201–1400' },
          { label: 'Previous band', icon: 'clock', value: 'Not ranked', meta: 'First submission 2027' },
          { label: 'Target band', icon: 'target', value: '1001–1200', meta: 'By 2029' },
          { label: 'Next cycle', icon: 'calendar', value: 'Feb 2027', meta: 'Data submission' },
        ]}
      />
      <AnalysisCard
        lines={[
          strengths.length ? (
            <>
              Strengths: {strengths.slice(0, 2).map((r) => `${r.name} ${r.score} (peer ${r.peer})`).join(', ')}.
            </>
          ) : (
            <>No indicator is above the peer median yet.</>
          ),
          <>
            Lagging: {lag.map((r) => `${r.name} ${r.score} (peer ${r.peer})`).join(', ')}.
          </>,
          <>
            {FRAMEWORKS.QS.today} → target {fwBySlug('qs')?.target}; citation work done today lands in 3–5 years. Overall estimate {now.qs.overall}.
          </>,
        ]}
        actions={[
          { title: 'Commit a 5-year Scopus publication plan with the top citing schools', owner: 'Dean of Research', tag: 'Citations per faculty', to: '/admin/rankings/indicator/research-citations' },
          { title: 'Submit academic and employer contacts for the reputation surveys', owner: 'Vice-Chancellor', tag: 'Reputation', to: '/admin/rankings?tab=plans' },
          { title: 'Ask how peers lifted citations', ask: 'How did our QS peers lift citations per faculty, and what would it take for Ken42 University?' },
        ]}
      />
      <DetailTabs
        label="Details"
        tabs={[
          { id: 'indicators', label: 'Indicators', content: (
            <>
          <Panel title="Indicators vs peer median" sub="Scores 0–100 · control shows how directly Ken42 University can move the input">
            <div className={s.tableWrap}>
              <table className={s.table}>
                <thead>
                  <tr>
                    <th>Indicator</th>
                    <th className={s.num}>Weight</th>
                    <th className={s.num}>Score</th>
                    <th className={s.num}>Peer median</th>
                    <th className={s.num}>Gap</th>
                    <th>Control</th>
                    <th>Lag window</th>
                    <th>Status</th>
                    <th aria-label="Investigate" />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => {
                    const x = QS_EXTRA[r.id];
                    const st: Status = x.control === 'External' ? 'External estimate' : r.gap >= 0 ? 'Healthy' : x.ind === 'intl-faculty' ? 'Missing data' : r.gap > -3 ? 'Pending verification' : 'Poor performance';
                    return (
                      <tr key={r.id}>
                        <td>
                          <b>{r.name}</b>
                          <span className={s.sub}>{x.note}</span>
                        </td>
                        <td className={s.num}>{r.weight}</td>
                        <td className={s.num}>{r.score.toFixed(1)}</td>
                        <td className={s.num}>{r.peer.toFixed(1)}</td>
                        <td className={`${s.num} ${r.gap < 0 ? s.bad : s.up}`}>{r.gap > 0 ? `+${r.gap.toFixed(1)}` : r.gap.toFixed(1)}</td>
                        <td>{x.control}</td>
                        <td className="body-xs">{x.lag}</td>
                        <td>
                          <StatusPill status={st} />
                        </td>
                        <td>
                          {x.ind && (
                            <Link className={s.link} to={`/admin/rankings/indicator/${x.ind}`}>
                              Investigate →
                            </Link>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Panel>
            </>
          ) },
          { id: 'scopus-window-and-schools', label: 'Citations by discipline', content: (
            <>
          <div className={s.grid2}>
            <Panel title="Scopus window lag vs current research" sub="Publications by year · 2021–2025 papers fall inside the next QS citation window">
              <ComboChart
                label="Publications and citations by year"
                labels={QS_PUBS.map((p) => p.year.replace(' (current)', '*'))}
                bars={[{ label: 'Publications', values: QS_PUBS.map((p) => p.pubs), color: 'var(--brand-600)' }]}
                line={{ label: 'Citations in window', values: QS_PUBS.map((p) => p.cites), color: '#0ea5e9' }}
                lineFmt={(v) => v.toLocaleString('en-IN')}
              />
              <p className="body-xs text-tertiary">* 2026 papers count only from the 2029 cycle.</p>
            </Panel>
            <Panel title="Citations in the QS window" sub="Scopus · 2021–2025 papers · self-citations excluded">
              <dl className={s.kv}>
                <dt>Papers in window</dt>
                <dd>{QS_PUBS.filter((p) => p.inWindow).reduce((n, p) => n + p.pubs, 0).toLocaleString('en-IN')}</dd>
                <dt>Citations in window</dt>
                <dd>{QS_PUBS.filter((p) => p.inWindow).reduce((n, p) => n + p.cites, 0).toLocaleString('en-IN')}</dd>
                <dt>Outside window</dt>
                <dd>{QS_PUBS.filter((p) => !p.inWindow).map((p) => `${p.pubs} papers from ${p.year.replace(' (current)', '')} (current year)`).join(', ')}</dd>
              </dl>
              <p className="body-xs text-tertiary">Discipline breakdown and the supporting records are below.</p>
            </Panel>
          </div>
          <CitationBreakdown context="qs" />
            </>
          ) },
          { id: 'strategy-ranking-agent', label: 'Strategy (Ranking agent)', content: (
            <>
          <Panel title="Strategy and initiatives (Ranking agent)" sub="QS methodology, criteria and initiatives with owners">
            <FrameworkView f={FRAMEWORKS.QS} />
          </Panel>
            </>
          ) },
        ]}
      />
    </>
  );
}

/* ── NBA ── */
function Nba({ subject }: { subject: Subj }) {
  const ist = useIndicators();
  const cs = schoolCapacity('comp', verifiedIds(ist));
  const outcomes = indicatorNow('nba-outcomes', ist)!;
  const progs = NBA_PROGRAMMES.map((p) => (p.school ? { ...p, students: cs.students, eligible: cs.eligible } : p));
  const acc = progs.filter((p) => p.status === 'Accredited').length;
  const perfGap = progs.filter((p) => p.students / p.eligible > NORMS.target);
  const facultyVerified = Math.round(((cs.onRoll - cs.nonCadre - cs.pending) / (cs.onRoll - cs.nonCadre)) * 100);
  const sar: { c: string; n: string; perf: Status; perfText: string; ev: number; review: 'Automated' | 'Human review'; note: string; to?: string }[] = [
    { c: 'Faculty adequacy', n: 'Criterion 5', perf: cs.ratio > NORMS.target ? 'Poor performance' : 'On target', perfText: `${cs.ratio.toFixed(1)}:1 vs ${NORMS.target}:1`, ev: facultyVerified, review: 'Automated', note: `3-year NBA calculation: ${cs.years.map((y) => `${y.ay} ${y.ratio.toFixed(1)}:1`).join(', ')}. ${cs.pending} HR eligibility records pending.`, to: '/admin/rankings/indicator/cs-faculty-capacity' },
    { c: 'Course outcome attainment', n: 'Criterion 3', perf: 'On target', perfText: 'Attainment above threshold', ev: Math.round(outcomes.value), review: 'Automated', note: `Attainment computed by KAI from marks; ${outcomes.pending} moderation folder sets await IQAC verification.`, to: '/admin/rankings/indicator/nba-outcomes' },
    { c: 'Student progression', n: 'Criterion 4', perf: 'Improved', perfText: 'Improving', ev: 100, review: 'Automated', note: 'On-time progression and placement or higher-study capture from audited registers.' },
    { c: 'Laboratory infrastructure', n: 'Criterion 6', perf: 'On target', perfText: 'On target', ev: 100, review: 'Automated', note: 'Lab commissioning and equipment logs signed off.' },
    { c: 'Continuous improvement', n: 'Criterion 7', perf: 'Review required', perfText: 'Review required', ev: 68, review: 'Human review', note: 'Qualitative: action-taken reports on employer feedback need the HOD and the advisory board’s judgement, not an automated score.' },
  ];
  return (
    <>
      <Head over="National Board of Accreditation · Engineering" title="NBA deep dive" subject={subject} period="AY 2026–27 · SAR in preparation" scope={`School of Computing and School of Engineering · ${progs.length} B.Tech programmes`} benchmark={`NBA Tier-I · full marks at ${NORMS.target}:1`} />
      <Kpis
        label="NBA position"
        items={[
          { label: 'Accredited', icon: 'shield', value: `${acc} / ${progs.length}`, meta: 'B.Tech programmes' },
          { label: 'Target', icon: 'target', value: String(progs.length), meta: 'All programmes by 2028' },
          { label: 'Next review', icon: 'calendar', value: 'Mar 2027', meta: 'SAR due 15 Mar 2027' },
          { label: 'Self-assessed (CS)', icon: 'chart', value: FRAMEWORKS.NBA.today.split(' ')[0], meta: 'Of 1,000 · 750+ gives 6 years' },
        ]}
      />
      <AnalysisCard
        lines={[
          <>
            <b>
              {acc} of {progs.length}
            </b>{' '}
            programmes accredited; target {progs.length}.
          </>,
          <>
            {perfGap.length} programme{perfGap.length === 1 ? ' has' : 's have'} a performance gap{perfGap[0] ? ` (e.g. ${perfGap[0].name}, ${(perfGap[0].students / perfGap[0].eligible).toFixed(1)}:1)` : ''}; {progs.filter((p) => p.concern === 'Evidence gaps').length} only lack documentary evidence.
          </>,
          <>B.Tech Computer Science SAR tracks 5 criteria ahead of 15 Mar 2027.</>,
        ]}
        actions={[
          { title: 'Close documentary evidence gaps first — the fastest route to compliance', owner: 'HOD Computing', tag: 'Criterion 3', to: '/admin/rankings/indicator/nba-outcomes' },
          { title: 'Fix the Computing faculty ratio through verification and hiring', owner: 'Dean of Academics', tag: 'Criterion 5', to: '/admin/rankings/capacity' },
          { title: 'Ask how to run a mock audit 60 days before the visit', ask: 'Plan a mock NBA audit for B.Tech Computer Science 60 days before the visit.' },
        ]}
      />
      <DetailTabs
        label="Details"
        tabs={[
          { id: 'programmes', label: 'Programmes', content: (
            <>
          <Panel title="Programmes" sub="Student–faculty ratio uses the NBA definition: eligible full-time faculty, verified records only">
            <div className={s.tableWrap}>
              <table className={s.table}>
                <thead>
                  <tr>
                    <th>Programme</th>
                    <th>Status</th>
                    <th>Review</th>
                    <th className={s.num}>Students</th>
                    <th className={s.num}>Eligible faculty</th>
                    <th className={s.num}>Ratio</th>
                    <th>Key concern</th>
                    <th aria-label="Investigate" />
                  </tr>
                </thead>
                <tbody>
                  {progs.map((p) => {
                    const r = p.students / p.eligible;
                    return (
                      <tr key={p.name}>
                        <td>
                          <b>{p.name}</b>
                          {p.school && <span className={s.sub}>School of Computing figures</span>}
                        </td>
                        <td>
                          <Badge tone={p.status === 'Accredited' ? 'success' : 'warning'}>{p.status}</Badge>
                        </td>
                        <td>{p.review}</td>
                        <td className={s.num}>{p.students.toLocaleString('en-IN')}</td>
                        <td className={s.num}>{p.eligible}</td>
                        <td className={`${s.num} ${r > NORMS.target ? s.bad : ''}`}>{r.toFixed(1)}:1</td>
                        <td>{p.concern}</td>
                        <td>
                          {p.ind && (
                            <Link className={s.link} to={`/admin/rankings/indicator/${p.ind}`}>
                              Investigate →
                            </Link>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Panel>
            </>
          ) },
          { id: 'sar-criteria', label: 'SAR criteria', content: (
            <>
          <Panel title="B.Tech Computer Science — SAR criteria" sub="Performance and evidence are judged separately: a criterion can perform well and still lack verified evidence">
            <div className={s.tableWrap}>
              <table className={s.table}>
                <thead>
                  <tr>
                    <th>Criterion</th>
                    <th>Performance</th>
                    <th className={s.num}>Evidence verified</th>
                    <th>Review</th>
                    <th>Note</th>
                    <th aria-label="Investigate" />
                  </tr>
                </thead>
                <tbody>
                  {sar.map((x) => (
                    <tr key={x.c}>
                      <td>
                        <b>{x.c}</b>
                        <span className={s.sub}>{x.n}</span>
                      </td>
                      <td>
                        <StatusPill status={x.perf} />
                        <span className={s.sub}>{x.perfText}</span>
                      </td>
                      <td className={s.num}>{x.ev >= 100 ? 'Complete' : `${x.ev}%`}</td>
                      <td>
                        <Badge tone={x.review === 'Automated' ? 'info' : 'ai'}>{x.review}</Badge>
                      </td>
                      <td className="body-xs text-secondary" style={{ maxWidth: 360 }}>
                        {x.note}
                      </td>
                      <td>
                        {x.to && (
                          <Link className={s.link} to={x.to}>
                            Investigate →
                          </Link>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
            </>
          ) },
          { id: 'strategy-ranking-agent', label: 'Strategy (Ranking agent)', content: (
            <>
          <Panel title="Strategy and initiatives (Ranking agent)" sub="NBA criteria, initiatives and owners">
            <FrameworkView f={FRAMEWORKS.NBA} />
          </Panel>
            </>
          ) },
        ]}
      />
    </>
  );
}

/* ── NAAC, THE, inactive and custom frameworks ── */
function Generic({ slug, subject }: { slug: string; subject: Subj }) {
  const f = fwBySlug(slug)!;
  const st = useRankingState();
  const role = useAdminRole();
  const navigate = useNavigate();
  const agent = f.agent ? FRAMEWORKS[f.agent] : null;
  const c = st.config[f.slug];
  return (
    <>
      <Head over={`${f.region} · ${f.type}`} title={`${f.name} deep dive`} subject={subject} period={f.cycle} scope={`Ken42 University · ${f.category}`} benchmark={c?.peers ?? f.peers} />
      {!f.active && (
        <Card>
          <EmptyState title={`${f.name} is not tracked yet`} hint={['super', 'vc', 'dean', 'research'].includes(role.key) ? 'Switch it on in Frameworks to add it to the overview, the timeline and the brief.' : 'The Vice-Chancellor or a Dean can switch it on in Frameworks.'} />
        </Card>
      )}
      <Kpis
        label={`${f.name} position`}
        items={[
          { label: 'Current', icon: 'trophy', value: f.current.split(' (')[0], meta: f.current.includes('(') ? f.current.slice(f.current.indexOf('(') + 1, -1) : f.lastPublished },
          { label: 'Previous', icon: 'clock', value: f.previous, meta: 'Last cycle' },
          { label: 'Target', icon: 'target', value: c?.target ?? f.target, meta: `By ${c?.targetYear ?? f.targetYear}${c ? ` · proposed by ${c.by}` : ''}` },
          { label: 'Next review', icon: 'calendar', value: f.nextReview, meta: f.cycle },
        ]}
      />
      {agent ? (
        <>
          {slug === 'naac' && (
            <Card>
              <div className={s.toolbar}>
                <p className="body-sm">Criterion scores, the SSR milestone and the evidence for each metric are in the NAAC tab.</p>
                <Button variant="primary" onClick={() => navigate('/admin/rankings?tab=naac')}>
                  Open NAAC accreditation
                </Button>
              </div>
            </Card>
          )}
          <Section title="Methodology, criteria and initiatives (Ranking agent)" sub={agent.method}>
            <FrameworkView f={agent} />
          </Section>
        </>
      ) : (
        <>
          <CustomIndicators slug={f.slug} name={f.name} />
          <Section title="Methodology" sub={f.methodology}>
            <EmptyState title="Methodology set by the institution" hint="The indicators above define this framework. Configure its target, cycle and peers in Frameworks; the Ranking agent plans it once the indicators have values." />
          </Section>
        </>
      )}
    </>
  );
}
