import type { ReactNode } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import type { Opportunity, RequestRow } from '@/data/student/campus.sample';
import s from './campus.module.css';

export { s as campus };

/** Opportunity Card (Figma 170:361): Initials · Title + Status · Organisation · Details · KAI reason · Action. */
export function OppCard({
  o,
  action,
  onAction,
  status,
  pressed,
  onAsk,
}: {
  o: Opportunity;
  /** “Ask KAI” about this item: opens Campus with KAI with the item in context */
  onAsk?: () => void;
  /** Overrides the action label (e.g. "Going" after RSVP). */
  action?: string;
  onAction?: () => void;
  status?: Opportunity['status'];
  pressed?: boolean;
}) {
  const st = status ?? o.status;
  return (
    <article className={s.opp}>
      <span className={`label-md ${s.initials}`} aria-hidden="true">
        {o.initials}
      </span>
      <div className={s.oppText}>
        <p className={s.oppTitle}>
          <span className="label-md text-primary">{o.title}</span>
          {st && <Badge tone={st.tone}>{st.label}</Badge>}
        </p>
        <span className="body-sm text-secondary">{o.org}</span>
        <span className="body-xs text-tertiary">{o.details}</span>
        {o.reason && (
          <span className={`body-xs text-ai ${s.reason}`}>
            <Icon name="sparkles" size={12} />
            {o.reason}
          </span>
        )}
      </div>
      <span className={s.oppActions}>
        {onAsk && (
          <Button size="sm" variant="ai" onClick={onAsk} aria-label={`Ask KAI about ${o.title}`}>
            Ask KAI
          </Button>
        )}
        <Button size="sm" icon={pressed ? 'check' : undefined} aria-pressed={pressed} onClick={onAction} aria-label={`${action ?? o.action}: ${o.title}`}>
          {action ?? o.action}
        </Button>
      </span>
    </article>
  );
}

export function ReqRows({ rows, action }: { rows: RequestRow[]; action?: (r: RequestRow) => ReactNode }) {
  return (
    <ul className={s.list}>
      {rows.map((r) => (
        <li key={r.id + r.title} className={s.row}>
          <span className={s.tile}>
            <Icon name={r.icon} size={16} />
          </span>
          <span className={s.rowText}>
            <span className="label-md text-primary">{r.title}</span>
            <span className="body-xs text-tertiary">{r.meta}</span>
          </span>
          <Badge tone={r.status.tone}>{r.status.label}</Badge>
          {action?.(r)}
        </li>
      ))}
    </ul>
  );
}

export function KV({ rows }: { rows: { label: string; value: ReactNode; tone?: string }[] }) {
  return (
    <dl className={s.kv}>
      {rows.map((r) => (
        <div key={r.label}>
          <dt className="body-sm text-secondary">{r.label}</dt>
          <dd className={`body-sm ${r.tone ?? 'text-primary'}`}>{r.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function AiStrip({ children, link }: { children: ReactNode; link?: { label: string; onClick: () => void } }) {
  return (
    <div className={s.aiStrip}>
      <Icon name="sparkles" size={14} />
      <p className="body-sm text-primary">{children}</p>
      {link && (
        <button type="button" className={`label-sm text-link ${s.linkBtn}`} onClick={link.onClick}>
          {link.label}
        </button>
      )}
    </div>
  );
}

export function SampleNote({ what }: { what: string }) {
  return (
    <div className={s.sample} role="note">
      <Icon name="alert" size={14} />
      <p className="body-xs">Sample data: {what} isn’t in the HTML prototype yet. Confirm with the product team.</p>
    </div>
  );
}
