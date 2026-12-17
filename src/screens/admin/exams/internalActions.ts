import { useSyncExternalStore } from 'react';
import { defineAction, forRecipients, type ActionItem } from '@/screens/admin/kit/actionCatalogue';
import { MARKS_DUE, STATUS_LABEL, blocking, checksOf, statusOf, submissionOf, teacherName, waitingForMe, type IMCourse } from '@/store/internalMarks';

/* Actions on Internal marks (Phase 1B). Recipients are courses: name is the teacher, the course column is the code. */
export const RETURN_REASONS = ['Marks missing for some students', 'A mark is above the maximum', 'Component totals do not add up', 'Marks do not match the register'];
const batches = { noun: 'batches' } as const;

const REMIND = defineAction({
  id: 'im-remind',
  type: 'notify',
  title: 'Remind faculty',
  audience: 'faculty',
  progHead: 'Course',
  col: 'Status',
  due: MARKS_DUE,
  fields: ['name', 'due date'],
  template: 'Dear {name}, internal marks for your course are due on {due date}. Please enter them and submit in the portal.',
});
const APPROVE = { ...defineAction({ id: 'im-approve', type: 'approve', title: 'Approve batch', audience: 'faculty', progHead: 'Course', col: 'Status' }), ...batches, sentLabel: 'Approved and sent to the exam cell' };
const RETURN = {
  ...defineAction({ id: 'im-return', type: 'update', title: 'Return for correction', audience: 'faculty', progHead: 'Course', col: 'Status', updateField: { label: 'Reason for returning', options: RETURN_REASONS } }),
  ...batches,
  sentLabel: 'Returned for correction',
};
const LOCK = {
  ...defineAction({ id: 'im-lock', type: 'update', title: 'Lock marks', audience: 'faculty', progHead: 'Course', col: 'Status', updateField: { label: 'Marks status', options: ['Locked'] } }),
  ...batches,
  sentLabel: 'Marks locked',
};

/* Locked marks for this session */
let locked = new Set<string>();
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
export const useLocked = () =>
  useSyncExternalStore(
    (f) => (subs.add(f), () => subs.delete(f)),
    () => locked,
  );
export function lockMarks(codes: string[]) {
  locked = new Set([...locked, ...codes]);
  emit();
  return () => {
    locked = new Set([...locked].filter((c) => !codes.includes(c)));
    emit();
  };
}

const rec = (c: IMCourse, i: number) => ({ id: i, name: teacherName(c), prog: c.code, val: STATUS_LABEL[statusOf(c)], last: '—' });
const aim = (it: ActionItem, cs: IMCourse[]) => forRecipients(it, cs.map(rec), `${cs.length} ${cs.length === 1 ? 'batch' : 'batches'}`);

/** What can be done to these courses. Primary first. */
export function internalActions(courses: IMCourse[], lockedNow: Set<string>): ActionItem[] {
  const st = (c: IMCourse) => statusOf(c);
  const waiting = courses.filter((c) => waitingForMe(st(c)));
  const approvable = waiting.filter((c) => {
    const sub = submissionOf(c);
    return !!sub && blocking(checksOf(c, sub.values)).length === 0;
  });
  const missing = courses.filter((c) => st(c) === 'not-submitted');
  const lockable = courses.filter((c) => st(c) === 'approved' && !lockedNow.has(c.code));
  const out: ActionItem[] = [];
  if (approvable.length) out.push(aim(APPROVE, approvable));
  if (waiting.length) out.push(aim(RETURN, waiting));
  if (missing.length) out.push(aim(REMIND, missing));
  if (lockable.length) out.push(aim(LOCK, lockable));
  return out;
}
