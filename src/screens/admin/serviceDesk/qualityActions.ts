import { defineAction, forRecipients, type ActionItem, type Recipient } from '@/screens/admin/kit/actionCatalogue';
import { STAFF } from './store';
import type { Ticket } from './store';

/* Actions on Reply quality. Recipients are rated requests (name = request number) or, for notices, the offices behind them. */
export type Rated = { t: Ticket; f: { rating: number; comment: string } };

const STAFF_NAMES = Object.values(STAFF).map((x) => x.name);
const base = { audience: 'staff', progHead: 'Office', col: 'Rating' } as const;

const ASSIGN = defineAction({
  id: 'rq-assign',
  type: 'assign',
  title: 'Assign review',
  ...base,
  ownerOptions: STAFF_NAMES,
  fields: ['name'],
  template: 'Hi, please review the KAI reply on {name}. The requester rated it low. Check the answer against the source, note what was wrong, and mark the review done on the request.',
});
const FIX = defineAction({
  id: 'rq-fix',
  type: 'request',
  title: 'Fix the source',
  ...base,
  due: '29 Dec',
  fields: ['name', 'due date'],
  template: 'Dear team, KAI gave a low-rated answer on {name} because the source document looks out of date or unclear. Please update the source and reply here once it is published, by {due date}.',
});
const FLAG = defineAction({ id: 'rq-flag', type: 'update', title: 'Flag for KAI review', ...base, updateField: { label: 'Status', options: ['Flagged for review'] } });
const NOTIFY = defineAction({
  id: 'rq-notify',
  type: 'notify',
  title: 'Notify the office',
  ...base,
  progHead: 'Office',
  col: 'Average rating',
  fields: ['name'],
  template: 'Dear {name} team, answers KAI gave on your topics have been rated low by requesters this term. Please check the source documents KAI uses and the replies your team sends, and tell us what needs fixing.',
});

const seg = (n: number) => `${n} ${n === 1 ? 'rated reply' : 'rated replies'}`;
const rec = (r: Rated, i: number): Recipient => ({ id: i, name: r.t.id, prog: r.t.team.name, val: `${r.f.rating} of 5`, last: '—' });
const offices = (rows: Rated[]): Recipient[] => {
  const names = [...new Set(rows.map((r) => r.t.team.name))];
  return names.map((n, i) => {
    const m = rows.filter((r) => r.t.team.name === n);
    return { id: i, name: n, prog: 'Office', val: `${(m.reduce((a, r) => a + r.f.rating, 0) / m.length).toFixed(1)} of 5`, last: '—' };
  });
};
const withNoun = (x: ActionItem, noun: string): ActionItem => ({ ...x, noun, affected: `${x.count} ${noun}` });

/** What can be done about these rated replies. Primary first. */
export function qualityActions(rows: Rated[]): ActionItem[] {
  if (!rows.length) return [];
  const people = rows.map(rec);
  const teams = [...new Set(rows.map((r) => r.t.team.name))];
  const noun = rows.length === 1 ? 'request' : 'requests';
  const owner = teams.length === 1 ? teams[0] : 'Knowledge owners';
  return [
    withNoun(forRecipients(ASSIGN, people, seg(rows.length)), noun),
    withNoun({ ...forRecipients(FIX, people, seg(rows.length)), owner }, noun),
    withNoun(forRecipients(FLAG, people, seg(rows.length)), noun),
    forRecipients(NOTIFY, offices(rows), `${teams.length} ${teams.length === 1 ? 'office' : 'offices'}`),
  ].map((x) => (x.key === 'rq-notify' ? { ...x, noun: teams.length === 1 ? 'office' : 'offices' } : x));
}

/** Notify and fix-the-source aimed at one office (the By team table) */
export function officeActions(team: string, rows: Rated[]): ActionItem[] {
  const mine = rows.filter((r) => r.t.team.name === team);
  if (!mine.length) return [];
  return [{ ...forRecipients(NOTIFY, offices(mine), '1 office'), noun: 'office' }, withNoun({ ...forRecipients(FIX, mine.map(rec), seg(mine.length)), owner: team }, mine.length === 1 ? 'request' : 'requests')];
}

export const QUALITY_STATUS: Record<string, string> = { 'rq-assign': 'Review assigned', 'rq-fix': 'Source fix requested', 'rq-flag': 'Flagged for review' };
