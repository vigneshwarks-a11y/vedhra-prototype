import { COHORTS, DAYS, EXAMS, FACULTY, ROOMS, TOTAL_SEATS, cohortOf, examById, slotLabel, unfitOf, type Level } from '@/data/admin/examSchedule.sample';
import { ALL_CELLS, cellKey, conflictsOf, loadOf, statsOf, type Placements } from './engine';

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0);

/** Everything the reports show, derived from the placements of the chosen parts */
export function buildReport(all: Placements, parts: Level[]) {
  const pl: Placements = Object.fromEntries(Object.entries(all).filter(([id]) => parts.includes(examById(id)?.level as Level)));
  const scope = EXAMS.filter((e) => parts.includes(e.level));
  const stats = statsOf(pl, parts);
  const load = loadOf(pl);
  const booked = Object.values(pl).reduce((n, p) => n + p.rooms.reduce((m, r) => m + r.seats, 0), 0);
  const seated = Object.values(pl).reduce((n, p) => n + p.rooms.reduce((m, r) => m + r.students, 0), 0);

  const cells = ALL_CELLS.map((c) => {
    const l = load[cellKey(c.day, c.slot)];
    return { ...c, exams: l.exams.length, students: l.students, seats: l.seats, use: pct(l.seats, TOTAL_SEATS) };
  });

  const cohorts = COHORTS.filter((c) => parts.includes(c.level)).map((c) => {
    const mine = scope.filter((e) => e.cohort === c.id);
    const placed = mine.filter((e) => pl[e.id]);
    const days = placed.map((e) => pl[e.id].day);
    return { c, total: mine.length, placed: placed.length, backlog: mine.length - placed.length, first: days.length ? Math.min(...days) : -1, last: days.length ? Math.max(...days) : -1 };
  });

  const rooms = ROOMS.map((r) => {
    let bookings = 0;
    let students = 0;
    Object.values(pl).forEach((p) =>
      p.rooms.forEach((x) => {
        if (x.room === r.name) {
          bookings++;
          students += x.students;
        }
      }),
    );
    return { name: r.name, seats: r.seats, bookings, students, fill: pct(students, r.seats * bookings) };
  });

  const duty = new Map<string, { n: number; days: Set<number> }>();
  Object.values(pl).forEach((p) =>
    p.invigilators.forEach((f) => {
      const d = duty.get(f) ?? { n: 0, days: new Set<number>() };
      d.n++;
      d.days.add(p.day);
      duty.set(f, d);
    }),
  );
  const faculty = [...duty.entries()].map(([name, d]) => ({ name, duties: d.n, days: d.days.size })).sort((a, b) => b.duties - a.duties || a.name.localeCompare(b.name));

  const byDay = DAYS.map((label, day) => {
    const mine = Object.values(pl).filter((p) => p.day === day);
    return {
      label,
      exams: mine.length,
      rooms: mine.reduce((n, p) => n + p.rooms.length, 0),
      students: mine.reduce((n, p) => n + p.rooms.reduce((m, r) => m + r.students, 0), 0),
      seats: mine.reduce((n, p) => n + p.rooms.reduce((m, r) => m + r.seats, 0), 0),
    };
  });

  const backlog = scope.filter((e) => !pl[e.id]).map((e) => ({ exam: e, reason: unfitOf(e.id)?.reason ?? 'No free room and invigilator combination fits', fix: unfitOf(e.id)?.fix ?? 'Move it by hand in the draft' }));
  const conflicts = conflictsOf(pl).map((c) => ({ ...c, exam: examById(c.exam)! }));

  return { pl, scope, stats, cells, cohorts, rooms, faculty, byDay, backlog, conflicts, booked, seated, facultyPool: FACULTY.length };
}
export type Report = ReturnType<typeof buildReport>;

const q = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
/** One row per exam: when, where, who. Backlog exams are listed with no slot. */
export function reportCsv(r: Report): string {
  const head = ['Code', 'Course', 'Cohort', 'Students', 'Day', 'Slot', 'Rooms', 'Invigilators', 'Status'];
  const rows = r.scope.map((e) => {
    const p = r.pl[e.id];
    return [
      e.code,
      e.name,
      cohortOf(e.cohort).name,
      e.students,
      p ? DAYS[p.day] : '',
      p ? slotLabel(p.slot) : '',
      p ? p.rooms.map((x) => x.room).join('; ') : '',
      p ? p.invigilators.join('; ') : '',
      p ? 'Scheduled' : 'Backlog',
    ];
  });
  return [head, ...rows].map((row) => row.map(q).join(',')).join('\n');
}
export function downloadCsv(text: string, file: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = file;
  a.click();
  URL.revokeObjectURL(url);
}
