import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { Dialog, SelectField, TextArea } from '@/components/controls';
import { logKaiAction } from '@/layout/askKai/kaiStatus';
import {
  BLOOMS,
  COURSE,
  DIFFICULTIES,
  OUTCOMES,
  TYPES,
  UNITS,
  unitLabel,
  type BankQuestion,
  type Bloom,
  type CO,
  type Difficulty,
  type QType,
} from '@/data/questionBank.sample';
import { setQuestions, useCourseAssessments } from '@/screens/faculty/courses/workspace/assessmentStore';
import type { Quiz } from '@/data/courseAssessments.sample';
import { addToBank, editInBank, nearDuplicate, newId, useBank } from './qbStore';
import { LETTERS, Options, Tags, cx } from './parts';
import s from './QuestionBank.module.css';

/* ────────────────────────────────────────────────────────────────────────────
 * Add question / Edit question: a question you write yourself. It is yours, so it is approved on save.
 * ──────────────────────────────────────────────────────────────────────────── */

type Draft = {
  text: string;
  type: QType;
  marks: string;
  co: CO;
  bloom: Bloom;
  difficulty: Difficulty;
  unit: number;
  topic: string;
  options: string[];
  correct: number;
  answer: string;
  why: string;
};

const blank = (): Draft => ({
  text: '',
  type: 'MCQ',
  marks: '1',
  co: 'CO3',
  bloom: 'Apply',
  difficulty: 'Medium',
  unit: 4,
  topic: '',
  options: ['', '', '', ''],
  correct: 0,
  answer: '',
  why: '',
});

const fromQuestion = (q: BankQuestion): Draft => ({
  text: q.text,
  type: q.type,
  marks: String(q.marks),
  co: q.co,
  bloom: q.bloom,
  difficulty: q.difficulty,
  unit: q.unit,
  topic: q.topic,
  options: q.options ? [...q.options, '', '', '', ''].slice(0, Math.max(4, q.options.length)) : ['', '', '', ''],
  correct: typeof q.answer === 'number' ? q.answer : 0,
  answer: typeof q.answer === 'string' ? q.answer : '',
  why: q.why,
});

export function QuestionFormDialog({
  open,
  editing,
  onClose,
  onSaved,
}: {
  open: boolean;
  /** Edit this question; omit to add a new one */
  editing?: BankQuestion | null;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const bank = useBank();
  const [d, setD] = useState<Draft>(blank);
  const [preview, setPreview] = useState(false);
  const [tried, setTried] = useState(false);

  useEffect(() => {
    if (!open) return;
    setD(editing ? fromQuestion(editing) : blank());
    setPreview(false);
    setTried(false);
  }, [open, editing]);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((c) => ({ ...c, [k]: v }));
  const mcq = d.type === 'MCQ';
  const opts = d.options.map((o) => o.trim()).filter(Boolean);
  const marks = Number(d.marks);
  const errors = {
    text: !d.text.trim() ? 'Write the question' : '',
    marks: !(marks > 0 && marks <= 20) ? 'Marks must be between 1 and 20' : '',
    options: mcq && opts.length < 2 ? 'Add at least two options' : mcq && !d.options[d.correct]?.trim() ? 'Choose a correct option that has text' : '',
    answer: !mcq && !d.answer.trim() ? 'Add a model answer so the question can be marked' : '',
  };
  const invalid = Object.values(errors).some(Boolean);
  const dup = useMemo(() => (d.text.trim().length > 12 ? nearDuplicate(d.text, bank, editing?.id) : null), [d.text, bank, editing]);

  const asQuestion = (): BankQuestion => {
    const cleanOpts = mcq ? d.options.map((o) => o.trim()).filter(Boolean) : undefined;
    const correctText = d.options[d.correct]?.trim();
    return {
      id: editing?.id ?? newId(),
      text: d.text.trim(),
      unit: d.unit,
      co: d.co,
      bloom: d.bloom,
      difficulty: d.difficulty,
      type: d.type,
      marks,
      topic: d.topic.trim() || UNITS.find((u) => u.no === d.unit)?.name || 'General',
      status: 'Approved',
      options: cleanOpts,
      answer: mcq ? Math.max(0, cleanOpts?.indexOf(correctText ?? '') ?? 0) : d.answer.trim(),
      why: d.why.trim() || 'Written by you.',
      usedIn: editing?.usedIn ?? 'Not used yet',
      origin: editing?.origin ?? 'faculty',
      drawnFrom: editing?.drawnFrom,
      variantOf: editing?.variantOf,
    };
  };

  const save = () => {
    setTried(true);
    if (invalid) return;
    const q = asQuestion();
    if (editing) {
      editInBank(editing.id, { ...q, origin: editing.origin === 'kai' ? 'faculty' : editing.origin });
      onSaved(`${q.id} saved · approved and ready for quizzes`);
    } else {
      addToBank([q]);
      onSaved(`${q.id} added to the ${COURSE.code} bank · approved`);
    }
    onClose();
  };

  const err = (m: string) => tried && m && <span className="body-xs text-danger">{m}</span>;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      width={680}
      title={editing ? `Edit question ${editing.id}` : 'Add question'}
      description={`${COURSE.code} ${COURSE.title} · every question carries its CO and Bloom level`}
      footer={
        <>
          <span className={cx('body-xs text-tertiary', s.footNote)}>Saved to the question bank, so you can reuse it next term. Questions you write are approved.</span>
          <Button onClick={() => setPreview((v) => !v)} icon={preview ? 'edit' : 'eye'}>
            {preview ? 'Back to edit' : 'Preview'}
          </Button>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" icon="check" onClick={save}>
            {editing ? 'Save changes' : 'Add question'}
          </Button>
        </>
      }
    >
      {preview ? (
        <div className={s.stack}>
          <p className="label-md text-primary">{d.text.trim() || 'Your question appears here.'}</p>
          {mcq ? (
            opts.length ? <Options options={opts} answer={Math.max(0, opts.indexOf(d.options[d.correct]?.trim() ?? ''))} /> : <p className="body-sm text-tertiary">No options yet.</p>
          ) : (
            <p className="body-sm text-secondary">
              <span className="label-sm text-primary">Model answer: </span>
              {d.answer.trim() || 'Not written yet'}
            </p>
          )}
          <Tags q={{ co: d.co, bloom: d.bloom, difficulty: d.difficulty, type: d.type, marks: marks || 0 }} />
          <p className="body-xs text-tertiary">
            {unitLabel(d.unit)}
            {d.topic.trim() ? ` · Topic: ${d.topic.trim()}` : ''}
          </p>
        </div>
      ) : (
        <div className={s.stack}>
          <label className={s.field}>
            <span className="caption-overline text-tertiary">Question</span>
            <TextArea
              aria-label="Question"
              rows={3}
              value={d.text}
              placeholder="e.g. A participant recalls 7 digits forward but only 4 while tapping a rhythm. Which working memory component is under load?"
              onChange={(e) => set('text', e.target.value)}
            />
            {err(errors.text)}
          </label>
          {dup && (
            <p className={cx('body-xs', s.dup)}>
              <Icon name="alert" size={14} />
              Looks like {dup.id} ({dup.pct}% word overlap): “{dup.text}”. You can still add it.
            </p>
          )}
          <div className={s.formGrid4}>
            <label className={s.field}>
              <span className="caption-overline text-tertiary">Question type</span>
              <SelectField label="Question type" value={d.type} onChange={(v) => set('type', v as QType)} options={TYPES.map((x) => ({ value: x, label: x === 'MCQ' ? 'Multiple choice' : x }))} />
            </label>
            <label className={s.field}>
              <span className="caption-overline text-tertiary">Marks</span>
              <input className={s.textInput} type="number" min={1} max={20} aria-label="Marks" value={d.marks} onChange={(e) => set('marks', e.target.value)} />
              {err(errors.marks)}
            </label>
            <label className={s.field}>
              <span className="caption-overline text-tertiary">Maps to CO</span>
              <SelectField label="Maps to CO" value={d.co} onChange={(v) => set('co', v as CO)} options={OUTCOMES.map((o) => ({ value: o.id, label: o.id }))} />
            </label>
            <label className={s.field}>
              <span className="caption-overline text-tertiary">Bloom level</span>
              <SelectField label="Bloom level" value={d.bloom} onChange={(v) => set('bloom', v as Bloom)} options={BLOOMS.map((x) => ({ value: x, label: x }))} />
            </label>
          </div>
          <div className={s.formGrid3}>
            <label className={s.field}>
              <span className="caption-overline text-tertiary">Difficulty</span>
              <SelectField label="Difficulty" value={d.difficulty} onChange={(v) => set('difficulty', v as Difficulty)} options={DIFFICULTIES.map((x) => ({ value: x, label: x }))} />
            </label>
            <label className={s.field}>
              <span className="caption-overline text-tertiary">Unit</span>
              <SelectField label="Unit" value={String(d.unit)} onChange={(v) => set('unit', Number(v))} options={UNITS.map((u) => ({ value: String(u.no), label: unitLabel(u.no) }))} />
            </label>
            <label className={s.field}>
              <span className="caption-overline text-tertiary">Topic</span>
              <input className={s.textInput} aria-label="Topic" placeholder="e.g. Encoding" value={d.topic} onChange={(e) => set('topic', e.target.value)} />
            </label>
          </div>
          {mcq ? (
            <fieldset className={s.editOptions}>
              <legend className="caption-overline text-tertiary">Options · choose the correct one</legend>
              {d.options.map((o, i) => (
                <label key={i} className={s.editOption}>
                  <input type="radio" name="qf-correct" checked={d.correct === i} onChange={() => set('correct', i)} aria-label={`Option ${LETTERS[i]} is correct`} />
                  <span className="label-sm text-secondary">{LETTERS[i]}</span>
                  <input
                    className={s.textInput}
                    aria-label={`Option ${LETTERS[i]}`}
                    value={o}
                    onChange={(e) => set('options', d.options.map((x, j) => (j === i ? e.target.value : x)))}
                  />
                </label>
              ))}
              {err(errors.options)}
            </fieldset>
          ) : (
            <label className={s.field}>
              <span className="caption-overline text-tertiary">Model answer</span>
              <TextArea aria-label="Model answer" rows={3} value={d.answer} onChange={(e) => set('answer', e.target.value)} />
              {err(errors.answer)}
            </label>
          )}
          <label className={s.field}>
            <span className="caption-overline text-tertiary">
              Explanation <span className="body-xs text-tertiary">optional</span>
            </span>
            <TextArea aria-label="Explanation" rows={2} value={d.why} placeholder="Why the answer is right. Students see it after the quiz closes." onChange={(e) => set('why', e.target.value)} />
          </label>
        </div>
      )}
    </Dialog>
  );
}

/* ────────────────────────────────────────────────────────────────────────────
 * Import questions (Moodle format): one question per line. Imported questions are yours, so they are approved.
 * ──────────────────────────────────────────────────────────────────────────── */

const FORMAT = 'Question | CO | Bloom | Difficulty | Type | Marks';
const EXAMPLE = 'Define the encoding specificity principle. | CO3 | Remember | Easy | Short answer | 2';

type Parsed = { line: number; q?: BankQuestion; error?: string };

const norm = (v: string) => v.trim().toLowerCase();
function parseLines(text: string): Parsed[] {
  return text
    .split('\n')
    .map((raw, i) => ({ raw: raw.trim(), line: i + 1 }))
    .filter((x) => x.raw)
    .map(({ raw, line }) => {
      const parts = raw.split('|').map((p) => p.trim());
      if (parts.length !== 6) return { line, error: `Line ${line}: needs 6 parts separated by |, found ${parts.length}` };
      const [text, co, bloom, diff, type, marks] = parts;
      const C = OUTCOMES.find((o) => norm(o.id) === norm(co))?.id;
      const B = BLOOMS.find((b) => norm(b) === norm(bloom) || (norm(bloom) === 'analyze' && b === 'Analyse'));
      const D = DIFFICULTIES.find((x) => norm(x) === norm(diff));
      const T = TYPES.find((x) => norm(x) === norm(type) || (norm(type) === 'multiple choice' && x === 'MCQ'));
      const M = Number(marks);
      const bad = [!text && 'question', !C && 'CO', !B && 'Bloom level', !D && 'difficulty', !T && 'type', !(M > 0) && 'marks'].filter(Boolean);
      if (bad.length) return { line, error: `Line ${line}: check the ${bad.join(', ')}` };
      const unit = UNITS.find((u) => u.co === C)?.no ?? 1;
      return {
        line,
        q: {
          id: '',
          text,
          unit,
          co: C!,
          bloom: B!,
          difficulty: D!,
          type: T!,
          marks: M,
          topic: UNITS.find((u) => u.no === unit)?.name ?? 'General',
          status: 'Approved' as const,
          answer: T === 'MCQ' ? 0 : 'Add a model answer before using this in a quiz.',
          why: 'Imported from a Moodle-format list.',
          usedIn: 'Not used yet',
          origin: 'imported' as const,
        },
      };
    });
}

export function MoodleImportDialog({ open, onClose, onImported }: { open: boolean; onClose: () => void; onImported: (message: string) => void }) {
  const [text, setText] = useState('');
  const [tried, setTried] = useState(false);
  useEffect(() => {
    if (open) {
      setText('');
      setTried(false);
    }
  }, [open]);
  const parsed = useMemo(() => parseLines(text), [text]);
  const good = parsed.filter((p) => p.q);
  const bad = parsed.filter((p) => p.error);

  const doImport = () => {
    setTried(true);
    if (!good.length || bad.length) return;
    const items = good.map((p) => ({ ...p.q!, id: newId() }));
    addToBank(items);
    onImported(`${items.length} ${items.length === 1 ? 'question' : 'questions'} imported to ${COURSE.code} · approved`);
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      width={640}
      title="Import questions"
      footer={
        <>
          <span className={cx('body-xs text-tertiary', s.footNote)}>{parsed.length ? `${good.length} ready · ${bad.length} to fix` : 'Paste or type one question per line'}</span>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" icon="upload" disabled={!good.length} onClick={doImport}>
            Import
          </Button>
        </>
      }
    >
      <div className={s.stack}>
        <p className="body-sm text-secondary">
          One question per line: <span className="label-sm text-primary">{FORMAT}</span>. Imported questions are yours, so they are approved.
        </p>
        <TextArea aria-label="Questions to import" rows={8} value={text} placeholder={EXAMPLE} onChange={(e) => setText(e.target.value)} />
        {bad.length > 0 && (
          <ul className={s.errList} aria-live="polite">
            {bad.map((b) => (
              <li key={b.line} className={cx('body-xs', s.dup)}>
                <Icon name="alert" size={14} />
                {b.error}
              </li>
            ))}
          </ul>
        )}
        {tried && !good.length && <p className="body-xs text-danger">Add at least one line in the format above.</p>}
        {good.length > 0 && !bad.length && (
          <p className="body-xs text-tertiary">
            {good.length} ready · {good.map((g) => `${g.q!.co} ${g.q!.type}`).join(' · ')}
          </p>
        )}
      </div>
    </Dialog>
  );
}

/* ────────────────────────────────────────────────────────────────────────────
 * Add to quiz: copy a bank question into a draft or scheduled quiz in PSY-301.
 * ──────────────────────────────────────────────────────────────────────────── */

export function AddToQuizDialog({ question, onClose, onAdded }: { question: BankQuestion | null; onClose: () => void; onAdded: (message: string) => void }) {
  const c = useCourseAssessments(COURSE.id);
  const quizzes = c.items.filter((i): i is Quiz => i.kind === 'quiz');
  const editable = (q: Quiz) => q.status === 'draft' || q.status === 'scheduled';
  const first = quizzes.find(editable)?.id ?? '';
  const [pick, setPick] = useState(first);
  useEffect(() => {
    if (question) setPick(first);
  }, [question, first]);

  if (!question) return null;
  const target = quizzes.find((q) => q.id === pick);
  const already = target?.questions.some((x) => x.text === question.text);
  const approved = question.status === 'Approved';

  const add = () => {
    if (!target || already) return;
    setQuestions(COURSE.id, target.id, (qs) => [
      ...qs,
      {
        id: `bank-${question.id}-${Date.now()}`,
        text: question.text,
        outcome: question.co,
        bloom: question.bloom,
        origin: 'bank',
        status: approved ? 'approved' : 'draft',
        answer: typeof question.answer === 'number' ? (question.options?.[question.answer] ?? '') : question.answer,
        explanation: question.why,
        options: question.options,
        correct: typeof question.answer === 'number' ? question.answer : undefined,
        difficulty: question.difficulty,
        marks: question.marks,
        qtype: question.type,
        verified: approved,
      },
    ]);
    logKaiAction(`Question bank · ${question.id} added to ${target.label}`, `${question.co} · ${question.bloom} · from the bank`);
    onAdded(`${question.id} added to ${target.label} · ${target.topic}`);
    onClose();
  };

  return (
    <Dialog
      open
      onClose={onClose}
      width={560}
      title="Add to quiz"
      description={`${question.id} · ${question.co} · ${question.bloom} · ${question.type} · ${question.marks} ${question.marks === 1 ? 'mark' : 'marks'}`}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" icon="plus" disabled={!target || !editable(target) || already} onClick={add}>
            Add to quiz
          </Button>
        </>
      }
    >
      <div className={s.stack}>
        <p className="label-md text-primary">{question.text}</p>
        {!approved && (
          <p className={cx('body-xs', s.kaiNote)}>
            <Icon name="alert" size={14} />
            This question is not approved yet. It goes in as a draft and the quiz can’t be published until you approve it.
          </p>
        )}
        <fieldset className={s.fieldset}>
          <legend className="caption-overline text-tertiary">Quizzes in {COURSE.code}</legend>
          {quizzes.map((q) => {
            const ok = editable(q);
            return (
              <label key={q.id} className={cx(s.sessionPick, pick === q.id && s.sessionPicked, !ok && s.pickOff)}>
                <input type="radio" name="atq" disabled={!ok} checked={pick === q.id} onChange={() => setPick(q.id)} />
                <span className={s.grow}>
                  <span className="label-md text-primary">
                    {q.label} · {q.topic}
                  </span>
                  <span className="body-xs text-tertiary" style={{ display: 'block' }}>
                    {q.questions.length} questions · {ok ? (q.status === 'draft' ? 'Draft' : 'Scheduled') : 'Already open or closed, so its questions are locked'}
                  </span>
                </span>
                {!ok && <Badge>Locked</Badge>}
              </label>
            );
          })}
        </fieldset>
        {already && <p className="body-xs text-danger">This question is already in {target?.label}.</p>}
      </div>
    </Dialog>
  );
}
