import { Card } from '@/components/composites';
import { DataSource } from '@/components/dataTrust';
import { INDICATORS } from '@/data/admin/facultyCapacity.sample';
import { useAdminRole } from '@/screens/admin/adminRole';
import { recState, recordsOf, useIndicators } from '@/store/indicators';
import { useRankingState } from './rankingModel';
import { timeNow } from './rkKit';
import { RecordsTable } from './VerifyRecords';

/**
 * Evidence tab · contributing records awaiting verification across every indicator (Rubina R-4.5.30 / R-4.5.33).
 * Verifying one recomputes NBA, NIRF and QS together. A HOD sees their own department's records.
 */
export function PendingRecords() {
  const role = useAdminRole();
  const st = useIndicators();
  const rk = useRankingState();
  const seen = new Set<string>();
  const rows = INDICATORS.flatMap((d) =>
    recordsOf(d)
      .filter((r) => r.kind !== 'vacant' && recState(r.id, st) !== 'verified')
      .filter((r) => role.id !== 'dept' || /Computing/.test(r.dept))
      .filter((r) => (seen.has(r.id) ? false : (seen.add(r.id), true)))
      .map((r) => ({ ...r, indicator: d.slug, indicatorTitle: d.title, verifiers: d.verifiers })),
  );
  return (
    <Card>
      <h2 className="heading-sm">Records awaiting verification</h2>
      <p className="body-xs text-tertiary" style={{ marginBottom: 12 }}>
        Each record counts once verified; NBA, NIRF and QS recompute together. {rows.length} pending.
      </p>
      <RecordsTable records={rows} verifiers={[...new Set(rows.flatMap((r) => r.verifiers))]} showIndicator />
      <p style={{ marginTop: 12 }}>
        <DataSource source="HR faculty records · research office · IQAC" updated={timeNow(rk.recomputedAt)} />
      </p>
    </Card>
  );
}
