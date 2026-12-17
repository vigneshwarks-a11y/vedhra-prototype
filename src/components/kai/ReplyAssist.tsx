import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon, type IconName } from '@/components/Icon';
import { IconButton } from '@/components/primitives';
import s from './kai.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

/** draft = KAI writes into the box; check = KAI answers in a note above the box (e.g. "Check what's missing"). */
export type AssistAction =
  | { id: string; label: string; kind: 'draft'; icon?: IconName; draft: () => string }
  | { id: string; label: string; kind: 'check'; icon?: IconName; check: () => string };

/** Generic "Make it more formal" pass for the sample drafts. */
export function formalize(t: string) {
  return t
    .replace(/^Hi ([^,]+),/, 'Dear $1,')
    .replace(/^Hi,/, 'Dear colleague,')
    .replace(/I’ve/g, 'I have')
    .replace(/I’ll/g, 'I will')
    .replace(/haven’t/g, 'have not')
    .replace(/can’t/g, 'cannot')
    .replace(/don’t/g, 'do not')
    .replace(/Here’s/g, 'Here is')
    .replace(/it’s/g, 'it is')
    .replace(/Thanks,\n/, 'Kind regards,\n');
}
/** Keeps greeting, the first sentence of the body, and the sign-off. */
export function shorten(t: string) {
  const parts = t.split('\n\n');
  if (parts.length < 3) {
    const first = (t.match(/^.*?[.?!](\s|$)/) ?? [t])[0].trim();
    return first || t;
  }
  const body = parts.slice(1, -1).join(' ');
  const firstSentence = (body.match(/^.*?[.?!](\s|$)/) ?? [body])[0].trim();
  return `${parts[0]}\n\n${firstSentence}\n\n${parts[parts.length - 1]}`;
}

/**
 * KAI reply help: suggestion chips that draft or check, a message box, and an "edited by you" strip
 * with Undo. After a draft, the chips become Make it shorter / Make it more formal. KAI never sends;
 * the caller's footer holds the send button.
 */
export function ReplyAssist({
  id,
  label,
  value,
  onChange,
  actions,
  placeholder = 'Write your message, or pick a KAI suggestion above…',
  footer,
  note,
  draftSource = 'this conversation',
  autoDraft,
  extraRefine,
}: {
  id: string;
  label: ReactNode;
  value: string;
  onChange: (text: string, meta: { kai: boolean }) => void;
  actions: AssistAction[];
  placeholder?: string;
  /** Rendered in the box's bottom bar (attach, send…). */
  footer?: ReactNode;
  /** Small line under the box, e.g. who receives it. */
  note?: ReactNode;
  /** "Drafted by KAI from {draftSource}" */
  draftSource?: string;
  /** Run this draft action once on mount (e.g. after choosing Approve). */
  autoDraft?: string;
  extraRefine?: AssistAction[];
}) {
  const [busy, setBusy] = useState(false);
  const [kai, setKai] = useState(false);
  const [edited, setEdited] = useState(false);
  const [prev, setPrev] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const boxRef = useRef<HTMLTextAreaElement>(null);
  const timer = useRef<number>();
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    const b = boxRef.current;
    if (!b) return;
    b.style.height = 'auto';
    b.style.height = `${Math.min(320, Math.max(110, b.scrollHeight + 2))}px`;
  }, [value]);

  const write = (fn: () => string) => {
    setBusy(true);
    timer.current = window.setTimeout(() => {
      setBusy(false);
      setPrev(value);
      onChange(fn(), { kai: true });
      setKai(true);
      setEdited(false);
      requestAnimationFrame(() => {
        const b = boxRef.current;
        if (b) {
          b.focus();
          b.setSelectionRange(b.value.length, b.value.length);
        }
      });
    }, 550);
  };
  const run = (a: AssistAction) => {
    if (busy) return;
    if (a.kind === 'check') setInfo(a.check());
    else write(a.draft);
  };
  useEffect(() => {
    const a = autoDraft ? actions.find((x) => x.id === autoDraft) : undefined;
    if (a) run(a);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const refine: AssistAction[] = [
    { id: 'shorter', label: 'Make it shorter', kind: 'draft', icon: 'edit', draft: () => shorten(value) },
    { id: 'formal', label: 'Make it more formal', kind: 'draft', icon: 'edit', draft: () => formalize(value) },
    ...(extraRefine ?? []),
    ...actions.filter((a) => a.kind === 'check'),
  ];
  const shown = kai ? refine : actions;

  return (
    <div className={s.assist}>
      <label className="label-md text-primary" htmlFor={id}>
        {label}
      </label>
      <div className={s.assistChips} role="group" aria-label="KAI suggestions">
        <Icon name="sparkles" size={16} />
        {shown.map((a) => (
          <button key={a.id} type="button" className={cx('label-sm', s.chip)} disabled={busy} onClick={() => run(a)}>
            <Icon name={a.icon ?? (a.kind === 'check' ? 'search' : 'edit')} size={14} />
            {a.label}
          </button>
        ))}
      </div>
      {info && (
        <div className={s.assistInfo}>
          <Icon name="sparkles" size={16} />
          <div className={s.grow}>
            <p className="body-sm text-primary">{info}</p>
            <p className="body-xs text-tertiary">from {draftSource}</p>
          </div>
          <IconButton icon="close" iconSize={16} aria-label="Dismiss" onClick={() => setInfo(null)} />
        </div>
      )}
      <div className={s.assistBox}>
        <textarea
          id={id}
          ref={boxRef}
          rows={5}
          className="body-sm"
          placeholder={placeholder}
          value={value}
          aria-busy={busy || undefined}
          onChange={(e) => {
            if (kai) setEdited(true);
            onChange(e.target.value, { kai });
          }}
        />
        {busy ? (
          <div className={cx('body-xs', s.assistKai)} role="status">
            <Icon name="sparkles" size={14} />
            <span>KAI is drafting from {draftSource}…</span>
          </div>
        ) : (
          kai && (
            <div className={cx('body-xs', s.assistKai)}>
              <Icon name="sparkles" size={14} />
              <span>{edited ? 'Drafted by KAI, edited by you.' : `Drafted by KAI from ${draftSource}. Check it before sending.`}</span>
              <button
                type="button"
                className="label-sm text-link"
                onClick={() => {
                  onChange(prev ?? '', { kai: false });
                  setKai(false);
                  setPrev(null);
                  boxRef.current?.focus();
                }}
              >
                Undo
              </button>
            </div>
          )
        )}
        {footer && <div className={s.assistFoot}>{footer}</div>}
      </div>
      {note && <p className="body-xs text-tertiary">{note}</p>}
    </div>
  );
}
