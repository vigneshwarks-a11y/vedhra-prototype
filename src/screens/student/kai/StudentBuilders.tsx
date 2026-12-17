import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { KaiBuilder, type BuilderAnswers, type BuilderPulled, type BuilderRail, type BuilderStep } from '@/components/kai/KaiBuilder';
import { generateFlashcards, generateQuestions, QTYPE_LABEL, type GenQuestion, type QType } from '@/data/kaiGen.sample';
import type { StudentCourse } from '@/data/student/courses.sample';
import s from './studentKai.module.css';

/**
 * Student KAI builders (DESIGN §2.1): KAI coaches, never does graded work. Everything comes from the lecturer’s
 * published material with page sources; practice is never graded or shared; readiness is a guide, not a prediction.
 */
export type KitItem = { icon: 'layers' | 'quiz' | 'file'; title: string; meta: string };

const keyOf = (a: BuilderAnswers) => JSON.stringify(a);
const progressUnit = (c: StudentCourse) => c.units.find((u) => u.status === 'progress')?.title ?? c.units[0].title;
const unitOptions = (c: StudentCourse) => c.units.map((u, i) => ({ value: u.title, label: `Unit ${i + 1} · ${u.title}`, hint: u.status === 'progress' ? 'In progress' : u.status === 'done' ? 'Done' : 'Not started' }));
const fallbackSource = (c: StudentCourse) => `${c.facultyShort}’s notes`;
const mmss = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;

/** Rail + intro shared by the course builders: what KAI read, and the student guardrails. */
function courseRail(c: StudentCourse, extra: { tag: string; text: string }[] = []): BuilderRail {
  return {
    source: `${c.code} ${c.title} · only ${c.facultyShort}’s published material`,
    tiles: (a) => [
      { value: c.units.length, label: 'units' },
      { value: c.materials.length, label: 'published files' },
      { value: (a.units ?? a.from ?? []).length || '–', label: 'units picked' },
      { value: `${c.syllabus}%`, label: 'syllabus covered' },
    ],
    rules: [
      { tag: 'Always', text: `Only from ${c.facultyShort}’s published notes and slides` },
      { tag: 'Always', text: 'Every answer shows the page it came from' },
      { tag: 'Always', text: 'Practice is never graded or shared' },
      ...extra.map((x) => ({ ...x, tone: 'ai' as const })),
    ],
    footnote: 'Saved to your study kit only when you confirm. Nothing is shared with your lecturer or classmates.',
  };
}
const coursePulled = (c: StudentCourse): BuilderPulled => ({
  lead: `Here’s what I can use for ${c.title}:`,
  bullets: [
    `${c.units.length} units · ${c.units.filter((u) => u.status === 'done').length} done, “${progressUnit(c)}” in progress`,
    `${c.materials.length} files ${c.facultyShort} has published`,
    `${c.studyKit.length} ${c.studyKit.length === 1 ? 'item' : 'items'} already in your study kit`,
  ],
});

function Source({ src }: { src: string }) {
  return (
    <Badge>
      <Icon name="file" size={12} />
      {src}
    </Badge>
  );
}

function useCountdown(seconds: number, running: boolean) {
  const [left, setLeft] = useState(seconds);
  useEffect(() => {
    if (!running || seconds <= 0) return;
    const t = window.setInterval(() => setLeft((x) => Math.max(0, x - 1)), 1000);
    return () => window.clearInterval(t);
  }, [running, seconds]);
  return left;
}

/* ───────────── 1. Practice quiz ───────────── */

function QuizRunner({ questions: initial, feedback, minutes, course }: { questions: GenQuestion[]; feedback: string; minutes: number; course: StudentCourse }) {
  const [qs, setQs] = useState(initial);
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<string>('');
  const [typed, setTyped] = useState('');
  const [checked, setChecked] = useState(false);
  const [results, setResults] = useState<{ topic: string; ok: boolean }[]>([]);
  const left = useCountdown(minutes * 60, results.length < qs.length);
  const q = qs[at];
  const done = results.length >= qs.length || (minutes > 0 && left === 0);
  const open = !q?.options;
  const instant = feedback === 'each';

  const record = (ok: boolean) => {
    setResults((r) => [...r, { topic: q.topic, ok }]);
    if (!instant) next();
  };
  const next = () => {
    setAt((i) => i + 1);
    setPicked('');
    setTyped('');
    setChecked(false);
  };

  if (done) {
    const score = results.filter((r) => r.ok).length;
    const misses: Record<string, number> = {};
    results.forEach((r) => !r.ok && (misses[r.topic] = (misses[r.topic] ?? 0) + 1));
    const weakest = Object.entries(misses).sort((a, b) => b[1] - a[1])[0]?.[0];
    return (
      <div className={s.wrap}>
        <div className={s.score}>
          <p className="heading-sm text-primary">
            You got {score} of {qs.length}
            {results.length < qs.length ? ` (time ran out after ${results.length})` : ''}
          </p>
          <p className="body-sm text-secondary">{weakest ? `Weakest topic: ${weakest} (${misses[weakest]} missed).` : 'No weak spots in this set. Nice work.'}</p>
          <p className="body-xs text-tertiary">Practice only. This score isn’t graded or shared, and it’s a guide, not a prediction.</p>
          <div className={s.bar}>
            {weakest && (
              <Button
                size="sm"
                variant="ai"
                onClick={() => {
                  setQs(generateQuestions({ topics: [weakest], types: ['mcq', 'tf', 'short', 'applied'], difficulty: 'adaptive', count: 5, sourceFallback: fallbackSource(course) }));
                  setResults([]);
                  next();
                  setAt(0);
                }}
              >
                Practise weak topic
              </Button>
            )}
            <Button
              size="sm"
              icon="refresh"
              onClick={() => {
                setQs(initial);
                setResults([]);
                next();
                setAt(0);
              }}
            >
              Try again
            </Button>
          </div>
        </div>
        {!instant && (
          <ul className={s.wrap} style={{ margin: 0, padding: 0, listStyle: 'none' }}>
            {qs.slice(0, results.length).map((x, i) => (
              <li key={x.id} className={s.verdict}>
                <span className={`label-sm ${results[i].ok ? s.ok : s.bad}`}>
                  {i + 1}. {results[i].ok ? 'Correct' : 'Not quite'} · {x.answer}
                </span>
                <span className="body-xs text-secondary">{x.explanation}</span>
                <Source src={x.source} />
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  const correct = open ? undefined : picked === q.answer;
  return (
    <div className={s.wrap}>
      <div className={s.bar}>
        <span className="label-sm text-primary">
          {at + 1} of {qs.length}
        </span>
        <Badge>{QTYPE_LABEL[q.type]}</Badge>
        <span className={`body-xs text-tertiary ${s.grow}`}>{q.topic}</span>
        {minutes > 0 && (
          <span className={`label-sm text-primary ${s.timer}`} aria-label="Time left">
            <Icon name="clock" size={12} />
            {mmss(left)}
          </span>
        )}
      </div>
      <div className={s.progress} aria-hidden="true">
        <span style={{ width: `${(at / qs.length) * 100}%` }} />
      </div>
      <div className={s.q}>
        <p className="label-md text-primary">{q.text}</p>
        {q.options ? (
          <div className={s.opts} role="radiogroup" aria-label="Options">
            {q.options.map((o) => {
              const cls = checked ? (o === q.answer ? s.optRight : o === picked ? s.optWrong : '') : o === picked ? s.optOn : '';
              return (
                <button key={o} type="button" role="radio" aria-checked={o === picked} className={`body-sm ${s.opt} ${cls}`} disabled={checked} onClick={() => setPicked(o)}>
                  {o}
                </button>
              );
            })}
          </div>
        ) : (
          <textarea className={`body-sm ${s.text}`} aria-label="Your answer" placeholder="Type your answer, then compare it with the model answer" value={typed} disabled={checked} onChange={(e) => setTyped(e.target.value)} />
        )}
        {checked && (
          <div className={s.verdict}>
            {open ? <span className="label-sm text-primary">Model answer: {q.answer}</span> : <span className={`label-sm ${correct ? s.ok : s.bad}`}>{correct ? 'Correct' : `Not quite · the answer is ${q.answer}`}</span>}
            <span className="body-xs text-secondary">{q.explanation}</span>
            <div className={s.chips}>
              <Source src={q.source} />
            </div>
          </div>
        )}
        <div className={s.bar}>
          {!checked && open && (
            <Button size="sm" variant="primary" disabled={!typed.trim()} onClick={() => setChecked(true)}>
              Show model answer
            </Button>
          )}
          {!checked && !open && (
            <Button size="sm" variant="primary" disabled={!picked} onClick={() => (instant ? setChecked(true) : record(picked === q.answer))}>
              {instant ? 'Check' : 'Next'}
            </Button>
          )}
          {checked && open && (
            <>
              <span className="body-xs text-secondary">Did yours match?</span>
              <Button size="sm" onClick={() => (instant ? (record(true), next()) : record(true))}>
                Mine matched
              </Button>
              <Button size="sm" onClick={() => (instant ? (record(false), next()) : record(false))}>
                I missed something
              </Button>
            </>
          )}
          {checked && !open && (
            <Button
              size="sm"
              variant="primary"
              onClick={() => {
                record(!!correct);
                next();
              }}
            >
              {at + 1 === qs.length ? 'See my score' : 'Next question'}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

export function PracticeQuizBuilder({ course, open, onClose, onSave }: { course: StudentCourse; open: boolean; onClose: () => void; onSave: (item: KitItem) => void }) {
  const steps: BuilderStep[] = [
    { id: 'units', ask: 'Which units should the questions come from?', label: 'Units', multi: true, options: unitOptions(course), suggest: [progressUnit(course)], why: 'It’s the unit you’re on now.' },
    {
      id: 'types',
      ask: 'What kinds of questions?',
      label: 'Question types',
      multi: true,
      options: [
        { value: 'mcq', label: 'Multiple choice' },
        { value: 'tf', label: 'True or false' },
        { value: 'short', label: 'Short answer' },
        { value: 'applied', label: 'Applied problem' },
      ],
      suggest: ['mcq', 'short', 'applied'],
      why: 'A mix checks recall and whether you can use it.',
    },
    {
      id: 'level',
      ask: 'How hard?',
      label: 'Difficulty',
      options: [
        { value: 'easy', label: 'Easy' },
        { value: 'medium', label: 'Medium' },
        { value: 'hard', label: 'Hard' },
        { value: 'adaptive', label: 'Adaptive', hint: 'Starts easy, gets harder' },
      ],
      suggest: ['adaptive'],
      why: 'Warms you up, then stretches you.',
    },
    { id: 'count', ask: 'How many questions?', label: 'Questions', options: ['5', '10', '15'].map((v) => ({ value: v, label: v })), suggest: ['10'], why: 'About 15 minutes.' },
    {
      id: 'feedback',
      ask: 'When do you want feedback?',
      label: 'Feedback',
      options: [
        { value: 'each', label: 'After each question' },
        { value: 'end', label: 'Score at the end' },
      ],
      suggest: ['each'],
      why: 'Fixing a mistake straight away helps it stick.',
    },
    {
      id: 'time',
      ask: 'Timed or untimed?',
      label: 'Time',
      options: [
        { value: '0', label: 'Untimed' },
        { value: '10', label: '10 minutes' },
        { value: '20', label: '20 minutes' },
      ],
      suggest: ['0'],
      why: 'Learn first, race the clock closer to the exam.',
    },
  ];
  const build = (a: BuilderAnswers) =>
    generateQuestions({ topics: a.units ?? [progressUnit(course)], types: (a.types ?? ['mcq']) as QType[], difficulty: a.level?.[0] ?? 'adaptive', count: Number(a.count?.[0] ?? 10), sourceFallback: fallbackSource(course) });
  return (
    <KaiBuilder
      open={open}
      onClose={onClose}
      title="Make a practice quiz"
      rail={courseRail(course, [{ tag: 'Your pick', text: 'Feedback the way you chose' }])}
      pulled={coursePulled(course)}
      context={`${course.title} · only from ${course.facultyShort}’s published material`}
      intro={`I’ll build a practice quiz from ${course.facultyShort}’s notes and slides. Every answer shows the page it came from.`}
      steps={steps}
      working={(a) => [`Reading ${course.facultyShort}’s material for ${(a.units ?? []).length} unit${(a.units ?? []).length === 1 ? '' : 's'}`, `Writing ${a.count?.[0]} questions`, 'Checking every answer against its page source']}
      renderResult={(a) => <QuizRunner key={keyOf(a)} course={course} questions={build(a)} feedback={a.feedback?.[0] ?? 'each'} minutes={Number(a.time?.[0] ?? 0)} />}
      confirmLabel={() => 'Save to my study kit'}
      onConfirm={(a) => {
        onSave({ icon: 'quiz', title: `Practice quiz · ${(a.units ?? []).map((u) => u.split(':')[0]).join(', ')}`, meta: `${a.count?.[0]} questions · answers explained` });
        onClose();
      }}
      footnote="Practice only. Not graded and not shared with your lecturer."
    />
  );
}

/* ───────────── 2. Flashcards ───────────── */

type Card = { id: string; front: string; back: string; source: string; extra?: string };

function CardDeck({ cards: initial, style }: { cards: Card[]; style: string }) {
  const [cards, setCards] = useState(initial);
  const [at, setAt] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [got, setGot] = useState<string[]>([]);
  const [again, setAgain] = useState<string[]>([]);
  const c = cards[at % cards.length];
  const mark = (ok: boolean) => {
    (ok ? setGot : setAgain)((x) => (x.includes(c.id) ? x : [...x, c.id]));
    (ok ? setAgain : setGot)((x) => x.filter((y) => y !== c.id));
    setFlipped(false);
    setAt((i) => (i + 1) % cards.length);
  };
  return (
    <div className={s.wrap}>
      <div className={s.bar}>
        <span className={`label-sm text-primary ${s.grow}`}>
          Card {(at % cards.length) + 1} of {cards.length}
        </span>
        <Badge tone="success">Got it · {got.length}</Badge>
        <Badge tone="warning">Review again · {again.length}</Badge>
      </div>
      <button type="button" className={`${s.card} ${flipped ? s.cardBack : ''}`} aria-label={flipped ? 'Card back. Click to flip' : 'Card front. Click to flip'} onClick={() => setFlipped((f) => !f)}>
        <span className="caption-overline text-tertiary" style={{ position: 'absolute', top: 8, left: 12 }}>
          {flipped ? (style === 'term' ? 'Meaning' : 'Answer') : style === 'term' ? 'Term' : 'Question'}
        </span>
        <span className={flipped ? 'body-sm text-primary' : 'heading-sm text-primary'}>{flipped ? c.back : c.front}</span>
        {flipped && c.extra && <span className="body-xs text-secondary">{c.extra}</span>}
        {!flipped && <span className="body-xs text-tertiary">Click to flip</span>}
      </button>
      <div className={s.bar}>
        <Source src={c.source} />
        <span className={s.grow} />
        <Button size="sm" icon="refresh" onClick={() => { setCards((x) => [...x].sort(() => Math.random() - 0.5)); setAt(0); setFlipped(false); }}>
          Shuffle
        </Button>
        <Button size="sm" onClick={() => mark(false)}>
          Review again
        </Button>
        <Button size="sm" variant="primary" icon="check" onClick={() => mark(true)}>
          Got it
        </Button>
      </div>
    </div>
  );
}

export function FlashcardsBuilder({ course, open, onClose, onSave }: { course: StudentCourse; open: boolean; onClose: () => void; onSave: (item: KitItem) => void }) {
  const steps: BuilderStep[] = [
    { id: 'units', ask: 'Which units should the cards cover?', label: 'Units', multi: true, options: unitOptions(course), suggest: [progressUnit(course)], why: 'It’s the unit you’re on now.' },
    { id: 'count', ask: 'How many cards?', label: 'Cards', options: ['10', '20', '30'].map((v) => ({ value: v, label: v })), suggest: ['20'], why: 'Enough to cover the unit in one sitting.' },
    {
      id: 'style',
      ask: 'What style of card?',
      label: 'Card style',
      options: [
        { value: 'term', label: 'Term → meaning' },
        { value: 'question', label: 'Question → answer' },
      ],
      suggest: ['question'],
      why: 'Answering a question is closer to the exam.',
    },
    {
      id: 'include',
      ask: 'What else should the cards include?',
      label: 'Include',
      multi: true,
      options: [
        { value: 'examples', label: 'Examples from class' },
        { value: 'formulas', label: 'Formulas' },
        { value: 'diagrams', label: 'Diagrams described' },
      ],
      suggest: ['examples'],
      why: `${course.facultyShort}’s worked examples are the best memory hooks.`,
    },
  ];
  const build = (a: BuilderAnswers): Card[] => {
    const inc = a.include ?? [];
    return generateFlashcards(a.units ?? [progressUnit(course)], Number(a.count?.[0] ?? 20), a.style?.[0] ?? 'question', fallbackSource(course)).map((c, i) => ({
      ...c,
      extra:
        inc.includes('examples') && i % 3 === 0
          ? 'Class example: see the worked example on the source page.'
          : inc.includes('diagrams') && i % 3 === 1
            ? 'Diagram described: picture the tree before and after, as drawn on the source page.'
            : inc.includes('formulas') && i % 3 === 2
              ? 'Formula: written exactly as in the notes on the source page.'
              : undefined,
    }));
  };
  return (
    <KaiBuilder
      open={open}
      onClose={onClose}
      title="Make flashcards"
      rail={courseRail(course, [])}
      pulled={coursePulled(course)}
      context={`${course.title} · only from ${course.facultyShort}’s published material`}
      intro="I’ll turn the published notes into flashcards. Each card links to the page it came from."
      steps={steps}
      working={(a) => [`Reading ${(a.units ?? []).join(', ')}`, `Picking ${a.count?.[0]} key ideas`, 'Linking every card to its page']}
      renderResult={(a) => <CardDeck key={keyOf(a)} cards={build(a)} style={a.style?.[0] ?? 'question'} />}
      confirmLabel={(a) => `Save ${a.count?.[0] ?? 20} flashcards to my study kit`}
      onConfirm={(a) => {
        onSave({ icon: 'layers', title: `Flashcards · ${(a.units ?? []).map((u) => u.split(':')[0]).join(', ')}`, meta: `${a.count?.[0]} cards` });
        onClose();
      }}
      footnote="Practice only. Not graded and not shared with your lecturer."
    />
  );
}

/* ───────────── 3. One-page summary ───────────── */

function SummaryView({ course, a }: { course: StudentCourse; a: BuilderAnswers }) {
  const picks = a.from ?? [progressUnit(course)];
  const focus = a.focus?.[0] ?? 'all';
  const style = a.style?.[0] ?? 'bullets';
  const perSection = { half: 2, one: 3, two: 5 }[a.length?.[0] ?? 'one'] ?? 3;
  const sections = picks.map((p) => {
    const isMaterial = course.materials.some((m) => m.title === p);
    const qs = generateQuestions({ topics: [p], types: ['mcq', 'short', 'applied', 'tf'], difficulty: 'mixed', count: perSection, sourceFallback: isMaterial ? p : fallbackSource(course) });
    return { title: p, source: qs[0]?.source ?? p, points: qs.map((q) => ({ main: q.explanation, example: q.type === 'applied' ? `${q.text} → ${q.answer}` : undefined })) };
  });
  const quizAnn = course.announcements.find((x) => /quiz/i.test(x.text));
  return (
    <div className={s.wrap}>
      <div className={s.bar}>
        <span className={`heading-sm text-primary ${s.grow}`}>Summary · {course.title}</span>
        <Badge tone="ai">{{ half: 'Half page', one: 'One page', two: 'Two pages' }[a.length?.[0] ?? 'one']}</Badge>
      </div>
      {focus === 'quiz' && <p className="body-xs text-secondary">Focused on the next quiz{quizAnn ? `: “${quizAnn.text}”` : ''}</p>}
      {focus === 'weak' && <p className="body-xs text-secondary">Focused on the topics you missed most in your practice quizzes.</p>}
      {sections.map((sec) => (
        <section key={sec.title} className={s.section}>
          <div className={s.bar}>
            <h3 className={`label-md text-primary ${s.grow}`} style={{ margin: 0 }}>
              {sec.title}
            </h3>
            <Source src={sec.source} />
          </div>
          {style === 'outline' ? (
            <ul className="body-sm text-primary">
              <li>
                {sec.title}
                <ul>
                  {sec.points.map((pt, i) => (
                    <li key={i}>{pt.main.split(/[;:.]/)[0]}</li>
                  ))}
                </ul>
              </li>
            </ul>
          ) : (
            <ul className="body-sm text-primary">
              {sec.points.map((pt, i) => (
                <li key={i}>
                  {pt.main}
                  {style === 'notes' && pt.example && <span className="body-xs text-secondary" style={{ display: 'block' }}>Worked example: {pt.example}</span>}
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
      <p className="body-xs text-tertiary">Covers only what’s in {course.facultyShort}’s published material for the parts you picked. Anything not in the notes is left out, not guessed.</p>
    </div>
  );
}

export function SummaryBuilder({ course, open, onClose, onSave }: { course: StudentCourse; open: boolean; onClose: () => void; onSave: (item: KitItem) => void }) {
  const steps: BuilderStep[] = [
    {
      id: 'from',
      ask: 'What should I summarise?',
      label: 'From',
      multi: true,
      options: [...unitOptions(course), ...course.materials.slice(0, 3).map((m) => ({ value: m.title, label: m.title, hint: m.kind }))],
      suggest: [progressUnit(course)],
      why: 'It’s the unit you’re on now.',
    },
    {
      id: 'length',
      ask: 'How long?',
      label: 'Length',
      options: [
        { value: 'half', label: 'Half page' },
        { value: 'one', label: 'One page' },
        { value: 'two', label: 'Two pages' },
      ],
      suggest: ['one'],
      why: 'Short enough to reread before class.',
    },
    {
      id: 'style',
      ask: 'In what style?',
      label: 'Style',
      options: [
        { value: 'bullets', label: 'Bullet points' },
        { value: 'notes', label: 'Notes with worked examples' },
        { value: 'outline', label: 'Outline for a mind map' },
      ],
      suggest: ['notes'],
      why: 'The worked examples are what the exam tests.',
    },
    {
      id: 'focus',
      ask: 'What should it focus on?',
      label: 'Focus',
      options: [
        { value: 'all', label: 'Everything' },
        { value: 'quiz', label: 'Only what’s on the next quiz' },
        { value: 'weak', label: 'My weak topics' },
      ],
      suggest: ['all'],
    },
  ];
  return (
    <KaiBuilder
      open={open}
      onClose={onClose}
      title="Summarise"
      rail={courseRail(course, [])}
      pulled={coursePulled(course)}
      context={`${course.title} · only from ${course.facultyShort}’s published material`}
      intro="I’ll write a short summary from the published material, with the page each section came from."
      steps={steps}
      working={(a) => [`Reading ${(a.from ?? []).join(', ')}`, 'Pulling out the key ideas and examples', 'Adding the page source to every section']}
      renderResult={(a) => <SummaryView key={keyOf(a)} course={course} a={a} />}
      confirmLabel={() => 'Save to my study kit'}
      onConfirm={(a) => {
        onSave({ icon: 'file', title: `Summary · ${(a.from ?? []).map((u) => u.split(/[:·]/)[0].trim()).join(', ')}`, meta: { half: '1 min read', one: '2 min read', two: '4 min read' }[a.length?.[0] ?? 'one'] ?? '2 min read' });
        onClose();
      }}
      footnote="Study aid from published material only. Not graded and not shared with your lecturer."
    />
  );
}

/* ───────────── 4. Practice paper (exams) ───────────── */

type Section = { name: string; each: number; qs: GenQuestion[] };

export function buildPaperSections(format: string, topics: string[], mode: string, sourceFallback: string, level: string): Section[] {
  const total = Number(format.match(/(\d+) marks/)?.[1] ?? 50);
  const nS = Number(format.match(/(\d+) short/)?.[1] ?? 0);
  const nL = Number(format.match(/(\d+) long/)?.[1] ?? 0);
  const diff = level === 'harder' ? 'hard' : 'mixed';
  const gen = (types: QType[], count: number) => generateQuestions({ topics, types, difficulty: diff, count, sourceFallback });
  if (!nS && !nL) {
    return [
      { name: 'Program', each: total - 20, qs: gen(['applied'], 1) },
      { name: 'Viva', each: 5, qs: gen(['short'], 4) },
    ];
  }
  if (mode === 'short') return [{ name: 'Short answers', each: total / 10, qs: gen(['short', 'mcq'], 10) }];
  if (mode === 'long') return [{ name: 'Long answers', each: total / 5, qs: gen(['applied', 'case'], 5) }];
  const shortEach = Math.round((total * 0.4) / nS);
  return [
    { name: 'Section A · Short answers', each: shortEach, qs: gen(['short', 'mcq'], nS) },
    { name: 'Section B · Long answers', each: (total - shortEach * nS) / nL, qs: gen(['applied', 'case'], nL) },
  ];
}

function PaperView({ sections, minutes, reveal, format }: { sections: Section[]; minutes: number; reveal: string; format: string }) {
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  const [shown, setShown] = useState<string[]>([]);
  const left = useCountdown(minutes * 60, running && !finished);
  const total = sections.reduce((n, sec) => n + sec.each * sec.qs.length, 0);
  let n = 0;
  return (
    <div className={s.wrap}>
      <div className={s.bar}>
        <span className={`heading-sm text-primary ${s.grow}`}>Practice paper · {total} marks</span>
        <span className={`label-sm text-primary ${s.timer}`} aria-label="Time">
          <Icon name="clock" size={12} />
          {minutes ? (running ? mmss(left) : `${minutes} min`) : 'Untimed'}
        </span>
      </div>
      <p className="body-xs text-secondary">Real paper: {format}. Questions come from the published notes; KAI can’t see the real question paper.</p>
      {!running ? (
        <Button size="sm" variant="primary" icon="play" onClick={() => setRunning(true)}>
          Try it here · start the timer
        </Button>
      ) : finished ? (
        <p className="label-sm text-primary">Finished. Compare your answers with the model answers below. Not graded.</p>
      ) : (
        <Button size="sm" icon="check" onClick={() => setFinished(true)}>
          Finish and see model answers
        </Button>
      )}
      {sections.map((sec) => (
        <section key={sec.name} className={s.section}>
          <div className={s.bar}>
            <h3 className={`label-md text-primary ${s.grow}`} style={{ margin: 0 }}>
              {sec.name}
            </h3>
            <span className="body-xs text-tertiary">
              {sec.qs.length} × {sec.each} marks
            </span>
          </div>
          {sec.qs.map((q) => {
            n += 1;
            const showAns = finished || shown.includes(q.id + sec.name);
            return (
              <div key={q.id} className={s.paperQ}>
                <span className="label-sm text-tertiary">Q{n}</span>
                <span className={s.paperBody}>
                  <span className="body-sm text-primary">{q.text}</span>
                  {running && !finished && <textarea className={`body-sm ${s.text}`} aria-label={`Answer to question ${n}`} />}
                  {showAns && (
                    <span className={s.verdict}>
                      <span className="body-xs text-primary">Model answer: {q.answer}</span>
                      <Source src={q.source} />
                    </span>
                  )}
                  {running && !finished && reveal === 'after' && !showAns && (
                    <button type="button" className="label-sm text-link" style={{ alignSelf: 'flex-start', padding: 0, border: 0, background: 'none', cursor: 'pointer' }} onClick={() => setShown((x) => [...x, q.id + sec.name])}>
                      Show model answer
                    </button>
                  )}
                </span>
                <span className="body-xs text-tertiary">[{sec.each}]</span>
              </div>
            );
          })}
        </section>
      ))}
    </div>
  );
}

export function PracticePaperBuilder({
  open,
  onClose,
  onStart,
  title,
  topics,
  weak,
  format,
  minutes,
  facultyShort,
}: {
  open: boolean;
  onClose: () => void;
  onStart: (label: string) => void;
  title: string;
  topics: string[];
  weak?: string;
  format: string;
  minutes: number;
  facultyShort: string;
}) {
  const steps: BuilderStep[] = useMemo(
    () => [
      { id: 'units', ask: 'Which topics should the paper cover?', label: 'Topics', multi: true, options: topics.map((t) => ({ value: t, label: t })), suggest: topics, why: 'The real paper covers all of them.' },
      {
        id: 'format',
        ask: 'What format?',
        label: 'Format',
        options: [
          { value: 'match', label: 'Match the real paper', hint: format },
          { value: 'short', label: 'Short answers only' },
          { value: 'long', label: 'Long answers only' },
        ],
        suggest: ['match'],
        why: 'Practising the real shape helps with timing.',
      },
      {
        id: 'level',
        ask: 'How hard?',
        label: 'Difficulty',
        options: [
          { value: 'same', label: 'As in the exam' },
          { value: 'harder', label: 'A bit harder' },
          { value: 'weak', label: 'Focus on my weak topics', hint: weak },
        ],
        suggest: ['same'],
      },
      {
        id: 'time',
        ask: 'Time limit?',
        label: 'Time',
        options: [
          { value: String(minutes), label: `Full exam · ${minutes} min` },
          { value: String(Math.round(minutes / 2)), label: `Half · ${Math.round(minutes / 2)} min` },
          { value: '0', label: 'Untimed' },
        ],
        suggest: [String(minutes)],
        why: 'A full run shows where time goes.',
      },
      {
        id: 'answers',
        ask: 'When should model answers show?',
        label: 'Answers',
        options: [
          { value: 'after', label: 'Show model answers after each' },
          { value: 'end', label: 'Hide until I finish' },
        ],
        suggest: ['end'],
        why: 'Closer to the real thing.',
      },
    ],
    [topics, format, minutes, weak],
  );
  const sectionsFor = (a: BuilderAnswers) => {
    let t = a.units ?? topics;
    if (a.level?.[0] === 'weak' && weak) {
      const w = topics.find((x) => x.toLowerCase().includes(weak.split(' ')[0]));
      if (w) t = [w, ...t.filter((x) => x !== w), w];
    }
    return buildPaperSections(a.format?.[0] === 'match' ? format : format, t, a.format?.[0] ?? 'match', `${facultyShort}’s notes`, a.level?.[0] ?? 'same');
  };
  return (
    <KaiBuilder
      open={open}
      onClose={onClose}
      title="Make a practice paper"
      pulled={{
        lead: 'Here’s what I pulled:',
        bullets: [`The paper format: ${format} · ${minutes} minutes`, `${topics.length} topics on the published syllabus${weak ? ` · your weakest so far: ${weak}` : ''}`, `${facultyShort}’s published notes. I can’t see the real question paper, and I won’t guess what’s on it.`],
      }}
      rail={{
        source: `${title} · published syllabus and ${facultyShort}’s notes`,
        tiles: (a) => [
          { value: topics.length, label: 'topics' },
          { value: (a.units ?? []).length || '–', label: 'topics picked' },
          { value: `${minutes} min`, label: 'real paper' },
          { value: a.time?.[0] && Number(a.time[0]) ? `${a.time[0]} min` : 'Untimed', label: 'your timer' },
        ],
        rules: [
          { tag: 'Always', text: 'Same shape and marks as the real paper' },
          { tag: 'Always', text: 'Model answers show their page source' },
          { tag: 'Always', text: 'Never graded, never shared' },
        ],
        footnote: 'Nothing starts until you choose Start practice paper. Your answers stay private.',
      }}
      context={`${title} · from the published syllabus and notes`}
      intro="I’ll build a practice paper in the shape of the real one, from the published material only. I can’t see the real question paper."
      steps={steps}
      working={(a) => [`Reading notes for ${(a.units ?? []).length} topics`, 'Matching the marks to the paper format', 'Writing model answers with page sources']}
      renderResult={(a) => <PaperView key={keyOf(a)} sections={sectionsFor(a)} minutes={Number(a.time?.[0] ?? 0)} reveal={a.answers?.[0] ?? 'end'} format={format} />}
      confirmLabel={() => 'Start practice paper'}
      onConfirm={(a) => {
        const total = sectionsFor(a).reduce((n, sec) => n + sec.each * sec.qs.length, 0);
        onStart(`KAI practice paper · ${total} marks${Number(a.time?.[0]) ? ` · ${a.time?.[0]} min` : ' · untimed'}`);
        onClose();
      }}
      footnote="Practice only. Not graded and not shared with your lecturer."
    />
  );
}
