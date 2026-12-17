import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Card } from '@/components/composites';
import { SelectField, Toast } from '@/components/controls';
import { Icon } from '@/components/Icon';
import { Badge, type BadgeTone } from '@/components/primitives';
import { DEPTS, LINES, type AlertKind, type SpendAlert } from '@/data/admin/budget.sample';
import { useAdminRole } from '@/screens/admin/adminRole';
import { setAlert, useBudget, type AlertState } from './budgetStore';
import { amt, scopedAlerts } from './budgetKit';
import s from './budget.module.css';

/**
 * KAI spend alerts (Actuals): payments in the ERP that look wrong: the same invoice paid twice, one purchase split to stay
 * under the ₹5 lakh approval limit, a price well above what another department paid, a payment with no purchase order.
 * Finance (and the Chairman) hold the payment, ask the HOD or clear it; the HOD answers for their own department;
 * the Dean and VC ask. SAMPLE alerts; each one's payments are in the line item's transactions.
 */
const KIND_TONE: Record<AlertKind, BadgeTone> = { 'Possible duplicate': 'danger', 'Split order': 'danger', 'Above usual price': 'warning', 'No purchase order': 'warning' };
const REPLIES = ['It is correct: I will send the papers', 'It is a mistake: please recover it', 'I need a few days to check'];

export function SpendAlerts() {
  const role = useAdminRole();
  const st = useBudget();
  const [params, setParams] = useSearchParams();
  const [replying, setReplying] = useState<string | null>(null);
  const [reply, setReply] = useState(REPLIES[0]);
  const [toast, setToast] = useState<string | null>(null);
  const alerts = scopedAlerts(role.key);
  const pays = role.key === 'finance' || role.key === 'super';
  const hod = role.key === 'dept';
  const me = `${role.name}, ${role.level}`;
  const open = alerts.filter((a) => !st.alerts[a.id] || st.alerts[a.id].state === 'asked' || st.alerts[a.id].state === 'replied');
  const atRisk = open.reduce((n, a) => n + a.atRisk, 0);

  const done = (a: SpendAlert, next: AlertState['state'], msg: string, text?: string) => {
    setAlert(a.id, { state: next, who: me, at: Date.now(), text });
    setReplying(null);
    setToast(msg);
  };
  const see = (a: SpendAlert) => {
    const n = new URLSearchParams(params);
    n.set('line', LINES.find((l) => l.key === a.lineKey)!.name);
    n.set('flag', a.id);
    setParams(n);
  };
  const stateText = (x: AlertState) =>
    x.state === 'held' ? `Payment held by ${x.who}` : x.state === 'cleared' ? `Checked and cleared by ${x.who}` : x.state === 'asked' ? `${x.who} asked the HOD to explain` : `HOD replied: ${x.text}`;

  const actions = (a: SpendAlert) => {
    const cur = st.alerts[a.id];
    if (hod) {
      if (cur?.state === 'replied') return null;
      if (replying === a.id)
        return (
          <span className={s.actRow}>
            <SelectField size="sm" label="Your answer" value={reply} onChange={setReply} options={REPLIES.map((r) => ({ value: r, label: r }))} />
            <Button size="sm" variant="primary" icon="send" onClick={() => done(a, 'replied', 'Your answer is with Finance.', reply)}>
              Send to Finance
            </Button>
          </span>
        );
      return (
        <Button size="sm" variant="primary" onClick={() => setReplying(a.id)}>
          Answer Finance
        </Button>
      );
    }
    if (pays) {
      if (cur && cur.state !== 'asked' && cur.state !== 'replied') return null;
      return (
        <span className={s.actRow}>
          <Button size="sm" variant="primary" icon="pause" onClick={() => done(a, 'held', `Payment held. ${a.payments.map((p) => p.voucher).join(', ')} won’t be paid until it’s cleared.`)}>
            Hold payment
          </Button>
          {!cur && (
            <Button size="sm" variant="secondary" onClick={() => done(a, 'asked', `Asked the HOD of ${DEPTS.find((d) => d.id === a.deptId)!.name} to explain.`)}>
              Ask the HOD
            </Button>
          )}
          <Button size="sm" variant="secondary" onClick={() => done(a, 'cleared', 'Marked as checked. KAI won’t flag it again.')}>
            It’s fine
          </Button>
        </span>
      );
    }
    if (cur) return null;
    return (
      <Button size="sm" variant="secondary" onClick={() => done(a, 'asked', `Asked the HOD of ${DEPTS.find((d) => d.id === a.deptId)!.name} to explain. Finance can see it too.`)}>
        Ask the HOD
      </Button>
    );
  };

  return (
    <Card>
      <div className={s.alertHead}>
        <span className={s.alertIcon} aria-hidden>
          <Icon name="sparkles" size={16} />
        </span>
        <div>
          <h2 className="heading-sm">KAI spend alerts</h2>
          <p className="body-sm text-secondary">KAI checks every payment in Tally, Oracle and Business Central for duplicates, split orders, unusual prices and missing purchase orders.</p>
        </div>
        <span className="label-md">{open.length ? `${open.length} to check · ${amt(atRisk)} at risk` : alerts.length ? 'All checked' : 'Nothing unusual'}</span>
      </div>
      {alerts.length === 0 ? (
        <p className="body-sm text-secondary">KAI found nothing unusual in your payments this year.</p>
      ) : (
        <ul className={s.alertList}>
          {alerts.map((a) => {
            const cur = st.alerts[a.id];
            const l = LINES.find((x) => x.key === a.lineKey)!;
            const d = DEPTS.find((x) => x.id === a.deptId)!;
            const closed = cur && (cur.state === 'held' || cur.state === 'cleared');
            return (
              <li key={a.id} className={`${s.alertRow} ${closed ? s.alertDone : ''}`}>
                <div className={s.alertMain}>
                  <span className={s.alertTop}>
                    <Badge tone={KIND_TONE[a.kind]}>{a.kind}</Badge>
                    <span className="label-md">{a.title}</span>
                  </span>
                  <span className="body-sm text-secondary">{a.why}</span>
                  <span className="body-xs text-tertiary">
                    {l.name} · {d.name} · {a.payments.map((p) => p.voucher).join(', ')} · {amt(a.atRisk)} at risk
                  </span>
                  {cur && (
                    <span className={`body-sm ${s.alertState}`}>
                      <Icon name={cur.state === 'held' ? 'pause' : cur.state === 'cleared' ? 'check' : 'message'} size={14} /> {stateText(cur)}
                      {(pays || (hod && cur.state === 'replied') || cur.who === me) && (
                        <button type="button" className={s.linkText} onClick={() => setAlert(a.id, null)}>
                          Undo
                        </button>
                      )}
                    </span>
                  )}
                </div>
                <div className={s.alertActs}>
                  {actions(a)}
                  <button type="button" className={`${s.linkText} label-sm`} onClick={() => see(a)}>
                    See the payments
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {toast && <Toast message={toast} tone="success" onClose={() => setToast(null)} />}
    </Card>
  );
}
