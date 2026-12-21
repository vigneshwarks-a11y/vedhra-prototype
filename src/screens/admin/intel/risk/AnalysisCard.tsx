import type { ReactNode } from 'react';
import { Button } from '@/components/Button';
import { Card } from '@/components/composites';
import { Icon } from '@/components/Icon';
import s from './risk.module.css';

export type RecAction = {
  text: ReactNode;
  owner: string;
  impact?: string;
  /** Button on the right */
  label: string;
  onClick?: () => void;
  to?: string;
  kai?: boolean;
  done?: boolean;
};

/**
 * Rubina's "Analysis / Recommended actions" card, used on Students at risk and Budget & utilization: what the data
 * says (bullets with the numbers in bold) and what to do next (numbered, each with its owner and expected impact).
 * Drawn as the app's plain card (no coloured borders). Everything in it is computed from the page's own filters.
 */
export function AnalysisCard({ bullets, actions, label = 'Analysis and recommended actions' }: { bullets: ReactNode[]; actions: RecAction[]; label?: string }) {
  return (
    <div className={s.analysis} role="group" aria-label={label}>
      <Card>
        <section className={s.analysisSec} aria-label="Analysis">
          <h2 className={`heading-sm text-primary ${s.secHead}`}>
            <span className={s.secIcon} aria-hidden="true">
              <Icon name="sparkles" size={14} />
            </span>
            Analysis · key findings
          </h2>
          {bullets.length ? (
            <ul className={`body-sm text-secondary ${s.bullets}`}>
              {bullets.map((b, i) => (
                <li key={i}>{b}</li>
              ))}
            </ul>
          ) : (
            <p className="body-sm text-tertiary">Nothing to analyse for this selection.</p>
          )}
        </section>
      </Card>
      <Card>
        <section className={s.analysisSec} aria-label="Recommended actions">
          <h2 className={`heading-sm text-primary ${s.secHead}`}>
            <span className={`${s.secIcon} ${s.secIconGreen}`} aria-hidden="true">
              <Icon name="target" size={14} />
            </span>
            Recommended actions
            <span className="body-xs text-tertiary">owner · expected impact</span>
          </h2>
          {actions.length ? (
            <ol className={s.actions}>
              {actions.map((a, i) => (
                <li key={i} className={s.action}>
                  <span className={s.actionNo}>{i + 1}</span>
                  <div>
                    <p className="body-sm text-primary">{a.text}</p>
                    <div className={s.pills}>
                      <span className={s.pill}>{a.owner}</span>
                      {a.impact && <span className={`${s.pill} ${s.pillGreen}`}>{a.impact}</span>}
                    </div>
                  </div>
                  {a.done ? (
                    <Button size="sm" icon="check" disabled>
                      Done
                    </Button>
                  ) : a.to ? (
                    <Button size="sm" variant={a.kai ? 'ai' : 'secondary'} to={a.to} onClick={a.onClick}>
                      {a.label}
                    </Button>
                  ) : (
                    <Button size="sm" variant={a.kai ? 'ai' : 'secondary'} onClick={a.onClick}>
                      {a.label}
                    </Button>
                  )}
                </li>
              ))}
            </ol>
          ) : (
            <p className="body-sm text-tertiary">No action needed for this selection.</p>
          )}
        </section>
      </Card>
    </div>
  );
}

/** A small labelled filter (caps label over the control) */
export function FilterField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className={s.field}>
      <span className="caption-overline text-tertiary">{label}</span>
      {children}
    </label>
  );
}
