import { DAYS, cohortOf, examById, slotLabel, type Exam } from '@/data/admin/examSchedule.sample';
import type { Placements } from './engine';

/** Seating is derived, not stored: the same placements always give the same seat for the same roll number. */
const PREFIX: Record<string, string> = { mba1: 'MB1', mba2: 'MB2', mamsc: 'MS', bba1: 'BB1', bba2: 'BB2', bab3: 'BA3', ug4: 'U4' };
const hash = (t: string) => [...t].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7) >>> 0;
export const rollOf = (cohort: string, k: number) => `${PREFIX[cohort] ?? 'ST'}-${String(k).padStart(4, '0')}`;

/** Roll numbers of the students sitting an exam, in roll order */
export function rollsOf(e: Exam): string[] {
  const total = cohortOf(e.cohort).students;
  const start = hash(e.id) % total;
  const ks = Array.from({ length: Math.min(e.students, total) }, (_, j) => ((start + j) % total) + 1).sort((a, b) => a - b);
  return ks.map((k) => rollOf(e.cohort, k));
}

export type SeatRow = { day: number; slot: 'M' | 'E'; room: string; capacity: number; examId: string; rolls: string[] };
/** One row per room booking: who sits there, in seat order */
export function seatRows(pl: Placements): SeatRow[] {
  const out: SeatRow[] = [];
  Object.entries(pl).forEach(([id, p]) => {
    const e = examById(id);
    if (!e) return;
    const rolls = rollsOf(e);
    let at = 0;
    p.rooms.forEach((r) => {
      out.push({ day: p.day, slot: p.slot, room: r.room, capacity: r.seats, examId: id, rolls: rolls.slice(at, at + r.students) });
      at += r.students;
    });
  });
  return out.sort((a, b) => a.day - b.day || slotCmp(a.slot, b.slot) || a.room.localeCompare(b.room, undefined, { numeric: true }));
}

const q = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
/** Download the seating plan as a CSV file (built in the browser) */
export function downloadSeating(rows: SeatRow[], file: string) {
  const lines = [['Date', 'Slot', 'Exam', 'Course', 'Room', 'Seat', 'Roll number'].map(q).join(',')];
  rows.forEach((r) => {
    const e = examById(r.examId)!;
    r.rolls.forEach((roll, i) => lines.push([DAYS[r.day], slotLabel(r.slot), e.code, e.name, r.room, i + 1, roll].map(q).join(',')));
  });
  const url = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = file;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/** Morning before evening */
export const slotCmp = (a: string, b: string) => (a === b ? 0 : a === 'M' ? -1 : 1);

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
