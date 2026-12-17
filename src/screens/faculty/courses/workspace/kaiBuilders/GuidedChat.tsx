import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon, type IconName } from '@/components/Icon';
import { Toast } from '@/components/controls';
import { AgentLoader, AgentThread, AgentWorkspace, AnswerChips, KaiBullets, KaiMsg, KaiThinking, MeMsg, useKaiPace, type AgentOption, type AgentRailData } from '@/components/kai/AgentWorkspace';
import { cx, DraftsMenu, guideStyles as gs, LeaveModal } from '@/components/kai/guide/GuidePieces';
import g from './guidedBuilders.module.css';

/**
 * Guided “… with KAI” chat for the course builders (Create quiz, Create assignment, Post announcement, Evaluate), in
 * the same structure as Lesson planning and Teaching plan with KAI: KAI says what it pulled → one question at a time
 * (multi-select = grid of ✦ KAI SUGGESTED cards + Continue; single choice = chips) → typed answers in the pinned
 * composer → ✦ Create in the rail → loader → full review in the feed → confirm in the chat → toast with Undo.
 * The builder owns the draft (onBuild / review) and the side effect (confirm.run). Nothing happens before confirm.
 */

export type GQ = {
  id: string;
  label: string;
  ask: string;
  multi?: boolean;
  optional?: boolean;
  options: AgentOption[];
  /** KAI’s pick: pre-ticked (multi) or offered as “Use KAI’s pick” (single) */
  suggest: string[];
  /** One line under the question: why KAI suggests it */
  why?: string;
};
export type GAnswers = Partial<Record<string, string[]>>;
export type GParse = { answers: GAnswers; said: string[] };

type Phase = 'collect' | 'build' | 'review' | 'confirm' | 'done';
type Turn = {
  id: number;
  who: 'kai' | 'me';
  node: ReactNode;
  review?: boolean;
};
type Draft = {
  id: string;
  title: string;
  answers: GAnswers;
  built: boolean;
  at: string;
};

/** Unfinished chats per builder (kept for the session, like the other guided chats). */
const DRAFTS: Record<string, Draft[]> = {};

const nowHHMM = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

export const labelOf = (q: GQ, vals: string[]) => vals.map((v) => String(q.options.find((o) => o.value === v)?.label ?? v)).join(', ');

export type ConfirmResult = {
  message: ReactNode;
  toast: string;
  undo: () => ReactNode;
};

export type GuidedChatProps = {
  title: string;
  context: ReactNode;
  exitLabel: string;
  onClose: () => void;
  onForm: () => void;
  /** Drafts menu: store key, “Your unfinished quizzes”, what each draft is called */
  draftsKey: string;
  draftsLabel: string;
  draftsIntro: string;
  draftTitle: (a: GAnswers) => string;
  /** KAI’s first message: what it pulled */
  introLead: string;
  introBullets: ReactNode[];
  /** The questions; a function when later options depend on earlier answers (e.g. rubric criteria by type) */
  questions: GQ[] | ((a: GAnswers) => GQ[]);
  /** Typed text → answers for any step (“case study on encoding, 20 marks, due 4 Dec”) */
  parse?: (text: string) => GParse;
  /** Text handed over from another page (e.g. Insights “practice quiz on …”) */
  initialText?: string;
  createLabel: string;
  loader: {
    title: string;
    steps: (a: GAnswers) => string[];
    source: string;
    seconds?: number;
  };
  /** Draft from the answers; returns KAI’s message under the review */
  onBuild: (a: GAnswers) => ReactNode;
  review: (p: { locked: boolean; done: boolean }) => ReactNode;
  /** Follow-up chips under the review (regenerate, explain …) */
  followUps?: { id: string; label: string; run: () => ReactNode }[];
  /** Typed text after the draft: KAI’s reply, or null for the default */
  onReviewText?: (text: string) => ReactNode | null;
  confirm: {
    railLabel: string;
    icon: IconName;
    disabled?: boolean;
    disabledTitle?: string;
    prompt: () => ReactNode;
    confirmLabel: string;
    run: () => ConfirmResult;
  };
  doneActions: ReactNode;
  /** Rail steps after the questions, e.g. ['KAI drafts it', 'Review', 'Publish'] */
  finalSteps: [string, string, string];
  /** Rail value for the 3 final steps once done */
  finalValues: (phase: Phase) => [string, string, string];
  rail: (a: GAnswers) => AgentRailData;
  placeholder: string;
};

export function GuidedChat(p: GuidedChatProps) {
  const qsOf = (a: GAnswers) => (typeof p.questions === 'function' ? p.questions(a) : p.questions);
  const pace = useKaiPace(650);
  const [answers, setAnswers] = useState<GAnswers>({});
  const [typed, setTyped] = useState<string[]>([]);
  const [at, setAt] = useState(-1);
  const [pending, setPending] = useState<string[]>([]);
  const [phase, setPhase] = useState<Phase>('collect');
  const [turns, setTurns] = useState<Turn[]>([]);
  const [dirty, setDirty] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [draftId] = useState(() => `d-${Date.now().toString(36)}`);
  const [leaving, setLeaving] = useState(false);
  const [asked, setAsked] = useState<string[]>([]);
  const [toast, setToast] = useState<{
    message: string;
    action?: { label: string; onClick: () => void };
  } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);
  const drafts = DRAFTS[p.draftsKey] ?? [];

  const say = (who: Turn['who'], node: ReactNode) => setTurns((t) => [...t, { id: t.length + 1, who, node }]);
  const kai = (node: ReactNode) => say('kai', typeof node === 'string' ? <p className="body-md text-primary">{node}</p> : node);
  const me = (text: string) => say('me', text);

  const Q = qsOf(answers);
  const firstOpen = (a: GAnswers) => qsOf(a).findIndex((x) => !a[x.id]?.length && !(x.optional && a[x.id]));
  const isOpen = (a: GAnswers, x: GQ) => !a[x.id]?.length && !(x.optional && a[x.id]);
  const ready = Q.every((x) => !isOpen(answers, x));
  const q = phase === 'collect' && at >= 0 ? Q[at] : undefined;

  const summary = (a: GAnswers) => (
    <>
      <p className="body-md text-primary">That’s everything. Here’s what I’ll draft:</p>
      <KaiBullets items={qsOf(a).map((x) => `${x.label}: ${a[x.id]?.length ? labelOf(x, a[x.id]!) : 'skipped'}`)} />
      <p className="body-sm text-secondary">Choose {p.createLabel} on the right, or change any answer in the steps.</p>
    </>
  );

  /** After an answer: ask the next open question, or sum up. */
  const advance = (a: GAnswers, from: number, lead?: ReactNode) => {
    const QQ = qsOf(a);
    const n = QQ.findIndex((x, i) => i > from && isOpen(a, x));
    const n2 = n === -1 ? firstOpen(a) : n;
    setAt(-1);
    pace.say(() => {
      if (lead) kai(lead);
      if (n2 === -1) kai(summary(a));
      else {
        setAt(n2);
        setPending(a[QQ[n2].id] ?? QQ[n2].suggest);
      }
    });
  };

  const applyTyped = (text: string, a: GAnswers) => {
    const r = p.parse?.(text);
    if (!r || !r.said.length) return null;
    const next = { ...a, ...r.answers };
    setAnswers(next);
    setTyped((t) => [...new Set([...t, ...Object.keys(r.answers)])]);
    setDirty(true);
    setSavedAt(null);
    return { next, said: r.said };
  };

  /* Opening: what KAI pulled, then the first question (or the handed-over request) */
  useEffect(() => {
    pace.say(() => {
      kai(
        <>
          <p className="body-md text-primary">{p.introLead}</p>
          <KaiBullets items={p.introBullets} />
          <p className="body-sm text-secondary">I’ll ask a few quick things, one at a time. You can also type the whole request below, e.g. in one sentence.</p>
        </>,
      );
      if (p.initialText) {
        me(p.initialText);
        const r = applyTyped(p.initialText, {});
        if (r) return advance(r.next, -1, `I read that as: ${r.said.join(' · ')}. I filled those in; here’s what’s still missing.`);
      }
      setAt(0);
      setPending(Q[0].suggest);
    }, 500);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const answer = (vals: string[]) => {
    if (!q) return;
    if (!vals.length && !q.optional) return;
    const next = { ...answers, [q.id]: vals };
    setAnswers(next);
    setTyped((t) => t.filter((x) => x !== q.id));
    setDirty(true);
    setSavedAt(null);
    me(vals.length ? labelOf(q, vals) : 'Skip');
    advance(next, at);
  };

  const goTo = (i: number) => {
    pace.cancel();
    setAt(i);
    setPending(answers[Q[i].id] ?? Q[i].suggest);
  };

  /* Draft */
  const create = () => {
    if (!ready || phase !== 'collect') return;
    pace.cancel();
    me(p.createLabel);
    setAt(-1);
    setPhase('build');
  };
  const built = () => {
    const msg = p.onBuild(answers);
    setPhase('review');
    kai(msg);
    // The draft sits in the feed where KAI wrote it; later turns (confirm, done, undo) follow it
    setTurns((t) => (t.some((x) => x.review) ? t : [...t, { id: t.length + 1, who: 'kai', node: null, review: true }]));
  };

  /* Confirm */
  const askConfirm = () => {
    me(p.confirm.railLabel);
    pace.say(() => setPhase('confirm'));
  };
  const runConfirm = () => {
    me(p.confirm.confirmLabel);
    const r = p.confirm.run();
    setPhase('done');
    setDirty(false);
    DRAFTS[p.draftsKey] = (DRAFTS[p.draftsKey] ?? []).filter((d) => d.id !== draftId);
    kai(r.message);
    setToast({
      message: r.toast,
      action: {
        label: 'Undo',
        onClick: () => {
          const back = r.undo();
          setPhase('review');
          setToast({ message: 'Undone. It’s a draft again.' });
          kai(back);
        },
      },
    });
  };

  /* Drafts */
  const saveDraft = () => {
    const t = nowHHMM();
    DRAFTS[p.draftsKey] = [
      {
        id: draftId,
        title: p.draftTitle(answers),
        answers,
        built: phase !== 'collect' && phase !== 'build',
        at: t,
      },
      ...(DRAFTS[p.draftsKey] ?? []).filter((d) => d.id !== draftId),
    ];
    setSavedAt(t);
    setDirty(false);
    setToast({ message: `Draft saved at ${t}. Nothing is published.` });
  };
  const resume = (id: string) => {
    const d = drafts.find((x) => x.id === id);
    if (!d) return;
    pace.cancel();
    setAnswers(d.answers);
    setSavedAt(d.at);
    if (d.built) {
      setAt(-1);
      kai(`Welcome back. I redrafted it from the answers you saved at ${d.at}.`);
      setPhase('build');
      return;
    }
    kai(`Welcome back. Your answers are as you left them at ${d.at}; let’s carry on.`);
    const i = firstOpen(d.answers);
    if (i === -1) {
      setAt(-1);
      kai(summary(d.answers));
    } else {
      setAt(i);
      setPending(d.answers[qsOf(d.answers)[i].id] ?? qsOf(d.answers)[i].suggest);
    }
  };

  /* Typed text */
  const onType = (text: string) => {
    me(text);
    const t = text.toLowerCase().trim();
    if (phase === 'review' || phase === 'confirm' || phase === 'done') {
      const reply = p.onReviewText?.(text) ?? null;
      return pace.say(() =>
        kai(reply ?? (phase === 'done' ? 'This is done. Use Undo in the message above to change it.' : 'I’ll keep that in mind. Use the actions on each item to change it, or confirm when you’re ready.')),
      );
    }
    const r = applyTyped(text, answers);
    if (r) {
      return advance(r.next, -1, `Got it: ${r.said.join(' · ')}. I filled ${r.said.length === 1 ? 'that' : 'those'} in.`);
    }
    if (q) {
      const hit = q.options.filter((o) => String(o.label).toLowerCase().includes(t) || t.includes(String(o.label).toLowerCase().split(' · ')[0]));
      if (hit.length) {
        setTurns((x) => x.slice(0, -1));
        if (q.multi) {
          setPending((pv) => [...new Set([...pv, ...hit.map((h) => h.value)])]);
          return pace.say(() => kai(`Ticked ${hit.map((h) => h.label).join(', ')}. Choose Continue when you’re ready.`));
        }
        return answer([hit[0].value]);
      }
      return pace.say(() => kai('I couldn’t match that to an option. Pick one above, or use my pick.'));
    }
    pace.say(() => kai(`I’ll keep that in mind. Choose ${p.createLabel} when you’re ready.`));
  };

  /* Rail */
  const steps = [...Q.map((x) => x.label), ...p.finalSteps];
  const current =
    phase === 'collect' ? (at >= 0 ? at : ready ? Q.length : Math.max(0, firstOpen(answers))) : phase === 'build' ? Q.length : phase === 'review' ? Q.length + 1 : phase === 'confirm' ? Q.length + 2 : steps.length;
  const fv = p.finalValues(phase);
  const values = [
    ...Q.map((x) => (answers[x.id]?.length ? `${typed.includes(x.id) ? '✦ ' : ''}${labelOf(x, answers[x.id]!)}` : answers[x.id] ? 'Skipped' : undefined)),
    phase === 'collect' || phase === 'build' ? '' : fv[0],
    phase === 'done' ? fv[1] : '',
    phase === 'done' ? fv[2] : '',
  ];
  const optionalSteps = Q.map((x, i) => (x.optional ? i : -1)).filter((i) => i >= 0);
  const reviewing = phase === 'review' || phase === 'confirm' || phase === 'done';

  const exit = () => {
    if (dirty && phase !== 'done' && Object.keys(answers).length) setLeaving(true);
    else p.onClose();
  };

  return (
    <>
      <AgentWorkspace
        title={p.title}
        context={p.context}
        onExit={exit}
        exitLabel={p.exitLabel}
        exitHint={`Back · ${p.exitLabel}`}
        headerExtra={
          <>
            {drafts.length > 0 && !Object.keys(answers).length ? (
              <DraftsMenu
                label={p.draftsLabel}
                intro={p.draftsIntro}
                rows={drafts.map((d) => ({
                  id: d.id,
                  title: d.title,
                  ready: d.built,
                  meta: `${d.built ? 'Drafted, not published yet' : 'Answers saved, not drafted yet'} · saved ${d.at}`,
                }))}
                onContinue={resume}
              />
            ) : savedAt ? (
              <span className="body-xs text-secondary" role="status">
                Draft saved at {savedAt} · not published
              </span>
            ) : null}
            <button type="button" className={cx('body-sm', g.formLink)} onClick={p.onForm}>
              Prefer a form? Switch to the form
            </button>
          </>
        }
        steps={steps}
        current={current}
        stepValues={values}
        optionalSteps={optionalSteps}
        stepDone={[...Q.map((x) => !isOpen(answers, x)), false, false, false]}
        onStep={(i) => {
          if (phase !== 'collect' || i >= Q.length) return;
          goTo(i);
        }}
        railActions={
          <>
            {phase === 'collect' || phase === 'build' ? (
              <button
                type="button"
                className={cx('label-md', gs.create, ready && phase === 'collect' && gs.createReady)}
                disabled={!ready || phase !== 'collect'}
                onClick={create}
                title={ready ? undefined : 'Answer the questions first'}
              >
                <Icon name="sparkles" size={16} />
                {p.createLabel}
              </button>
            ) : phase === 'done' ? (
              p.doneActions
            ) : (
              <Button variant="primary" icon={p.confirm.icon} className={gs.full} disabled={phase !== 'review' || p.confirm.disabled} title={p.confirm.disabled ? p.confirm.disabledTitle : undefined} onClick={askConfirm}>
                {p.confirm.railLabel}
              </Button>
            )}
            {phase !== 'done' && (
              <Button className={gs.full} disabled={!Object.keys(answers).length || phase === 'build' || (!dirty && !!savedAt)} onClick={saveDraft}>
                Save as draft
              </Button>
            )}
          </>
        }
        rail={p.rail(answers)}
        composer={{
          placeholder: p.placeholder,
          onSend: onType,
          disabled: pace.thinking || phase === 'build',
        }}
        scrollKey={`${turns.length}-${phase}-${at}-${pace.thinking}`}
      >
        <AgentThread>
          {turns.map((t) =>
            t.who === 'me' ? (
              <MeMsg key={t.id}>{t.node}</MeMsg>
            ) : t.review ? (
              reviewing && (
                <KaiMsg key={t.id}>
                  {p.review({
                    locked: phase !== 'review',
                    done: phase === 'done',
                  })}
                </KaiMsg>
              )
            ) : (
              <KaiMsg key={t.id}>{t.node}</KaiMsg>
            ),
          )}

          {q && !pace.thinking && (
            <KaiMsg>
              <p className="body-md text-primary" style={{ fontWeight: 600 }}>{q.ask}</p>
              {q.multi ? <p className="body-xs text-secondary">I ticked what I suggest. Change any, then choose Continue.</p> : q.why ? <p className="body-xs text-secondary">{q.why}</p> : null}
              <div className={g.twoCol}>
                <AnswerChips
                  key={q.id}
                  label={q.label}
                  multi={q.multi}
                  value={pending}
                  onToggle={(v) => setPending((pv) => (pv.includes(v) ? pv.filter((x) => x !== v) : [...pv, v]))}
                  onPick={answer}
                  options={q.options.map((o) => ({
                    ...o,
                    kai: q.suggest.includes(o.value) ? (o.kai ?? true) : undefined,
                  }))}
                  suggest={
                    q.multi || !q.suggest.length
                      ? undefined
                      : {
                          label: labelOf(q, q.suggest),
                          onPick: () => answer(q.suggest),
                        }
                  }
                  extra={
                    q.optional ? (
                      <Button size="sm" onClick={() => answer([])}>
                        Skip
                      </Button>
                    ) : undefined
                  }
                />
              </div>
            </KaiMsg>
          )}

          {phase === 'build' && (
            <KaiMsg>
              <p className="body-md text-primary">Starting now. You’ll see each step as I work.</p>
              <AgentLoader title={p.loader.title} steps={p.loader.steps(answers)} seconds={p.loader.seconds ?? 3.2} source={p.loader.source} onDone={built} />
            </KaiMsg>
          )}

          {phase === 'review' && !pace.thinking && p.followUps && p.followUps.some((f) => !asked.includes(f.id)) && (
            <div className={gs.actions} role="group" aria-label="Ask KAI about the draft">
              {p.followUps
                .filter((f) => !asked.includes(f.id))
                .map((f) => (
                  <Button
                    key={f.id}
                    size="sm"
                    variant="ai"
                    onClick={() => {
                      me(f.label);
                      setAsked((x) => [...x, f.id]);
                      pace.say(() => kai(f.run()));
                    }}
                  >
                    {f.label}
                  </Button>
                ))}
            </div>
          )}

          {phase === 'confirm' && (
            <KaiMsg>
              {p.confirm.prompt()}
              <div className={gs.actions}>
                <Button variant="primary" icon={p.confirm.icon} onClick={runConfirm} disabled={p.confirm.disabled}>
                  {p.confirm.confirmLabel}
                </Button>
                <Button
                  onClick={() => {
                    me('Not yet');
                    setPhase('review');
                    pace.say(() => kai('No problem. It stays a draft above; nothing is published.'));
                  }}
                >
                  Not yet
                </Button>
              </div>
            </KaiMsg>
          )}

          {pace.thinking && <KaiThinking />}
        </AgentThread>
      </AgentWorkspace>

      {leaving && (
        <LeaveModal
          title="Save as draft?"
          body={`Keep your answers and continue later from “${p.draftsLabel}”. Nothing is published.`}
          onSave={() => {
            saveDraft();
            p.onClose();
          }}
          onDiscard={p.onClose}
          onStay={() => setLeaving(false)}
        />
      )}
      {toast && <Toast tone="success" message={toast.message} action={toast.action} onClose={closeToast} />}
    </>
  );
}

/** `?form=1` keeps the old form reachable behind “Prefer a form? Switch to the form”. */
export function useFormMode() {
  const [params, setParams] = useSearchParams();
  const form = params.get('form') === '1';
  const set = (on: boolean) =>
    setParams(
      (pr) => {
        const n = new URLSearchParams(pr);
        if (on) n.set('form', '1');
        else n.delete('form');
        return n;
      },
      { replace: true },
    );
  return { form, toForm: () => set(true), toChat: () => set(false) };
}

/** In the form: the way back to the chat. */
export function ChatLink({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className={cx('body-sm', g.formLink)} onClick={onClick}>
      Prefer to talk it through? Switch to KAI
    </button>
  );
}
