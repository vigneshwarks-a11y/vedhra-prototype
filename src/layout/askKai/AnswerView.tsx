import { useEffect, useState } from 'react';
import { Copy01Icon, Mail01Icon } from '@hugeicons/core-free-icons';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { flowFor } from './handoff';
import { BLOCKED_FOOTNOTE, type Answer, type AnswerAction, type Blocked } from './answers.sample';
import s from './AskKai.module.css';

export type DraftState = Record<number, 'working' | 'done'>;

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

function answerAsText(a: Answer) {
  const lines = [a.intro];
  a.groups?.forEach((g) => {
    lines.push('', g.title);
    g.items.forEach((item) => lines.push(`· ${item}`));
  });
  a.bullets?.forEach((b) => lines.push(`· ${b}`));
  if (a.draft) lines.push('', `${a.draft.label} · ${a.draft.to}`, a.draft.body);
  lines.push('', `Sources: ${a.sources.join(', ')}`, `Updated ${a.updated}`);
  return lines.join('\n');
}

type ActionsProps = {
  actions: AnswerAction[];
  drafts: DraftState;
  onDraft: (actionIndex: number) => void;
  onNavigate: () => void;
  /** A link that opens a KAI agent flow: the chat hands off to it (closes, opens the flow pre-filled). */
  onHandoff?: (to: string) => void;
  children?: React.ReactNode;
};

/** Action row: AI draft buttons, link buttons, and any extra buttons (Copy). Drafts are listed below once made. */
function Actions({ actions, drafts, onDraft, onNavigate, onHandoff, children }: ActionsProps) {
  const made = actions.map((a, i) => ({ a, i })).filter(({ a, i }) => a.kind === 'draft' && drafts[i] === 'done');
  return (
    <>
      <div className={s.actions}>
        {actions.map((a, i) => {
          if (a.kind === 'link') {
            const flow = flowFor(a.to);
            if (flow && onHandoff)
              return (
                <Button key={a.label} variant="ai" icon="sparkles" className={cx(s.compact, s.handoff)} onClick={() => onHandoff(a.to)} title={`Opens ${flow}. KAI asks the rest there; nothing is created until you confirm.`}>
                  {a.label}
                </Button>
              );
            return (
              <Button key={a.label} to={a.to} onClick={onNavigate} className={s.compact} icon={null}>
                {a.label}
              </Button>
            );
          }
          const state = drafts[i];
          const icon = state === 'done' ? 'check' : a.look === 'mail' ? Mail01Icon : 'sparkles';
          return (
            <Button
              key={a.label}
              variant={a.look === 'mail' ? 'secondary' : 'ai'}
              icon={icon}
              className={s.compact}
              disabled={!!state}
              aria-busy={state === 'working' || undefined}
              onClick={() => onDraft(i)}
            >
              {state === 'working' ? 'Drafting…' : state === 'done' ? a.doneLabel : a.label}
            </Button>
          );
        })}
        {children}
      </div>
      {made.map(({ a, i }) =>
        a.kind === 'draft' ? (
          <section key={i} className={s.draftList} aria-label={a.doneLabel}>
            <div className={s.draftHead}>
              <span className="label-md text-primary">{a.doneLabel}</span>
              <Badge tone="ai">Draft · not sent</Badge>
            </div>
            <ul className={s.draftItems}>
              {a.drafts.map((d) => (
                <li key={d.to} className={s.draftItem}>
                  <span className="label-sm text-primary">To {d.to}</span>
                  <span className="body-xs text-secondary">{d.body}</span>
                </li>
              ))}
            </ul>
            <p className="body-xs text-secondary">Nothing has been sent. Review, edit and send each one yourself.</p>
            <div>
              <Button to={a.reviewTo} onClick={onNavigate} className={s.compact} icon="arrow-right">
                {a.reviewLabel}
              </Button>
            </div>
          </section>
        ) : null,
      )}
    </>
  );
}

type AnswerProps = {
  answer: Answer;
  /** Follow-ups show only under the latest answer */
  latest: boolean;
  busy: boolean;
  drafts: DraftState;
  onDraft: (actionIndex: number) => void;
  onFollowUp: (q: string) => void;
  onNavigate: () => void;
  onHandoff?: (to: string) => void;
};

/** K02 Ask KAI · Answer (Figma 91:8267) */
export function AnswerView({ answer, latest, busy, drafts, onDraft, onFollowUp, onNavigate, onHandoff }: AnswerProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(t);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(answerAsText(answer));
    } catch {
      /* clipboard can be blocked; the label still confirms the action */
    }
    setCopied(true);
  };

  return (
    <div className={s.answer}>
      <p className="body-md text-primary">{answer.intro}</p>

      {answer.groups?.map((g) => (
        <section key={g.title} className={s.group} aria-label={g.title}>
          <h3 className="label-md text-primary">{g.title}</h3>
          <ul className={s.groupList}>
            {g.items.map((item) => (
              <li key={item} className={cx('body-sm text-secondary', s.groupItem)}>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {answer.bullets && (
        <ul className={s.bullets}>
          {answer.bullets.map((b) => (
            <li key={b} className="body-sm text-primary">
              {b}
            </li>
          ))}
        </ul>
      )}

      {answer.draft && (
        <section className={s.draft} aria-label={answer.draft.label}>
          <div className={s.draftHead}>
            <span className="caption-overline text-ai">{answer.draft.label}</span>
            <Badge tone="ai">Draft · not sent</Badge>
          </div>
          <p className="body-xs text-secondary">To {answer.draft.to}</p>
          <p className={cx('body-sm text-primary', s.preWrap)}>{answer.draft.body}</p>
        </section>
      )}

      <div className={s.block}>
        <h3 className="caption-overline text-tertiary">Sources</h3>
        <ul className={s.chips}>
          {answer.sources.map((src) => (
            <li key={src}>
              <Badge>{src}</Badge>
            </li>
          ))}
        </ul>
      </div>
      <p className="body-xs text-tertiary">
        Updated {answer.updated} · {answer.note}
      </p>

      <Actions actions={answer.actions} drafts={drafts} onDraft={onDraft} onNavigate={onNavigate} onHandoff={onHandoff}>
        <Button className={s.compact} icon={copied ? 'check' : Copy01Icon} onClick={copy} aria-live="polite">
          {copied ? 'Copied' : 'Copy'}
        </Button>
      </Actions>

      {latest && answer.followUps.length > 0 && (
        <div className={s.block}>
          <h3 className="caption-overline text-tertiary">Follow up</h3>
          <div className={s.followUps} role="group" aria-label="Follow-up questions">
            {answer.followUps.map((f) => (
              <button
                key={f}
                type="button"
                className={cx('label-sm', s.followUp)}
                onClick={() => onFollowUp(f)}
                disabled={busy}
                title={busy ? 'Wait for the current answer' : undefined}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

type BlockedProps = {
  reply: Blocked;
  drafts: DraftState;
  onDraft: (actionIndex: number) => void;
  onNavigate: () => void;
  onHandoff?: (to: string) => void;
};

/** K04 Ask KAI · Can't answer (Figma 91:9258) */
export function BlockedView({ reply, drafts, onDraft, onNavigate, onHandoff }: BlockedProps) {
  return (
    <div className={s.answer}>
      <div className={s.blocked} role="note">
        <p className={cx('label-md', s.blockedHead)}>
          <Icon name="alert" size={16} />
          KAI can’t answer this one
        </p>
        <p className="body-sm text-primary">{reply.reason}</p>
      </div>
      <p className="body-xs text-tertiary">{BLOCKED_FOOTNOTE}</p>
      <Actions actions={reply.actions} drafts={drafts} onDraft={onDraft} onNavigate={onNavigate} onHandoff={onHandoff} />
    </div>
  );
}

/** K03 Ask KAI · Thinking (Figma 91:8355): what KAI is reading, then skeleton lines */
export function ThinkingView({ step }: { step: string }) {
  return (
    <div className={s.thinking} aria-busy="true">
      <p className={cx('body-sm text-secondary', s.thinkingLine)}>
        <Icon name="sparkles" size={16} />
        {step}…
      </p>
      <div className={s.skeleton} aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
      </div>
    </div>
  );
}
