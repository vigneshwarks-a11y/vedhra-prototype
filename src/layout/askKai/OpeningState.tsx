import { useState, type ReactNode } from 'react';
import { Icon } from '@/components/Icon';
import type { Insight } from './moduleAnswers.sample';
import s from './AskKai.module.css';

const cx = (...v: (string | false | undefined)[]) => v.filter(Boolean).join(' ');

/** What Ask KAI shows before the first question: one line, at most one insight, four page questions, and the general ones behind “More questions”. Shared by the faculty and student chats. */
export function OpeningState({
  name,
  page,
  courseCode,
  greeting,
  insight,
  suggested,
  more,
  onAsk,
}: {
  name: string;
  page: string;
  courseCode?: string;
  /** Replaces the default “You’re on …” line (used by the screen-level task chats) */
  greeting?: ReactNode;
  insight?: Insight;
  suggested: string[];
  more: string[];
  onAsk: (q: string) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`${s.kai} ${s.opening}`}>
      <div>
        {greeting ?? (
          <p className="body-sm text-primary">
            Hi {name}. You’re on <strong>{page}</strong>
            {courseCode ? ` for ${courseCode}` : ''}.
          </p>
        )}
        {insight && (
          <ul className={s.noticed} aria-label="What KAI noticed on this page">
            <li>
              <button type="button" className={cx(s.noticedItem, s[`noticed_${insight.tone ?? 'info'}`])} onClick={() => onAsk(insight.ask)}>
                <span className={s.noticedIcon} aria-hidden="true">
                  <Icon name={insight.tone === 'danger' ? 'alert' : insight.tone === 'warning' ? 'clock' : 'info'} size={16} />
                </span>
                <span className={s.noticedText}>
                  <span className="label-md text-primary">{insight.title}</span>
                  <span className="body-xs text-secondary">{insight.body}</span>
                </span>
                <span className={cx('label-sm text-link', s.noticedAsk)}>
                  Tell me more <Icon name="arrow-right" size={14} />
                </span>
              </button>
            </li>
          </ul>
        )}
      </div>
      {suggested.length > 0 && (
        <div>
          <p className="body-sm text-secondary">Suggested for this page</p>
          <ul className={s.quickList} aria-label="Suggested questions for this page">
            {suggested.map((p) => (
              <li key={p}>
                <button type="button" className={s.quickQ} onClick={() => onAsk(p)}>
                  {p}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {more.length > 0 && (
        <div>
          <button type="button" className={cx('label-md', s.moreBtn)} aria-expanded={open} onClick={() => setOpen((v) => !v)}>
            More questions <Icon name={open ? 'chevron-up' : 'chevron-down'} size={14} />
          </button>
          {open && (
            <ul className={s.quickList} aria-label="More questions">
              {more.map((p) => (
                <li key={p}>
                  <button type="button" className={s.quickQ} onClick={() => onAsk(p)}>
                    {p}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

/** Exactly the opening-state question lists for a page: page questions first, the general ones that are not already shown behind “More questions”. */
export function openingQuestions(page: string[], fallback: string[], quick: string[]) {
  const suggested = page.length ? page : [...new Set(fallback)].slice(0, 4);
  return { suggested, more: quick.filter((p) => !suggested.includes(p)) };
}
