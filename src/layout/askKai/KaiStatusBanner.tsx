import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';
import { Icon } from '@/components/Icon';
import { isStudentPath } from '../studentNav';
import { EXAM_TODAY, setKaiStatus, useKaiStatus } from './kaiStatus';
import { useAttemptLive } from '@/screens/student/courses/lmsStore';
import s from './kaiStatus.module.css';

/** Which KAI pause applies on this page, if any. Exam mode is student-only. */
export function useKaiPause(): { kind: 'down' | 'exam'; title: string; body: string; attempt?: boolean } | null {
  const st = useKaiStatus();
  const { pathname } = useLocation();
  const attempt = useAttemptLive();
  if (st.unavailable)
    return {
      kind: 'down',
      title: 'KAI is temporarily unavailable',
      body: 'Vedhra keeps working: teaching, attendance, grading and publishing are unaffected. KAI actions are paused until it is back.',
    };
  if (st.examPreview && isStudentPath(pathname))
    return {
      kind: 'exam',
      title: 'Paused during your exam',
      body: `${EXAM_TODAY.title} (${EXAM_TODAY.code}, ${EXAM_TODAY.time}) is today. Ask KAI reopens after the exam.`,
    };
  // Official quiz attempt in progress (student course workspace): KAI pauses until it is submitted.
  if (attempt && isStudentPath(pathname))
    return { kind: 'exam', title: 'Paused during your exam', body: 'An official quiz attempt is in progress. Ask KAI reopens after the exam.', attempt: true };
  return null;
}

/**
 * App-wide KAI banner: "KAI unavailable" (simulated outage, both portals) or student "Exam mode".
 * Rendered into the page's <main> as its first item, so it sits under the top bar on every screen.
 * While KAI is unavailable, KAI-styled buttons and prompt bars are paused (aria-disabled + title).
 */
export function KaiStatusBanner() {
  const pause = useKaiPause();
  const { pathname } = useLocation();
  const [host, setHost] = useState<HTMLElement | null>(null);

  useEffect(() => {
    setHost(document.getElementById('main'));
  }, [pathname]);

  const down = pause?.kind === 'down';
  useEffect(() => {
    if (!down) {
      delete document.body.dataset.kaiDown;
      return;
    }
    document.body.dataset.kaiDown = '';
    const mark = () => {
      document.querySelectorAll<HTMLElement>('main [data-kai-button], [data-kai-area] button, [data-kai-area] input').forEach((el) => {
        if (el.closest('[data-kai-keep]')) return;
        if (el.dataset.kaiPaused === undefined) {
          el.dataset.kaiPaused = '';
          el.setAttribute('aria-disabled', 'true');
          el.title = 'KAI is unavailable right now';
        }
      });
    };
    mark();
    const block = (e: Event) => {
      const t = (e.target as HTMLElement | null)?.closest?.('[data-kai-paused]');
      if (t) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    const mo = new MutationObserver(mark);
    mo.observe(document.body, { childList: true, subtree: true });
    document.addEventListener('click', block, true);
    return () => {
      mo.disconnect();
      document.removeEventListener('click', block, true);
      delete document.body.dataset.kaiDown;
      document.querySelectorAll<HTMLElement>('[data-kai-paused]').forEach((el) => {
        delete el.dataset.kaiPaused;
        el.removeAttribute('aria-disabled');
        el.removeAttribute('title');
      });
    };
  }, [down]);

  if (!pause || !host || pause.attempt) return null;
  const exam = pause.kind === 'exam';
  return createPortal(
    <div className={exam ? `${s.banner} ${s.bannerExam}` : s.banner} role="status" data-kai-keep="">
      <Icon name={exam ? 'calendar' : 'alert'} size={16} />
      <p className="body-sm">
        {exam ? (
          <>
            <strong>Exam mode.</strong> Ask KAI is paused: {EXAM_TODAY.title} ({EXAM_TODAY.code}) is today. It reopens after the exam.
          </>
        ) : (
          <>
            <strong>KAI is temporarily unavailable.</strong> Vedhra keeps working: teaching, attendance, grading and publishing are unaffected. KAI
            actions are paused.
          </>
        )}
      </p>
      <button
        type="button"
        className={`label-sm ${s.bannerBtn}`}
        onClick={() => setKaiStatus(exam ? { examPreview: false } : { unavailable: false })}
      >
        {exam ? 'End preview' : 'End simulation'}
      </button>
    </div>,
    host,
  );
}
