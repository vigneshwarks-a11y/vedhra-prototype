import { studentCourses, type StudentCourse } from '@/data/student/courses.sample';
import { coverage, examPapers, readiness } from '@/data/student/exams.sample';
import { addDays, dayLabel, NOW_TIME, TODAY_ISO, toDate, type PlanTask } from '@/data/student/learn.sample';
import { CATCH_UP_COURSE, STUDY_GOALS, STUDY_PREFS, TOPIC_SIGNALS, type GoalId, type StudyPref } from '@/data/student/studyGuide.sample';
import { classesOn } from '../store';

/**
 * Study planning with KAI: the engine behind the guided chat (sample logic, all local).
 * Steps 1 Goal · 2 Courses · 3 Topics · 4 Free time · 5 Preferences (optional), then KAI places dated study blocks
 * only in free time from the timetable (never on top of classes, labs or events) and the student reviews them.
 * Study tasks are personal: missing one never changes grades. KAI plans time to study; it never does graded work.
 */

export const STEP_KEYS = ['goal', 'courses', 'topics', 'time', 'prefs'] as const;
export type StepKey = (typeof STEP_KEYS)[number];
export const STEP_LABEL: Record<StepKey, string> = { goal: 'Goal', courses: 'Courses', topics: 'Topics', time: 'Free time', prefs: 'Preferences' };
export type PrefId = StudyPref['id'];

export type Answers = {
  goal: GoalId | null;
  goalText: string;
  courses: string[];
  /** Topic ids chosen per course (u3 = unit 3, a0 = checklist item, x:Label = added by the student) */
  topics: Record<string, string[]>;
  /** Topics the student added per course */
  extra: Record<string, string[]>;
  time: { mode: 'auto' | 'day'; hoursDay: number };
  prefs: PrefId[];
  notes: string;
  done: Partial<Record<StepKey, boolean>>;
  inferred: Partial<Record<StepKey, boolean>>;
};

export const emptyAnswers = (): Answers => ({ goal: null, goalText: '', courses: [], topics: {}, extra: {}, time: { mode: 'auto', hoursDay: 1 }, prefs: [], notes: '', done: {}, inferred: {} });
export const cloneAnswers = (a: Answers): Answers => JSON.parse(JSON.stringify(a));

export const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;
const uniq = <T,>(l: T[]) => [...new Set(l)];
const hm = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};
export const clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const isWeekend = (iso: string) => [0, 6].includes(toDate(iso).getDay());
const daysBetween = (a: string, b: string) => Math.round((toDate(b).getTime() - toDate(a).getTime()) / 86400000);
const hours = (min: number) => Math.round((min / 60) * 2) / 2;

/* ───────────── Courses ───────────── */

const SHORT: Record<string, string> = { 'cs-601': 'Data Structures', 'cs-602': 'Operating Systems', 'cs-603': 'DBMS', 'cs-604': 'Computer Networks', 'cs-605': 'Software Engineering', 'ma-601': 'Discrete Maths' };
export const shortName = (id: string) => SHORT[id] ?? studentCourses.find((c) => c.id === id)?.title ?? id;
export const courseOf = (id: string): StudentCourse | undefined => studentCourses.find((c) => c.id === id);
export const colourOf = (id: string) => Math.max(0, studentCourses.findIndex((c) => c.id === id)) % 6;

export function examOf(id: string) {
  const c = courseOf(id);
  const p = examPapers.find((x) => x.code === c?.code && x.type === 'Mid-sem');
  return p ? { id: p.id, iso: `2026-12-${String(p.day).padStart(2, '0')}`, date: p.date, time: p.time } : undefined;
}
const MONTH: Record<string, string> = { Nov: '11', Dec: '12' };
const openAssignment = (c: StudentCourse) => {
  const a = c.assignments.find((x) => x.state === 'open');
  const m = a?.meta.match(/Due \w{3} (\d+) (Nov|Dec)/);
  return a && m ? { ...a, iso: `2026-${MONTH[m[2]]}-${m[1].padStart(2, '0')}`, dueLabel: dayLabel(`2026-${MONTH[m[2]]}-${m[1].padStart(2, '0')}`) } : undefined;
};
const readinessOf = (c: StudentCourse) => readiness.find((r) => r.subject.startsWith(c.title) || c.title.startsWith(r.subject))?.value;

/** Last day KAI plans study for a course under a goal (exam days stay free: each course stops the day before its paper). */
export function endOf(id: string, goal: GoalId | null): string {
  const c = courseOf(id);
  const exam = examOf(id);
  const beforeExam = exam ? addDays(exam.iso, -1) : '2026-12-06';
  if (goal === 'midsem') return beforeExam;
  if (goal === 'catchup') return '2026-12-03';
  if (goal === 'assignment') return (c && openAssignment(c)?.iso) || '2026-12-04';
  if (goal === 'weak' && id === 'cs-601') return '2026-12-02';
  return beforeExam < '2026-12-06' ? beforeExam : '2026-12-06';
}

export type Topic = { id: string; label: string; unit?: number; state: 'weak' | 'shaky' | 'new' | 'secure' | 'todo' | 'own'; reason: string; quiz?: string };

/** The units (or, for assignments, checklist items) KAI would plan for a course, with what the student's own results say. */
export function topicsOf(id: string, a: Pick<Answers, 'goal' | 'extra'>): Topic[] {
  const c = courseOf(id);
  if (!c) return [];
  const own: Topic[] = (a.extra[id] ?? []).map((l) => ({ id: `x:${l}`, label: l, state: 'own', reason: 'Added by you' }));
  if (a.goal === 'assignment') {
    const as = openAssignment(c);
    if (!as) return own;
    return [
      ...(as.checklist ?? []).map((it, i): Topic => ({ id: `a${i}`, label: it.text, state: it.ok ? 'secure' : 'todo', reason: it.ok ? 'Done · on your checklist' : `Still to do · ${as.title}` })),
      { id: 'a-rubric', label: 'Check your work against the rubric', state: 'todo', reason: `Before ${as.dueLabel}, 23:59` },
      ...own,
    ];
  }
  const exam = examOf(id);
  const cov = exam ? coverage[exam.id]?.units[0].match(/to (\d+)/) : null;
  const upto = cov ? Number(cov[1]) : c.units.length;
  return [
    ...c.units.slice(0, upto).map((u, i): Topic => {
      const sig = TOPIC_SIGNALS[id]?.[i + 1];
      if (sig) return { id: `u${i + 1}`, label: `Unit ${i + 1} · ${u.title}`, unit: i + 1, state: sig.state, reason: sig.reason, quiz: sig.quiz };
      if (u.status === 'done') return { id: `u${i + 1}`, label: `Unit ${i + 1} · ${u.title}`, unit: i + 1, state: 'secure', reason: 'Secure · done in class, no low scores' };
      return { id: `u${i + 1}`, label: `Unit ${i + 1} · ${u.title}`, unit: i + 1, state: 'new', reason: u.status === 'progress' ? 'Not studied yet · still being taught' : 'Not studied yet · taught before the paper' };
    }),
    ...own,
  ];
}

export function defaultTopics(id: string, a: Pick<Answers, 'goal' | 'extra'>): string[] {
  const all = topicsOf(id, a);
  const pick = a.goal === 'midsem' ? all : a.goal === 'assignment' ? all.filter((t) => t.state === 'todo') : all.filter((t) => t.state !== 'secure');
  return (pick.length ? pick : all).map((t) => t.id);
}
export const chosenTopics = (id: string, a: Answers) => {
  const ids = a.topics[id] ?? defaultTopics(id, a);
  return topicsOf(id, a).filter((t) => ids.includes(t.id));
};

export type CourseInfo = { id: string; code: string; name: string; reason: string; suggested: boolean; disabled?: string };

export function courseInfo(id: string, goal: GoalId | null): CourseInfo {
  const c = courseOf(id)!;
  const exam = examOf(id);
  const topics = topicsOf(id, { goal: goal === 'assignment' ? 'midsem' : goal, extra: {} });
  const weak = topics.filter((t) => t.state === 'weak' || t.state === 'shaky').length;
  const ready = readinessOf(c);
  const base = { id, code: c.code, name: c.title };
  const examBit = exam ? `Mid-sem ${exam.date}` : 'No mid-sem';
  if (goal === 'assignment') {
    const as = openAssignment(c);
    return as ? { ...base, reason: `${as.title} · due ${as.dueLabel}`, suggested: true } : { ...base, reason: 'No open assignment', suggested: false, disabled: 'No open assignment' };
  }
  if (goal === 'weak') {
    return weak ? { ...base, reason: `${examBit} · ${plural(weak, 'weak topic')}`, suggested: true } : { ...base, reason: 'No weak topic in your results', suggested: false, disabled: 'No weak topic' };
  }
  if (goal === 'catchup') return { ...base, reason: id === CATCH_UP_COURSE ? 'Behind · Quiz 3 4/10 · attendance 71.4%' : examBit, suggested: id === CATCH_UP_COURSE };
  const reason = `${examBit}${weak ? ` · ${plural(weak, 'weak topic')}` : ready !== undefined ? ` · readiness ${ready}%` : ''}`;
  return { ...base, reason, suggested: goal === 'midsem' && (weak > 0 || (ready ?? 100) < 65) };
}
export const allCourseInfo = (goal: GoalId | null) => studentCourses.map((c) => courseInfo(c.id, goal));
export const defaultCourses = (goal: GoalId | null) => allCourseInfo(goal).filter((c) => c.suggested && !c.disabled).map((c) => c.id);

/* ───────────── Free time ───────────── */

type Span = [number, number];
const PROJECT_MEETING = { iso: '2026-12-03', span: [12 * 60, 13 * 60] as Span };

function windowsOf(iso: string, prefs: PrefId[]): Span[] {
  const we = isWeekend(iso);
  const morning: Span = we ? [9 * 60, 12 * 60] : [7 * 60, 8 * 60 + 45];
  const midday: Span = [11 * 60, 14 * 60];
  const evening: Span = we ? [16 * 60, 21 * 60] : [17 * 60, 21 * 60 + 30];
  const m = prefs.includes('mornings');
  const e = prefs.includes('evenings');
  if (m && !e) return we ? [morning] : [morning, midday];
  if (e && !m) return [evening];
  if (m && e) return we ? [morning, evening] : [morning, midday, evening];
  return we ? [morning, evening] : [midday, evening];
}

/** Classes, labs, the project meeting, exams and tasks already in the study plan on a day. */
function busyOn(iso: string, tasks: { iso: string; time: string; mins: number }[]): Span[] {
  const out: Span[] = isWeekend(iso) ? [] : classesOn(iso).map((c) => [c.start * 60, c.end * 60] as Span);
  if (iso === PROJECT_MEETING.iso) out.push(PROJECT_MEETING.span);
  examPapers.forEach((p) => {
    if (`2026-12-${String(p.day).padStart(2, '0')}` === iso) {
      const [s, e] = p.time.split('–');
      out.push([0, hm(e) + 60]); // exam morning kept free, and an hour after the paper
      void s;
    }
  });
  if (iso === TODAY_ISO) out.push([0, hm(NOW_TIME)]);
  tasks.filter((t) => t.iso === iso).forEach((t) => out.push([hm(t.time) - 10, hm(t.time) + t.mins + 10]));
  return out;
}

export function freeSpans(iso: string, prefs: PrefId[], tasks: { iso: string; time: string; mins: number }[]): Span[] {
  const busy = busyOn(iso, tasks).sort((x, y) => x[0] - y[0]);
  const out: Span[] = [];
  windowsOf(iso, prefs).forEach(([ws, we]) => {
    let cur = ws;
    busy.forEach(([bs, be]) => {
      if (be <= cur || bs >= we) return;
      if (bs > cur) out.push([cur, Math.min(bs, we)]);
      cur = Math.max(cur, be);
    });
    if (cur < we) out.push([cur, we]);
  });
  return out.map(([s, e]): Span => [Math.ceil(s / 15) * 15, e]).filter(([s, e]) => e - s >= 30);
}

export const rangeEnd = (a: Answers) => (a.courses.length ? a.courses.map((c) => endOf(c, a.goal)).sort().slice(-1)[0] : addDays(TODAY_ISO, 7));
export const daysOf = (a: Answers) => {
  const end = rangeEnd(a);
  const out: string[] = [];
  for (let d = TODAY_ISO; d <= end; d = addDays(d, 1)) out.push(d);
  return out;
};

export type TimeInfo = { start: string; end: string; days: number; freeMin: number; freeWeekH: number; needMin: number; sugWeekH: number; capMin: number; perDay: number; fits: boolean; maxDayH: number };

export function timeInfo(a: Answers, existing: PlanTask[]): TimeInfo {
  const days = daysOf(a);
  const per = days.map((d) => freeSpans(d, a.prefs, existing).reduce((n, [s, e]) => n + e - s, 0));
  const freeMin = per.reduce((n, x) => n + x, 0);
  const weeks = Math.max(1, days.length / 7);
  const freeWeekH = Math.round(freeMin / 60 / weeks);
  const needMin = blocksOf(a).reduce((n, b) => n + b.mins, 0);
  const sugWeekH = Math.max(1, Math.min(freeWeekH, Math.max(3, Math.ceil(needMin / 60 / weeks))));
  const maxDayH = hours(Math.max(...per, 0));
  const capMin = a.time.mode === 'day' ? Math.min(freeMin, a.time.hoursDay * 60 * days.length) : Math.min(freeMin, sugWeekH * 60 * weeks);
  const perDay = a.time.mode === 'day' ? a.time.hoursDay * 60 : Math.max(blockLen(a), Math.ceil((sugWeekH * 60) / 7 / 15) * 15);
  return { start: TODAY_ISO, end: days[days.length - 1], days: days.length, freeMin, freeWeekH, needMin, sugWeekH, capMin, perDay, fits: capMin >= needMin * 0.95, maxDayH };
}

export function timeText(a: Answers, t: TimeInfo): string {
  const lead = `I'll put study blocks only in your free time from the timetable: about ${t.freeWeekH} h a week between ${dayLabel(t.start)} and ${dayLabel(t.end)}, after classes, labs and the project meeting. I never move your classes.`;
  const guard = a.goal === 'midsem' ? ' I stop each course the day before its paper and keep exam mornings free.' : '';
  if (!a.done.time) return `${lead} These topics need about ${hours(t.needMin)} h.${guard} How much of that time do you want to use?`;
  const fit = t.fits
    ? `That gives about ${hours(t.capMin)} h for the about ${hours(t.needMin)} h these topics need, so everything fits.`
    : `That gives about ${hours(t.capMin)} h, but these topics need about ${hours(t.needMin)} h, so I'll put weak topics first and keep secure ones to a quick recap.`;
  return `${lead} ${fit}${guard}`;
}

/* ───────────── Blocks and the plan ───────────── */

const blockLen = (a: Answers) => (a.prefs.includes('short') ? 30 : 45);
export type Block = { key: string; courseId: string; topic: string; type: string; title: string; mins: number; notBefore?: string; weekend?: boolean; to?: string };

const linkFor = (id: string, type: string, topic?: Topic) => {
  if (type === 'Practice paper') return `/student/exams?view=prepare&paper=${examOf(id)?.id ?? 'ds'}`;
  if (type === 'Practice') return `/student/courses/${id}/practice${topic?.unit ? `?unit=${topic.unit}` : ''}`;
  if (type === 'Flashcards') return `/student/courses/${id}?kai=cards`;
  if (type === 'Assignment') return `/student/courses/${id}?tab=assignments`;
  return `/student/courses/${id}`;
};
const nameOf = (t: Topic) => t.label.replace(/^Unit \d+ · /, '');

export function blocksOf(a: Answers): Block[] {
  const len = blockLen(a);
  const practice = a.prefs.includes('practice');
  const cards = a.prefs.includes('flashcards');
  const out: Block[] = [];
  a.courses.forEach((id) => {
    const topics = chosenTopics(id, a);
    const end = endOf(id, a.goal);
    const add = (t: Topic | undefined, type: string, title: string, mins = len, extra: Partial<Block> = {}) =>
      out.push({ key: `${id}-${out.length}`, courseId: id, topic: t ? nameOf(t) : shortName(id), type, title, mins, to: linkFor(id, type, t), ...extra });
    const order = [...topics].sort((x, y) => rank(x) - rank(y));
    order.forEach((t) => {
      const n = nameOf(t);
      if (t.state === 'todo') {
        if (t.id === 'a-rubric') add(t, 'Assignment', 'Check your draft against the rubric with KAI', 20);
        else add(t, 'Assignment', `Work on: ${n}`, len === 30 ? 30 : 60);
      } else if (t.state === 'weak') {
        add(t, 'Read', `Revise ${n} from your notes`);
        add(t, 'Practice', `Practise ${n} with KAI, 10 questions`);
        add(t, cards ? 'Flashcards' : 'Practice', cards ? `Flashcards: ${n}` : `Redo the ${t.quiz ?? 'quiz'} questions you missed on ${n}`, Math.min(len, 30));
      } else if (t.state === 'new') {
        add(t, 'Watch', `Catch up on the lectures on ${n}`);
        add(t, 'Worked examples', `Worked examples: ${n}`);
        if (practice) add(t, 'Practice', `Practise ${n} with KAI, 5 questions`, Math.min(len, 30));
      } else if (t.state === 'shaky' || t.state === 'own') {
        add(t, 'Read', `Revise ${n}`);
        add(t, 'Practice', `Practise ${n} with KAI`, Math.min(len, 30));
      } else if (t.state === 'secure' && a.goal !== 'assignment') {
        add(t, practice ? 'Practice' : cards ? 'Flashcards' : 'Recap', practice ? `Practice questions: ${n}` : cards ? `Flashcards: ${n}` : `Quick recap: ${n}`, Math.min(len, 30));
      }
    });
    if (a.goal === 'midsem' && examOf(id)) add(undefined, 'Practice paper', `Timed practice paper: ${shortName(id)}`, len === 30 ? 45 : 90, { notBefore: addDays(end, -3) });
    else if (a.goal === 'assignment') {
      const as = courseOf(id) && openAssignment(courseOf(id)!);
      if (as) add(undefined, 'Assignment', `Submit ${as.title} before 23:59`, 15, { notBefore: end });
    } else if (order.length) {
      const w = order[0];
      add(w, 'Practice', a.goal === 'catchup' ? `Checkpoint: explain ${nameOf(w)} in three lines` : `Final check: 5 questions on ${nameOf(w)}`, 20, { notBefore: addDays(end, -2) });
    }
    if (a.prefs.includes('group')) add(undefined, 'Group study', `Group study: bring your ${shortName(id)} doubts`, 60, { weekend: true });
  });
  return out;
}
const rank = (t: Topic) => ({ todo: 0, weak: 1, new: 2, shaky: 3, own: 3, secure: 4 })[t.state];

export type DraftTask = { rid: string; courseId: string; title: string; iso: string; time: string; mins: number; type: string; topic: string; to?: string; edited?: boolean; rewritten?: boolean };
export type Written = { tasks: DraftTask[]; dropped: number; notes: string[]; freeSlots: number };

export function writePlan(a: Answers, existing: PlanTask[]): Written {
  const t = timeInfo(a, existing);
  const days = daysOf(a);
  const queue: Record<string, Block[]> = {};
  blocksOf(a).forEach((b) => (queue[b.courseId] ??= []).push(b));
  const placed: DraftTask[] = [];
  let budget = t.capMin;
  let slots = 0;
  days.forEach((d) => {
    let used = 0;
    let last = '';
    const spans = freeSpans(d, a.prefs, existing);
    slots += spans.length;
    spans.forEach(([s, e]) => {
      let cur = s;
      for (;;) {
        const room = e - cur;
        let best: { b: Block; score: number } | null = null;
        Object.entries(queue).forEach(([cid, list]) => {
          const end = endOf(cid, a.goal);
          if (d > end || !list.length) return;
          const b = list.find((x) => (!x.notBefore || x.notBefore <= d) && (!x.weekend || isWeekend(d)) && x.mins <= room);
          if (!b || used + b.mins > t.perDay + 15 || b.mins > budget + 15) return;
          let score = list.length / (daysBetween(d, end) + 1);
          if (b.notBefore) score += 5;
          if (cid === last) score *= 0.5;
          if (!best || score > best.score) best = { b, score };
        });
        if (!best) break;
        const b = (best as { b: Block }).b;
        queue[b.courseId] = queue[b.courseId].filter((x) => x !== b);
        placed.push({ rid: `r${placed.length + 1}`, courseId: b.courseId, title: b.title, iso: d, time: clock(cur), mins: b.mins, type: b.type, topic: b.topic, to: b.to });
        used += b.mins;
        budget -= b.mins;
        last = b.courseId;
        cur = Math.ceil((cur + b.mins + 15) / 15) * 15;
      }
    });
  });
  const dropped = Object.values(queue).reduce((n, l) => n + l.length, 0);
  const notes: string[] = [];
  if (dropped) notes.push(`${plural(dropped, 'block')} didn't fit in the time you chose, mostly quick recaps. Add time or drop a course to fit them.`);
  if (a.goal === 'midsem') notes.push('Each course stops the day before its paper, and exam mornings stay free.');
  if (a.goal === 'assignment') notes.push('These blocks are time for you to do the work. KAI can check your draft against the rubric, but never writes any part of it.');
  if (a.notes) notes.push(`Your note: ${a.notes}`);
  notes.push('Study tasks are personal. Missing one never changes your grades.');
  return { tasks: placed.sort((x, y) => (x.iso + x.time).localeCompare(y.iso + y.time)), dropped, notes, freeSlots: slots };
}

/** Rewrites tasks as asked (sample logic): lighter, more practice, shorter, flashcards, evenings/mornings, no weekends. */
export function rewriteTasks(all: DraftTask[], pick: (t: DraftTask) => boolean, ask: string, a: Answers, existing: PlanTask[]): { tasks: DraftTask[]; said: string } {
  const q = ask.toLowerCase();
  let tasks = all.map((t) => ({ ...t }));
  const target = tasks.filter(pick);
  const did: string[] = [];
  const mark = (t: DraftTask) => (t.rewritten = true);
  if (/light|less|fewer|lighter|easier/.test(q)) {
    const drop = target.filter((t) => t.type === 'Recap' || t.type === 'Flashcards' || /^Redo/.test(t.title));
    const cut = drop.length ? drop : target.filter((_, i) => i % 4 === 3);
    tasks = tasks.filter((t) => !cut.includes(t));
    tasks.filter(pick).forEach((t) => {
      if (t.mins > 30 && t.type !== 'Practice paper') {
        t.mins = 30;
        mark(t);
      }
    });
    did.push(`removed ${plural(cut.length, 'task')} and kept blocks to 30 minutes`);
  }
  if (/practi[cs]e|question/.test(q)) {
    let n = 0;
    target.forEach((t) => {
      if (['Read', 'Recap', 'Watch', 'Flashcards'].includes(t.type)) {
        t.type = 'Practice';
        t.title = `Practise ${t.topic} with KAI, 10 questions`;
        t.to = `/student/courses/${t.courseId}/practice`;
        mark(t);
        n++;
      }
    });
    did.push(n ? `turned ${plural(n, 'reading task')} into practice questions` : 'kept the practice as it is: these tasks are already practice');
  }
  if (/short|30|smaller/.test(q)) {
    target.forEach((t) => {
      if (t.mins > 30) {
        t.mins = 30;
        mark(t);
      }
    });
    did.push('made blocks 30 minutes');
  }
  if (/flash ?cards?/.test(q)) {
    target.forEach((t) => {
      if (t.type === 'Recap' || t.type === 'Read') {
        t.type = 'Flashcards';
        t.title = `Flashcards: ${t.topic}`;
        t.to = `/student/courses/${t.courseId}?kai=cards`;
        mark(t);
      }
    });
    did.push('used flashcards for recaps');
  }
  const move = (want: PrefId[], cond: (t: DraftTask) => boolean, label: string) => {
    let n = 0;
    target.filter(cond).forEach((t) => {
      const others = tasks.filter((x) => x !== t);
      for (let i = 0; i < 10; i++) {
        const d = addDays(t.iso, i);
        if (d > endOf(t.courseId, a.goal)) break;
        if (/weekend/.test(q) && isWeekend(d)) continue;
        const span = freeSpans(d, want, [...existing, ...others]).find(([s, e]) => e - s >= t.mins);
        if (span) {
          t.iso = d;
          t.time = clock(span[0]);
          mark(t);
          n++;
          break;
        }
      }
    });
    did.push(`moved ${plural(n, 'task')} ${label}`);
  };
  if (/evening|night/.test(q)) move(['evenings'], (t) => hm(t.time) < 17 * 60, 'to the evening');
  else if (/morning/.test(q)) move(['mornings'], (t) => hm(t.time) >= 12 * 60, 'to the morning');
  if (/weekend|saturday|sunday/.test(q) && /no|free|off|without|not|skip/.test(q)) move(a.prefs, (t) => isWeekend(t.iso), 'off the weekend');
  if (!did.length) {
    target.forEach(mark);
    did.push(`kept “${ask.replace(/[.\s]+$/, '')}” as a note on these tasks`);
  }
  return { tasks: tasks.sort((x, y) => (x.iso + x.time).localeCompare(y.iso + y.time)), said: `I ${did.join(', ')}.` };
}

/* ───────────── Steps ───────────── */

export function stepFilled(a: Answers, k: StepKey): boolean {
  if (k === 'goal') return !!a.goal && (a.goal !== 'other' || !!a.goalText) && !!a.done.goal;
  if (k === 'courses') return !!a.done.courses && a.courses.length > 0;
  if (k === 'topics') return !!a.done.topics && a.courses.some((c) => chosenTopics(c, a).length > 0);
  return !!a.done[k];
}
export const requiredDone = (a: Answers) => (['goal', 'courses', 'topics', 'time'] as StepKey[]).every((k) => stepFilled(a, k));
export const nextStep = (a: Answers): StepKey | 'final' => (['goal', 'courses', 'topics', 'time'] as StepKey[]).find((k) => !stepFilled(a, k)) ?? (a.done.prefs ? 'final' : 'prefs');

export const goalLabel = (a: Answers) => (a.goal === 'other' ? a.goalText || 'Something else' : STUDY_GOALS.find((g) => g.id === a.goal)?.short ?? '');
export const coursesText = (ids: string[]) => ids.map(shortName).join(', ');
export const prefsText = (a: Answers) => [...STUDY_PREFS.filter((p) => a.prefs.includes(p.id)).map((p) => p.label), ...(a.notes ? [a.notes] : [])].join(' · ');

export function stepValue(a: Answers, k: StepKey, existing: PlanTask[]): string {
  if (k === 'goal') return goalLabel(a);
  if (k === 'courses') return a.courses.length && (a.done.courses || a.inferred.courses) ? coursesText(a.courses) : '';
  if (k === 'topics') {
    if (!a.done.topics) return '';
    const all = a.courses.flatMap((c) => chosenTopics(c, a));
    const weak = all.filter((t) => t.state === 'weak' || t.state === 'todo').length;
    return `${plural(all.length, 'topic')}${weak ? ` · ${weak} to work on` : ''}`;
  }
  if (k === 'time') {
    if (!a.done.time) return '';
    const t = timeInfo(a, existing);
    return a.time.mode === 'day' ? `${a.time.hoursDay} h a day · ${t.fits ? 'fits' : 'tight'}` : `About ${t.sugWeekH} h a week · ${t.freeWeekH} h free`;
  }
  return a.done.prefs ? prefsText(a) || 'Nothing special' : '';
}

/* ───────────── Typed text ───────────── */

const ALIASES: [string, RegExp][] = [
  ['cs-601', /\b(ds|dsa|data ?structures?)\b/],
  ['cs-602', /\b(os|operating ?systems?)\b/],
  ['cs-603', /\b(dbms|databases?( management)?( systems?)?|sql)\b/],
  ['cs-604', /\b(cn|computer networks?|networks?|networking)\b/],
  ['cs-605', /\b(se|software ?engineering)\b/],
  ['ma-601', /\b(dm|discrete( math(s|ematics)?)?|maths?)\b/],
];
const TOPIC_WORDS: [RegExp, string, string][] = [
  [/deadlock/, 'cs-602', 'u4'],
  [/sched/, 'cs-602', 'u2'],
  [/b-?trees?|avl|balanced/, 'cs-601', 'u4'],
  [/\bbst\b|binary search/, 'cs-601', 'u3'],
  [/graph/, 'ma-601', 'u4'],
  [/normali[sz]/, 'cs-603', 'u4'],
  [/data link/, 'cs-604', 'u3'],
  [/testing/, 'cs-605', 'u4'],
];
const coursesIn = (t: string) => ALIASES.filter(([, re]) => re.test(t)).map(([id]) => id);

export type Read = { yes: boolean; apply: ((x: Answers) => void) | null; keys: StepKey[]; understood: string[]; question?: string };

export function interpret(raw: string, a: Answers): Read {
  const t = ` ${raw.toLowerCase().replace(/[’']/g, '')} `;
  const out: Read = { yes: false, apply: null, keys: [], understood: [], question: undefined };
  const fns: ((x: Answers) => void)[] = [];
  if (/^\s*(yes|yeah|yep|ok|okay|sure|go ahead|looks (right|good)|sounds good|continue|fine|correct|do it|create( the)? plan)\b/.test(t) && t.trim().split(/\s+/).length <= 4) {
    out.yes = true;
    return out;
  }
  // Goal
  const goal: GoalId | null = /mid.?sems?|exams?|revision|revise for/.test(t) ? 'midsem' : /catch(ing)? up|behind/.test(t) ? 'catchup' : /assignment|submission|submit/.test(t) ? 'assignment' : /weak|improve/.test(t) ? 'weak' : null;
  if (goal && goal !== a.goal) {
    fns.push((x) => {
      x.goal = goal;
      x.done.goal = true;
      if (!x.done.courses) x.courses = defaultCourses(goal);
    });
    out.keys.push('goal');
    out.understood.push(`Goal: ${STUDY_GOALS.find((g) => g.id === goal)?.short}`);
  }
  // Courses: removals, "only", additions
  const neg = t.match(/\b(?:not|no|without|skip|drop|except|remove|leave out)\b([^,.;]*)/g) ?? [];
  const removed = uniq(neg.flatMap(coursesIn));
  const mentioned = coursesIn(t.replace(/\b(?:not|no|without|skip|drop|except|remove|leave out)\b([^,.;]*)/g, ' ')).filter((c) => !removed.includes(c));
  const topicHits = TOPIC_WORDS.filter(([re]) => re.test(t));
  const added = uniq([...mentioned, ...topicHits.map(([, c]) => c)]).filter((c) => !removed.includes(c));
  if (added.length || removed.length) {
    const only = /\bonly\b|\bjust\b/.test(t);
    fns.push((x) => {
      const base = only ? [] : x.courses.length ? x.courses : x.done.courses ? [] : defaultCourses(x.goal);
      x.courses = uniq([...base, ...added]).filter((c) => !removed.includes(c));
      x.courses = studentCourses.map((c) => c.id).filter((id) => x.courses.includes(id));
      x.done.courses = true;
      delete x.done.topics;
    });
    out.keys.push('courses');
    if (added.length) out.understood.push(`${only ? 'Only ' : 'Courses: '}${coursesText(added)}`);
    if (removed.length) out.understood.push(`Leave out ${coursesText(removed)}`);
  }
  if (topicHits.length) {
    fns.push((x) => {
      topicHits.forEach(([, c, u]) => {
        const cur = x.topics[c] ?? defaultTopics(c, x);
        x.topics[c] = uniq([...cur, u]);
      });
      x.done.topics = true;
    });
    out.keys.push('topics');
    out.understood.push(`Topics: ${topicHits.map(([, c, u]) => topicsOf(c, { goal: 'midsem', extra: {} }).find((x) => x.id === u)?.label.replace(/^Unit \d+ · /, '') ?? u).join(', ')}`);
  }
  // Time
  const perDay = t.match(/(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hours?)\s*(?:a|per|each|every)?\s*(?:day|daily|night|evening)/) ?? t.match(/(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hours?)\s+daily/);
  const minDay = t.match(/(\d+)\s*(?:min|mins|minutes)\s*(?:a|per|each|every)\s*day/);
  const perWeek = t.match(/(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hours?)\s*(?:a|per|each|every)\s*week/);
  const oneHour = /\b(an|one) hour (a|per|each|every) day\b/.test(t);
  const hd = perDay ? Number(perDay[1]) : minDay ? Number(minDay[1]) / 60 : perWeek ? Math.round((Number(perWeek[1]) / 7) * 2) / 2 : oneHour ? 1 : 0;
  if (hd > 0) {
    const v = Math.min(8, Math.max(0.5, Math.round(hd * 2) / 2));
    fns.push((x) => {
      x.time = { mode: 'day', hoursDay: v };
      x.done.time = true;
    });
    out.keys.push('time');
    out.understood.push(perWeek ? `About ${perWeek[1]} h a week (${v} h a day)` : `${v} h a day`);
  }
  // Preferences
  const prefs: PrefId[] = [];
  if (/morning/.test(t)) prefs.push('mornings');
  if (/evening|night/.test(t)) prefs.push('evenings');
  if (/short|30.?min(ute)? blocks?|small blocks/.test(t)) prefs.push('short');
  if (/practi[cs]e|questions|mcqs?/.test(t)) prefs.push('practice');
  if (/flash ?cards?/.test(t)) prefs.push('flashcards');
  if (/group|friends|together|classmates/.test(t)) prefs.push('group');
  if (prefs.length) {
    fns.push((x) => {
      x.prefs = uniq([...x.prefs, ...prefs]);
      x.done.prefs = true;
    });
    out.keys.push('prefs');
    out.understood.push(STUDY_PREFS.filter((p) => prefs.includes(p.id)).map((p) => p.label).join(' · '));
  }
  if (fns.length) {
    out.apply = (x) => fns.forEach((f) => f(x));
    return out;
  }
  if (/\b(change|different|edit|redo|fix|adjust|update|more|less|help|plan)\b/.test(t) || t.trim().split(/\s+/).length <= 2)
    out.question = 'Do you want to change the goal, the courses, the topics or the time you have? You can say it in your own words, like “only OS and DBMS, 1 hour a day”.';
  return out;
}
