import { useEffect, useRef, type ReactNode } from 'react';
import { IconButton } from '@/components/primitives';
import s from './InlinePanel.module.css';

/**
 * In-page panel (no overlay, no scrim). Same props as Dialog so a record or form can open inside the page flow.
 * Scrolls into view when it opens; Esc closes it.
 */
export function InlinePanel({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  width,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  width?: number;
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    if (open) ref.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <section ref={ref} className={s.panel} style={width ? { maxWidth: width } : undefined} aria-label={typeof title === 'string' ? title : undefined}>
      <div className={s.head}>
        <div className={s.titles}>
          <h2 className="heading-lg text-primary">{title}</h2>
          {description && <p className="body-sm text-secondary">{description}</p>}
        </div>
        <IconButton icon="close" aria-label="Close" onClick={onClose} />
      </div>
      {children && <div className={s.body}>{children}</div>}
      {footer && <div className={s.foot}>{footer}</div>}
    </section>
  );
}
