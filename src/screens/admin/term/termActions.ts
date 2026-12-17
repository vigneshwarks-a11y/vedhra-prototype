import { defineAction, type ActionItem, type Recipient } from '@/screens/admin/kit/actionCatalogue';
import type { AdminRoleId } from '@/screens/admin/adminRole';
import type { Faculty, Term } from '@/data/admin/campus.sample';

/* Actions on Term and calendar (Phase 3A). Rows are the dates of the next term plus the deadlines coming up in this one.
   The overlap and the deadlines are invented sample data for the prototype. */
export type CalRow = { id: string; label: string; when: string; term: string; kind: 'date' | 'deadline'; status: 'Confirmed' | 'Unconfirmed' | 'Overlap' | 'Due soon'; note?: string };

export function calendarRows(next: Term, current: Term): CalRow[] {
  const dates: CalRow[] = next.keyDates.map(([label, when], i) => ({
    id: `d${i}`,
    label,
    when,
    term: next.name,
    kind: 'date',
    status: label === 'Mid-semester exams' ? 'Overlap' : label === 'Last teaching day' ? 'Unconfirmed' : 'Confirmed',
    note: label === 'Mid-semester exams' ? 'Overlaps the inter-college sports week (24 to 25 Feb)' : undefined,
  }));
  return [
    ...dates,
    { id: 'k0', label: 'Internal marks due', when: 'Fri 4 Dec', term: current.name, kind: 'deadline', status: 'Due soon', note: 'Pending from 3 of 5 faculty' },
    { id: 'k1', label: 'Attendance condonation requests close', when: 'Mon 30 Nov', term: current.name, kind: 'deadline', status: 'Due soon' },
    { id: 'k2', label: 'Department date confirmations', when: 'Mon 30 Nov', term: next.name, kind: 'deadline', status: 'Due soon', note: `${next.name} dates` },
  ];
}

export const TASK_OWNERS = ['Dr. Suresh Rao', 'Dr. Meenakshi Iyer', 'Exam cell', 'Timetable coordinator'];
export const taskName = (r: CalRow) => (r.status === 'Overlap' ? 'Fix exam week overlap' : r.kind === 'deadline' ? `Chase ${r.label.toLowerCase()}` : `Confirm ${r.label.toLowerCase()}`);
const list = (rows: CalRow[]) => rows.map((r) => `${r.label}: ${r.when}`).join('; ');
const ids = (rows: CalRow[]) => rows.map((r) => r.id).join(',');
export const rowIdsOf = (it: ActionItem) => (it.key.split(':')[1] ?? '').split(',').filter(Boolean);

export const PUBLISH_CAL = (term: Term, students: number, faculty: number) =>
  ({
    // Impact of ₹0.03 Cr (printing, notices, re-issuing the academic diary) is over the dept head's ₹2 lakh limit, so it goes to the Registrar
    ...defineAction({
      id: 'tc-publish',
      type: 'update',
      title: 'Publish term calendar',
      audience: 'students',
      count: students,
      impactCr: 0.03,
      segment: `${term.name} · ${students} students, ${faculty} faculty`,
      progHead: 'Programme',
      col: 'Status',
      updateField: { label: 'Calendar status', options: ['Published'] },
    }),
    sentLabel: 'Term calendar published',
  }) as ActionItem;

type Ctx = { students: number; faculty: Faculty[]; role: AdminRoleId; next: Term };
const fac = (fs: Faculty[], val: string): Recipient[] => fs.map((f, i) => ({ id: i, name: f.name, prog: f.designation, val, last: '—' }));
const DEPT_OFFICES = ['Computing', 'Business', 'Law', 'Civil', 'Mechanical', 'ECE'];

/** Primary first. Dates lead with the change notice; deadlines lead with the reminder. */
export function calendarActions(rows: CalRow[], c: Ctx): ActionItem[] {
  if (!rows.length) return [];
  const dates = rows.filter((r) => r.kind === 'date');
  const deadlines = rows.filter((r) => r.kind === 'deadline');
  const out: Record<string, ActionItem> = {};
  if (dates.length) {
    const what = dates.map((r) => `${r.label} is now ${r.when}`).join('; ');
    out.stu = {
      ...defineAction({
        id: `tc-notify-stu:${ids(dates)}`,
        type: 'notify',
        title: 'Notify students of a date change',
        audience: 'students',
        count: c.students,
        progHead: 'Programme',
        col: 'Date',
        segment: `${c.next.name} · ${c.students} students`,
        fields: ['name', 'programme'],
        template: `Hi {name}, the ${c.next.name} calendar has changed: ${what}. Please check the updated academic calendar in the student portal and plan around it.`,
      }),
    };
    out.fac = defineAction({
      id: `tc-notify-fac:${ids(dates)}`,
      type: 'notify',
      title: 'Notify faculty of a date change',
      audience: 'faculty',
      recipients: fac(c.faculty, dates[0].when),
      segment: `${c.faculty.length} Psychology faculty`,
      progHead: 'Role',
      col: 'Date',
      fields: ['name'],
      template: `Dear {name}, the ${c.next.name} calendar has changed: ${what}. Please adjust your teaching plan and assessment schedule, and check the calendar under Term and calendar.`,
    });
    out.confirm = {
      ...defineAction({
        id: `tc-confirm:${ids(dates)}`,
        type: 'request',
        title: 'Request departments to confirm dates',
        audience: 'staff',
        recipients: c.role === 'dept' ? fac(c.faculty, 'Not confirmed') : DEPT_OFFICES.map((d, i) => ({ id: i, name: `${d} department office`, prog: d, val: 'Not confirmed', last: '—' })),
        progHead: c.role === 'dept' ? 'Role' : 'Department',
        col: 'Status',
        due: 'Mon 30 Nov',
        segment: c.role === 'dept' ? `${c.faculty.length} Psychology faculty` : `${DEPT_OFFICES.length} department offices`,
        fields: ['name', 'due date'],
        template: `Dear {name}, please confirm your department's dates for ${c.next.name} (${list(dates)}) by {due date}. Tell us about any clash with your own events so we can fix it before the calendar is published.`,
      }),
      sentLabel: 'Confirmation requested',
    };
  }
  out.assign = {
    ...defineAction({
      id: `tc-assign:${ids(rows)}`,
      type: 'assign',
      title: 'Assign a calendar task',
      audience: 'staff',
      recipients: rows.map((r, i) => ({ id: i, name: taskName(r), prog: r.term, val: r.when, last: '—' })),
      progHead: 'Term',
      col: 'Date',
      segment: `${rows.length} ${rows.length === 1 ? 'task' : 'tasks'}`,
      ownerOptions: TASK_OWNERS,
      owner: TASK_OWNERS[0],
      fields: ['name'],
      template: 'Hi, a term calendar task has been assigned to you: {name}. Please finish it before its date and mark it done under Term and calendar.',
    }),
    noun: 'tasks',
    sentLabel: 'Task assigned',
  };
  if (deadlines.length)
    out.remind = {
      ...defineAction({
        id: `tc-remind:${ids(deadlines)}`,
        type: 'notify',
        title: 'Remind about upcoming deadlines',
        audience: 'faculty',
        recipients: fac(c.faculty.slice(0, 3), 'Pending'),
        progHead: 'Role',
        col: 'Status',
        fields: ['name'],
        segment: '3 of 5 faculty with work pending',
        template: `Dear {name}, a reminder of what is due soon: ${list(deadlines)}. Please complete it in the faculty portal before the date so nothing is held up.`,
      }),
      sentLabel: 'Reminder sent',
    };
  const order = deadlines.length && !dates.length ? ['remind', 'assign'] : ['stu', 'fac', 'confirm', 'assign', 'remind'];
  return order.map((k) => out[k]).filter(Boolean);
}
