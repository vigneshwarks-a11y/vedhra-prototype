import { useState } from 'react';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { Badge } from '@/components/primitives';
import { Card, CardHeader, KaiNote, StatStrip } from '@/components/composites';
import { Dialog, EmptyState, SelectField, TextArea } from '@/components/controls';
import t from '@/components/table.module.css';
import { originChip, useAssignments } from '@/screens/admin/assign/assignStore';
import { AppChip } from '@/screens/admin/roles/placement/parts';
import { questionsFor } from '@/data/student/mockInterview.sample';
import { COACH_BELOW, MENTOR_NAME, PLAN_STEPS, READY, STUDENT_ID, applyTo, appsOf, bandOf, drivesNow, fmtDay, gapOf, mockDone, readinessOf, resumeChecked, studentById, togglePlanStep, usePlacement } from '@/data/shared/placement';
import w from '@/screens/shared/journey/work.module.css';
import type { Notify } from './StudentPlacements';

const QUESTIONS = questionsFor('goldman', 'mixed', 5);

/**
 * Placements → Readiness (overall user flow: Placement Head → Student · Placements). The readiness score the Placement
 * Head tracks, the prep plan the placement office and his mentor sent, campus drives the office scheduled (applying
 * reaches the Placement Head's Applications), and practice with KAI that lifts the mock interview and résumé parts.
 */
export function Readiness({ notify }: { notify: Notify }) {
  const st = usePlacement();
  const ast = useAssignments();
  const [mockOpen, setMockOpen] = useState(false);
  const me = studentById(STUDENT_ID, st)!;
  const r = readinessOf(me);
  const apps = appsOf(STUDENT_ID, st);
  const drives = drivesNow(st).filter((d) => d.status === 'confirmed' && d.programmes.includes(me.programme));
  const plan = Object.values(ast)
    .filter((a) => a.holder === 'student' && a.data?.kind === 'placement-plan')
    .sort((a, b) => b.steps[0].at - a.steps[0].at)[0];

  return (
    <>
      <StatStrip
        variant="compact"
        label="Readiness"
        stats={[
          { label: 'Readiness', value: `${r} of 100`, meta: `${bandOf(r)} · ready from ${READY}`, tone: r >= READY ? 'success' : r >= COACH_BELOW ? 'warning' : 'danger' },
          { label: 'Mock interview', value: String(me.mock), meta: 'Quickest gain' },
          { label: 'Résumé', value: String(me.resume), meta: st.resumeChecks ? `KAI reviewed ${st.resumeChecks}×` : 'Not reviewed by KAI' },
          { label: 'Aptitude · CGPA', value: `${me.aptitude} · ${me.cgpa.toFixed(2)}` },
        ]}
      />
      <KaiNote
        actions={
          <>
            <Button
              size="sm"
              onClick={() => {
                resumeChecked();
                notify('KAI reviewed your résumé. Your résumé score went up; the Placement Head sees your readiness.');
              }}
            >
              Review my résumé
            </Button>
            <Button size="sm" variant="primary" icon="interview" onClick={() => setMockOpen(true)}>
              Practise an interview
            </Button>
          </>
        }
      >
        The quickest gain is {gapOf(me)}.
      </KaiNote>

      <div className={w.grid2}>
        <Card aria-labelledby="rd-drives" className={w.field}>
          <CardHeader id="rd-drives" title="Campus drives from the placement office" />
          {drives.length === 0 ? (
            <EmptyState icon="briefcase" title="No drives open to you right now" />
          ) : (
            <div className={t.wrap}>
              <table className={`${t.table} ${t.dense}`}>
                <thead>
                  <tr>
                    <th scope="col">Employer</th>
                    <th scope="col">Date</th>
                    <th scope="col">Pay</th>
                    <th scope="col">
                      <span className="visually-hidden">Apply</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {drives.map((d) => {
                    const ok = me.cgpa >= d.minCgpa;
                    const a = apps.find((x) => x.driveId === d.id);
                    return (
                      <tr key={d.id}>
                        <td>
                          <span className="label-md">{d.company}</span>
                          <span className="body-xs text-tertiary"> · {d.role}</span>
                        </td>
                        <td>{fmtDay(d.date)}</td>
                        <td>₹{d.ctc} LPA</td>
                        <td style={{ textAlign: 'right' }}>
                          {a ? (
                            <AppChip st={a.status} />
                          ) : ok ? (
                            <Button
                              size="sm"
                              onClick={() => {
                                applyTo(d.id);
                                notify(`Applied to ${d.company}. The Placement Head sees it.`);
                              }}
                            >
                              Apply
                            </Button>
                          ) : (
                            <Badge tone="danger">{`Needs CGPA ${d.minCgpa}`}</Badge>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
        <Card aria-labelledby="rd-plan" className={w.field}>
          <CardHeader id="rd-plan" title="Your prep plan" action={plan ? <Badge tone={plan.status === 'done' ? 'success' : 'info'}>{plan.status === 'done' ? 'Done' : `${st.planDone.length} of ${PLAN_STEPS.length}`}</Badge> : undefined} />
          {plan ? (
            <>
              <span className="body-xs text-tertiary">{originChip(plan, ast)} · with your mentor, {MENTOR_NAME}</span>
              <ul className={w.list}>
                {PLAN_STEPS.map((x, i) => (
                  <li key={i}>
                    <label className={w.check}>
                      <Checkbox aria-label={x} checked={st.planDone.includes(i)} onChange={() => togglePlanStep(i, plan.id)} />
                      <span className={`body-sm ${st.planDone.includes(i) ? 'text-tertiary' : 'text-primary'}`}>{x}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="body-sm text-tertiary">When the placement office and your mentor send you a plan, it shows here.</p>
          )}
        </Card>
      </div>
      <MockDialog open={mockOpen} onClose={() => setMockOpen(false)} notify={notify} />
    </>
  );
}

/** Mock interview with KAI: questions from past rounds; KAI scores the answer against the points a good one covers */
function MockDialog({ open, onClose, notify }: { open: boolean; onClose: () => void; notify: Notify }) {
  const [qi, setQi] = useState('0');
  const [ans, setAns] = useState('');
  const [result, setResult] = useState<{ hit: string[]; miss: string[]; score: number } | null>(null);
  const q = QUESTIONS[+qi];
  const score = () => {
    const a = ans.toLowerCase();
    const hit = q.points.filter((p) => p.re.test(a)).map((p) => p.label);
    const miss = q.points.filter((p) => !p.re.test(a)).map((p) => p.label);
    const sc = Math.round(40 + (hit.length / q.points.length) * 55);
    setResult({ hit, miss, score: sc });
    mockDone(sc, q.q);
    notify(`KAI scored your answer ${sc} of 100. Your mock interview score is now ${studentById(STUDENT_ID)!.mock}.`);
  };
  return (
    <Dialog
      open={open}
      onClose={onClose}
      width={620}
      title="Mock interview with KAI"
      description="Questions from past Goldman Sachs rounds. Practice feedback, not a prediction."
      footer={
        <>
          <Button onClick={onClose}>Close</Button>
          <Button variant="primary" disabled={ans.trim().length < 20} onClick={score}>
            Score my answer
          </Button>
        </>
      }
    >
      <div className={w.dialogBody}>
        <SelectField label="Question" value={qi} onChange={(v) => (setQi(v), setAns(''), setResult(null))} options={QUESTIONS.map((x, i) => ({ value: String(i), label: `${i + 1}. ${x.q.slice(0, 70)}${x.q.length > 70 ? '…' : ''}` }))} />
        <p className="label-lg">{q.q}</p>
        <TextArea aria-label="Your answer" className={w.textarea} rows={5} placeholder="Type your answer as you would say it" value={ans} onChange={(e) => setAns(e.target.value)} />
        {result && <KaiNote>{`${result.score} of 100. You covered ${result.hit.length ? result.hit.join(', ') : 'none of the key points'}.${result.miss.length ? ` Add: ${result.miss.join(', ')}.` : ' Every key point covered.'}`}</KaiNote>}
      </div>
    </Dialog>
  );
}
