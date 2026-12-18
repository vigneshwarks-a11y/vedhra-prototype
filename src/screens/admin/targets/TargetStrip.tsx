import { useCallback, useState } from 'react';
import { Button } from '@/components/Button';
import { Dialog, Input, TextArea, Toast } from '@/components/controls';
import { Badge, Progress } from '@/components/primitives';
import { useAdminRole } from '@/screens/admin/adminRole';
import { actionFor, approveTarget, fmtTarget, forwardTarget, proposeTarget, returnTarget, targetDef, timeOf, useTargets, type TargetId } from './targetStore';
import s from './targets.module.css';

const STATUS: Record<string, { label: string; tone: 'success' | 'warning' | 'info' | 'danger' }> = {
  approved: { label: 'Approved', tone: 'success' },
  proposed: { label: 'With the Vice-Chancellor', tone: 'info' },
  withChairman: { label: 'With the Chairman', tone: 'warning' },
  returned: { label: 'Sent back', tone: 'danger' },
};

/**
 * The 2026-27 target(s) owned by this module, where they are set: who set it, where it stands now, and the step this
 * role can take (owner proposes, VC sends on, Chairman approves). One compact row per target.
 */
export function TargetStrip({ ids }: { ids: TargetId[] }) {
  const st = useTargets();
  const role = useAdminRole();
  const who = `${role.name}, ${role.title.split(' · ')[0]}`;
  const [open, setOpen] = useState<TargetId | null>(null);
  const [value, setValue] = useState('');
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const close = useCallback(() => {
    setOpen(null);
    setValue('');
    setReason('');
    setNote('');
  }, []);

  const d = open ? targetDef(open) : null;
  const e = open ? st[open] : null;
  const act = open ? actionFor(role.key, open, st) : null;
  const done = (msg: string) => {
    close();
    setToast(msg);
  };

  return (
    <section className={s.strip} aria-label="Targets">
      {ids.map((id) => {
        const def = targetDef(id);
        const t = st[id];
        const now = def.now();
        const a = actionFor(role.key, id, st);
        const pct = Math.max(0, Math.min(100, (now / t.value) * 100));
        return (
          <div key={id} className={s.row}>
            <div className={s.main}>
              <span className="label-md">{`Target 2026-27 · ${def.label}`}</span>
              <span className="body-xs text-tertiary">{`${fmtTarget(id, t.value)} · set by ${def.ownerName.split(',')[0]}, approved by the Chairman ${timeOf(t.approvedAt)} · ${def.hint}`}</span>
            </div>
            <div className={s.now}>
              <span className="body-sm tabular">
                <b>{fmtTarget(id, now)}</b> <span className="text-tertiary">now</span>
              </span>
              <Progress value={pct} tone={pct >= 100 ? 'success' : pct >= 95 ? 'warning' : 'danger'} label={`${def.label} against target`} />
            </div>
            <div className={s.side}>
              {t.status !== 'approved' ? (
                <Badge tone={STATUS[t.status].tone}>{`${t.proposed != null ? `${fmtTarget(id, t.proposed)} for ${t.proposedFor} · ` : ''}${STATUS[t.status].label}`}</Badge>
              ) : t.next != null ? (
                <Badge tone="success">{`${fmtTarget(id, t.next)} approved for 2027-28`}</Badge>
              ) : null}
              {a && (
                <Button size="sm" variant={a === 'propose' ? 'secondary' : 'primary'} onClick={() => setOpen(id)}>
                  {a === 'propose' ? (t.status === 'returned' ? 'Revise' : 'Propose 2027-28') : a === 'forward' ? 'Review' : 'Approve or send back'}
                </Button>
              )}
            </div>
          </div>
        );
      })}

      <Dialog
        open={!!open}
        onClose={close}
        title={d ? `${d.label}: ${act === 'propose' ? 'propose the 2027-28 target' : 'review the proposal'}` : ''}
        description={d && e ? `This year ${fmtTarget(d.id, e.value)} · now ${fmtTarget(d.id, d.now())}. ${d.ownerName.split(',')[0]} proposes, the Vice-Chancellor reviews, the Chairman approves.` : undefined}
        width={560}
        footer={
          d && e ? (
            act === 'propose' ? (
              <>
                <Button onClick={close}>Cancel</Button>
                <Button variant="primary" disabled={!Number(value) || !reason.trim()} onClick={() => (proposeTarget(d.id, who, Number(value), reason.trim()), done(`Sent: ${d.label} ${fmtTarget(d.id, Number(value))} for 2027-28.`))}>
                  {d.owner === 'vc' ? 'Send to the Chairman' : 'Send to the Vice-Chancellor'}
                </Button>
              </>
            ) : (
              <>
                <Button disabled={!note.trim()} onClick={() => (returnTarget(d.id, who, note.trim()), done(`Sent back to ${d.ownerName.split(',')[0]}.`))}>
                  Send back
                </Button>
                {act === 'forward' ? (
                  <Button variant="primary" onClick={() => (forwardTarget(d.id, who), done('Sent to the Chairman.'))}>
                    Send to the Chairman
                  </Button>
                ) : (
                  <Button variant="primary" onClick={() => (approveTarget(d.id, who), done(`Approved: ${d.label} ${fmtTarget(d.id, e.proposed ?? e.value)} for 2027-28.`))}>
                    Approve
                  </Button>
                )}
              </>
            )
          ) : undefined
        }
      >
        {d && e && (
          <div className={s.form}>
            {act === 'propose' ? (
              <>
                {e.status === 'returned' && e.note && <p className="body-sm text-danger">{`Sent back: ${e.note}`}</p>}
                <label className={s.field}>
                  <span className="label-sm">{`2027-28 target (${d.unit === '%' ? '%' : d.unit})`}</span>
                  <Input type="number" value={value} onChange={(ev) => setValue(ev.target.value)} placeholder={String(e.value)} aria-label="Proposed target" />
                </label>
                <label className={s.field}>
                  <span className="label-sm">Why</span>
                  <TextArea rows={3} value={reason} onChange={(ev) => setReason(ev.target.value)} aria-label="Why" placeholder="What the target rests on" />
                </label>
              </>
            ) : (
              <>
                <p className="body-sm">
                  <b>{`${fmtTarget(d.id, e.proposed ?? e.value)} for ${e.proposedFor ?? '2027-28'}`}</b>
                  {` · from ${d.ownerName}`}
                </p>
                {e.reason && <p className="body-sm text-secondary">{e.reason}</p>}
                <label className={s.field}>
                  <span className="label-sm">Note (needed to send back)</span>
                  <TextArea rows={2} value={note} onChange={(ev) => setNote(ev.target.value)} aria-label="Note" />
                </label>
              </>
            )}
            <ul className={s.log}>
              {e.history
                .slice()
                .reverse()
                .slice(0, 4)
                .map((h, i) => (
                  <li key={i} className="body-xs text-tertiary">{`${timeOf(h.at)} · ${h.who.split(',')[0]}: ${h.what}`}</li>
                ))}
            </ul>
          </div>
        )}
      </Dialog>
      {toast && <Toast message={toast} tone="success" onClose={() => setToast(null)} />}
    </section>
  );
}
