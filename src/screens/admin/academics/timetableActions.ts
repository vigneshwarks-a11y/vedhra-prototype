import { defineAction, forRecipients, type ActionItem, type Recipient } from '@/screens/admin/kit/actionCatalogue';

/* Actions on Timetable clashes and gaps (Phase 2A). Issues are sample data for the prototype. */
export type Issue = { id: number; kind: 'Room clash' | 'Cohort clash' | 'No teacher' | 'No room'; slot: string; code: string; title: string; detail: string; students: number; faculty: string };
export const ISSUES: Issue[] = [
  // Even 2027, B.Tech CS Semester 6: the courses of the timetable the agent builds (timetableModel COURSES)
  { id: 0, kind: 'Room clash', slot: 'Mon 11:00', code: 'CS-603', title: 'Computer Networks', detail: 'BLR-A206 is also booked by B.Tech IT Semester 4', students: 62, faculty: 'Prof. Rahul Shetty' },
  { id: 1, kind: 'Cohort clash', slot: 'Thu 11:00', code: 'CS-605', title: 'Elective: Cloud Computing or NLP', detail: 'Overlaps the Machine Learning lecture for 31 students', students: 58, faculty: 'Dr. Vivek Iyer / Dr. Sara Thomas' },
  { id: 2, kind: 'No teacher', slot: 'Wed 14:00', code: 'CS-604', title: 'Software Engineering', detail: 'No teacher assigned for Even 2027', students: 64, faculty: 'Unassigned' },
  { id: 3, kind: 'No room', slot: 'Fri 11:00', code: 'CS-602L', title: 'Machine Learning Lab', detail: 'No lab free at this time', students: 32, faculty: 'Dr. Kavya Menon' },
];

export const FIX_OWNERS = ['Dr. Suresh Rao', 'Dr. Meenakshi Iyer', 'Timetable coordinator'];
const noun = { noun: 'classes' } as const;

const FIX = {
  ...defineAction({
    id: 'tt-fix',
    type: 'assign',
    title: 'Assign clash fix',
    audience: 'faculty',
    progHead: 'Slot',
    col: 'Issue',
    ownerOptions: FIX_OWNERS,
    owner: FIX_OWNERS[0],
    template: 'Hi {name}, you have been asked to fix a timetable clash for {course}. Please resolve it by {due date}.',
    fields: ['name', 'course', 'due date'],
  }),
  ...noun,
  sentLabel: 'Fix assigned',
};
const NOTIFY_FAC = {
  ...defineAction({
    id: 'tt-notify-fac',
    type: 'notify',
    title: 'Notify affected faculty',
    audience: 'faculty',
    progHead: 'Slot',
    col: 'Issue',
    fields: ['name', 'course'],
    template: 'Dear {name}, there is a change to your timetable for {course}. Please check Timetable in the portal for the new slot and room.',
  }),
  noun: 'faculty',
  sentLabel: 'Notice sent',
};
const NOTIFY_STU = defineAction({
  id: 'tt-notify-stu',
  type: 'notify',
  title: 'Notify affected students',
  audience: 'students',
  progHead: 'Course',
  col: 'Issue',
  fields: ['name', 'course'],
  template: 'Hi {name}, there is a change to the timetable for {course}. Please check Timetable in the student portal for the new slot and room.',
});
const SWAP = {
  ...defineAction({
    id: 'tt-swap',
    type: 'request',
    title: 'Request room swap',
    audience: 'staff',
    progHead: 'Slot',
    col: 'Issue',
    ownerOptions: ['Estate office', 'Exam cell'],
    due: '19 Dec',
    template: 'Dear {name}, one of our classes needs a different room. Please arrange a swap and reply by {due date}.',
  }),
  ...noun,
  sentLabel: 'Room swap requested',
};
export const PUBLISH_TT = {
  // Impact of ₹0.03 Cr (printing, signage, re-issuing timetables) sits above the dept head's ₹2 lakh limit, so it needs the Registrar
  ...defineAction({
    id: 'tt-publish',
    type: 'update',
    title: 'Publish timetable',
    audience: 'students',
    count: 284,
    impactCr: 0.03,
    segment: 'Even 2027 · 284 students, 5 faculty',
    progHead: 'Programme',
    col: 'Status',
    updateField: { label: 'Timetable status', options: ['Published'] },
  }),
  sentLabel: 'Timetable published',
} as ActionItem;

const rec = (x: Issue): Recipient => ({ id: x.id, name: x.faculty, prog: `${x.code} · ${x.slot}`, val: x.kind, last: '—' });
const aim = (it: ActionItem, xs: Issue[], seg?: string) => forRecipients(it, xs.map(rec), seg ?? `${xs.length} ${xs.length === 1 ? 'class' : 'classes'}`);

/** Primary first. Clashes get a fix owner; gaps get a room swap request or a teacher. */
export function timetableActions(xs: Issue[]): ActionItem[] {
  if (!xs.length) return [];
  const withFaculty = xs.filter((x) => x.faculty !== 'Unassigned');
  const out = [aim(FIX, xs)];
  if (withFaculty.length) out.push(aim(NOTIFY_FAC, withFaculty));
  const students = xs.reduce((n, x) => n + x.students, 0);
  out.push(
    forRecipients(
      NOTIFY_STU,
      xs.map((x) => ({ id: x.id, name: `Semester students, ${x.code}`, prog: x.code, val: `${x.students} students`, last: '—' })),
      `${students} students in ${xs.length} ${xs.length === 1 ? 'class' : 'classes'}`,
    ),
  );
  const rooms = xs.filter((x) => x.kind === 'Room clash' || x.kind === 'No room');
  if (rooms.length) out.push(aim(SWAP, rooms));
  return out;
}
