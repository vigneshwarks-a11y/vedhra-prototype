import { studentCourses } from '@/data/student/courses.sample';
import { assignmentsFor, quizzesFor } from '@/data/student/lms.sample';
import { examPapers } from '@/data/student/exams.sample';
import { weekSlots } from '@/data/student/timetable.sample';

/**
 * Calendar events for the Timetable's Month and Agenda views (the reference LMS Calendar, mapped into Timetable):
 * sessions from the weekly timetable plus every dated deadline in the student's courses. SAMPLE data · today is
 * Wed 2 Dec 2026.
 */
export type CalCategory = 'Session' | 'Quiz' | 'Assignment' | 'Forum closes' | 'Exam' | 'Meeting';
export const CATEGORIES: CalCategory[] = ['Session', 'Quiz', 'Assignment', 'Forum closes', 'Exam', 'Meeting'];

export type CalEvent = {
  id: string;
  iso: string;
  time?: string;
  cat: CalCategory;
  title: string;
  meta: string;
  to?: string;
  /** Exam events offer the exam-day preview (Ask KAI paused) */
  exam?: boolean;
};

export const CAL_TODAY = '2026-12-02';
/** Classes run until Fri 4 Dec; mid-semester exams start Wed 9 Dec. */
const TERM_FROM = '2026-08-03';
const TERM_TO = '2026-12-04';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const isoOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const dateOf = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const monthLabel = (y: number, m: number) => `${MONTHS_LONG[m]} ${y}`;
export const shortDay = (iso: string) => {
  const d = dateOf(iso);
  return `${WEEKDAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
};
export const daysBetween = (a: string, b: string) => Math.round((dateOf(b).getTime() - dateOf(a).getTime()) / 86_400_000);
export const relDay = (iso: string) => {
  const n = daysBetween(CAL_TODAY, iso);
  return n === 0 ? 'today' : n === 1 ? 'tomorrow' : n === -1 ? 'yesterday' : n > 0 ? `in ${n} days` : `${-n} days ago`;
};
const hh = (h: number) => `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;

/** "Closes Sun 6 Dec, 23:59" / "Opens Thu 3 Dec, 09:00" / "Closed 27 Nov" → ISO date and time. */
function parseLabel(label: string): { iso: string; time?: string } | null {
  const m = label.match(/(\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)(?:, (\d{2}:\d{2}))?/);
  if (!m) return null;
  const month = MONTHS.indexOf(m[2]);
  return { iso: `2026-${String(month + 1).padStart(2, '0')}-${m[1].padStart(2, '0')}`, time: m[3] };
}

function buildEvents(): CalEvent[] {
  const out: CalEvent[] = [];
  // Sessions: the weekly timetable (Mon–Fri) repeated through the teaching weeks
  for (let d = dateOf(TERM_FROM); isoOf(d) <= TERM_TO; d.setDate(d.getDate() + 1)) {
    const wd = d.getDay() - 1; // Mon = 0
    if (wd < 0 || wd > 4) continue;
    const iso = isoOf(d);
    weekSlots
      .filter((sl) => sl.day === wd)
      .forEach((sl) =>
        out.push({
          id: `s-${sl.id}-${iso}`,
          iso,
          time: hh(sl.start),
          cat: 'Session',
          title: sl.title,
          meta: `${sl.kind === 'lab' ? 'Lab' : sl.kind === 'tutorial' ? 'Tutorial' : 'Lecture'} · In-campus · ${sl.room}${sl.who ? ` · ${sl.who}` : ''}`,
          to: sl.title.startsWith('Data Structures') ? '/student/courses/cs-601?tab=learning' : undefined,
        }),
      );
  }
  // Quizzes and assignments from every course this term
  studentCourses.forEach((c) => {
    quizzesFor(c).forEach((q) => {
      const p = parseLabel(q.closes ?? q.availability);
      if (!p) return;
      const opens = /^Opens/.test(q.availability);
      out.push({
        id: `q-${c.id}-${q.id}`,
        iso: p.iso,
        time: p.time ?? '23:59',
        cat: 'Quiz',
        title: q.title,
        meta: `${c.code} · ${opens ? 'Opens' : q.state === 'open' ? 'Closes' : 'Closed'} · ${q.questions} questions · ${q.mins} min`,
        to: `/student/courses/${c.id}?tab=quiz`,
      });
    });
    assignmentsFor(c).forEach((a) =>
      out.push({
        id: `a-${c.id}-${a.id}`,
        iso: a.dueIso,
        time: a.due.match(/\d{2}:\d{2}/)?.[0] ?? '23:59',
        cat: 'Assignment',
        title: a.title,
        meta: `${c.code} · Due · ${a.weight === 'Ungraded' ? 'ungraded' : a.weight}`,
        to: `/student/courses/${c.id}/assignments/${a.id}`,
      }),
    );
  });
  // Graded discussion threads that close
  out.push(
    { id: 'f-l14', iso: '2026-12-07', time: '23:59', cat: 'Forum closes', title: 'Lecture 14 · AVL rotations: post your doubts here', meta: 'CS-601 · graded thread closes', to: '/student/courses/cs-601?tab=forum' },
    { id: 'f-os', iso: '2026-12-03', time: '23:59', cat: 'Forum closes', title: 'Deadlock scenarios debate', meta: 'CS-602 · graded thread closes', to: '/student/courses/cs-602?tab=forum' },
  );
  // Mid-semester and lab exams
  examPapers.forEach((p) => {
    const iso = `2026-12-${String(p.day).padStart(2, '0')}`;
    out.push({ id: `e-${p.id}`, iso, time: p.time.slice(0, 5), cat: 'Exam', title: `${p.type === 'Mid-sem' ? 'Mid-semester examination' : 'Lab examination'} · ${p.short} (${p.code})`, meta: `${p.code} · ${p.time} · ${p.venue}`, to: '/student/exams', exam: true });
  });
  // Meetings
  out.push(
    { id: 'm-proj', iso: '2026-12-03', time: '12:00', cat: 'Meeting', title: 'Project meeting', meta: 'Student centre, room 204 · Rohan M, Priya N, Kabir S' },
    { id: 'm-mentor', iso: '2026-12-08', time: '16:00', cat: 'Meeting', title: 'Mentor meeting · Dr. Meera Iyer', meta: 'Faculty block, cabin 12 · 20 min' },
  );
  return out.sort((a, b) => (a.iso === b.iso ? (a.time ?? '').localeCompare(b.time ?? '') : a.iso.localeCompare(b.iso)));
}

export const calEvents: CalEvent[] = buildEvents();

/** Mon-first weeks covering a month: each week is 7 ISO dates (null outside the month). */
export function monthWeeks(y: number, m: number): (string | null)[][] {
  const first = new Date(y, m, 1);
  const lead = (first.getDay() + 6) % 7;
  const days = new Date(y, m + 1, 0).getDate();
  const cells: (string | null)[] = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => isoOf(new Date(y, m, i + 1)))];
  while (cells.length % 7) cells.push(null);
  const weeks: (string | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

/** ISO week number (W48 etc.), shown beside each month row as in the reference. */
export function weekNo(iso: string) {
  const d = dateOf(iso);
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((t.getTime() - y0.getTime()) / 86_400_000 + 1) / 7);
}
