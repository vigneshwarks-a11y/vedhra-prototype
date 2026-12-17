import { useEffect, useState } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Alert } from '@/components/composites';
import { SelectField, TextArea } from '@/components/controls';
import { InlinePanel } from '@/components/InlinePanel';
import { CHOICE_DEADLINE, optInChecks, optInPolicy, optOutReasons, profile } from '@/data/student/placements.sample';
import { CheckRow, cx } from './parts';
import s from './placements.module.css';

/** Opt in: Step 1 policy acknowledgement (5 commitments + 3 required confirmations) → Step 2 final confirm. */
export function OptInDialog({ open, onClose, onConfirm }: { open: boolean; onClose: () => void; onConfirm: () => void }) {
  const [step, setStep] = useState<1 | 2>(1);
  const [checks, setChecks] = useState<Record<string, boolean>>({});
  useEffect(() => {
    if (open) {
      setStep(1);
      setChecks({});
    }
  }, [open]);
  const all = optInChecks.every((c) => checks[c.id]);

  return (
    <InlinePanel
      open={open}
      onClose={onClose}
      width={step === 1 ? 880 : 520}
      title={
        <span className={s.stack4}>
          <span className="caption-overline text-brand">
            Step {step} of 2 · {step === 1 ? 'Policy acknowledgement' : 'Confirm'}
          </span>
          <span>{step === 1 ? 'Before you opt in' : 'Confirm your opt-in'}</span>
        </span>
      }
      description="2026–27 Campus placements · Dec 2026 to Apr 2027"
      footer={
        step === 1 ? (
          <>
            <Button onClick={onClose}>Cancel</Button>
            <Button variant="primary" disabled={!all} onClick={() => setStep(2)}>
              Review and confirm
            </Button>
          </>
        ) : (
          <>
            <Button onClick={() => setStep(1)}>Back</Button>
            <Button variant="primary" icon="check" onClick={onConfirm}>
              Yes, confirm my opt-in
            </Button>
          </>
        )
      }
    >
      {step === 1 ? (
        <div className={s.dialogSplit}>
          <div className={s.stack}>
            <Alert tone="warning" title="This is a formal participation decision">
              Opting in is recorded as an acknowledgement under the university’s placement regulations. It isn’t an employment contract, but the commitments below apply for this cycle.
            </Alert>
            <p className="label-md text-primary">By opting in, you agree to:</p>
            <ul className={cx('body-sm text-secondary', s.policyList)}>
              {optInPolicy.map((p) => (
                <li key={p}>
                  <Icon name="check" size={14} />
                  <span>{p}</span>
                </li>
              ))}
            </ul>
          </div>
          <fieldset className={s.stack} style={{ border: 0, margin: 0, padding: 0 }}>
            <legend className="caption-overline text-tertiary" style={{ marginBottom: 8 }}>
              Required confirmations
            </legend>
            {optInChecks.map((c) => (
              <CheckRow key={c.id} label={c.label} checked={!!checks[c.id]} onChange={(v) => setChecks((x) => ({ ...x, [c.id]: v }))}>
                {c.label}
              </CheckRow>
            ))}
            <p className="body-xs text-tertiary">{optInChecks.filter((c) => checks[c.id]).length} of 3 confirmed</p>
          </fieldset>
        </div>
      ) : (
        <div className={s.stack}>
          <dl className={s.kvList}>
            <div className={s.kv}>
              <dt className="body-sm text-secondary">Cycle</dt>
              <dd className="body-sm text-primary">2026–27 Campus placements</dd>
            </div>
            <div className={s.kv}>
              <dt className="body-sm text-secondary">Student</dt>
              <dd className="body-sm text-primary">
                {profile.name} · {profile.programme} · Sem {profile.semester}
              </dd>
            </div>
            <div className={s.kv}>
              <dt className="body-sm text-secondary">Recruiters can see</dt>
              <dd className="body-sm text-primary">Profile and the résumé you attach to each application</dd>
            </div>
            <div className={s.kv}>
              <dt className="body-sm text-secondary">You can change this until</dt>
              <dd className="body-sm text-primary">{CHOICE_DEADLINE}</dd>
            </div>
          </dl>
          <p className="body-sm text-secondary">Eligible drives open once you confirm.</p>
        </div>
      )}
    </InlinePanel>
  );
}

/** Opt out: reason + confirm checkbox → Submit. */
export function OptOutDialog({ open, onClose, onConfirm, initialReason }: { open: boolean; onClose: () => void; onConfirm: (reason: string) => void; initialReason?: string | null }) {
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [sure, setSure] = useState(false);
  useEffect(() => {
    if (open) {
      setReason(initialReason ?? '');
      setNote('');
      setSure(false);
    }
  }, [open, initialReason]);
  return (
    <InlinePanel
      open={open}
      onClose={onClose}
      width={520}
      title="Opt out of 2026–27 Campus placements"
      description={`You can change this until ${CHOICE_DEADLINE}. The placement office uses your reason only to plan support.`}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" disabled={!reason || !sure} onClick={() => onConfirm(reason)}>
            Submit: opt out
          </Button>
        </>
      }
    >
      <label className={s.field}>
        <span className="label-md text-primary">Reason</span>
        <SelectField label="Reason for opting out" value={reason} onChange={setReason}>
          <option value="" disabled>
            Choose a reason
          </option>
          {optOutReasons.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </SelectField>
      </label>
      <label className={s.field}>
        <span className="label-md text-primary">Anything the placement office should know? (optional)</span>
        <TextArea aria-label="Note for the placement office" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Applying for an MS in Fall 2028" />
      </label>
      <CheckRow label="I confirm I don’t want to take part in this placement cycle." checked={sure} onChange={setSure}>
        I confirm I don’t want to take part in this placement cycle.
      </CheckRow>
    </InlinePanel>
  );
}
