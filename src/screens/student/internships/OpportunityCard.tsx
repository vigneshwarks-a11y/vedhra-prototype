import type { ReactNode } from 'react';
import { Icon } from '@/components/Icon';
import { Badge, type BadgeTone } from '@/components/primitives';
import s from '../career/career.module.css';

/** Opportunity Card (Figma 170:361): Initials · Title · Organisation · Details · Status · KAI reason · Action. Built locally. */
export function OpportunityCard({
  initials,
  title,
  org,
  details,
  status,
  reason,
  action,
}: {
  initials: string;
  title: string;
  org: string;
  details: string;
  status?: { label: string; tone: BadgeTone };
  reason?: string;
  action: ReactNode;
}) {
  return (
    <article className={s.opp}>
      <span className={`label-md ${s.oppInit}`} aria-hidden="true">
        {initials}
      </span>
      <div className={s.grow}>
        <span className={s.oppTitle}>
          <h3 className="label-md text-primary" style={{ margin: 0 }}>
            {title}
          </h3>
          {status && <Badge tone={status.tone}>{status.label}</Badge>}
        </span>
        <span className="body-sm text-secondary">{org}</span>
        <span className="body-xs text-tertiary">{details}</span>
        {reason && (
          <span className={`label-sm ${s.reason}`}>
            <Icon name="sparkles" size={12} />
            {reason}
          </span>
        )}
      </div>
      {action}
    </article>
  );
}
