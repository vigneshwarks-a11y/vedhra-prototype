/**
 * Ask KAI hands work to the agent flows instead of doing it inline. A link whose target is one of the guided
 * builders (Prepare Session with KAI, Plan Course with KAI, Raise a request, quiz and assignment builders, the exam
 * timetable, résumé tailoring, practice quiz…) is a hand-off: the chat closes and the flow opens, pre-filled
 * from the URL. The flow then interviews the person and nothing is created until they confirm there.
 */
const FLOWS: [RegExp, string][] = [
  [/\/create-resource(\?|$)/, 'Prepare Session with KAI'],
  [/\/plan-course(\?|$)/, 'Plan Course with KAI'],
  [/^\/(student\/)?support\/new(\?|$)/, 'Raise a request'],
  [/^\/exams\/timetable\/new/, 'Create timetable with KAI'],
  [/^\/student\/placements\/proofs\/new/, 'Submit an internship proof'],
  [/^\/student\/.*[?&]kai=quiz\b/, 'Practice quiz with KAI'],
  [/^\/student\/.*[?&]kai=cards\b/, 'Flashcards with KAI'],
  [/^\/student\/.*[?&]kai=summary\b/, 'One-page summary with KAI'],
  [/^\/student\/.*[?&]kai=paper\b/, 'Practice paper with KAI'],
  [/[?&]kai=tailor\b/, 'Tailor my résumé'],
  [/[?&]kai=compare\b/, 'Compare my offers'],
  [/[?&]kai=quiz\b/, 'Create quiz with KAI'],
  [/[?&]kai=assignment\b/, 'Create assignment with KAI'],
  [/[?&]kai=generate\b/, 'Generate questions with KAI'],
  [/[?&]kai=import\b/, 'Import a paper with KAI'],
  [/[?&]kai=paper\b/, 'Build a question paper with KAI'],
  [/[?&]kai=announce\b/, 'Post an announcement with KAI'],
  [/[?&]kai=plan\b/, 'Plan sessions with KAI'],
];

/** Name of the agent flow a link opens, or null when it is an ordinary page. */
export function flowFor(to: string): string | null {
  return FLOWS.find(([re]) => re.test(to))?.[1] ?? null;
}

/** Raise a request comes back to the page the person was on. */
export function withFrom(to: string, from: string): string {
  if (!/^\/(student\/)?support\/new/.test(to) || /[?&]from=/.test(to) || /^\/(student\/)?support(\/|$)/.test(from)) return to;
  return `${to}${to.includes('?') ? '&' : '?'}from=${encodeURIComponent(from)}`;
}

/** Raise a request, pre-filled: case type, topic and/or the person's own words (KAI checks first there). */
export function raiseTo(student: boolean, p: { type?: string; topic?: string; q?: string; from?: string }): string {
  const q = new URLSearchParams();
  if (p.type) q.set('type', p.type);
  if (p.topic) q.set('topic', p.topic);
  if (p.q) q.set('q', p.q);
  if (p.from && !/^\/(student\/)?support(\/|$)/.test(p.from)) q.set('from', p.from);
  const s = q.toString();
  return `${student ? '/student/support/new' : '/support/new'}${s ? `?${s}` : ''}`;
}
