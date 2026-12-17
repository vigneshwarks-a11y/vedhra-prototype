import { defineAction, forRecipients, type ActionItem, type Recipient } from '@/screens/admin/kit/actionCatalogue';
import type { SendResult } from '@/screens/admin/kit/ActionPanel';
import { STAFF, assign, checkpoint, closeResolved, deskSnapshot, escalate, firstOf, ownerName, sendReply, sla, suggestion, type Ticket } from './store';

/* Actions on Support & Request. Recipients are requests: val holds the request number, so the effect can find the ticket again. */
const requests = { noun: 'requests' } as const;
const STAFF_NAMES = Object.values(STAFF).map((x) => x.name);
const base = { audience: 'staff', progHead: 'Team', col: 'Request' } as const;

const ASSIGN = {
  ...defineAction({
    id: 'sd-assign',
    type: 'assign',
    title: 'Assign to owner',
    ...base,
    ownerOptions: STAFF_NAMES,
    fields: ['name'],
    template: 'Hi {name}, your request has been assigned to an owner on the team. You will see their updates here.',
  }),
  ...requests,
  sentLabel: 'Assigned',
};
const ESCALATE = {
  ...defineAction({
    id: 'sd-escalate',
    type: 'escalate',
    title: 'Escalate past SLA',
    ...base,
    progHead: 'Request',
    col: 'Team',
    fields: ['name'],
    template: 'Dear {name}, a request on your queue is past its SLA and has been escalated to you. Please review it today.',
  }),
  ...requests,
};
const REPLY = {
  ...defineAction({
    id: 'sd-reply',
    type: 'notify',
    title: 'Reply with KAI draft',
    ...base,
    fields: ['name'],
    template: 'Hi {name}, thanks for raising this. We have picked it up and will update you here within the team SLA.',
  }),
  ...requests,
  sentLabel: 'Reply sent',
};
const CLOSE = {
  ...defineAction({ id: 'sd-close', type: 'update', title: 'Close as resolved', ...base, updateField: { label: 'Status', options: ['Resolved'] } }),
  ...requests,
  sentLabel: 'Closed as resolved',
};

const late = (t: Ticket) => ['risk', 'overdue'].includes(sla(t).k);
const req = (t: Ticket, i: number): Recipient => ({ id: i, name: t.req.name, prog: t.team.name, val: t.id, last: '—' });
const lead = (t: Ticket, i: number): Recipient => ({ id: i, name: ownerName(t), prog: t.id, val: t.team.name, last: '—' });
const seg = (n: number) => `${n} ${n === 1 ? 'request' : 'requests'}`;

/** What can be done to these requests. Primary first. */
export function deskActions(tickets: Ticket[]): ActionItem[] {
  const open = tickets.filter((t) => t.open);
  const out: ActionItem[] = [];
  if (open.length) out.push(forRecipients(ASSIGN, open.map(req), seg(open.length)));
  const lateOnes = open.filter(late);
  if (lateOnes.length) out.push(forRecipients(ESCALATE, lateOnes.map(lead), `${seg(lateOnes.length)} past SLA`));
  const repliable = open.filter((t) => !t.meta.restricted);
  if (repliable.length) {
    const one = repliable.length === 1 ? suggestion(repliable[0]) : null;
    out.push({ ...forRecipients(REPLY, repliable.map(req), seg(repliable.length)), ...(one ? { template: one.text } : {}) });
  }
  if (open.length) out.push(forRecipients(CLOSE, open.map(req), seg(open.length)));
  return out;
}
/** The assign action aimed at a list of requests and a head count, for the Overview "past SLA" button */
export const assignPastSla = (people: Recipient[]) => forRecipients(ASSIGN, people, `${seg(people.length)} past SLA`);

/** Change the real requests behind a sent action. Returns an Undo. */
export function applyDesk(it: ActionItem, r: SendResult): (() => void) | void {
  const ids = (it.people ?? []).map((p) => (it.key === 'sd-escalate' ? p.prog : p.val));
  const ts = deskSnapshot().list.filter((t) => ids.slice(0, r.sent).includes(t.id));
  const owner = Object.values(STAFF).find((x) => x.name === r.owner);
  const undos = ts.map((t) => {
    const back = checkpoint(t);
    if (it.key === 'sd-assign' && owner) assign(t, owner.id);
    else if (it.key === 'sd-escalate') escalate(t);
    else if (it.key === 'sd-reply') sendReply(t, it.template.replace('{name}', firstOf(t.req)), 'open', { kind: 'suggested', change: 0 });
    else if (it.key === 'sd-close') closeResolved(t);
    return back;
  });
  return () => undos.forEach((u) => u());
}
