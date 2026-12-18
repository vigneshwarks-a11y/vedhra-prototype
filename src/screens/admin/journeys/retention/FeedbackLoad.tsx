import { useState } from 'react';
import { Button } from '@/components/Button';
import { Toast } from '@/components/controls';
import { Badge, Progress } from '@/components/primitives';
import tb from '@/components/table.module.css';
import { SCHOOLS } from '@/data/admin/group.sample';
import { LOW_FEEDBACK } from '@/screens/admin/intel/AcademicIntel';
import { useAdminRole } from '@/screens/admin/adminRole';
import { childrenOf, shortName, useAssignments } from '@/screens/admin/assign/assignStore';
import { askHodToRebalance, loads, useWorkload } from './workload';
import s from './retention.module.css';

/**
 * Dean · Faculty feedback and load: faculty rated below 3.2 of 5 and load across schools. The Dean plans a check-in
 * with KAI (Academic intelligence) and asks the HODs to rebalance, which lands as a shared task on the HOD's Tasks and
 * opens the HOD's workload agent.
 */
export function FeedbackLoad() {
  const role = useAdminRole();
  const st = useAssignments();
  const w = useWorkload();
  const [toast, setToast] = useState<string | null>(null);
  const over = loads(st, w).filter((l) => l.over > 0);
  const asked = Object.values(st).filter((a) => a.itemId.startsWith('rebalance-')).sort((a, b) => b.steps[0].at - a.steps[0].at)[0];
  return (
    <div className={s.split}>
      <section className={`${s.card} ${s.flush}`} aria-label="Faculty below 3.2 of 5">
        <div className={s.head}>
          <h2 className="heading-sm">Feedback below 3.2 of 5</h2>
          <span className="body-xs text-tertiary">Mid-semester · only you and the HOD see this</span>
        </div>
        <div className={s.tableWrap}>
          <table className={`${tb.table} ${tb.dense}`}>
            <thead>
              <tr>
                <th>Faculty</th>
                <th className={s.num}>Score</th>
                <th>Students say</th>
                <th aria-label="Action" />
              </tr>
            </thead>
            <tbody>
              {LOW_FEEDBACK.map((f) => (
                <tr key={f.id}>
                  <td>
                    <span className="label-sm">{f.name}</span>
                    <br />
                    <span className={`body-xs text-secondary ${s.nowrap}`} title={f.hod}>
                      {f.course}
                    </span>
                  </td>
                  <td className={`${s.num} ${s.nowrap}`}>
                    <Badge tone="warning">{f.score.toFixed(1)}</Badge>
                    <span className="body-xs text-tertiary"> was {f.prev.toFixed(1)}</span>
                  </td>
                  <td className="body-xs text-secondary">
                    <span className={s.clamp} title={f.themes.join(', ')}>
                      {f.themes.join(', ')}
                    </span>
                  </td>
                  <td className={s.num}>
                    <Button size="sm" variant="secondary" icon="sparkles" to="/admin/intel/academic">
                      Check-in
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className={`${s.card} ${s.flush}`} aria-label="Load across schools">
        <div className={s.head}>
          <h2 className="heading-sm">Teaching load across schools</h2>
          <span className="body-xs text-tertiary">Hours used this term · over 85% leaves no room to mentor</span>
        </div>
        <div className={`${s.bars} ${s.pad}`}>
          {(SCHOOLS as { id: string; name: string; faculty: number; loadPct: number }[]).map((x) => (
            <div key={x.id} className={s.bar}>
              <span className="body-sm">{x.name}</span>
              <Progress value={x.loadPct} tone={x.loadPct > 90 ? 'danger' : x.loadPct > 85 ? 'warning' : 'success'} label={`${x.name} load`} />
              <span className={`body-xs text-secondary ${s.nowrap}`}>
                {x.loadPct}% · {x.faculty} faculty
              </span>
            </div>
          ))}
        </div>
        <div className={s.foot}>
          <span className="body-sm text-secondary" title="Teaching, mentoring and invigilation in the School of Computing’s departments">
            {over.length ? `Over the weekly limit in Computing: ${over.map((l) => `${l.name} (${l.over} h)`).join(', ')}` : 'Everyone in Computing is within the weekly limit.'}
          </span>
          {asked ? (
            <Badge tone={asked.status === 'done' ? 'success' : 'info'}>{`Sent to ${shortName(asked.holder)} · ${asked.status === 'done' ? 'done' : childrenOf(asked.id, st).length ? 'in hand' : 'open'}`}</Badge>
          ) : (
            role.key === 'dean' && (
              <Button
                variant="primary"
                icon="send"
                onClick={() => {
                  askHodToRebalance(role.key, 'Please run the workload agent and approve the moves this week.');
                  setToast('Sent to Dr. Suresh Rao. It is in his Tasks and on his Home; it opens his workload agent.');
                }}
              >
                Ask the HODs to rebalance
              </Button>
            )
          )}
        </div>
      </section>
      {toast && <Toast message={toast} tone="success" onClose={() => setToast(null)} />}
    </div>
  );
}
