import { useState } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { Card, CardHeader } from '@/components/composites';
import { Dialog, SelectField, TextArea } from '@/components/controls';
import { TIER_BANDS, cycleConsents, cycleWithdrawReasons, cycles, tierPolicy, type Cycle } from '@/data/student/placements.sample';
import { acceptedTier, appDrive, placementStore, usePlacements } from './store';
import { CheckRow, SuccessBlock, TierBadge, cx } from './parts';
import type { Notify } from './StudentPlacements';
import s from './placements.module.css';

/** Cycles (Ken42): per-cycle registration, opt in with consents, withdraw with a reason (needs approval), tier policy. */
export function Cycles({ notify }: { notify: Notify }) {
  const st = usePlacements();
  const [optIn, setOptIn] = useState<Cycle | null>(null);
  const [withdraw, setWithdraw] = useState<Cycle | null>(null);
  const accTier = acceptedTier(st);

  return (
    <div className={s.columns}>
      <section aria-labelledby="pl-cyc" className={s.left}>
        <div className={s.stack4}>
          <h2 id="pl-cyc" className="heading-sm text-primary">
            Available cycles
          </h2>
        </div>
        {cycles.map((c) => {
          const reg = st.cycles[c.id];
          const apps = st.apps.filter((a) => appDrive(a).cycle === c.id);
          const offers = st.offers.filter((o) => o.state === 'accepted' || o.state === 'pending').filter((o) => apps.some((a) => a.id === o.appId));
          const top = offers.reduce<null | (typeof offers)[number]>((m, o) => (!m || o.ctc > m.ctc ? o : m), null);
          return (
            <article key={c.id} className={s.cycle} aria-labelledby={`cy-${c.id}`}>
              <div className={s.rowBetween}>
                <div className={s.stack4}>
                  <div className={s.row}>
                    <h3 id={`cy-${c.id}`} className="heading-sm text-primary">
                      {c.name}
                    </h3>
                    <Badge tone={reg.registered ? 'success' : 'neutral'}>{reg.registered ? 'Registered' : 'Not registered'}</Badge>
                    {reg.withdraw && <Badge tone="warning">Withdrawal pending</Badge>}
                  </div>
                  <p className="body-xs text-tertiary">
                    {c.kind} · {c.dates} · {c.window}
                  </p>
                </div>
                {reg.registered ? (
                  <Button size="sm" disabled={!!reg.withdraw} onClick={() => setWithdraw(c)}>
                    {reg.withdraw ? 'Withdrawal requested' : 'Withdraw'}
                  </Button>
                ) : (
                  <Button size="sm" icon="plus" onClick={() => (c.id === 'main' ? placementStore.reopen() : setOptIn(c))}>
                    Opt in
                  </Button>
                )}
              </div>
              <dl className={s.cycleStats}>
                <div>
                  <dt className="caption-overline text-tertiary">Profile</dt>
                  <dd className="label-md text-primary">{c.profile}%</dd>
                </div>
                <div>
                  <dt className="caption-overline text-tertiary">Applications</dt>
                  <dd className="label-md text-primary">{apps.length}</dd>
                </div>
                <div>
                  <dt className="caption-overline text-tertiary">Highest tier</dt>
                  <dd className="label-md text-primary">{top ? <TierBadge tier={top.tier} /> : 'None'}</dd>
                </div>
                <div>
                  <dt className="caption-overline text-tertiary">Registered</dt>
                  <dd className="label-md text-primary">{reg.registeredOn ?? '—'}</dd>
                </div>
              </dl>
              {reg.withdraw && (
                <p className="body-xs text-warning">
                  Requested {reg.withdraw.on} · “{reg.withdraw.reason}” · the placement office reviews it within 2 working days. You stay registered until then.
                </p>
              )}
            </article>
          );
        })}
      </section>

      <div className={s.right}>
        <Card aria-labelledby="pl-tier">
          <CardHeader id="pl-tier" title="Why this matters" />
          <p className="body-sm text-secondary">Offers are tiered by CTC.</p>
          <div>
            {tierPolicy.map((p) => (
              <div key={p.tier} className={cx(s.tierRule, accTier === p.tier && s.tierRuleNow)}>
                <TierBadge tier={p.tier} />
                <p className="body-sm text-primary">
                  {p.rule} <span className="text-tertiary">({TIER_BANDS[p.tier]})</span>
                </p>
              </div>
            ))}
          </div>
          <p className="body-xs text-secondary">
            <Icon name="info" size={12} /> {accTier ? `You accepted a ${accTier} offer, so its rule now applies to you.` : 'You haven’t accepted an offer, so every tier is open to you.'}
          </p>
        </Card>
      </div>

      {optIn && <CycleOptIn key={optIn.id} cycle={optIn} onClose={() => setOptIn(null)} onDone={() => notify(`Registered for ${optIn.name}`)} />}
      {withdraw && <CycleWithdraw key={withdraw.id} cycle={withdraw} onClose={() => setWithdraw(null)} onDone={() => notify(`Withdrawal request sent for ${withdraw.name}`)} />}
    </div>
  );
}

function CycleOptIn({ cycle, onClose, onDone }: { cycle: Cycle; onClose: () => void; onDone: () => void }) {
  const [checks, setChecks] = useState(cycleConsents.map(() => false));
  const [done, setDone] = useState(false);
  return (
    <Dialog
      open
      onClose={onClose}
      width={520}
      title={done ? `Registered for ${cycle.name}` : `Opt in: ${cycle.name}`}
      description={done ? undefined : 'Confirm your consent.'}
      footer={
        done ? (
          <Button variant="primary" onClick={onClose}>
            Done
          </Button>
        ) : (
          <>
            <Button onClick={onClose}>Cancel</Button>
            <Button
              variant="primary"
              disabled={!checks.every(Boolean)}
              onClick={() => {
                placementStore.optInCycle(cycle.id);
                setDone(true);
                onDone();
              }}
            >
              Confirm opt-in
            </Button>
          </>
        )
      }
    >
      {done ? (
        <SuccessBlock title="You’re in">
          <p className="body-sm text-secondary">The placement office was notified.</p>
        </SuccessBlock>
      ) : (
        cycleConsents.map((c, i) => (
          <CheckRow key={c} label={c} checked={checks[i]} onChange={(v) => setChecks((x) => x.map((y, j) => (j === i ? v : y)))}>
            {c}
          </CheckRow>
        ))
      )}
    </Dialog>
  );
}

function CycleWithdraw({ cycle, onClose, onDone }: { cycle: Cycle; onClose: () => void; onDone: () => void }) {
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [done, setDone] = useState(false);
  return (
    <Dialog
      open
      onClose={onClose}
      width={520}
      title={done ? 'Withdrawal requested' : `Withdraw from ${cycle.name}?`}
      description={done ? undefined : 'Needs the placement office’s approval.'}
      footer={
        done ? (
          <Button variant="primary" onClick={onClose}>
            Done
          </Button>
        ) : (
          <>
            <Button onClick={onClose}>Cancel</Button>
            <Button
              variant="danger"
              disabled={!reason || (reason === 'Something else' && !note.trim())}
              onClick={() => {
                placementStore.requestCycleWithdraw(cycle.id, note.trim() || reason);
                setDone(true);
                onDone();
              }}
            >
              Request withdrawal
            </Button>
          </>
        )
      }
    >
      {done ? (
        <SuccessBlock title="Sent to the placement office">
          <p className="body-sm text-secondary">Reviewed within 2 working days.</p>
        </SuccessBlock>
      ) : (
        <>
          <label className={s.field}>
            <span className="label-md text-primary">Reason (required)</span>
            <SelectField label="Reason for withdrawing" value={reason} onChange={setReason}>
              <option value="" disabled>
                Choose a reason
              </option>
              {cycleWithdrawReasons.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </SelectField>
          </label>
          <label className={s.field}>
            <span className="label-md text-primary">Details {reason === 'Something else' ? '(required)' : '(optional)'}</span>
            <TextArea aria-label="Withdrawal details" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
        </>
      )}
    </Dialog>
  );
}
