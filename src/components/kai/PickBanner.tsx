import type { ReactNode } from 'react';
import { Icon, type IconName } from '@/components/Icon';
import s from './pickBanner.module.css';

export type PickTone = 'amber' | 'coral' | 'mint' | 'sky';
export type PickCard = { id: string; label: string; tone: PickTone; icon?: IconName; title: ReactNode; meta?: ReactNode; why?: ReactNode; foot?: ReactNode; actions?: ReactNode };

/**
 * “Picked for you” / “Needs you” banner (dark gradient, white text readable end to end). Each card has a coloured
 * reason label (amber, coral, mint or sky) so the kind of pick reads at a glance, then the title, a meta line, one
 * reason line and a footer with plain actions. Used on Events, Internships, Placements-style pages in both portals.
 */
export function PickBanner({ id, title, sub, link, cards }: { id: string; title: ReactNode; sub?: ReactNode; link?: ReactNode; cards: PickCard[] }) {
  return (
    <section className={s.banner} aria-labelledby={id}>
      <div className={s.head}>
        <div>
          <h2 id={id} className="heading-lg">
            {title}
          </h2>
          {sub && <p className="body-sm">{sub}</p>}
        </div>
        {link}
      </div>
      <ul className={s.grid}>
        {cards.map((c) => (
          <li key={c.id} className={s.card}>
            <span className={`label-sm ${s.tag} ${s[c.tone]}`}>
              {c.icon && <Icon name={c.icon} size={14} />}
              {c.label}
            </span>
            <span className={`heading-sm ${s.title}`}>{c.title}</span>
            {c.meta && <span className={`body-xs ${s.muted}`}>{c.meta}</span>}
            {c.why && <span className={`body-sm ${s.why}`}>{c.why}</span>}
            {(c.foot || c.actions) && (
              <span className={s.foot}>
                <span className={`body-xs ${s.muted}`}>{c.foot}</span>
                <span className={s.actions}>{c.actions}</span>
              </span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Plain buttons and links for use inside the banner (white on dark) */
export const pickStyles = s;
