import { useEffect, useId, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Icon } from '@/components/Icon';
import { IconButton } from '@/components/primitives';
import { useKai } from './KaiContext';
import { launcherDefaultFor } from './launcherPrompts';
import { useKaiPause } from './askKai/KaiStatusBanner';
import { useVisibleBox } from './askKai/useVisibleBox';
import s from './KaiLauncher.module.css';
import { useKaiOff } from './kaiOff';

/**
 * KAI Launcher (Figma 45:264), mounted once by the shell so it is on every screen.
 * Collapsed pill → Expanded box (page context, 2 prompts, input, privacy footnote). Figma K01 (91:7370):
 * the expanded box takes the pill's place (pill hidden), 24 from the viewport's bottom-right.
 * Submitting or picking a prompt opens the full Ask KAI panel. Esc or close collapses.
 * Hidden while the Ask KAI panel or any modal is open (body[data-overlay], see controls.tsx).
 */
export function KaiLauncher() {
  const kaiOff = useKaiOff();
  const { openPanel, panelOpen, closePanel, launcher } = useKai();
  const { pathname } = useLocation();
  const config = launcher ?? launcherDefaultFor(pathname);
  /** KAI unavailable (simulated) or student exam mode: the pill stays, dimmed, and opens the paused panel. */
  const pause = useKaiPause();
  /** Keep the pill on screen when the page is wider than the screen (a desktop layout on a phone). */
  const box = useVisibleBox();
  const pin = box ? { left: box.left + box.width - 16, top: box.top + box.height - 16, right: 'auto', bottom: 'auto', transform: 'translate(-100%, -100%)' } : undefined;
  const [expanded, setExpanded] = useState(false);
  /** The full-screen KAI agent covers the page: hide the pill while it is open. */
  const [text, setText] = useState('');
  const boxRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const titleId = useId();
  /** Set when the box closes by keyboard or the close button, so focus goes back to the pill. */
  const refocusPill = useRef(false);

  const collapse = (refocus: boolean) => {
    refocusPill.current = refocus;
    setExpanded(false);
  };

  useEffect(() => {
    if (!expanded && refocusPill.current) {
      refocusPill.current = false;
      pillRef.current?.focus();
    }
  }, [expanded]);

  // Collapse on route change
  useEffect(() => setExpanded(false), [pathname]);

  useEffect(() => {
    if (!expanded) return;
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') collapse(true);
    };
    const onDown = (e: MouseEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) collapse(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onDown);
    };
  }, [expanded]);


  // A live placement interview: KAI must not be reachable
  if (kaiOff) return null;
  // Faculty task chats (/kai/…) already are a KAI chat, with the live draft filling the right side
  if (/^\/(student\/)?kai\//.test(pathname)) return null;
  // KAI home has its own ask box
  if (launcher?.hidden) return null;

  // Ask KAI opens as a floating chat above the pill: keep the pill, and let it close the chat
  if (panelOpen)
    return (
      <div className={s.root} style={pin} data-kai-launcher="">
        <button type="button" className={s.launcher} aria-expanded="true" aria-label="Close Ask KAI" onClick={closePanel}>
          <span className={s.mark} aria-hidden="true">
            <Icon name="sparkles" size={16} />
          </span>
          <span className={`label-md text-primary ${s.pillLabel}`}>Ask KAI</span>
        </button>
      </div>
    );

  const send = (q: string) => {
    setExpanded(false);
    setText('');
    openPanel(q);
  };

  const bottom = config.offset ? `calc(${config.offset}px + var(--space-16) + var(--space-24))` : undefined;

  return (
    <div className={s.root} style={pin ?? (bottom ? { bottom } : undefined)} data-kai-launcher="">
      {expanded && (
        <div ref={boxRef} className={s.box} role="dialog" aria-labelledby={titleId}>
          <div className={s.header}>
            <span className={s.markSm} aria-hidden="true">
              <Icon name="sparkles" size={14} />
            </span>
            <div className={s.title}>
              <p id={titleId} className="heading-sm text-primary">
                Ask KAI
              </p>
              <p className="body-xs text-tertiary">{config.context}</p>
            </div>
            <IconButton icon="close" iconSize={16} aria-label="Close Ask KAI" onClick={() => collapse(true)} />
          </div>
          <ul className={s.suggestions} aria-label="Suggested questions">
            {config.suggestions.map((q) => (
              <li key={q}>
                <button type="button" className={`body-sm ${s.suggestion}`} onClick={() => send(q)}>
                  <span className={s.suggestionText}>{q}</span>
                  <Icon name="arrow-right" size={14} />
                </button>
              </li>
            ))}
          </ul>
          <form
            className={s.input}
            onSubmit={(e) => {
              e.preventDefault();
              if (text.trim()) send(text);
            }}
          >
            <input
              ref={inputRef}
              className={`body-sm ${s.field}`}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Ask anything or type / for actions"
              aria-label="Ask KAI"
            />
            <button type="submit" className={s.send} aria-label="Send to KAI" disabled={!text.trim()}>
              <Icon name="send" size={14} />
            </button>
          </form>
          <p className="body-xs text-tertiary">Uses only your courses’ data. Open the full panel for longer answers.</p>
        </div>
      )}
      {!expanded && (
      <button
        ref={pillRef}
        type="button"
        className={pause ? `${s.launcher} ${s.launcherPaused}` : s.launcher}
        aria-expanded={expanded}
        aria-label={pause ? `Ask KAI · paused: ${pause.title}` : 'Ask KAI'}
        title={pause ? pause.title : undefined}
        onClick={() => {
          // KAI is for everything: always open the Ask KAI window. Page tasks (builders, Raise a request) are listed first inside it.
          openPanel();
        }}
      >
        <span className={s.mark} aria-hidden="true">
          <Icon name="sparkles" size={16} />
        </span>
        <span className={`label-md text-primary ${s.pillLabel}`}>{pause ? 'KAI paused' : 'Ask KAI'}</span>
      </button>
      )}
    </div>
  );
}
