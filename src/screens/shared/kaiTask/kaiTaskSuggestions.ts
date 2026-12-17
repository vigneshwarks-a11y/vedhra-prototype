import type { KaiTask } from '@/data/kaiTasks.sample';

/** One chip on the opening screen: a job to start, or a question KAI answers in the chat. */
export type Suggestion = { kind: 'action'; id: string; text: string } | { kind: 'q'; text: string; a: string; src: string };

const URGENT = /overdue|overlap|clash|below|late|miss|due|tomorrow|today|unpaid|risk/i;
const lower = (x: string) => x.charAt(0).toLowerCase() + x.slice(1);
const upper = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);

/** The task's most important point as the one insight card */
export function insightFor(t: KaiTask) {
  const title = t.points[0] ?? t.noticed;
  return {
    title,
    body: `From ${t.sources}`,
    ask: '__insight',
    tone: (URGENT.test(title) ? 'danger' : 'info') as 'danger' | 'info',
  };
}

/** Answer to “Tell me more” on the insight card, from the task's own data */
export function insightAnswer(t: KaiTask) {
  const a = t.actions.find((x) => x.kai) ?? t.actions[0];
  return { a: `${t.points[0] ?? t.noticed}.${a ? ` ${upper(a.why)}. You can start “${a.label}” from the list below.` : ''}`, src: t.sources };
}

/** Questions answered only from the task's own points, tiles, actions and sources (explicit `suggested` ones first). */
function questionsFor(t: KaiTask): Extract<Suggestion, { kind: 'q' }>[] {
  const out: Extract<Suggestion, { kind: 'q' }>[] = (t.suggested ?? []).map((x) => ({ kind: 'q', text: x.q, a: x.a, src: x.src }));
  const have = (q: string) => out.some((x) => x.text === q);
  const add = (q: string, a: string) => !have(q) && out.push({ kind: 'q', text: q, a, src: t.sources });
  const urgent = t.points.findIndex((x) => URGENT.test(x));
  const ranked = urgent > 0 ? [t.points[urgent], ...t.points.filter((_, i) => i !== urgent)] : t.points;
  if (ranked.length && !out.some((x) => /urgent/i.test(x.text))) add('What’s most urgent here?', ranked.slice(0, 2).join('. Then: ') + '.');
  if (t.points.length) add('What did you find?', `${t.points.length} ${t.points.length === 1 ? 'thing' : 'things'}: ${t.points.join('; ')}.`);
  if (t.tiles.length) add('Show me the key numbers', t.tiles.map((x) => `${x.label} ${x.value}`).join(' · ') + '.');
  t.actions.slice(0, 3).forEach((a) => add(`Why “${a.label}”?`, `${upper(a.why)}. I’d draft: ${a.draft.title}. Nothing is sent until you confirm.`));
  add('Where is this from?', `I read ${t.sources}. Nothing leaves this chat until you confirm.`);
  return out;
}

/** Four chips for “Suggested for this page” (three questions, then the top job) and the rest for “More questions”; every job is also a card in “Jobs KAI can do”. */
export function suggestionsFor(t: KaiTask): { top: Suggestion[]; more: Suggestion[] } {
  const jobs: Suggestion[] = [...t.actions].sort((a, b) => Number(!!b.kai) - Number(!!a.kai)).map((a) => ({ kind: 'action', id: a.id, text: a.label }));
  const qs = questionsFor(t);
  return { top: [...qs.slice(0, 3), ...jobs.slice(0, 1)], more: [...qs.slice(3), ...jobs.slice(1)].slice(0, 8) };
}

/**
 * The line after “Hi Name.”, spoken to the user:
 * “Plan my day” → “Let’s plan your day.” · “My day” → “Let’s go through your day.” · “Results help” → “How can I help with results?” · “Help desk” → “How can I help?”
 */
export const greetingTask = (t: KaiTask) => {
  const job = lower(t.title.replace(/ with KAI$/, ''))
    .replace(/[.!?]$/, '')
    .replace(/\bmy\b/g, 'your')
    .replace(/\bme\b/g, 'you');
  if (/^help\b/.test(job)) return 'How can I help?';
  const topic = job.match(/^(.+) help$/);
  if (topic) return `How can I help with ${topic[1]}?`;
  return /^(your|the|our|all)\b/i.test(job) ? `Let’s go through ${job}.` : `Let’s ${job}.`;
};
