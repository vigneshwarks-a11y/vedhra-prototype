import { useState } from 'react';
import { Card } from '@/components/composites';
import { SegmentedControl } from '@/components/controls';
import { DataSource } from '@/components/dataTrust';
import { PEERS, PEER_AVG, PREV_RANK } from '@/data/admin/rankingsPlan.sample';
import { NIRF_PARAMS } from '@/data/admin/rankings.sample';
import { rankingNow, useRankingState } from './rankingModel';
import { ContextLine, rk as s, timeNow } from './rkKit';

type View = 'nirf' | 'qs';
/**
 * Rankings · Benchmarking (Rubina R-4.5.29): Ken42 University against its NIRF peers parameter by parameter, and
 * against the QS peer median per indicator. Peer figures are the published NIRF 2025 data in rankingsPlan.sample.
 */
export function Benchmarking() {
  const st = useRankingState();
  const [view, setView] = useState<View>('nirf');
  const now = rankingNow();
  const keys = NIRF_PARAMS.map((p) => p.key);
  const ours = now.nirf.rows;
  return (
    <Card>
      <div className={s.toolbar}>
        <div>
          <h2 className="heading-sm">Benchmarking</h2>
          <ContextLine period={view === 'nirf' ? `${PREV_RANK.year} published · current estimate` : 'Latest QS cycle'} scope="Ken42 University" benchmark={view === 'nirf' ? 'NIRF University peers ranked 9–24 and the top-10 average' : 'Median of configured QS peers'} />
        </div>
        <SegmentedControl<View> label="Framework" value={view} onChange={setView} items={[{ id: 'nirf', label: 'NIRF' }, { id: 'qs', label: 'QS' }]} />
      </div>
      <div className={s.tableWrap} style={{ marginTop: 12 }}>
        {view === 'nirf' ? (
          <table className={s.table}>
            <thead>
              <tr>
                <th>Institution</th>
                <th className={s.num}>Rank 2025</th>
                <th className={s.num}>Score</th>
                {keys.map((k) => (
                  <th key={k} className={s.num}>
                    {k}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <b>Ken42 University</b>
                  <span className={s.sub}>Current estimate, verified records only</span>
                </td>
                <td className={s.num}>{PREV_RANK.rank}</td>
                <td className={s.num}>
                  <b>{now.nirf.totals[3]}</b>
                </td>
                {ours.map((r) => (
                  <td key={r.key} className={`${s.num} ${r.now < PEER_AVG[r.key] ? s.bad : ''}`}>
                    {r.now.toFixed(1)}
                  </td>
                ))}
              </tr>
              {PEERS.map((p) => (
                <tr key={p.name}>
                  <td>{p.name}</td>
                  <td className={s.num}>{p.rank25}</td>
                  <td className={s.num}>{p.score25.toFixed(1)}</td>
                  {p.avg.map((v, i) => (
                    <td key={keys[i]} className={s.num}>
                      {v.toFixed(1)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td>NIRF top-10 average</td>
                <td className={s.num}>1–10</td>
                <td className={s.num}>{Object.values(PEER_AVG).reduce((a, b) => a + b, 0).toFixed(1)}</td>
                {keys.map((k) => (
                  <td key={k} className={s.num}>
                    {PEER_AVG[k].toFixed(1)}
                  </td>
                ))}
              </tr>
            </tfoot>
          </table>
        ) : (
          <table className={s.table}>
            <thead>
              <tr>
                <th>Indicator</th>
                <th className={s.num}>Weight</th>
                <th className={s.num}>Ken42</th>
                <th className={s.num}>Peer median</th>
                <th className={s.num}>Gap</th>
                <th className={s.num}>Target</th>
              </tr>
            </thead>
            <tbody>
              {now.qs.rows.map((r) => (
                <tr key={r.id}>
                  <td>{r.name}</td>
                  <td className={s.num}>{r.weight}</td>
                  <td className={s.num}>{r.score.toFixed(1)}</td>
                  <td className={s.num}>{r.peer.toFixed(1)}</td>
                  <td className={`${s.num} ${r.gap < 0 ? s.bad : s.up}`}>{r.gap > 0 ? `+${r.gap.toFixed(1)}` : r.gap.toFixed(1)}</td>
                  <td className={s.num}>{r.target.toFixed(1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <p style={{ marginTop: 12 }}>
        <DataSource source={view === 'nirf' ? 'NIRF 2025 published data (peers) · Ken42 records' : 'QS peer data (KAI estimate) · Ken42 records'} updated={timeNow(st.recomputedAt)} stale={view === 'qs'} />
      </p>
    </Card>
  );
}
