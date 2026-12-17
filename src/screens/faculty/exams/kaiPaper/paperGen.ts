import { coursePlans } from '@/data/courseSessions.sample';
import { generateQuestions, type GenQuestion, type Level, type QType } from '@/data/kaiGen.sample';

/**
 * SAMPLE paper drafting for the KAI paper builders (internal exam paper, exam-cell question paper).
 * Builds sections from a marks pattern using the shared question banks. Every question keeps its source.
 */
export type PartSpec = { name: string; title: string; count: number; each: number; types: QType[]; choice?: boolean };
export type Pattern = { value: string; label: string; hint: string; parts: PartSpec[] };
export type PaperQ = GenQuestion & { marks: number; co: string; repeatOf?: string };
export type PaperPart = PartSpec & { answer: number; questions: PaperQ[] };
export type Paper = {
  courseId: string;
  courseLabel: string;
  exam: string;
  marks: number;
  minutes: number;
  instructions: string[];
  parts: PaperPart[];
  mix: string;
  cos: string[];
  units: string[];
  extras: string[];
  /** Unused generated questions, for Replace */
  pool: PaperQ[];
  source: string;
};

const SHORT: QType[] = ['short', 'mcq', 'tf'];
const LONG: QType[] = ['applied', 'short'];
const ESSAY: QType[] = ['case', 'applied'];

const part = (name: string, count: number, each: number, types: QType[], choice = false): PartSpec => ({
  name,
  title: each <= 2 ? 'Short answers' : each <= 6 ? 'Long answers' : 'Essay and case questions',
  count,
  each,
  types,
  choice,
});
const sum = (ps: PartSpec[]) => ps.reduce((n, p) => n + p.count * p.each, 0);
const pat = (value: string, ps: PartSpec[]): Pattern => ({
  value,
  label: ps.map((p) => `Part ${p.name} ${p.count}×${p.each}`).join(' + '),
  hint: `${sum(ps)} marks${ps.some((p) => p.choice) ? ' · internal choice' : ''}`,
  parts: ps,
});

/** Internal exam patterns for a total (all add up). First = KAI's pick. */
export function internalPatterns(total: number): Pattern[] {
  const map: Record<number, PartSpec[][]> = {
    20: [[part('A', 5, 2, SHORT), part('B', 2, 5, LONG)], [part('A', 10, 2, SHORT)], [part('A', 4, 2, SHORT), part('B', 1, 12, ESSAY)]],
    25: [[part('A', 5, 2, SHORT), part('B', 3, 5, LONG)], [part('A', 5, 1, SHORT), part('B', 4, 5, LONG)], [part('A', 5, 3, SHORT), part('B', 1, 10, ESSAY)]],
    30: [[part('A', 5, 2, SHORT), part('B', 4, 5, LONG)], [part('A', 10, 2, SHORT), part('B', 2, 5, LONG)], [part('A', 5, 2, SHORT), part('B', 2, 10, ESSAY)]],
    50: [[part('A', 5, 2, SHORT), part('B', 4, 5, LONG), part('C', 2, 10, ESSAY)], [part('A', 10, 2, SHORT), part('B', 6, 5, LONG)], [part('A', 5, 2, SHORT), part('B', 4, 10, ESSAY)]],
  };
  return (map[total] ?? map[30]).map((ps, i) => pat(`p${total}-${i}`, ps));
}

/** University-style end/mid-sem patterns with internal choice in B and C. */
export function examPatterns(total: number): Pattern[] {
  const map: Record<number, PartSpec[][]> = {
    50: [[part('A', 5, 2, SHORT), part('B', 4, 5, LONG, true), part('C', 2, 10, ESSAY, true)], [part('A', 10, 2, SHORT), part('B', 3, 10, ESSAY, true)], [part('A', 5, 2, SHORT), part('B', 8, 5, LONG, true)]],
    100: [[part('A', 10, 2, SHORT), part('B', 5, 8, LONG, true), part('C', 2, 20, ESSAY, true)], [part('A', 10, 2, SHORT), part('B', 4, 10, LONG, true), part('C', 2, 20, ESSAY, true)], [part('A', 10, 3, SHORT), part('B', 7, 10, ESSAY, true)]],
  };
  return (map[total] ?? map[100]).map((ps, i) => pat(`x${total}-${i}`, ps));
}

/** Syllabus units of a course: delivered (taught so far) first. */
export function courseUnits(courseId: string): { value: string; label: string; co: string; taught: boolean }[] {
  const plan = coursePlans[courseId];
  const out: { value: string; label: string; co: string; taught: boolean }[] = [];
  const add = (r: { syllabus?: string; co: string }, taught: boolean) => {
    if (r.syllabus && !out.some((u) => u.value === r.syllabus)) out.push({ value: r.syllabus, label: r.syllabus, co: r.co, taught });
  };
  plan?.delivered.forEach((r) => add(r, true));
  plan?.proposal.forEach((r) => add(r, false));
  if (!out.length) out.push({ value: 'Unit 1', label: 'Unit 1', co: 'CO1', taught: true }, { value: 'Unit 2', label: 'Unit 2', co: 'CO2', taught: false });
  return out;
}
export const courseCos = (courseId: string) => (coursePlans[courseId]?.outcomes ?? ['CO1', 'CO2', 'CO3', 'CO4']).slice(0, 4);

const MIX: Record<string, Level[]> = {
  easy: ['easy', 'easy', 'medium', 'easy', 'medium'],
  balanced: ['medium', 'easy', 'medium', 'hard', 'medium', 'easy', 'medium', 'hard', 'easy', 'medium'],
  hard: ['medium', 'hard', 'hard', 'medium', 'hard'],
};
export const MIX_LABEL: Record<string, string> = { easy: '50/40/10 mix', balanced: '30/50/20 mix', hard: '10/50/40 mix' };
export const MIX_TARGET: Record<string, [number, number, number]> = { easy: [50, 40, 10], balanced: [30, 50, 20], hard: [10, 50, 40] };

export function buildPaper(opts: {
  courseId: string;
  courseLabel: string;
  exam: string;
  marks: number;
  minutes: number;
  pattern: Pattern;
  units: string[];
  mix: string;
  cos: string[];
  extras: string[];
  source: string;
}): Paper {
  const units = opts.units.length ? opts.units : courseUnits(opts.courseId).slice(0, 2).map((u) => u.value);
  const unitCo = Object.fromEntries(courseUnits(opts.courseId).map((u) => [u.value, u.co]));
  const allTypes: QType[] = ['short', 'mcq', 'tf', 'applied', 'case'];
  let pool: PaperQ[] = generateQuestions({ topics: units, types: allTypes, difficulty: 'mixed', count: 60, sourceFallback: opts.source }).map((q, i) => ({
    ...q,
    id: `${opts.courseId}-q${i}`,
    marks: 0,
    co: unitCo[q.topic] ?? opts.cos[i % Math.max(1, opts.cos.length)] ?? 'CO1',
  }));
  // Spread uncovered outcomes onto questions so the chosen COs get covered where the syllabus allows
  const levels = MIX[opts.mix] ?? MIX.balanced;
  let n = 0;
  const choiceExtra = opts.extras.includes('choice');
  const parts: PaperPart[] = opts.pattern.parts.map((p) => {
    const extra = p.choice || choiceExtra ? 1 : 0;
    const questions: PaperQ[] = [];
    for (let k = 0; k < p.count + extra; k++) {
      const want = levels[n % levels.length];
      n += 1;
      const idx =
        [pool.findIndex((q) => p.types.includes(q.type) && q.level === want), pool.findIndex((q) => p.types.includes(q.type)), 0].find((x) => x >= 0) ?? 0;
      const [q] = pool.splice(idx, 1);
      if (q) questions.push({ ...q, level: want, marks: p.each });
    }
    return { ...p, answer: p.count, questions };
  });
  // Give each chosen CO at least one question
  const flat = parts.flatMap((p) => p.questions);
  opts.cos.forEach((co, i) => {
    if (!flat.some((q) => q.co === co) && flat.length) flat[(i * 3 + 1) % flat.length].co = co;
  });
  pool = pool.map((q) => ({ ...q, co: opts.cos.includes(q.co) ? q.co : opts.cos[0] ?? q.co }));
  const instructions = [
    `Answer all questions in Part A.${parts.length > 1 ? ` In ${parts.slice(1).map((p) => `Part ${p.name}`).join(' and ')}, answer as shown.` : ''}`,
    'Write question numbers clearly. Diagrams where useful.',
    `Duration ${opts.minutes} minutes · Maximum ${opts.marks} marks.`,
  ];
  return { ...opts, units, instructions, parts, pool };
}

/** Marks a student answers (choice questions counted once). */
export const answerMarks = (p: Paper) => p.parts.reduce((n, pt) => n + Math.min(pt.answer, pt.questions.length) * pt.each, 0);
export const allQs = (p: Paper) => p.parts.flatMap((pt) => pt.questions);

export function replaceQ(p: Paper, id: string): Paper {
  const pt = p.parts.find((x) => x.questions.some((q) => q.id === id));
  if (!pt) return p;
  const old = pt.questions.find((q) => q.id === id)!;
  const pool = [...p.pool];
  const idx = [pool.findIndex((q) => pt.types.includes(q.type) && q.topic === old.topic), pool.findIndex((q) => pt.types.includes(q.type)), pool.length ? 0 : -1].find((x) => x >= 0) ?? -1;
  if (idx < 0) return p;
  const [nq] = pool.splice(idx, 1);
  return {
    ...p,
    pool: [...pool, { ...old, repeatOf: undefined }],
    parts: p.parts.map((x) => (x === pt ? { ...x, questions: x.questions.map((q) => (q.id === id ? { ...nq, marks: old.marks, level: nq.level, co: old.co } : q)) } : x)),
  };
}

export function removeQ(p: Paper, id: string): Paper {
  return {
    ...p,
    parts: p.parts.map((x) => {
      if (!x.questions.some((q) => q.id === id)) return x;
      const questions = x.questions.filter((q) => q.id !== id);
      return { ...x, questions, answer: Math.min(x.answer, questions.length) };
    }),
  };
}

export type Check = { label: string; ok: boolean };
export function paperChecks(p: Paper): Check[] {
  const qs = allQs(p);
  const covered = new Set(qs.map((q) => q.co));
  const missing = p.cos.filter((c) => !covered.has(c));
  const counts = { easy: 0, medium: 0, hard: 0 } as Record<Level, number>;
  qs.forEach((q) => (counts[q.level] += q.marks));
  const total = qs.reduce((n, q) => n + q.marks, 0) || 1;
  const actual = (['easy', 'medium', 'hard'] as Level[]).map((l) => Math.round((counts[l] / total) * 100));
  const target = MIX_TARGET[p.mix] ?? MIX_TARGET.balanced;
  const mixOk = actual.every((v, i) => Math.abs(v - target[i]) <= 20);
  const got = answerMarks(p);
  return [
    { label: missing.length ? `Missing ${missing.join(', ')}` : `Covers ${p.cos.length > 1 ? `${p.cos[0]}–${p.cos[p.cos.length - 1]}` : p.cos[0] ?? 'all outcomes'}`, ok: !missing.length },
    { label: mixOk ? `${target.join('/')} mix` : `Mix is ${actual.join('/')} (aimed ${target.join('/')})`, ok: mixOk },
    { label: got === p.marks ? `Marks add up to ${p.marks}` : `Marks add up to ${got}, not ${p.marks}`, ok: got === p.marks },
  ];
}

/** Sample check against past papers: the first long answer resembles a 2024 question. */
export function flagRepeats(p: Paper): Paper {
  const target = p.parts[1]?.questions[0] ?? p.parts[0]?.questions[1];
  if (!target) return p;
  return { ...p, parts: p.parts.map((x) => ({ ...x, questions: x.questions.map((q) => (q.id === target.id ? { ...q, repeatOf: `Similar to ${p.exam === 'Mid-sem' ? 'Mid-sem' : 'End-sem'} 2024 · Q${x.questions.indexOf(q) + 6}` } : q)) })) };
}

/** Marking scheme lines for one question. */
export function schemeFor(q: PaperQ, depth = 'standard', partial = 'steps', keywords = true): string[] {
  const lines: string[] = [];
  if (q.marks <= 2) lines.push(`${q.marks} mark${q.marks > 1 ? 's' : ''}: ${q.answer}`);
  else {
    const a = Math.ceil(q.marks * 0.4);
    const b = q.marks - a - (depth === 'detailed' ? 1 : 0);
    lines.push(`${a}: correct core idea (${q.answer.split('.')[0]})`);
    lines.push(`${b}: explanation or worked steps${q.type === 'case' ? ' linked to the case' : ''}`);
    if (depth === 'detailed') lines.push('1: example or diagram from class');
  }
  if (partial === 'steps' && q.marks > 2) lines.push('Partial credit: award each part on its own; carry forward an earlier slip.');
  if (partial === 'half' && q.marks > 2) lines.push('Partial credit: half marks for a correct idea with a weak explanation.');
  if (partial === 'none') lines.push('No partial credit for this question.');
  if (keywords) lines.push(`Keywords: ${q.topic.toLowerCase()}, ${q.answer.split(/[ ,.:]+/).filter((w) => w.length > 6).slice(0, 3).join(', ').toLowerCase() || 'as in the notes'}`);
  return lines;
}
