import { defineAction, forRecipients, type ActionItem, type Recipient } from '@/screens/admin/kit/actionCatalogue';
import { UNMARKED, pctText, type AttRow } from './attendanceRows';

/* Actions on the Attendance screens (Phase 1B). Built from the rows the admin picked. */
const NOTIFY = defineAction({
  id: 'att-notify',
  type: 'notify',
  title: 'Notify students',
  audience: 'students',
  progHead: 'Course',
  col: 'Attendance',
  fields: ['name', 'attendance'],
  template: 'Hi {name}, your attendance is {attendance}, below the 75% needed to sit the exam. Please attend every class from now on and speak to your mentor if you need support.',
});
const PARENTS = defineAction({
  id: 'att-parents',
  type: 'notify',
  title: 'Notify parents',
  audience: 'parents',
  progHead: 'Course',
  col: 'Attendance',
  fields: ['name', 'attendance'],
  template: 'Dear {name}, attendance is {attendance}, below the 75% needed to sit the exam. Please talk to your ward and contact the department if there is a reason.',
});
const REMEDIAL = defineAction({
  id: 'att-remedial',
  type: 'schedule',
  title: 'Schedule remedial classes',
  audience: 'students',
  progHead: 'Course',
  col: 'Attendance',
  due: '23 Dec',
  template: 'Dear {name}, remedial classes to make up your attendance start on {due date}. Please confirm your slot.',
});
const CONDONE = defineAction({
  id: 'att-condone',
  type: 'request',
  title: 'Open condonation window',
  audience: 'students',
  progHead: 'Course',
  col: 'Attendance',
  due: '24 Dec',
  template: 'Dear {name}, if you were away on medical or official leave, please upload your certificate or letter by {due date} so the Principal can consider condonation.',
});
const UNMARKED_NOTIFY = defineAction({
  id: 'att-unmarked',
  type: 'notify',
  title: 'Notify faculty with unmarked classes',
  audience: 'faculty',
  progHead: 'Department',
  col: 'Unmarked',
  fields: ['name', 'sessions'],
  template: 'Dear {name}, you have {sessions} classes with no attendance marked. Please mark them in the portal today; shortage lists depend on it.',
});

const rec = (r: AttRow, i: number, parent = false): Recipient => ({ id: i, name: parent ? `Parent of ${r.name}` : r.name, prog: r.course, val: pctText(r.pct), last: '—' });

/** Primary first. Condonation goes only to students with leave on record. */
export function attendanceActions(rows: AttRow[]): ActionItem[] {
  if (!rows.length) return [];
  const leave = rows.filter((r) => r.cases.length);
  const out = [
    forRecipients(
      NOTIFY,
      rows.map((r, i) => rec(r, i)),
    ),
    forRecipients(
      PARENTS,
      rows.map((r, i) => rec(r, i, true)),
    ),
    forRecipients(
      REMEDIAL,
      rows.map((r, i) => rec(r, i)),
    ),
  ];
  if (leave.length)
    out.push(
      forRecipients(
        CONDONE,
        leave.map((r, i) => rec(r, i)),
        `${leave.length} with leave on record`,
      ),
    );
  return out;
}

/** Faculty with unmarked classes, all preselected */
export const unmarkedAction = (): ActionItem =>
  forRecipients(
    UNMARKED_NOTIFY,
    UNMARKED.map((u, i) => ({ id: i, name: u.name, prog: 'Psychology', val: String(u.classes), last: `Oldest ${u.oldest}` })),
    `${UNMARKED.reduce((n, u) => n + u.classes, 0)} classes unmarked`,
  );
