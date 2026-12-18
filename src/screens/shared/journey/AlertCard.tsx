import { Link } from 'react-router-dom';
import { Button } from '@/components/Button';
import { InfoTip } from '@/components/InfoTip';
import { Badge, type BadgeTone } from '@/components/primitives';
import w from './work.module.css';

/**
 * A KAI alert on a faculty or student Home, kept short: title, one line, one action. The five parts of the insight
 * (evidence and source, impact, who is responsible, escalation) sit behind the info button.
 */
export type PortalAlert = {
  id: string;
  title: string;
  line: string;
  status?: string;
  statusTone?: BadgeTone;
  why: { evidence: string; source: string; impact: string; responsible: string; escalation: string };
  action?: { label: string; to?: string; onClick?: () => void };
  secondary?: { label: string; to?: string; onClick?: () => void };
};

export function AlertCard({ a }: { a: PortalAlert }) {
  return (
    <article className={w.alert} aria-label={a.title}>
      <div className={w.alertTop}>
        <Badge tone={a.statusTone ?? 'ai'}>{a.status ?? 'KAI alert'}</Badge>
        <span className={w.spacer} />
        <InfoTip label="Why KAI raised this" size={14}>
          {a.why.evidence} ({a.why.source}). {a.why.impact} Responsible: {a.why.responsible}. {a.why.escalation}
        </InfoTip>
      </div>
      <h3 className="label-lg text-primary">{a.title}</h3>
      <p className="body-sm text-secondary">{a.line}</p>
      {(a.action || a.secondary) && (
        <div className={w.acts}>
          {a.action && (
            <Button size="sm" variant="primary" to={a.action.to} onClick={a.action.onClick}>
              {a.action.label}
            </Button>
          )}
          {a.secondary && (
            <Button size="sm" variant="secondary" to={a.secondary.to} onClick={a.secondary.onClick}>
              {a.secondary.label}
            </Button>
          )}
        </div>
      )}
    </article>
  );
}

export function AlertSection({ title, alerts, link }: { title: string; alerts: PortalAlert[]; link?: { label: string; to: string } }) {
  if (!alerts.length) return null;
  return (
    <section className={w.field} style={{ gap: 'var(--space-12)' }} aria-label={title}>
      <div className={w.sectionHead}>
        <h2 className="heading-sm text-primary">{title}</h2>
        <span className="body-sm text-tertiary">{alerts.length} from KAI</span>
        <span className={w.spacer} />
        {link && (
          <Link to={link.to} className="label-md" style={{ color: 'var(--text-link)' }}>
            {link.label}
          </Link>
        )}
      </div>
      <ul className={w.rows}>
        {alerts.map((a) => (
          <AlertRow key={a.id} a={a} />
        ))}
      </ul>
    </section>
  );
}

/** One alert as a row: status chip, title and one line, the five parts behind the info button, one action */
export function AlertRow({ a }: { a: PortalAlert }) {
  return (
    <li className={w.row}>
      <Badge tone={a.statusTone ?? 'ai'}>{a.status ?? 'KAI alert'}</Badge>
      <span className={w.rowText}>
        <span className="label-md text-primary">{a.title}</span>
        <span className="body-xs text-secondary">{a.line}</span>
      </span>
      <InfoTip label="Why KAI raised this" size={14}>
        {a.why.evidence} ({a.why.source}). {a.why.impact} Responsible: {a.why.responsible}. {a.why.escalation}
      </InfoTip>
      {a.action && (
        <Button size="sm" variant="primary" to={a.action.to} onClick={a.action.onClick}>
          {a.action.label}
        </Button>
      )}
    </li>
  );
}
