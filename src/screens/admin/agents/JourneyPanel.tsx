import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Card } from '@/components/composites';
import { Badge } from '@/components/primitives';
import tb from '@/components/table.module.css';
import { useAdminRole } from '@/screens/admin/adminRole';
import type { Assignment } from '@/screens/admin/assign/assignStore';
import { COHORT, MENTOR, RETENTION_TARGET, assignToFaculty, outcomeOf, stagesOf, useJourney } from '@/data/shared/retentionJourney';
import { agentTaskOf, startAgentTask } from '@/screens/admin/chair/chairApi';
import { CohortAssign } from '@/screens/admin/journeys/retention/CohortAssign';
import { Effectiveness } from '@/screens/admin/journeys/retention/Progress';
import s from './agents.module.css';

/** The task is part of the retention journey: the Chairman's objective, or the recovery plan sent to departments */
export const isRetentionTask = (a: Assignment) => /^(Retention of|First-year retention at) \d+% across the group/.test(a.title) || /^Retention recovery plan/.test(a.title) || /^Retention to \d+%/.test(a.topic ?? '');

/**
 * The retention journey on a task (review 18 Dec, section 7): the Vice-Chancellor asks KAI for a recovery plan; the
 * HOD hands the cohort to a faculty mentor and follows each student; everyone sees the six stages and the effect.
 */
export function JourneyPanel({ a }: { a: Assignment }) {
  const role = useAdminRole();
  const go = useNavigate();
  const st = useJourney();
  const out = outcomeOf(st);
  const objective = /^(Retention of|First-year retention at)/.test(a.title) || a.kind === 'objective';
  // The HOD's department action (or a task to him) in the shared model: assign mentors and slots here
  const hodAssigns = role.key === 'dept' && !objective && a.kind !== 'approval';
  const plan = agentTaskOf('retention', role.key);
  const askKai = () => {
    if (plan) return go(`/admin/chair/tasks/${plan.id}`);
    startAgentTask(`Prepare a recovery plan to raise first-year retention to ${RETENTION_TARGET}%.`, { kind: 'retention', params: { target: RETENTION_TARGET } }, go);
  };
  return (
    <Card>
      <div className={s.doc}>
        <div>
          <h2 className={`heading-sm ${s.catTitle}`}>Journey</h2>
          <p className="body-xs text-secondary">Chairman’s target → each student → back to the cockpit</p>
        </div>
        <ol className={s.stages}>
          {stagesOf(st).map((x, i) => (
            <li key={x.who} data-done={x.done || undefined}>
              <span className={s.stageNum}>{x.done ? '✓' : i + 1}</span>
              <span className="label-sm">{x.who}</span>
              <span className={`body-xs text-secondary ${s.clamp2}`} title={x.what}>
                {x.what}
              </span>
            </li>
          ))}
        </ol>

        {objective && role.key === 'vc' && a.kind !== 'objective' && (
          <div className={s.row}>
            <Button variant="primary" icon="sparkles" onClick={askKai}>
              {plan ? 'Open the recovery plan' : 'Ask KAI for a recovery plan'}
            </Button>
            <span className="body-xs text-secondary">{st.planAt ? 'Sent to the Dean and HODs' : plan ? (plan.status === 'review' ? 'Ready for your review' : 'In progress') : 'At-risk students, by department'}</span>
          </div>
        )}

        {hodAssigns && <CohortAssign />}

        {!objective && !hodAssigns && role.key === 'dept' && !st.facultyAt && (
          <div className={s.row}>
            <Button variant="primary" onClick={assignToFaculty}>
              Assign the cohort to {MENTOR} as mentor
            </Button>
            <span className="body-xs text-secondary">Six students, each with KAI’s draft plan</span>
          </div>
        )}

        {!objective && !hodAssigns && (
          <div className={s.tableWrap}>
            <table className={`${tb.table} ${s.table}`}>
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Why KAI flagged them</th>
                  <th>Risk</th>
                  <th>Mentor</th>
                  <th className={s.num}>Sessions</th>
                  <th>Plan</th>
                  <th className={s.num}>Attendance</th>
                </tr>
              </thead>
              <tbody>
                {out.rows.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <span className="label-sm">{r.name}</span>
                      <br />
                      <span className="body-xs text-secondary">{r.programme}</span>
                    </td>
                    <td className="body-xs">
                      <span className={s.clamp1} title={r.reason}>
                        {r.reason}
                      </span>
                    </td>
                    <td>
                      <Badge tone={r.risk === 'High' ? 'danger' : 'warning'}>{r.risk}</Badge>
                    </td>
                    <td className="body-xs">{st.facultyAt ? MENTOR : 'Not assigned'}</td>
                    <td className={s.num}>{r.sessions}</td>
                    <td className="body-xs">{r.planSent ? `Sent · ${r.stepsDone} of ${COHORT.find((m) => m.id === r.id)!.plan.length} done` : 'Not sent'}</td>
                    <td className={s.num}>
                      {r.attendance}% → {r.now}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <p className="body-xs text-secondary">
          Effect (measured): {out.supported}/{COHORT.length} supported · +{out.gainSupported} pts attendance · {out.recovered} back above 75% · retention {out.retention}% of {RETENTION_TARGET}% · KAI predicts {out.predictedRetention}%
        </p>
      </div>
    </Card>
  );
}

/** Chairman's cockpit: the journey's stages and what the interventions did, measured on the students not the tasks */
export function JourneyTracker() {
  const st = useJourney();
  const out = outcomeOf(st);
  const started = !!st.objectiveAt;
  return (
    <div className={s.doc}>
      <div>
        <h3 className={`heading-sm ${s.catTitle}`}>First-year retention {RETENTION_TARGET}%: from target to students</h3>
        <p className="body-xs text-secondary">{started ? 'Measured on the students, not on tasks marked done' : 'Starts when you approve a retention objective in Strategic Goals'}</p>
      </div>
      <ol className={s.stages}>
        {stagesOf(st).map((x, i) => (
          <li key={x.who} data-done={x.done || undefined}>
            <span className={s.stageNum}>{x.done ? '✓' : i + 1}</span>
            <span className="label-sm">{x.who}</span>
            <span className={`body-xs text-secondary ${s.clamp2}`} title={x.what}>
                {x.what}
              </span>
          </li>
        ))}
      </ol>
      <dl className={s.measures}>
        {(
          [
            ['Students supported', `${out.supported} of ${COHORT.length}`, 'A session held and a personalised plan sent (Computing cohort, shown in full)'],
            ['Sessions held', String(out.sessions), 'Mentoring and remedial sessions logged by faculty'],
            ['Attendance of supported', `+${out.gainSupported} pts`, `Measured · KAI predicts +${out.predictedGain} pts`],
            ['Back above 75%', String(out.recovered), `Measured · KAI predicts ${out.predictedRecovered}`],
            ['First-year retention', `${out.retention}%`, `Achieved against ${RETENTION_TARGET}% · KAI predicts ${out.predictedRetention}%`],
          ] as const
        ).map(([l, v, how]) => (
          <div key={l} title={how}>
            <dt className="body-xs text-secondary">{l}</dt>
            <dd className="label-md tabular">{v}</dd>
          </div>
        ))}
      </dl>
      <details className={s.more}>
        <summary className="label-md">Which interventions worked</summary>
        <Effectiveness />
      </details>
    </div>
  );
}
