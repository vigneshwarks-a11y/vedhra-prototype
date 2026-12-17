import { Icon } from '@/components/Icon';
import { roleSuggestions } from '@/data/student/roleSuggestions.sample';
import { cx } from './parts';
import r from './rolesForYou.module.css';

/**
 * Placements banner: the top 3 roles KAI matched to the student's verified record (campus drives, off-campus
 * openings, alumni referrals). One line each: role, company, match %. The reason shows on hover; the card opens
 * the drive or the careers page.
 */
export function HeroRoles({ onSeeAll }: { onSeeAll: () => void }) {
  const top = [...roleSuggestions].sort((a, b) => b.match - a.match).slice(0, 3);
  return (
    <div className={r.heroRoles} aria-labelledby="pl-hero-roles">
      <div className={r.heroRolesHead}>
        <p id="pl-hero-roles" className="label-md">
          Roles picked for you
        </p>
        <button type="button" className={cx('label-sm', r.heroSeeAll)} onClick={onSeeAll}>
          See all matches <Icon name="arrow-right" size={14} />
        </button>
      </div>
      <ul className={r.heroGrid}>
        {top.map((x) => (
          <li key={x.id}>
            <a className={r.heroCard} href={x.external ? x.to : `#${x.to}`} target={x.external ? '_blank' : undefined} rel={x.external ? 'noreferrer' : undefined} title={`Why: ${x.matched.join(', ')}${x.gap ? ` · gap: ${x.gap}` : ''}`}>
              <span className={cx('label-sm', r.heroLogo)} aria-hidden="true">
                {x.logo}
              </span>
              <span className={r.heroName}>
                <span className="label-md">{x.role}</span>
                <span className="body-xs">{x.company}</span>
              </span>
              <span className={cx('label-sm tabular', r.heroMatch)}>{x.match}%</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
