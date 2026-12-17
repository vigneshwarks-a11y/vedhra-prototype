import { defineAction, forRecipients, type ActionItem, type Recipient } from '@/screens/admin/kit/actionCatalogue';

/* Actions on Audit log entries. The log itself stays read-only; these start follow-up work about an entry. */
export type EntryRef = { id: string; at: number; by: string; area: string; action: string; title: string };

const base = { audience: 'staff', progHead: 'Record', col: 'Action' } as const;

const FOLLOW = defineAction({
  id: 'audit-follow',
  type: 'assign',
  title: 'Follow up',
  ...base,
  ownerOptions: ['Anita Rao', 'Dr. Suresh Rao', 'Lakshmi Narayan', 'Divya Menon'],
  fields: ['name'],
  template: 'Hi, please follow up on the audit entry "{name}". Check the outcome is in place (for example, a held hall ticket has been released) and note it on the record when done.',
});
const REASON = defineAction({
  id: 'audit-reason',
  type: 'request',
  title: 'Ask for a reason',
  ...base,
  progHead: 'Record',
  col: 'Action',
  due: '29 Dec',
  fields: ['name', 'due date'],
  template: 'Dear {name}, please reply with a short reason for your action on "{programme}", so the audit record is complete. Reply by {due date}.',
});
const EXPORT = defineAction({ id: 'audit-export', type: 'update', title: 'Export selected', ...base, updateField: { label: 'Format', options: ['CSV', 'PDF'] } });

const dateOf = (at: number) => new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const entry = (e: EntryRef, i: number): Recipient => ({ id: i, name: e.title, prog: e.area, val: e.action, last: dateOf(e.at) });
const person = (e: EntryRef, i: number): Recipient => ({ id: i, name: e.by, prog: e.title, val: e.action, last: dateOf(e.at) });
const seg = (n: number, w = 'entry', p = 'entries') => `${n} ${n === 1 ? w : p}`;
const isPerson = (by: string) => by !== 'KAI' && !/rule|intake/i.test(by);

/** Primary first. A reason can only be asked of a person, not KAI or a rule. */
export function auditActions(rows: EntryRef[]): ActionItem[] {
  if (!rows.length) return [];
  const n = rows.length;
  const noun = n === 1 ? 'entry' : 'entries';
  const out: ActionItem[] = [{ ...forRecipients(FOLLOW, rows.map(entry), seg(n)), noun, affected: `${n} ${noun}` }];
  const people = rows.filter((r) => isPerson(r.by));
  if (people.length) {
    const who = [...new Set(people.map((r) => r.by))].length;
    out.push({ ...forRecipients(REASON, people.map(person), seg(who, 'person', 'people')), noun: people.length === 1 ? 'person' : 'people', affected: `${people.length} ${people.length === 1 ? 'person' : 'people'}` });
  }
  out.push({ ...forRecipients(EXPORT, rows.map(entry), seg(n)), noun, affected: `${n} ${noun}`, sentLabel: 'Exported' });
  return out;
}
