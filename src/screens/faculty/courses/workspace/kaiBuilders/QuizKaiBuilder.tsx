import { useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { KaiBusy } from '@/components/composites';
import { Dialog, KaiWorking } from '@/components/controls';
import { KaiBuilder, type BuilderAnswers, type BuilderStep } from '@/components/kai/KaiBuilder';
import { Badge } from '@/components/primitives';
import { TERM, type Bloom, type Quiz, type QuizQuestion } from '@/data/courseAssessments.sample';
import { buildQuizDraft, generateQuestions, LEVEL_LABEL, parseQuizRequest, QTYPE_LABEL, QUIZ_POOL, regenerateItem, unitsFor, type GenQuestion, type PoolItem, type QType } from '@/data/kaiGen.sample';
import type { Course } from '@/data/courses.sample';
import { addQuiz, formatDay, quizPath, setQuestions, TODAY, useCourseAssessments } from '../assessmentStore';
import { cx as cxw, Field, KaiWizard, Note, NotifyPreview, prefersReducedMotion, SuccessState, Tag, useTrace, wz } from './KaiWizard';
import { answersKey, courseOutcomes, courseTopics } from './courseTopics';
import s from './kaiBuilders.module.css';
import { DateField } from '@/components/DateField';

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

type Draft = GenQuestion & { outcome: string };

/** "Generate questions with KAI" for F02.8 Create quiz. Adds the picked questions as ✦ drafts the faculty still approves. */
export function QuizKaiBuilder({
  open,
  onClose,
  courseId,
  courseTitle,
  quiz,
  onAdded,
}: {
  open: boolean;
  onClose: () => void;
  courseId: string;
  courseTitle: string;
  quiz: Quiz;
  /** Called after the questions are appended; `undo` restores the list as it was */
  onAdded: (count: number, undo: () => void) => void;
}) {
  const topics = courseTopics(courseId, quiz.topic);
  const outcomes = courseOutcomes(courseId);
  const cache = useRef(new Map<string, Draft[]>());
  const [off, setOff] = useState<Record<string, string[]>>({});
  const [shown, setShown] = useState<Record<string, string[]>>({});

  const steps: BuilderStep[] = [
    {
      id: 'topics',
      label: 'Lessons',
      ask: 'Which lessons should the questions come from?',
      multi: true,
      options: topics.map((t) => ({ value: t.value, label: t.label, hint: t.co })),
      suggest: [topics.find((t) => t.value === quiz.topic)?.value ?? topics[0].value],
      why: `This quiz is on ${quiz.topic}.`,
    },
    {
      id: 'types',
      label: 'Question types',
      ask: 'What kinds of questions?',
      multi: true,
      options: (Object.keys(QTYPE_LABEL) as QType[]).map((k) => ({ value: k, label: QTYPE_LABEL[k] })),
      suggest: ['mcq', 'short', 'applied'],
      why: 'A mix checks recall and application in one sitting.',
    },
    {
      id: 'difficulty',
      label: 'Difficulty',
      ask: 'How hard should they be?',
      options: [
        { value: 'easy', label: 'Easy' },
        { value: 'medium', label: 'Medium' },
        { value: 'hard', label: 'Hard' },
        { value: 'mixed', label: 'Mixed', hint: '40% easy · 40% medium · 20% hard' },
      ],
      suggest: ['mixed'],
      why: 'A spread shows who has the basics and who can go further.',
    },
    {
      id: 'count',
      label: 'How many',
      ask: 'How many questions?',
      options: ['5', '10', '15', '20'].map((v) => ({ value: v, label: v })),
      suggest: ['10'],
      why: `About right for ${quiz.minutes} minutes.`,
    },
    {
      id: 'thinking',
      label: 'Thinking level',
      ask: 'What kind of thinking should they test?',
      options: [
        { value: 'recall', label: 'Recall-focused' },
        { value: 'understand', label: 'Understanding' },
        { value: 'apply', label: 'Apply and analyse' },
        { value: 'mix', label: 'KAI mix' },
      ],
      suggest: ['mix'],
      why: 'KAI balances Bloom levels across the quiz.',
    },
    {
      id: 'extras',
      label: 'Extras',
      ask: 'Anything else?',
      multi: true,
      options: [
        { value: 'explain', label: 'Answer explanations' },
        { value: 'fresh', label: 'Avoid repeating last quiz’s questions' },
        { value: 'outcomes', label: 'Match course outcomes' },
      ],
      suggest: ['explain', 'fresh', 'outcomes'],
    },
  ];

  const draftFor = (a: BuilderAnswers): Draft[] => {
    const key = answersKey(a);
    const hit = cache.current.get(key);
    if (hit) return hit;
    const count = Number(a.count?.[0] ?? 10);
    const fresh = a.extras?.includes('fresh');
    const existing = new Set(quiz.questions.map((q) => q.text));
    const difficulty = a.difficulty?.[0] ?? 'mixed';
    const raw = generateQuestions({
      topics: a.topics?.length ? a.topics : [quiz.topic],
      types: (a.types?.length ? a.types : ['mcq']) as QType[],
      difficulty,
      count: count + (fresh ? existing.size : 0),
      sourceFallback: 'Approved syllabus',
    })
      .filter((q) => !fresh || !existing.has(q.text))
      .slice(0, count);
    const thinking = a.thinking?.[0] ?? 'mix';
    const items = raw.map((q) => {
      let bloom = q.bloom;
      if (thinking === 'recall' && (bloom === 'Apply' || bloom === 'Analyse')) bloom = 'Understand';
      if (thinking === 'understand' && bloom === 'Remember') bloom = 'Understand';
      if (thinking === 'apply' && (bloom === 'Remember' || bloom === 'Understand')) bloom = q.level === 'hard' ? 'Analyse' : 'Apply';
      const outcome = a.extras?.includes('outcomes') ? (topics.find((t) => t.value === q.topic)?.co ?? 'CO2') : (outcomes[1] ?? 'CO2');
      return { ...q, bloom, outcome, explanation: a.extras?.includes('explain') ? q.explanation : '' };
    });
    cache.current.set(key, items);
    return items;
  };

  const picked = (a: BuilderAnswers) => {
    const key = answersKey(a);
    return draftFor(a).filter((q) => !(off[key] ?? []).includes(q.id));
  };

  const toggle = (key: string, map: Record<string, string[]>, id: string) => {
    const cur = map[key] ?? [];
    return { ...map, [key]: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id] };
  };

  const lastKey = useRef('');
  const lastCount = () => {
    const items = cache.current.get(lastKey.current);
    return items ? items.filter((q) => !(off[lastKey.current] ?? []).includes(q.id)).length : 1;
  };

  const renderResult = (a: BuilderAnswers) => {
    const key = answersKey(a);
    lastKey.current = key;
    const items = draftFor(a);
    const offList = off[key] ?? [];
    const n = items.length - offList.length;
    return (
      <div className={s.result}>
        <div className={s.bar}>
          <p className="label-md text-primary">
            {items.length} questions drafted · {n} selected
          </p>
          <button type="button" className={cx('label-sm', s.textButton)} onClick={() => setOff((m) => ({ ...m, [key]: n === items.length ? items.map((q) => q.id) : [] }))}>
            {n === items.length ? 'Clear all' : 'Select all'}
          </button>
        </div>
        {items.length === 0 && <p className="body-sm text-secondary">No new questions left for these lessons. Change the lessons or turn off “avoid repeating”.</p>}
        <ul className={s.list}>
          {items.map((q, i) => {
            const on = !offList.includes(q.id);
            const expanded = (shown[key] ?? []).includes(q.id);
            return (
              <li key={q.id} className={cx(s.item, !on && s.itemOff)}>
                <Checkbox checked={on} onChange={() => setOff((m) => toggle(key, m, q.id))} aria-label={`Include question ${i + 1}`} />
                <div className={s.itemBody}>
                  <p className="body-sm text-primary">
                    {i + 1}. {q.text}
                  </p>
                  {q.options && (
                    <ol type="a" className={cx('body-xs text-secondary', s.options)}>
                      {q.options.map((o) => (
                        <li key={o}>{o}</li>
                      ))}
                    </ol>
                  )}
                  <div className={s.badges}>
                    <Badge>{QTYPE_LABEL[q.type]}</Badge>
                    <Badge tone={q.level === 'hard' ? 'warning' : q.level === 'easy' ? 'success' : 'neutral'}>{LEVEL_LABEL[q.level]}</Badge>
                    <Badge tone="info">{q.bloom}</Badge>
                    <Badge tone="info">{q.outcome}</Badge>
                  </div>
                  <button type="button" className={cx('label-sm', s.textButton)} aria-expanded={expanded} onClick={() => setShown((m) => toggle(key, m, q.id))}>
                    {expanded ? 'Hide answer' : 'Show answer'}
                  </button>
                  {expanded && (
                    <p className="body-xs text-secondary">
                      <strong>Answer:</strong> {q.answer}
                      {q.explanation && (
                        <>
                          <br />
                          <strong>Why:</strong> {q.explanation}
                        </>
                      )}
                    </p>
                  )}
                  <div className={s.sources}>
                    <span className="body-xs text-tertiary">Source</span>
                    <Badge tone="ai">{q.source}</Badge>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    );
  };

  const confirm = (a: BuilderAnswers) => {
    const add: QuizQuestion[] = picked(a).map((q, i) => ({
      id: `kai-${Date.now()}-${i}`,
      text: q.options && q.type === 'mcq' ? `${q.text} (${q.options.join(' · ')})` : q.text,
      outcome: q.outcome,
      bloom: q.bloom,
      origin: 'kai',
      status: 'draft',
      answer: q.answer,
      explanation: q.explanation,
    }));
    if (add.length === 0) return;
    const before = quiz.questions;
    setQuestions(courseId, quiz.id, (qs) => [...qs, ...add]);
    onClose();
    onAdded(add.length, () => setQuestions(courseId, quiz.id, () => before));
  };

  return (
    <KaiBuilder
      open={open}
      onClose={onClose}
      title="Generate quiz questions"
      context={`${courseTitle} · uses your syllabus and published material`}
      intro={`I’ll draft questions for ${quiz.label} from your published lessons. Answer a few quick questions and I’ll show you the draft before anything is added.`}
      steps={steps}
      working={(a) => [
        `Reading ${a.topics?.length ?? 1} ${a.topics?.length === 1 ? 'lesson' : 'lessons'} from the approved syllabus and slides`,
        `Drafting ${a.count?.[0] ?? 10} questions`,
        a.extras?.includes('outcomes') ? 'Mapping each question to a course outcome' : 'Tagging Bloom levels',
        'Writing the answer key',
      ]}
      renderResult={renderResult}
      confirmLabel={(a) => {
        const n = open ? picked(a).length : 0;
        return `Add ${n} ${n === 1 ? 'question' : 'questions'} to the quiz`;
      }}
      onConfirm={confirm}
      confirmDisabled={lastCount() === 0}
      footnote="Added questions stay ✦ drafts until you approve each one. Students see nothing until you schedule the quiz."
      pulled={{
        lead: 'Here’s what I pulled:',
        bullets: [
          `${topics.length} lessons from the approved syllabus and published slides`,
          `${outcomes.length} course outcomes (${outcomes.join(', ')})`,
          `${quiz.label}: ${quiz.minutes} minutes, ${quiz.questions.length} ${quiz.questions.length === 1 ? 'question' : 'questions'} so far`,
        ],
      }}
      rail={{
        source: `${courseTitle} · approved syllabus, published slides and last quiz`,
        tiles: (a) => [
          { value: topics.length, label: 'lessons' },
          { value: outcomes.length, label: 'outcomes' },
          { value: `${quiz.minutes} min`, label: 'quiz length' },
          { value: a.count?.[0] ?? '–', label: 'questions to draft' },
        ],
        rules: (a) => [
          { tag: 'Always', text: 'Only from published lessons and the approved syllabus' },
          { tag: 'Always', text: 'Every question has an answer key and a Bloom level' },
          ...(a.extras?.includes('outcomes') ? [{ tag: 'Your pick', tone: 'ai' as const, text: 'Each question maps to a course outcome' }] : []),
          ...(a.extras?.includes('fresh') ? [{ tag: 'Your pick', tone: 'ai' as const, text: 'No repeats from the last quiz' }] : []),
          { tag: 'Your OK', tone: 'ai', text: 'Questions stay drafts until you approve each one' },
        ],
      }}
    />
  );
}

/* ════════════════════ Create Quiz with KAI · 3-step wizard ════════════════════
 * 1 Requirements (plain words fill the form) → 2 Generate and review (provenance per question, approve / edit /
 * regenerate / remove) → 3 Save (schedule, divisions, notify preview, term checks) → done.
 * KAI drafts; only an approved quiz can be scheduled, and nothing reaches students until it opens.
 */

export type WizQuestion = PoolItem & { id: string; ok: boolean; mine?: boolean; edited?: boolean; co: string; marks: number };

const QTYPES = ['MCQ', 'Mixed', 'Short answer'];
const DIFFS = ['Easy', 'Medium', 'Hard', 'Mixed'];
const COUNTS = [3, 5, 8, 10, 15, 20];
const BLOOMS: Bloom[] = ['Remember', 'Understand', 'Apply', 'Analyse', 'Evaluate'];
export const REGEN_CHIPS = ['Make it easier', 'Make it harder', 'Use an everyday scenario', 'Test a different concept'];

type Groups = 'all' | 'g1' | 'g2' | 'split';
const GROUP_LABEL: Record<Groups, string> = {
  all: 'All students · same window',
  g1: 'Tutorial group 1 only',
  g2: 'Tutorial group 2 only',
  split: 'Both groups · separate windows',
};

const addDaysIso = (iso: string, n: number) => {
  const [y, m, d] = iso.split('-').map(Number);
  const t = new Date(y, m - 1, d + n);
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
};

/** Blocking problems (can't schedule) and warnings (check first) for a window. */
export function windowIssues(open: string, close: string, others: { label: string; date: string; verb: string }[]) {
  const block: string[] = [];
  const warn: string[] = [];
  if (!open || !close) return { block: ['Pick an opening and a closing date.'], warn };
  if (close < open) block.push('The closing date is before the opening date.');
  if (open < TODAY) block.push('The opening date is in the past.');
  if (open < TERM.start || close > TERM.end) block.push(`Outside the ${TERM.name} term (${TERM.label}). Pick dates inside the term.`);
  if (!(open > TERM.exam[1] || close < TERM.exam[0])) warn.push(`Overlaps ${TERM.examLabel}, when there is no teaching.`);
  Object.entries(TERM.holidays).forEach(([d, name]) => {
    if (d === open || d === close) warn.push(`${d === open ? 'Opens' : 'Closes'} on a holiday (${name}).`);
  });
  others.filter((o) => o.date >= open && o.date <= close).forEach((o) => warn.push(`${o.label} ${o.verb} ${formatDay(o.date)} in the same window.`));
  return { block, warn };
}

export function toWiz(p: PoolItem, i: number, co: string, stamp: string): WizQuestion {
  // Rotate MCQ options so the right answer is not always A (stable per position)
  let item = p;
  if (p.options && p.correct !== undefined && p.options.length === 4) {
    const r = i % 4;
    const options = p.options.map((_, k) => p.options![(k - r + 4) % 4]);
    item = { ...p, options, correct: (p.correct + r) % 4 };
  }
  return { ...item, id: `wq-${stamp}-${i}`, ok: !!p.bank, co, marks: p.kind === 'short' ? 2 : 1 };
}

export function CreateQuizWizard({ open, onClose, course, initialRequest, headerExtra }: { open: boolean; onClose: () => void; course: Course; initialRequest?: string; headerExtra?: ReactNode }) {
  if (!open) return null;
  return <QuizWizardInner onClose={onClose} course={course} initialRequest={initialRequest} headerExtra={headerExtra} />;
}

function QuizWizardInner({ onClose, course, initialRequest, headerExtra }: { onClose: () => void; course: Course; initialRequest?: string; headerExtra?: ReactNode }) {
  const navigate = useNavigate();
  const { items } = useCourseAssessments(course.id);
  const units = useMemo(() => unitsFor(course.id, courseTopics(course.id, '')), [course.id]);
  // Start on the unit with the most material (the one being taught now)
  const defaultUnit = [...units].sort((a, b) => (QUIZ_POOL[course.id]?.[b.no]?.length ?? 0) - (QUIZ_POOL[course.id]?.[a.no]?.length ?? 0))[0];

  const [step, setStep] = useState<'req' | 'gen' | 'rev' | 'save' | 'done'>('req');
  const [nl, setNl] = useState(initialRequest ?? '');
  const [nlDone, setNlDone] = useState<{ ok: boolean; text: string } | null>(null);
  const [unit, setUnit] = useState(defaultUnit?.no ?? 'Unit 1');
  const [topic, setTopic] = useState('');
  const [n, setN] = useState(10);
  const [qtype, setQtype] = useState('MCQ');
  const [diff, setDiff] = useState('Mixed');
  const [srcBank, setSrcBank] = useState(true);
  const [srcSyl, setSrcSyl] = useState(true);
  const [instr, setInstr] = useState('');
  const [qs, setQs] = useState<WizQuestion[]>([]);
  const [title, setTitle] = useState('');
  const [open1, setOpen1] = useState('2026-11-30');
  const [close1, setClose1] = useState('2026-12-02');
  const [open2, setOpen2] = useState('2026-12-02');
  const [close2, setClose2] = useState('2026-12-04');
  const [dur, setDur] = useState(20);
  const [groups, setGroups] = useState<Groups>('all');
  const [notify, setNotify] = useState(true);
  const [preview, setPreview] = useState(false);
  const [result, setResult] = useState<{ kind: 'draft' | 'schedule'; id: string; label: string } | null>(null);
  const [edit, setEdit] = useState<{ index: number | null } | null>(null);
  const [bankOpen, setBankOpen] = useState(false);
  const [removed, setRemoved] = useState<{ q: WizQuestion; index: number } | null>(null);

  const u = units.find((x) => x.no === unit) ?? units[0];
  const unitName = u ? `${u.no} · ${u.name}` : unit;
  const students = course.roster.length;

  /* ── Step 1: plain words fill the form ── */
  const fillForm = () => {
    const text = nl.trim();
    if (!text) {
      setNlDone({ ok: false, text: 'Describe the quiz first, for example “8 medium MCQs on the central executive, opening 1 Dec for 2 days”.' });
      return;
    }
    const { found, said } = parseQuizRequest(text, units);
    const grp = /group\s*([12])/.exec(text.toLowerCase());
    if (grp) said.push(`tutorial group ${grp[1]}`);
    if (said.length === 0) {
      setNlDone({ ok: false, text: 'KAI couldn’t find any quiz details in that. Mention a count, a unit or topic, a difficulty or a date.' });
      return;
    }
    if (found.n) setN(Number(found.n));
    if (found.unit) setUnit(String(found.unit));
    if (found.topic) setTopic(String(found.topic));
    if (found.diff) setDiff(String(found.diff));
    if (found.qtype) setQtype(String(found.qtype));
    if (found.open) {
      setOpen1(String(found.open));
      setClose1(String(found.close ?? addDaysIso(String(found.open), 2)));
    }
    if (found.dur) setDur(Number(found.dur));
    if (grp) setGroups(grp[1] === '1' ? 'g1' : 'g2');
    setNlDone({ ok: true, text: `Filled: ${said.join(' · ')}. Check the fields, then generate.` });
  };

  const srcHelp =
    srcBank && srcSyl
      ? 'Approved bank questions first; KAI drafts the rest from the syllabus for your approval.'
      : srcBank
        ? 'Only approved bank questions. You can still write your own on the next step.'
        : srcSyl
          ? 'KAI drafts every question from the syllabus for your approval.'
          : 'Pick at least one source. KAI uses only what you allow here.';

  const traceSteps = [
    ...(srcBank ? ['Selecting approved questions from the question bank'] : []),
    `Matching ${unitName}${topic ? ` · ${topic}` : ''} · ${diff} · ${qtype}`,
    ...(srcSyl ? [`Drafting new questions from the uploaded syllabus (${u?.no ?? unit})${instr ? ` · “${instr}”` : ''}`] : []),
    'Re-solving every answer to verify it',
    'Tagging CO, Bloom level and difficulty',
  ];
  const at = useTrace(traceSteps.length, step === 'gen', () => {
    const stamp = Date.now().toString(36);
    const draft = buildQuizDraft(course.id, unit, u?.name ?? unit, { n, qtype, diff, bank: srcBank, syllabus: srcSyl });
    setQs(draft.map((p, i) => toWiz(p, i, u?.co ?? 'CO1', stamp)));
    setTitle(`${u?.name ?? unit}${topic ? `: ${topic}` : ''}`);
    setStep('rev');
  });

  /* ── Step 2: review ── */
  const pending = qs.filter((q) => !q.ok);
  const bankCount = qs.filter((q) => q.bank).length;
  const newCount = qs.filter((q) => !q.bank && !q.mine).length;
  const patchQ = (i: number, p: Partial<WizQuestion>) => setQs((list) => list.map((q, k) => (k === i ? { ...q, ...p } : q)));

  const banner = !qs.length
    ? 'No questions yet. Add from the question bank or write one.'
    : bankCount && newCount
      ? `The bank has ${bankCount} approved matching question${bankCount === 1 ? '' : 's'}. KAI drafted ${newCount} more: approve each draft before saving. Approved drafts join the question bank.`
      : bankCount
        ? `${bankCount} approved bank question${bankCount === 1 ? '' : 's'} match${qs.length < n ? `, fewer than the ${n} you asked for. Add the syllabus as a source or write your own` : ''}.`
        : `KAI drafted ${newCount} question${newCount === 1 ? '' : 's'} from the syllabus: approve each one before saving.`;

  /* ── Step 3: save ── */
  const others = items
    .filter((i) => i.status !== 'draft')
    .map((i) => (i.kind === 'assignment' ? { label: i.label, date: i.due.date, verb: 'is due' } : { label: i.label, date: i.opens.date, verb: i.status === 'open' ? 'is open until' : 'opens' }));
  const r1 = windowIssues(open1, close1, others);
  const r2 = groups === 'split' ? windowIssues(open2, close2, others) : { block: [], warn: [] };
  const blockers = [...r1.block, ...r2.block.map((x) => `Group 2: ${x}`)];
  const warnings = [...r1.warn, ...r2.warn.map((x) => `Group 2: ${x}`)];
  const opensToday = open1 === TODAY;
  const totalMarks = qs.reduce((a, q) => a + q.marks, 0);
  const durBad = !(dur >= 1 && dur <= 180);
  const audience = groups === 'g1' || groups === 'g2' ? `${GROUP_LABEL[groups].replace(' only', '')} · ${Math.ceil(students / 2)} students` : `${students} students · ${course.code}`;

  const save = (kind: 'draft' | 'schedule') => {
    const questions: QuizQuestion[] = qs.map((q) => ({
      id: q.id,
      text: q.text,
      outcome: q.co,
      bloom: q.bloom as Bloom,
      origin: q.bank ? 'bank' : q.mine ? 'faculty' : 'kai',
      status: q.ok ? 'approved' : 'draft',
      edited: q.edited || q.mine,
      answer: q.answer,
      explanation: q.explanation,
      options: q.options,
      correct: q.correct,
      difficulty: q.difficulty,
      marks: q.marks,
      verified: q.verified,
      qtype: q.kind === 'mcq' ? 'MCQ' : 'Short answer',
    }));
    const res = addQuiz(course.id, {
      topic: title.trim() || u?.name || 'New quiz',
      minutes: durBad ? 20 : dur,
      attempts: 'one attempt',
      opens: { date: open1, time: '09:00' },
      closes: close1,
      sources: [...(srcBank ? ['Question bank · approved items'] : []), ...(srcSyl ? [`Uploaded syllabus · ${unit}`] : [])],
      questions,
      status: kind === 'schedule' ? (opensToday ? 'open' : 'scheduled') : 'draft',
      createdWithKai: true,
      submissions: kind === 'schedule' ? { done: 0, total: students } : undefined,
    });
    setResult({ kind, ...res });
    setStep('done');
  };

  const stepIndex = step === 'req' ? 0 : step === 'gen' || step === 'rev' ? 1 : step === 'save' ? 2 : 3;

  let body: ReactNode = null;
  let footer: ReactNode = null;

  if (step === 'req') {
    body = (
      <>
        <Field label="Describe the quiz in plain words (KAI fills the form)">
          <div className={wz.nlRow}>
            <input
              className={wz.control}
              aria-label="Describe the quiz in plain words"
              value={nl}
              placeholder="e.g. 8 medium MCQs on the central executive, opening 1 Dec for 2 days"
              onChange={(e) => setNl(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && fillForm()}
            />
            <Button size="sm" variant="ai" onClick={fillForm}>
              Fill the form
            </Button>
          </div>
        </Field>
        {nlDone && (
          <p className={cxw('body-xs', nlDone.ok ? wz.filled : 'text-danger')} role="status">
            {nlDone.text}
          </p>
        )}
        <div className={wz.grid3}>
          <Field label="Course">
            <input className={wz.control} value={`${course.code} · ${course.title}`} readOnly aria-label="Course" />
          </Field>
          <Field label="Unit">
            <select className={wz.control} value={unit} onChange={(e) => setUnit(e.target.value)} aria-label="Unit">
              {units.map((x) => (
                <option key={x.no} value={x.no}>
                  {x.no} · {x.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Topic (optional)">
            <input className={wz.control} value={topic} placeholder="e.g. central executive" onChange={(e) => setTopic(e.target.value)} aria-label="Topic" />
          </Field>
          <Field label="Questions">
            <select className={wz.control} value={n} onChange={(e) => setN(Number(e.target.value))} aria-label="Number of questions">
              {COUNTS.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Field>
          <Field label="Question types">
            <select className={wz.control} value={qtype} onChange={(e) => setQtype(e.target.value)} aria-label="Question types">
              {QTYPES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Field>
          <Field label="Difficulty">
            <select className={wz.control} value={diff} onChange={(e) => setDiff(e.target.value)} aria-label="Difficulty">
              {DIFFS.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Field>
        </div>
        <div className={wz.grid2}>
          <div className={wz.field}>
            <span className="label-sm text-secondary" id="qz-src">
              Sources (KAI uses only these · pick one or both)
            </span>
            <div className={wz.chips} role="group" aria-labelledby="qz-src">
              {[
                { on: srcBank, set: setSrcBank, label: 'Question bank' },
                { on: srcSyl, set: setSrcSyl, label: 'Uploaded syllabus' },
              ].map((c) => (
                <button key={c.label} type="button" className={cxw('label-sm', wz.chip, c.on && wz.chipOn)} aria-pressed={c.on} onClick={() => c.set(!c.on)}>
                  {c.on && '✓ '}
                  {c.label}
                </button>
              ))}
            </div>
            <span className={cxw('body-xs', srcBank || srcSyl ? 'text-tertiary' : 'text-danger')}>{srcHelp}</span>
          </div>
          <Field label="Additional instructions">
            <input className={wz.control} value={instr} placeholder="e.g. include one everyday scenario" onChange={(e) => setInstr(e.target.value)} aria-label="Additional instructions" />
          </Field>
        </div>
      </>
    );
    footer = (
      <>
        <span className="body-xs text-tertiary">Approved bank questions are used first. New ones need your approval.</span>
        <span className={wz.grow} />
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="primary" icon="sparkles" disabled={!srcBank && !srcSyl} title={!srcBank && !srcSyl ? 'Pick at least one source' : undefined} onClick={() => setStep('gen')}>
          Generate quiz
        </Button>
      </>
    );
  } else if (step === 'gen') {
    body = <KaiWorking title="KAI is drafting your quiz" steps={traceSteps} current={at} source="Uses only the sources you picked · drafts only, nothing is shown to students" />;
    footer = (
      <>
        <span className="body-xs text-tertiary">You can stop and change the requirements.</span>
        <span className={wz.grow} />
        <Button onClick={() => setStep('req')}>Stop</Button>
      </>
    );
  } else if (step === 'rev') {
    body = (
      <>
        <Note tone="warn">{banner}</Note>
        {removed && (
          <Note tone="info">
            <span className={wz.row}>
              Q{removed.index + 1} removed.
              <button
                type="button"
                className={cxw('label-sm', wz.textButton)}
                onClick={() => {
                  setQs((l) => [...l.slice(0, removed.index), removed.q, ...l.slice(removed.index)]);
                  setRemoved(null);
                }}
              >
                Undo
              </button>
            </span>
          </Note>
        )}
        <div className={wz.split}>
          <div className={wz.stack}>
            {qs.map((q, i) => (
              <WizQuestionCard
                key={q.id}
                q={q}
                index={i}
                onChange={(p) => patchQ(i, p)}
                onEdit={() => setEdit({ index: i })}
                onRemove={() => {
                  setRemoved({ q, index: i });
                  setQs((l) => l.filter((_, k) => k !== i));
                }}
                regenerate={(instruction) =>
                  regenerateItem(
                    course.id,
                    unit,
                    qs.map((x) => x.text),
                    q,
                    instruction,
                  )
                }
              />
            ))}
          </div>
          <aside className={wz.aside} aria-label="Draft summary">
            <p className="heading-sm text-primary">Draft summary</p>
            <p className="body-xs text-tertiary">
              {qs.length} questions · {unitName} · {totalMarks} marks
            </p>
            <Note tone={pending.length ? 'info' : 'ok'}>
              {pending.length ? `${pending.length} question${pending.length === 1 ? '' : 's'} still need${pending.length === 1 ? 's' : ''} your approval.` : 'All questions approved.'}
            </Note>
            {pending.some((q) => q.verified) ? (
              <Button size="sm" icon="check" onClick={() => setQs((l) => l.map((q) => (q.verified ? { ...q, ok: true } : q)))}>
                Approve all verified ({pending.filter((q) => q.verified).length})
              </Button>
            ) : pending.length ? (
              <p className="body-xs text-secondary">These are new KAI drafts marked “Check answer”: approve each one after checking it.</p>
            ) : null}
            <Button size="sm" icon="plus" onClick={() => setBankOpen(true)}>
              Add from question bank
            </Button>
            <Button size="sm" icon="edit" onClick={() => setEdit({ index: null })}>
              Write a question
            </Button>
            <p className="body-xs text-tertiary">Every question you approve here is saved to the question bank.</p>
            <p className="body-xs text-tertiary">Sources: {[srcBank && 'Question bank', srcSyl && `Uploaded syllabus (${unit})`].filter(Boolean).join(' · ')}</p>
          </aside>
        </div>
      </>
    );
    footer = (
      <>
        <Button onClick={() => setStep('req')}>Back</Button>
        <span className={wz.grow} />
        {pending.length > 0 && (
          <span className={cxw('body-xs text-secondary', wz.footNote)}>
            {pending.length} question{pending.length === 1 ? '' : 's'} still need approval to publish. Save draft keeps them unapproved.
          </span>
        )}
        <Button disabled={!qs.length} onClick={() => save('draft')}>
          Save draft
        </Button>
        <Button
          variant="primary"
          disabled={pending.length > 0 || !qs.length}
          title={pending.length ? 'Approve every question first' : !qs.length ? 'Add at least one question' : undefined}
          onClick={() => setStep('save')}
        >
          Continue to publish
        </Button>
      </>
    );
  } else if (step === 'save') {
    body = (
      <>
        <Note tone="ok">
          <strong>All {qs.length} questions approved.</strong> Save a draft (hidden from students) or {opensToday ? 'publish it now' : `schedule it to open on ${formatDay(open1)}`}.
        </Note>
        <table className={cxw(wz.table, wz.kv)}>
          <tbody>
            <tr>
              <th scope="row">Quiz</th>
              <td>
                <input className={wz.control} value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Quiz title" />
              </td>
            </tr>
            <tr>
              <th scope="row">Unit and topic</th>
              <td>
                {unitName}
                {topic ? ` · ${topic}` : ''}
              </td>
            </tr>
            <tr>
              <th scope="row">Questions and marks</th>
              <td>
                {qs.length} questions · {totalMarks} marks
              </td>
            </tr>
            <tr>
              <th scope="row">Attempts</th>
              <td>1 attempt · {durBad ? '—' : dur} minutes</td>
            </tr>
            <tr>
              <th scope="row">Approval</th>
              <td>
                {qs.length} of {qs.length} approved
              </td>
            </tr>
            <tr>
              <th scope="row">Gradebook weight</th>
              <td>Ungraded until you set a weight in Grades (course weights already total 100%)</td>
            </tr>
          </tbody>
        </table>
        <div className={wz.grid3}>
          <DateField label="Opens" value={open1} onChange={setOpen1} />
          <DateField label="Closes" value={close1} onChange={setClose1} />
          <Field label="Duration (minutes)" error={durBad ? 'Enter 1 to 180 minutes' : undefined}>
            <input className={cxw(wz.control, durBad && wz.controlInvalid)} type="number" min={1} max={180} value={dur} onChange={(e) => setDur(Number(e.target.value))} aria-label="Duration in minutes" />
          </Field>
          <Field label="Who takes it">
            <select className={wz.control} value={groups} onChange={(e) => setGroups(e.target.value as Groups)} aria-label="Who takes it">
              {(Object.keys(GROUP_LABEL) as Groups[]).map((g) => (
                <option key={g} value={g}>
                  {GROUP_LABEL[g]}
                </option>
              ))}
            </select>
          </Field>
          {groups === 'split' && (
            <>
              <DateField label="Group 2 opens" value={open2} onChange={setOpen2} />
              <DateField label="Group 2 closes" value={close2} onChange={setClose2} />
            </>
          )}
        </div>
        <div className={wz.row}>
          <label className={wz.checkRow}>
            <Checkbox checked={notify} onChange={() => setNotify((v) => !v)} aria-label="Notify the selected students when the quiz opens" />
            <span className="body-sm text-primary">Notify the selected students when the quiz opens</span>
          </label>
          <Button size="sm" icon="eye" onClick={() => setPreview(true)}>
            Preview notification
          </Button>
        </div>
        {blockers.length > 0 && (
          <Note tone="bad">
            <strong>Can’t schedule yet.</strong> {blockers.join(' ')}
          </Note>
        )}
        {warnings.length > 0 && (
          <Note tone="warn">
            <strong>Check before scheduling:</strong> {warnings.join(' ')}
          </Note>
        )}
        <NotifyPreview
          open={preview}
          onClose={() => setPreview(false)}
          to={audience}
          subject={`${course.code} · ${title || 'Quiz'} opens ${formatDay(open1)}, 09:00`}
          body={`Hello everyone,\n\nA quiz on ${title || u?.name} opens on ${formatDay(open1)} at 09:00 and closes on ${formatDay(close1)} at 23:59. You get one attempt of ${dur} minutes, ${qs.length} questions.\n\nIt is based on ${unitName}. Revise the session slides before you start.\n\nDr. Mallika K`}
        />
      </>
    );
    footer = (
      <>
        <Button onClick={() => setStep('rev')}>Back</Button>
        <span className={wz.grow} />
        <Button onClick={() => save('draft')}>Save draft</Button>
        <Button
          variant="primary"
          icon="calendar"
          disabled={blockers.length > 0 || durBad || !title.trim()}
          title={blockers.length ? 'Fix the dates first' : durBad ? 'Fix the duration' : !title.trim() ? 'Give the quiz a title' : undefined}
          onClick={() => save('schedule')}
        >
          {opensToday ? 'Publish quiz' : 'Schedule quiz'}
        </Button>
      </>
    );
  } else if (step === 'done' && result) {
    body = (
      <SuccessState
        title={result.kind === 'schedule' ? `${result.label} ${opensToday ? 'published' : 'scheduled'}` : `${result.label} saved as a draft`}
        body={
          result.kind === 'schedule'
            ? `It’s in the assessments table. Students see it when it opens on ${formatDay(open1)} at 09:00${notify ? `; ${audience.split(' · ')[0]} will be notified then` : ''}.`
            : 'It’s in the assessments table; students can’t see drafts. Approve the remaining questions and schedule it from there.'
        }
      >
        <Button onClick={onClose}>Back to quizzes</Button>
        <Button variant="primary" onClick={() => navigate(quizPath(course.id, result.id))}>
          Open {result.label}
        </Button>
      </SuccessState>
    );
  }

  return (
    <KaiWizard
      open
      onClose={onClose}
      title="Create Quiz with KAI"
      headerExtra={headerExtra}
      context={`${course.code} · ${unitName}`}
      steps={['Requirements', 'Generate and review', 'Save']}
      current={stepIndex}
      footer={footer}
      rail={{
        source: `${course.code} ${course.title} · approved question bank and the uploaded syllabus`,
        tiles: [
          { value: units.length, label: 'units' },
          { value: QUIZ_POOL[course.id]?.[unit]?.filter((x) => x.bank).length ?? 0, label: 'approved bank questions in this unit' },
          { value: students, label: 'students' },
          { value: items.filter((x) => x.kind === 'quiz').length, label: 'quizzes so far' },
        ],
        scope: [
          { label: 'Unit', value: unitName },
          { label: 'Questions', value: step === 'req' ? `${n} · ${qtype} · ${diff}` : `${qs.length} drafted · ${qs.filter((q) => q.ok).length} approved` },
          { label: 'Sources', value: [srcBank && 'Question bank', srcSyl && 'Syllabus'].filter(Boolean).join(', ') || undefined },
          { label: 'Opens', value: step === 'save' || step === 'done' ? formatDay(open1) : undefined },
        ],
        rulesTitle: 'KAI will follow',
        rules: [
          { tag: 'Always', text: 'Approved bank questions first; new ones are drafts' },
          { tag: 'Always', text: 'Every question shows where it came from' },
          { tag: 'Always', text: 'No quiz window on holidays or the exam period' },
          { tag: 'Your OK', tone: 'ai', text: 'Only an approved quiz can be scheduled' },
        ],
        footnote: 'Nothing reaches students until you schedule the quiz.',
      }}
    >
      {body}
      {edit && (
        <EditQuestionDialog
          index={edit.index}
          q={edit.index === null ? null : qs[edit.index]}
          defaultCo={u?.co ?? 'CO1'}
          onClose={() => setEdit(null)}
          onSave={(q) => {
            if (edit.index === null) setQs((l) => [...l, { ...q, id: `mine-${Date.now().toString(36)}`, mine: true, ok: true }]);
            else patchQ(edit.index, { ...q, ok: true, edited: true });
            setEdit(null);
          }}
        />
      )}
      {bankOpen && (
        <BankPickDialog
          courseId={course.id}
          units={units.map((x) => ({ no: x.no, co: x.co }))}
          inQuiz={qs.map((q) => q.text)}
          onClose={() => setBankOpen(false)}
          onAdd={(list) => {
            const stamp = Date.now().toString(36);
            setQs((l) => [...l, ...list.map((p, i) => ({ ...p.item, id: `bk-${stamp}-${i}`, ok: true, co: p.co, marks: p.item.kind === 'short' ? 2 : 1 }))]);
            setBankOpen(false);
          }}
        />
      )}
    </KaiWizard>
  );
}

/** One question in the review list, with provenance and actions. */
export function WizQuestionCard({
  q,
  index,
  onChange,
  onEdit,
  onRemove,
  regenerate,
}: {
  q: WizQuestion;
  index: number;
  onChange: (p: Partial<WizQuestion>) => void;
  onEdit: () => void;
  onRemove: () => void;
  regenerate: (instruction: string) => PoolItem | null;
}) {
  const [regen, setRegen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [noAlt, setNoAlt] = useState(false);
  const num = `Q${index + 1}`;
  const check = !q.verified && !q.ok;
  const run = (instruction: string) => {
    setRegen(false);
    setBusy(true);
    setNoAlt(false);
    window.setTimeout(
      () => {
        setBusy(false);
        const alt = regenerate(instruction);
        if (!alt) {
          setNoAlt(true);
          return;
        }
        onChange({ ...alt, ok: false, edited: false, mine: false, bank: false });
      },
      prefersReducedMotion() ? 0 : 900,
    );
  };
  return (
    <div className={cxw(wz.qCard, check && wz.qCardCheck, q.ok && wz.qCardDone)}>
      <div className={wz.row}>
        <span className={cxw('label-sm', wz.qNum)}>{num}</span>
        <input className={cxw(wz.control, wz.grow)} value={q.text} aria-label={`Question ${index + 1}`} onChange={(e) => onChange({ text: e.target.value, edited: true })} />
      </div>
      {q.options ? (
        <ul className={wz.options} aria-label={`${num} options`}>
          {q.options.map((o, k) => (
            <li key={k} className={cxw('body-sm', wz.option, k === q.correct && wz.optionRight)}>
              {String.fromCharCode(65 + k)}. {o}
              {k === q.correct && <span className="visually-hidden"> (correct answer)</span>}
            </li>
          ))}
        </ul>
      ) : (
        <p className="body-sm text-secondary">
          <strong>Model answer:</strong> {q.answer}
        </p>
      )}
      <div className={wz.row}>
        <Tag>{q.kind === 'mcq' ? 'MCQ' : 'Short answer'}</Tag>
        <Tag tone="info">{q.co}</Tag>
        <Tag>{q.bloom}</Tag>
        <Tag>{q.difficulty}</Tag>
        <Tag>{q.marks === 1 ? '1 mark' : `${q.marks} marks`}</Tag>
        {q.bank ? <Tag tone="ok">From question bank · approved</Tag> : q.mine ? <Tag>Written by you</Tag> : <Tag tone="warn">New · KAI draft</Tag>}
        {q.edited && !q.mine && <Tag>Edited by you</Tag>}
        {q.mine ? null : q.verified ? <Tag tone="ok">Answer verified</Tag> : <Tag tone="warn">Check answer</Tag>}
        <span className={wz.grow} />
        {busy ? (
          <KaiBusy>Redrafting {num}…</KaiBusy>
        ) : (
          <>
            {q.ok ? (
              <Tag tone="ok">{q.bank ? 'In quiz' : 'Approved'}</Tag>
            ) : (
              <Button size="sm" variant="primary" icon="check" onClick={() => onChange({ ok: true })} aria-label={`Approve ${num}`}>
                Approve
              </Button>
            )}
            <Button size="sm" icon="edit" onClick={onEdit} aria-label={`Edit ${num}`}>
              Edit
            </Button>
            <Button size="sm" variant="ai" onClick={() => setRegen((v) => !v)} aria-expanded={regen} aria-label={`Regenerate ${num}`}>
              Regenerate
            </Button>
            <Button size="sm" icon="delete" onClick={onRemove} aria-label={`Remove ${num}`}>
              Remove
            </Button>
          </>
        )}
      </div>
      <p className="body-xs text-tertiary">Source: {q.source}</p>
      {noAlt && <Note tone="warn">No other question left for this unit. Edit it, or write your own.</Note>}
      {regen && <RegeneratePopover label={num} onCancel={() => setRegen(false)} onRun={run} />}
    </div>
  );
}

/** Regenerate with instruction chips and free text. Shared with the quiz editor. */
export function RegeneratePopover({ label, onCancel, onRun }: { label: string; onCancel: () => void; onRun: (instruction: string) => void }) {
  const [chips, setChips] = useState<string[]>([]);
  const [text, setText] = useState('');
  const instruction = [...chips, text.trim()].filter(Boolean).join('; ');
  return (
    <div className={wz.popover} role="group" aria-label={`Regenerate ${label}`}>
      <p className="label-sm text-ai">How should KAI change {label}?</p>
      <div className={wz.chips}>
        {REGEN_CHIPS.map((c) => {
          const on = chips.includes(c);
          return (
            <button key={c} type="button" className={cxw('label-sm', wz.chip, on ? wz.chipOn : wz.chipAi)} aria-pressed={on} onClick={() => setChips((l) => (on ? l.filter((x) => x !== c) : [...l, c]))}>
              {c}
            </button>
          );
        })}
      </div>
      <input className={wz.control} value={text} placeholder="Or tell KAI what to change, e.g. avoid the word “store”" onChange={(e) => setText(e.target.value)} aria-label={`Instruction for regenerating ${label}`} />
      <div className={wz.row}>
        <Button size="sm" variant="ai" onClick={() => onRun(instruction)}>
          {instruction ? 'Regenerate with these changes' : 'Regenerate'}
        </Button>
        <Button size="sm" onClick={onCancel}>
          Cancel
        </Button>
        <span className="body-xs text-tertiary">The new draft needs your approval again.</span>
      </div>
    </div>
  );
}

export function EditQuestionDialog({ index, q, defaultCo, onClose, onSave }: { index: number | null; q: WizQuestion | null; defaultCo: string; onClose: () => void; onSave: (q: WizQuestion) => void }) {
  const [text, setText] = useState(q?.text ?? '');
  const [kind, setKind] = useState<'mcq' | 'short'>(q?.kind ?? 'mcq');
  const [opts, setOpts] = useState((q?.options ?? ['', '', '', '']).join('\n'));
  const [correct, setCorrect] = useState(String((q?.correct ?? 0) + 1));
  const [answer, setAnswer] = useState(q?.answer ?? '');
  const [marks, setMarks] = useState(String(q?.marks ?? 1));
  const [expl, setExpl] = useState(q?.explanation ?? '');
  const [diffV, setDiffV] = useState<PoolItem['difficulty']>(q?.difficulty ?? 'Medium');
  const [co, setCo] = useState(q?.co ?? defaultCo);
  const [bloom, setBloom] = useState<PoolItem['bloom']>(q?.bloom ?? 'Understand');
  const options = opts
    .split('\n')
    .map((o) => o.trim())
    .filter(Boolean);
  const c = Number(correct);
  const errors = [
    !text.trim() && 'Write the question.',
    kind === 'mcq' && options.length < 2 && 'Give at least two options, one per line.',
    kind === 'mcq' && !(Number.isInteger(c) && c >= 1 && c <= options.length) && `The correct option must be a number from 1 to ${Math.max(options.length, 1)}.`,
    kind === 'short' && !answer.trim() && 'Write the model answer.',
    !(Number(marks) > 0) && 'Marks must be more than 0.',
  ].filter(Boolean) as string[];
  const save = () =>
    onSave({
      ...(q ?? { id: '', ok: true, source: 'Written by you', verified: true }),
      text: text.trim(),
      kind,
      options: kind === 'mcq' ? options : undefined,
      correct: kind === 'mcq' ? c - 1 : undefined,
      answer: kind === 'mcq' ? (options[c - 1] ?? '') : answer.trim(),
      explanation: expl.trim(),
      difficulty: diffV,
      co: co.trim() || defaultCo,
      bloom,
      marks: Number(marks),
      verified: true,
      ok: true,
    } as WizQuestion);
  return (
    <Dialog
      open
      onClose={onClose}
      width={640}
      title={index === null ? 'Write a question' : `Edit question ${index + 1}`}
      description={index === null ? 'Questions you write are approved and saved to the question bank.' : 'Saving approves the question and marks it “Edited by you”.'}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" disabled={errors.length > 0} title={errors[0]} onClick={save}>
            Save question
          </Button>
        </>
      }
    >
      <div className={wz.stack}>
        <Field label="Question">
          <textarea className={wz.control} rows={3} value={text} onChange={(e) => setText(e.target.value)} aria-label="Question" />
        </Field>
        <Field label="Type">
          <select className={wz.control} value={kind} onChange={(e) => setKind(e.target.value as 'mcq' | 'short')} aria-label="Question type">
            <option value="mcq">MCQ</option>
            <option value="short">Short answer</option>
          </select>
        </Field>
        {kind === 'mcq' ? (
          <>
            <Field label="Options (one per line)">
              <textarea className={wz.control} rows={4} value={opts} onChange={(e) => setOpts(e.target.value)} aria-label="Options, one per line" />
            </Field>
            <div className={wz.grid2}>
              <Field label="Correct option number">
                <input className={wz.control} value={correct} onChange={(e) => setCorrect(e.target.value)} aria-label="Correct option number" inputMode="numeric" />
              </Field>
              <Field label="Marks">
                <input className={wz.control} value={marks} onChange={(e) => setMarks(e.target.value)} aria-label="Marks" inputMode="numeric" />
              </Field>
            </div>
          </>
        ) : (
          <div className={wz.grid2}>
            <Field label="Model answer">
              <input className={wz.control} value={answer} onChange={(e) => setAnswer(e.target.value)} aria-label="Model answer" />
            </Field>
            <Field label="Marks">
              <input className={wz.control} value={marks} onChange={(e) => setMarks(e.target.value)} aria-label="Marks" inputMode="numeric" />
            </Field>
          </div>
        )}
        <Field label="Explanation">
          <textarea className={wz.control} rows={2} value={expl} onChange={(e) => setExpl(e.target.value)} aria-label="Explanation" />
        </Field>
        <div className={wz.grid3}>
          <Field label="Difficulty">
            <select className={wz.control} value={diffV} onChange={(e) => setDiffV(e.target.value as PoolItem['difficulty'])} aria-label="Difficulty">
              {['Easy', 'Medium', 'Hard'].map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
          </Field>
          <Field label="CO">
            <input className={wz.control} value={co} onChange={(e) => setCo(e.target.value)} aria-label="Course outcome" />
          </Field>
          <Field label="Bloom level">
            <select className={wz.control} value={bloom} onChange={(e) => setBloom(e.target.value as PoolItem['bloom'])} aria-label="Bloom level">
              {BLOOMS.map((b) => (
                <option key={b}>{b}</option>
              ))}
            </select>
          </Field>
        </div>
        {errors.length > 0 && <p className="body-xs text-danger">{errors[0]}</p>}
      </div>
    </Dialog>
  );
}

function BankPickDialog({
  courseId,
  units,
  inQuiz,
  onClose,
  onAdd,
}: {
  courseId: string;
  units: { no: string; co: string }[];
  inQuiz: string[];
  onClose: () => void;
  onAdd: (list: { item: PoolItem; co: string }[]) => void;
}) {
  const rows = units.flatMap((u) => (QUIZ_POOL[courseId]?.[u.no] ?? []).filter((p) => p.bank).map((item) => ({ item, co: u.co, unit: u.no })));
  const [picked, setPicked] = useState<number[]>([]);
  return (
    <Dialog
      open
      onClose={onClose}
      width={640}
      title="Add from question bank"
      description="Approved questions for this course. Tick the ones to add; they keep their CO, Bloom level and difficulty."
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" disabled={!picked.length} title={!picked.length ? 'Tick at least one question' : undefined} onClick={() => onAdd(picked.map((i) => rows[i]))}>
            {picked.length ? `Add ${picked.length} selected` : 'Add selected'}
          </Button>
        </>
      }
    >
      <div className={wz.stack}>
        {rows.length === 0 && <p className="body-sm text-secondary">The question bank has no approved items for this course yet.</p>}
        {rows.map((r, i) => {
          const used = inQuiz.includes(r.item.text);
          const on = picked.includes(i);
          return (
            <label key={r.item.text} className={wz.checkRow} style={{ alignItems: 'flex-start', opacity: used ? 0.5 : 1 }}>
              <Checkbox checked={on} disabled={used} onChange={() => setPicked((l) => (on ? l.filter((x) => x !== i) : [...l, i]))} aria-label={r.item.text} />
              <span>
                <span className="label-md text-primary">{r.item.text}</span>
                <br />
                <span className="body-xs text-tertiary">
                  {r.unit} · {r.co} · {r.item.bloom} · {r.item.difficulty} · {r.item.kind === 'mcq' ? 'MCQ' : 'Short answer'}
                  {used ? ' · already in this quiz' : ''}
                </span>
              </span>
            </label>
          );
        })}
      </div>
    </Dialog>
  );
}
