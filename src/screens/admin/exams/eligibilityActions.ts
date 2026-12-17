import { useSyncExternalStore } from 'react';
import { defineAction, forRecipients, type ActionItem, type Recipient } from '@/screens/admin/kit/actionCatalogue';
import { PAPER_SHORT, type EligStudent } from '@/store/eligibility';

/* Actions on Exam eligibility (Phase 1B). Recipients are students: the column is their reason or status. */
export const NOT_ELIGIBLE_REASONS = ['Attendance below 75%', 'Attendance below 65%', 'Internal marks below the pass mark', 'Fee dues', 'Library dues', 'Disciplinary hold'];
const cols = { audience: 'students', progHead: 'Roll no.' } as const;

const ELIGIBLE = defineAction({ id: 'el-eligible', type: 'update', title: 'Mark eligible', ...cols, col: 'Status', updateField: { label: 'Eligibility', options: ['Eligible'] } });
const NOT_ELIGIBLE = defineAction({ id: 'el-not', type: 'update', title: 'Mark not eligible', ...cols, col: 'Status', updateField: { label: 'Reason', options: NOT_ELIGIBLE_REASONS } });
const NOTIFY = defineAction({
  id: 'el-notify',
  type: 'notify',
  title: 'Notify not-eligible students',
  ...cols,
  col: 'Reason',
  fields: ['name', 'reason'],
  template: 'Hi {name}, you are not eligible for one or more end-semester papers. Reason: {reason}. You can sit them in the supplementary exam. Please speak to your HOD if you think this is wrong.',
});
const DOCS = defineAction({
  id: 'el-docs',
  type: 'request',
  title: 'Request condonation documents',
  ...cols,
  col: 'Status',
  due: '24 Dec',
  template: 'Dear {name}, to be considered for condonation, please upload your medical certificate or leave letter by {due date}.',
});
const RELEASE = {
  ...defineAction({ id: 'el-release', type: 'update', title: 'Release hall tickets', ...cols, col: 'Status', updateField: { label: 'Hall ticket', options: ['Released'] } }),
  sentLabel: 'Hall tickets released',
};

/* Decisions taken here this session (the exam cell still issues tickets from the certified list) */
type Marked = { state: 'eligible' | 'not'; reason?: string };
let marks: Record<string, Marked> = {};
let released = new Set<string>();
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
const sub = (f: () => void) => (subs.add(f), () => subs.delete(f));
export const useMarks = () => useSyncExternalStore(sub, () => marks);
export const useReleased = () => useSyncExternalStore(sub, () => released);

export function setMarks(ids: string[], m: Marked) {
  const prev = marks;
  marks = { ...marks, ...Object.fromEntries(ids.map((i) => [i, m])) };
  emit();
  return () => ((marks = prev), emit());
}
export function releaseTickets(ids: string[]) {
  const prev = released;
  released = new Set([...released, ...ids]);
  emit();
  return () => ((released = prev), emit());
}

const BLOCKED = ['short', 'detained', 'declined'];
export const reasonOf = (r: EligStudent, m: Record<string, Marked> = marks) => {
  if (m[r.id]?.state === 'not') return m[r.id].reason ?? NOT_ELIGIBLE_REASONS[0];
  const p = r.papers.find((x) => BLOCKED.includes(x.status));
  if (p) return p.status === 'detained' ? 'Attendance below 65%' : 'Attendance below 75%';
  const h = r.holds.find((x) => !x.cleared);
  return h ? `${h.office} hold` : '—';
};

const rec = (r: EligStudent, i: number, val: string): Recipient => ({ id: i, name: r.name, prog: r.roll, val, last: '—' });
const aim = (it: ActionItem, xs: EligStudent[], val: (r: EligStudent) => string) =>
  forRecipients(
    it,
    xs.map((r, i) => rec(r, i, val(r))),
  );

/** What can be done to these students. Primary first. */
export function eligibilityActions(xs: EligStudent[], m: Record<string, Marked>, rel: Set<string>): ActionItem[] {
  const open = xs.filter((r) => r.status.key !== 'eligible' && r.status.key !== 'condoned' && m[r.id]?.state !== 'eligible');
  const notable = xs.filter((r) => m[r.id]?.state !== 'not');
  const notElig = xs.filter((r) => m[r.id]?.state === 'not' || (m[r.id]?.state !== 'eligible' && r.papers.some((p) => BLOCKED.includes(p.status))));
  const docs = xs.filter((r) => r.papers.some((p) => p.status === 'short' || p.status === 'recommend'));
  const ready = xs.filter((r) => !rel.has(r.id) && (m[r.id]?.state === 'eligible' || r.status.key === 'eligible' || r.status.key === 'condoned') && m[r.id]?.state !== 'not' && !r.holds.some((h) => !h.cleared));
  const out: ActionItem[] = [];
  if (open.length) out.push(aim(ELIGIBLE, open, (r) => r.status.label));
  if (notable.length) out.push(aim(NOT_ELIGIBLE, notable, (r) => r.status.label));
  if (notElig.length) out.push(aim(NOTIFY, notElig, (r) => reasonOf(r, m)));
  if (docs.length) out.push(aim(DOCS, docs, (r) => r.papers.map((p) => PAPER_SHORT[p.status]).find((t) => t !== 'eligible') ?? r.status.label));
  if (ready.length) out.push(aim(RELEASE, ready, (r) => r.status.label));
  return out;
}
