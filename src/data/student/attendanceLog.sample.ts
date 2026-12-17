/* Student attendance log + leave requests. Same week as timetable.sample (Mon 30 Nov 2026 · today Wed 2 Dec 10:40). */
import { weekSlots, TODAY, NOW, fmt, type Slot } from './timetable.sample';
import { studentCourses } from './courses.sample';

export type LogStatus = 'Present' | 'Absent' | 'Late' | 'Duty leave' | 'Upcoming';
export type LogRow = { id: string; iso: string; date: Date; week: number; course: string; courseId: string; time: string; room: string; faculty: string; kind: Slot['kind']; status: LogStatus };

export const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const dayLabel = (d: Date) => d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
export const isoLabel = (v: string) => dayLabel(new Date(`${v}T00:00`));
const dateOf = (week: number, day: number) => new Date(2026, 10, 30 + week * 7 + day);

const courseIdFor = (title: string) => {
  const t = title.replace(' Lab', '').replace(' tutorial', '');
  const hit = studentCourses.find((c) => c.title === t || c.title.startsWith(t) || (t === 'Database Mgmt Systems' && c.title.startsWith('Database')) || (t === 'Discrete Maths' && c.title.startsWith('Discrete')));
  return hit?.id ?? studentCourses[0].id;
};
export const courseTitleOf = (id: string) => studentCourses.find((c) => c.id === id)?.title ?? id;

function statusOf(week: number, slot: Slot, day: number): LogStatus {
  if (week > 0 || (week === 0 && (day > TODAY || (day === TODAY && slot.start >= NOW)))) return 'Upcoming';
  if (week === 0 && slot.id === 'm2') return 'Absent'; // OS Mon 30 Nov
  if (week === -1 && slot.id === 'f3') return 'Absent'; // OS lab Fri 27 Nov
  if (week === -1 && slot.id === 'w1') return 'Absent'; // OS Wed 25 Nov
  if (week === -2 && slot.id === 't3') return 'Duty leave';
  const h = slot.id.split('').reduce((a, c) => a + c.charCodeAt(0), 0) + Math.abs(week) * 7;
  const m = h % 13;
  return m === 0 ? 'Absent' : m === 6 ? 'Late' : 'Present';
}

export const slotsFor = (week: number): LogRow[] =>
  weekSlots
    .map((sl) => {
      const date = dateOf(week, sl.day);
      return {
        id: `${week}-${sl.id}`,
        iso: iso(date),
        date,
        week,
        course: sl.title,
        courseId: courseIdFor(sl.title),
        time: `${fmt(sl.start)}–${fmt(sl.end)}`,
        room: sl.room,
        faculty: sl.who ?? '',
        kind: sl.kind,
        status: statusOf(week, sl, sl.day),
      } satisfies LogRow;
    })
    .sort((a, b) => a.iso.localeCompare(b.iso) || a.time.localeCompare(b.time));

export const WEEK_MIN = -4;
export const WEEK_MAX = 1;
export const weekRange = (week: number) => `${dayLabel(dateOf(week, 0))} to ${dayLabel(dateOf(week, 4))}`;

/** ~50 most recent held sessions, newest first */
export const dateWiseRows: LogRow[] = [0, -1, -2, -3, -4]
  .flatMap((w) => slotsFor(w))
  .filter((r) => r.status !== 'Upcoming')
  .sort((a, b) => b.iso.localeCompare(a.iso) || b.time.localeCompare(a.time))
  .slice(0, 50);

/** Classes that fall on a date (weekday template of the timetable) */
export function classesOn(isoDate: string, half: LeaveLength = 'full'): { iso: string; course: string; courseId: string; time: string; room: string }[] {
  const d = new Date(`${isoDate}T00:00`);
  const day = (d.getDay() + 6) % 7;
  if (day > 4) return [];
  return weekSlots
    .filter((s) => s.day === day && (half === 'full' || (half === 'first' ? s.start < 12 : s.start >= 12)))
    .sort((a, b) => a.start - b.start)
    .map((s) => ({ iso: isoDate, course: s.title, courseId: courseIdFor(s.title), time: `${fmt(s.start)}–${fmt(s.end)}`, room: s.room }));
}

/* ── Leave ── */
export const LEAVE_TYPES = ['Medical', 'Personal', 'Duty / OD', 'Family emergency', 'Academic', 'Other'] as const;
export type LeaveType = (typeof LEAVE_TYPES)[number];
export type LeaveLength = 'full' | 'first' | 'second';
export type LeaveStatus = 'Pending' | 'Approved' | 'Rejected';
export type Leave = { id: string; type: LeaveType; from: string; to: string; length: LeaveLength; days: number; reason: string; attachments: string[]; status: LeaveStatus; approver: string; sent: string };

export function countDays(from: string, to: string, length: LeaveLength) {
  if (!from || !to || to < from) return 0;
  let n = 0;
  for (let d = new Date(`${from}T00:00`); iso(d) <= to; d.setDate(d.getDate() + 1)) if (d.getDay() % 6 !== 0) n++;
  return length === 'full' ? n : n * 0.5;
}

let leaves: Leave[] = [
  { id: 'l2', type: 'Personal', from: '2026-11-19', to: '2026-11-20', length: 'full', days: 2, reason: 'Cousin’s wedding in Pune', attachments: [], status: 'Rejected', approver: 'Dr. Rao (HOD)', sent: '2026-11-16' },
  {
    id: 'l1',
    type: 'Medical',
    from: '2026-11-10',
    to: '2026-11-10',
    length: 'full',
    days: 1,
    reason: 'Fever and doctor visit',
    attachments: ['Medical certificate.pdf'],
    status: 'Approved',
    approver: 'Dr. Rao (HOD)',
    sent: '2026-11-10',
  },
];
export const getLeaves = () => leaves;
export const getLeave = (id?: string) => leaves.find((l) => l.id === id);
export const addLeave = (l: Omit<Leave, 'id' | 'status' | 'approver' | 'sent'>) => {
  const row: Leave = { ...l, id: `l${Date.now()}`, status: 'Pending', approver: 'Dr. Rao (HOD)', sent: '2026-12-02' };
  leaves = [row, ...leaves];
  return row;
};
export const updateLeave = (id: string, patch: Partial<Leave>) => {
  leaves = leaves.map((l) => (l.id === id ? { ...l, ...patch } : l));
};
export const removeLeave = (id: string) => {
  leaves = leaves.filter((l) => l.id !== id);
};
export const DUTY_PREFILL = {
  type: 'Duty / OD' as LeaveType,
  from: '2026-12-04',
  to: '2026-12-04',
  length: 'full' as LeaveLength,
  reason: 'Representing Ken University at the inter-college debate',
  attachments: ['Debate Society invitation.pdf'],
};
