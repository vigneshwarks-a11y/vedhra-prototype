import { useMemo, useState, type ReactNode } from 'react';
import { Link01Icon, RefreshIcon } from '@hugeicons/core-free-icons';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge, Progress, type BadgeTone } from '@/components/primitives';
import { ActionBar, Card } from '@/components/composites';
import { Chip, EmptyState, PageHeader, TextArea, Toast } from '@/components/controls';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { KaiLauncher } from '@/layout/KaiLauncher';
import {
  sampleBlooms,
  sampleCoverageNote,
  sampleDefaults,
  sampleInitialQuestionIds,
  sampleOutcomes,
  sampleQuestionPool,
  sampleQuizMeta,
  sampleSources,
  type Bloom,
  type CO,
  type QuizQuestion,
  type SourceId,
} from '@/data/generateQuiz.sample';
import { cx, GlyphButton, GlyphIconButton, nowHHMM, Spinner } from './ui';
import s from './GenerateQuiz.module.css';

type Settings = { sources: SourceId[]; count: number; blooms: Bloom[]; outcomes: CO[] };
type Q = QuizQuestion & { edited?: boolean };
type Status = { kind: 'draft' } | { kind: 'saved'; at: string } | { kind: 'added'; at: string };

const COUNTS = [5, 10, 15, 20];
const LETTERS = ['A', 'B', 'C', 'D'];
const BUTTON_WIDTH = 196;

const toggleIn = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
const sameSet = <T,>(a: T[], b: T[]) => a.length === b.length && a.every((x) => b.includes(x));
const sameSettings = (a: Settings, b: Settings) =>
  a.count === b.count && sameSet(a.sources, b.sources) && sameSet(a.blooms, b.blooms) && sameSet(a.outcomes, b.outcomes);

const matches = (q: QuizQuestion, st: Settings) => st.sources.includes(q.source) && st.blooms.includes(q.bloom) && st.outcomes.includes(q.co);
const sourceCite = (id: SourceId) => sampleSources.find((x) => x.id === id)?.cite ?? id;

/** 04 Generate Quiz (Figma 13:780) */
export function GenerateQuiz() {
  usePageBreadcrumb(sampleQuizMeta.crumb);

  const [applied, setApplied] = useState<Settings>(sampleDefaults);
  const [pending, setPending] = useState<Settings>(sampleDefaults);
  const [questions, setQuestions] = useState<Q[]>(() =>
    sampleInitialQuestionIds.map((id) => sampleQuestionPool.find((q) => q.id === id)!),
  );
  const [regenerating, setRegenerating] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [status, setStatus] = useState<Status>({ kind: 'draft' });
  const [dirty, setDirty] = useState(true);
  const [toast, setToast] = useState<{ message: string; undo?: () => void } | null>(null);

  const changed = !sameSettings(applied, pending);
  const invalid = !pending.sources.length
    ? 'Pick at least one source'
    : !pending.blooms.length
      ? 'Pick at least one thinking level'
      : !pending.outcomes.length
        ? 'Pick at least one course outcome'
        : null;
  const regenReason = invalid ?? (changed ? null : 'Change a setting to regenerate');

  const markChanged = () => {
    setDirty(true);
    if (status.kind !== 'draft') setStatus({ kind: 'draft' });
  };

  /* ── Regenerate all ── */
  const regenerate = () => {
    const next = pending;
    setRegenerating(true);
    setEditingId(null);
    setTimeout(() => {
      // Keep matching questions first, then spread the rest across the picked thinking levels.
      const keep = questions.filter((q) => matches(q, next));
      const pool = [...keep, ...sampleQuestionPool.filter((q) => matches(q, next) && !keep.some((k) => k.id === q.id))];
      const byBloom = sampleBlooms.filter((b) => next.blooms.includes(b)).map((b) => pool.filter((q) => q.bloom === b));
      const picked: Q[] = [];
      for (let round = 0; picked.length < next.count && byBloom.some((g) => g.length > round); round++) {
        for (const g of byBloom) if (g[round] && picked.length < next.count) picked.push(g[round]);
      }
      setQuestions(picked);
      setApplied(next);
      setRegenerating(false);
      setExpanded(false);
      markChanged();
    }, 1600);
  };

  /* ── Regenerate one ── */
  const regenerateOne = (q: Q) => {
    const unused = sampleQuestionPool.filter((p) => matches(p, applied) && !questions.some((x) => x.id === p.id));
    const pick = unused.find((p) => p.bloom === q.bloom) ?? unused[0];
    if (!pick) {
      setToast({ message: 'No other question matches these settings. Add a source for more variety.' });
      return;
    }
    setBusyId(q.id);
    setTimeout(() => {
      const before = questions;
      setQuestions((qs) => qs.map((x) => (x.id === q.id ? pick : x)));
      setBusyId(null);
      markChanged();
      setToast({ message: 'Question replaced', undo: () => setQuestions(before) });
    }, 900);
  };

  const saveEdit = (updated: Q) => {
    setQuestions((qs) => qs.map((x) => (x.id === updated.id ? { ...updated, edited: true } : x)));
    setEditingId(null);
    markChanged();
  };

  /* ── Coverage ── */
  const coverage = useMemo(
    () =>
      sampleBlooms
        .filter((b) => applied.blooms.includes(b))
        .map((b) => ({ bloom: b, pct: questions.length ? Math.round((questions.filter((q) => q.bloom === b).length / questions.length) * 100) : 0 })),
    [questions, applied.blooms],
  );

  const marks = questions.reduce((sum, q) => sum + q.marks, 0);
  const minutes = Math.round(questions.length * sampleQuizMeta.minutesPerQuestion);
  const visible = expanded ? questions : questions.slice(0, 3);
  const hidden = questions.length - visible.length;

  const badge: { label: string; tone: BadgeTone } =
    status.kind === 'added' ? { label: 'In Assessments', tone: 'success' } : status.kind === 'saved' ? { label: 'Draft saved', tone: 'ai' } : { label: 'Draft', tone: 'ai' };

  const blockReason = regenerating
    ? 'Wait for KAI to finish'
    : editingId
      ? `Finish editing Q${questions.findIndex((q) => q.id === editingId) + 1} first`
      : questions.length === 0
        ? 'Add at least one question'
        : null;

  const save = () => {
    setStatus({ kind: 'saved', at: nowHHMM() });
    setDirty(false);
    setToast({ message: 'Draft saved. Only you can see it.' });
  };
  const add = () => {
    const prev = status;
    setStatus({ kind: 'added', at: nowHHMM() });
    setDirty(false);
    setToast({ message: 'Added to Assessments as unpublished', undo: () => { setStatus(prev); setDirty(true); } });
  };

  let summary: ReactNode;
  if (status.kind === 'added') {
    summary = (
      <>
        <p className="label-md text-primary">Added to Assessments at {status.at} · not published</p>
        <p className="body-xs text-tertiary">Publish it from Assessments when you are ready. Answer key stays private.</p>
      </>
    );
  } else if (blockReason) {
    summary = (
      <>
        <p className="label-md text-primary">Not ready to add yet</p>
        <p className="body-xs text-tertiary">{blockReason}.</p>
      </>
    );
  } else {
    summary = (
      <>
        <p className="label-md text-primary">Ready to add to Assessments</p>
        <p className="body-xs text-tertiary">
          {status.kind === 'saved' ? `Draft saved at ${status.at}. ` : ''}Students see it only after you publish. Answer key stays private.
        </p>
      </>
    );
  }

  return (
    <>
      <PageHeader title={sampleQuizMeta.title} subtitle={`Drafted by KAI from ${applied.sources.length} of your files. Edit anything. Nothing is shared until you add it.`} />

      <div className={s.columns}>
        {/* Settings */}
        <div className={s.left}>
          <Card aria-labelledby="settings-title">
            <h2 id="settings-title" className="heading-sm text-primary">
              Settings
            </h2>
            <Field label="Sources">
              {sampleSources.map((src) => (
                <CheckChip key={src.id} selected={pending.sources.includes(src.id)} onClick={() => setPending((p) => ({ ...p, sources: toggleIn(p.sources, src.id) }))}>
                  {src.label}
                </CheckChip>
              ))}
            </Field>
            <Field label="Questions" single>
              {COUNTS.map((n) => (
                <CheckChip key={n} selected={pending.count === n} onClick={() => setPending((p) => ({ ...p, count: n }))}>
                  {String(n)}
                </CheckChip>
              ))}
            </Field>
            <Field label="Thinking level (Bloom)">
              {sampleBlooms.map((b) => (
                <CheckChip key={b} selected={pending.blooms.includes(b)} onClick={() => setPending((p) => ({ ...p, blooms: toggleIn(p.blooms, b) }))}>
                  {b}
                </CheckChip>
              ))}
            </Field>
            <Field label="Course outcomes">
              {sampleOutcomes.map((o) => (
                <CheckChip key={o.id} selected={pending.outcomes.includes(o.id)} onClick={() => setPending((p) => ({ ...p, outcomes: toggleIn(p.outcomes, o.id) }))}>
                  {o.label}
                </CheckChip>
              ))}
            </Field>
            <div className={s.regen}>
              <GlyphButton glyph={RefreshIcon} className={s.fullWidth} disabled={!!regenReason || regenerating} onClick={regenerate}>
                {regenerating ? 'Regenerating' : 'Regenerate with changes'}
              </GlyphButton>
              {regenerating ? (
                <span className={s.working} role="status">
                  <Spinner />
                  <span className="body-xs text-secondary">
                    KAI is drafting {pending.count} questions from {pending.sources.length} {pending.sources.length === 1 ? 'source' : 'sources'}
                  </span>
                </span>
              ) : (
                regenReason && <span className="body-xs text-tertiary">{regenReason}.</span>
              )}
              {changed && !regenerating && (
                <button type="button" className={cx('label-sm', s.textLink)} onClick={() => setPending(applied)}>
                  Reset changes
                </button>
              )}
            </div>
          </Card>

          <Card aria-labelledby="coverage-title">
            <h2 id="coverage-title" className="heading-sm text-primary">
              Coverage
            </h2>
            <ul className={s.coverage}>
              {coverage.map((c) => (
                <li key={c.bloom} className={s.coverageRow}>
                  <div className={s.coverageLabel}>
                    <span className="body-xs text-primary">{c.bloom}</span>
                    <span className="body-xs text-secondary tabular">{c.pct}%</span>
                  </div>
                  <Progress value={c.pct} label={`${c.bloom} share of questions`} />
                </li>
              ))}
            </ul>
            <p className="body-xs text-tertiary">{sameSettings(applied, sampleDefaults) ? sampleCoverageNote : 'Mix follows the thinking levels you picked. Change them and regenerate to rebalance.'}</p>
          </Card>
        </div>

        {/* Questions */}
        <div className={s.right}>
          <div className={s.qHead}>
            <p className="label-md text-primary tabular">
              {questions.length} questions · {marks} marks · about {minutes} minutes
            </p>
            <Badge tone={badge.tone}>{badge.label}</Badge>
          </div>

          {regenerating ? (
            <Card className={s.regenCard}>
              <div className={s.working} role="status">
                <Spinner />
                <span className="body-sm text-secondary">Reading {pending.sources.map(sourceCite).join(', ')} and mapping questions to {pending.outcomes.join(', ')}</span>
              </div>
            </Card>
          ) : questions.length === 0 ? (
            <Card>
              <EmptyState icon="exam" title="No questions match these settings" body="Add a source, a thinking level or a course outcome, then regenerate." />
            </Card>
          ) : (
            <>
              {questions.length < applied.count && (
                <div className={s.shortNote}>
                  <Icon name="sparkles" size={14} />
                  <span className="body-sm text-primary">
                    Only {questions.length} of {applied.count} questions match these settings. Add a source or a thinking level for more.
                  </span>
                </div>
              )}
              {visible.map((q, i) =>
                editingId === q.id ? (
                  <QuestionEditor key={q.id} index={i} q={q} onCancel={() => setEditingId(null)} onSave={saveEdit} />
                ) : (
                  <QuestionCard
                    key={q.id}
                    index={i}
                    q={q}
                    busy={busyId === q.id}
                    onEdit={() => setEditingId(q.id)}
                    onRegenerate={() => regenerateOne(q)}
                    disabled={!!busyId || !!editingId}
                  />
                ),
              )}
              {questions.length > 3 && (
                <button type="button" className={cx('body-xs', s.more)} aria-expanded={expanded} onClick={() => setExpanded((e) => !e)}>
                  {expanded ? 'Show fewer questions' : `${hidden} more ${hidden === 1 ? 'question' : 'questions'}`}
                </button>
              )}
            </>
          )}
        </div>
      </div>

      <ActionBar label="Quiz actions" summary={<div className={s.summary}>{summary}</div>}>
        <div className={s.actions}>
          <Button width={BUTTON_WIDTH} icon={null} disabled={!!blockReason || !dirty} onClick={save}>
            {status.kind === 'saved' && !dirty ? 'Draft saved' : 'Save draft'}
          </Button>
          <Button variant="primary" icon="check" width={BUTTON_WIDTH} disabled={!!blockReason || status.kind === 'added'} onClick={add}>
            {status.kind === 'added' ? 'Added' : 'Add to Assessments'}
          </Button>
        </div>
      </ActionBar>
      {/* Keeps the floating Ask KAI pill from covering the action bar when scrolled to the end. */}
      <div className={s.launcherSpace} aria-hidden="true" />

      {toast && (
        <Toast
          message={toast.message}
          action={toast.undo ? { label: 'Undo', onClick: () => { toast.undo?.(); setToast(null); } } : undefined}
          onClose={() => setToast(null)}
        />
      )}
      <KaiLauncher />
    </>
  );
}

function Field({ label, children, single }: { label: string; children: ReactNode; single?: boolean }) {
  return (
    <div className={s.field} role="group" aria-label={single ? `${label} (pick one)` : label}>
      <span className="body-xs text-secondary">{label}</span>
      <div className={s.chips}>{children}</div>
    </div>
  );
}

function CheckChip({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: string }) {
  return (
    <Chip selected={selected} onClick={onClick}>
      <span className={s.chipInner}>
        {selected && <Icon name="check" size={12} />}
        {children}
      </span>
    </Chip>
  );
}

function QuestionCard({
  q,
  index,
  busy,
  disabled,
  onEdit,
  onRegenerate,
}: {
  q: Q;
  index: number;
  busy: boolean;
  disabled: boolean;
  onEdit: () => void;
  onRegenerate: () => void;
}) {
  return (
    <Card as="article" className={cx(s.question, busy && s.questionBusy)} aria-label={`Question ${index + 1}`} aria-busy={busy}>
      <div className={s.questionTop}>
        <span className="label-md text-primary">Q{index + 1}</span>
        <Badge>{q.bloom}</Badge>
        <Badge tone="info">{q.co}</Badge>
        <span className={s.spacer} />
        <span className="body-xs text-tertiary tabular">{q.marks} {q.marks === 1 ? 'mark' : 'marks'}</span>
        <GlyphIconButton glyph="edit" aria-label={`Edit question ${index + 1}`} disabled={disabled} onClick={onEdit} />
        <GlyphIconButton glyph={RefreshIcon} aria-label={`Regenerate question ${index + 1}`} disabled={disabled} onClick={onRegenerate} />
      </div>
      {busy ? (
        <div className={s.working} role="status">
          <Spinner />
          <span className="body-sm text-secondary">
            Drafting another {q.bloom.toLowerCase()} question for {q.co}
          </span>
        </div>
      ) : (
        <>
          <p className="body-md text-primary">{q.stem}</p>
          <ol className={s.options}>
            {q.options.map((o, i) => (
              <li key={i} className={cx(s.option, i === q.answer && s.optionAnswer)}>
                <span className={cx('label-sm', s.letter)}>{LETTERS[i]}</span>
                <span className="body-sm text-primary">{o}</span>
                {i === q.answer && <span className={cx('label-sm', s.answerLabel)}>Answer</span>}
              </li>
            ))}
          </ol>
          <p className={s.grounded}>
            <Icon name={Link01Icon} size={12} />
            <span className="body-xs">
              Grounded in {sourceCite(q.source)} · {q.location}
              {q.edited ? ' · edited by you' : ''}
            </span>
          </p>
        </>
      )}
    </Card>
  );
}

function QuestionEditor({ q, index, onSave, onCancel }: { q: Q; index: number; onSave: (q: Q) => void; onCancel: () => void }) {
  const [stem, setStem] = useState(q.stem);
  const [options, setOptions] = useState<string[]>([...q.options]);
  const [answer, setAnswer] = useState<number>(q.answer);
  const empty = !stem.trim() || options.some((o) => !o.trim());

  return (
    <Card as="article" className={cx(s.question, s.questionEditing)} aria-label={`Editing question ${index + 1}`}>
      <div className={s.questionTop}>
        <span className="label-md text-primary">Q{index + 1}</span>
        <Badge>{q.bloom}</Badge>
        <Badge tone="info">{q.co}</Badge>
        <span className={s.spacer} />
        <span className="body-xs text-tertiary">Editing</span>
      </div>
      <TextArea aria-label="Question" rows={2} value={stem} onChange={(e) => setStem(e.target.value)} />
      <div className={s.options} role="radiogroup" aria-label="Correct answer">
        {options.map((o, i) => (
          <div key={i} className={cx(s.option, s.optionEdit, i === answer && s.optionAnswer)}>
            <input
              type="radio"
              name={`answer-${q.id}`}
              className={s.radio}
              checked={i === answer}
              onChange={() => setAnswer(i)}
              aria-label={`Mark option ${LETTERS[i]} as the answer`}
            />
            <span className={cx('label-sm', s.letter)}>{LETTERS[i]}</span>
            <input
              className={cx('body-sm', s.optionInput)}
              aria-label={`Option ${LETTERS[i]}`}
              value={o}
              onChange={(e) => setOptions((os) => os.map((x, j) => (j === i ? e.target.value : x)))}
            />
            {i === answer && <span className={cx('label-sm', s.answerLabel)}>Answer</span>}
          </div>
        ))}
      </div>
      <div className={s.editActions}>
        {empty && <span className="body-xs text-tertiary">Fill in the question and all 4 options to save.</span>}
        <Button size="sm" icon={null} onClick={onCancel}>
          Cancel
        </Button>
        <Button
          size="sm"
          icon="check"
          disabled={empty}
          onClick={() => onSave({ ...q, stem: stem.trim(), options: options.map((o) => o.trim()) as Q['options'], answer: answer as Q['answer'] })}
        >
          Save question
        </Button>
      </div>
    </Card>
  );
}
