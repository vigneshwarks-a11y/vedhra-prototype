import { Fragment, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { MicButton } from '@/components/kai/MicButton';
import { AttachButton, withAttachments, type Attachment } from '@/components/kai/AttachButton';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { BackLink, TextArea } from '@/components/controls';
import { Chip, cx as gcx, Dots, DraftsMenu, guideStyles as g, StepRail, type RailStep } from '@/components/kai/guide/GuidePieces';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { useKaiLauncher } from '@/layout/KaiContext';
import { logKaiAction } from '@/layout/askKai/kaiStatus';
import { COURSE, OUTCOMES, UNITS, type BankQuestion, type CO, type GenDraft, type QType } from '@/data/questionBank.sample';
import { genReserves, genSets, variantScenes } from '@/data/questionBankGen.sample';
import { addToBank, answerCheck, draftStatus, nearDuplicate, newId, useBank } from './qbStore';
import { LETTERS, Options, Tags, cx } from './parts';
import { coverageOf } from './qbAgent';
import s from './QuestionBank.module.css';
import q from './qbGuide.module.css';

/*
 * Question bank KAI chats (faculty), on the same layout as Study planning / Lesson planning with KAI:
 * back link, title “… with KAI”, sources, unfinished drafts ▾ · feed of KAI bubbles with one question at a time
 * (2-column cards, ✦ KAI suggested pre-ticked, dark Continue) · composer under the feed · right rail stepper with
 * “✦ Add … to bank” and Save as draft. The review list of drafts sits in the feed. Nothing reaches the bank until
 * the faculty adds it; added questions are drafts until approved.
 */

type Opt = { value: string; label: string; hint?: string; kai?: string | boolean };
type Ask = { id: string; label: string; ask: string; options: Opt[]; multi?: boolean; suggest?: string[] };
type Answers = Record<string, string[]>;
type Card = { key: string; d: GenDraft; keep: boolean; editing: boolean; regen?: boolean; regenerated?: boolean; dup?: { id: string; pct: number } | null };
type Phase = 'chat' | 'working' | 'review' | 'added';

const BANK = '/question-bank/psy-301';
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;
const norm = (t: string) => t.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const stamp = () => {
  const d = new Date();
  return `${d.getDate()} ${d.toLocaleString('en-GB', { month: 'short' })}, ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

/* ── Unfinished drafts (kept for this session) ── */
type QbDraft = { id: string; flow: 'generate' | 'variants'; title: string; meta: string; answers: Answers; cards: Card[] | null; search: string };
let drafts: QbDraft[] = [];
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
function useDrafts(flow: QbDraft['flow']) {
  const all = useSyncExternalStore(
    (f) => (subs.add(f), () => subs.delete(f)),
    () => drafts,
  );
  return all.filter((d) => d.flow === flow);
}
function saveDraft(d: QbDraft) {
  drafts = [d, ...drafts.filter((x) => x.id !== d.id)];
  emit();
}
function dropDraft(id: string | null) {
  if (!id) return;
  drafts = drafts.filter((x) => x.id !== id);
  emit();
}

/* ── The conversation: one question at a time ── */
function useChat(asks: Ask[], initial: Answers = {}) {
  const [answers, setAnswers] = useState<Answers>(initial);
  const firstOpen = () => {
    const i = asks.findIndex((x) => !initial[x.id]);
    return i === -1 ? asks.length : i;
  };
  const [at, setAt] = useState(firstOpen);
  const [pending, setPending] = useState<string[]>([]);
  const [seeded, setSeeded] = useState<string | null>(null);
  const [thinking, setThinking] = useState(false);
  const [said, setSaid] = useState<{ me: string; kai: ReactNode }[]>([]);
  const t = useRef<number>();
  const cur = asks[at];
  const done = at >= asks.length;
  if (cur?.multi && cur.suggest && seeded !== cur.id && !answers[cur.id]) {
    setSeeded(cur.id);
    setPending(cur.suggest);
  }
  const labelOf = (a: Ask, v: string[]) => v.map((x) => a.options.find((o) => o.value === x)?.label ?? x).join(', ');
  const think = (fn: () => void) => {
    setThinking(true);
    window.clearTimeout(t.current);
    t.current = window.setTimeout(() => (setThinking(false), fn()), typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 100 : 650);
  };
  const answer = (vals: string[]) => {
    if (!cur || !vals.length) return;
    const next = { ...answers, [cur.id]: vals };
    setAnswers(next);
    setPending([]);
    setSaid([]);
    const n = asks.findIndex((x, i) => i > at && !next[x.id]);
    setAt(-1);
    think(() => setAt(n === -1 ? asks.length : n));
  };
  const change = (id: string) => {
    setPending(answers[id] ?? []);
    setSeeded(id);
    setSaid([]);
    setAt(asks.findIndex((x) => x.id === id));
  };
  const type = (text: string) => {
    if (!cur) return;
    const tt = norm(text);
    const reply = (kai: ReactNode) => setSaid((x) => [...x, { me: text, kai }]);
    if (/(your|kai) (pick|choice|suggestion)|you (pick|choose|decide)|^(ok|yes|continue|done)$/.test(tt) && (cur.multi ? pending.length : cur.suggest)) return answer(cur.multi ? pending : cur.suggest!);
    const hits = cur.options.filter((o) => {
      const l = norm(o.label);
      return tt === l || norm(o.value) === tt || l.includes(tt) || (tt.length > 2 && tt.includes(l));
    });
    if (!hits.length) return reply(`I couldn’t match “${text}” to an option. Pick one above, or type part of an option’s name.`);
    if (cur.multi) {
      setPending(hits.map((h) => h.value));
      return reply(`Ticked ${hits.map((h) => h.label).join(', ')}. Choose Continue when it looks right.`);
    }
    answer([hits[0].value]);
  };
  const reset = () => (setAnswers({}), setAt(0), setPending([]), setSaid([]), setSeeded(null));

  const feed = (live: boolean) => (
    <>
      {asks.map((a, i) =>
        answers[a.id] && i !== at ? (
          <Fragment key={a.id}>
            <KaiBubble>
              <p className={gcx('body-md text-primary', g.text)} style={{ fontWeight: 600 }}>{a.ask}</p>
            </KaiBubble>
            <YouBubble onChange={live && !thinking ? () => change(a.id) : undefined}>{labelOf(a, answers[a.id])}</YouBubble>
          </Fragment>
        ) : null,
      )}
      {cur && at >= 0 && live && (
        <KaiBubble wide>
          <p className={gcx('body-md text-primary', g.text)} style={{ fontWeight: 600 }}>{cur.ask}</p>
          <div className={g.controls}>
            <div className={q.grid2} role="group" aria-label={cur.label}>
              {cur.options.map((o) => (
                <Chip
                  key={o.value}
                  toggle={cur.multi}
                  on={cur.multi ? pending.includes(o.value) : undefined}
                  suggested={!!o.kai}
                  label={o.label}
                  reason={typeof o.kai === 'string' ? `${o.hint ? `${o.hint} · ` : ''}${o.kai}` : o.hint}
                  onClick={() => (cur.multi ? setPending((p) => (p.includes(o.value) ? p.filter((x) => x !== o.value) : [...p, o.value])) : answer([o.value]))}
                />
              ))}
            </div>
            {cur.multi && (
              <div className={g.actions}>
                <Button size="sm" variant="primary" disabled={!pending.length} onClick={() => answer(pending)}>
                  Continue
                </Button>
              </div>
            )}
          </div>
        </KaiBubble>
      )}
      {said.map((m, i) => (
        <Fragment key={i}>
          <YouBubble>{m.me}</YouBubble>
          <KaiBubble>
            <p className={gcx('body-md text-primary', g.text)}>{m.kai}</p>
          </KaiBubble>
        </Fragment>
      ))}
      {thinking && <Thinking />}
    </>
  );
  return { answers, at, done, cur, thinking, feed, type, labelOf, reset, setSaid };
}

function KaiBubble({ children, wide }: { children: ReactNode; wide?: boolean }) {
  return (
    <div className={gcx(g.msg, g.kai)}>
      <span className={g.avatar} aria-hidden="true">
        <Icon name="sparkles" size={16} />
      </span>
      <div className={gcx(g.bubble, wide && g.bubbleWide)}>
        <span className="visually-hidden">KAI: </span>
        {children}
      </div>
    </div>
  );
}
function YouBubble({ children, onChange }: { children: ReactNode; onChange?: () => void }) {
  return (
    <div className={gcx(g.msg, g.you)}>
      <p className={gcx('body-md', g.youBubble)}>
        <span className="visually-hidden">You: </span>
        {children}
      </p>
      {onChange && (
        <button type="button" className={gcx('label-md', g.linkBtn)} onClick={onChange} aria-label="Change this answer">
          Change
        </button>
      )}
    </div>
  );
}
function Thinking({ label = 'KAI is thinking…' }: { label?: string }) {
  return (
    <div className={gcx(g.msg, g.kai)} role="status">
      <span className={g.avatar} aria-hidden="true">
        <Icon name="sparkles" size={16} />
      </span>
      <div className={gcx(g.bubble, g.thinking)}>
        <Dots />
        <span className="body-sm text-secondary">{label}</span>
      </div>
    </div>
  );
}

/** KAI's work, ticking off one line at a time, then onDone. */
function Working({ title, steps, onDone }: { title: string; steps: string[]; onDone: () => void }) {
  const [n, setN] = useState(0);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    const reduce = typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const timers: number[] = [];
    steps.forEach((_, i) => timers.push(window.setTimeout(() => setN(i + 1), (reduce ? 80 : 650) * (i + 1))));
    timers.push(window.setTimeout(() => done.current(), (reduce ? 80 : 650) * (steps.length + 1)));
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [steps.length]);
  return (
    <KaiBubble wide>
      <p className={gcx('body-md text-primary', g.text)}>{title}</p>
      <ul className="body-sm text-primary" aria-live="polite">
        {steps.map((st, i) => (
          <li key={st} className={i < n ? 'text-primary' : 'text-tertiary'}>
            {i < n ? '✓' : '·'} {st}
          </li>
        ))}
      </ul>
    </KaiBubble>
  );
}

/** Header, feed + composer, and the rail. */
function GuideShell({
  title,
  subtitle,
  draftRows,
  onContinueDraft,
  feed,
  composer,
  steps,
  current,
  primary,
  onSave,
  canSave,
  saved,
}: {
  title: string;
  subtitle: string;
  draftRows: QbDraft[];
  onContinueDraft: (d: QbDraft) => void;
  feed: ReactNode;
  composer: { placeholder: string; onSend: (t: string) => void; disabled?: boolean };
  steps: RailStep[];
  current: string;
  primary: { label: string; onClick: () => void; disabled?: boolean; ready?: boolean; done?: boolean };
  onSave: () => void;
  canSave: boolean;
  saved: string;
}) {
  const [text, setText] = useState('');
  const [files, setFiles] = useState<Attachment[]>([]);
  return (
    <div className={g.page}>
      <BackLink to={BANK}>PSY-301 question bank</BackLink>
      <div className={g.head}>
        <span className={g.runAvatar} aria-hidden="true">
          <Icon name="sparkles" size={20} />
        </span>
        <div className={g.headText}>
          <h1 className="heading-md text-primary">{title}</h1>
          <p className="body-sm text-secondary">{subtitle}</p>
        </div>
        <div className={g.meta}>
          {draftRows.length > 0 && (
            <DraftsMenu
              intro="Question sets you started that are not in the bank yet."
              rows={draftRows.map((d) => ({ id: d.id, title: d.title, meta: d.meta, ready: !!d.cards }))}
              onContinue={(id) => {
                const d = draftRows.find((x) => x.id === id);
                if (d) onContinueDraft(d);
              }}
            />
          )}
        </div>
      </div>
      <div className={g.layout}>
        <div className={g.main}>
          <div className={g.feed} role="log" aria-live="polite" aria-label="Conversation with KAI">
            {feed}
          </div>
          <form
            className={g.composer}
            onSubmit={(e) => {
              e.preventDefault();
              const v = withAttachments(text, files);
              if (!v || composer.disabled) return;
              setText('');
              setFiles([]);
              composer.onSend(v);
            }}
          >
            <span className={g.composerIcon} aria-hidden="true"><Icon name="sparkles" size={16} /></span>
            <textarea
              className={gcx('body-md', g.composerBox)}
              rows={1}
              value={text}
              aria-label="Message KAI"
              disabled={composer.disabled}
              placeholder={composer.placeholder}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  e.currentTarget.form?.requestSubmit();
                }
              }}
            />
            <AttachButton files={files} onChange={setFiles} disabled={composer.disabled} />
            <MicButton value={text} onChange={setText} disabled={composer.disabled} />
            <button type="submit" className={g.send} aria-label="Send" disabled={(!text.trim() && !files.length) || composer.disabled}>
              <Icon name="send" size={16} />
            </button>
          </form>
        </div>
        <StepRail steps={steps} current={current} clickable={() => false} onPick={() => undefined}>
          {primary.done ? (
            <Button variant="primary" className={g.full} to={BANK}>
              {primary.label}
            </Button>
          ) : (
            <button type="button" className={gcx('label-md', g.create, primary.ready && g.createReady)} disabled={primary.disabled} onClick={primary.onClick}>
              <Icon name="sparkles" size={16} />
              {primary.label}
            </button>
          )}
          {!primary.done && (
            <Button className={g.full} disabled={!canSave} onClick={onSave}>
              Save as draft
            </Button>
          )}
          {saved && (
            <p className={gcx('body-xs text-secondary', g.saveState)} role="status">
              {saved}
            </p>
          )}
        </StepRail>
      </div>
    </div>
  );
}

/** Review summary + bulk actions, in the feed above the list. */
function ReviewBar({ cards, onKeepAll, onAdd }: { cards: Card[]; onKeepAll: () => void; onAdd: () => void }) {
  const kept = cards.filter((c) => c.keep).length;
  const marks = cards.filter((c) => c.keep).reduce((a, c) => a + c.d.marks, 0);
  return (
    <div className={q.bar}>
      <div>
        <p className="label-md text-primary">
          {kept} of {cards.length} kept · {marks} marks
        </p>
        <p className="body-xs text-secondary">Added as drafts with a KAI tag. They stay out of quizzes until you approve each one.</p>
      </div>
      <Button size="sm" icon="check" disabled={kept === cards.length} onClick={onKeepAll}>
        Keep all
      </Button>
      <Button size="sm" variant="primary" icon="plus" disabled={!kept} onClick={onAdd}>
        Add {kept} to bank
      </Button>
    </div>
  );
}

/** The full-page review list: tick to keep, Edit, Regenerate this one, Remove. */
function ReviewList({ cards, setCards, onRegen, disabled }: { cards: Card[]; setCards: (fn: (c: Card[]) => Card[]) => void; onRegen: (c: Card) => void; disabled?: boolean }) {
  const up = (key: string, patch: Partial<Card>) => setCards((all) => all.map((x) => (x.key === key ? { ...x, ...patch } : x)));
  const upD = (key: string, patch: Partial<GenDraft>) => setCards((all) => all.map((x) => (x.key === key ? { ...x, d: { ...x.d, ...patch } } : x)));
  return (
    <ol className={s.cards}>
      {cards.map((r, i) => (
        <li key={r.key} className={cx(s.qCard, !r.keep && s.qCardOff)}>
          <div className={s.qHead}>
            <Checkbox aria-label={`Keep question ${i + 1}`} checked={r.keep} onChange={(e) => up(r.key, { keep: e.target.checked })} />
            {r.editing ? (
              <TextArea aria-label={`Question ${i + 1} text`} rows={2} className={s.grow} value={r.d.text} onChange={(e) => upD(r.key, { text: e.target.value })} />
            ) : (
              <p className="label-md text-primary">
                {i + 1}. {r.d.text}
              </p>
            )}
          </div>
          {r.regen ? (
            <p className="body-sm text-ai" role="status">
              <Icon name="sparkles" size={14} /> KAI is redrafting this one…
            </p>
          ) : (
            <>
              {r.d.options &&
                (r.editing ? (
                  <fieldset className={s.editOptions}>
                    <legend className="label-sm text-secondary">Options · pick the correct answer</legend>
                    {r.d.options.map((o, k) => (
                      <div key={k} className={s.editOption}>
                        <input type="radio" name={`ans-${r.key}`} checked={r.d.answer === k} aria-label={`Option ${LETTERS[k]} is correct`} onChange={() => upD(r.key, { answer: k })} />
                        <span className="label-sm text-tertiary">{LETTERS[k]}</span>
                        <input className={cx('body-sm', s.textInput)} value={o} aria-label={`Option ${LETTERS[k]}`} onChange={(e) => upD(r.key, { options: r.d.options!.map((x, j) => (j === k ? e.target.value : x)) })} />
                      </div>
                    ))}
                  </fieldset>
                ) : (
                  <Options options={r.d.options} answer={r.d.answer} />
                ))}
              {!r.d.options &&
                (r.editing ? (
                  <TextArea aria-label={`Question ${i + 1} model answer`} rows={3} value={String(r.d.answer)} onChange={(e) => upD(r.key, { answer: e.target.value })} />
                ) : (
                  <p className="body-sm text-secondary">
                    <span className="label-sm text-primary">Model answer: </span>
                    {String(r.d.answer)}
                  </p>
                ))}
              <p className="body-sm text-secondary">
                <span className="label-sm text-primary">Why: </span>
                {r.d.why}
              </p>
              <Tags q={r.d} />
              <p className="body-xs text-link">Drawn from {r.d.drawnFrom}</p>
              <p className={cx('body-xs', answerCheck(r.d.type).ok ? 'text-success' : 'text-warning')}>
                {answerCheck(r.d.type).text}
                {r.regenerated ? ' · regenerated by KAI' : ''}
              </p>
              {r.dup && (
                <p className={cx('body-xs', s.dup)} role="note">
                  <Icon name="alert" size={14} /> Possible duplicate ({r.dup.pct}% overlap) of {r.dup.id}. Unticked; tick it to keep anyway.
                </p>
              )}
            </>
          )}
          <div className={s.row}>
            <Button size="sm" icon={r.editing ? 'check' : 'edit'} disabled={disabled || r.regen} onClick={() => up(r.key, { editing: !r.editing })}>
              {r.editing ? 'Done editing' : 'Edit'}
            </Button>
            <Button size="sm" variant="ai" icon="refresh" disabled={disabled || r.regen} onClick={() => onRegen(r)}>
              Regenerate this one
            </Button>
            <Button size="sm" icon="close" disabled={disabled} onClick={() => setCards((all) => all.filter((x) => x.key !== r.key))}>
              Remove
            </Button>
          </div>
        </li>
      ))}
    </ol>
  );
}

/** Regenerate one card: KAI thinks for a moment, then swaps in a new draft. */
function useRegen(setCards: (fn: (c: Card[]) => Card[]) => void, make: (c: Card) => GenDraft) {
  const timers = useRef<number[]>([]);
  return (c: Card) => {
    setCards((all) => all.map((x) => (x.key === c.key ? { ...x, regen: true, editing: false } : x)));
    timers.current.push(
      window.setTimeout(() => {
        const d = make(c);
        setCards((all) => all.map((x) => (x.key === c.key ? { ...x, d, regen: false, regenerated: true, keep: true } : x)));
      }, 900),
    );
  };
}

/* ════════════ Generate questions with KAI · /question-bank/generate?co=CO5 ════════════ */

const TYPE_OPTS: QType[] = ['MCQ', 'Short answer', 'Descriptive'];
const MIXES = [
  { value: 'balanced', label: 'Balanced', hint: 'Easy, medium and hard, mostly medium' },
  { value: 'easier', label: 'Mostly easy', hint: 'For practice quizzes' },
  { value: 'harder', label: 'Mostly hard', hint: 'For the end-semester paper' },
];

export function QbGeneratePage() {
  const [params] = useSearchParams();
  const key = `${params.get('co') ?? ''}|${params.get('draft') ?? ''}`;
  return <GenerateChat key={key} />;
}

function GenerateChat() {
  usePageBreadcrumb('Question Bank / Generate questions with KAI');
  useKaiLauncher({ context: 'About generating questions', suggestions: ['Which course outcomes need more questions?', 'What makes a good distractor?'], offset: 72 });
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const bank = useBank();
  const cov = coverageOf(bank);
  const myDrafts = useDrafts('generate');
  const resumed = myDrafts.find((d) => d.id === params.get('draft')) ?? null;
  const preset = (OUTCOMES.find((o) => o.id === params.get('co'))?.id ?? null) as CO | null;
  const [phase, setPhase] = useState<Phase>(resumed?.cards ? 'review' : 'chat');
  const [cards, setCards] = useState<Card[]>(resumed?.cards ?? []);
  const [added, setAdded] = useState<string[]>([]);
  const [draftId, setDraftId] = useState<string | null>(resumed?.id ?? null);
  const [saved, setSaved] = useState('');
  const used = useRef(new Set<string>(resumed?.cards?.map((c) => c.d.text) ?? []));

  const asks: Ask[] = useMemo(
    () => [
      ...(preset
        ? []
        : [
            {
              id: 'co',
              label: 'Course outcome',
              ask: 'Which course outcome should the questions cover? I suggest the one furthest short of its Internal 2 target.',
              options: cov.rows.map((r) => ({ value: r.id, label: `${r.id} · ${r.count} of ${r.target}`, hint: r.label, kai: r.id === cov.weakest.id ? 'Furthest short of target' : undefined })),
              suggest: [cov.weakest.id],
            } as Ask,
          ]),
      {
        id: 'types',
        label: 'Question types',
        ask: 'Which question types should the set have? Pick one or more.',
        options: TYPE_OPTS.map((t) => ({ value: t, label: t, hint: t === 'MCQ' ? '1 mark each' : t === 'Short answer' ? '3 marks each' : '5 marks each' })),
        multi: true,
      },
      { id: 'mix', label: 'Difficulty', ask: 'What difficulty mix do you want?', options: MIXES.map((m) => ({ ...m, kai: m.value === 'balanced' ? 'Matches the Internal 2 blueprint' : undefined })), suggest: ['balanced'] },
      {
        id: 'n',
        label: 'How many',
        ask: 'How many questions should I draft?',
        options: ['10', '15', '20'].map((n) => ({ value: n, label: `${n} questions`, kai: n === '15' ? 'Fills the gap, with spares to drop' : undefined })),
        suggest: ['15'],
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [preset],
  );
  const chat = useChat(asks, resumed?.answers);
  const co: CO = preset ?? (chat.answers.co?.[0] as CO) ?? cov.weakest.id;
  const types = (chat.answers.types ?? TYPE_OPTS) as QType[];
  const mix = chat.answers.mix?.[0] ?? 'balanced';
  const n = Number(chat.answers.n?.[0] ?? 15);
  const outcome = OUTCOMES.find((o) => o.id === co)!;
  const units = UNITS.filter((u) => u.co === co || (co === 'CO5' && u.no === 5));

  const build = () => {
    const pool = genSets[co].filter((d) => types.includes(d.type));
    const rank = (d: GenDraft) => (mix === 'easier' ? ['Easy', 'Medium', 'Hard'] : mix === 'harder' ? ['Hard', 'Medium', 'Easy'] : ['Medium', 'Easy', 'Hard']).indexOf(d.difficulty);
    const sorted = mix === 'balanced' ? pool : [...pool].sort((a, b) => rank(a) - rank(b));
    const extra = genReserves[co].filter((d) => types.includes(d.type));
    const pick = [...sorted, ...extra].slice(0, n);
    const order = (d: GenDraft) => TYPE_OPTS.indexOf(d.type as QType);
    used.current = new Set(pick.map((d) => d.text));
    setCards(
      [...pick]
        .sort((a, b) => order(a) - order(b))
        .map((d, i) => {
          const dup = nearDuplicate(d.text, bank);
          return { key: `g${i}-${Date.now()}`, d, keep: !dup, editing: false, dup: dup ? { id: dup.id, pct: dup.pct } : null };
        }),
    );
  };
  const regen = useRegen(setCards, (c) => {
    const all = [...genSets[co], ...genReserves[co]];
    const next = all.find((d) => d.type === c.d.type && !used.current.has(d.text)) ?? all.find((d) => !used.current.has(d.text));
    if (next) {
      used.current.add(next.text);
      return next;
    }
    return { ...c.d, text: `${variantScenes[Math.floor(Math.random() * variantScenes.length)]}. ${c.d.text}` };
  });
  const ready = chat.done;
  const create = () => {
    if (!ready || phase !== 'chat') return;
    build();
    setPhase('working');
  };
  if (chat.done && phase === 'chat' && !resumed) {
    // Every answer is in: KAI writes the set straight away
    create();
  }
  const add = () => {
    const kept = cards.filter((c) => c.keep);
    if (!kept.length) return;
    const items: BankQuestion[] = kept.map((c) => ({ ...c.d, id: newId(), status: draftStatus(c.d.type), usedIn: 'Not used yet', origin: 'kai' }));
    addToBank(items);
    logKaiAction(`Question bank · generated ${items.length} ${co} questions`, `Generate with KAI · ${types.join(', ')} · ${mix}`);
    dropDraft(draftId);
    setAdded(items.map((i) => i.id));
    setPhase('added');
  };
  const save = () => {
    const id = draftId ?? `qg${Date.now().toString(36)}`;
    saveDraft({ id, flow: 'generate', title: `${co} questions${chat.answers.n || preset ? ` · ${n}` : ''}`, meta: `${phase === 'review' ? 'Drafts written, not added yet' : 'Answers saved, not drafted yet'} · ${stamp()}`, answers: chat.answers, cards: phase === 'review' ? cards : null, search: preset ? `?co=${preset}` : '' });
    setDraftId(id);
    setSaved('Saved. Continue any time from “Your unfinished plans”.');
  };

  const answered = (k: string) => !!chat.answers[k] || (k === 'co' && !!preset);
  const steps: RailStep[] = [
    { key: 'co', label: 'Course outcome', value: answered('co') ? co : '', filled: answered('co') },
    { key: 'types', label: 'Question types', value: answered('types') ? types.join(', ') : '', filled: answered('types') },
    { key: 'mix', label: 'Difficulty', value: answered('mix') ? MIXES.find((m) => m.value === mix)!.label : '', filled: answered('mix') },
    { key: 'n', label: 'How many', value: answered('n') ? String(n) : '', filled: answered('n') },
    { key: 'build', label: 'KAI writes them', later: true, value: phase === 'review' || phase === 'added' ? `${cards.length} drafts` : '', filled: phase === 'review' || phase === 'added' },
    { key: 'review', label: 'Review', later: true, value: phase === 'added' ? 'Checked by you' : '', filled: phase === 'added' },
    { key: 'add', label: 'Add to bank', later: true, value: phase === 'added' ? `${added.length} added` : '', filled: phase === 'added' },
  ];
  const current = phase === 'chat' ? (chat.cur?.id ?? (preset ? 'types' : 'co')) : phase === 'working' ? 'build' : phase === 'review' ? 'review' : 'add';
  const kept = cards.filter((c) => c.keep).length;

  const feed = (
    <>
      <KaiBubble>
        <p className={gcx('body-md text-primary', g.text)}>
          {resumed ? `Welcome back to your ${co} set. ` : ''}Let’s draft new questions for {COURSE.code} {COURSE.title}
          {preset ? ` for ${preset}` : ''}. I pulled your bank, course outcomes and published sessions:
        </p>
        <ul className={gcx("body-sm text-primary", q.list)}>
          <li>
            {bank.length} questions in the bank · {bank.filter((x) => x.status === 'Approved').length} approved
          </li>
          <li>{preset ? `${preset}: ${cov.of(preset).count} of ${cov.of(preset).target} for Internal 2 · ${outcome.label}` : `${cov.weakest.id} is furthest short: ${cov.weakest.count} of ${cov.weakest.target}`}</li>
          <li>
            {UNITS.reduce((a, u) => a + u.sessions.length, 0)} published sessions across {UNITS.length} units to draw from
          </li>
        </ul>
        <p className="body-sm text-secondary">I’ll ask a few things, one at a time, then draft the whole set. Nothing reaches the bank until you add it.</p>
      </KaiBubble>
      {chat.feed(phase === 'chat')}
      {phase === 'working' && (
        <Working
          title={`Drafting ${n} questions for ${co}.`}
          steps={[`Reading ${units.map((u) => `Unit ${u.no}`).join(' and ')} session material`, `Drafting ${types.join(', ')} questions`, 'Writing the answer and the reason for each', `Checking against ${bank.length} bank questions for near-duplicates`, 'Tagging CO, Bloom level, difficulty and marks']}
          onDone={() => setPhase('review')}
        />
      )}
      {(phase === 'review' || phase === 'added') && (
        <KaiBubble wide>
          <div className={q.review} id="qb-review">
            <p className={gcx('body-md text-primary', g.text)}>
              {phase === 'added'
                ? `Added. ${plural(added.length, 'question')} (${added.join(', ')}) are in the bank as drafts tagged ✦ KAI. They stay out of quizzes until you approve each one.`
                : `${cards.length < n ? `You asked for ${n}, but ${co}’s material supports ${cards.length} new questions without repeating any already in the bank, so here are all ${cards.length}:` : `Here are ${plural(cards.length, 'draft')} for ${co}:`} ${plural(cards.filter((c) => c.d.type === 'MCQ').length, 'MCQ')}, ${cards.filter((c) => c.d.type === 'Short answer').length} short answer and ${cards.filter((c) => c.d.type === 'Descriptive').length} descriptive. Untick any you don’t want, edit or regenerate one, then add them to the bank.`}
            </p>
            {phase === 'review' && (
              <>
                <div className={q.reviewHead}>
                  <p className="label-md text-primary">
                    {cards.length} drafts · {co} · drawn from {units.map((u) => `Unit ${u.no}`).join(' and ')}
                  </p>
                  <Badge tone="ai">Draft · not in the bank</Badge>
                </div>
                <ReviewList cards={cards} setCards={setCards} onRegen={regen} />
                <ReviewBar cards={cards} onKeepAll={() => setCards((all) => all.map((c) => ({ ...c, keep: true })))} onAdd={add} />
              </>
            )}
            {phase === 'added' && (
              <div className={g.actions}>
                <Button size="sm" variant="primary" to={BANK}>
                  Review drafts in the bank
                </Button>
                <Button size="sm" onClick={() => navigate({ search: '' })}>
                  Generate more
                </Button>
              </div>
            )}
          </div>
        </KaiBubble>
      )}
    </>
  );

  return (
    <GuideShell
      title="Generate questions with KAI"
      subtitle={`${COURSE.faculty} · ${COURSE.code} ${COURSE.title} · from your bank, course outcomes and published sessions`}
      draftRows={myDrafts.filter((d) => d.id !== draftId)}
      onContinueDraft={(d) => navigate({ search: `${d.search ? `${d.search}&` : '?'}draft=${d.id}` })}
      feed={feed}
      composer={{
        placeholder: phase === 'review' ? 'Ask KAI about the set, e.g. “why these Bloom levels?”' : 'Type your answer, e.g. “MCQ and short answer”',
        disabled: phase === 'working' || phase === 'added' || chat.thinking,
        onSend: (t) =>
          phase === 'chat'
            ? chat.type(t)
            : chat.setSaid((x) => [
                ...x,
                { me: t, kai: /bloom/i.test(t) ? `The set spans ${[...new Set(cards.map((c) => c.d.bloom))].join(', ')}, weighted to Apply and Analyse because ${co} asks students to ${outcome.label.toLowerCase()}.` : 'Noted. Edit or regenerate any card above, or untick the ones you don’t want, then add them.' },
              ]),
      }}
      steps={steps}
      current={current}
      primary={phase === 'added' ? { label: 'Back to the Question Bank', onClick: () => undefined, done: true } : phase === 'review' ? { label: `Add ${kept} to bank`, onClick: add, disabled: !kept, ready: true } : { label: 'Create questions', onClick: create, disabled: !ready || phase !== 'chat', ready: ready && phase === 'chat' }}
      onSave={save}
      canSave={phase !== 'working' && phase !== 'added' && (Object.keys(chat.answers).length > 0 || !!preset)}
      saved={saved}
    />
  );
}

const VARY = [
  { value: 'scenario', label: 'Scenario and context', hint: 'Same idea in a new everyday setting' },
  { value: 'wording', label: 'Wording', hint: 'Rephrased stem, same answer' },
  { value: 'numbers', label: 'Numbers and values', hint: 'For numerical questions' },
  { value: 'order', label: 'Option order', hint: 'For MCQ' },
];

function makeVariants(q: BankQuestion, n: number, vary: string[], seed = 0): GenDraft[] {
  const lower = q.text.charAt(0).toLowerCase() + q.text.slice(1);
  const rephrase = ['In your own words, ', 'Briefly, ', 'Using one example, ', 'For a first-year student, ', 'In two or three sentences, '];
  const grids = [
    [3, 4, 3],
    [4, 4, 3],
    [3, 4, 2],
    [4, 4, 2],
    [3, 5, 4],
    [4, 5, 3],
    [3, 3, 2],
    [4, 3, 2],
    [5, 4, 3],
    [4, 5, 4],
  ];
  return Array.from({ length: n }, (_, k) => {
    const i = k + seed;
    let text = q.text;
    let answer: number | string = q.answer;
    let options = q.options;
    const changes: string[] = [];
    if (vary.includes('numbers') && /grid/i.test(q.text)) {
      const [rows, cols, got] = grids[i % grids.length];
      text = `In a partial report trial with a ${rows} × ${cols} letter grid, a participant recalls ${got} of the ${cols} letters in the cued row. Estimate how many letters were available in iconic memory.`;
      answer = `${got * rows} letters (${got} of ${cols} = ${Math.round((got / cols) * 100)}% of ${rows * cols})`;
      changes.push('numbers');
    } else if (vary.includes('scenario')) {
      const scene = variantScenes[i % variantScenes.length];
      text = `${scene}. ${q.text}`;
      changes.push('scenario');
    }
    if (vary.includes('wording') && !changes.includes('numbers')) {
      text = changes.includes('scenario') ? text : `${rephrase[i % rephrase.length]}${lower}`;
      if (!changes.length) changes.push('wording');
      else changes.push('wording');
    }
    if (vary.includes('order') && q.options && typeof q.answer === 'number') {
      const shift = (i % (q.options.length - 1)) + 1;
      options = q.options.map((_, j) => q.options![(j + shift) % q.options!.length]);
      answer = (q.answer - shift + q.options.length) % q.options.length;
      changes.push('option order');
    }
    if (!changes.length) {
      text = `${rephrase[i % rephrase.length]}${lower}`;
      changes.push('wording');
    }
    return { unit: q.unit, co: q.co, bloom: q.bloom, difficulty: q.difficulty, type: q.type, marks: q.marks, topic: q.topic, text, options, answer, why: `${q.why} Variant of ${q.id}: ${changes.join(' and ')} changed; CO, Bloom level and difficulty kept.`, drawnFrom: `Variant of ${q.id} · ${q.drawnFrom ?? q.usedIn}` };
  });
}

export function QbVariantsPage() {
  const [params] = useSearchParams();
  return <VariantsChat key={`${params.get('id') ?? ''}|${params.get('draft') ?? ''}`} />;
}

function VariantsChat() {
  usePageBreadcrumb('Question Bank / Make variants with KAI');
  useKaiLauncher({ context: 'About question variants', suggestions: ['Which questions are used most often?', 'How do variants stay fair?'], offset: 72 });
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const bank = useBank();
  const approved = bank.filter((x) => x.status === 'Approved');
  const myDrafts = useDrafts('variants');
  const resumed = myDrafts.find((d) => d.id === params.get('draft')) ?? null;
  const presetQ = bank.find((x) => x.id === params.get('id')) ?? null;
  const [phase, setPhase] = useState<Phase>(resumed?.cards ? 'review' : 'chat');
  const [cards, setCards] = useState<Card[]>(resumed?.cards ?? []);
  const [added, setAdded] = useState<string[]>([]);
  const [draftId, setDraftId] = useState<string | null>(resumed?.id ?? null);
  const [saved, setSaved] = useState('');
  const seed = useRef(0);
  const varySuggest = !presetQ || presetQ.type === 'Numerical' ? ['scenario', 'numbers'] : presetQ.type === 'MCQ' ? ['scenario', 'order'] : ['scenario', 'wording'];

  const asks: Ask[] = useMemo(
    () => [
      ...(presetQ
        ? []
        : [
            {
              id: 'q',
              label: 'Question',
              ask: 'Which approved question should I make variants of? These are used most in quizzes and papers.',
              options: approved.slice(0, 8).map((x) => ({ value: x.id, label: `${x.id} · ${x.text.slice(0, 64)}${x.text.length > 64 ? '…' : ''}`, hint: `${x.co} · ${x.bloom} · ${x.type} · ${x.usedIn}`, kai: x.id === 'B102' ? 'Used in two papers already' : undefined })),
              suggest: ['B102'],
            } as Ask,
          ]),
      {
        id: 'n',
        label: 'How many',
        ask: 'How many variants do you need?',
        options: ['3', '5', '10'].map((v) => ({ value: v, label: `${v} variants`, kai: v === '5' ? 'One per tutorial group, with a spare' : undefined })),
        suggest: ['5'],
      },
      {
        id: 'vary',
        label: 'What to vary',
        ask: 'What should change between variants? I ticked what suits this question. CO, Bloom level and difficulty always stay the same.',
        options: VARY.map((v) => ({ ...v, kai: varySuggest.includes(v.value) ? true : undefined })),
        multi: true,
        suggest: varySuggest,
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [presetQ?.id],
  );
  const chat = useChat(asks, resumed?.answers);
  const base = presetQ ?? bank.find((x) => x.id === chat.answers.q?.[0]) ?? bank.find((x) => x.id === 'B102')!;
  const n = Number(chat.answers.n?.[0] ?? 5);
  const vary = chat.answers.vary ?? varySuggest;
  const ready = chat.done;
  const create = () => {
    if (!ready || phase !== 'chat') return;
    seed.current = 0;
    setCards(makeVariants(base, n, vary).map((d, i) => ({ key: `v${i}-${Date.now()}`, d, keep: true, editing: false })));
    setPhase('working');
  };
  if (chat.done && phase === 'chat' && !resumed) create();
  const regen = useRegen(setCards, () => {
    seed.current += 1;
    return makeVariants(base, 1, vary, n + seed.current)[0];
  });
  const add = () => {
    const kept = cards.filter((c) => c.keep);
    if (!kept.length) return;
    const items: BankQuestion[] = kept.map((c) => ({ ...c.d, id: newId(), status: 'Draft · verified', usedIn: 'Not used yet', origin: 'variant', variantOf: base.id }));
    addToBank(items);
    logKaiAction(`Question bank · made ${items.length} variants of ${base.id}`, `Make variants · ${vary.join(', ')}`);
    dropDraft(draftId);
    setAdded(items.map((i) => i.id));
    setPhase('added');
  };
  const save = () => {
    const id = draftId ?? `qv${Date.now().toString(36)}`;
    saveDraft({ id, flow: 'variants', title: `Variants of ${base.id}`, meta: `${phase === 'review' ? 'Variants written, not added yet' : 'Answers saved, not drafted yet'} · ${stamp()}`, answers: chat.answers, cards: phase === 'review' ? cards : null, search: presetQ ? `?id=${presetQ.id}` : '' });
    setDraftId(id);
    setSaved('Saved. Continue any time from “Your unfinished plans”.');
  };
  const answered = (k: string) => !!chat.answers[k] || (k === 'q' && !!presetQ);
  const steps: RailStep[] = [
    { key: 'q', label: 'Question', value: answered('q') ? `${base.id} · ${base.type}` : '', filled: answered('q') },
    { key: 'n', label: 'How many', value: answered('n') ? String(n) : '', filled: answered('n') },
    { key: 'vary', label: 'What to vary', value: answered('vary') ? vary.map((v) => VARY.find((x) => x.value === v)?.label).join(', ') : '', filled: answered('vary') },
    { key: 'build', label: 'KAI writes them', later: true, value: phase === 'review' || phase === 'added' ? `${cards.length} variants` : '', filled: phase === 'review' || phase === 'added' },
    { key: 'review', label: 'Review', later: true, value: phase === 'added' ? 'Checked by you' : '', filled: phase === 'added' },
    { key: 'add', label: 'Add to bank', later: true, value: phase === 'added' ? `${added.length} added` : '', filled: phase === 'added' },
  ];
  const current = phase === 'chat' ? (chat.cur?.id ?? (presetQ ? 'n' : 'q')) : phase === 'working' ? 'build' : phase === 'review' ? 'review' : 'add';
  const kept = cards.filter((c) => c.keep).length;

  const feed = (
    <>
      <KaiBubble>
        <p className={gcx('body-md text-primary', g.text)}>
          Let’s make variants{presetQ ? ` of ${presetQ.id}` : ''} for {COURSE.code}, so each group or division gets its own version. Here is what I pulled:
        </p>
        <ul className={gcx("body-sm text-primary", q.list)}>
          {presetQ ? (
            <>
              <li>
                {presetQ.id}: “{presetQ.text}”
              </li>
              <li>
                {presetQ.co} · {presetQ.bloom} · {presetQ.difficulty} · {presetQ.type}, {presetQ.marks} {presetQ.marks === 1 ? 'mark' : 'marks'}
              </li>
              <li>Used in {presetQ.usedIn}</li>
            </>
          ) : (
            <>
              <li>{approved.length} approved questions in the bank</li>
              <li>How often each one is used in quizzes and past papers</li>
            </>
          )}
        </ul>
        <p className="body-sm text-secondary">I’ll ask a few things, one at a time. Nothing reaches the bank until you add it.</p>
      </KaiBubble>
      {chat.feed(phase === 'chat')}
      {phase === 'working' && (
        <Working
          title={`Drafting ${plural(n, 'variant')} of ${base.id}.`}
          steps={['Reading the question and its answer', `Changing ${vary.map((v) => VARY.find((x) => x.value === v)?.label.toLowerCase()).join(' and ')}`, 'Keeping CO, Bloom level and difficulty', 'Re-checking every answer']}
          onDone={() => setPhase('review')}
        />
      )}
      {(phase === 'review' || phase === 'added') && (
        <KaiBubble wide>
          <div className={q.review}>
            <p className={gcx('body-md text-primary', g.text)}>
              {phase === 'added'
                ? `Added. ${plural(added.length, 'variant')} (${added.join(', ')}) are in the bank as drafts linked to ${base.id}. Each stays out of quizzes until you approve it.`
                : `Here are ${plural(cards.length, 'variant')} of ${base.id}. Each keeps ${base.co}, ${base.bloom} and ${base.difficulty.toLowerCase()} difficulty. Untick any you don’t want, edit or regenerate one, then add them.`}
            </p>
            {phase === 'review' && (
              <>
                <p className="body-sm text-secondary">Original: {base.text}</p>
                <div className={q.reviewHead}>
                  <p className="label-md text-primary">
                    {cards.length} variants · {base.type} · {base.marks} {base.marks === 1 ? 'mark' : 'marks'} each
                  </p>
                  <Badge tone="ai">Draft · not in the bank</Badge>
                </div>
                <ReviewList cards={cards} setCards={setCards} onRegen={regen} />
                <ReviewBar cards={cards} onKeepAll={() => setCards((all) => all.map((c) => ({ ...c, keep: true })))} onAdd={add} />
              </>
            )}
            {phase === 'added' && (
              <div className={g.actions}>
                <Button size="sm" variant="primary" to={BANK}>
                  Review drafts in the bank
                </Button>
              </div>
            )}
          </div>
        </KaiBubble>
      )}
    </>
  );

  return (
    <GuideShell
      title="Make variants with KAI"
      subtitle={`${COURSE.faculty} · ${COURSE.code} ${COURSE.title} · from the question, its answer and how it is used`}
      draftRows={myDrafts.filter((d) => d.id !== draftId)}
      onContinueDraft={(d) => navigate({ search: `${d.search ? `${d.search}&` : '?'}draft=${d.id}` })}
      feed={feed}
      composer={{
        placeholder: phase === 'review' ? 'Ask KAI about the variants' : 'Type your answer, e.g. “5”',
        disabled: phase === 'working' || phase === 'added' || chat.thinking,
        onSend: (t) => (phase === 'chat' ? chat.type(t) : chat.setSaid((x) => [...x, { me: t, kai: 'Noted. Edit or regenerate any variant above, or untick the ones you don’t want, then add them.' }])),
      }}
      steps={steps}
      current={current}
      primary={phase === 'added' ? { label: 'Back to the Question Bank', onClick: () => undefined, done: true } : phase === 'review' ? { label: `Add ${kept} to bank`, onClick: add, disabled: !kept, ready: true } : { label: 'Create variants', onClick: create, disabled: !ready || phase !== 'chat', ready: ready && phase === 'chat' }}
      onSave={save}
      canSave={phase !== 'working' && phase !== 'added' && (Object.keys(chat.answers).length > 0 || !!presetQ)}
      saved={saved}
    />
  );
}
