import { useLinkGuard } from '@/layout/linkGuard';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { IconSvgElement } from '@hugeicons/react';
import { Icon, type IconName } from './Icon';
import styles from './Button.module.css';

/** danger = red Primary for destructive dialog actions (DESIGN §10). Counts as the view's one Primary. */
export type ButtonVariant = 'primary' | 'secondary' | 'ai' | 'danger';
export type ButtonSize = 'md' | 'sm';

type BaseProps = {
  /** Primary = the one main action per view. AI = a KAI action that drafts something. */
  variant?: ButtonVariant;
  /** md = 36 high, sm = 32 high (Figma `Button` 6:122). */
  size?: ButtonSize;
  /** Leading icon: a registry name or a Hugeicons glyph. AI buttons default to sparkles. Pass `null` to hide. */
  icon?: IconName | IconSvgElement | null;
  /** Fixed width, e.g. 132 for Attention Row actions or a shared group width. */
  width?: number;
  children: ReactNode;
  className?: string;
};

type AsButton = BaseProps & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & { to?: undefined };
type AsLink = BaseProps & { to: string; onClick?: () => void; 'aria-label'?: string };

export type ButtonProps = AsButton | AsLink;

export function Button(props: ButtonProps) {
  const canOpen = useLinkGuard();
  const { variant = 'secondary', size = 'md', icon, width, children, className } = props;
  const iconName: IconName | IconSvgElement | undefined =
    icon === undefined ? (variant === 'ai' ? 'sparkles' : undefined) : icon ?? undefined;
  const cls = [styles.button, styles[variant], styles[size], className].filter(Boolean).join(' ');
  const style = width ? { width } : undefined;
  const content = (
    <>
      {iconName && <Icon name={iconName} size={16} />}
      <span className={styles.label}>{children}</span>
    </>
  );

  if (props.to !== undefined) {
    // Role-based admin: no button to a page this role cannot open
    if (typeof props.to === 'string' && !canOpen(props.to)) return null;
    return (
      <Link to={props.to} className={cls} style={style} data-kai-button={variant === 'ai' ? '' : undefined} onClick={props.onClick} aria-label={props['aria-label']}>
        {content}
      </Link>
    );
  }

  const { variant: _v, size: _s, icon: _i, width: _w, children: _c, className: _cn, type = 'button', ...rest } = props;
  return (
    <button type={type} className={cls} style={style} data-kai-button={variant === 'ai' ? '' : undefined} {...rest}>
      {content}
    </button>
  );
}
