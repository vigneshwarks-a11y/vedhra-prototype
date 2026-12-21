import { useEffect, useState } from 'react';
import { Dialog, SelectField, SidePanel, TextArea } from '@/components/controls';
import { Button } from '@/components/Button';
import { Badge } from '@/components/primitives';
import { useAdminRole } from '@/screens/admin/adminRole';
import { useCampus } from '@/store/campus';
import { DRIVER_HINT, advisorsOf, campusOf, deptOf, progOf } from '@/data/shared/atRiskCohort.sample';
import { assignAdvisor, logIntervention, reopenIntervention, resolveIntervention, startIntervention, useRiskRows, type RiskRow } from '@/store/atRisk';
import s from './risk.module.css';

/** KAI's recovery plan for one student, from their own signals (kept from the earlier "Plan with KAI") */
export const planFor = (r: RiskRow) => [
  `${r.owner || r.advisor} meets ${r.name.split(' ')[0]} this week. KAI books a 20-minute slot in both calendars.`,
  r.attendance < 75 ? 'Attendance target: every class until 15 Jan to get back to 75%.' : 'Weekly check on LMS activity, with a nudge if there is no login for 5 days.',
  r.drivers.includes('Academic') ? 'Remedial class on Saturdays at 10:00 with the course teacher.' : 'Peer study group with two classmates from the same section.',
  r.drivers.includes('Fee dues') ? 'Finance office offers a 3-part instalment plan, so the hall ticket is not held.' : 'Update to the parent after the mentor meeting.',
];

const when = (t: number) =>
  new Date(t).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

/**
 * One flagged student: signals, drivers, the intervention (assign or reassign the advisor, start, log, resolve,
 * reopen), KAI's recovery plan, and the full status and owner history (who and when). Opens from the cohort table.
 */
export function StudentPanel({ id, onClose, canAct, onToast }: { id: string | null; onClose: () => void; canAct: boolean; onToast: (m: string) => void }) {
  const role = useAdminRole();
  const rows = useRiskRows();
  const { students } = useCampus();
  const r = id ? rows.find((x) => x.id === id) : undefined;
  const [advisor, setAdvisor] = useState('');
  const [note, setNote] = useState('');
  const [plan, setPlan] = useState(false);
  useEffect(() => {
    setAdvisor(r?.owner || r?.advisor || '');
    setNote('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  if (!r) return null;
  const record = students.find((x) => x.name === r.name);
  const by = role.name;
  const done = (m: string) => (setNote(''), onToast(m));

  return (
    <>
      <SidePanel open={!!r} onClose={onClose} title={`${r.name} · ${r.id}`}>
        <div className={s.panel}>
          <div className={s.btnRow}>
            <Badge tone={r.tier === 'High' ? 'danger' : 'warning'}>{`${r.tier === 'High' ? 'High' : 'Moderate'} risk · ${r.score}/100`}</Badge>
            <Badge tone={r.status === 'Resolved' ? 'success' : r.status === 'Unassigned' ? 'warning' : 'info'}>{r.status}</Badge>
            {r.journey && <Badge tone="ai">Retention journey</Badge>}
          </div>
          <p className="body-sm text-secondary">{r.reason}</p>
          <dl className={`body-sm ${s.facts}`}>
            <dt>Programme</dt>
            <dd>
              {progOf(r.prog).name} · Year {r.year}
            </dd>
            <dt>Institution</dt>
            <dd>{campusOf(r.campus).full}</dd>
            <dt>Department</dt>
            <dd>{deptOf(r.dept).name}</dd>
            <dt>Attendance</dt>
            <dd className={r.attendance < 75 ? s.att_low : ''}>{r.attendance}%</dd>
            <dt>CGPA</dt>
            <dd>{r.cgpa.toFixed(1)}</dd>
            <dt>Fee due</dt>
            <dd>{r.feeDue ? `₹${r.feeDue.toFixed(2)} lakh · ${r.feeOverdueDays} days` : 'None'}</dd>
            <dt>LMS idle</dt>
            <dd>{r.lmsIdleDays} days</dd>
            <dt>Advisor</dt>
            <dd>{r.owner || `${r.advisor} (not yet assigned)`}</dd>
          </dl>
          <div>
            <p className="label-sm">Drivers</p>
            <ul className="body-sm text-secondary" style={{ margin: '4px 0 0', paddingLeft: 18 }}>
              {r.drivers.map((d, i) => (
                <li key={d}>
                  {d}
                  {i === 0 ? ' (main)' : ''}: {DRIVER_HINT[d].toLowerCase()}
                </li>
              ))}
            </ul>
          </div>

          {canAct && (
            <div className={s.formRow}>
              <p className="label-sm">Intervention</p>
              {r.status !== 'Resolved' && (
                <div className={s.btnRow}>
                  <SelectField label="Advisor" value={advisor} onChange={setAdvisor}>
                    {[...new Set([r.advisor, ...advisorsOf(r.dept), ...(r.owner ? [r.owner] : [])])].map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                  </SelectField>
                  <Button
                    variant={r.status === 'Unassigned' ? 'primary' : 'secondary'}
                    icon="users"
                    disabled={!advisor || (advisor === r.owner && r.status !== 'Unassigned')}
                    onClick={() => (assignAdvisor(r.id, advisor, by, note, role.key), done(`${r.name} ${r.status === 'Unassigned' ? 'assigned' : 'reassigned'} to ${advisor}.`))}
                  >
                    {r.status === 'Unassigned' ? 'Assign advisor' : 'Reassign'}
                  </Button>
                </div>
              )}
              <TextArea aria-label="Note" placeholder={r.status === 'Resolved' ? 'Why reopen?' : 'Note for the history (what was agreed, what changed)'} value={note} onChange={(e) => setNote(e.target.value)} rows={2} />
              <div className={s.btnRow}>
                {r.status === 'Assigned' && (
                  <Button variant="primary" onClick={() => (startIntervention(r.id, by, note || 'Intervention started'), done(`Intervention for ${r.name} started.`))}>
                    Start
                  </Button>
                )}
                {r.status !== 'Unassigned' && r.status !== 'Resolved' && (
                  <Button disabled={!note.trim()} onClick={() => (logIntervention(r.id, by, note), done('Note added to the history.'))}>
                    Log note
                  </Button>
                )}
                {r.status !== 'Unassigned' && r.status !== 'Resolved' && (
                  <Button variant="primary" icon="check" disabled={!note.trim()} onClick={() => (resolveIntervention(r.id, by, note), done(`${r.name} resolved. Counts updated.`))}>
                    Resolve
                  </Button>
                )}
                {r.status === 'Resolved' && <Button onClick={() => (reopenIntervention(r.id, by, note || 'Reopened'), done(`${r.name} reopened.`))}>Reopen</Button>}
                {r.status !== 'Resolved' && (
                  <Button variant="ai" onClick={() => setPlan(true)}>
                    Plan with KAI
                  </Button>
                )}
              </div>
              {r.status !== 'Unassigned' && r.status !== 'Resolved' && <p className="body-xs text-tertiary">Resolve and Log note need a short note (the outcome).</p>}
            </div>
          )}

          {record && (
            <Button variant="secondary" icon="user" to={`/admin/people/students/${record.id}`}>
              Open student record
            </Button>
          )}

          <div>
            <p className="label-sm">History</p>
            <ol className={`body-xs ${s.hist}`}>
              {[...r.history].reverse().map((h, i) => (
                <li key={i}>
                  <span className="label-sm">{h.what}</span> · {when(h.at)} · {h.by}
                  {h.owner && h.what !== 'Flagged' ? ` · owner ${h.owner}` : ''}
                  {h.note && <span className={`text-secondary ${s.sub}`}>{h.note}</span>}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </SidePanel>
      <Dialog
        open={plan}
        onClose={() => setPlan(false)}
        title={`Recovery plan for ${r.name}`}
        description={`Risk ${r.score} of 100 · ${r.drivers.join(' · ')}`}
        footer={
          <>
            <Button onClick={() => setPlan(false)}>Cancel</Button>
            <Button
              variant="primary"
              icon="send"
              onClick={() => {
                const to = r.owner || r.advisor;
                if (r.status === 'Unassigned') assignAdvisor(r.id, to, by, 'Recovery plan from KAI sent with the assignment', role.key);
                else logIntervention(r.id, by, `Recovery plan from KAI sent to ${to}`);
                setPlan(false);
                onToast(`Plan sent to ${to}. KAI checks attendance after the next class and tells you if it doesn’t improve.`);
              }}
            >
              Send plan to {r.owner || r.advisor}
            </Button>
          </>
        }
      >
        <ol
          className="body-md"
          style={{
            margin: 0,
            paddingLeft: 20,
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          {planFor(r).map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ol>
      </Dialog>
    </>
  );
}
