import { useCallback, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { Card, StatStrip } from '@/components/composites';
import { InfoTip, KaiPromptBar, PageHeader, Stepper, Tabs, Toast } from '@/components/controls';
import { KaiTaskPanel } from '@/components/kai/KaiTaskPanel';
import { useKai, useKaiLauncher } from '@/layout/KaiContext';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { FEES, feeItems, inr, methodLabel, type PayMethod } from '@/data/student/fees.sample';
import { FeeHistory } from './FeeHistory';
import { askInstalment, feeDecision } from '@/data/shared/learning/actions';
import { useAssignments } from '@/screens/admin/assign/assignStore';
import s from './fees.module.css';

type Step = 'review' | 'method' | 'pay' | 'done';
const STEPS: Step[] = ['review', 'method', 'pay', 'done'];
const STEP_LABELS = ['Review dues', 'Payment method', 'Pay securely', 'Confirmation'];
const CRUMB: Record<Step, string> = { review: 'Fee Payment', method: 'Fee Payment / Pay', pay: 'Fee Payment / Pay securely', done: 'Fee Payment / Receipt' };

type Account = { paid: number; plan: boolean; last?: { amount: number; method: PayMethod; ref: string } };
/** Kept outside the component so the paid state survives leaving the page (sample session store). */
let store: Account = { paid: FEES.paid, plan: false };

const LAUNCHER = { context: 'About your fees', suggestions: ['What does the ₹34,200 include?', 'Am I eligible for a scholarship?'] as [string, string] };
const TASK_PROMPT = 'Request an instalment plan';

/** S19 Fee Payment (181:6563 · 181:6971 · 181:7315 · KAI task 191:13751). `?step=` picks the step. */
export function FeePayment() {
  const [params, setParams] = useSearchParams();
  const raw = params.get('step') as Step | null;
  const [acct, setAcctState] = useState<Account>(store);
  const setAcct = (a: Account) => {
    store = a;
    setAcctState(a);
  };
  const outstanding = FEES.net - acct.paid;
  // The instalment request goes to the Finance Head as a decision (shared work model); her answer shows here
  useAssignments();
  const inst = feeDecision();
  const instReply = inst?.decision ? inst.steps[inst.steps.length - 1] : undefined;
  const step: Step = raw && STEPS.includes(raw) ? (raw === 'done' && !acct.last ? 'review' : raw) : 'review';
  const view: 'pay' | 'history' = params.get('tab') === 'history' ? 'history' : 'pay';
  const go = (st: Step) => setParams(st === 'review' ? {} : { step: st });
  usePageBreadcrumb(CRUMB[step]);
  useKaiLauncher(LAUNCHER);
  const { ask } = useKai();

  const [amount, setAmount] = useState<'full' | 'instalment'>('full');
  const [method, setMethod] = useState<PayMethod>('upi');
  // ?task=instalments (e.g. from the mobile Fees screen) opens the S19.3 task
  const [task, setTask] = useState(() => params.get('task') === 'instalments');
  const [toast, setToast] = useState<string | null>(null);
  const closeToast = useCallback(() => setToast(null), []);

  const payNow = acct.plan || amount === 'instalment' ? Math.min(FEES.instalment, outstanding) : outstanding;
  const onAsk = (q: string) => (q === TASK_PROMPT ? setTask(true) : ask(q));

  const confirmBank = () => {
    const paid = acct.paid + payNow;
    setAcct({ paid, plan: acct.plan || amount === 'instalment', last: { amount: payNow, method, ref: 'KEN-FEE-88213' } });
    go('done');
    setToast(`${inr(payNow)} paid. Receipt sent to ${FEES.email}`);
  };

  const confirmPlan = () => {
    setTask(false);
    if (!inst) askInstalment('Two instalments: half now and half by 15 Jan.', outstanding);
    setAcct({ ...acct, plan: true });
    setAmount('instalment');
    setToast('Instalment request sent to Ms. Priya Nair, Finance Head. Her decision shows here.');
    go('pay');
  };

  const last = acct.last;
  const subtitle =
    outstanding <= 0
      ? `Autumn 2026 · ${inr(acct.paid)} paid · nothing outstanding`
      : `Autumn 2026 · ${inr(acct.paid)} paid · ${inr(outstanding)} outstanding · due ${acct.plan && acct.paid > FEES.paid ? FEES.secondDue : FEES.dueDate}`;

  return (
    <div className={s.page}>
      <PageHeader
        title="Fee Payment"
        subtitle={subtitle}
        actions={
          <>
            <Button icon="download" onClick={() => setToast('Statement downloaded · Autumn 2026')}>
              Download statement
            </Button>
          </>
        }
      />
      <Tabs<'pay' | 'history'>
        label="Fee Payment sections"
        value={view}
        onChange={(v) => setParams(v === 'history' ? { tab: 'history' } : {})}
        items={[
          { id: 'pay', label: 'Pay fees' },
          { id: 'history', label: 'Payment history' },
        ]}
      />
      <KaiPromptBar topic="fees" onAsk={onAsk} prompts={['What does the ₹34,200 include?', 'Am I eligible for a scholarship?', { label: TASK_PROMPT, kind: 'draft' }]} />
      {view === 'history' ? (
        <FeeHistory paidNow={last ? { amount: last.amount, method: methodLabel[last.method] } : null} onToast={setToast} onAsk={onAsk} />
      ) : (
        <>
          <StatStrip
            label="Fee account"
            variant="compact"
            stats={[
              outstanding <= 0
                ? { label: 'Outstanding', value: inr(0), meta: 'fully paid', tone: 'success' }
                : { label: 'Outstanding', value: inr(outstanding), meta: acct.paid > FEES.paid ? `due ${FEES.secondDue} · no late fee` : `due 15 Dec · ${FEES.daysLeft} days left`, tone: 'warning' },
              { label: 'Paid this term', value: inr(acct.paid), meta: `of ${inr(FEES.net)} after aid` },
              { label: 'Financial aid', value: inr(FEES.aid), meta: 'applied automatically', tone: 'success' },
              last ? { label: 'Last payment', value: '2 Dec', meta: `${methodLabel[last.method]} · ${inr(last.amount)}` } : { label: 'Last payment', value: '18 Aug', meta: 'UPI · ₹24,000' },
            ]}
          />

          <div className={s.columns}>
            <Card className={s.main} aria-labelledby="fee-settle">
              <h2 id="fee-settle" className="heading-sm text-primary">
                Settle your term fees
              </h2>
              <Stepper steps={STEP_LABELS} current={STEPS.indexOf(step)} />

              {step === 'review' && (
                <>
                  <table className={s.table}>
                    <thead>
                      <tr className="caption-overline text-tertiary">
                        <th>Fee item</th>
                        <th className={s.num}>Amount</th>
                        <th className={s.num}>Paid</th>
                      </tr>
                    </thead>
                    <tbody>
                      {feeItems.map((f) => (
                        <tr key={f.name}>
                          <td>
                            <span className={s.cell}>
                              <span className="label-md text-primary">{f.name}</span>
                              <span className="body-xs text-tertiary">{f.meta}</span>
                            </span>
                          </td>
                          <td className={`body-sm tabular ${s.num}`}>{inr(f.amount)}</td>
                          <td className={`body-sm tabular ${s.num}`}>{inr(f.paid)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <dl className={`body-sm ${s.sum}`}>
                    <div>
                      <dt>Term fees</dt>
                      <dd>{inr(FEES.total)}</dd>
                    </div>
                    <div>
                      <dt>Financial aid</dt>
                      <dd className="text-success">− {inr(FEES.aid)}</dd>
                    </div>
                    <div>
                      <dt>Total for Autumn 2026</dt>
                      <dd>{inr(FEES.net)}</dd>
                    </div>
                    <div>
                      <dt>Already paid</dt>
                      <dd>− {inr(acct.paid)}</dd>
                    </div>
                    <div className={s.sumTotal}>
                      <dt className="label-md text-primary">Amount to pay now</dt>
                      <dd className="numeric-md text-primary">{inr(Math.max(outstanding, 0))}</dd>
                    </div>
                  </dl>
                  <div className={s.actions}>
                    {outstanding > 0 ? (
                      <Button variant="primary" icon="arrow-right" onClick={() => go('method')}>
                        Continue to payment
                      </Button>
                    ) : (
                      <Button icon="home" to="/student">
                        Back to Home
                      </Button>
                    )}
                  </div>
                </>
              )}

              {step === 'method' && outstanding > 0 && (
                <>
                  <fieldset className={s.fieldset}>
                    <legend className="label-md text-primary">How much do you want to pay?</legend>
                    {acct.plan ? (
                      <label className={`${s.option} ${s.optionOn}`}>
                        <input type="radio" checked readOnly />
                        <span className={s.optText}>
                          <span className="label-md text-primary">Instalment · {inr(payNow)}</span>
                          <span className="body-xs text-secondary">{acct.paid > FEES.paid ? 'Clears your balance' : `Second ${inr(FEES.instalment)} due ${FEES.secondDue}`}</span>
                        </span>
                      </label>
                    ) : (
                      <>
                        <label className={`${s.option} ${amount === 'full' ? s.optionOn : ''}`}>
                          <input type="radio" name="amt" checked={amount === 'full'} onChange={() => setAmount('full')} />
                          <span className={s.optText}>
                            <span className="label-md text-primary">Full amount · {inr(outstanding)}</span>
                            <span className="body-xs text-secondary">Clears your balance</span>
                          </span>
                        </label>
                        <label className={`${s.option} ${amount === 'instalment' ? s.optionOn : ''}`}>
                          <input type="radio" name="amt" checked={amount === 'instalment'} onChange={() => setAmount('instalment')} />
                          <span className={s.optText}>
                            <span className="label-md text-primary">First instalment · {inr(FEES.instalment)}</span>
                            <span className="body-xs text-secondary">Second {inr(FEES.instalment)} due 15 Jan</span>
                          </span>
                          <Badge tone="ai">Suggested by KAI</Badge>
                        </label>
                      </>
                    )}
                  </fieldset>
                  <div className={s.fieldset}>
                    <p className="label-md text-primary" id="pay-method">
                      Payment method
                    </p>
                    <div className={s.methods} role="radiogroup" aria-labelledby="pay-method">
                      {(Object.keys(methodLabel) as PayMethod[]).map((m) => (
                        <button key={m} type="button" role="radio" aria-checked={method === m} className={`label-md ${s.method} ${method === m ? s.methodOn : ''}`} onClick={() => setMethod(m)}>
                          <Icon name={m === 'upi' ? 'wallet' : m === 'card' ? 'card' : 'bank'} size={16} />
                          {methodLabel[m]}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className={s.actionsSplit}>
                    <InfoTip>You’ll pay on the bank’s secure page. Vedhra never stores card details.</InfoTip>
                    <Button onClick={() => go('review')}>Back</Button>
                    <Button variant="primary" icon="arrow-right" onClick={() => go('pay')}>
                      Pay {inr(payNow)}
                    </Button>
                  </div>
                </>
              )}

              {/* S19 step 3: hand-off to the bank. KAI never sees card numbers or UPI PINs. */}
              {step === 'pay' && outstanding > 0 && (
                <>
                  <div className={s.bank}>
                    <Icon name="shield" size={16} />
                    <p className="body-sm text-secondary">
                      Bank page <InfoTip>Sample bank page: in the live portal this opens your bank in a new window and returns here when the payment clears.</InfoTip>
                    </p>
                  </div>
                  <dl className={`body-sm ${s.sum}`}>
                    <div>
                      <dt>Paying</dt>
                      <dd>{inr(payNow)}</dd>
                    </div>
                    <div>
                      <dt>Method</dt>
                      <dd>{methodLabel[method]}</dd>
                    </div>
                    <div>
                      <dt>Bank asks for</dt>
                      <dd>{method === 'card' ? 'Card details and OTP' : method === 'upi' ? 'UPI PIN' : 'Net banking login'}</dd>
                    </div>
                  </dl>
                  <div className={s.actionsSplit}>
                    <InfoTip>Vedhra and KAI never see these details.</InfoTip>
                    <Button onClick={() => go('method')}>Back</Button>
                    <Button variant="primary" icon="lock" onClick={confirmBank}>
                      Confirm on bank page
                    </Button>
                  </div>
                </>
              )}

              {step === 'done' && last && (
                <>
                  <div className={s.success}>
                    <span className={s.successMark}>
                      <Icon name="check" size={24} strokeWidth={2} />
                    </span>
                    <p className="heading-lg text-primary">{inr(last.amount)} paid</p>
                    <p className="body-sm text-secondary">
                      2 Dec · {methodLabel[last.method]} · {last.ref}
                    </p>
                  </div>
                  <dl className={`body-sm ${s.sum}`}>
                    <div>
                      <dt>Autumn 2026 balance</dt>
                      <dd className={outstanding <= 0 ? 'text-success' : undefined}>{inr(Math.max(outstanding, 0))}</dd>
                    </div>
                    {outstanding > 0 && (
                      <div>
                        <dt>Next instalment</dt>
                        <dd>due {FEES.secondDue}</dd>
                      </div>
                    )}
                    <div>
                      <dt>Receipt sent to</dt>
                      <dd>{FEES.email}</dd>
                    </div>
                  </dl>
                  <div className={s.actionsLeft}>
                    <Button icon="download" onClick={() => setToast(`Receipt ${last.ref} downloaded`)}>
                      Download receipt
                    </Button>
                    <Button icon="home" to="/student">
                      Back to Home
                    </Button>
                  </div>
                </>
              )}
            </Card>

            <div className={s.side}>
              {inst && (
                <Card aria-labelledby="fee-inst">
                  <h2 id="fee-inst" className="heading-sm text-primary">
                    Instalment request{' '}
                    <Badge tone={inst.decision === 'approved' ? 'success' : inst.decision === 'returned' ? 'danger' : 'warning'}>
                      {inst.decision === 'approved' ? 'Approved' : inst.decision === 'returned' ? 'Not approved' : 'With Finance'}
                    </Badge>
                  </h2>
                  <p className="body-sm text-secondary">
                    {!inst.decision
                      ? `Sent to Ms. Priya Nair, Finance Head, on ${new Date(inst.steps[0].at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}. No late fee while she decides.`
                      : inst.decision === 'approved'
                        ? `Two instalments of ${inr(FEES.instalment)}: now and by ${FEES.secondDue}.${instReply?.note ? ` “${instReply.note}”` : ''}`
                        : `${instReply?.note ? `“${instReply.note}” ` : ''}Pay in full, or talk to the accounts office.`}
                  </p>
                </Card>
              )}
              {step === 'review' && (
                <>
                  {outstanding > 0 && !acct.plan && !inst && (
                    <div className={s.kaiCard}>
                      <Icon name="sparkles" size={14} />
                      <p className="body-sm text-primary">Split into 2 instalments</p>
                      <button type="button" className="label-sm text-link" onClick={() => setTask(true)}>
                        See options
                      </button>
                    </div>
                  )}
                  <Card aria-labelledby="fee-help">
                    <h2 id="fee-help" className="heading-sm text-primary">
                      Need a hand? <InfoTip>Finance office replies within 1 working day.</InfoTip>
                    </h2>
                    <div>
                      <Button size="sm" icon="message" onClick={() => ask('Can I get a payment plan for my Autumn 2026 fees?')}>
                        Ask about a payment plan
                      </Button>
                    </div>
                  </Card>
                </>
              )}
              {(step === 'method' || step === 'pay') && (
                <Card aria-labelledby="fee-sum">
                  <h2 id="fee-sum" className="heading-sm text-primary">
                    Summary
                  </h2>
                  <dl className={`body-sm ${s.kv}`}>
                    <div>
                      <dt>Term</dt>
                      <dd>Autumn 2026</dd>
                    </div>
                    <div>
                      <dt>Paying now</dt>
                      <dd>{inr(payNow)}</dd>
                    </div>
                    <div>
                      <dt>Balance after this</dt>
                      <dd className={outstanding - payNow <= 0 ? 'text-success' : undefined}>{inr(outstanding - payNow)}</dd>
                    </div>
                    <div>
                      <dt>Convenience fee</dt>
                      <dd>₹0 for {method === 'card' ? 'cards' : methodLabel[method]}</dd>
                    </div>
                  </dl>
                </Card>
              )}
              {step === 'done' && (
                <div className={s.kaiCard}>
                  <Icon name="sparkles" size={14} />
                  <p className="body-sm text-primary">{outstanding <= 0 ? 'Done. Fee reminder cleared.' : `Done. Reminder set for a week before ${FEES.secondDue}.`}</p>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      <KaiTaskPanel
        open={task}
        onClose={() => setTask(false)}
        context="Fee Payment · uses your fee account and finance policy"
        command="Split my fee into two instalments."
        steps={[{ text: 'Checked the policy: up to 2 instalments with no late fee if asked by 7 Dec' }, { text: 'You’re eligible: no dues from earlier terms' }, { text: 'Prepared the request for the Finance office' }]}
        resultTitle="Instalment plan · Autumn 2026"
        resultIcon="wallet"
        rows={[
          { label: 'Pay now', value: inr(FEES.instalment) },
          { label: 'Pay by 15 Jan 2027', value: inr(FEES.instalment) },
          { label: 'Late fee', value: 'None' },
          { label: 'Request to', value: 'Ms. Priya Nair, Finance Head' },
        ]}
        confirmLabel={`Send request and pay ${inr(FEES.instalment)}`}
        onConfirm={confirmPlan}
        editLabel="Pay in full"
        onEdit={() => {
          setTask(false);
          setAmount('full');
          go('method');
        }}
        footnote=""
      />
      {toast && <Toast tone="success" message={toast} onClose={closeToast} />}
    </div>
  );
}
