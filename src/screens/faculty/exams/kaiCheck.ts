import { QUESTIONS, type Bundle, type KaiFlag, type QuestionId, type Scores } from '@/data/exams.sample';
import { fmt, sections, type BookletReview, type KaiOptions, type ReviewEntry } from './examsStore';

/**
 * Derived KAI checking results (F06.5b → F06.6b). Pure functions over the sample data, the options
 * KAI ran with and the faculty's review decisions. KAI only suggests: nothing here saves marks.
 */

export const SECTION_OF: Record<QuestionId, 'A' | 'B' | 'C'> = Object.fromEntries(QUESTIONS.map((q) => [q.id, q.section])) as Record<QuestionId, 'A' | 'B' | 'C'>;
export const MAX_OF: Record<QuestionId, number> = Object.fromEntries(QUESTIONS.map((q) => [q.id, q.max])) as Record<QuestionId, number>;
export const LABEL_OF: Record<QuestionId, string> = Object.fromEntries(QUESTIONS.map((q) => [q.id, q.label])) as Record<QuestionId, string>;

export type KaiAnswer = {
  /** Undefined when scoring was off at setup */
  score?: number;
  answer: string;
  reason: string;
  flag?: KaiFlag;
  /** This answer is the other half of a similarity flag raised on another booklet (not blocking here). */
  related?: { booklet: string; percent: number };
};

const list = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

export function similarityPercent(f: Extract<KaiFlag, { kind: 'similarity' }>, o: KaiOptions) {
  return o.excludeNotes ? f.percent : f.percentWithNotes;
}

export function kaiAnswer(bundle: Bundle, bookletId: string, q: QuestionId, o: KaiOptions): KaiAnswer {
  const qi = QUESTIONS.findIndex((x) => x.id === q);
  const kq = bundle.kai.questions[q];
  const raw = bundle.kai.scores[bookletId]?.[qi] ?? 0;
  const note = bundle.kai.notes[`${bookletId}:${q}`];
  const n = kq.points.length;
  const covered = Math.max(0, Math.min(n, Math.round((raw / MAX_OF[q]) * n)));
  const got = kq.points.slice(0, covered);
  const missed = kq.points.slice(covered);
  const answer = note?.answer ?? (got.length ? `${cap(got.join('… '))}.` : 'Short answer that restates the question.');
  let reason =
    note?.reason ??
    (missed.length === 0
      ? `Covers ${list(got)}.${raw < MAX_OF[q] ? ' The explanation is brief in places.' : ''}`
      : got.length === 0
        ? `Does not address ${list(missed)}.`
        : `Covers ${list(got)}. Misses ${list(missed)}.`);
  if (!o.score) reason = `KAI did not score this answer: scoring was off when checking started. ${reason}`;

  let flag = note?.flag;
  if (flag?.kind === 'similarity' && !o.similarity) flag = undefined;

  let related: KaiAnswer['related'];
  if (o.similarity) {
    for (const [key, nt] of Object.entries(bundle.kai.notes)) {
      const [other, oq] = key.split(':');
      if (oq === q && nt.flag?.kind === 'similarity' && nt.flag.with === bookletId) related = { booklet: other, percent: similarityPercent(nt.flag, o) };
    }
  }
  return { score: o.score ? raw : undefined, answer, reason, flag, related };
}

export const isDecided = (e?: ReviewEntry) => !!e?.status;
export const isResolved = (e: ReviewEntry | undefined, a: KaiAnswer) => isDecided(e) || (!!a.flag && !!e?.referred);

export type BookletKaiStatus = 'approved' | 'edited' | 'flagged' | 'review';
export const STATUS_BADGE: Record<BookletKaiStatus, { label: string; tone: 'success' | 'warning' | 'ai' }> = {
  approved: { label: 'Approved', tone: 'success' },
  edited: { label: 'Edited · approved', tone: 'success' },
  flagged: { label: 'Flagged', tone: 'warning' },
  review: { label: 'To review', tone: 'ai' },
};

export function bookletStatus(bundle: Bundle, bookletId: string, r: BookletReview = {}, o: KaiOptions): BookletKaiStatus {
  const answers = QUESTIONS.map((q) => ({ e: r[q.id], a: kaiAnswer(bundle, bookletId, q.id, o) }));
  if (answers.some(({ e, a }) => a.flag && !isResolved(e, a))) return 'flagged';
  if (answers.every(({ e }) => isDecided(e))) return answers.some(({ e }) => e?.status === 'edited') ? 'edited' : 'approved';
  return 'review';
}

/** Decided value, else KAI's suggestion. Used for the running total in the booklet list. */
export function workingScores(bundle: Bundle, bookletId: string, r: BookletReview = {}, o: KaiOptions): Scores {
  const out: Scores = {};
  for (const q of QUESTIONS) {
    const v = r[q.id]?.value ?? kaiAnswer(bundle, bookletId, q.id, o).score;
    if (v !== undefined) out[q.id] = v;
  }
  return out;
}

export const workingTotal = (bundle: Bundle, bookletId: string, r: BookletReview | undefined, o: KaiOptions) => fmt(sections(workingScores(bundle, bookletId, r, o)).total);

/** Flagged answers still waiting for a decision, across the bundle. */
export function openFlags(bundle: Bundle, review: Record<string, BookletReview>, o: KaiOptions) {
  return bundle.booklets.flatMap((b) =>
    QUESTIONS.filter((q) => {
      const a = kaiAnswer(bundle, b.id, q.id, o);
      return a.flag && !isResolved(review[b.id]?.[q.id], a);
    }).map((q) => ({ booklet: b.id, q: q.id })),
  );
}

/** First answer still to review, starting after (booklet, q). Wraps around. */
export function nextPending(bundle: Bundle, review: Record<string, BookletReview>, from?: { booklet: string; q: QuestionId }) {
  const all = bundle.booklets.flatMap((b) => QUESTIONS.map((q) => ({ booklet: b.id, q: q.id })));
  const start = from ? all.findIndex((x) => x.booklet === from.booklet && x.q === from.q) + 1 : 0;
  for (let i = 0; i < all.length; i++) {
    const x = all[(start + i) % all.length];
    if (!isDecided(review[x.booklet]?.[x.q])) return x;
  }
  return null;
}
