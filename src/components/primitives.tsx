import type { ButtonHTMLAttributes, ReactNode } from 'react';
import type { IconSvgElement } from '@hugeicons/react';
import { Icon, type IconName, type IconSize } from './Icon';
import s from './primitives.module.css';

/* ── Icon Button (6:141) ──
 * Only for universally readable icons: close, more, search, back, bell, chevrons.
 * Everything else gets a labelled Button. `aria-label` is required. */
type IconButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & {
  /** A registry name or a Hugeicons glyph. */
  icon: IconName | IconSvgElement;
  'aria-label': string;
  appearance?: 'ghost' | 'secondary';
  iconSize?: IconSize;
};

export function IconButton({ icon, appearance = 'ghost', iconSize = 20, className, type = 'button', ...rest }: IconButtonProps) {
  const cls = [s.iconButton, appearance === 'secondary' && s.iconButtonSecondary, className].filter(Boolean).join(' ');
  return (
    <button type={type} className={cls} {...rest}>
      <Icon name={icon} size={iconSize} />
    </button>
  );
}

/* ── Badge (6:154) ── Status only, never clickable. Label always says it in words. */
export type BadgeTone = 'neutral' | 'danger' | 'warning' | 'success' | 'info' | 'ai';

const BADGE_TONE: Record<BadgeTone, string> = {
  neutral: s.badgeNeutral,
  danger: s.badgeDanger,
  warning: s.badgeWarning,
  success: s.badgeSuccess,
  info: s.badgeInfo,
  ai: s.badgeAi,
};

export function Badge({ tone = 'neutral', children, className }: { tone?: BadgeTone; children: ReactNode; className?: string }) {
  return <span className={[s.badge, BADGE_TONE[tone], className].filter(Boolean).join(' ')}>{children}</span>;
}

/* ── Avatar (6:163) ── */
const AVATAR_SIZE = { sm: s.avatarSm, md: s.avatarMd, lg: s.avatarLg } as const;

export function Avatar({ initials, size = 'md', className }: { initials: string; size?: keyof typeof AVATAR_SIZE; className?: string }) {
  return (
    <span className={[s.avatar, AVATAR_SIZE[size], className].filter(Boolean).join(' ')} aria-hidden="true">
      {initials}
    </span>
  );
}

/* ── Kbd (7:93) ── */
export function Kbd({ children, className }: { children: ReactNode; className?: string }) {
  return <kbd className={[s.kbd, className].filter(Boolean).join(' ')}>{children}</kbd>;
}

/* ── Progress (7:132) ── Always pair with the number in text beside it. */
export type ProgressTone = 'neutral' | 'success' | 'warning' | 'danger';

const PROGRESS_TONE: Record<ProgressTone, string> = {
  neutral: s.progressNeutral,
  success: s.progressSuccess,
  warning: s.progressWarning,
  danger: s.progressDanger,
};

type ProgressProps = {
  /** 0–100 */
  value: number;
  tone?: ProgressTone;
  width?: number | string;
  /** Accessible name, e.g. "Cognitive Psychology syllabus covered". */
  label: string;
  className?: string;
};

export function Progress({ value, tone = 'neutral', width = '100%', label, className }: ProgressProps) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div
      className={[s.progressTrack, className].filter(Boolean).join(' ')}
      style={{ width }}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      aria-label={label}
    >
      {pct > 0 && <div className={`${s.progressValue} ${PROGRESS_TONE[tone]}`} style={{ width: `${pct}%` }} />}
    </div>
  );
}
