import { useEffect, useId, type ReactNode } from 'react';
import { IconButton } from '@/components/primitives';
import s from './kai.module.css';

/**
 * KAI floating window, anchored above the Ask KAI pill (bottom-right). No scrim: the page stays usable.
 * Esc or the close button closes it. Used by Raise a request (Support), Schedule a class (Timetable)
 * and Reschedule (Interview).
 */
export function FloatingPanel({
  open,
  onClose,
  title,
  headerExtra,
  footer,
  children,
  className,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  headerExtra?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const titleId = useId();
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <section className={[s.float, className].filter(Boolean).join(' ')} role="dialog" aria-labelledby={titleId}>
      <header className={s.floatHead}>
        <div id={titleId} className={s.grow}>
          {title}
        </div>
        {headerExtra}
        <IconButton icon="close" aria-label="Close" onClick={onClose} />
      </header>
      <div className={s.floatBody}>{children}</div>
      {footer && <div className={s.floatFoot}>{footer}</div>}
    </section>
  );
}
