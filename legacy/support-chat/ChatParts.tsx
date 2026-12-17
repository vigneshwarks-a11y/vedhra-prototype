import { useId, useRef, useState, type FormEvent } from 'react';
import { Attachment01Icon } from '@hugeicons/core-free-icons';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { teams, type RequestDraft } from '@/data/support.sample';
import s from '../Support.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

/* ── Avatars ── */
export function KaiAvatar() {
  return (
    <span className={s.avatar} aria-hidden="true">
      <Icon name="sparkles" size={14} />
    </span>
  );
}

export function PersonAvatar({ initials }: { initials: string }) {
  return (
    <span className={cx(s.avatar, s.avatarPerson, 'label-sm')} aria-hidden="true">
      {initials}
    </span>
  );
}

/* ── Request card, filled by KAI. The faculty checks it, can edit it, and sends it with one tap. ── */
export function RequestCard({
  draft,
  state,
  srId,
  primary,
  disabled,
  onSend,
  onEdit,
  onSave,
  onCancel,
}: {
  draft: RequestDraft;
  state: 'draft' | 'editing' | 'sent';
  srId?: string;
  /** Only the latest unsent request carries the view's Primary button */
  primary: boolean;
  disabled: boolean;
  onSend: () => void;
  onEdit: () => void;
  onSave: (d: RequestDraft) => void;
  onCancel: () => void;
}) {
  const team = teams[draft.team];
  const headId = useId();
  const [form, setForm] = useState({ subject: draft.subject, details: draft.details, priority: draft.priority });
  const [error, setError] = useState(false);

  const save = (e: FormEvent) => {
    e.preventDefault();
    if (!form.subject.trim()) return setError(true);
    setError(false);
    onSave({ ...draft, subject: form.subject.trim(), details: form.details.trim(), priority: form.priority.trim() || 'Normal' });
  };

  const head = (
    <div className={s.requestHead}>
      <h3 id={headId} className="label-md text-primary">
        Request to {team.label}
      </h3>
      <Badge tone="ai">✦ Filled by KAI</Badge>
    </div>
  );

  if (state === 'editing') {
    const field = (key: 'subject' | 'details' | 'priority', label: string) => {
      const id = `${headId}-${key}`;
      const invalid = key === 'subject' && error;
      return (
        <div className={cx(s.field, s.fieldEdit)}>
          <label htmlFor={id} className="body-xs text-secondary">
            {label}
          </label>
          <input
            id={id}
            className={cx('body-sm', s.fieldInput)}
            value={form[key]}
            aria-invalid={invalid || undefined}
            aria-describedby={invalid ? `${id}-err` : undefined}
            onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
          />
          {invalid && (
            <p id={`${id}-err`} className={cx('body-xs', s.fieldError)}>
              Add a subject so {team.short} knows what this is about.
            </p>
          )}
        </div>
      );
    };
    return (
      <form className={s.request} aria-labelledby={headId} onSubmit={save}>
        {head}
        {field('subject', 'Subject')}
        {field('details', 'Details')}
        <div className={s.field}>
          <span className="body-xs text-secondary">Attached</span>
          <span className="body-sm text-primary">{draft.attached}</span>
        </div>
        {field('priority', 'Priority')}
        <div className={s.actions}>
          <Button type="submit" size="sm" variant="primary" icon="check" className={s.compact}>
            Save changes
          </Button>
          <Button size="sm" className={s.compact} onClick={onCancel}>
            Cancel
          </Button>
        </div>
      </form>
    );
  }

  return (
    <>
      <section className={s.request} aria-labelledby={headId}>
        {head}
        <dl className={s.fields}>
          {(
            [
              ['Subject', draft.subject],
              ['Details', draft.details],
              ['Attached', draft.attached],
              ['Priority', draft.priority],
            ] as const
          ).map(([k, v]) => (
            <div key={k} className={s.field}>
              <dt className="body-xs">{k}</dt>
              <dd className="body-sm">{v}</dd>
            </div>
          ))}
        </dl>
      </section>
      {state === 'sent' ? (
        <p className={cx('body-xs', s.sentLine)}>
          <Icon name="check" size={14} />
          Sent as {srId} to the {team.desk} (local)
        </p>
      ) : (
        <div className={s.actions}>
          <Button size="sm" variant={primary ? 'primary' : 'secondary'} icon="send" className={s.compact} onClick={onSend} disabled={disabled}>
            Send request
          </Button>
          <Button size="sm" icon="edit" className={s.compact} onClick={onEdit} disabled={disabled}>
            Edit
          </Button>
        </div>
      )}
    </>
  );
}

/* ── Composer: text, attach, voice, Send (AI button) ── */
export function Composer({
  placeholder,
  busy,
  onSend,
  listenSample,
}: {
  placeholder: string;
  busy: boolean;
  onSend: (text: string, files: string[]) => void;
  /** What the simulated voice input "hears" */
  listenSample: string;
}) {
  const [text, setText] = useState('');
  const [files, setFiles] = useState<string[]>([]);
  const [listening, setListening] = useState(false);
  const listenTimer = useRef<number>();
  const fileRef = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const hintId = useId();
  const empty = !text.trim() && files.length === 0;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (busy || empty) return document.getElementById(inputId)?.focus();
    onSend(text.trim(), files);
    setText('');
    setFiles([]);
  };

  const toggleMic = () => {
    if (listening) {
      window.clearTimeout(listenTimer.current);
      return setListening(false);
    }
    setListening(true);
    listenTimer.current = window.setTimeout(() => {
      setListening(false);
      setText((t) => (t ? `${t} ${listenSample}` : listenSample));
      document.getElementById(inputId)?.focus();
    }, 1800);
  };

  return (
    <form className={s.composerWrap} onSubmit={submit}>
      {files.length > 0 && (
        <ul className={s.attachments} aria-label="Files to send">
          {files.map((f) => (
            <li key={f} className={cx('label-sm', s.attachment)}>
              <Icon name="file" size={12} />
              {f}
              <button type="button" aria-label={`Remove ${f}`} onClick={() => setFiles((all) => all.filter((x) => x !== f))}>
                <Icon name="close" size={12} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className={s.composer}>
        <label htmlFor={inputId} className="visually-hidden">
          Message
        </label>
        <input
          id={inputId}
          className={cx('body-sm', s.composerInput)}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={listening ? 'Listening…' : placeholder}
          autoComplete="off"
          aria-describedby={busy ? hintId : undefined}
        />
        <input
          ref={fileRef}
          type="file"
          multiple
          hidden
          onChange={(e) => {
            const names = Array.from(e.target.files ?? []).map((f) => f.name);
            setFiles((all) => [...all, ...names.filter((n) => !all.includes(n))]);
            e.target.value = '';
          }}
        />
        <button type="button" className={s.tool} aria-label="Attach a file" onClick={() => fileRef.current?.click()}>
          <Icon name={Attachment01Icon} size={16} />
        </button>
        <button
          type="button"
          className={cx(s.tool, listening && s.toolOn)}
          aria-label={listening ? 'Stop voice input' : 'Speak your message'}
          aria-pressed={listening}
          onClick={toggleMic}
        >
          <Icon name="mic" size={16} />
        </button>
        <Button type="submit" size="sm" variant="ai" icon="send" className={s.compact} disabled={busy || empty} aria-describedby={hintId}>
          Send
        </Button>
      </div>
      <p id={hintId} className={cx('body-xs', s.hint, !busy && 'visually-hidden')} aria-live="polite">
        {busy ? 'Wait for the reply before sending the next message.' : 'Type a message or attach a file to send.'}
      </p>
    </form>
  );
}

/* ── "Ramesh is typing" ── */
export function Typing({ name }: { name: string }) {
  return (
    <p className={cx('body-xs', s.typing)} role="status">
      <span className={s.dots} aria-hidden="true">
        <span />
        <span />
        <span />
      </span>
      {name} is typing…
    </p>
  );
}
