import { useSyncExternalStore } from 'react';
import { defineAction, forRecipients, type ActionItem, type Recipient } from '@/screens/admin/kit/actionCatalogue';
import type { ResultRow } from '@/store/results';

/* Actions on Results (Phase 2A). Programme-level actions use a count; student-level ones use the rows picked. */
export const HOLD_REASONS = ['Fee dues', 'Marks under verification', 'Malpractice case under review', 'Identity mismatch', 'Awaiting a missing internal mark'];

/** Programmes in the Psychology school with their Even 2026 supplementary results (invented counts) */
export type ProgRow = { id: string; name: string; students: number; backlogs: number };
export const PROGRAMMES: ProgRow[] = [
  { id: 'ba-psy', name: 'BA Psychology', students: 540, backlogs: 38 },
  { id: 'bsc-psy', name: 'BSc Psychology', students: 212, backlogs: 21 },
  { id: 'ma-psy', name: 'MA Psychology', students: 64, backlogs: 6 },
];

const PUBLISH = (p: ProgRow) =>
  ({
    ...defineAction({
      id: `rs-publish-${p.id}`,
      type: 'update',
      title: 'Publish results',
      audience: 'students',
      count: p.students,
      segment: `${p.name} · ${p.students} students`,
      progHead: 'Programme',
      col: 'Result',
      updateField: { label: 'Result status', options: ['Published'] },
    }),
    sentLabel: 'Results published',
  }) as ActionItem;
const NOTIFY_OUT = defineAction({
  id: 'rs-out',
  type: 'notify',
  title: 'Notify students results are out',
  audience: 'students',
  progHead: 'Roll no.',
  col: 'Result',
  fields: ['name', 'programme'],
  template: 'Hi {name}, your Even 2026 supplementary results are out. Sign in to the student portal and open Results to see your marks and grades.',
});
const HOLD = {
  ...defineAction({ id: 'rs-hold', type: 'update', title: 'Hold result', audience: 'students', progHead: 'Roll no.', col: 'Result', updateField: { label: 'Reason for the hold', options: HOLD_REASONS } }),
  sentLabel: 'Result held',
};
const REVAL = defineAction({
  id: 'rs-reval',
  type: 'request',
  title: 'Open revaluation window',
  audience: 'students',
  progHead: 'Roll no.',
  col: 'Result',
  due: '28 Dec',
  template: 'Dear {name}, the revaluation window for your Even 2026 supplementary papers is open until {due date}. Apply from Results in the student portal.',
});
const BACKLOG = defineAction({
  id: 'rs-backlog',
  type: 'notify',
  title: 'Notify students about the supplementary exam',
  audience: 'students',
  progHead: 'Roll no.',
  col: 'Papers to retake',
  fields: ['name', 'papers'],
  template: 'Hi {name}, you have {papers} paper(s) to retake. The next supplementary exam is in June 2027; register from the student portal before the window closes.',
});

/* Which programmes are published and which results are held, for this session */
let published = new Set<string>();
let held: Record<string, string> = {};
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
const sub = (f: () => void) => (subs.add(f), () => subs.delete(f));
export const usePublished = () => useSyncExternalStore(sub, () => published);
export const useHeld = () => useSyncExternalStore(sub, () => held);
export function publishProgramme(id: string) {
  published = new Set([...published, id]);
  emit();
  return () => {
    published = new Set([...published].filter((x) => x !== id));
    emit();
  };
}
export function holdResults(ids: string[], reason: string) {
  held = { ...held, ...Object.fromEntries(ids.map((i) => [i, reason])) };
  emit();
  return () => {
    held = Object.fromEntries(Object.entries(held).filter(([k]) => !ids.includes(k)));
    emit();
  };
}

const OUTCOME = { pass: 'Pass', grace: 'Pass with grace', fail: 'Fail', absent: 'Absent' } as const;
const rec = (r: ResultRow, i: number): Recipient => ({
  id: i,
  name: r.name,
  prog: r.roll,
  val: r.outcome === 'fail' || r.outcome === 'absent' ? `${r.papers.filter((q) => !q.pass).length}` : OUTCOME[r.outcome],
  last: '—',
});
const aim = (it: ActionItem, rows: ResultRow[]) => forRecipients(it, rows.map(rec));

/** Student-level actions. Primary first; the backlog notice goes only to those with a paper to retake. */
export function resultActions(rows: ResultRow[], heldNow: Record<string, string>): ActionItem[] {
  if (!rows.length) return [];
  const backlog = rows.filter((r) => r.outcome === 'fail' || r.outcome === 'absent');
  const holdable = rows.filter((r) => !heldNow[r.studentId]);
  const out = [aim(NOTIFY_OUT, rows), aim(REVAL, rows)];
  if (backlog.length) out.push(forRecipients(BACKLOG, backlog.map(rec), `${backlog.length} with a paper to retake`));
  if (holdable.length) out.push(aim(HOLD, holdable));
  return out;
}

/** Programme-level actions, on one programme */
export function programmeActions(p: ProgRow, isPublished: boolean): ActionItem[] {
  const out: ActionItem[] = [];
  if (!isPublished) out.push(PUBLISH(p));
  out.push({ ...NOTIFY_OUT, key: `rs-out-${p.id}`, count: p.students, people: undefined, affected: `${p.students} students`, segment: `${p.name} · ${p.students} students` });
  out.push({ ...REVAL, key: `rs-reval-${p.id}`, count: p.students, people: undefined, affected: `${p.students} students`, segment: `${p.name} · ${p.students} students` });
  out.push({ ...BACKLOG, key: `rs-backlog-${p.id}`, count: p.backlogs, people: undefined, affected: `${p.backlogs} students`, segment: `${p.name} · ${p.backlogs} with a paper to retake` });
  return out;
}
