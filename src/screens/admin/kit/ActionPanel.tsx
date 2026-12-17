import { useMemo, useState } from 'react';
import { DateField } from '@/components/DateField';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { Icon } from '@/components/Icon';
import { InfoTip, SegmentedControl, SelectField, TextArea } from '@/components/controls';
import { Badge } from '@/components/primitives';
import type { AdminRole } from '@/screens/admin/adminRole';
import { CH_LABEL, channelsFor, nounFor, audienceOf, fillMessage, makeRecipient, typeOf, type ActionItem, type Channel } from './actionCatalogue';
import { approvalFor, approvalWhy } from './approval';
import a from '../intel/actions.module.css';

export type SendResult = {
  sent: number;
  excluded: number;
  when: string | null;
  approval: string | null;
  channel: Channel;
  toast: string;
  decision?: 'approve' | 'reject';
  reason?: string;
  owner?: string;
  due?: string;
  field?: string;
  value?: string;
};

const nf = (v: number) => Math.round(v).toLocaleString('en-IN');
const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

/**
 * The inline "do it here" panel: who, channel, KAI draft, when. Driven by an ActionItem (see defineAction).
 * Owner and due date for assign and request, Approve or Reject for approve, field and new value for update.
 */
export function ActionPanel({ item, role, onSend, onCancel, startPreview = false }: { item: ActionItem; role: AdminRole; onSend: (r: SendResult) => void; onCancel: () => void; startPreview?: boolean }) {
  const dept = role.id === 'dept';
  const type = typeOf(item);
  const isApprove = type === 'approve' || !!item.batch;
  const isUpdate = type === 'update';
  const hasMessage = !isApprove && !isUpdate;
  const withOwner = (type === 'assign' || type === 'request') && !item.assignTo;
  const channels = channelsFor(audienceOf(item));
  const people = useMemo(() => item.people ?? Array.from({ length: item.count }, (_, i) => makeRecipient(item, i, dept)), [item, dept]);
  const [off, setOff] = useState<Set<number>>(new Set());
  const [all, setAll] = useState(false);
  const [preview, setPreview] = useState(startPreview && hasMessage);
  const [channel, setChannel] = useState<Channel>(channels.includes(item.channel) ? item.channel : channels[0]);
  const [msg, setMsg] = useState(item.template);
  const [when, setWhen] = useState<'now' | 'later'>('now');
  const [date, setDate] = useState('2026-12-21');
  const ownerOptions = item.assignTo ?? (item.owner ? [item.owner] : [role.name]);
  const [assign, setAssign] = useState(ownerOptions[0] ?? '');
  const [dueIso, setDueIso] = useState('2026-12-29');
  const [reason, setReason] = useState('');
  const [field, setField] = useState(item.updateField?.options[0] ?? '');
  const included = people.length - off.size;
  const changed = msg !== item.template;
  const appr = approvalFor(role, { impactLakh: item.impactLakh, recipients: included });
  const needsApproval = appr.needed;
  const approver = appr.approver ?? '';
  const toggle = (id: number) =>
    setOff((cur) => {
      const n = new Set(cur);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const sample = people.slice(0, 5);
  const shown = all ? people : sample;
  const allOn = off.size === 0;
  const someOn = off.size > 0 && off.size < people.length;
  const legacyBatch = !!item.batch && !type;
  const submit = (decision?: 'approve' | 'reject') => {
    const ex = off.size;
    const extra = {
      decision,
      reason: reason || undefined,
      owner: withOwner || item.assignTo ? assign : undefined,
      due: withOwner || type === 'assign' ? fmtDate(dueIso) : undefined,
      field: isUpdate ? item.updateField?.label : undefined,
      value: isUpdate ? field : undefined,
    };
    if (decision === 'reject') return onSend({ sent: included, excluded: ex, when: null, approval: null, channel, toast: `Rejected: ${nf(included)} ${nounFor(legacyBatch ? 'refunds' : item.noun, included)}`, ...extra });
    const base = isApprove
      ? `${item.sentLabel}: ${nf(included)} ${item.impactText ?? nounFor(item.noun, included)}`
      : isUpdate
        ? `${item.sentLabel}: ${nf(included)} ${nounFor(item.noun, included)}`
        : `${item.sentLabel}${type === 'notify' || type === 'followup' ? ' to' : ':'} ${nf(included)} ${nounFor(item.noun, included)}${ex ? ` (${ex} excluded)` : ''}`;
    if (needsApproval) onSend({ sent: included, excluded: ex, when: null, approval: approver, channel, toast: `Sent for approval to ${approver}`, ...extra });
    else if (hasMessage && when === 'later') onSend({ sent: included, excluded: ex, when: fmtDate(date), approval: null, channel, toast: `Scheduled for ${fmtDate(date)}: ${base}`, ...extra });
    else onSend({ sent: included, excluded: ex, when: null, approval: null, channel, toast: base, ...extra });
  };
  const sendLabel = needsApproval
    ? `Send for approval to ${approver}`
    : isApprove
      ? legacyBatch
        ? `Approve ${included} ${included === 1 ? 'refund' : 'refunds'}`
        : `Approve ${included}`
      : isUpdate
        ? 'Update'
        : when === 'later'
          ? 'Schedule'
          : item.verb === 'Assign owner' || item.verb === 'Assign duties' || type === 'assign'
            ? 'Assign'
            : 'Send';

  return (
    <div className={a.panel}>
      <div className={a.grid}>
        <div className={a.col}>
          <div className={a.secHead}>
            <span className="label-md text-primary">Who it goes to</span>
            <InfoTip label="About the recipients">Sample names for the prototype. Untick anyone to leave them out of this send.</InfoTip>
          </div>
          <div className={a.who}>
            <span className={`${a.tile} ${isApprove || needsApproval ? a.tileWarn : ''}`}>
              <Icon name={item.kind === 'faculty' ? 'user' : 'users'} size={16} />
            </span>
            <div>
              <p className="label-md text-primary tabular">
                {nf(included)} {nounFor(item.noun, included)}
                {off.size > 0 && <span className="text-tertiary"> · {off.size} excluded</span>}
              </p>
              <p className="body-sm text-secondary">{item.segment}</p>
            </div>
          </div>
          <div className={a.mini}>
            <div className={all ? a.scroll : undefined}>
              <table aria-label="Recipients">
                <thead>
                  <tr>
                    {all && (
                      <th className={a.chk}>
                        <Checkbox aria-label="Select all recipients" checked={allOn} indeterminate={someOn} onChange={() => setOff(allOn ? new Set(people.map((p) => p.id)) : new Set())} />
                      </th>
                    )}
                    <th>Name</th>
                    <th>{item.progHead}</th>
                    <th>{item.col}</th>
                    <th>Last contact</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((p) => (
                    <tr key={p.id}>
                      {all && (
                        <td className={a.chk}>
                          <Checkbox aria-label={`Include ${p.name}`} checked={!off.has(p.id)} onChange={() => toggle(p.id)} />
                        </td>
                      )}
                      <td title={p.name}>{p.name}</td>
                      <td title={p.prog}>{p.prog}</td>
                      <td className="tabular">{p.val}</td>
                      <td className="text-secondary">{p.last}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          {people.length > 5 && (
            <button type="button" className={`label-sm ${a.link}`} onClick={() => setAll(!all)}>
              {all ? 'Show first 5' : `See all ${nf(people.length)}`}
              <Icon name={all ? 'chevron-up' : 'chevron-down'} size={14} />
            </button>
          )}
        </div>

        <div className={a.col}>
          {isApprove ? (
            <>
              <div className={a.secHead}>
                <span className="label-md text-primary">Decision</span>
              </div>
              <div className={a.preview}>
                <p className="label-md tabular">
                  {nf(included)} {nounFor(legacyBatch ? 'refunds' : item.noun, included)}
                  {item.impactText ? ` · ${item.impactText}` : ''}
                </p>
                {legacyBatch && <p className="body-sm text-secondary">Approving releases the payouts to the original payment method.</p>}
              </div>
              <div className={a.sec}>
                <span className="label-md text-primary">Reason (optional)</span>
                <TextArea aria-label="Reason" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} />
              </div>
              {needsApproval && <p className="body-sm text-warning">{approvalWhy(appr, role)}</p>}
            </>
          ) : preview ? (
            <>
              <div className={a.secHead}>
                <span className="label-md text-primary">Message preview</span>
                <Badge tone="neutral">{CH_LABEL[channel]}</Badge>
              </div>
              <div className={`body-sm ${a.preview}`}>{fillMessage(msg, people[0], item)}</div>
              <p className="body-xs text-tertiary">Shown for {people[0]?.name}</p>
            </>
          ) : (
            <>
              {(item.assignTo || withOwner) && (
                <div className={a.sec}>
                  <span className="label-md text-primary">{withOwner ? 'Owner' : 'Assign to'}</span>
                  <SelectField label={withOwner ? 'Owner' : 'Assign to'} size="sm" value={assign} onChange={setAssign} className={a.sel} options={ownerOptions.map((x) => ({ value: x, label: x }))} />
                </div>
              )}
              {(withOwner || type === 'assign') && (
                <div className={a.sec}>
                  <span className="label-md text-primary">Due date</span>
                  <DateField label="Due date" value={dueIso} onChange={setDueIso} />
                </div>
              )}
              {isUpdate && item.updateField && (
                <>
                  <div className={a.sec}>
                    <span className="label-md text-primary">Field</span>
                    <span className="body-md text-primary">{item.updateField.label}</span>
                  </div>
                  <div className={a.sec}>
                    <span className="label-md text-primary">New value</span>
                    <SelectField label="New value" size="sm" value={field} onChange={setField} className={a.sel} options={item.updateField.options.map((x) => ({ value: x, label: x }))} />
                  </div>
                </>
              )}
              {hasMessage && (
                <>
                  <div className={a.sec}>
                    <span className="label-md text-primary">Channel</span>
                    <SegmentedControl<Channel> label="Channel" items={channels.map((id) => ({ id, label: CH_LABEL[id] }))} value={channel} onChange={setChannel} />
                  </div>
                  <div className={a.sec}>
                    <div className={a.secHead}>
                      <span className={`label-md text-primary ${a.kaiLabel}`}>
                        <Icon name="sparkles" size={14} /> KAI draft
                      </span>
                      {changed && <Badge tone="info">Changed</Badge>}
                      {changed && (
                        <button type="button" className={`label-sm ${a.link}`} onClick={() => setMsg(item.template)}>
                          Reset to KAI draft
                        </button>
                      )}
                    </div>
                    <TextArea aria-label="Message" rows={5} value={msg} onChange={(e) => setMsg(e.target.value)} />
                    <div className={a.chips} aria-label="Merge fields">
                      <span className="body-xs text-tertiary">Insert</span>
                      {item.fields.map((f) => (
                        <button type="button" key={f} className={a.chip} onClick={() => setMsg((m) => `${m} {${f}}`)}>
                          {`{${f}}`}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className={a.sec}>
                    <span className="label-md text-primary">When</span>
                    <div className={a.chips}>
                      <SegmentedControl<'now' | 'later'>
                        label="When"
                        items={[
                          { id: 'now', label: 'Send now' },
                          { id: 'later', label: 'Schedule' },
                        ]}
                        value={when}
                        onChange={setWhen}
                      />
                      {when === 'later' && <DateField label="Send on" value={date} onChange={setDate} />}
                    </div>
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </div>
      <div className={a.footer}>
        {preview && hasMessage && (
          <span className={a.grow}>
            <button type="button" className={`label-sm ${a.link}`} onClick={() => setPreview(false)}>
              Edit message
            </button>
          </span>
        )}
        {needsApproval && !isApprove && (
          <span className={a.grow}>
            <InfoTip label="Why approval">{approvalWhy(appr, role)}</InfoTip>
          </span>
        )}
        <Button onClick={onCancel}>Cancel</Button>
        {isApprove && !needsApproval && (
          <Button onClick={() => submit('reject')} disabled={included === 0} icon="close">
            Reject
          </Button>
        )}
        <Button variant="primary" onClick={() => submit(isApprove && !needsApproval ? 'approve' : undefined)} disabled={included === 0} icon={needsApproval ? 'shield' : isUpdate ? 'check' : 'send'}>
          {sendLabel}
        </Button>
      </div>
    </div>
  );
}
