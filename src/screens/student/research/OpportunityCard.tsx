import type { ReactNode } from 'react';
import { InfoTip } from '@/components/InfoTip';
import { Badge, type BadgeTone } from '@/components/primitives';
import s from './research.module.css';

/**
 * Opportunity Card (Figma 170:361): Initials · Title + Status · Organisation · Details · KAI reason · Action.
 * Built locally for Research; candidate for src/components once Internships/Placements need it.
 */
export function OpportunityCard({
  initials,
  title,
  organisation,
  status,
  reason,
  action,
}: {
  initials: string;
  title: string;
  organisation: string;
  status: { label: string; tone: BadgeTone };
  reason?: string;
  action: ReactNode;
}) {
  return (
    <article className={s.opp} aria-label={title}>
      <span className={`label-md ${s.initials}`} aria-hidden="true">
        {initials}
      </span>
      <div className={s.oppBody}>
        <div className={s.oppTitle}>
          <h3 className="label-md text-primary" style={{ margin: 0 }}>
            {title}
          </h3>
          <Badge tone={status.tone}>{status.label}</Badge>
          {reason && <InfoTip label="Why KAI picked this">{reason}</InfoTip>}
        </div>
        <p className="body-sm text-secondary">{organisation}</p>
      </div>
      {action}
    </article>
  );
}
