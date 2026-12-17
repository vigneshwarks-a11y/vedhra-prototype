import { defineAction, forRecipients, type ActionItem, type Recipient } from '@/screens/admin/kit/actionCatalogue';
import { facultyById, loadOf, type useCampus } from '@/store/campus';
import type { Offering } from '@/data/admin/campus.sample';

/* Actions on Teaching assignments (Phase 2A). Recipients are the courses picked; faculty notices go to their teachers. */
const courses = { noun: 'courses' } as const;
const ASSIGN = { ...defineAction({ id: 'as-assign', type: 'assign', title: 'Assign faculty', audience: 'faculty', progHead: 'Course', col: 'Hours a week', template: 'Dear faculty member, you have been assigned {programme} for the coming term. Please check your load in Teaching assignments and tell us this week if anything needs to change.' }), ...courses, sentLabel: 'Faculty assigned' };
const REASSIGN = { ...defineAction({ id: 'as-reassign', type: 'assign', title: 'Reassign load', audience: 'faculty', progHead: 'Course', col: 'Current teacher', template: 'Dear faculty member, {programme} has moved to you to balance teaching load for the coming term. Please check your load in Teaching assignments.' }), ...courses, sentLabel: 'Load reassigned' };
const GUEST = {
  ...defineAction({
    id: 'as-guest',
    type: 'request',
    title: 'Request guest faculty',
    audience: 'staff',
    progHead: 'Course',
    col: 'Hours a week',
    ownerOptions: ['HR · Recruitment'],
    due: '31 Dec',
    template: 'Dear HR team, we have no teacher for these courses next term and our own faculty are at their cap. Please shortlist guest faculty and reply by {due date}.',
  }),
  ...courses,
  sentLabel: 'Request sent to HR',
};
const NOTIFY = defineAction({
  id: 'as-notify',
  type: 'notify',
  title: 'Notify faculty of their load',
  audience: 'faculty',
  progHead: 'Department',
  col: 'Load',
  fields: ['name'],
  template: 'Dear {name}, your teaching load for the coming term is in Teaching assignments. Please check your courses and tell us this week if anything needs to change.',
});
const ESCALATE = {
  ...defineAction({
    id: 'as-escalate',
    type: 'escalate',
    title: 'Escalate unfilled courses to the Registrar',
    audience: 'staff',
    progHead: 'Course',
    col: 'Hours a week',
    template: 'Dear Registrar, these courses still have no teacher for the coming term and are past our target date. Please help us fill them this week.',
  }),
  ...courses,
  sentLabel: 'Escalated to the Registrar',
};

type CampusState = ReturnType<typeof useCampus>;
export type AssignCtx = { campus: CampusState; termId: string };
const fname = (id: string | null | undefined, c: CampusState) => facultyById(id, c)?.name ?? 'No teacher yet';
const rec = (o: Offering, i: number, c: CampusState): Recipient => ({ id: i, name: o.title, prog: o.code, val: `${o.hours} h`, last: fname(o.teacher, c) });

export const overBy = (o: Offering, x: AssignCtx) => {
  const t = facultyById(o.teacher, x.campus);
  return t ? Math.max(0, loadOf(t.id, x.termId, x.campus) - t.cap) : 0;
};

/** Primary first. What can be done depends on what the courses are: open, or taught by someone over their cap. */
export function assignmentActions(rows: Offering[], x: AssignCtx): ActionItem[] {
  if (!rows.length) return [];
  const open = rows.filter((o) => !o.teacher);
  const over = rows.filter((o) => overBy(o, x) > 0);
  const taught = rows.filter((o) => o.teacher);
  const depts = new Set(rows.map((o) => o.dept));
  const pool = x.campus.faculty.filter((f) => depts.has(f.dept));
  const spare = pool.filter((f) => loadOf(f.id, x.termId, x.campus) < f.cap).map((f) => f.name);
  const out: ActionItem[] = [];
  const aim = (it: ActionItem, os: Offering[], names: string[]) =>
    forRecipients(
      { ...it, assignTo: names.length ? names : undefined, owner: names[0] ?? '' },
      os.map((o, i) => rec(o, i, x.campus)),
      `${os.length} ${os.length === 1 ? 'course' : 'courses'}`,
    );
  if (open.length) out.push(aim(ASSIGN, open, spare.length ? spare : pool.map((f) => f.name)));
  if (over.length) out.push(aim(REASSIGN, over, spare));
  if (open.length) out.push(aim(GUEST, open, ['HR · Recruitment']));
  if (taught.length) {
    const seen = new Map<string, Recipient>();
    taught.forEach((o) => {
      const f = facultyById(o.teacher, x.campus);
      if (f && !seen.has(f.id)) seen.set(f.id, { id: seen.size, name: f.name, prog: f.dept, val: `${loadOf(f.id, x.termId, x.campus)} of ${f.cap} h`, last: '—' });
    });
    out.push(forRecipients(NOTIFY, [...seen.values()], `${seen.size} faculty`));
  }
  if (open.length)
    out.push(
      forRecipients(
        ESCALATE,
        open.map((o, i) => rec(o, i, x.campus)),
        `${open.length} unfilled ${open.length === 1 ? 'course' : 'courses'}`,
      ),
    );
  return out;
}
