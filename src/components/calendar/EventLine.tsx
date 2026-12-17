import type { CSSProperties, ReactNode } from 'react';
import s from './calendar.module.css';

/** Colour of the 3px left bar. One meaning per colour across every calendar. */
export type CalTone = 'info' | 'success' | 'warning' | 'danger' | 'ai' | 'neutral' | 'muted';
export const TONE_VAR: Record<CalTone, string> = {
  info: 'var(--status-info)',
  success: 'var(--status-success)',
  warning: 'var(--status-warning)',
  danger: 'var(--status-danger)',
  ai: 'var(--status-ai)',
  neutral: 'var(--text-tertiary)',
  muted: 'var(--border-strong)',
};
const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

type Props = {
  tone?: CalTone;
  children: ReactNode;
  onClick?: () => void;
  title?: string;
  /** Wrap text instead of truncating (week and day columns) */
  wrap?: boolean;
  /** Dashed bar: a KAI suggestion that is not saved yet */
  dashed?: boolean;
  className?: string;
};

/** A calendar item: plain text with a straight 3px coloured bar on the left. No box, no radius, no fill. */
export function EventLine({ tone = 'info', children, onClick, title, wrap, dashed, className }: Props) {
  const style = { '--bar': TONE_VAR[tone] } as CSSProperties;
  const cls = cx('body-xs', s.line, wrap && s.lineWrap, dashed && s.lineDashed, onClick && s.lineBtn, className);
  return onClick ? (
    <button type="button" className={cls} style={style} title={title} onClick={onClick}>
      {children}
    </button>
  ) : (
    <span className={cls} style={style} title={title}>
      {children}
    </span>
  );
}
