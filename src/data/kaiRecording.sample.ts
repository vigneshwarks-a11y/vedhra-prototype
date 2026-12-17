/**
 * SAMPLE DATA · Session recording (faculty, route /courses/:courseId/recording?session=<id>).
 * There is no transcription service in this prototype: the transcript, chapters, summary, revision questions and
 * coverage are written from the chosen session’s plan, not from audio. Nothing is shared without the faculty
 * member’s confirm.
 */
import { stripCo, type PrepSession } from './kaiResource.sample';

export type TranscriptLine = { t: string; text: string; low?: boolean };

export function transcript(w: PrepSession): TranscriptLine[] {
  const outs = w.outcomes.map(stripCo);
  const lines: TranscriptLine[] = [{ t: '00:00', text: `Good morning. Today: ${w.topic.toLowerCase()}. Quick recap of last class first.` }];
  let t = 3;
  outs.forEach((o, i) => {
    const last = i === outs.length - 1 && outs.length > 1;
    lines.push({ t: `${String(t).padStart(2, '0')}:${i % 2 ? '30' : '10'}`, text: `${last ? 'We start on the last point: ' : ''}${o}.${last ? ' We’ll finish this next session.' : ` Think about ${w.example}. Example on the board.`}` });
    if (i === 0) lines.push({ t: '08:45', text: '[Audio quality low for 40 seconds]', low: true });
    t += 9;
  });
  lines.push({ t: `${String(t).padStart(2, '0')}:00`, text: 'Recap, and one check question for you to try before Friday.' });
  return lines;
}

export function chapters(w: PrepSession): string[] {
  const outs = w.outcomes.map(stripCo);
  return ['Introduction and recap', ...outs.map((o, i) => (i === outs.length - 1 && outs.length > 1 ? `${o} (partial)` : o)), 'Recap and check question'];
}

/** What KAI detected in the transcript for each planned topic. */
export function detected(w: PrepSession, i: number) {
  const n = w.outcomes.length;
  return n > 1 && i === n - 1 ? 'Partly · started near the end (31:30)' : `Yes · ${String(3 + i * 9).padStart(2, '0')}:${i % 2 ? '30' : '10'} onwards`;
}

export function summary(w: PrepSession) {
  const outs = w.outcomes.map((o) => stripCo(o).replace(/\.$/, ''));
  const lc = (x: string) => x.charAt(0).toLowerCase() + x.slice(1);
  if (outs.length < 2) return `The session covered ${lc(w.topic)} with examples on the board and ended with one check question.`;
  return `The session covered ${outs.slice(0, -1).map(lc).join('; ')}, with examples on the board (${w.example}). It started on the last planned point (${lc(outs[outs.length - 1])}), which continues next session.`;
}

export function announcement(w: PrepSession, code: string) {
  const outs = w.outcomes.map(stripCo);
  return `The Session ${w.n} recording, transcript and summary for “${w.topic}” are now in ${code} › Sessions › S${w.n}. ${outs.length > 1 ? `We’ll finish “${outs[outs.length - 1]}” next class.` : 'See you next class.'}`;
}

const QS: Record<number, string[]> = {
  14: [
    'Name the four components of Baddeley’s working memory model and say what each one holds.',
    'Why does repeating “the the the” aloud hurt recall of a word list but not of pictures?',
    'Describe one dual-task study and explain what it shows about separate stores.',
    'Why did Baddeley add the episodic buffer in 2000? Give one finding it explains.',
    'Use the model to explain why following Google Maps while chatting is hard.',
  ],
  15: [
    'Use the working memory model to explain why mental maths at a noisy counter is hard.',
    'What is the difference between Miller’s 7 ± 2 and Cowan’s 4 chunks?',
    'Why did most of the class miss Q4 on the episodic buffer? Explain the right answer.',
    'Give one everyday task that loads the visuospatial sketchpad and one that loads the phonological loop.',
    'How would you test whether two tasks use the same store?',
  ],
};

export function revisionQuestions(w: PrepSession): string[] {
  if (QS[w.n]) return QS[w.n];
  const outs = w.outcomes.map((o) => stripCo(o).replace(/\.$/, ''));
  const out: string[] = [];
  outs.forEach((x) => {
    out.push(`Explain “${x}” in two or three sentences.`);
    out.push(`Give one everyday example for “${x}”.`);
  });
  out.push('What was the check question at the end of the session, and how would you answer it?');
  return out.slice(0, 5);
}

export const COVERAGE = ['Covered', 'Partly covered', 'Not covered'] as const;
export type CoverageDecision = (typeof COVERAGE)[number];
