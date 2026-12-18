/**
 * Student goals: the deterministic rules behind every number KAI shows.
 * - Grades: a course’s percentage is released marks (fixed) plus what you score in what is still open, by weight.
 *   Grade points follow the grade scale (O 10 · A+ 9 · A 8 · B+ 7 · B 6 · C 5). SGPA = Σ credits × points ÷ 21.
 * - “Now” uses released marks only. Completing study tasks never changes it.
 * - KAI’s SGPA proposal raises the subjects with the lowest mark needed on what is left first, one grade at a time,
 *   preferring more credits, until the target is met (or says it cannot be met from released marks).
 * - Focus actions come from the action catalogue (each cites a record). Ranked by lift × weight and urgency
 *   (days until it counts). An action shared by two goals is stored once, in the goal created first.
 */
import { addDays, dayLabel, TODAY_ISO, type PlanTask, type PracticeRun } from '@/data/student/learn.sample';
import {
  actionCatalogue,
  courseMarks,
  GRADES,
  marksOf,
  placementAreas,
  sem7Prereq,
  SEM6_END,
  SEM7_END,
  topicGoals,
  type CatalogueAction,
  type CourseMarks,
  type Grade,
} from '@/data/student/goals.sample';
import { sem7Courses, sgpaBySemester, nextSem } from '@/data/student/results.sample';
import { osUpcoming } from '@/data/student/attendance.sample';
import { drives } from '@/data/student/placements.sample';
import { freeEveningSlot, nextFreeSlot, uid } from '@/screens/student/learn/store';
import type { ChatDraft, Feel, GoalAction, GoalKind, StudentGoal, SubjectPlan } from './types';

export const round2 = (n: number) => Math.round(n * 100) / 100;
export const fmt1 = (n: number) => (Math.round(n * 10) / 10).toFixed(1);
export const daysUntil = (iso: string, from = TODAY_ISO) => Math.round((new Date(`${iso}T00:00:00`).getTime() - new Date(`${from}T00:00:00`).getTime()) / 864e5);
export const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;
const clamp = (n: number, a = 0, b = 100) => Math.max(a, Math.min(b, n));

export const KIND_META: Record<GoalKind | 'exam', { label: string; icon: 'chart' | 'book' | 'attendance' | 'idea' | 'refresh' | 'briefcase' | 'target' | 'exam' }> = {
  sgpa: { label: 'Semester SGPA', icon: 'chart' },
  grade: { label: 'Course grade', icon: 'book' },
  attendance: { label: 'Attendance', icon: 'attendance' },
  topic: { label: 'Skill or topic', icon: 'idea' },
  habit: { label: 'Habit', icon: 'refresh' },
  placement: { label: 'Placement', icon: 'briefcase' },
  custom: { label: 'Custom', icon: 'target' },
  exam: { label: 'Study plan goal', icon: 'exam' },
};

/* ════════════ Grades and SGPA ════════════ */

export const bandOf = (pct: number) => GRADES.find((g) => pct >= g.min - 1e-9) ?? GRADES[GRADES.length - 1];
export const bandByGrade = (g: Grade) => GRADES.find((x) => x.g === g)!;
const nextBand = (g: Grade) => GRADES[GRADES.findIndex((x) => x.g === g) - 1];

export function courseState(c: CourseMarks, sim?: Record<string, number>) {
  const rel = c.comps.filter((x) => x.mine !== undefined);
  const open = c.comps.filter((x) => x.mine === undefined);
  const relW = rel.reduce((n, x) => n + x.weight, 0);
  const got = rel.reduce((n, x) => n + ((x.mine ?? 0) / x.of) * x.weight, 0);
  const openW = open.reduce((n, x) => n + x.weight, 0);
  const nowPct = relW ? (got / relW) * 100 : 0;
  const scen = got + open.reduce((n, x) => n + ((sim?.[`${c.id}:${x.id}`] ?? nowPct) / 100) * x.weight, 0);
  return { rel, open, relW, got, openW, nowPct, scenarioPct: scen };
}
/** Mark needed on average in what is still open to reach a grade (percent). */
export function needFor(c: CourseMarks, g: Grade) {
  const st = courseState(c);
  if (!st.openW) return st.nowPct >= bandByGrade(g).min ? 0 : Infinity;
  return ((bandByGrade(g).min - st.got) / st.openW) * 100;
}
export const nowGrade = (c: CourseMarks) => bandOf(courseState(c).nowPct).g as Grade;
export const sgpaOf = (grades: Record<string, Grade>) => courseMarks.reduce((n, c) => n + c.credits * bandByGrade(grades[c.id] ?? nowGrade(c)).pts, 0) / courseMarks.reduce((n, c) => n + c.credits, 0);
export const currentGrades = () => Object.fromEntries(courseMarks.map((c) => [c.id, nowGrade(c)])) as Record<string, Grade>;
export const SGPA_NOW = sgpaOf(currentGrades());
export const SGPA_PREV = sgpaBySemester[sgpaBySemester.length - 1].value;

/** KAI distributes an SGPA target over subjects: lowest needed mark first, more credits first, one grade at a time. */
export function proposeGrades(target: number, keep: string[] = []) {
  const grades = currentGrades();
  const raises: { id: string; to: Grade; need: number }[] = [];
  for (let i = 0; i < 20 && sgpaOf(grades) < target - 1e-9; i++) {
    const opts = courseMarks
      .filter((c) => !keep.includes(c.id) && nextBand(grades[c.id]))
      .map((c) => ({ c, to: nextBand(grades[c.id]).g as Grade, need: needFor(c, nextBand(grades[c.id]).g as Grade) }))
      .filter((o) => o.need <= 100)
      .sort((a, b) => a.need / a.c.credits - b.need / b.c.credits);
    if (!opts.length) break;
    grades[opts[0].c.id] = opts[0].to;
    const prev = raises.findIndex((r) => r.id === opts[0].c.id);
    if (prev >= 0) raises.splice(prev, 1);
    raises.push({ id: opts[0].c.id, to: opts[0].to, need: opts[0].need });
  }
  const sgpa = sgpaOf(grades);
  const maxNeed = raises.reduce((n, r) => Math.max(n, r.need), 0);
  return { grades, sgpa, raises, maxNeed, reachable: sgpa >= target - 1e-9 };
}

export type Candidate = { value: number; label: string; needs: string; tag?: 'KAI pick' | 'Stretch' | 'Not reachable'; why: string };

/** 3–5 target chips with what each needs. KAI pick = the most ambitious target whose hardest subject needs ≤ 86% on what is left. */
export function candidatesFor(d: { kind?: GoalKind; term?: 6 | 7; courseId?: string; topic?: string }): Candidate[] {
  if (d.kind === 'sgpa' && d.term !== 7) {
    const vals = [8.75, 9.0, 9.25, 9.5, 9.75];
    const list = vals.map((v) => {
      const p = proposeGrades(v);
      const names = p.raises.map((r) => `${marksOf(r.id)!.short} to ${r.to}`);
      return { value: v, p, needs: p.reachable ? (names.length ? `needs ${names.join(', ')}` : 'your released marks already give this') : 'not reachable from released marks' };
    });
    const pick = [...list].reverse().find((x) => x.p.reachable && x.p.maxNeed <= 86);
    return list.map((x) => ({
      value: x.value,
      label: `SGPA ${x.value.toFixed(2)}`,
      needs: x.needs,
      tag: !x.p.reachable ? 'Not reachable' : x === pick ? 'KAI pick' : pick && x.value > pick.value ? 'Stretch' : undefined,
      why: x.p.reachable ? `+${round2(Math.max(0, x.value - SGPA_NOW)).toFixed(2)} on ${SGPA_NOW.toFixed(2)} · hardest: ${Math.round(x.p.maxNeed)}% on what is left` : 'Even 100% on everything left falls short',
    }));
  }
  if (d.kind === 'sgpa') {
    return [9.0, 9.25, 9.5].map((v) => ({ value: v, label: `SGPA ${v.toFixed(2)}`, needs: v <= SGPA_PREV ? 'you reached 9.25 in Semester 5' : 'O in 3 of 6 courses', tag: v === 9.25 ? 'KAI pick' : v > 9.25 ? 'Stretch' : undefined, why: 'No Sem 7 marks yet; based on Sem 6 and prerequisites' }));
  }
  if (d.kind === 'grade') {
    const c = marksOf(d.courseId) ?? courseMarks[1];
    const now = nowGrade(c);
    const list = (['O', 'A+', 'A', 'B+'] as Grade[]).map((g) => ({ g, need: needFor(c, g) }));
    const pick = [...list].reverse().filter((x) => x.need <= 86).pop();
    return list.map((x) => ({
      value: bandByGrade(x.g).min,
      label: `${x.g} in ${c.short}`,
      needs: x.need > 100 ? 'not reachable from released marks' : x.need <= 0 ? 'already there on released marks' : `needs ${Math.round(x.need)}% on what is left`,
      tag: x.need > 100 ? 'Not reachable' : x === pick ? 'KAI pick' : pick && bandByGrade(x.g).min > bandByGrade(pick.g).min ? 'Stretch' : undefined,
      why: `Now ${fmt1(courseState(c).nowPct)}% (${now}) on ${courseState(c).relW}% released`,
    }));
  }
  if (d.kind === 'attendance') {
    const c = marksOf(d.courseId) ?? courseMarks[1];
    return [75, 80, 85].map((t) => {
      const n = Math.max(0, Math.ceil(((t / 100) * c.held - c.attended) / (1 - t / 100)));
      return { value: t, label: `${c.short} to ${t}%`, needs: n ? `needs ${n} classes in a row` : 'already there', tag: t === 75 ? 'KAI pick' : t === 85 ? 'Stretch' : undefined, why: `Now ${fmt1((c.attended / c.held) * 100)}% (${c.attended} of ${c.held})` };
    });
  }
  if (d.kind === 'topic') {
    const t = topicGoals[d.topic ?? 'btree'];
    return [6, 7, 8, 9].map((v) => ({ value: v, label: `${v}/10 on ${t.label}`, needs: `+${v - t.now} on ${t.now}/10`, tag: v === 8 ? 'KAI pick' : v === 9 ? 'Stretch' : undefined, why: `Before ${t.quiz}` }));
  }
  if (d.kind === 'habit') return [2, 3, 4, 5].map((v) => ({ value: v, label: `${v} times a week`, needs: `${v * 20} minutes a week`, tag: v === 3 ? 'KAI pick' : v === 5 ? 'Stretch' : undefined, why: 'You practised 2 times last week' }));
  if (d.kind === 'placement') return [4, 5].map((v) => ({ value: v, label: `${v} of 5 areas ready`, needs: v === 5 ? 'system design and a mock interview too' : 'system design can wait', tag: v === 4 ? 'KAI pick' : 'Stretch', why: '2 of 5 areas ready now' }));
  return [];
}

/* ════════════ Measures (Previous · Now · Target) ════════════ */

export type Provenance = 'Official' | 'Estimate' | 'Target' | 'Projected' | 'Measured';
export type Measure = {
  prev?: { value: string; label: string; badge: Provenance };
  now: { value: string; label: string; badge: Provenance };
  target: { value: string; label: string };
  /** Bar values out of 100 */
  bar: { now: number; target: number };
  /** True when the bar is a score from released marks (Home labels it so) */
  score: boolean;
  short: string;
};

export type Ctx = { tasks: PlanTask[]; practice: PracticeRun[] };

export const habitDoneThisWeek = (ctx: Ctx) => {
  const wk = ['Mon 30 Nov', 'Tue 1 Dec', 'Wed 2 Dec', 'Thu 3 Dec', 'Fri 4 Dec', 'Sat 5 Dec', 'Sun 6 Dec'];
  return ctx.practice.filter((r) => wk.includes(r.when) || /today/i.test(r.when)).length;
};

export function measureOf(g: StudentGoal, ctx: Ctx): Measure {
  const by = dayLabel(g.deadline);
  if (g.kind === 'sgpa' && g.term === 7) {
    const est = sem7Estimate();
    return { prev: { value: SGPA_PREV.toFixed(2), label: 'Semester 5', badge: 'Official' }, now: { value: est.toFixed(2), label: 'From Sem 6 and prerequisites', badge: 'Estimate' }, target: { value: g.target.toFixed(2), label: `Semester 7 · by ${by}` }, bar: { now: est * 10, target: g.target * 10 }, score: false, short: `SGPA ${est.toFixed(2)} → ${g.target.toFixed(2)}` };
  }
  if (g.kind === 'sgpa')
    return { prev: { value: SGPA_PREV.toFixed(2), label: 'Semester 5', badge: 'Official' }, now: { value: SGPA_NOW.toFixed(2), label: 'Released marks only', badge: 'Estimate' }, target: { value: g.target.toFixed(2), label: `Semester 6 · by ${by}` }, bar: { now: SGPA_NOW * 10, target: g.target * 10 }, score: true, short: `SGPA ${SGPA_NOW.toFixed(2)} → ${g.target.toFixed(2)}` };
  if (g.kind === 'grade') {
    const c = marksOf(g.courseId)!;
    const st = courseState(c);
    const before = c.comps.filter((x) => x.mine !== undefined).slice(0, -1);
    const bw = before.reduce((n, x) => n + x.weight, 0);
    const bp = bw ? (before.reduce((n, x) => n + ((x.mine ?? 0) / x.of) * x.weight, 0) / bw) * 100 : st.nowPct;
    const tg = bandOf(g.target).g;
    return { prev: { value: `${fmt1(bp)}%`, label: 'Before the latest mark', badge: 'Official' }, now: { value: `${fmt1(st.nowPct)}%`, label: `${nowGrade(c)} · ${st.relW}% released`, badge: 'Official' }, target: { value: `${tg} · ${g.target}%`, label: `${c.short} · by ${by}` }, bar: { now: st.nowPct, target: g.target }, score: true, short: `${c.short} ${fmt1(st.nowPct)}% → ${tg}` };
  }
  if (g.kind === 'attendance') {
    const c = marksOf(g.courseId)!;
    const now = (c.attended / c.held) * 100;
    return { prev: { value: `${fmt1(((c.attended) / (c.held - 1)) * 100)}%`, label: 'Before Mon 30 Nov (absent)', badge: 'Measured' }, now: { value: `${fmt1(now)}%`, label: `${c.attended} of ${c.held} classes`, badge: 'Measured' }, target: { value: `${g.target}%`, label: `by ${by}` }, bar: { now, target: g.target }, score: false, short: `${c.short} ${fmt1(now)}% → ${g.target}%` };
  }
  if (g.kind === 'topic') {
    const t = topicGoals[g.topic ?? 'btree'];
    return { prev: { value: '2.5/10', label: 'Quiz 3 B-tree marks (1 of 4)', badge: 'Official' }, now: { value: `${t.now}/10`, label: 'Quiz answers and KAI practice', badge: 'Estimate' }, target: { value: `${g.target}/10`, label: `by ${by}` }, bar: { now: t.now * 10, target: g.target * 10 }, score: false, short: `${t.label} ${t.now}/10 → ${g.target}/10` };
  }
  if (g.kind === 'habit') {
    const n = habitDoneThisWeek(ctx);
    return { prev: { value: '2', label: 'Last week', badge: 'Measured' }, now: { value: `${n} of ${g.target}`, label: 'This week, from KAI practice', badge: 'Measured' }, target: { value: `${g.target} a week`, label: `until ${by}` }, bar: { now: clamp((n / g.target) * 100), target: 100 }, score: false, short: `${n} of ${g.target} this week` };
  }
  if (g.kind === 'placement') {
    const ready = placementReady(g);
    return { now: { value: `${ready} of 5`, label: 'Areas ready', badge: 'Estimate' }, target: { value: `${g.target} of 5`, label: `${g.company ?? 'Razorpay'} · by ${by}` }, bar: { now: ready * 20, target: g.target * 20 }, score: false, short: `${ready} of 5 areas → ${g.target}` };
  }
  const acts = g.actions.filter((a) => a.included);
  const done = acts.filter((a) => taskDone(a, ctx)).length;
  return { now: { value: `${done} of ${acts.length || 2}`, label: 'Steps done', badge: 'Measured' }, target: { value: g.check || 'Done', label: `by ${by}` }, bar: { now: acts.length ? (done / acts.length) * 100 : 0, target: 100 }, score: false, short: `${done} of ${acts.length || 2} steps` };
}

const sem7Estimate = () => {
  const cur = Object.fromEntries(courseMarks.map((c) => [c.id, courseState(c).nowPct]));
  const pts = sem7Courses.map((c) => {
    const p = sem7Prereq[c.code];
    const pct = p ? p.from.reduce((n, id) => n + (cur[id] ?? 80), 0) / p.from.length : 80;
    return c.credits * bandOf(pct).pts;
  });
  return pts.reduce((n, x) => n + x, 0) / nextSem.credits;
};
const placementReady = (g: StudentGoal) => {
  const done = new Set(g.actions.filter((a) => a.taskId).map((a) => a.unitId));
  return placementAreas.filter((a) => a.now >= 60 || done.has(a.id)).length;
};
export const taskDone = (a: GoalAction, ctx: Ctx) => !!a.taskId && !!ctx.tasks.find((t) => t.id === a.taskId)?.done;

/* ════════════ Units (“what to focus on”, one card per contributing unit) ════════════ */

export type Unit = {
  id: string;
  label: string;
  sub: string;
  weight: number;
  weightLabel: string;
  now: number;
  target: number;
  nowLabel: string;
  targetLabel: string;
  gapLabel: string;
  reason: string;
  fixed: string[];
  open: { key: string; label: string; date: string; weight: number; courseId: string; compId: string }[];
  priority: 'High' | 'Medium' | 'Low';
  note?: string;
};

function withPriority(units: Omit<Unit, 'priority'>[]): Unit[] {
  const wg = (u: Omit<Unit, 'priority'>) => u.weight * Math.max(0, u.target - u.now);
  const max = Math.max(1, ...units.map(wg));
  return units
    .map((u) => ({ ...u, priority: (wg(u) >= 0.6 * max && wg(u) > 0 ? 'High' : wg(u) >= 0.25 * max && wg(u) > 0 ? 'Medium' : 'Low') as Unit['priority'] }))
    .sort((a, b) => wg(b) - wg(a));
}

export function subjectPlanFor(g: { target?: number; subjects?: Record<string, SubjectPlan>; term?: 6 | 7 }): Record<string, SubjectPlan> {
  if (g.subjects && Object.keys(g.subjects).length) return g.subjects;
  const p = proposeGrades(g.target ?? 9.25);
  return Object.fromEntries(courseMarks.map((c) => [c.id, { grade: p.grades[c.id], feel: feelFromMarks(c) }]));
}
export const feelFromMarks = (c: CourseMarks): Feel => {
  const st = courseState(c);
  const low = c.comps.some((x) => x.mine !== undefined && x.mine / x.of < 0.6);
  return st.nowPct >= 85 && !low ? 'confident' : st.nowPct < 70 || (low && c.attended / c.held < 0.75) ? 'struggling' : 'okay';
};

export function unitsOf(g: StudentGoal | (ChatDraft & { id?: string })): Unit[] {
  const kind = g.kind;
  if (kind === 'sgpa' && g.term === 7) {
    const mix = sem7Courses;
    return withPriority(
      mix.map((c) => {
        const p = sem7Prereq[c.code];
        const pct = p ? p.from.reduce((n, id) => n + courseState(marksOf(id)!).nowPct, 0) / p.from.length : 80;
        const tgt = (g.target ?? 9.25) > 9 ? (c.fit >= 0.8 ? 90 : 80) : c.fit >= 0.85 ? 80 : 70;
        return { id: c.code, label: `${c.code} · ${c.title}`, sub: `${c.credits} credits · provisional`, weight: c.credits, weightLabel: `Credits count × ${c.credits}`, now: pct, target: tgt, nowLabel: `${fmt1(pct)}% est.`, targetLabel: bandOf(tgt).g, gapLabel: tgt > pct ? `+${fmt1(tgt - pct)} pts` : 'On course', reason: `No Sem 7 marks yet; based on Sem 6 and prerequisites. ${p?.note ?? ''}`, fixed: [], open: [{ key: `${c.code}:all`, label: 'Internals and end-sem', date: 'Jan to May 2027', weight: 100, courseId: c.code, compId: 'all' }] };
      }),
    );
  }
  if (kind === 'sgpa') {
    const plan = subjectPlanFor(g);
    return withPriority(
      courseMarks.map((c) => {
        const st = courseState(c);
        const sp = plan[c.id] ?? { grade: nowGrade(c), feel: 'okay' as Feel };
        const tgt = sp.keep ? st.nowPct : Math.max(bandByGrade(sp.grade).min, 0);
        const feelBoost = sp.feel === 'struggling' ? 1.3 : sp.feel === 'confident' ? 0.8 : 1;
        const need = needFor(c, sp.grade);
        return {
          id: c.id,
          label: `${c.code} · ${c.title}`,
          sub: `${c.credits} credits · ${c.lecturer}`,
          weight: c.credits * feelBoost,
          weightLabel: `Credits count × ${c.credits}`,
          now: st.nowPct,
          target: tgt,
          nowLabel: `${fmt1(st.nowPct)}% · ${nowGrade(c)}`,
          targetLabel: sp.keep ? `${nowGrade(c)} (keep)` : sp.grade,
          gapLabel: tgt > st.nowPct + 0.05 ? `+${fmt1(tgt - st.nowPct)} pts · ${Math.round(need)}% on what is left` : 'Holding is enough',
          reason: reasonFor(c),
          fixed: st.rel.map((x) => `${x.title}: ${x.mine} of ${x.of}`),
          open: st.open.map((x) => ({ key: `${c.id}:${x.id}`, label: x.title, date: x.date, weight: x.weight, courseId: c.id, compId: x.id })),
        };
      }),
    );
  }
  if (kind === 'grade') {
    const c = marksOf(g.courseId) ?? courseMarks[1];
    const st = courseState(c);
    const need = ((g.target ?? 70) - st.got) / Math.max(1, st.openW) * 100;
    const groups = ['Quiz', 'Assignment', 'Lab', 'Mid-sem', 'End-sem'] as const;
    const us: Omit<Unit, 'priority'>[] = groups
      .map((t) => {
        const cs = c.comps.filter((x) => x.type === t);
        if (!cs.length) return null;
        const rel = cs.filter((x) => x.mine !== undefined);
        const open = cs.filter((x) => x.mine === undefined);
        const w = cs.reduce((n, x) => n + x.weight, 0);
        const relPct = rel.length ? (rel.reduce((n, x) => n + ((x.mine ?? 0) / x.of) * x.weight, 0) / rel.reduce((n, x) => n + x.weight, 0)) * 100 : st.nowPct;
        const tgt = open.length ? clamp(need) : relPct;
        return {
          id: t,
          label: t === 'Quiz' ? 'Quizzes' : t === 'Assignment' ? 'Assignments' : t === 'Lab' ? 'Labs' : t,
          sub: `${w}% of ${c.short}`,
          weight: open.reduce((n, x) => n + x.weight, 0) || 0.1,
          weightLabel: `${w}% of the grade`,
          now: relPct,
          target: tgt,
          nowLabel: rel.length ? `${fmt1(relPct)}%` : 'Not marked yet',
          targetLabel: open.length ? `${Math.round(tgt)}%` : 'Fixed',
          gapLabel: open.length ? `${Math.round(tgt)}% needed on ${open.map((x) => x.title.split(' · ')[0]).join(', ')}` : 'All released',
          reason: rel.length ? rel.map((x) => `${x.title.split(' · ')[0]}: ${x.mine} of ${x.of}`).join(' · ') : `Open: ${open.map((x) => `${x.title.split(' · ')[0]} ${x.date}`).join(' · ')}`,
          fixed: rel.map((x) => `${x.title}: ${x.mine} of ${x.of}`),
          open: open.map((x) => ({ key: `${c.id}:${x.id}`, label: x.title, date: x.date, weight: x.weight, courseId: c.id, compId: x.id })),
        };
      })
      .filter(Boolean) as Omit<Unit, 'priority'>[];
    if (c.attended / c.held < 0.75)
      us.push({ id: 'Attendance', label: 'Attendance (eligibility)', sub: 'Below 75% bars the end-sem', weight: 3, weightLabel: 'Eligibility rule', now: (c.attended / c.held) * 100, target: 75, nowLabel: `${fmt1((c.attended / c.held) * 100)}%`, targetLabel: '75%', gapLabel: '4 classes in a row', reason: `${c.attended} of ${c.held} · absent Mon 30 Nov`, fixed: [], open: [] });
    return withPriority(us);
  }
  if (kind === 'attendance') {
    const cs = courseMarks.filter((c) => c.id === g.courseId || (!g.courseId && c.attended / c.held < 0.75));
    return withPriority(
      cs.map((c) => {
        const now = (c.attended / c.held) * 100;
        const t = g.target ?? 75;
        return { id: c.id, label: `${c.code} · ${c.title}`, sub: `${c.attended} of ${c.held} classes`, weight: c.credits, weightLabel: `${c.credits} credits`, now, target: t, nowLabel: `${fmt1(now)}%`, targetLabel: `${t}%`, gapLabel: now >= t ? 'Already there' : `${Math.ceil(((t / 100) * c.held - c.attended) / (1 - t / 100))} classes in a row`, reason: c.id === 'cs-602' ? 'Absent Mon 30 Nov · Friday lab clashes with the inter-college debate' : 'From your attendance record', fixed: ['Classes held so far are fixed'], open: [] };
      }),
    );
  }
  if (kind === 'topic') {
    const t = topicGoals[g.topic ?? 'btree'];
    return withPriority(t.parts.map((p) => ({ id: p.id, label: p.label, sub: t.label, weight: 1, weightLabel: 'Part of the topic', now: p.now, target: (g.target ?? 8) * 10, nowLabel: `${p.now}%`, targetLabel: `${(g.target ?? 8) * 10}%`, gapLabel: `+${(g.target ?? 8) * 10 - p.now} pts`, reason: p.why, fixed: [], open: [] })));
  }
  if (kind === 'placement')
    return withPriority(placementAreas.map((a) => ({ id: a.id, label: a.label, sub: g.company ?? 'Razorpay', weight: 1, weightLabel: 'One of 5 areas', now: a.now, target: 80, nowLabel: `${a.now}%`, targetLabel: 'Ready', gapLabel: a.now >= 80 ? 'Ready' : `+${80 - a.now} pts`, reason: a.why, fixed: [], open: [] })));
  if (kind === 'habit') return withPriority([{ id: 'week', label: 'Practice sessions this week', sub: 'Mon 23 to Sun 6 Dec', weight: 1, weightLabel: 'Weekly', now: 33, target: 100, nowLabel: '1 session', targetLabel: `${g.target ?? 3} sessions`, gapLabel: `${(g.target ?? 3) - 1} more by Sun 6 Dec`, reason: 'From your KAI practice history', fixed: [], open: [] }]);
  return withPriority([{ id: 'check', label: g.check || 'Your check', sub: g.text || 'Custom goal', weight: 1, weightLabel: 'Your goal', now: 0, target: 100, nowLabel: 'Not started', targetLabel: 'Done', gapLabel: 'All steps', reason: 'You set this check', fixed: [], open: [] }]);
}

function reasonFor(c: CourseMarks) {
  const st = courseState(c);
  const last = st.rel[st.rel.length - 1];
  const att = (c.attended / c.held) * 100;
  const nextOpen = st.open[0];
  return `Internals ${round2(st.got)} of ${st.relW} released · latest: ${last ? `${last.title.split(' · ')[0]} ${last.mine}/${last.of}` : 'none'} · attendance ${fmt1(att)}%${att < 75 ? ' (below 75%)' : ''}${nextOpen ? ` · next: ${nextOpen.title.split(' · ')[0]} ${nextOpen.date}` : ''}`;
}

/* ════════════ Actions ════════════ */

const TOPIC_PART: Record<string, string> = { 'btree-notes': 'order', 'btree-practise': 'split', l15: 'split', 'btree-check': 'height', 'os-deadlock': 'bankers', 'os-longans': 'cond', 'dm-graphs': 'basics' };

const fromCat = (a: CatalogueAction, unitId: string, included: boolean): GoalAction => ({ id: a.id, catId: a.id, unitId, title: a.title, why: a.why, type: a.type, mins: a.mins, counts: a.counts, iso: a.iso, to: a.to, label: a.label, included, lift: a.lift });

/** KAI’s draft actions for a goal: 2–3 per contributing unit, from the student’s own records. */
export function draftActions(g: StudentGoal | ChatDraft): GoalAction[] {
  const units = unitsOf(g as StudentGoal);
  const gap = (id: string) => {
    const u = units.find((x) => x.id === id);
    return !!u && u.target > u.now + 0.05;
  };
  const deadline = g.deadline ?? SEM6_END;
  // Actions that count up to 3 days after the goal date still help (e.g. Quiz 4 the day after a “by Wed 2 Dec” goal)
  const within = (a: CatalogueAction) => a.iso <= addDays(deadline, 3) || g.kind === 'sgpa' || g.kind === 'grade';
  if (g.kind === 'sgpa' && g.term === 7) {
    const mk = (id: string, unitId: string, title: string, why: string, mins: number, iso: string, to: string, label: string): GoalAction => ({ id, catId: id, unitId, title, why, type: 'Revise', mins, counts: 'Counts from Week 1 · Tue 5 Jan', iso, to, label, included: true, lift: 3 });
    return [
      fromCat(actionCatalogue.find((a) => a.id === 'os-longans')!, 'CS-702', true),
      mk('s7-cd', 'CS-702', 'Skim the Compiler Design syllabus (1 hour)', 'Compiler Design is theory-heavy with long answers, the kind that cost you marks in OS.', 60, '2027-01-04', '/student/results', 'Open results'),
      mk('s7-ml', 'CS-701', 'Skim the Machine Learning syllabus (1 hour)', 'ML builds on Discrete Maths and DS, your strongest pair (DM quiz 2 aside).', 60, '2027-01-04', '/student/results', 'Open results'),
      { ...mk('s7-mp', 'CS-791', 'Shortlist 2 mini-project ideas with your mentor', 'The mini project carries 4 credits and hands-on work is your strongest area.', 20, '2026-12-20', '/student/career', 'Message mentor'), type: 'Message mentor' },
    ];
  }
  const cat = actionCatalogue.filter(within);
  const exclusions = g.kind === 'sgpa' ? Object.entries(subjectPlanFor(g)).filter(([, v]) => v.keep).map(([k]) => k) : [];
  if (g.kind === 'sgpa') {
    const out: GoalAction[] = [];
    courseMarks.forEach((c) => {
      const list = cat.filter((a) => a.courseId === c.id && a.comp !== 'Attendance').sort((a, b) => b.lift - a.lift);
      const blockerHit = (g.blockers ?? []).some((b) => (b === 'attend' && c.id === 'cs-602') || (b === 'longans' && c.id === 'cs-602') || (b === 'quiz' && c.id === 'cs-601') || (b === 'graphs' && c.id === 'ma-601'));
      const on = !exclusions.includes(c.id) && (gap(c.id) || blockerHit);
      list.slice(0, on ? 3 : 1).forEach((a, i) => out.push(fromCat(a, c.id, on && i < 3)));
      if (c.id === 'cs-602' && (g.blockers ?? []).includes('attend')) out.push(fromCat(actionCatalogue.find((a) => a.id === 'os-attend')!, c.id, true));
    });
    return out;
  }
  if (g.kind === 'grade') return cat.filter((a) => a.courseId === g.courseId).map((a) => fromCat(a, a.comp ?? 'End-sem', true)).sort((a, b) => b.lift - a.lift).slice(0, 7);
  if (g.kind === 'attendance') {
    const own = cat.filter((a) => a.courseId === g.courseId && a.comp === 'Attendance').map((a) => fromCat(a, g.courseId!, true));
    if (own.length) return own;
    const c = marksOf(g.courseId)!;
    return [{ id: `att-${c.id}`, catId: `att-${c.id}`, unitId: c.id, title: `Attend every ${c.short} class until ${dayLabel(deadline)}`, why: `${c.short} is at ${fmt1((c.attended / c.held) * 100)}% (${c.attended} of ${c.held}).`, type: 'Attend', mins: 60, counts: `Counts for end-sem eligibility`, iso: deadline, to: '/student/attendance', label: 'Open attendance', included: true, lift: 3 }];
  }
  if (g.kind === 'topic') return cat.filter((a) => a.topic === (g.topic ?? 'btree') || (g.topic === 'btree' && a.id === 'l14')).map((a) => fromCat(a, TOPIC_PART[a.id] ?? topicGoals[g.topic ?? 'btree'].parts[0].id, a.id !== 'l14'));
  if (g.kind === 'placement') return cat.filter((a) => a.place).map((a) => fromCat(a, a.place!, a.place !== 'sd' || (g.target ?? 4) >= 5));
  if (g.kind === 'habit') return cat.filter((a) => a.habit).slice(0, g.target ?? 3).map((a) => fromCat(a, 'week', true));
  const text = g.text || 'your goal';
  return [
    { id: 'c-1', catId: `c1-${text}`, unitId: 'check', title: `First step: ${text}`, why: 'Break it into a first 45-minute block this week, in your free time.', type: 'Revise', mins: 45, counts: `Counts by ${dayLabel(deadline)}`, iso: deadline, to: '/student/study-plan', label: 'Open study plan', included: true, lift: 50 },
    { id: 'c-2', catId: `c2-${text}`, unitId: 'check', title: `Check: ${g.check || 'is it done?'}`, why: 'The measurable check you set. Do it the day before the deadline.', type: 'Revise', mins: 15, counts: `Counts by ${dayLabel(deadline)}`, iso: addDays(deadline, -1), to: '/student/study-plan', label: 'Open study plan', included: true, lift: 50 },
  ];
}

export const actionsOf = (g: StudentGoal) => (g.actions.length ? g.actions : draftActions(g));

/** Owner of a shared action: the goal that planned it first, else the active goal created first that includes it. */
export function linkedOwner(g: StudentGoal, a: GoalAction, all: StudentGoal[]) {
  // Owner: the goal that already planned it, else the active goal created first
  const owners = all.filter((x) => x.state === 'active' && actionsOf(x).some((y) => y.catId === a.catId && y.included));
  const planned = (x: StudentGoal) => (actionsOf(x).some((y) => y.catId === a.catId && y.taskId) ? '0' : x.actions.some((y) => y.taskId) ? '1' : '2');
  const first = owners.sort((x, y) => (planned(x) + x.createdAt + x.id).localeCompare(planned(y) + y.createdAt + y.id))[0];
  return first && first.id !== g.id ? first : null;
}

/** Suggested slot: the next free evening before the action counts and before the goal date; classes use their own time. */
export function suggestSlot(a: GoalAction, tasks: PlanTask[], deadline: string) {
  if (a.type === 'Attend') {
    const os = a.catId === 'os-attend' ? osUpcoming[0] : null;
    if (os) return { iso: '2026-12-03', time: '09:00' };
    if (a.catId === 'l15') return { iso: '2026-12-03', time: '09:00' };
  }
  if (a.catId.startsWith('habit') && a.iso >= TODAY_ISO) {
    const t = freeEveningSlot(a.iso, a.mins, tasks);
    if (t) return { iso: a.iso, time: t };
  }
  const s = nextFreeSlot(Math.min(a.mins, 90), tasks);
  const limit = [a.iso, deadline].sort()[0];
  if (s.iso >= limit) return { iso: addDays(limit, -1) < TODAY_ISO ? TODAY_ISO : addDays(limit, -1), time: '19:00' };
  return s;
}

/* ════════════ Status ════════════ */

export type GoalStatus = 'On track' | 'Needs work' | 'At risk' | 'Achieved' | 'Paused' | 'Draft';
export const STATUS_TONE: Record<GoalStatus, 'success' | 'warning' | 'danger' | 'neutral' | 'info'> = { 'On track': 'success', 'Needs work': 'warning', 'At risk': 'danger', Achieved: 'success', Paused: 'neutral', Draft: 'info' };

export function statusOf(g: StudentGoal, ctx: Ctx): { status: GoalStatus; why: string } {
  if (g.state === 'achieved') return { status: 'Achieved', why: 'You marked this achieved' };
  if (g.state === 'paused') return { status: 'Paused', why: 'Paused · KAI won’t suggest actions for it' };
  const overdue = g.actions.filter((a) => a.taskId && !taskDone(a, ctx) && (a.slotIso ?? '9') < TODAY_ISO).length;
  if (g.kind === 'sgpa' && g.term !== 7) {
    const plan = subjectPlanFor(g);
    const sg = sgpaOf(Object.fromEntries(Object.entries(plan).map(([k, v]) => [k, v.keep ? nowGrade(marksOf(k)!) : v.grade])) as Record<string, Grade>);
    const worst = Math.max(0, ...courseMarks.map((c) => (plan[c.id] && !plan[c.id].keep ? needFor(c, plan[c.id].grade) : 0)));
    if (sg < g.target - 1e-9) return { status: 'At risk', why: `Your subject grades give ${sg.toFixed(2)}, below ${g.target.toFixed(2)}` };
    if (worst > 92) return { status: 'At risk', why: `One subject needs ${Math.round(worst)}% on what is left` };
    if (worst > 82 || overdue) return { status: 'Needs work', why: overdue ? `${plural(overdue, 'action')} overdue` : `Hardest subject needs ${Math.round(worst)}% on what is left` };
    return { status: 'On track', why: `Hardest subject needs ${Math.round(worst)}% on what is left` };
  }
  if (g.kind === 'sgpa') return { status: 'On track', why: 'Semester 7 starts 5 Jan · finish Semester 6 strong first' };
  if (g.kind === 'grade') {
    const c = marksOf(g.courseId)!;
    const st = courseState(c);
    const need = ((g.target - st.got) / st.openW) * 100;
    if (need > 100) return { status: 'At risk', why: 'Not reachable from released marks' };
    if (need > st.nowPct + 15) return { status: 'At risk', why: `Needs ${Math.round(need)}% on what is left; you are at ${fmt1(st.nowPct)}%` };
    if (need > st.nowPct + 3 || overdue) return { status: 'Needs work', why: `Needs ${Math.round(need)}% on what is left; you are at ${fmt1(st.nowPct)}%` };
    return { status: 'On track', why: `Needs ${Math.round(need)}% on what is left` };
  }
  if (g.kind === 'attendance') {
    const c = marksOf(g.courseId)!;
    const now = (c.attended / c.held) * 100;
    if (now >= g.target) return { status: 'On track', why: `${fmt1(now)}%, at or above ${g.target}%` };
    const need = Math.ceil(((g.target / 100) * c.held - c.attended) / (1 - g.target / 100));
    const left = osUpcoming.length;
    return need <= Math.min(left, 4) ? { status: 'Needs work', why: `${need} classes in a row; you can’t miss one before ${dayLabel(g.deadline)}` } : { status: 'At risk', why: `${need} classes in a row needed` };
  }
  if (g.kind === 'topic') {
    const t = topicGoals[g.topic ?? 'btree'];
    return daysUntil(g.deadline) >= 5 ? { status: 'Needs work', why: `${t.now}/10 now · ${daysUntil(g.deadline)} days left` } : { status: 'At risk', why: `${t.now}/10 now · ${daysUntil(g.deadline)} days left` };
  }
  if (g.kind === 'habit') {
    const n = habitDoneThisWeek(ctx);
    const expected = Math.floor((g.target * 3) / 7);
    return n >= expected ? { status: 'On track', why: `${n} of ${g.target} this week, Wednesday` } : { status: 'Needs work', why: `${n} of ${g.target} this week` };
  }
  if (g.kind === 'placement') return placementReady(g) >= g.target ? { status: 'On track', why: 'Areas ready' } : daysUntil(g.deadline) <= 2 ? { status: 'At risk', why: 'Round in 2 days or less' } : { status: 'Needs work', why: `${placementReady(g)} of 5 areas ready` };
  return overdue ? { status: 'Needs work', why: `${plural(overdue, 'step')} overdue` } : { status: 'On track', why: 'Steps planned' };
}
/** Shown status: “Draft” until the plan is added (no task yet). */
export const shownStatus = (g: StudentGoal, ctx: Ctx) => (g.state === 'active' && !g.actions.some((a) => a.taskId) ? { status: 'Draft' as GoalStatus, why: 'Plan not added yet' } : statusOf(g, ctx));

/* ════════════ “This week, focus on” across all goals ════════════ */

export type FocusPick = { a: GoalAction; goal: StudentGoal; goals: StudentGoal[]; planned: boolean; score: number; whenLabel: string };

export function focusAcross(goals: StudentGoal[], ctx: Ctx, n = 5): FocusPick[] {
  const seen = new Map<string, FocusPick>();
  goals
    .filter((g) => g.state === 'active')
    .forEach((g) => {
      const units = unitsOf(g);
      actionsOf(g).forEach((a) => {
        if (!a.included || taskDone(a, ctx)) return;
        // Urgency comes from when it counts (not from when it is planned)
        const d = daysUntil(a.iso);
        if (d < -1 || d > 14) return;
        const u = units.find((x) => x.id === a.unitId);
        const w = u ? (u.priority === 'High' ? 1 : u.priority === 'Medium' ? 0.7 : 0.4) : 0.5;
        // Impact = share of its unit’s gap the action can close, weighted by the unit’s priority
        const gapPts = u ? Math.max(5, u.target - u.now) : 10;
        const score = 0.55 * Math.min(1, a.lift / gapPts) * w + 0.45 * Math.max(0, 1 - d / 10);
        const prev = seen.get(a.catId);
        if (prev) {
          prev.goals.push(g);
          prev.score += 0.1;
          if (a.taskId) prev.planned = true;
        } else seen.set(a.catId, { a, goal: g, goals: [g], planned: !!a.taskId, score, whenLabel: a.slotIso ? `${dayLabel(a.slotIso)}${a.slotTime ? `, ${a.slotTime}` : ''}` : `by ${dayLabel(addDays(a.iso, a.type === 'Attend' ? 0 : -1) < TODAY_ISO ? TODAY_ISO : addDays(a.iso, a.type === 'Attend' ? 0 : -1))}` });
      });
    });
  return [...seen.values()].sort((x, y) => y.score - x.score).slice(0, n);
}
export const topFocusOf = (g: StudentGoal, ctx: Ctx) => focusAcross([g], ctx, 1)[0];

/* ════════════ Where I stand ════════════ */

export type StandRow = { id: string; label: string; prev: string; now: string; target: string; status: 'Safe' | 'Needs work' | 'At risk'; reason: string };
export function whereIStand(goals: StudentGoal[]): StandRow[] {
  const active = goals.filter((g) => g.state === 'active');
  return courseMarks.map((c) => {
    const st = courseState(c);
    const before = st.rel.slice(0, -1);
    const bw = before.reduce((n, x) => n + x.weight, 0);
    const prev = bw ? (before.reduce((n, x) => n + ((x.mine ?? 0) / x.of) * x.weight, 0) / bw) * 100 : st.nowPct;
    const gradeGoal = active.find((g) => g.kind === 'grade' && g.courseId === c.id);
    const sg = active.find((g) => g.kind === 'sgpa' && g.term !== 7);
    const tgtPct = gradeGoal ? gradeGoal.target : sg ? (subjectPlanFor(sg)[c.id]?.keep ? st.nowPct : bandByGrade(subjectPlanFor(sg)[c.id]?.grade ?? nowGrade(c)).min) : null;
    const att = (c.attended / c.held) * 100;
    const need = tgtPct !== null ? ((tgtPct - st.got) / st.openW) * 100 : 0;
    const status: StandRow['status'] = att < 75 || need > 92 ? 'At risk' : tgtPct !== null && tgtPct > st.nowPct + 0.05 ? 'Needs work' : 'Safe';
    const last = st.rel[st.rel.length - 1];
    const reason = att < 75 ? `Attendance ${fmt1(att)}% is below 75%${last ? ` · ${last.title.split(' · ')[0]} ${last.mine}/${last.of}` : ''}` : tgtPct !== null && tgtPct > st.nowPct + 0.05 ? `${bandOf(tgtPct).g} needs ${Math.round(need)}% on what is left · ${last ? `${last.title.split(' · ')[0]} ${last.mine}/${last.of}` : ''}` : `${nowGrade(c)} on released marks · next: ${st.open[0]?.title.split(' · ')[0]} ${st.open[0]?.date}`;
    return { id: c.id, label: `${c.code} · ${c.short}`, prev: `${fmt1(prev)}%`, now: `${fmt1(st.nowPct)}% · ${nowGrade(c)}`, target: tgtPct !== null ? `${bandOf(tgtPct).g} · ${Math.round(tgtPct)}%` : 'No target', status, reason };
  });
}

/* ════════════ Simulator ════════════ */

/** KAI’s plan for each open assessment: the mark the planned grade needs (or your current level if holding). */
export function kaiSim(g: StudentGoal): Record<string, number> {
  const out: Record<string, number> = {};
  if (g.kind === 'sgpa' && g.term !== 7) {
    const plan = subjectPlanFor(g);
    courseMarks.forEach((c) => {
      const st = courseState(c);
      const sp = plan[c.id];
      const need = sp && !sp.keep ? needFor(c, sp.grade) : st.nowPct;
      st.open.forEach((x) => (out[`${c.id}:${x.id}`] = Math.ceil(clamp(Math.max(need, Math.min(st.nowPct, 100))))));
    });
  } else if (g.kind === 'grade') {
    const c = marksOf(g.courseId)!;
    const st = courseState(c);
    const need = ((g.target - st.got) / st.openW) * 100;
    st.open.forEach((x) => (out[`${c.id}:${x.id}`] = Math.round(clamp(Math.ceil(need)))));
  } else if (g.kind === 'attendance') out.attend = 4;
  return out;
}
export const simulates = (g: StudentGoal) => (g.kind === 'sgpa' && g.term !== 7) || g.kind === 'grade' || g.kind === 'attendance';

export function scenario(g: StudentGoal, sim: Record<string, number>) {
  if (g.kind === 'attendance') {
    const c = marksOf(g.courseId)!;
    const n = sim.attend ?? 4;
    const pct = ((c.attended + n) / (c.held + 4)) * 100;
    return { value: `${fmt1(pct)}%`, num: pct, target: `${g.target}%`, gap: g.target - pct, lines: [`${c.attended} + ${n} attended of ${c.held} + 4 held = ${fmt1(pct)}%`] };
  }
  const cs = g.kind === 'grade' ? [marksOf(g.courseId)!] : courseMarks;
  const lines: string[] = [];
  const grades: Record<string, Grade> = {};
  cs.forEach((c) => {
    const st = courseState(c, sim);
    const b = bandOf(st.scenarioPct);
    grades[c.id] = b.g as Grade;
    lines.push(`${c.short}: ${round2(st.got)} released + ${round2(st.scenarioPct - st.got)} planned = ${fmt1(st.scenarioPct)}% → ${b.g} (${b.pts}) × ${c.credits} credits = ${b.pts * c.credits}`);
  });
  if (g.kind === 'grade') {
    const c = cs[0];
    const pct = courseState(c, sim).scenarioPct;
    return { value: `${fmt1(pct)}% · ${grades[c.id]}`, num: pct, target: `${bandOf(g.target).g} · ${g.target}%`, gap: g.target - pct, lines };
  }
  const sg = sgpaOf(grades);
  lines.push(`SGPA = ${courseMarks.reduce((n, c) => n + bandByGrade(grades[c.id]).pts * c.credits, 0)} ÷ 21 credits = ${sg.toFixed(2)}`);
  return { value: sg.toFixed(2), num: sg, target: g.target.toFixed(2), gap: g.target - sg, lines };
}

/* ════════════ Free text ════════════ */

const COURSE_WORDS: [RegExp, string][] = [
  [/\b(os|operating systems?|cs-?602)\b/i, 'cs-602'],
  [/\b(dbms|databases?|database management|cs-?603)\b/i, 'cs-603'],
  [/\b(cn|networks?|computer networks|cs-?604)\b/i, 'cs-604'],
  [/\b(se|software engineering|cs-?605)\b/i, 'cs-605'],
  [/\b(dm|discrete( maths?| mathematics)?|ma-?601)\b/i, 'ma-601'],
  [/\b(ds|data structures|cs-?601)\b/i, 'cs-601'],
];
export const coursesIn = (t: string) => COURSE_WORDS.filter(([re]) => re.test(t)).map(([, id]) => id);
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

export type Parsed = { drafts: ChatDraft[]; hours?: number; deadline?: string; weak: string[]; understood: string[] };

/** Reads a sentence like “A in OS and 80% attendance”, “I’m weak in networks”, “only 5 hours a week”. */
export function parseGoalText(raw: string): Parsed {
  const t = raw.toLowerCase();
  const out: Parsed = { drafts: [], weak: [], understood: [] };
  const h = t.match(/(\d+(?:\.\d+)?)\s*(?:h|hrs?|hours?)\b/);
  if (h) {
    out.hours = Number(h[1]);
    out.understood.push(`${out.hours} hours a week`);
  }
  const dm = t.match(/\b(\d{1,2})\s*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/);
  if (dm) {
    const m = MONTHS.indexOf(dm[2]);
    const y = m >= 6 ? 2026 : 2027;
    out.deadline = `${y}-${String(m + 1).padStart(2, '0')}-${dm[1].padStart(2, '0')}`;
    out.understood.push(`By ${dayLabel(out.deadline)}`);
  } else if (/mid-?sems?/.test(t)) {
    out.deadline = '2026-12-08';
    out.understood.push('By the end-sems (Tue 26 Jan)');
  }
  const weak = t.match(/weak (?:in|at) ([a-z ,&-]+)/);
  if (weak) {
    out.weak = coursesIn(weak[1]);
    if (out.weak.length) out.understood.push(`You feel weak in ${out.weak.map((id) => marksOf(id)!.short).join(', ')}`);
  }
  const parts = raw.split(/\band\b|,|;|\balso\b/i).map((x) => x.trim()).filter(Boolean);
  let lastCourse: string | undefined;
  parts.forEach((p) => {
    const pl = p.toLowerCase();
    const cs = coursesIn(p);
    if (cs.length) lastCourse = cs[0];
    const add = (d: ChatDraft, label: string) => {
      out.drafts.push(d);
      out.understood.push(label);
    };
    const sg = pl.match(/(\d{1,2}(?:\.\d+)?)\s*(?:s?gpa|cgpa)|(?:s?gpa|cgpa)\s*(?:of)?\s*(\d{1,2}(?:\.\d+)?)/);
    if (sg) {
      const v = Number(sg[1] ?? sg[2]);
      const term: 6 | 7 = /sem(ester)?\s*7|next sem/.test(pl) ? 7 : 6;
      return add({ kind: 'sgpa', target: v, term, done: { type: true, target: v >= 0 && v <= 10 }, inferred: { type: true, target: true } }, `Semester ${term} SGPA ${v}`);
    }
    if (/attend/.test(pl)) {
      const pc = pl.match(/(\d{2})\s*%/);
      const c = cs[0] ?? lastCourse ?? 'cs-602';
      return add({ kind: 'attendance', courseId: c, target: pc ? Number(pc[1]) : 75, done: { type: true, target: true, subjects: true }, inferred: { type: true, target: true } }, `${marksOf(c)!.short} attendance to ${pc ? pc[1] : 75}%`);
    }
    const gr = p.match(/\b(O|A\+|A|B\+|B)\s+(?:in|for)\s+(.+)/i);
    if (gr) {
      const ids = coursesIn(gr[2]).length ? coursesIn(gr[2]) : lastCourse ? [lastCourse] : [];
      ids.forEach((id) => add({ kind: 'grade', courseId: id, target: bandByGrade(gr[1].toUpperCase() as Grade).min, done: { type: true, target: true }, inferred: { type: true, target: true } }, `${gr[1].toUpperCase()} in ${marksOf(id)!.short}`));
      return;
    }
    if (/b-?tree|deadlock|graph theory|master|understand/.test(pl)) {
      const topic = /deadlock/.test(pl) ? 'deadlock' : /graph/.test(pl) ? 'graphs' : 'btree';
      const sc = pl.match(/(\d{1,2})\s*\/\s*10/);
      return add({ kind: 'topic', topic, courseId: topicGoals[topic].courseId, target: sc ? Number(sc[1]) : undefined, done: { type: true, target: !!sc, subjects: true }, inferred: { type: true, target: !!sc } }, `Master ${topicGoals[topic].label}${sc ? ` · ${sc[1]}/10` : ''}`);
    }
    const hb = pl.match(/practi[cs]e\D*(\d)\s*(?:times|x)/);
    if (hb || /every day|daily/.test(pl)) return add({ kind: 'habit', target: hb ? Number(hb[1]) : 5, done: { type: true, target: true, subjects: true }, inferred: { type: true, target: true } }, `Practise ${hb ? hb[1] : 5} times a week`);
    const co = drives.find((d) => pl.includes(d.company.toLowerCase().split(' ')[0]));
    if (co) return add({ kind: 'placement', company: co.company, target: 4, done: { type: true, subjects: true }, inferred: { type: true } }, `Ready for ${co.company}`);
  });
  if (!out.drafts.length && !out.hours && !out.deadline && !out.weak.length && raw.trim().split(/\s+/).length >= 3) out.drafts.push({ kind: 'custom', text: raw.trim().slice(0, 80), done: { type: true, subjects: true }, inferred: { type: true } });
  return out;
}

/* ════════════ Titles and defaults ════════════ */

export function titleOf(d: ChatDraft | StudentGoal) {
  switch (d.kind) {
    case 'sgpa':
      return `Semester ${d.term ?? 6} SGPA ${(d.target ?? 9.25).toFixed(2)}`;
    case 'grade':
      return `${bandOf(d.target ?? 80).g} in ${marksOf(d.courseId)?.code} ${marksOf(d.courseId)?.title}`;
    case 'attendance':
      return `${marksOf(d.courseId)?.title} attendance to ${d.target ?? 75}%`;
    case 'topic':
      return `Master ${topicGoals[d.topic ?? 'btree'].label} · ${d.target ?? 8}/10`;
    case 'habit':
      return `Practise ${d.target ?? 3} times a week`;
    case 'placement':
      return `Ready for ${d.company ?? 'Razorpay'} technical interview 1`;
    default:
      return d.text || 'My goal';
  }
}
export function defaultDeadline(d: ChatDraft): string {
  if (d.kind === 'sgpa') return d.term === 7 ? SEM7_END : SEM6_END;
  if (d.kind === 'grade') return courseState(marksOf(d.courseId)!).open.slice(-1)[0]?.iso ?? SEM6_END;
  if (d.kind === 'attendance') return '2026-12-02';
  if (d.kind === 'topic') return d.topic === 'btree' ? '2026-12-02' : d.topic === 'deadlock' ? '2026-12-09' : '2026-12-14';
  if (d.kind === 'habit') return '2026-12-08';
  if (d.kind === 'placement') return '2026-12-08';
  return addDays(TODAY_ISO, 9);
}
export function deadlineOptions(d: ChatDraft): { iso: string; label: string; why: string }[] {
  const def = defaultDeadline(d);
  const base = [{ iso: def, label: dayLabel(def), why: d.kind === 'sgpa' ? 'End of semester' : d.kind === 'grade' ? 'End-sem exam' : d.kind === 'attendance' ? '4 classes from now' : d.kind === 'topic' ? `Day before ${topicGoals[d.topic ?? 'btree'].quiz}` : 'KAI’s pick' }];
  const extra = [
    { iso: '2027-01-26', label: 'Tue 26 Jan', why: 'Day before the end-sems' },
    { iso: '2026-12-04', label: 'Fri 4 Dec', why: 'End of next week' },
  ].filter((x) => x.iso !== def && (d.kind !== 'sgpa' || d.term !== 7));
  return [...base, ...extra].slice(0, 3);
}
export const SEM_LABEL = (term?: 6 | 7) => (term === 7 ? `${nextSem.label} (provisional)` : 'Semester 6 (this term)');

/* ════════════ Add to my plan ════════════ */

/** Tasks for the included, unplanned actions (linked ones live in their owning goal). Slots default to KAI’s suggestion. */
export function planTasks(g: StudentGoal, all: StudentGoal[], tasks: PlanTask[]) {
  const made: PlanTask[] = [];
  const actions = actionsOf(g).map((a) => {
    if (!a.included || a.taskId || linkedOwner(g, a, all)) return a;
    const slot = a.slotIso ? { iso: a.slotIso, time: a.slotTime ?? '19:00' } : suggestSlot(a, [...tasks, ...made], g.deadline);
    const t: PlanTask = { id: uid('gk'), title: a.title, iso: slot.iso, time: slot.time, mins: a.mins || 60, kind: 'goal', course: marksOf(a.unitId)?.code ?? marksOf(g.courseId)?.code, goalId: g.id, to: a.to, kai: true, type: a.type };
    made.push(t);
    return { ...a, slotIso: slot.iso, slotTime: slot.time, taskId: t.id };
  });
  return { actions, tasks: made };
}

/* ════════════ Study plan goals (from Study planning with KAI) ════════════ */

/** uid() ids carry the creation time (base 36 ms after the prefix). */
export function createdLabel(id: string) {
  // The prefix length is unknown (g, gt, mg…): take the first 8-character slice that reads as a plausible time
  const ms = [1, 2, 3].map((n) => parseInt(id.slice(n, n + 8), 36)).find((v) => Number.isFinite(v) && v > 1.6e12 && v < 2.2e12);
  if (!ms) return '';
  const d = new Date(ms);
  return dayLabel(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`).replace(/^\w+ /, '');
}
