import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Button } from '@/components/Button';
import { Icon, type IconName } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { KaiOrb3D } from './KaiOrb3D';
import {
  AgentLoader,
  AgentResult,
  AgentThread,
  AgentWorkspace,
  AnswerChips,
  KaiBullets,
  KaiMsg,
  KaiThinking,
  MeMsg,
  useKaiPace,
  type AgentRule,
  type AgentScopeRow,
  type AgentTile,
} from './AgentWorkspace';
import s from './kaiBuilder.module.css';
import { cx, guideStyles as gs } from './guide/GuidePieces';

export type BuilderOption = { value: string; label: string; hint?: string };
export type BuilderStep = {
  id: string;
  /** KAI’s question, e.g. “Which lessons should the questions come from?” */
  ask: string;
  /** Short label used in the summary (“Lessons”) */
  label: string;
  options: BuilderOption[];
  multi?: boolean;
  /** KAI’s suggested answer (“Use KAI’s pick”), with a one-line reason */
  suggest?: string[];
  why?: string;
  /** Optional: hide the step for some earlier answers */
  when?: (a: BuilderAnswers) => boolean;
};
export type BuilderAnswers = Record<string, string[]>;

/** Right-rail data for a builder. Every field is optional; scope rows default to one row per question. */
export type BuilderRail = {
  /** One line: where the data comes from. Defaults to `context`. */
  source?: string;
  tiles?: AgentTile[] | ((a: BuilderAnswers) => AgentTile[]);
  /** Override the scope rows (default: each question’s label → the answer, or “Not chosen yet”) */
  scope?: (a: BuilderAnswers) => AgentScopeRow[];
  rulesTitle?: string;
  rules?: AgentRule[] | ((a: BuilderAnswers) => AgentRule[]);
  /** Guardrail at the bottom of the rail. Defaults to `footnote`. */
  footnote?: ReactNode;
};
/** “What I pulled” in KAI’s first message: a lead line and bullets. */
export type BuilderPulled = { lead?: string; bullets: ReactNode[] };
/** One line of KAI’s work. `warn` marks something that needs the person’s attention (amber). */
export type BuilderWork = string | { text: ReactNode; warn?: boolean };
/** A follow-up chip under the draft (“Explain choices”, “Why this date?”): KAI answers in the chat. */
export type BuilderFollowUp = { label: string; reply: ReactNode | ((a: BuilderAnswers) => ReactNode) };

type Phase = 'ask' | 'review' | 'working' | 'done';
type Said = { me: string; kai: ReactNode };
type Saved = { answers: BuilderAnswers; at: number; phase: 'ask' | 'review' };

/** Answers kept when the person chooses Save & exit, restored next time the same builder opens. */
const SAVED = new Map<string, Saved>();

const norm = (t: string) => t.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9%]+/g, ' ').trim();

/**
 * KAI guided builder (both portals), shown in the full-screen KAI agent workspace. KAI says what data it pulled,
 * then asks one setup question at a time (answer chips, single or multi-select with Done, “Use KAI’s pick”, or typed
 * in the composer). Each answer can be changed. KAI summarises, shows its work, then hands back an editable draft.
 * Nothing is added, saved or shown to anyone until the person confirms (DESIGN §2.1).
 */
export function KaiBuilder({
  open,
  onClose,
  title,
  context,
  intro,
  steps,
  working,
  renderResult,
  confirmLabel,
  onConfirm,
  confirmDisabled,
  footnote,
  rail,
  pulled,
  stages,
  command,
  skipSummary,
  loader = 'orbit',
  resultTitle,
  needs,
  followUps,
  onRevise,
  secondary,
  confirmIcon = 'check',
  persist = true,
  popup,
  exitLabel,
  draftLead,
  createLabel = 'Create draft',
}: {
  open: boolean;
  onClose: () => void;
  /** “Generate quiz questions” */
  title: string;
  /** “Cognitive Psychology · uses your syllabus and published material” */
  context: string;
  intro: string;
  steps: BuilderStep[];
  /** What KAI shows it is doing while it generates */
  working: (a: BuilderAnswers) => BuilderWork[];
  /** The draft. Render your own editable result from the answers. */
  renderResult: (a: BuilderAnswers) => ReactNode;
  confirmLabel: (a: BuilderAnswers) => string;
  onConfirm: (a: BuilderAnswers) => void;
  confirmDisabled?: boolean | ((a: BuilderAnswers) => boolean);
  /** Rail button before the draft, e.g. “Create plan” (default “Create draft”) */
  createLabel?: string;
  footnote: ReactNode;
  /** Optional right rail: data tiles, scope derived from answers, rules KAI follows */
  rail?: BuilderRail;
  /** Optional: what data KAI pulled, shown in its first message */
  pulled?: BuilderPulled;
  /** Optional header stepper labels (3): questions · summary · draft */
  stages?: [string, string, string];
  /** What the person asked, shown as their first message (task hand-offs: “Split my fee into two instalments.”) */
  command?: string;
  /** Go straight from the last answer to the draft (small tasks): no summary step. Also used when there are no questions. */
  skipSummary?: boolean;
  /** ‘ticks’: KAI’s work shows as a checklist that fills in (amber for warnings). Default: the orbit loader. */
  loader?: 'orbit' | 'ticks';
  /** Heading of the draft card */
  resultTitle?: ReactNode;
  /** What the person must add before confirming (amber “Needs you” box under the draft) */
  needs?: ReactNode;
  /** Chips under the draft: “Explain choices” and other follow-ups KAI answers in the chat */
  followUps?: BuilderFollowUp[];
  /** Typed text after the draft is ready (“move it to Friday”). Return KAI’s reply. Without it KAI points to Change. */
  onRevise?: (text: string, a: BuilderAnswers) => ReactNode;
  /** Secondary footer action beside confirm (default: Change → back to the summary / questions) */
  secondary?: { label: string; icon?: IconName; onClick: (a: BuilderAnswers) => void };
  confirmIcon?: IconName;
  /** Keep part-way answers for next time (default true) */
  persist?: boolean;
  /** Show as a centred pop-up over the page instead of the full-screen workspace. */
  popup?: boolean;
  /** Header exit button label (default “Save & exit”, or “Close” when nothing is kept) */
  exitLabel?: string;
  /** KAI’s line above the draft */
  draftLead?: ReactNode;
}) {
  const key = `${title}|${context}`;
  const [answers, setAnswers] = useState<BuilderAnswers>({});
  const [at, setAt] = useState(0);
  const [phase, setPhase] = useState<Phase>('ask');
  const [pending, setPending] = useState<string[]>([]);
  const [said, setSaid] = useState<Said[]>([]);
  const [resumed, setResumed] = useState(false);
  /** Follow-up chips the person used, in order (KAI's answers show in the chat) */
  const [asked, setAsked] = useState<number[]>([]);
  const [started, setStarted] = useState(false);
  const pace = useKaiPace(650);
  const confirmed = useRef(false);

  const visible = steps.filter((st) => !st.when || st.when(answers));
  const step = visible[at];
  const [savedNote, setSavedNote] = useState('');
  // A new multi-select question starts with KAI's suggestions ticked
  useEffect(() => {
    if (started && phase === 'ask' && step?.multi && step.suggest && !answers[step.id]) setPending(step.suggest);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started, phase, at, step?.id]);

  // Fresh start every time it opens, unless the person saved and exited part-way
  useEffect(() => {
    if (!open) return;
    const saved = persist ? SAVED.get(key) : undefined;
    confirmed.current = false;
    setSaid([]);
    setPending([]);
    setAsked([]);
    if (saved) {
      setAnswers(saved.answers);
      setAt(saved.at);
      setPhase(saved.phase);
      setResumed(true);
      setStarted(true);
    } else {
      setAnswers({});
      setAt(0);
      setPhase('ask');
      setResumed(false);
      setStarted(false);
      pace.say(() => {
        setStarted(true);
        // Nothing to ask: KAI goes straight to work
        if (!steps.some((st) => !st.when || st.when({}))) setPhase('working');
      }, 500);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const exit = () => {
    pace.cancel();
    const firstOpen = visible.findIndex((st) => !answers[st.id]);
    const where: Saved = phase === 'ask' && at >= 0 ? { answers, at, phase } : firstOpen >= 0 ? { answers, at: firstOpen, phase: 'ask' } : { answers, at: 0, phase: 'review' };
    if (!persist) return onClose();
    if (!confirmed.current && (phase === 'ask' || phase === 'review') && Object.keys(answers).length) SAVED.set(key, phase === 'review' ? { answers, at: 0, phase } : where);
    else if (!confirmed.current && (phase === 'working' || phase === 'done')) SAVED.set(key, { answers, at, phase: 'review' });
    onClose();
  };
  const startOver = () => {
    SAVED.delete(key);
    setAnswers({});
    setAt(0);
    setPhase('ask');
    setPending([]);
    setSaid([]);
    setAsked([]);
    setResumed(false);
  };

  const labelOf = (st: BuilderStep, vals: string[]) => vals.map((v) => st.options.find((o) => o.value === v)?.label ?? v).join(', ');

  const answer = (vals: string[]) => {
    if (!step || !vals.length) return;
    const next = { ...answers, [step.id]: vals };
    setAnswers(next);
    setPending([]);
    setSaid([]);
    const stillVisible = steps.filter((st) => !st.when || st.when(next));
    const idx = stillVisible.findIndex((st) => st.id === step.id);
    const nextIdx = stillVisible.findIndex((st, i) => i > idx && !next[st.id]);
    // Hold the next question back for a moment: KAI “thinks”, then asks
    setPhase('ask');
    setAt(-1);
    pace.say(() => {
      if (nextIdx === -1) setPhase(skipSummary ? 'working' : 'review');
      else setAt(nextIdx);
    });
  };
  const change = (id: string) => {
    pace.cancel();
    const idx = visible.findIndex((st) => st.id === id);
    setPending(answers[id] ?? []);
    setSaid([]);
    setAt(idx);
    setPhase('ask');
  };
  const generate = () => {
    pace.cancel();
    setSaid([]);
    setPhase('working');
  };

  // Typed answers: match the current question’s options, “your pick”, “done”; on the summary, “generate” or “change X”
  const onType = (text: string) => {
    const t = norm(text);
    const reply = (kai: ReactNode) => setSaid((x) => [...x, { me: text, kai }]);
    if (phase === 'done') {
      if (onRevise) return pace.say(() => reply(onRevise(text, answers)));
      return reply(visible.length ? 'I can change any answer and redraft. Choose Change below, or confirm when the draft looks right.' : 'Noted. Edit the draft before you confirm if anything needs to change, or close this and nothing is sent.');
    }
    if (phase === 'review') {
      if (/^(yes|ok|okay|go|generate|looks good|make it|draft it|create)/.test(t)) return generate();
      const hit = visible.find((st) => t.includes(norm(st.label)));
      if (hit) return change(hit.id);
      return reply(`I can generate now, or change one answer. Type “generate”, or name what to change, e.g. “change ${visible[0]?.label.toLowerCase() ?? 'the first answer'}”.`);
    }
    if (phase !== 'ask' || !step) return;
    if (/(your|kai|kais) (pick|choice|suggestion)|you (pick|choose|decide)|whatever you suggest/.test(t) && step.suggest) return answer(step.suggest);
    if (step.multi && /^(done|thats all|that s all|continue|next)$/.test(t) && pending.length) return answer(pending);
    const words = t.split(' ').filter((w) => w.length > 2);
    const hits = step.options.filter((o) => {
      const l = norm(o.label);
      const v = norm(o.value);
      return t === l || t === v || l.includes(t) || (t.length > 2 && t.includes(l)) || (words.length > 0 && words.every((w) => l.includes(w)));
    });
    if (!hits.length) {
      return reply(`I couldn’t match “${text}” to an option. Pick one above${step.suggest ? ', use my pick' : ''}, or type part of an option’s name.`);
    }
    if (step.multi) {
      const vals = Array.from(new Set([...pending, ...hits.map((h) => h.value)]));
      setPending(vals);
      return reply(`Ticked ${hits.map((h) => h.label).join(', ')}. Add more, or choose Done.`);
    }
    if (hits.length > 1) return reply(`That matches ${hits.length} options: ${hits.map((h) => h.label).join(', ')}. Which one?`);
    answer([hits[0].value]);
  };

  const workItems = useMemo(() => (phase === 'working' || phase === 'done' ? working(answers) : []), [phase, answers, working]);
  const workSteps = workItems.map((w) => (typeof w === 'string' ? w : typeof w.text === 'string' ? w.text : 'Checking the details'));
  const ticks = loader === 'ticks' || workItems.some((w) => typeof w !== 'string' && (w.warn || typeof w.text !== 'string'));

  const scopeRows: AgentScopeRow[] = rail?.scope
    ? rail.scope(answers)
    : visible.map((st) => ({ label: st.label, value: answers[st.id]?.length ? labelOf(st, answers[st.id]) : undefined }));
  const tiles = typeof rail?.tiles === 'function' ? rail.tiles(answers) : rail?.tiles;
  const rules = typeof rail?.rules === 'function' ? rail.rules(answers) : rail?.rules;
  const noQs = visible.length === 0;
  const railSteps = noQs ? (stages ?? ['Your ask', 'KAI checks', 'Draft and confirm']) : [...visible.map((st) => st.label), 'KAI drafts it', 'Check and confirm'];
  const firstOpen = visible.findIndex((st) => !answers[st.id]?.length);
  const railCurrent = noQs
    ? phase === 'done'
      ? 2
      : 1
    : phase === 'ask'
      ? at >= 0
        ? at
        : firstOpen >= 0
          ? firstOpen
          : visible.length
      : phase === 'review' || phase === 'working'
        ? visible.length
        : visible.length + 1;
  const railValues = noQs ? [command ?? '', phase === 'done' ? `${workItems.length} checks done` : '', ''] : [...visible.map((st) => (answers[st.id]?.length ? labelOf(st, answers[st.id]) : undefined)), phase === 'done' ? 'Draft ready' : '', ''];
  const allAnswered = !noQs && firstOpen === -1;
  const blockConfirm = typeof confirmDisabled === 'function' ? confirmDisabled(answers) : confirmDisabled;
  const saveDraft = () => {
    SAVED.set(key, { answers, at: firstOpen >= 0 ? firstOpen : 0, phase: firstOpen >= 0 ? 'ask' : 'review' });
    setSavedNote('Saved. Pick up where you left off next time you open this.');
  };
  const doConfirm = () => {
    confirmed.current = true;
    SAVED.delete(key);
    onConfirm(answers);
  };
  const answeredCount = visible.filter((st) => answers[st.id]?.length).length;

  return (
    <AgentWorkspace
      open={open}
      popup={popup}
      title={title}
      context={context}
      onExit={exit}
      exitLabel={exitLabel ?? (persist ? 'Save & exit' : 'Close')}
      exitHint={persist ? 'Your answers are kept for next time' : 'Nothing is sent or saved until you confirm'}
      autosave={phase === 'done' ? 'Draft ready · nothing saved yet' : true}
      steps={railSteps}
      current={railCurrent}
      stepValues={railValues}
      onStep={(i) => (i < visible.length && phase !== 'working' ? change(visible[i].id) : undefined)}
      railActions={
        <>
          {phase === 'done' ? (
            <Button variant="primary" icon={confirmIcon} className={s.full} disabled={blockConfirm} onClick={doConfirm}>
              {confirmLabel(answers)}
            </Button>
          ) : (
            <button
              type="button"
              className={cx('label-md', gs.create, (phase === 'review' || (allAnswered && phase === 'ask')) && gs.createReady)}
              disabled={!(phase === 'review' || (allAnswered && phase === 'ask'))}
              title={phase === 'working' ? 'KAI is drafting' : allAnswered || phase === 'review' ? undefined : 'Answer the questions first'}
              onClick={generate}
            >
              <Icon name="sparkles" size={16} />
              {createLabel}
            </button>
          )}
          {persist && (
            <Button className={s.full} disabled={!Object.keys(answers).length || phase === 'working'} onClick={saveDraft}>
              Save as draft
            </Button>
          )}
          {savedNote && (
            <p className={cx('body-xs text-secondary', gs.saveState)} role="status">
              {savedNote}
            </p>
          )}
        </>
      }
      badge={phase === 'done' ? <Badge tone="ai">Ready for your OK</Badge> : undefined}
      scrollKey={`${phase}-${at}-${answeredCount}-${said.length}-${asked.length}-${pace.thinking}-${started}`}
      rail={{
        source: rail?.source ?? context,
        tiles,
        scope: scopeRows,
        rulesTitle: rail?.rulesTitle ?? 'KAI will follow',
        rules,
        footnote: rail?.footnote ?? footnote,
      }}
      composer={
        phase === 'ask' || phase === 'review' || phase === 'done'
          ? {
              placeholder: phase === 'done' ? 'Ask KAI about the draft, or say what to change' : phase === 'review' ? 'Type “generate”, or what to change' : `Type what you want, e.g. “${step?.options[0]?.label ?? 'your answer'}”`,
              onSend: onType,
              disabled: pace.thinking || !started,
            }
          : false
      }
      footer={
        phase === 'done' ? (
          <>
            <div className={s.footText}>
              <p className="label-md text-primary">Check the draft, then confirm</p>
              <p className="body-xs text-secondary">{footnote}</p>
            </div>
            {secondary ? (
              <Button icon={secondary.icon ?? 'edit'} onClick={() => secondary.onClick(answers)}>
                {secondary.label}
              </Button>
            ) : visible.length > 0 ? (
              <Button icon="edit" onClick={() => setPhase(skipSummary ? 'ask' : 'review')}>
                Change
              </Button>
            ) : null}
            <Button variant="primary" icon={confirmIcon} disabled={blockConfirm} onClick={doConfirm}>
              {confirmLabel(answers)}
            </Button>
          </>
        ) : undefined
      }
    >
      <AgentThread>
        {command && <MeMsg>{command}</MeMsg>}
        {(started || resumed) && (
          <KaiMsg>
            <p className="body-md text-primary">{intro}</p>
            {pulled && (
              <>
                {pulled.lead && <p className="body-sm text-primary">{pulled.lead}</p>}
                <KaiBullets items={pulled.bullets} />
              </>
            )}
            {resumed && (
              <div className={s.resume}>
                <p className="body-sm text-secondary">Welcome back. I kept your answers from last time.</p>
                <Button size="sm" icon="refresh" onClick={startOver}>
                  Start over
                </Button>
              </div>
            )}
          </KaiMsg>
        )}

        {/* Answered questions: KAI asked, the person answered (each can be changed) */}
        {visible.map((st, i) =>
          answers[st.id] && !(phase === 'ask' && i === at) ? (
            <Fragment key={st.id}>
              <KaiMsg tone="quiet">
                <p className="body-sm text-secondary">{st.ask}</p>
              </KaiMsg>
              <MeMsg onChange={phase === 'working' ? undefined : () => change(st.id)} changeLabel={`Change ${st.label}`}>
                {labelOf(st, answers[st.id])}
              </MeMsg>
            </Fragment>
          ) : null,
        )}

        {/* Current question */}
        {phase === 'ask' && step && started && (
          <KaiMsg>
            <p className="body-md text-primary">{step.ask}</p>
            {step.multi && <p className="body-xs text-secondary">{step.suggest ? 'I ticked what I suggest. Change any, then choose Continue.' : 'Pick one or more, then choose Continue.'}</p>}
            <AnswerChips
              key={step.id}
              label={step.label}
              multi={step.multi}
              value={pending}
              onToggle={(v) => setPending((p) => (p.includes(v) ? p.filter((x) => x !== v) : [...p, v]))}
              onPick={answer}
              options={step.options.map((o) => ({ value: o.value, label: o.label, hint: o.hint, kai: step.suggest?.includes(o.value) ? true : undefined }))}
              suggest={step.suggest ? { label: labelOf(step, step.suggest), onPick: () => answer(step.suggest!) } : undefined}
            />
            {step.why && (
              <p className={`body-xs text-secondary ${s.why}`}>
                <Icon name="sparkles" size={12} /> {step.why}
              </p>
            )}
          </KaiMsg>
        )}

        {/* Summary */}
        {phase === 'review' && (
          <KaiMsg>
            <p className="body-md text-primary">Here’s what I’ll make. Change anything, or generate the draft.</p>
            <dl className={s.rows}>
              {visible.map((st) => (
                <div key={st.id}>
                  <dt className="body-sm text-secondary">{st.label}</dt>
                  <dd className="body-sm text-primary">{labelOf(st, answers[st.id] ?? [])}</dd>
                  <dd>
                    <button type="button" className={`label-sm ${s.change}`} onClick={() => change(st.id)} aria-label={`Change ${st.label}`}>
                      Change
                    </button>
                  </dd>
                </div>
              ))}
            </dl>
            <div>
              <Button variant="ai" onClick={generate}>
                Generate draft
              </Button>
            </div>
          </KaiMsg>
        )}

        {/* Working */}
        {phase === 'working' && (
          <KaiMsg>
            <p className="body-md text-primary">Working on it. Nothing is saved until you confirm.</p>
            {ticks ? (
              <WorkTicks items={workItems} onDone={() => setPhase('done')} />
            ) : (
              <AgentLoader title={`KAI is drafting · ${title.toLowerCase()}`} steps={workSteps} seconds={Math.max(2.4, workSteps.length * 0.8)} source={rail?.source ?? context} onDone={() => setPhase('done')} />
            )}
          </KaiMsg>
        )}

        {/* Draft */}
        {phase === 'done' && (
          <KaiMsg>
            <p className="body-md text-primary">{draftLead ?? 'Here’s the draft. Edit it here, then confirm below.'}</p>
            <ul className={s.did} aria-label="What KAI did">
              {workItems.map((w, i) => {
                const warn = typeof w !== 'string' && w.warn;
                return (
                  <li key={i} className="body-sm text-primary">
                    <Icon name={warn ? 'alert' : 'check'} size={14} className={warn ? s.warnIcon : undefined} />
                    <span>{typeof w === 'string' ? w : w.text}</span>
                  </li>
                );
              })}
            </ul>
            <AgentResult
              title={
                resultTitle ? (
                  <span className={s.resultTitle}>
                    {resultTitle} <Badge>Draft</Badge>
                  </span>
                ) : undefined
              }
            >
              {renderResult(answers)}
            </AgentResult>
            {needs && (
              <section className={s.needs} aria-label="Needs you">
                <p className="label-md text-warning">
                  <Icon name="alert" size={14} /> Needs you
                </p>
                {needs}
              </section>
            )}
          </KaiMsg>
        )}

        {/* Follow-ups the person asked about the draft */}
        {phase === 'done' &&
          asked.map((i) => {
            const f = followUps?.[i];
            if (!f) return null;
            return (
              <Fragment key={`f${i}`}>
                <MeMsg>{f.label}</MeMsg>
                <KaiMsg>{typeof f.reply === 'function' ? f.reply(answers) : f.reply}</KaiMsg>
              </Fragment>
            );
          })}
        {phase === 'done' && followUps && followUps.some((_, i) => !asked.includes(i)) && !pace.thinking && (
          <div className={s.follow} role="group" aria-label="Ask KAI about the draft">
            {followUps.map((f, i) =>
              asked.includes(i) ? null : (
                <button key={f.label} type="button" className={`label-md ${s.followChip}`} onClick={() => pace.say(() => setAsked((x) => [...x, i]), 500)}>
                  <Icon name="sparkles" size={12} />
                  {f.label}
                </button>
              ),
            )}
          </div>
        )}

        {/* Typed replies */}
        {said.map((m, i) => (
          <Fragment key={i}>
            <MeMsg>{m.me}</MeMsg>
            <KaiMsg tone="quiet">{m.kai}</KaiMsg>
          </Fragment>
        ))}

        {pace.thinking && <KaiThinking />}
      </AgentThread>
    </AgentWorkspace>
  );
}

/** KAI's work as a checklist that fills in, one line at a time (amber for anything needing attention). */
function WorkTicks({ items, onDone }: { items: BuilderWork[]; onDone: () => void }) {
  const [n, setN] = useState(0);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    const reduce = typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let i = 0;
    let t: number;
    const tick = () => {
      i += 1;
      setN(i);
      if (i <= items.length) t = window.setTimeout(tick, reduce ? 60 : 420);
      else done.current();
    };
    t = window.setTimeout(tick, reduce ? 60 : 300);
    return () => window.clearTimeout(t);
  }, [items.length]);
  return (
    <ul className={s.did} aria-live="polite" aria-label="What KAI is doing">
      {items.slice(0, Math.min(n, items.length)).map((w, i) => {
        const warn = typeof w !== 'string' && w.warn;
        return (
          <li key={i} className="body-sm text-primary">
            <Icon name={warn ? 'alert' : 'check'} size={14} className={warn ? s.warnIcon : undefined} />
            <span>{typeof w === 'string' ? w : w.text}</span>
          </li>
        );
      })}
      {n <= items.length && (
        <li className={cx('body-sm text-secondary', s.workingRow)}>
          <KaiOrb3D
            size={40}
            progress={items.length ? (Math.max(0, n) / items.length) * 100 : 0}
            fallback={
              <span className={s.dots} aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
            }
          />
          KAI is working…
        </li>
      )}
    </ul>
  );
}
