import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '@/components/composites';
import { Badge } from '@/components/primitives';
import { Icon } from '@/components/Icon';
import { DataSource } from '@/components/dataTrust';
import { INSTX } from '@/data/admin/group.sample';
import { RANK_REVIEWS } from '@/data/admin/rankings.sample';
import { useAdminRole } from '@/screens/admin/adminRole';
import { useIndicators, allIndicators, fmtInd } from '@/store/indicators';
import { NIRF_NOW } from './nirfNow';
import { directory, nirfScoreNow, rankingNow, useRankingState } from './rankingModel';
import { AnalysisCard, ContextLine, FollowButton, StatusPill, daysTo, fmtDate, rk as s, timeNow, type Status } from './rkKit';

/** Issues where current performance or evidence puts a target at risk, from the indicator pages */
export function useAttention() {
  const ist = useIndicators();
  useRankingState();
  return useMemo(() => {
    const xs = allIndicators(ist);
    return xs
      .filter((i) => (i.def.lowerBetter ? i.value > i.def.target : i.value < i.def.target))
      .map((i) => {
        const vsPeer = i.def.lowerBetter ? `${fmtInd(i.def, i.value)} vs ${fmtInd(i.def, i.def.target)} target` : i.def.unit === '% verified' ? `${Math.round(i.value)}% verified` : `${Math.abs(Math.round(((i.value - i.def.peer) / i.def.peer) * 100))}% ${i.value < i.def.peer ? 'below' : 'above'} the peer median`;
        const status: Status = i.status === 'poor' ? 'Poor performance' : i.records.length === 0 ? 'Missing data' : 'Pending verification';
        const detail = i.def.capacity
          ? `${i.records.filter((r) => r.kind === 'vacant').length} vacancies and ${i.pending} records awaiting verification; ${i.def.scope}.`
          : i.pending
            ? `${i.pending} record${i.pending === 1 ? '' : 's'} awaiting verification · ${i.def.responsible.split(',')[0]}.`
            : `${i.def.scope}.`;
        return { slug: i.def.slug, title: i.def.title, detail, position: vsPeer, affects: i.def.usedBy, status, urgent: i.status === 'poor' };
      })
      .sort((a, b) => Number(b.urgent) - Number(a.urgent));
  }, [ist]);
}

/**
 * Rankings overview (Rubina R-4.5.1–7): analysis and recommended actions, the frameworks table (last published,
 * previous, target, direction, next review), what needs attention, what is improving and the reviews coming up.
 */
export function OverviewPanels() {
  const role = useAdminRole();
  const st = useRankingState();
  const fws = directory(st).filter((f) => f.active);
  const att = useAttention();
  const now = rankingNow();
  const R = INSTX.ku.research;
  const upcoming = RANK_REVIEWS.filter((r) => daysTo(r.date) >= 0 && fws.some((f) => f.agent === r.fw || f.slug === r.fw.toLowerCase())).slice(0, 3);
  const cs = att.find((a) => a.slug === 'cs-faculty-capacity');
  const nirfRows = now.nirf.rows.filter((r) => r.gain > 0).sort((a, b) => b.gain - a.gain);
  const isDept = role.id === 'dept';
  return (
    <>
      <div className={s.head}>
        <div>
          <p className="caption-overline text-brand">Rankings and accreditation</p>
          <h2 className="heading-md">Overview</h2>
          <p className="body-sm text-secondary">Last published results · targets proposed by the Vice-Chancellor and approved by the Chairman</p>
        </div>
        <FollowButton subject={{ id: 'rankings-overview', title: 'Rankings and accreditation', subjectType: 'Domain', targetRoute: '/admin/rankings', latestSignal: `${NIRF_NOW.label}; ${att.length} items need attention` }} />
      </div>
      <AnalysisCard
        lines={[
          cs ? (
            <>
              <b>Computing student–faculty ratio</b> ({cs.position}) is the one figure that hits <b>{cs.affects.join(', ')}</b> at once.
            </>
          ) : (
            <>Faculty capacity is within target across NBA, NIRF and QS.</>
          ),
          <>
            <b>{att.length}</b> items need attention; <b>{att.filter((a) => a.urgent).length}</b> are high urgency.
          </>,
          <>
            Tracking <b>{fws.length}</b> frameworks; <b>{RANK_REVIEWS.filter((r) => daysTo(r.date) >= 0 && daysTo(r.date) <= 60).length}</b> reviews in the next 60 days. NIRF today: score <b>{nirfScoreNow()}</b> ({NIRF_NOW.rank}, estimate) against the top-10 score of {NIRF_NOW.goal}.
          </>,
        ]}
        actions={[
          { title: 'Verify pending HR records for Computing faculty', owner: 'Dean of Academics, HOD Computing', tag: 'NBA + NIRF + QS', to: '/admin/rankings/indicator/cs-faculty-capacity' },
          { title: 'Close the NBA outcome evidence gaps before the SAR', owner: 'HOD Computing', to: '/admin/rankings/indicator/nba-outcomes' },
          nirfRows[0]
            ? { title: <>Target <b>{nirfRows[0].name}</b> for NIRF top 10</>, owner: nirfRows[0].key === 'RPC' ? 'Dean of Research' : 'Dean of Academics', tag: `+${nirfRows[0].gain.toFixed(1)} pts`, to: '/admin/rankings/fw/nirf' }
            : { title: 'Ask what a top-5 NIRF rank would require', ask: 'What would a top-5 NIRF rank require for Ken42 University?' },
        ]}
      />
      {!isDept && (
        <Card>
          <h2 className="heading-sm">Frameworks</h2>
          <ContextLine period="Latest published cycle vs previous" scope="Ken42 University" benchmark="Target proposed by the VC, approved by the Chairman" />
          <div className={s.tableWrap} style={{ marginTop: 12 }}>
            <table className={s.table}>
              <thead>
                <tr>
                  <th>Framework</th>
                  <th>Type</th>
                  <th>Last published</th>
                  <th>Previous</th>
                  <th>Target</th>
                  <th>Direction</th>
                  <th>Next review</th>
                  <th aria-label="Investigate" />
                </tr>
              </thead>
              <tbody>
                {fws.map((f) => (
                  <tr key={f.slug}>
                    <td>
                      <b>{f.name}</b>
                      <span className={s.sub}>{f.category}</span>
                    </td>
                    <td>
                      <Badge tone="info">{f.type}</Badge>
                    </td>
                    <td>
                      <b>{f.lastPublished}</b>
                      {f.slug === 'nirf' && <span className={s.sub}>Estimate today {NIRF_NOW.rank}</span>}
                    </td>
                    <td>{f.previous}</td>
                    <td>{st.config[f.slug]?.target ?? f.target}</td>
                    <td>
                      <span className={f.direction === 'Improved' ? s.up : f.direction === 'Watch' ? s.down : s.muted}>
                        <Icon name={f.direction === 'Improved' ? 'trend-up' : 'trend-down'} size={14} /> {f.direction}
                      </span>
                    </td>
                    <td>{f.nextReview}</td>
                    <td>
                      <Link to={`/admin/rankings/fw/${f.slug}`} className={s.link}>
                        Investigate →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
      <Card>
        <h2 className="heading-sm">Needs attention</h2>
        <p className="body-xs text-tertiary">Items where current performance or evidence puts a target at risk</p>
        <div className={s.tableWrap} style={{ marginTop: 12 }}>
          <table className={s.table}>
            <thead>
              <tr>
                <th>Issue</th>
                <th>Current position</th>
                <th>Affects</th>
                <th>Status</th>
                <th aria-label="Investigate" />
              </tr>
            </thead>
            <tbody>
              {att.map((a) => (
                <tr key={a.slug}>
                  <td>
                    <b>{a.title}</b>
                    <span className={s.sub}>{a.detail}</span>
                  </td>
                  <td>{a.position}</td>
                  <td>
                    <span className={s.chips}>
                      {a.affects.map((x) => (
                        <Badge key={x}>{x}</Badge>
                      ))}
                    </span>
                  </td>
                  <td>
                    <StatusPill status={a.status} />
                  </td>
                  <td>
                    <Link to={`/admin/rankings/indicator/${a.slug}`} className={s.link}>
                      Investigate →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <div className={s.grid2}>
        <Card>
          <h2 className="heading-sm">Improving</h2>
          <div className={s.list}>
            {[
              [`Research publications rose ${(((R.pubs - R.pubsPrev) / R.pubsPrev) * 100).toFixed(1)}% year on year (${R.pubsPrev} → ${R.pubs}).`, `+${(((R.pubs - R.pubsPrev) / R.pubsPrev) * 100).toFixed(1)}% YoY`],
              [`NIRF score estimate rose from ${NIRF_NOW.lastScore} (NIRF 2025) to ${nirfScoreNow()}.`, `+${(nirfScoreNow() - NIRF_NOW.lastScore).toFixed(1)} pts`],
              [`NAAC CGPA estimate moved from 2.84 (2021) to ${INSTX.ku.naac.today}.`, `+${(INSTX.ku.naac.today - 2.84).toFixed(2)}`],
              [`Sponsored research rose from ₹${R.grantsPrev} Cr to ₹${R.grants} Cr.`, `+₹${(R.grants - R.grantsPrev).toFixed(1)} Cr`],
            ].map(([t, v]) => (
              <div key={t} className={s.listRow}>
                <span className={`body-sm ${s.grow}`}>{t}</span>
                <span className={`label-sm ${s.up}`}>{v}</span>
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <h2 className="heading-sm">Upcoming</h2>
          <div className={s.list}>
            {upcoming.map((r) => (
              <div key={r.date + r.title} className={s.listRow}>
                <span className={`${s.days} ${daysTo(r.date) <= 30 ? s.daysSoon : ''}`}>{daysTo(r.date)}d</span>
                <span className={s.grow}>
                  <span className="body-sm">{r.title}</span>
                  <span className={s.sub}>
                    {fmtDate(r.date)} · {r.owner}
                  </span>
                </span>
              </div>
            ))}
          </div>
          <p className="body-xs" style={{ marginTop: 8 }}>
            <Link to="/admin/rankings?tab=timeline" className={s.link}>
              Full timeline →
            </Link>
          </p>
        </Card>
      </div>
      <DataSource source="Published NIRF / NAAC / NBA results · HR, research and assessment records (KAI estimates)" updated={timeNow(st.recomputedAt)} />
    </>
  );
}
