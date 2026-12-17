import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { InfoTip } from '@/components/InfoTip';
import { Badge } from '@/components/primitives';
import { TextArea, Toast } from '@/components/controls';
import t from '@/components/table.module.css';
import { useKaiLauncher } from '@/layout/KaiContext';
import { REQ_OWNER, REQ_STATUS, type HostelReq, type ReqType } from '@/data/student/hostel.ken.sample';
import { HostelTabs } from './HostelTabs';
import { hostelStore, useHostel } from './hostelStore';
import s from './hostel.module.css';

const LAUNCHER = { context: 'About hostel requests', suggestions: ['How long does a room change take?', 'Who fixes Wi-Fi in the hostel?'] as [string, string] };
const TYPES: ReqType[] = ['Room change', 'Maintenance', 'Mess', 'Other'];
const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

/** Ken42 Hostel › Requests: requests table with an inline "New request" form. Nothing is sent. */
export function HostelRequests() {
  useKaiLauncher(LAUNCHER);
  const { reqs } = useHostel();
  const [formOpen, setFormOpen] = useState(false);
  const [type, setType] = useState<ReqType>('Maintenance');
  const [detail, setDetail] = useState('');
  const [toast, setToast] = useState<{ message: string; undo?: () => void } | null>(null);

  const send = () => {
    const before = reqs;
    const id = `HSR-${20 + reqs.length - 2}`;
    const row: HostelReq = { id, type, detail: detail.trim(), status: 'waiting', withWhom: REQ_OWNER[type], raised: '2 Dec 2026' };
    hostelStore.set({ reqs: [row, ...reqs] });
    setFormOpen(false);
    setDetail('');
    setToast({ message: `${id} sent to ${REQ_OWNER[type].toLowerCase()}`, undo: () => hostelStore.set({ reqs: before }) });
  };

  return (
    <div className={s.page}>
      <HostelTabs
        tab="requests"
        actions={
          !formOpen && (
            <Button variant="primary" icon="plus" onClick={() => setFormOpen(true)}>
              New request
            </Button>
          )
        }
      />

      <div className={s.strip}>
        <Icon name="info" size={16} />
        <p className="body-sm text-secondary">
          Leaving the hostel? <Link to="/student/support/new">Raise a withdrawal in Get help</Link>
        </p>
        <InfoTip label="About hostel withdrawal" size={14}>
          Withdrawal closes your allotment and starts the deposit refund, so it goes through Get help to the hostel and finance offices.
        </InfoTip>
      </div>

      {formOpen && (
        <section className={s.card} aria-labelledby="hr-form">
          <h2 id="hr-form" className="heading-sm text-primary">
            New request
          </h2>
          <div className={s.form}>
            <div className={cx(s.field, s.full)}>
              <span className="label-sm text-secondary">What about</span>
              <div className={s.chips} role="radiogroup" aria-label="Request type">
                {TYPES.map((x) => (
                  <button key={x} type="button" role="radio" aria-checked={type === x} className={cx('label-md', s.chip, type === x && s.chipOn)} onClick={() => setType(x)}>
                    {x}
                  </button>
                ))}
              </div>
            </div>
            <label className={cx(s.field, s.full)}>
              <span className="label-sm text-secondary">Details</span>
              <TextArea aria-label="Details" rows={3} placeholder="e.g. Ceiling fan in C-214 grinds at high speed" value={detail} onChange={(e) => setDetail(e.target.value)} />
            </label>
          </div>
          <div className={s.formFoot}>
            <span className="body-xs text-tertiary">Goes to {REQ_OWNER[type].toLowerCase()}</span>
            <div className={s.formActions}>
              <Button onClick={() => setFormOpen(false)}>Cancel</Button>
              <Button variant="primary" icon="send" disabled={!detail.trim()} onClick={send}>
                Send request
              </Button>
            </div>
          </div>
        </section>
      )}

      <div className={t.wrap}>
        <table className={t.table}>
          <thead>
            <tr>
              <th scope="col">Request</th>
              <th scope="col">What</th>
              <th scope="col">Status</th>
              <th scope="col">With whom</th>
              <th scope="col">Raised</th>
            </tr>
          </thead>
          <tbody>
            {reqs.map((r) => (
              <tr key={r.id}>
                <td>
                  <span className={`tabular ${s.id} ${s.idLink}`}>{r.id}</span>
                </td>
                <td>
                  <span className={s.stack}>
                    <span className="label-md text-primary">{r.type}</span>
                    <span className={`body-xs text-tertiary ${s.clip}`} title={r.detail}>
                      {r.detail}
                    </span>
                  </span>
                </td>
                <td>
                  <Badge tone={REQ_STATUS[r.status].tone}>{REQ_STATUS[r.status].label}</Badge>
                </td>
                <td className="body-sm text-primary">{r.withWhom}</td>
                <td className="body-sm text-primary tabular">{r.raised}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {toast && <Toast tone="success" message={toast.message} onClose={() => setToast(null)} action={toast.undo ? { label: 'Undo', onClick: () => (toast.undo?.(), setToast(null)) } : undefined} />}
    </div>
  );
}
