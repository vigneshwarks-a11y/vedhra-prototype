import type { InternalCourse, MarkComponent } from '@/data/internal.sample';

/**
 * SAMPLE · KAI marking scanned answer scripts for one internal component (simulated). Each script is matched to a
 * roll number, each answer marked against the mark scheme, and anything KAI can't judge with confidence is flagged
 * with the reason. Deterministic per course + component so the demo reads the same every time. Nothing here is real.
 */
export type ScriptMark = { roll: string; parts: number[]; total: number; unsure?: string; missing?: boolean };
export type ScriptRun = { file: string; pages: number; questions: { label: string; max: number }[]; rows: ScriptMark[] };

/** How a component's marks split into questions (e.g. Mid-term 25 → five questions of 5) */
export function questionsOf(c: MarkComponent): { label: string; max: number }[] {
  const n = c.max <= 10 ? 2 : c.max <= 15 ? 3 : 5;
  const base = Math.floor(c.max / n);
  return Array.from({ length: n }, (_, i) => ({ label: `Q${i + 1}`, max: i === n - 1 ? c.max - base * (n - 1) : base }));
}

const hash = (s: string) => [...s].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);

const UNSURE = [
  (q: string) => `${q}: handwriting unclear in the second half; marked on what could be read`,
  (q: string) => `${q}: answer continues on an extra sheet that wasn’t scanned`,
  (q: string) => `${q}: correct idea, but not the method in your scheme; check if it earns the method marks`,
];

export function markScripts(course: InternalCourse, compKey: string): ScriptRun | null {
  const comp = course.components.find((c) => c.key === compKey);
  if (!comp || !course.students.length) return null;
  const qs = questionsOf(comp);
  const seed = hash(course.id + compKey);
  const rows = course.students.map((st, i): ScriptMark => {
    const h = hash(st.roll + compKey);
    // One student has no script in the bundle (absent, or not scanned)
    if (i === (seed % course.students.length) && course.students.length > 4) return { roll: st.roll, parts: [], total: 0, missing: true };
    const parts = qs.map((q, k) => {
      const frac = 0.45 + (((h >>> (k * 3)) % 11) / 20); // 45% to 95%
      return Math.min(q.max, Math.round(q.max * frac * 2) / 2);
    });
    const flagged = (h + seed) % 4 === 0;
    const q = qs[(h >>> 2) % qs.length].label;
    return { roll: st.roll, parts, total: parts.reduce((a, b) => a + b, 0), unsure: flagged ? UNSURE[(h >>> 4) % UNSURE.length](q) : undefined };
  });
  return { file: `${course.code.toLowerCase()}-${comp.label.toLowerCase().replace(/\W+/g, '-')}-scripts.pdf`, pages: rows.filter((r) => !r.missing).length * qs.length, questions: qs, rows };
}
