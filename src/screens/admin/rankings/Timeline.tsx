import { useState } from 'react';
import { Card } from '@/components/composites';
import { Chip } from '@/components/controls';
import { Badge } from '@/components/primitives';
import { DataSource, EmptyState } from '@/components/dataTrust';
import { NAAC_STEPS, NAAC_STEP_META, RANK_REVIEWS } from '@/data/admin/rankings.sample';
import { directory, useRankingState } from './rankingModel';
import { daysTo, fmtDate, rk as s, timeNow } from './rkKit';

/**
 * Rankings · Timeline (Rubina R-4.5.31): submissions, data windows, evidence deadlines and visits, with a countdown,
 * for the active frameworks; the NAAC cycle steps underneath.
 */
export function Timeline() {
  const st = useRankingState();
  const active = directory(st).filter((f) => f.active);
  const fws = [...new Set(RANK_REVIEWS.map((r) => r.fw))].filter((fw) => active.some((f) => f.agent === fw));
  const [only, setOnly] = useState<string | null>(null);
  const rows = RANK_REVIEWS.filter((r) => fws.includes(r.fw) && (!only || r.fw === only));
  return (
    <Card>
      <div className={s.toolbar}>
        <div>
          <h2 className="heading-sm">Timeline</h2>
          <p className="body-xs text-tertiary">Reviews, submissions and evidence deadlines for the frameworks you track</p>
        </div>
        <div className={s.chips}>
          <Chip selected={!only} onClick={() => setOnly(null)}>
            All
          </Chip>
          {fws.map((f) => (
            <Chip key={f} selected={only === f} onClick={() => setOnly(only === f ? null : f)}>
              {f}
            </Chip>
          ))}
        </div>
      </div>
      {rows.length === 0 ? (
        <EmptyState title="Nothing scheduled" hint="Activate a framework in Frameworks to see its calendar." />
      ) : (
        <div className={s.list} style={{ marginTop: 8 }}>
          {rows.map((r) => {
            const d = daysTo(r.date);
            return (
              <div key={r.date + r.title} className={s.listRow}>
                <span className={`${s.days} ${d >= 0 && d <= 30 ? s.daysSoon : ''}`}>{d >= 0 ? `${d}d` : 'Done'}</span>
                <span className={s.grow}>
                  <span className="body-sm">{r.title}</span>
                  <span className={s.sub}>
                    {fmtDate(r.date)} · {r.owner}
                  </span>
                </span>
                <Badge tone="info">{r.fw}</Badge>
                <Badge>{r.kind}</Badge>
              </div>
            );
          })}
        </div>
      )}
      {(!only || only === 'NAAC') && fws.includes('NAAC') && (
        <>
          <h3 className="label-md" style={{ marginTop: 16 }}>
            NAAC cycle
          </h3>
          <div className={s.list}>
            {NAAC_STEPS.map((n, i) => (
              <div key={n} className={s.listRow}>
                <span className={s.days}>{i + 1}</span>
                <span className={`body-sm ${s.grow}`}>{n}</span>
                <span className="body-xs text-tertiary">{NAAC_STEP_META[i]}</span>
              </div>
            ))}
          </div>
        </>
      )}
      <p style={{ marginTop: 12 }}>
        <DataSource source="Framework calendars · Ranking and Accreditation workspace" updated={timeNow(st.recomputedAt)} />
      </p>
    </Card>
  );
}
