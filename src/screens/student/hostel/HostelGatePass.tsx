import { Fragment, useState } from 'react';
import { Button } from '@/components/Button';
import { InfoTip } from '@/components/InfoTip';
import { Badge, IconButton } from '@/components/primitives';
import { DateField } from '@/components/DateField';
import { Input, SelectField, TextArea, Toast } from '@/components/controls';
import t from '@/components/table.module.css';
import { useKaiLauncher } from '@/layout/KaiContext';
import { GUARDIAN, PASS_STATUS, type GatePass, type PassType } from '@/data/student/hostel.ken.sample';
import { HostelTabs } from './HostelTabs';
import { hostelStore, useHostel } from './hostelStore';
import s from './hostel.module.css';

const LAUNCHER = { context: 'About gate passes', suggestions: ['Do I need my guardian’s OK for a day outpass?', 'What time must I be back?'] as [string, string] };
const TYPES: PassType[] = ['Day outpass', 'Night out', 'Home leave'];
const SLOTS = Array.from({ length: 48 }, (_, i) => {
  const hh = String(Math.floor(i / 2)).padStart(2, '0');
  const mm = i % 2 ? '30' : '00';
  const h12 = Math.floor(i / 2) % 12 || 12;
  return { value: `${hh}:${mm}`, label: `${h12}:${mm} ${i < 24 ? 'am' : 'pm'}` };
});
/** Date + time pair that reads and writes one "YYYY-MM-DDTHH:mm" string */
function DateTimeField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const [day, time = '09:00'] = value.split('T');
  return (
    <div className={s.dateTime}>
      <DateField label={label} value={day} onChange={(d) => onChange(`${d}T${time}`)} />
      <SelectField label={`${label} time`} value={time} onChange={(tm) => onChange(`${day}T${tm}`)} options={SLOTS} />
    </div>
  );
}
const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');
const fmt = (v: string) => (v ? new Date(v).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '');

/** Ken42 Hostel › Gate pass: passes table with an inline "Request a gate pass" form. Nothing is sent. */
export function HostelGatePass() {
  useKaiLauncher(LAUNCHER);
  const { passes } = useHostel();
  const [formOpen, setFormOpen] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [type, setType] = useState<PassType>('Day outpass');
  const [from, setFrom] = useState('2026-12-05T10:00');
  const [to, setTo] = useState('2026-12-05T19:00');
  const [place, setPlace] = useState('');
  const [reason, setReason] = useState('');
  const [toast, setToast] = useState<{ message: string; undo?: () => void } | null>(null);

  const needsGuardian = type !== 'Day outpass';
  const ready = place.trim() && reason.trim() && from && to && to > from;

  const send = () => {
    const before = passes;
    const id = `GP-${84 + passes.length - 3}`;
    const pass: GatePass = { id, type, place: place.trim(), reason: reason.trim(), from: fmt(from), to: fmt(to), guardian: needsGuardian ? 'waiting' : 'na', status: 'pending' };
    hostelStore.set({ passes: [pass, ...passes] });
    setFormOpen(false);
    setPlace('');
    setReason('');
    setToast({ message: `${id} sent to the warden${needsGuardian ? ' · guardian asked' : ''}`, undo: () => hostelStore.set({ passes: before }) });
  };

  return (
    <div className={s.page}>
      <HostelTabs
        tab="gate"
        actions={
          !formOpen && (
            <Button variant="primary" icon="plus" onClick={() => setFormOpen(true)}>
              Request a gate pass
            </Button>
          )
        }
      />

      {formOpen && (
        <section className={s.card} aria-labelledby="gp-form">
          <h2 id="gp-form" className="heading-sm text-primary">
            Request a gate pass
          </h2>
          <div className={s.form}>
            <div className={cx(s.field, s.full)}>
              <span className="label-sm text-secondary">Type</span>
              <div className={s.chips} role="radiogroup" aria-label="Pass type">
                {TYPES.map((x) => (
                  <button key={x} type="button" role="radio" aria-checked={type === x} className={cx('label-md', s.chip, type === x && s.chipOn)} onClick={() => setType(x)}>
                    {x}
                  </button>
                ))}
              </div>
            </div>
            <div className={s.field}>
              <DateTimeField label="From" value={from} onChange={setFrom} />
            </div>
            <div className={s.field}>
              <DateTimeField label="To" value={to} onChange={setTo} />
            </div>
            <label className={cx(s.field, s.full)}>
              <span className="label-sm text-secondary">Where</span>
              <Input aria-label="Destination" placeholder="e.g. City centre" value={place} onChange={(e) => setPlace(e.target.value)} />
            </label>
            <label className={cx(s.field, s.full)}>
              <span className="label-sm text-secondary">Why</span>
              <TextArea aria-label="Reason" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} />
            </label>
          </div>
          <div className={s.formFoot}>
            <span className={`body-xs text-tertiary ${s.cardTitle}`}>
              {needsGuardian ? 'Guardian OK needed' : 'No guardian OK needed'}
              <InfoTip label="About guardian approval" size={14}>
                Night outs and home leave go to your guardian by email first. The warden approves after they reply. Day outpasses go straight to the warden.
              </InfoTip>
            </span>
            <div className={s.formActions}>
              <Button onClick={() => setFormOpen(false)}>Cancel</Button>
              <Button variant="primary" icon="send" disabled={!ready} onClick={send}>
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
              <th scope="col">Pass</th>
              <th scope="col">Type</th>
              <th scope="col">When</th>
              <th scope="col">Guardian</th>
              <th scope="col">Status</th>
              <th scope="col">
                <span className="visually-hidden">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {passes.map((p) => {
              const isOpen = open === p.id;
              return (
                <Fragment key={p.id}>
                  <tr>
                    <td className={`tabular ${s.id}`}>{p.id}</td>
                    <td>
                      <span className={s.stack}>
                        <span className="label-md text-primary">{p.type}</span>
                        <span className={`body-xs text-tertiary ${s.clip}`}>
                          {p.place} · {p.reason}
                        </span>
                      </span>
                    </td>
                    <td>
                      <span className={s.stack}>
                        <span className="body-sm text-primary">{p.from}</span>
                        <span className="body-xs text-tertiary">to {p.to}</span>
                      </span>
                    </td>
                    <td>
                      <Badge tone={GUARDIAN[p.guardian].tone}>{GUARDIAN[p.guardian].label}</Badge>
                    </td>
                    <td>
                      <Badge tone={PASS_STATUS[p.status].tone}>{PASS_STATUS[p.status].label}</Badge>
                    </td>
                    <td>
                      <div className={s.actions}>
                        <IconButton icon={isOpen ? 'chevron-up' : 'eye'} iconSize={16} aria-expanded={isOpen} aria-label={`${isOpen ? 'Hide' : 'View'} ${p.id}`} onClick={() => setOpen(isOpen ? null : p.id)} />
                      </div>
                    </td>
                  </tr>
                  {isOpen && (
                    <tr className={s.expand}>
                      <td colSpan={6}>
                        <dl className={s.expandGrid}>
                          {[
                            ['Where', p.place],
                            ['Why', p.reason],
                            ['Out', p.from],
                            ['Back by', p.to],
                          ].map(([k, v]) => (
                            <div key={k}>
                              <dt className="caption-overline text-tertiary">{k}</dt>
                              <dd className="body-sm text-primary">{v}</dd>
                            </div>
                          ))}
                        </dl>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      {toast && <Toast tone="success" message={toast.message} onClose={() => setToast(null)} action={toast.undo ? { label: 'Undo', onClick: () => (toast.undo?.(), setToast(null)) } : undefined} />}
    </div>
  );
}
