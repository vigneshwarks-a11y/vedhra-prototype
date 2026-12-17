import { quickQuestionsFor } from '@/layout/askKai/refAnswers.sample';
import type { AskContext } from '@/layout/askKai/agent';
import { useEffect, useId, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ArrowExpand01Icon, ArrowShrink01Icon } from '@hugeicons/core-free-icons';
import { Icon } from '@/components/Icon';
import { IconButton } from '@/components/primitives';
import { useKai } from '@/layout/KaiContext';
import { askContextFor } from '@/layout/askKai/agent';
import { moduleInsights, moduleStarters } from '@/layout/askKai/moduleAnswers.sample';
import { OpeningState, openingQuestions } from '@/layout/askKai/OpeningState';
import { suggestedFor } from '@/layout/askKai/suggestedQuestions';
import { useKaiPause } from '@/layout/askKai/KaiStatusBanner';
import { campus, OPEN_CHAT, useCampus } from '@/screens/student/campus/campusStore';
import { handle } from '@/screens/student/campus/chat/campusKai';
import { CardView, cardStyles as k } from '@/components/kai/cards';
import { setStudentContext } from './router';
import { registerKaiNotifications } from './kaiNotifications';

// Anything KAI finishes in this chat also goes to the bell (Notifications)
registerKaiNotifications();
import { quietLabel, useWatchPrefs } from '@/layout/askKai/watch';
import a from '../AskKai.module.css';
import { MicButton } from '@/components/kai/MicButton';
import { AttachButton, withAttachments, type Attachment } from '@/components/kai/AttachButton';
import s from '@/screens/student/campus/chat/chat.module.css';

const cx = (...v: (string | false | undefined)[]) => v.filter(Boolean).join(' ');
const FULL_KEY = 'vedhra.askKai.view';

/**
 * Student Ask KAI (spec §4): one continuous thread for every student screen. Opening it from a screen shows a
 * the current screen as context (no chip or topic filters; each AI button starts its own chat, kept in Chat history). Replies follow §4.3: answer
 * line, card, source line, at most 3 next steps. Cards stay live. “Watching” lists what KAI keeps an eye on.
 */
export function StudentKaiWindow(props: { onTutor: (courseId: string) => void; tutorOpen: boolean }) {
  // Course tutor and Watching left the header (Course tutor lives in each course’s ⋯ menu); props kept for the host
  void props;
  const { panelOpen, panelQuestion, panelPrefill, closePanel } = useKai();
  const { pathname } = useLocation();
  const thread = useCampus((st) => st.thread);
  const watches = useCampus((st) => st.watches);
  const pause = useKaiPause();
  const prefs = useWatchPrefs();
  const [full, setFull] = useState(true);
  /** chat · what KAI is watching · Chat history */
  const [view, setView] = useState<'chat' | 'watch' | 'history'>('chat');
  const showWatch = view === 'watch';
  const chats = useCampus((st) => st.chats);
  const curId = useCampus((st) => st.curId);
  const [text, setText] = useState('');
  const [files, setFiles] = useState<Attachment[]>([]);
  const convoRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const titleId = useId();
  const ctx = askContextFor(pathname);
  const here = ctx.course ? `${ctx.course.code} · ${ctx.page}` : ctx.page;

  // KAI uses the current screen unless the student removes the context chip
  useEffect(() => setStudentContext(pathname), [pathname]);
  // Going to another page (sidebar, a link in a card) closes the chat so that page shows; the chat stays in history
  // (only when the chat was already open before the page changed; opening KAI and moving page together keeps it open)
  const prevNav = useRef({ path: pathname, open: panelOpen });
  useEffect(() => {
    const was = prevNav.current;
    if (was.path !== pathname && was.open && panelOpen) closePanel();
    prevNav.current = { path: pathname, open: panelOpen };
  }, [pathname, panelOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  // Always opens as a full chat; greets on the first open; a question passed in is asked straight away
  useEffect(() => {
    if (!panelOpen) return;
    setFull(true);
    setView('chat');
    // An AI button (a question passed in) always starts a separate chat; the previous one stays in Chat history
    if (panelQuestion) {
      campus.newChat(here);
      handle(panelQuestion);
    } else if (!campus.get().thread.length) {
      campus.newChat(here);
    }
    requestAnimationFrame(() => inputRef.current?.focus());
  }, [panelOpen, panelQuestion]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (panelPrefill) setText(panelPrefill.text);
  }, [panelPrefill]);

  // The floating pill hides while the chat is full screen
  useEffect(() => {
    if (panelOpen && full) document.body.setAttribute('data-ask-full', '');
    else document.body.removeAttribute('data-ask-full');
    return () => document.body.removeAttribute('data-ask-full');
  }, [panelOpen, full]);

  // New message → scroll to the bottom
  useEffect(() => {
    requestAnimationFrame(() => convoRef.current?.scrollTo({ top: convoRef.current.scrollHeight, behavior: 'smooth' }));
  }, [thread.length]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!panelOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closePanel();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [panelOpen, closePanel]);

  if (!panelOpen) return null;
  const startNew = () => {
    campus.newChat(here);
    setView('chat');
    setText('');
    requestAnimationFrame(() => inputRef.current?.focus());
  };
  const history = (() => {
    void chats;
    void curId;
    return campus.history();
  })();
  const whenLabel = (ms: number) => {
    const d = new Date(ms);
    const today = new Date();
    return d.toDateString() === today.toDateString() ? `Today ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` : d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  };
  const shown = thread;
  const opening = openingQuestions(suggestedFor(true, pathname), moduleStarters(ctx), quickQuestionsFor({ student: true, path: pathname } as AskContext));
  const live = watches.filter((w) => !w.stopped);
  const send = (q: string) => {
    if (!q.trim()) return;
    setText('');
    handle(q);
  };
  try {
    window.localStorage.setItem(FULL_KEY, full ? 'full' : 'float');
  } catch {
    /* storage unavailable */
  }

  return (
    <div className={a.scrim}>
      <div className={cx(a.panel, full && a.panelFull)} role="dialog" aria-modal={full || undefined} aria-labelledby={titleId} data-view={full ? 'full' : 'float'}>
        <header className={a.header}>
          <span className={a.mark} aria-hidden="true">
            <Icon name="sparkles" size={14} />
          </span>
          <h2 id={titleId} className={cx('heading-sm text-primary', a.title)}>
            Ask KAI
          </h2>
          <div className={a.headerButtons}>
            <button type="button" className={cx('label-sm', a.headBtn, a.headBtnIcon)} aria-pressed={view === 'history'} onClick={() => setView((v) => (v === 'history' ? 'chat' : 'history'))}>
              <Icon name={view === 'history' ? 'chevron-left' : 'clock'} size={14} />
              {view === 'history' ? 'Back to chat' : `Chat history${history.length ? ` · ${history.length}` : ''}`}
            </button>
            <button type="button" className={cx('label-sm', a.headBtn, a.headBtnIcon)} onClick={startNew}>
              <Icon name="plus" size={14} />
              New chat
            </button>
            <IconButton
              icon={full ? ArrowShrink01Icon : ArrowExpand01Icon}
              iconSize={16}
              className={a.headIcon}
              aria-label={full ? 'Collapse to the floating chat' : 'Expand to the full chat view'}
              aria-pressed={full}
              onClick={() => setFull((f) => !f)}
            />
            <IconButton icon="close" iconSize={16} className={a.headIcon} aria-label="Close Ask KAI" onClick={closePanel} />
          </div>
        </header>

        <div className={a.chatBody}>
          <div className={a.chatMain}>
            <div ref={convoRef} className={a.conversation}>
              <div className={a.column}>
                {pause ? (
                  <div className={cx(a.paused, pause.kind === 'exam' && a.pausedExam)}>
                    <p className="label-md text-primary">{pause.title}</p>
                    <p className="body-sm text-secondary">{pause.body}</p>
                  </div>
                ) : view === 'history' ? (
                  <div className={a.history}>
                    <p className="heading-sm text-primary" style={{ margin: '0 0 12px' }}>
                      Chat history
                    </p>
                    {history.length ? (
                      <ul className={a.historyList} aria-label="Chat history">
                        {history.map((c) => (
                          <li key={c.id} className={s.historyRow}>
                            <button
                              type="button"
                              className={a.historyItem}
                              aria-current={c.id === (curId ?? OPEN_CHAT) || undefined}
                              onClick={() => {
                                if (c.id !== (curId ?? OPEN_CHAT)) campus.openChat(c.id);
                                setView('chat');
                              }}
                            >
                              <span className="label-md text-primary">{c.title}</span>
                              <span className="body-xs text-tertiary">
                                {c.where} · {c.thread.filter((m) => m.who === 'me').length} {c.thread.filter((m) => m.who === 'me').length === 1 ? 'question' : 'questions'} · {whenLabel(c.at)}
                                {c.id === (curId ?? OPEN_CHAT) ? ' · open now' : ''}
                              </span>
                            </button>
                            <button type="button" className={s.historyDelete} aria-label={`Delete chat “${c.title}”`} onClick={() => (c.id === OPEN_CHAT ? campus.clearThread() : campus.deleteChat(c.id))}>
                              <Icon name="delete" size={14} />
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className={cx('body-sm text-secondary', a.empty)}>No chats yet. Ask something and it will show up here.</p>
                    )}
                  </div>
                ) : showWatch ? (
                  <div className={s.watchList}>
                    <p className="heading-sm text-primary">What KAI is watching</p>
                    {live.length === 0 && <p className="body-sm text-secondary">Nothing yet. Try “tell me when biryani is on” or “tell me when my fan is fixed”.</p>}
                    {live.map((w) => (
                      <div key={w.id} className={k.card}>
                        <div className={k.cardHead}>
                          <span className={k.cardTitle}>
                            <span className="label-md text-primary">{w.label}</span>
                            <span className="body-xs text-secondary">
                              Since {w.created}
                              {w.until ? ` · ${w.until}` : ''}
                            </span>
                          </span>
                          <button type="button" className="label-sm text-link" style={{ border: 0, background: 'none', cursor: 'pointer' }} onClick={() => campus.stopWatch(w.id)}>
                            Stop
                          </button>
                        </div>
                      </div>
                    ))}
                    <p className="body-xs text-tertiary">
                      {quietLabel(prefs)}. At most one message every 30 minutes unless it’s urgent. Change this in{' '}
                      <a className="text-link" href="#/student/settings/kai" onClick={closePanel}>
                        Settings → KAI
                      </a>
                      .
                    </p>
                  </div>
                ) : shown.length === 0 ? (
                  <OpeningState name="Arjun" page={ctx.page} courseCode={ctx.course?.code} insight={moduleInsights(ctx)[0]} suggested={opening.suggested} more={opening.more} onAsk={send} />
                ) : (
                  shown.map((m) =>
                    m.who === 'me' ? (
                      <div key={m.id} className={a.me}>
                        <p className="body-sm">{m.text}</p>
                      </div>
                    ) : (
                      <div key={m.id} className={a.kai}>
                        {m.at !== 'Now' && m.at !== '10:41' && <p className="caption-overline text-tertiary">{m.at}</p>}
                        {m.text && (
                          <p className={cx('body-sm text-primary', /\?\s*$/.test(m.text) && !!m.chips?.length && a.question)} style={{ whiteSpace: 'pre-line' }}>
                            {m.text}
                          </p>
                        )}
                        {m.card && m.card.type !== 'event' && <CardView id={m.id} c={m.card} />}
                        {m.source && <p className={cx('body-xs text-tertiary', s.source)}>Source: {m.source}</p>}
                        {m.watchId && !watches.find((w) => w.id === m.watchId)?.stopped && (
                          <button type="button" className={cx('label-sm text-link', s.stopWatch)} onClick={() => campus.stopWatch(m.watchId!)}>
                            Stop watching this
                          </button>
                        )}
                        {m.chips && m.chips.length > 0 && (
                          <div className={s.msgChips}>
                            {m.chips.slice(0, m.menu ? 16 : 3).map((c) => (
                              <button key={c} type="button" className={cx('label-sm', s.suggest)} onClick={() => send(c)}>
                                {c}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    ),
                  )
                )}
              </div>
            </div>

            <form
              className={a.composer}
              onSubmit={(e) => {
                e.preventDefault();
                if (!text.trim() && !files.length) return;
                send(withAttachments(text, files));
                setFiles([]);
              }}
            >
              <div className={a.composerRow}>
                <span className={a.composerIcon} aria-hidden="true">
                  <Icon name="sparkles" size={16} />
                </span>
                <input
                  ref={inputRef}
                  className={cx('body-md', a.input)}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder={pause ? 'KAI is paused' : 'Ask anything, or tell KAI what to do'}
                  aria-label="Message KAI"
                  disabled={!!pause}
                  autoComplete="off"
                />
                <AttachButton files={files} onChange={setFiles} disabled={!!pause} />
                <MicButton value={text} onChange={setText} disabled={!!pause} />
                <button type="submit" className={a.send} aria-label="Send" disabled={!!pause || (!text.trim() && !files.length)}>
                  <Icon name="send" size={16} />
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
