import { useEffect, useId, useRef, useState } from 'react';
import { Copy01Icon } from '@hugeicons/core-free-icons';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import type { AgentReply } from './agent';
import s from './AskKai.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

export type AgentState = {
  status: 'pending' | 'editing' | 'done' | 'cancelled';
  /** Plan steps as edited by the person ("Edit first") */
  edited?: string[];
  /** Draft text as edited by the person */
  draftText?: string;
  /** Confirmed with “Edit first” rather than “Confirm” */
  via?: 'edit';
};

type Props = {
  reply: AgentReply;
  state: AgentState;
  onChange: (next: AgentState) => void;
  onConfirm: (steps: string[], via?: 'edit') => void;
  onNavigate: () => void;
};

/** Ask KAI action preview, multi-step plan, draft reply and guardrail replies (see agent.ts). */
export function AgentView({ reply, state, onChange, onConfirm, onNavigate }: Props) {
  if (reply.kind === 'refuse' || reply.kind === 'notfound')
    return (
      <div className={s.answer} role={reply.kind === 'refuse' ? 'note' : undefined}>
        <p className="body-sm text-primary">{reply.text}</p>
        <p className={cx('body-xs text-tertiary', s.source)}>Source: {reply.source}</p>
      </div>
    );
  if (reply.kind === 'plan') return <PlanView reply={reply} state={state} onChange={onChange} onConfirm={onConfirm} onNavigate={onNavigate} />;
  return <PreviewView reply={reply} state={state} onChange={onChange} onConfirm={onConfirm} onNavigate={onNavigate} />;
}

function Decision({ onConfirm, onEdit, onCancel, confirmLabel = 'Confirm' }: { onConfirm: () => void; onEdit?: () => void; onCancel: () => void; confirmLabel?: string }) {
  return (
    <div className={s.actions} role="group" aria-label="Your decision">
      <Button variant="primary" icon="check" className={s.compact} onClick={onConfirm}>
        {confirmLabel}
      </Button>
      {onEdit && (
        <Button icon="edit" className={s.compact} onClick={onEdit}>
          Edit first
        </Button>
      )}
      <Button icon={null} className={s.compact} onClick={onCancel}>
        Cancel
      </Button>
    </div>
  );
}

function PlanView({ reply, state, onChange, onConfirm, onNavigate }: Props & { reply: Extract<AgentReply, { kind: 'plan' }> }) {
  const steps = state.edited ?? reply.plan.map((p) => p.text);
  const one = reply.plan.length === 1;
  if (state.status === 'cancelled')
    return (
      <div className={s.answer}>
        <p className="body-sm text-primary">Cancelled. Nothing was changed.</p>
        <p className={cx('body-xs text-tertiary', s.source)}>Source: Action plan</p>
      </div>
    );
  if (state.status === 'done')
    return (
      <div className={s.answer}>
        <p className={cx('label-md', s.doneHead)}>
          <Icon name="check" size={16} /> Done{reply.after.some((a) => a.to.includes('tab=log')) ? ' (sample run):' : ''}
        </p>
        <ol className={s.planList}>
          {steps.map((t) => (
            <li key={t} className={s.planDone}>
              <span className={s.planTick} aria-hidden="true">
                <Icon name="check" size={12} />
              </span>
              <span className="body-sm text-primary">
                {t}
                <span className="visually-hidden"> · done</span>
              </span>
            </li>
          ))}
        </ol>
        <p className="body-xs text-secondary">
          {reply.after.some((a) => a.to.includes('tab=log'))
            ? 'Each step is in the KAI activity log with its source and outcome.'
            : 'Logged in your AI use log as type, place and time only.'}
        </p>
        <div className={s.actions}>
          {reply.after.map((a) => (
            <Button key={a.to} to={a.to} onClick={onNavigate} className={s.compact} icon="arrow-right">
              {a.label}
            </Button>
          ))}
        </div>
      </div>
    );
  return (
    <div className={s.answer}>
      <p className="body-sm text-primary">{one ? 'Before I do this:' : 'Here is my plan. Nothing changes until you confirm:'}</p>
      {state.status === 'editing' ? (
        <ol className={s.planList}>
          {steps.map((t, i) => (
            <li key={i} className={s.planStep}>
              <span className={cx('label-sm', s.planNum)}>{i + 1}</span>
              <textarea
                className={cx('body-sm', s.planInput)}
                value={t}
                rows={2}
                aria-label={`Step ${i + 1}`}
                onChange={(e) => onChange({ ...state, edited: steps.map((x, k) => (k === i ? e.target.value : x)) })}
              />
            </li>
          ))}
        </ol>
      ) : (
        <ol className={s.planList}>
          {reply.plan.map((p, i) => (
            <li key={i} className={s.planStep}>
              <span className={cx('label-sm', s.planNum)}>{i + 1}</span>
              <span className={s.planText}>
                <span className="body-sm text-primary">{steps[i]}</span>
                <span className="body-xs text-tertiary">
                  uses {p.tool}
                  {p.target ? ` · ${p.target}` : ''}
                </span>
              </span>
            </li>
          ))}
        </ol>
      )}
      <p className={cx('body-xs text-secondary', s.checked)}>
        <Icon name="shield" size={14} />
        {reply.checked}
      </p>
      <p className={cx('body-xs text-tertiary', s.source)}>
        Source: Action plan · {reply.plan.length} {one ? 'step' : 'steps'} · needs your confirmation
      </p>
      {state.status === 'editing' ? (
        <Decision confirmLabel="Confirm edited plan" onConfirm={() => onConfirm(steps.filter((x) => x.trim()))} onCancel={() => onChange({ status: 'cancelled' })} />
      ) : (
        <Decision onConfirm={() => onConfirm(steps)} onEdit={() => onChange({ ...state, status: 'editing', edited: steps })} onCancel={() => onChange({ status: 'cancelled' })} />
      )}
    </div>
  );
}

function PreviewView({ reply, state, onChange, onConfirm, onNavigate }: Props & { reply: Extract<AgentReply, { kind: 'preview' }> }) {
  const [copied, setCopied] = useState(false);
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const areaId = useId();
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(t);
  }, [copied]);
  useEffect(() => {
    if (state.status === 'editing') areaRef.current?.focus();
  }, [state.status]);

  if (state.status === 'cancelled')
    return (
      <div className={s.answer}>
        <p className="body-sm text-primary">Cancelled. Nothing was changed.</p>
        <p className={cx('body-xs text-tertiary', s.source)}>Source: Action preview</p>
      </div>
    );

  if ((state.status === 'done' || state.status === 'editing') && reply.mode === 'draft' && reply.draft) {
    const text = state.draftText ?? reply.draft.body;
    return (
      <div className={s.answer}>
        <p className="body-sm text-primary">
          {state.status === 'editing'
            ? 'Here is the draft. Edit it below, then copy it into your message. Nothing has been sent.'
            : 'Draft ready. Nothing has been sent; copy it into your message when you are happy with it.'}
        </p>
        <section className={s.draft} aria-label="Draft reply">
          <div className={s.draftHead}>
            <label htmlFor={areaId} className="caption-overline text-ai">
              To {reply.draft.to}
            </label>
            <Badge tone="ai">Draft · not sent</Badge>
          </div>
          <textarea
            id={areaId}
            ref={areaRef}
            className={cx('body-sm', s.draftArea)}
            rows={6}
            value={text}
            onChange={(e) => onChange({ ...state, draftText: e.target.value })}
          />
        </section>
        <p className={cx('body-xs text-tertiary', s.source)}>Source: Draft · not sent</p>
        <div className={s.actions}>
          <Button
            className={s.compact}
            icon={copied ? 'check' : Copy01Icon}
            aria-live="polite"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(text);
              } catch {
                /* clipboard may be blocked; the label still confirms */
              }
              setCopied(true);
            }}
          >
            {copied ? 'Copied' : 'Copy draft'}
          </Button>
          <Button to={reply.draft.reviewTo} onClick={onNavigate} className={s.compact} icon="arrow-right">
            {reply.draft.reviewLabel}
          </Button>
        </div>
      </div>
    );
  }

  if (state.status === 'done')
    return (
      <div className={s.answer}>
        <p className="body-sm text-primary">
          {state.via === 'edit' ? 'Opened for editing. Nothing is generated or saved until you continue.' : 'Done: opened. Nothing is saved until you confirm inside the workflow.'}
        </p>
        <p className={cx('body-xs text-tertiary', s.source)}>Source: Action · {reply.openLabel}</p>
        {reply.to && (
          <div className={s.actions}>
            <Button to={reply.to} onClick={onNavigate} className={s.compact} icon="arrow-right">
              Open {reply.openLabel} again
            </Button>
          </div>
        )}
      </div>
    );

  return (
    <div className={s.answer}>
      <p className="body-sm text-primary">Before I do this: {reply.what}</p>
      <p className={cx('body-xs text-tertiary', s.source)}>Source: Action preview · needs your confirmation</p>
      <Decision
        onConfirm={() => onConfirm([])}
        onEdit={reply.mode === 'draft' ? () => onChange({ ...state, status: 'editing' }) : () => onConfirm([], 'edit')}
        onCancel={() => onChange({ status: 'cancelled' })}
      />
    </div>
  );
}
