import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Toast } from '@/components/controls';
import { Badge } from '@/components/primitives';
import { EmptyState } from '@/components/dataTrust';
import type { IndRecord } from '@/data/admin/facultyCapacity.sample';
import { useAdminRole } from '@/screens/admin/adminRole';
import { recState, useIndicators, verifyRecord } from '@/store/indicators';
import { rk as s } from './rkKit';

/** The HOD verifies only their own department's records (requirements §C); the Dean and VC verify any. */
export const canVerify = (roleKey: string, verifiers: string[], dept: string) => verifiers.includes(roleKey) && (roleKey !== 'dept' || /Computing/.test(dept));

/**
 * Contributing records with Verify record (Rubina R-4.6.7–10): Pending verification → Verifying → Verified. Once
 * verified the record counts and NBA, NIRF and QS recompute together; vacant posts show their estimated cost.
 */
export function RecordsTable({ records, verifiers, indicator, showIndicator }: { records: (IndRecord & { indicator?: string; indicatorTitle?: string; verifiers?: string[] })[]; verifiers: string[]; indicator?: string; showIndicator?: boolean }) {
  const role = useAdminRole();
  const st = useIndicators();
  const [toast, setToast] = useState<string | null>(null);
  if (!records.length) return <EmptyState title="No records awaiting verification" hint="Every record behind this figure is verified." />;
  return (
    <>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <thead>
            <tr>
              <th>Record</th>
              {showIndicator && <th>Indicator</th>}
              <th>Department</th>
              <th>Status</th>
              <th>Detail</th>
              <th>Impact</th>
              <th aria-label="Action" />
            </tr>
          </thead>
          <tbody>
            {records.map((r) => {
              const rs = r.kind === 'vacant' ? 'vacant' : recState(r.id, st);
              const allowed = canVerify(role.key, r.verifiers ?? verifiers, r.dept);
              return (
                <tr key={r.id}>
                  <td>
                    <b>{r.title}</b>
                    <span className={s.sub}>Signs off: {r.office}</span>
                  </td>
                  {showIndicator && (
                    <td>
                      <Link to={`/admin/rankings/indicator/${r.indicator ?? indicator}`} className={s.link}>
                        {r.indicatorTitle}
                      </Link>
                    </td>
                  )}
                  <td>{r.dept}</td>
                  <td>
                    {rs === 'vacant' ? <Badge tone="neutral">Vacant</Badge> : rs === 'verified' ? <Badge tone="success">Verified</Badge> : rs === 'verifying' ? <Badge tone="info">Verifying…</Badge> : <Badge tone="warning">Pending verification</Badge>}
                  </td>
                  <td className="body-xs text-secondary" style={{ maxWidth: 320 }}>
                    <span className={s.clamp2} title="Click to expand" role="button" tabIndex={0} onClick={(e) => e.currentTarget.classList.toggle(s.open)} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.classList.toggle(s.open)}>
                      {r.detail}
                    </span>
                  </td>
                  <td className="body-xs">{r.impact}</td>
                  <td>
                    {rs === 'pending' &&
                      (allowed ? (
                        <Button size="sm" variant="secondary" onClick={() => verifyRecord(r.id, `${role.name}, ${role.title}`, r.title, () => setToast('Record verified · NBA, NIRF and QS recomputed'))}>
                          Verify record
                        </Button>
                      ) : (
                        <span className="body-xs text-tertiary">{role.key === 'dept' ? 'Another department' : 'Dean or HOD verifies'}</span>
                      ))}
                    {rs === 'vacant' && <span className="body-xs text-tertiary">—</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {toast && <Toast message={toast} tone="success" onClose={() => setToast(null)} />}
    </>
  );
}
