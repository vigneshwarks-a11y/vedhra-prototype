import { useSyncExternalStore } from 'react';
import { INTERNAL_COURSES, type InternalStudent, type MarkComponent } from '@/data/internal.sample';
import { EXAM_CELL_DUE, MARKS_DUE, SAMPLE_COURSES, TEACHER_REPLY_MS, type SampleValues } from '@/data/admin/internalMarks.sample';
import { loadSaved, writeSaved } from '@/screens/faculty/internal/store';
import { facultyById } from './campus';
import { logAudit } from './audit';

/**
 * HOD · Exams · Internal marks (Psychology, Odd 2026). Teachers submit internal marks; the HOD approves them (they go
 * to the exam cell) or returns them with a note. Dr. Mallika K's courses read what she submitted in the faculty
 * portal (saved in this browser), and a return reopens them for her. The other teachers are sample data; the
 * prototype simulates their reply after a return or a reminder.
 */
export type IMCourse = {
  code: string;
  title: string;
  teacher: string;
  semester: number;
  programme: string;
  components: MarkComponent[];
  students: InternalStudent[];
  /** The faculty-portal course id (Dr. Mallika K's courses only) */
  facultyId?: string;
};
export type Values = SampleValues;
export type Submission = { values: Values; at: string; stamp: string | number; submitted: boolean; reply?: string };
export type IMStatus = 'no-students' | 'not-submitted' | 'submitted' | 'resubmitted' | 'returned' | 'approved';
type Decision = { state: 'approved' | 'returned'; note: string; at: string; stamp?: string | number; via: string };
type State = { decisions: Record<string, Decision>; reminders: Record<string, { at: string; by: string; via: string }>; replies: Record<string, Submission> };

export { MARKS_DUE, EXAM_CELL_DUE };

const MINE: IMCourse[] = INTERNAL_COURSES.map((c) => ({ code: c.code, title: c.name, teacher: 'mallika', semester: c.semester, programme: c.program, components: c.components, students: c.students, facultyId: c.id }));
export const IM_COURSES: IMCourse[] = [...MINE, ...SAMPLE_COURSES.map(({ code, title, teacher, semester, programme, components, students }) => ({ code, title, teacher, semester, programme, components, students }))].sort((a, b) => a.code.localeCompare(b.code));
const sampleOf = (code: string) => SAMPLE_COURSES.find((s) => s.code === code);
export const imCourse = (code: string) => IM_COURSES.find((c) => c.code === code);
export const teacherName = (c: IMCourse) => facultyById(c.teacher)?.name ?? c.teacher;

let state: State = {
  decisions: Object.fromEntries(SAMPLE_COURSES.filter((s) => s.decided && s.submitted).map((s) => [s.code, { state: 'approved', note: s.decided!.note, at: s.decided!.at, stamp: s.submitted!.stamp, via: 'Internal marks' } as Decision])),
  reminders: {},
  replies: {},
};
const subs = new Set<() => void>();
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
};
const set = (next: State) => {
  state = next;
  subs.forEach((f) => f());
};
export const useInternalMarks = () => useSyncExternalStore(subscribe, () => state);

const timers = new Map<string, ReturnType<typeof setTimeout>>();
const clearTimer = (code: string) => {
  const t = timers.get(code);
  if (t) clearTimeout(t);
  timers.delete(code);
};

const hm = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
const nowLabel = () => `Today, ${hm(new Date())}`;
function isoLabel(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Date().toDateString() === d.toDateString() ? `Today, ${hm(d)}` : `${d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}, ${hm(d)}`;
}

/** What the teacher has sent in: Dr. Mallika K's saved marks, a simulated reply, or the sample submission */
export function submissionOf(c: IMCourse): Submission | null {
  if (c.facultyId) {
    const saved = loadSaved(c.facultyId);
    if (!saved) return null;
    const values: Values = Object.fromEntries(
      c.students.map((st) => [st.roll, Object.fromEntries(c.components.map((k) => [k.key, (saved.values[st.roll]?.[k.key] ?? '').trim() === '' ? null : Number(saved.values[st.roll][k.key])]))]),
    );
    return { values, at: isoLabel(saved.savedAt), stamp: saved.savedAt, submitted: !!saved.submitted };
  }
  const reply = state.replies[c.code];
  if (reply) return reply;
  const s = sampleOf(c.code)?.submitted;
  return s ? { values: s.values, at: s.at, stamp: s.stamp, submitted: true } : null;
}

export function statusOf(c: IMCourse): IMStatus {
  if (!c.students.length) return 'no-students';
  const sub = submissionOf(c);
  const d = state.decisions[c.code];
  const same = !!sub && sub.stamp === d?.stamp;
  if (d?.state === 'approved') {
    if (same && sub!.submitted) return 'approved';
    return sub?.submitted ? 'resubmitted' : 'not-submitted';
  }
  if (d?.state === 'returned') return sub?.submitted && !same ? 'resubmitted' : 'returned';
  return sub?.submitted ? 'submitted' : 'not-submitted';
}
export const decisionOf = (code: string) => state.decisions[code];
export const reminderOf = (code: string) => state.reminders[code];

export const STATUS_LABEL: Record<IMStatus, string> = {
  'no-students': 'No students',
  'not-submitted': 'Not submitted',
  submitted: 'Waiting for you',
  resubmitted: 'Resubmitted',
  returned: 'Returned',
  approved: 'Sent to the exam cell',
};
export const waitingForMe = (s: IMStatus) => s === 'submitted' || s === 'resubmitted';

/* ── Checks ── */
export type Check = { ok: boolean; text: string; cells?: string[] };
const cellKey = (roll: string, key: string) => `${roll}:${key}`;
const totalMax = (c: IMCourse) => c.components.reduce((n, k) => n + k.max, 0);
const firstName = (n: string) => n.split(' ')[0];

/** Average total as a percentage of the maximum, over students with every mark */
export function averagePct(c: IMCourse, v: Values): number | null {
  const totals = c.students
    .map((st) => c.components.map((k) => v[st.roll]?.[k.key]))
    .filter((m) => m.every((x) => x !== null && x !== undefined))
    .map((m) => (m as number[]).reduce((a, b) => a + b, 0));
  return totals.length ? (totals.reduce((a, b) => a + b, 0) / totals.length / totalMax(c)) * 100 : null;
}
/** The department average across every course with marks in */
export function deptAverage(): number | null {
  const avgs = IM_COURSES.map((c) => {
    const s = submissionOf(c);
    return s?.submitted ? averagePct(c, s.values) : null;
  }).filter((x): x is number => x !== null);
  return avgs.length ? avgs.reduce((a, b) => a + b, 0) / avgs.length : null;
}

export function checksOf(c: IMCourse, v: Values): Check[] {
  const out: Check[] = [];
  const blanks = c.students.flatMap((st) => c.components.filter((k) => v[st.roll]?.[k.key] === null || v[st.roll]?.[k.key] === undefined).map((k) => ({ st, k })));
  out.push(
    blanks.length
      ? { ok: false, text: blanks.length === 1 ? `${blanks[0].st.name} has no ${blanks[0].k.label} mark` : `${blanks.length} marks are blank (${[...new Set(blanks.map((b) => firstName(b.st.name)))].join(', ')})`, cells: blanks.map((b) => cellKey(b.st.roll, b.k.key)) }
      : { ok: true, text: 'Every student has every mark' },
  );
  const over = c.students.flatMap((st) => c.components.filter((k) => (v[st.roll]?.[k.key] ?? 0) > k.max).map((k) => ({ st, k })));
  out.push(over.length ? { ok: false, text: `${over.length} ${over.length === 1 ? 'mark is' : 'marks are'} above the maximum`, cells: over.map((o) => cellKey(o.st.roll, o.k.key)) } : { ok: true, text: 'Nothing above the maximum' });
  const n = c.students.length;
  c.components.forEach((k) => {
    const got = c.students.map((st) => ({ st, m: v[st.roll]?.[k.key] })).filter((x): x is { st: InternalStudent; m: number } => typeof x.m === 'number');
    if (got.length < 4) return;
    const same = got.every((x) => x.m === got[0].m);
    const near = got.filter((x) => x.m >= k.max * 0.9);
    if (same) out.push({ ok: false, text: `${k.label}: everyone has ${got[0].m} of ${k.max}`, cells: got.map((x) => cellKey(x.st.roll, k.key)) });
    else if (near.length / n >= 0.85) {
      const lo = Math.min(...near.map((x) => x.m));
      out.push({ ok: false, text: `${k.label}: ${near.length === n ? `all ${n} students have` : `${near.length} of ${n} students have`} ${lo === k.max ? k.max : `${lo} or ${k.max}`} of ${k.max}`, cells: near.map((x) => cellKey(x.st.roll, k.key)) });
    }
  });
  if (!out.some((x) => !x.ok && /: (everyone|all \d+|\d+ of)/.test(x.text))) out.push({ ok: true, text: 'Marks are spread out, not bunched at the top' });
  const avg = averagePct(c, v);
  const dept = deptAverage();
  if (avg !== null && dept !== null) {
    const diff = avg - dept;
    out.push(Math.abs(diff) > 12 ? { ok: false, text: `Class average ${Math.round(avg)}% is well ${diff > 0 ? 'above' : 'below'} the department’s ${Math.round(dept)}%` } : { ok: true, text: `Class average ${Math.round(avg)}%, close to the department’s ${Math.round(dept)}%` });
  }
  return out;
}
/** Problems that stop marks going to the exam cell (a blank or out-of-range mark) */
export const blocking = (checks: Check[]) => checks.filter((x) => !x.ok && /blank|no .+ mark|above the maximum/.test(x.text));

/* ── Writes (each returns an undo) ── */
const record = (c: IMCourse) => `${c.code} · ${c.title}`;

export function approve(code: string, via = 'Internal marks') {
  const c = imCourse(code);
  const sub = c && submissionOf(c);
  if (!c || !sub?.submitted) return () => {};
  const prev = state.decisions[code];
  set({ ...state, decisions: { ...state.decisions, [code]: { state: 'approved', note: '', at: nowLabel(), stamp: sub.stamp, via } } });
  logAudit({ area: 'Internal marks', action: 'Approved and sent to the exam cell', record: record(c), detail: `${teacherName(c)} · ${c.students.length} students${via !== 'Internal marks' ? ` · ${via}` : ''}` });
  return () => {
    const decisions = { ...state.decisions };
    if (prev) decisions[code] = prev;
    else delete decisions[code];
    set({ ...state, decisions });
    logAudit({ area: 'Internal marks', action: 'Undid an approval', record: record(c) });
  };
}

export function returnMarks(code: string, note: string, via = 'Internal marks') {
  const c = imCourse(code);
  const sub = c && submissionOf(c);
  if (!c || !sub?.submitted) return () => {};
  const prev = state.decisions[code];
  const prevReply = state.replies[code];
  set({ ...state, decisions: { ...state.decisions, [code]: { state: 'returned', note, at: nowLabel(), stamp: sub.stamp, via } } });
  if (c.facultyId) {
    // Reopen it for Dr. Mallika K: same marks, same save time, no longer submitted
    const saved = loadSaved(c.facultyId);
    if (saved) writeSaved(c.facultyId, { ...saved, submitted: false });
  } else {
    const s = sampleOf(code);
    if (s?.onReturn) {
      clearTimer(code);
      timers.set(
        code,
        setTimeout(() => {
          timers.delete(code);
          const base = submissionOf(c);
          if (!base) return;
          const values: Values = Object.fromEntries(Object.entries(base.values).map(([roll, m]) => [roll, { ...m, ...(s.onReturn!.patch[roll] ?? {}) }]));
          set({ ...state, replies: { ...state.replies, [code]: { values, at: nowLabel(), stamp: Date.now(), submitted: true, reply: s.onReturn!.reply } } });
        }, TEACHER_REPLY_MS),
      );
    }
  }
  logAudit({ area: 'Internal marks', action: 'Returned to the teacher', record: record(c), detail: `${teacherName(c)} · “${note}”${via !== 'Internal marks' ? ` · ${via}` : ''}` });
  return () => {
    clearTimer(code);
    const decisions = { ...state.decisions };
    if (prev) decisions[code] = prev;
    else delete decisions[code];
    const replies = { ...state.replies };
    if (prevReply) replies[code] = prevReply;
    else delete replies[code];
    if (c.facultyId) {
      const saved = loadSaved(c.facultyId);
      if (saved) writeSaved(c.facultyId, { ...saved, submitted: true });
    }
    set({ ...state, decisions, replies });
    logAudit({ area: 'Internal marks', action: 'Undid a return', record: record(c) });
  };
}

export function remind(code: string, by = MARKS_DUE, via = 'Internal marks') {
  const c = imCourse(code);
  if (!c) return () => {};
  set({ ...state, reminders: { ...state.reminders, [code]: { at: nowLabel(), by, via } } });
  const s = sampleOf(code);
  if (s?.onRemind) {
    clearTimer(code);
    timers.set(
      code,
      setTimeout(() => {
        timers.delete(code);
        set({ ...state, replies: { ...state.replies, [code]: { values: s.onRemind!.values, at: nowLabel(), stamp: Date.now(), submitted: true, reply: s.onRemind!.reply } } });
      }, TEACHER_REPLY_MS),
    );
  }
  logAudit({ area: 'Internal marks', action: 'Reminded the teacher', record: record(c), detail: `${teacherName(c)} · by ${by}${via !== 'Internal marks' ? ` · ${via}` : ''}` });
  return () => {
    clearTimer(code);
    const reminders = { ...state.reminders };
    delete reminders[code];
    set({ ...state, reminders });
  };
}

/* ── For the faculty portal (Dr. Mallika K's Internal exam page) ── */
export type HodView = { kind: 'returned'; note: string; at: string } | { kind: 'approved'; at: string } | { kind: 'reminded'; by: string };
export function hodViewOf(facultyId: string): HodView | null {
  const c = IM_COURSES.find((x) => x.facultyId === facultyId);
  if (!c) return null;
  const st = statusOf(c);
  const d = state.decisions[c.code];
  if (st === 'returned' && d) return { kind: 'returned', note: d.note, at: d.at };
  if (st === 'approved' && d) return { kind: 'approved', at: d.at };
  const r = state.reminders[c.code];
  if (st === 'not-submitted' && r) return { kind: 'reminded', by: r.by };
  return null;
}

/* ── For HOD Home (“Needs you today”) ── */
export function internalNeedsYou(): { id: string; title: string; meta: string; to: string }[] {
  const out = IM_COURSES.filter((c) => waitingForMe(statusOf(c))).map((c) => {
    const sub = submissionOf(c)!;
    const issues = checksOf(c, sub.values).filter((x) => !x.ok).length;
    return {
      id: `im-${c.code}`,
      title: `${c.code} internal marks to check`,
      meta: `${statusOf(c) === 'resubmitted' ? 'Resubmitted' : 'Submitted'} by ${teacherName(c)} · ${issues ? `${issues} ${issues === 1 ? 'check needs' : 'checks need'} a look` : 'no problems found'}`,
      to: `/admin/exams/internal/${c.code}`,
    };
  });
  const missing = IM_COURSES.filter((c) => statusOf(c) === 'not-submitted');
  if (missing.length)
    out.push({
      id: 'im-missing',
      title: `${missing.length} ${missing.length === 1 ? 'course has' : 'courses have'} no internal marks yet`,
      meta: `${missing.map((c) => c.code).join(', ')} · due ${MARKS_DUE}, to the exam cell by ${EXAM_CELL_DUE}`,
      to: '/admin/exams/internal',
    });
  return out;
}
