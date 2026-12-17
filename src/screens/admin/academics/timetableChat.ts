/**
 * “Build the Even 2027 timetable with KAI” (/admin/kai/timetable): built from Psychology's Even 2027 offerings
 * and teaching assignments when the chat opens. KAI asks about a free afternoon first, then places every class
 * so no teacher, room or semester group is double-booked. Nothing is saved until the HOD confirms; the lines
 * are editable. The draft shows on Timetable → Even 2027, and teachers see it once the Principal publishes the term.
 */
import type { KaiTask } from '@/data/kaiTasks.sample';
import { HOD_SIGN } from '@/data/admin/approvals.sample';
import type { ClassKind } from '@/data/admin/academics.sample';
import type { Offering } from '@/data/admin/campus.sample';
import { campusSnapshot, facultyById, termById } from '@/store/campus';
import { saveDraft, type DraftSlot } from '@/store/timetable';

const TERM = 'even27';
const HOURS = [9, 10, 11, 12, 14, 15, 16];
const ROOMS = ['Room 201', 'Room 114', 'Room 118', 'Room 205'];
const LABS = ['Psych Lab 2', 'Methods Lab'];
const DAY = ['', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const hh = (h: number) => `${String(h).padStart(2, '0')}:00`;

type Placed = DraftSlot & { cohort: string };

/** Place every offering; `freeWed` keeps Wednesday from 13:00 free */
function build(offs: Offering[], freeWed: boolean) {
  const placed: Placed[] = [];
  const unplaced: Offering[] = [];
  const fits = (day: number, s: number, e: number, teacher: string | null, cohort: string, room: string) =>
    !(freeWed && day === 3 && e > 13) &&
    !(s < 13 && e > 13) &&
    e <= 17 &&
    placed.every((p) => {
      const ps = +p.start.slice(0, 2);
      const pe = +p.end.slice(0, 2);
      const clash = p.day === day && s < pe && ps < e;
      return !clash || (p.room !== room && p.cohort !== cohort && (!teacher || p.teacher !== teacher));
    });
  const put = (o: Offering, day: number, s: number, len: number, kind: ClassKind, rooms: string[]) => {
    const cohort = `${o.programme}·${o.semester}`;
    const room = rooms.find((r) => fits(day, s, s + len, o.teacher, cohort, r));
    if (!room) return false;
    placed.push({ day, start: hh(s), end: hh(s + len), code: o.code, title: o.title, kind, room, teacher: o.teacher, cohort });
    return true;
  };
  const order = [...offs].sort((a, b) => (a.kind === 'Lab' ? 0 : a.kind === 'Project' ? 1 : 2) - (b.kind === 'Lab' ? 0 : b.kind === 'Project' ? 1 : 2) || b.hours - a.hours);
  order.forEach((o, i) => {
    const days = [1, 2, 3, 4, 5].map((_, k) => ((i + k) % 5) + 1);
    if (o.kind === 'Lab' || o.kind === 'Project') {
      const len = o.hours;
      const kind: ClassKind = o.kind === 'Lab' ? 'Lab' : 'Tutorial';
      const ok = days.some((d) => [14, 9, 10].some((s) => put(o, d, s, len, kind, o.kind === 'Lab' ? LABS : ROOMS)));
      if (!ok) unplaced.push(o);
      return;
    }
    // Each course starts its search at a different hour, so lectures spread across the day
    const hours = HOURS.map((_, k) => HOURS[(k + i * 3) % HOURS.length]);
    let left = o.hours;
    for (const d of days) {
      if (!left) break;
      if (hours.some((s) => put(o, d, s, 1, 'Lecture', ROOMS))) left--;
    }
    if (left) unplaced.push(o);
  });
  return { slots: placed.map(({ cohort: _c, ...s }) => s), unplaced };
}

const lineOf = (s: DraftSlot) => `${DAY[s.day]} ${s.start}–${s.end} · ${s.code} ${s.title} · ${s.kind} · ${s.teacher ? facultyById(s.teacher)?.name : 'No teacher yet'} · ${s.room}`;
const planText = (slots: DraftSlot[]) =>
  [...slots]
    .sort((a, b) => a.day - b.day || a.start.localeCompare(b.start))
    .map(lineOf)
    .join('\n');

export function timetableChat(): KaiTask {
  const c = campusSnapshot();
  const term = termById(TERM, c);
  const offs = c.offerings.filter((o) => o.term === TERM && o.dept === 'Psychology');
  const noTeacher = offs.filter((o) => !o.teacher);
  const withWed = build(offs, true);
  const without = build(offs, false);
  const teachers = [...new Set(offs.map((o) => o.teacher).filter(Boolean))] as string[];
  const hours = offs.reduce((n, o) => n + o.hours, 0);

  return {
    id: 'timetable',
    portal: 'admin',
    title: `Build the ${term.name} timetable with KAI`,
    from: { label: 'Timetable', to: '/admin/academics/timetable' },
    sources: `${term.name} course offerings, teaching assignments, rooms and labs`,
    noticed: `${offs.length} Psychology courses need ${hours} hours a week across Semesters 4 and 6. ${noTeacher.length ? `${noTeacher.length} still ${noTeacher.length === 1 ? 'has' : 'have'} no teacher; I’ll hold a slot for ${noTeacher.length === 1 ? 'it' : 'them'}.` : 'Every course has a teacher.'}`,
    points: [
      'Classes run 09:00 to 17:00, with lunch from 13:00 to 14:00',
      'Labs get a 3-hour afternoon block in a lab',
      'No teacher, room or semester group is booked twice',
      ...(noTeacher.length ? [`${noTeacher.map((o) => o.code).join(', ')}: no teacher yet, so I can’t check their clashes`] : []),
    ],
    tiles: [
      { label: 'Courses', value: String(offs.length) },
      { label: 'Hours a week', value: String(hours) },
      { label: 'Teachers', value: String(teachers.length) },
      { label: 'No teacher yet', value: String(noTeacher.length) },
    ],
    actions: [
      {
        id: 'build',
        kai: true,
        label: `Draft the ${term.name} weekly timetable`,
        why: 'Every class placed without a clash; change a line below to move it',
        draft: { title: 'Weekly timetable (one class per line)', body: '{plan}' },
        done: `Draft saved · {kept} · see Timetable → ${term.name}`,
      },
      {
        id: 'tell',
        label: 'Ask the teachers to check their slots',
        why: `${teachers.length} teachers · before the Principal publishes ${term.name}`,
        draft: {
          title: 'Message to teachers (KAI adds each person’s own slots)',
          body: `Hello {name},\n\nThe draft ${term.name} timetable is ready. Your classes:\n{slots}\n\nPlease tell me by {by} if a slot doesn’t work.\n\n${HOD_SIGN}`,
        },
        done: `Sent to ${teachers.length} teachers · replies by {by}`,
      },
    ],
    questions: [
      {
        id: 'afternoon',
        step: 'Free afternoon',
        ask: 'Should one afternoon stay free for clubs and sports?',
        forAction: 'build',
        options: [
          { id: 'wed', label: 'Yes, keep Wednesday afternoon free', hint: withWed.unplaced.length ? `${withWed.unplaced.length} courses wouldn’t fit` : 'Everything still fits', fill: { plan: planText(withWed.slots), kept: 'Wednesday afternoon kept free' } },
          { id: 'none', label: 'No, use every afternoon', fill: { plan: planText(without.slots), kept: 'every afternoon used' } },
        ],
      },
      {
        id: 'by',
        step: 'Reply by',
        ask: 'By when should the teachers reply?',
        forAction: 'tell',
        options: [
          { id: 'fri', label: 'Fri 4 Dec', fill: { by: 'Fri 4 Dec' } },
          { id: 'wed', label: 'Wed 9 Dec', fill: { by: 'Wed 9 Dec' } },
          { id: 'fri2', label: 'Fri 11 Dec', fill: { by: 'Fri 11 Dec' } },
        ],
      },
    ],
    onConfirm: (_v, drafts) => {
      if (!drafts.build) return;
      const now = campusSnapshot();
      const slots: DraftSlot[] = [];
      drafts.build.split('\n').forEach((ln) => {
        const m = ln.match(/^(Mon|Tue|Wed|Thu|Fri) (\d\d:\d\d)–(\d\d:\d\d) · (\S+) (.+?) · (Lecture|Tutorial|Lab) · (.+?) · (.+)$/);
        if (!m) return;
        const teacher = now.faculty.find((f) => f.name === m[7].trim())?.id ?? null;
        slots.push({ day: DAY.indexOf(m[1]), start: m[2], end: m[3], code: m[4], title: m[5], kind: m[6] as ClassKind, room: m[8].trim(), teacher });
      });
      if (slots.length) saveDraft(TERM, term.name, slots);
    },
  };
}
