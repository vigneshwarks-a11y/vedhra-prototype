import { useCallback, useState, type ReactNode } from 'react';
import { Dialog, RadioGroup, TextArea, Toast } from '@/components/controls';
import { Button } from '@/components/Button';
import { useAdminRole } from '@/screens/admin/adminRole';
import { Badge, type BadgeTone } from '@/components/primitives';
import { APP_STATUS, COACH_BELOW, FINAL_YEAR, PLACEMENT_GOAL, READY, bandOf, reportUp, totals, usePlacement, type AppStatus, type DriveStatus, DRIVE_STATUS } from '@/data/shared/placement';
import s from './placement.module.css';

export const nf = (n: number) => Math.round(n).toLocaleString('en-IN');
export const bandTone = (r: number): BadgeTone => (r >= READY ? 'success' : r >= COACH_BELOW ? 'warning' : 'danger');
export const ReadinessChip = ({ r }: { r: number }) => (
  <Badge tone={bandTone(r)}>
    {r} · {bandOf(r)}
  </Badge>
);
const APP_TONE: Record<AppStatus, BadgeTone> = { applied: 'neutral', shortlisted: 'info', interview: 'info', offer: 'success', 'not-selected': 'danger' };
export const AppChip = ({ st }: { st: AppStatus }) => <Badge tone={APP_TONE[st]}>{APP_STATUS[st]}</Badge>;
const DRIVE_TONE: Record<DriveStatus, BadgeTone> = { completed: 'neutral', confirmed: 'success', 'in-talks': 'warning' };
export const DriveChip = ({ st }: { st: DriveStatus }) => <Badge tone={DRIVE_TONE[st]}>{DRIVE_STATUS[st]}</Badge>;

/** Placed share against the 90% goal */
export function GoalBar({ pct, label }: { pct: number; label: string }) {
  return (
    <div className={s.bar} role="img" aria-label={`${label}: ${pct}% against ${PLACEMENT_GOAL}%`}>
      <span className={s.barFill} style={{ width: `${Math.min(100, pct)}%` }} />
      <span className={s.barGoal} style={{ left: `${PLACEMENT_GOAL}%` }} />
    </div>
  );
}

/** One card: title, one-line context, status chip, origin chip, one primary action, at most one secondary */
export function PCard({ title, context, status, origin, children, body }: { title: string; context: ReactNode; status?: ReactNode; origin?: string; children?: ReactNode; body?: ReactNode }) {
  return (
    <article className={s.card} aria-label={title}>
      <div className={s.chips}>
        {status}
        {origin && <span className="body-xs text-tertiary">{origin}</span>}
      </div>
      <h3 className="label-lg text-primary">{title}</h3>
      <p className="body-sm text-secondary">{context}</p>
      {body}
      {children && <div className={s.acts}>{children}</div>}
    </article>
  );
}

/** A toast for a screen: [element, show] */
export function useToast(): [ReactNode, (msg: string) => void] {
  const [msg, setMsg] = useState('');
  const close = useCallback(() => setMsg(''), []);
  return [msg ? <Toast message={msg} onClose={close} tone="success" /> : null, setMsg];
}

/** Report placement progress up (VC or Chairman): moves the goal's metric in Decisions in motion and sends a note */
export function ReportDialog({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: (m: string) => void }) {
  const role = useAdminRole();
  const st = usePlacement();
  const [to, setTo] = useState<'vc' | 'super'>('vc');
  const [note, setNote] = useState('');
  const tot = totals(st);
  const draft = `${tot.pct}% of final-year students placed (${tot.placed} of ${FINAL_YEAR}) against ${PLACEMENT_GOAL}%. ${Object.keys(st.coached).length} students are being coached; ${tot.need} more placements are needed.`;
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Report placement progress"
      description="Moves the placement goal’s outcome in the Chairman’s Decisions in motion and sends this summary for review."
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            icon="send"
            onClick={() => {
              reportUp(role.key, to, note || draft);
              setNote('');
              onDone(`Sent to ${to === 'vc' ? 'the Vice-Chancellor' : 'the Chairman'}: it is in their Decisions and the cockpit shows ${tot.pct}%.`);
            }}
          >
            Send report
          </Button>
        </>
      }
    >
      <div className={s.stack}>
        <RadioGroup
          label="Send to"
          value={to}
          onChange={setTo}
          options={[
            { value: 'vc', label: 'Prof. Anil Deshpande, Vice-Chancellor' },
            { value: 'super', label: 'Dr. Raghav Menon, Chairman' },
          ]}
        />
        <p className="body-sm text-secondary">KAI draft</p>
        <TextArea aria-label="Report note" value={note || draft} onChange={(e) => setNote(e.target.value)} />
      </div>
    </Dialog>
  );
}
