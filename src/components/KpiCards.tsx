import { useLinkGuard } from '@/layout/linkGuard';
import { Link } from 'react-router-dom';
import { Icon, type IconName } from './Icon';
import { Sparkline } from './composites';
import s from './kpiCards.module.css';

/**
 * KPI card row, laid out like the Today pulse tile: status dot + label with the icon on the right, the figure, one detail line,
 * an optional progress ring. `tone` colours the dot, icon and detail line (the figure stays dark). Colour is support only:
 * the detail line always says it in words.
 */
export type Kpi = {
  label: string;
  icon: IconName;
  value: string;
  meta?: string;
  /** 0–100: draws a ring on the right. */
  ring?: number;
  tone?: 'warning' | 'danger' | 'success';
  /** Colours only the detail line (e.g. "1 course below 75%"). */
  metaTone?: 'warning' | 'danger' | 'success';
  to?: string;
  /** Opens something on this page (a drawer) instead of a link. */
  onClick?: () => void;
  /** Recent values, oldest first: draws a small blue trend line under the figure. */
  trend?: number[];
};

function Ring({ value }: { value: number }) {
  const r = 18;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, value));
  return (
    <svg className={s.ring} width="48" height="48" viewBox="0 0 48 48" aria-hidden="true">
      <circle cx="24" cy="24" r={r} className={s.ringTrack} />
      <circle cx="24" cy="24" r={r} className={s.ringValue} strokeDasharray={`${(v / 100) * c} ${c}`} transform="rotate(-90 24 24)" />
    </svg>
  );
}

/** `wrap`: long labels and detail lines wrap instead of being cut off. */
export function KpiCards({ items, label, className, wrap }: { items: Kpi[]; label: string; className?: string; wrap?: boolean }) {
  const canOpen = useLinkGuard();
  return (
    <ul className={`${s.grid} ${wrap ? s.wrap : ''} ${className ?? ''}`} aria-label={label}>
      {items.map((k) => {
        const tone = k.tone ?? k.metaTone;
        const body = (
          <>
            <div className={s.text}>
              <span className={`body-sm text-secondary ${s.label}`}>
                <span className={`${s.dot} ${tone ? s[`dot_${tone}`] : ''}`} aria-hidden="true" />
                <span className={s.labelText}>{k.label}</span>
                <span className={s.icon} aria-hidden="true">
                  <Icon name={k.icon} size={14} />
                </span>
              </span>
              <span className={`numeric-lg tabular ${s.value}`}>{k.value}</span>
              {k.meta && (
                <span className={`body-xs ${tone ? `text-${tone}` : 'text-secondary'} ${s.meta}`} title={k.meta}>
                  {k.meta}
                </span>
              )}
              {k.trend && <Sparkline values={k.trend} />}
            </div>
            {k.ring !== undefined && <Ring value={k.ring} />}
          </>
        );
        return (
          <li key={k.label} className={`${s.card} ${k.tone ? s[`tone_${k.tone}`] : ''} ${k.ring !== undefined ? s.hasRing : ''}`}>
            {k.onClick ? (
              <button type="button" className={`${s.link} ${s.linkBtn}`} onClick={k.onClick}>
                {body}
              </button>
            ) : k.to && canOpen(k.to) ? (
              <Link to={k.to} className={s.link}>
                {body}
              </Link>
            ) : (
              <div className={s.link}>{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
