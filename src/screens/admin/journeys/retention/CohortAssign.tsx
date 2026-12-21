import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Badge } from '@/components/primitives';
import tb from '@/components/table.module.css';
import { useAdminRole } from '@/screens/admin/adminRole';
import { useAssignments } from '@/screens/admin/assign/assignStore';
import { CAUSE_OF, COHORT, DEFAULT_SLOT, MENTOR, assignMentees, menteeTask, riskOf, useJourney, type Slot } from '@/data/shared/retentionJourney';
import { runCheck, useWorkload } from './workload';
import { useRiskRows } from '@/store/atRisk';
import s from './retention.module.css';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const TEACHERS = [MENTOR, 'Dr. Ravi Shankar', 'Prof. Rahul Desai', 'Dr. Fathima Z', 'Dr. Meenakshi Iyer'];

/**
 * Students needing attention (HOD): the at-risk cohort from the Dean with the cause per student. The HOD assigns the
 * mentor and a remedial slot (day, time, room, teacher) to each; that writes one shared task per student to the
 * mentor, and the workload check runs on its own straight after.
 */
export function CohortAssign() {
  const role = useAdminRole();
  const st = useAssignments();
  useJourney();
  const w = useWorkload();
  const risk = useRiskRows();
  const [slots, setSlots] = useState<Record<string, Slot>>(DEFAULT_SLOT);
  const [picked, setPicked] = useState<string[]>(COHORT.map((m) => m.id));
  const [result, setResult] = useState<ReturnType<typeof runCheck> | null>(null);
  const open = COHORT.filter((m) => !menteeTask(m.id, st));
  const can = role.key === 'dept' || role.key === 'dean';
  const setSlot = (id: string, patch: Partial<Slot>) => setSlots({ ...slots, [id]: { ...slots[id], ...patch } });
  const go = () => {
    assignMentees(
      open.filter((m) => picked.includes(m.id)).map((m) => ({ id: m.id, slot: slots[m.id] })),
      role.key,
    );
    setResult(runCheck(`${role.name} assigned mentees and remedial slots`));
  };
  const check = result ?? (w.lastCheck ? { passed: w.lastCheck.passed, note: w.lastCheck.note, others: [] } : null);

  return (
    <section className={`${s.card} ${s.flush}`} aria-label="Students needing attention">
      <div className={s.head}>
        <h2 className="heading-sm">At-risk cohort from the Dean</h2>
        <span className="body-xs text-tertiary">
          {COHORT.length} students · mentor {MENTOR} · scored 06:00 today
        </span>
        <span className={s.grow} />
        <Link to="/admin/intel/academic?tab=risk&dept=comp" className="label-sm">
          Students at risk ({risk.filter((x) => x.dept === 'comp' && x.status !== 'Resolved').length} in the department)
        </Link>
      </div>
      <div className={s.tableWrap}>
        <table className={`${tb.table} ${tb.dense}`}>
          <thead>
            <tr>
              {can && open.length > 0 && <th aria-label="Include" />}
              <th>Student</th>
              <th>Cause</th>
              <th className={s.num}>Risk</th>
              <th>Remedial slot</th>
              <th>Status</th>
              <th>Intervention</th>
            </tr>
          </thead>
          <tbody>
            {COHORT.map((m) => {
              const t = menteeTask(m.id, st);
              const sl = t ? (t.data as { slot: Slot }).slot : slots[m.id];
              const r = riskOf(m.id);
              const iv = risk.find((x) => x.id === m.id);
              return (
                <tr key={m.id}>
                  {can && open.length > 0 && <td>{!t && <input type="checkbox" aria-label={`Include ${m.name}`} checked={picked.includes(m.id)} onChange={() => setPicked((p) => (p.includes(m.id) ? p.filter((x) => x !== m.id) : [...p, m.id]))} />}</td>}
                  <td className={s.nowrap}>
                    <span className="label-sm">{m.name}</span>
                    <br />
                    <span className="body-xs text-secondary" title={m.programme}>
                      {m.id}
                    </span>
                  </td>
                  <td className="body-xs">
                    <span className="label-sm">{CAUSE_OF[m.id]}</span>
                    <span className={`text-secondary ${s.clamp}`} style={{ maxWidth: 260 }} title={m.reason}>
                      {m.reason}
                    </span>
                  </td>
                  <td className={`${s.num} ${s.nowrap}`}>
                    <Badge tone={m.risk === 'High' ? 'danger' : 'warning'}>{`${r.score} · ${m.risk}`}</Badge>
                  </td>
                  <td className="body-xs">
                    {t || !can ? (
                      `${sl.course}: ${sl.day} ${sl.time}, ${sl.room} (${sl.teacher})`
                    ) : (
                      <div className={s.slot}>
                        <select className={s.cellInput} style={{ width: 'auto', minWidth: 0 }} aria-label={`Day for ${m.name}`} value={sl.day} onChange={(e) => setSlot(m.id, { day: e.target.value })}>
                          {DAYS.map((d) => (
                            <option key={d}>{d}</option>
                          ))}
                        </select>
                        <input className={`${s.cellInput} ${s.short}`} aria-label={`Time for ${m.name}`} value={sl.time} onChange={(e) => setSlot(m.id, { time: e.target.value })} />
                        <input className={`${s.cellInput} ${s.short}`} aria-label={`Room for ${m.name}`} value={sl.room} onChange={(e) => setSlot(m.id, { room: e.target.value })} />
                        <select className={s.cellInput} style={{ width: 'auto', minWidth: 0 }} aria-label={`Teacher for ${m.name}`} value={sl.teacher} onChange={(e) => setSlot(m.id, { teacher: e.target.value })}>
                          {TEACHERS.map((d) => (
                            <option key={d}>{d}</option>
                          ))}
                        </select>
                      </div>
                    )}
                  </td>
                  <td className={s.nowrap}>{t ? <Badge tone="success">Sent to mentor</Badge> : <Badge tone="neutral">Not assigned</Badge>}</td>
                  <td className={s.nowrap}>{iv ? <Badge tone={iv.status === 'Resolved' ? 'success' : iv.status === 'Unassigned' ? 'neutral' : 'info'}>{iv.status}</Badge> : '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {can && open.length > 0 && (
        <div className={s.foot}>
          <span className="body-xs text-secondary">KAI checks the workload straight after.</span>
          <Button variant="primary" icon="users" disabled={!picked.some((id) => open.some((m) => m.id === id))} onClick={go}>
            Assign mentor and remedial slots ({open.filter((m) => picked.includes(m.id)).length})
          </Button>
        </div>
      )}
      {check && (
        <div className={s.foot} role="status">
          <span className={s.footText}>
            <span className="label-md">Workload check {check.passed ? `passed for ${MENTOR}` : `found ${MENTOR} over the limit`}</span>
            <span className="body-xs text-secondary">{check.note}</span>
          </span>
          <Button size="sm" variant="secondary" to="/admin/retention?tab=workload">
            Open the workload agent
          </Button>
        </div>
      )}
    </section>
  );
}
