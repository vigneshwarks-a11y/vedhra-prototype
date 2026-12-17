import type { AdminRole } from '@/screens/admin/adminRole';
import { defineAction, forRecipients, type ActionItem, type Recipient } from '@/screens/admin/kit/actionCatalogue';
import type { SendResult } from '@/screens/admin/kit/ActionPanel';
import { AP_KIND } from '@/data/admin/approvals.sample';
import { approve, askInfo, decline, delegate, dueText, forward, gateFor, type Approval } from './store';

/* Actions on Approvals. Recipients are the requesters; val holds the approval number so the effect can find it again. */
const requests = { noun: 'requests' } as const;
const base = { audience: 'staff', progHead: 'Type', col: 'Request' } as const;
const DECISION = { ...base, fields: [] as string[] };

/** Registrar and the deans that can take a delegated decision */
export const DELEGATES = ['Dr. Kavitha Iyer (Registrar)', 'Prof. Anand Rao (Dean, Computing)', 'Dr. Meena Pillai (Dean, Academics)', 'Dr. Suresh Rao (HOD, Psychology)'];

const APPROVE = { ...defineAction({ id: 'ap-approve', type: 'approve', title: 'Approve', ...DECISION }), ...requests, sentLabel: 'Approved' };
const REJECT = { ...defineAction({ id: 'ap-reject', type: 'approve', title: 'Reject with reason', ...DECISION }), ...requests, sentLabel: 'Approved' };
const INFO = {
  ...defineAction({
    id: 'ap-info',
    type: 'request',
    title: 'Ask for more information',
    ...base,
    fields: ['name'],
    template: 'Dear {name}, before we can decide on your request, please send the missing details. Reply here when you have them.',
  }),
  ...requests,
  sentLabel: 'Request sent',
};
const DELEGATE = {
  ...defineAction({
    id: 'ap-delegate',
    type: 'assign',
    title: 'Delegate decision',
    ...base,
    ownerOptions: DELEGATES,
    fields: ['name'],
    template: 'Hi {name}, your request has been passed to another approver for a decision. You will hear back in the portal.',
  }),
  ...requests,
  sentLabel: 'Delegated',
};
const forwardItem = (to: string, maxLakh: number) => ({
  ...defineAction({ id: 'ap-forward', type: 'update', title: `Forward to ${to}`, ...base, impactCr: maxLakh / 100, updateField: { label: 'Approver', options: [to] } }),
  ...requests,
  sentLabel: `Forwarded to ${to}`,
});

const rec = (a: Approval, i: number): Recipient => ({ id: i, name: a.who.name, prog: AP_KIND[a.kind], val: a.id, last: dueText(a) });
const lakh = (n: number) => (n >= 1 ? `₹${+n.toFixed(2)} lakh` : `₹${Math.round(n * 1e5).toLocaleString('en-IN')}`);
const seg = (xs: Approval[]) => {
  const sum = xs.reduce((t, a) => t + a.impactLakh, 0);
  return `${xs.length} ${xs.length === 1 ? 'request' : 'requests'}${sum > 0 ? ` · ${lakh(sum)}` : ''}`;
};

/** What this role can do to these approvals. Primary first: Approve when something is within the limit, otherwise Forward. */
export function approvalActions(role: AdminRole, items: Approval[]): ActionItem[] {
  const pending = items.filter((a) => a.state === 'pending');
  if (!pending.length) return [];
  const within = pending.filter((a) => !gateFor(role, a).needed);
  const over = pending.filter((a) => gateFor(role, a).needed);
  const to = role.id === 'admin' ? 'Chairman' : 'Registrar';
  const out: ActionItem[] = [];
  if (within.length) out.push(forRecipients(APPROVE, within.map(rec), seg(within)));
  if (over.length) out.push(forRecipients(forwardItem(to, Math.max(...over.map((a) => a.impactLakh))), over.map(rec), seg(over)));
  out.push(forRecipients(REJECT, pending.map(rec), seg(pending)));
  out.push(forRecipients(INFO, pending.map(rec), seg(pending)));
  out.push(forRecipients(DELEGATE, pending.map(rec), seg(pending)));
  return out;
}

/** Change the real approvals behind a sent action. Returns an Undo. */
export function applyApprovals(all: Approval[]) {
  return (it: ActionItem, r: SendResult): (() => void) => {
    const ids = (it.people ?? []).slice(0, r.sent).map((p) => p.val);
    const rows = all.filter((a) => ids.includes(a.id));
    const undos = rows.map((a) => {
      const q = { quiet: true };
      if (it.key === 'ap-approve')
        return r.decision === 'reject'
          ? decline(a, r.reason?.trim() || 'Outside the policy', a.declineDraft.replace('{reason}', `Reason: ${(r.reason?.trim() || 'outside the policy').toLowerCase()}.`), q)
          : approve(a, r.reason, q);
      if (it.key === 'ap-reject')
        return r.decision === 'approve'
          ? approve(a, r.reason, q)
          : decline(a, r.reason?.trim() || 'Outside the policy', a.declineDraft.replace('{reason}', `Reason: ${(r.reason?.trim() || 'outside the policy').toLowerCase()}.`), q);
      if (it.key === 'ap-forward') return forward(a, r.approval ?? 'Chairman', q);
      if (it.key === 'ap-info') return askInfo(a, a.infoDraft, q);
      if (it.key === 'ap-delegate') return delegate(a, r.owner ?? DELEGATES[0], q);
      return () => undefined;
    });
    return () => undos.forEach((u) => u());
  };
}
