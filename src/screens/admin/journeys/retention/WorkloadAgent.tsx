import { useState } from 'react';
import { Button } from '@/components/Button';
import { Chip, EmptyState, Toast } from '@/components/controls';
import { Badge, Progress } from '@/components/primitives';
import tb from '@/components/table.module.css';
import { useAdminRole } from '@/screens/admin/adminRole';
import { useAssignments } from '@/screens/admin/assign/assignStore';
import { MENTOR } from '@/data/shared/retentionJourney';
import { approveMoves, loads, proposals, useWorkload, type Move } from './workload';
import s from './retention.module.css';

/**
 * Faculty workload optimisation agent (Dean, HOD): flags (and runs on its own when Journey 1 adds mentoring), asks
 * one question, shows teaching + mentoring + remedial + invigilation per teacher, proposes moves; the HOD approves
 * before anything changes; the Exam Controller gets the invigilation swaps; the loads are tracked here.
 */
export function WorkloadAgent() {
  const role = useAdminRole();
  const st = useAssignments();
  const w = useWorkload();
  const [extra, setExtra] = useState(4);
  const [toast, setToast] = useState<string | null>(null);
  const ls = loads(st, w, extra);
  const moves = proposals(ls);
  const over = ls.filter((l) => l.over > 0);
  const canApprove = role.key === 'dept';
  const name = (id: string) => ls.find((l) => l.id === id)?.name ?? id;
  return (
    <div className={s.page}>
      <section className={`${s.card} ${s.flush}`} aria-label="Load per teacher">
        <div className={s.head}>
          <h2 className="heading-sm">Workload agent</h2>
          <Badge tone={over.length ? 'warning' : 'success'}>{over.length ? `${over[0].name} over by ${over[0].over} h${over.length > 1 ? ` and ${over.length - 1} more` : ''}` : 'Everyone within the limit'}</Badge>
          <span className={s.grow} />
          <div className={s.qInline} title="Hours a week allowed above each teacher’s teaching cap, for mentoring, remedial and invigilation">
            <span className="body-xs text-secondary">Extra hours allowed</span>
            {[2, 4, 6].map((n) => (
              <Chip key={n} selected={extra === n} onClick={() => setExtra(n)}>
                {`${n} h`}
              </Chip>
            ))}
          </div>
        </div>
        <p className={`body-xs text-tertiary ${s.clamp}`} style={{ maxWidth: 'none', padding: '0 var(--space-16) var(--space-12)' }} title={w.lastCheck ? `${w.lastCheck.trigger}. ${w.lastCheck.note}` : undefined}>
          {w.lastCheck ? `Ran on its own at ${new Date(w.lastCheck.at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}: ${w.lastCheck.trigger}. ${w.lastCheck.note}` : 'Runs on its own when mentoring load is added · hours a week, from Teaching assignments'}
        </p>
        <div className={s.tableWrap}>
          <table className={`${tb.table} ${tb.dense}`}>
            <thead>
              <tr>
                <th>Teacher</th>
                <th className={s.num}>Teaching</th>
                <th className={s.num}>Mentoring</th>
                <th className={s.num}>Remedial</th>
                <th className={s.num}>Invigilation</th>
                <th className={s.num}>Total</th>
                <th>Against the limit</th>
              </tr>
            </thead>
            <tbody>
              {ls.map((l) => (
                <tr key={l.id}>
                  <td>
                    <span className="label-sm">{l.name}</span>
                    <br />
                    <span className="body-xs text-secondary">
                      {l.dept}
                      {l.name === MENTOR ? ' · cohort mentor' : ''}
                    </span>
                  </td>
                  <td className={s.num}>{l.teaching}</td>
                  <td className={s.num}>{l.mentoring}</td>
                  <td className={s.num}>{l.remedial}</td>
                  <td className={s.num}>{l.invigilation}</td>
                  <td className={s.num}>
                    {l.total} / {l.limit}
                  </td>
                  <td style={{ minWidth: 140 }}>
                    <Progress value={(l.total / l.limit) * 100} tone={l.over ? 'danger' : l.total / l.limit > 0.9 ? 'warning' : 'success'} label={`${l.name} load`} />
                    {l.over > 0 && <span className="body-xs text-danger">{l.over} h over</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className={`${s.card} ${s.flush}`} aria-label="KAI's reassignments">
        <div className={s.head}>
          <h2 className="heading-sm">KAI’s reassignments</h2>
          {moves.length > 0 && <Badge tone="ai">{`${moves.length} proposed`}</Badge>}
        </div>
        {moves.length === 0 ? (
          <div className={s.pad}>
            <EmptyState icon="check" title="No moves needed" body={w.approved.length ? `${w.approved.length} move${w.approved.length === 1 ? '' : 's'} approved earlier.` : undefined} />
          </div>
        ) : (
          <>
            <div className={s.tableWrap}>
              <table className={`${tb.table} ${tb.dense}`}>
                <thead>
                  <tr>
                    <th>Move</th>
                    <th>From</th>
                    <th>To</th>
                    <th className={s.num}>Hours</th>
                    <th>Why</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {moves.map((m: Move) => (
                    <tr key={m.id}>
                      <td className="label-sm">{m.kind}</td>
                      <td className="body-xs">{name(m.from)}</td>
                      <td className="body-xs">{name(m.to)}</td>
                      <td className={s.num}>{m.hours}</td>
                      <td className="body-xs text-secondary">
                        <span className={s.clamp} title={m.why}>
                          {m.why}
                        </span>
                      </td>
                      <td>
                        <Badge tone="ai">Proposed</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className={s.foot}>
              <span className="body-xs text-secondary">{canApprove ? 'Nothing changes until you approve.' : 'The HOD approves moves before anything changes.'}</span>
              {canApprove && (
                <Button
                  variant="primary"
                  icon="check"
                  onClick={() => {
                    approveMoves(moves, role.key);
                    setToast('Approved. The loads are updated and the Exam Controller has the invigilation swap in Tasks.');
                  }}
                >
                  Approve {moves.length} move{moves.length === 1 ? '' : 's'}
                </Button>
              )}
            </div>
          </>
        )}
      </section>
      {toast && <Toast message={toast} tone="success" onClose={() => setToast(null)} />}
    </div>
  );
}
