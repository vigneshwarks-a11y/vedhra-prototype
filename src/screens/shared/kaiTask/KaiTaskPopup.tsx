import { useEffect, useRef, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';
import { IconButton } from '@/components/primitives';
import { findKaiTask } from '@/data/kaiTasks.sample';
import { Chat } from './KaiTaskChat';
import { closeKaiTask, kaiTaskPopup } from './kaiTaskPopupBus';
import s from './kaiTaskPopup.module.css';

/**
 * Faculty “… with KAI” tasks (Plan my week, swaps, follow-ups…) open as a pop-up over the page you are on:
 * KAI's picks are ticked, it drafts, you confirm. No separate KAI page and no side chat. Esc or the scrim closes it.
 */
export function KaiTaskPopup() {
  const id = useSyncExternalStore(kaiTaskPopup.subscribe, kaiTaskPopup.get);
  const t = id ? findKaiTask('faculty', id) : undefined;
  const { pathname } = useLocation();
  const box = useRef<HTMLDivElement>(null);
  // Going to another page (an action inside the task) closes the pop-up so that page shows
  const opened = useRef(pathname);
  useEffect(() => {
    if (id) opened.current = pathname;
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (id && pathname !== opened.current) closeKaiTask();
  }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!t) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeKaiTask();
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    box.current?.focus();
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [t]);
  if (!t) return null;
  return createPortal(
    <div className={s.scrim} onMouseDown={(e) => e.target === e.currentTarget && closeKaiTask()}>
      <div ref={box} className={s.box} role="dialog" aria-modal="true" aria-label={t.title} tabIndex={-1} data-kai-popup="">
        <IconButton icon="close" aria-label="Close" className={s.close} onClick={closeKaiTask} />
        <div className={s.body}>
          <Chat key={t.id} t={t} />
        </div>
      </div>
    </div>,
    document.body,
  );
}
