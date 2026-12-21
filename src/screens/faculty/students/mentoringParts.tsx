import { useEffect, useState } from 'react';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { IconButton } from '@/components/primitives';
import { KaiNote } from '@/components/composites';
import { Dialog, Input, RadioGroup, SegmentedControl, TextArea } from '@/components/controls';
import t from '@/components/table.module.css';
import { COHORT, logSession, type Mentee, type Session } from '@/data/shared/retentionJourney';
import { DEFAULT_ANSWERS, MENTOR, QUESTIONS, draftPlan, recordOf, targetsOf } from '@/data/shared/learning/learnerData';
import type { AdjustedPlan, PlanAnswers } from '@/data/shared/learning/learningStore';
import { sendAdjustedPlan, trackPlan } from '@/data/shared/learning/actions';
import { logIntervention, resolveIntervention, startIntervention, type RiskRow } from '@/store/atRisk';
import f from '@/screens/shared/journey/work.module.css';

/**
 * Faculty portal · Mentoring. Student personalised learning agent, mentor side: KAI flagged the student → the mentor answers three questions →
 * KAI returns targets, practice and remedial sessions → the mentor edits the steps → sends it to the student.
 */
export function PlanAgentDialog({ mentee, current, open, onClose, onSent }: { mentee: Mentee; current?: AdjustedPlan; open: boolean; onClose: () => void; onSent: (msg: string) => void }) {
  const [stage, setStage] = useState<'ask' | 'review'>('ask');
  const [answers, setAnswers] = useState<PlanAnswers>(current?.answers ?? DEFAULT_ANSWERS);
  const [plan, setPlan] = useState<AdjustedPlan>(() => current ?? draftPlan(mentee));
  const [note, setNote] = useState('');
  useEffect(() => {
    if (open) {
      setStage('ask');
      setAnswers(current?.answers ?? DEFAULT_ANSWERS);
      setPlan(current ?? draftPlan(mentee));
      setNote('');
    }
    // Reset only when the dialog opens for a student
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, mentee.id]);
  const r = recordOf(mentee.id);

  const draft = () => {
    setPlan(draftPlan(mentee, answers));
    setStage('review');
  };
  const setStep = (i: number, v: string) => setPlan((p) => ({ ...p, steps: p.steps.map((x, j) => (j === i ? v : x)) }));
  const removeStep = (i: number) => setPlan((p) => ({ ...p, steps: p.steps.filter((_, j) => j !== i) }));
  const send = () => {
    const steps = plan.steps.map((x) => x.trim()).filter(Boolean);
    sendAdjustedPlan(mentee, { ...plan, steps, targets: targetsOf(mentee, plan.answers), note: note.trim() || undefined, at: Date.now() });
    trackPlan(mentee.id, 'faculty');
    onSent(`Plan sent to ${mentee.name}. You will see each step as it is done.`);
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      width={720}
      title={stage === 'ask' ? `KAI plan for ${mentee.name}` : `Review the plan for ${mentee.name}`}
      description={stage === 'ask' ? 'Three questions, then KAI drafts the plan.' : 'Edit any step, then send. The student sees it in My plan.'}
      footer={
        stage === 'ask' ? (
          <>
            <Button onClick={onClose}>Cancel</Button>
            <Button variant="primary" icon="sparkles" onClick={draft}>
              Draft the plan
            </Button>
          </>
        ) : (
          <>
            <Button onClick={() => setStage('ask')}>Back to questions</Button>
            <Button variant="primary" icon="send" onClick={send} disabled={!plan.steps.some((x) => x.trim())}>
              Send plan to {mentee.name.split(' ')[0]}
            </Button>
          </>
        )
      }
    >
      <div className={f.dialogBody}>
        {stage === 'ask' ? (
          <>
            <KaiNote source="Attendance, marks, course outcomes, LMS">
              Weakest outcome: {r.co} at {r.coNow}%.
            </KaiNote>
            {QUESTIONS.map((q) => (
              <div key={q.id} className={f.qBlock}>
                <span className="label-md text-primary">{q.q}</span>
                <RadioGroup
                  label={q.q}
                  value={answers[q.id]}
                  onChange={(v) => setAnswers((a) => ({ ...a, [q.id]: v }))}
                  options={q.options.map((o) => ({ value: o.value, label: o.label, description: o.description }))}
                />
              </div>
            ))}
          </>
        ) : (
          <>
            <div className={f.field}>
              <span className="label-sm text-secondary">Targets</span>
              <div className={t.wrap}>
                <table className={`${t.table} ${t.dense}`}>
                  <thead>
                    <tr>
                      <th scope="col">Target</th>
                      <th scope="col">Now</th>
                      <th scope="col">Needed</th>
                      <th scope="col">By</th>
                    </tr>
                  </thead>
                  <tbody>
                    {plan.targets.map((x) => (
                      <tr key={x.label}>
                        <td>{x.label}</td>
                        <td className="tabular">{x.now}</td>
                        <td>{x.target}</td>
                        <td>{x.by}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <p className="body-sm text-secondary">
              Remedial: {plan.sessions.join('; ')} · Practice: {plan.practice[0]}
            </p>
            <div className={f.field}>
              <span className="label-sm text-secondary">Steps the student ticks off</span>
              <ol className={f.list}>
                {plan.steps.map((x, i) => (
                  <li key={i} className={f.stepRow}>
                    <span className="body-sm text-tertiary tabular">{i + 1}</span>
                    <Input aria-label={`Step ${i + 1}`} value={x} onChange={(e) => setStep(i, e.target.value)} />
                    <IconButton icon="delete" aria-label={`Remove step ${i + 1}`} onClick={() => removeStep(i)} />
                  </li>
                ))}
              </ol>
              <div>
                <Button size="sm" icon="plus" onClick={() => setPlan((p) => ({ ...p, steps: [...p.steps, ''] }))}>
                  Add a step
                </Button>
              </div>
            </div>
            <label className={f.field}>
              <span className="label-sm text-secondary">Note to the student (optional)</span>
              <TextArea aria-label="Note to the student" className={f.textarea} value={note} onChange={(e) => setNote(e.target.value)} placeholder={`From ${MENTOR}`} />
            </label>
          </>
        )}
      </div>
    </Dialog>
  );
}

/** Log one session: kind, who attended (one or more mentees), notes and the next step. Each attendee gets the session. */
export function LogSessionDialog({ open, onClose, preset, onLogged }: { open: boolean; onClose: () => void; preset?: string; onLogged: (msg: string) => void }) {
  const [kind, setKind] = useState<Session['kind']>('Mentoring');
  const [who, setWho] = useState<string[]>(preset ? [preset] : []);
  const [note, setNote] = useState('');
  const [next, setNext] = useState('');
  useEffect(() => {
    if (open) {
      setKind('Mentoring');
      setWho(preset ? [preset] : []);
      setNote('');
      setNext('');
    }
  }, [open, preset]);
  const save = () => {
    const text = [note.trim(), next.trim() ? `Next: ${next.trim()}` : ''].filter(Boolean).join(' · ');
    who.forEach((id) => logSession(id, kind, text));
    // The student's plan task follows KAI's attendance estimate, so the HOD and the student see the session count
    who.forEach((id) => trackPlan(id, 'faculty'));
    const names = COHORT.filter((m) => who.includes(m.id)).map((m) => m.name);
    onLogged(`${kind} session logged for ${names.join(', ')}. Your HOD sees it in recovery progress.`);
    onClose();
  };
  return (
    <Dialog
      open={open}
      onClose={onClose}
      width={600}
      title="Log a session"
      description={`Today · by ${MENTOR}`}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={save} disabled={!who.length}>
            Log session
          </Button>
        </>
      }
    >
      <div className={f.dialogBody}>
        <div className={f.field}>
          <span className="label-sm text-secondary">Session</span>
          <SegmentedControl<Session['kind']>
            label="Session type"
            value={kind}
            onChange={setKind}
            items={[
              { id: 'Mentoring', label: 'Mentoring' },
              { id: 'Remedial', label: 'Remedial' },
            ]}
          />
        </div>
        <div className={f.field}>
          <span className="label-sm text-secondary">Who attended</span>
          <div className={f.checks}>
            {COHORT.map((m) => (
              <label key={m.id} className={f.check}>
                <Checkbox aria-label={m.name} checked={who.includes(m.id)} onChange={() => setWho((w) => (w.includes(m.id) ? w.filter((x) => x !== m.id) : [...w, m.id]))} />
                <span className="body-sm text-primary">{m.name}</span>
              </label>
            ))}
          </div>
        </div>
        <label className={f.field}>
          <span className="label-sm text-secondary">Notes</span>
          <TextArea aria-label="Notes" className={f.textarea} value={note} onChange={(e) => setNote(e.target.value)} placeholder="What you covered and how it went" />
        </label>
        <label className={f.field}>
          <span className="label-sm text-secondary">Next step</span>
          <Input aria-label="Next step" value={next} onChange={(e) => setNext(e.target.value)} placeholder="For example: remedial session on Thursday at 14:00" />
        </label>
      </div>
    </Dialog>
  );
}

/** Split a logged note into notes and next step */
export const splitNote = (note?: string) => {
  if (!note) return { notes: '', next: '' };
  const i = note.indexOf('Next: ');
  return i < 0 ? { notes: note, next: '' } : { notes: note.slice(0, i).replace(/ · $/, ''), next: note.slice(i + 6) };
};

/* ── At-risk interventions (shared Students at risk store: the HOD, Dean and VC see every change) ── */
export type InterventionMode = 'start' | 'log' | 'resolve';
const MODE_TEXT: Record<InterventionMode, { title: string; cta: string; hint: string }> = {
  start: { title: 'Start the intervention', cta: 'Start', hint: 'What you agreed at the first meeting' },
  log: { title: 'Log progress', cta: 'Log', hint: 'What happened since the last note' },
  resolve: { title: 'Resolve', cta: 'Resolve', hint: 'The outcome: why the student is no longer at risk' },
};
/**
 * Start, log or resolve one at-risk mentee's intervention. Writes to the shared store (src/store/atRisk.ts): status and
 * owner history for the admin "Students at risk" page and the student's own support status. For a retention-journey
 * mentee, Start and Log also record a mentoring session (the HOD's recovery progress and the cockpit read it).
 */
export function InterventionDialog({ row, mode, onClose, onDone }: { row: RiskRow | null; mode: InterventionMode; onClose: () => void; onDone: (msg: string) => void }) {
  const [note, setNote] = useState('');
  useEffect(() => setNote(''), [row?.id, mode]);
  if (!row) return null;
  const m = MODE_TEXT[mode];
  const save = () => {
    if (mode === 'start') startIntervention(row.id, MENTOR, note, { session: 'Mentoring' });
    else if (mode === 'log') logIntervention(row.id, MENTOR, note, { session: row.journey ? 'Mentoring' : undefined });
    else resolveIntervention(row.id, MENTOR, note);
    onDone(mode === 'resolve' ? `${row.name} resolved. Your HOD and the Dean see it on Students at risk.` : mode === 'start' ? `Intervention for ${row.name} started.` : `Progress logged for ${row.name}.`);
    onClose();
  };
  return (
    <Dialog
      open
      onClose={onClose}
      title={`${m.title}: ${row.name}`}
      description={`${row.id} · ${row.reason}`}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={save} disabled={mode !== 'start' && !note.trim()}>
            {m.cta}
          </Button>
        </>
      }
    >
      <label className={f.field}>
        <span className="label-sm text-secondary">{m.hint}</span>
        <TextArea aria-label="Note" className={f.textarea} value={note} onChange={(e) => setNote(e.target.value)} />
      </label>
    </Dialog>
  );
}

/** The next intervention step for a mentee row */
export const nextStep = (r: RiskRow): InterventionMode | null => (r.status === 'Resolved' ? null : r.status === 'In progress' ? 'resolve' : 'start');
export const statusTone = (x: RiskRow['status']) => (x === 'Resolved' ? 'success' : x === 'In progress' ? 'info' : x === 'Assigned' ? 'neutral' : 'warning');
