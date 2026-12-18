import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { useKaiLauncher } from '@/layout/KaiContext';
import { answers, fallback, genericAnswer, history as seedHistory, knownGeneric, thinkingSteps, type Conversation, type Reply } from '@/data/student/askkai.sample';
import s from './ask.module.css';
import { MicButton } from '@/components/kai/MicButton';
import { AttachButton, withAttachments, type Attachment } from '@/components/kai/AttachButton';

const LAUNCHER = { context: 'Ask KAI', suggestions: ['What should I focus on this week?', 'Which questions are coming in the Operating Systems end-sem?'] as [string, string] };
type Turn = { q: string; reply?: Reply; stopped?: boolean };

function replyFor(q: string): Reply {
  const hit = answers.find((a) => a.match.test(q));
  if (hit) return hit.reply;
  return knownGeneric.test(q) ? genericAnswer(q) : fallback(q);
}

/**
 * S22 Ask KAI full page (182:8147). States from the launcher frames: answer with sources (188:9329),
 * thinking steps + Stop (188:9818), can't answer with what KAI can do instead (188:10275). No prompt bar on this page.
 */
export function StudentAskKai() {
  useKaiLauncher(LAUNCHER);
  const nav = useNavigate();
  const [list, setList] = useState<Conversation[]>(seedHistory);
  const [activeId, setActiveId] = useState<string | null>('c1');
  const [turns, setTurns] = useState<Turn[]>(() => [{ q: seedHistory[0].q, reply: replyFor(seedHistory[0].q) }]);
  const [thinking, setThinking] = useState(-1);
  const [text, setText] = useState('');
  const [files, setFiles] = useState<Attachment[]>([]);
  const timers = useRef<number[]>([]);
  const end = useRef<HTMLDivElement>(null);
  const clear = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  useEffect(() => clear, []);
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'nearest' });
  }, [turns, thinking]);

  const busy = thinking >= 0;
  const askQ = (q: string, fresh = false) => {
    q = q.trim();
    if (!q || busy) return;
    setText('');
    if (fresh || !activeId) {
      const id = `n${Date.now()}`;
      setList((l) => [{ id, title: q, group: 'Today', q }, ...l]);
      setActiveId(id);
      setTurns([{ q }]);
    } else setTurns((t) => [...t, { q }]);
    setThinking(0);
    thinkingSteps.forEach((_, i) => timers.current.push(window.setTimeout(() => setThinking(i + 1), 550 * (i + 1))));
    timers.current.push(
      window.setTimeout(() => {
        setTurns((t) => t.map((x, i) => (i === t.length - 1 ? { ...x, reply: replyFor(q) } : x)));
        setThinking(-1);
      }, 550 * (thinkingSteps.length + 1)),
    );
  };
  const stop = () => {
    clear();
    setThinking(-1);
    setTurns((t) => t.map((x, i) => (i === t.length - 1 && !x.reply ? { ...x, stopped: true } : x)));
  };
  const openConv = (c: Conversation) => {
    if (busy) stop();
    setActiveId(c.id);
    setTurns([{ q: c.q, reply: replyFor(c.q) }]);
  };
  const newChat = () => {
    if (busy) stop();
    setActiveId(null);
    setTurns([]);
  };

  const last = [...turns].reverse().find((t) => t.reply)?.reply;
  const used = last?.used ?? [];

  return (
    <div className={s.layout}>
      <nav className={s.history} aria-label="Chat history">
        <div>
          <Button size="sm" icon="plus" onClick={newChat}>
            New chat
          </Button>
        </div>
        {(['Today', 'This week'] as const).map((g) => (
          <div key={g} className={s.group}>
            <p className="caption-overline text-tertiary">{g}</p>
            {list
              .filter((c) => c.group === g)
              .map((c) => (
                <button key={c.id} type="button" aria-current={activeId === c.id || undefined} className={`body-sm ${s.conv} ${activeId === c.id ? s.convOn : ''}`} onClick={() => openConv(c)}>
                  {c.title}
                </button>
              ))}
          </div>
        ))}
      </nav>

      <section className={s.chat} aria-label="Conversation">
        {turns.length === 0 && (
          <div className={s.empty}>
            <span className={s.mark}>
              <Icon name="sparkles" size={16} />
            </span>
            <p className="heading-sm text-primary">What do you want to know, Arjun?</p>
            <div className={s.chips}>
              {['What should I focus on this week?', 'If I miss Friday, where does Operating Systems land?', 'Which questions are coming in the Operating Systems end-sem?'].map((p) => (
                <button key={p} type="button" className={`label-sm ${s.chip}`} onClick={() => askQ(p, true)}>
                  <Icon name="sparkles" size={12} />
                  {p}
                </button>
              ))}
            </div>
          </div>
        )}
        {turns.map((t, i) => (
          <div key={i} className={s.turn}>
            <p className={`body-sm ${s.me}`}>{t.q}</p>
            {t.stopped && <p className="body-sm text-tertiary">Stopped. Ask again or try a different question.</p>}
            {!t.reply && !t.stopped && busy && i === turns.length - 1 && (
              <div className={s.kaiRow}>
                <span className={s.mark}>
                  <Icon name="sparkles" size={16} />
                </span>
                <div className={s.body}>
                  <ul className={s.steps} aria-live="polite">
                    {thinkingSteps.slice(0, thinking + 1).map((st, j) => (
                      <li key={st} className="body-sm text-primary">
                        {j < thinking ? <Icon name="check" size={14} className={s.ok} /> : <span className={s.spin} aria-hidden="true" />}
                        {st}
                      </li>
                    ))}
                  </ul>
                  <span className={s.skel} />
                  <span className={s.skel} />
                  <div>
                    <Button size="sm" icon="close" onClick={stop}>
                      Stop
                    </Button>
                  </div>
                </div>
              </div>
            )}
            {t.reply && (
              <div className={s.kaiRow}>
                <span className={s.mark}>
                  <Icon name="sparkles" size={16} />
                </span>
                <div className={s.body}>
                  {t.reply.kind === 'answer' ? (
                    <>
                      {t.reply.paragraphs.map((p) => (
                        <p key={p} className="body-sm text-primary">
                          {p}
                        </p>
                      ))}
                      <Sources list={t.reply.sources} />
                      {t.reply.actions && (
                        <div className={s.chips}>
                          {t.reply.actions.map((a) => (
                            <Button key={a.label} size="sm" variant={a.ai ? 'ai' : 'secondary'} icon={a.ai ? 'sparkles' : null} to={a.to ?? '/student'}>
                              {a.label}
                            </Button>
                          ))}
                        </div>
                      )}
                      {i === turns.length - 1 && t.reply.followUps && (
                        <div className={s.chips}>
                          {t.reply.followUps.map((f) => (
                            <button key={f} type="button" className={`label-sm ${s.chip}`} onClick={() => askQ(f)}>
                              <Icon name="sparkles" size={12} />
                              {f}
                            </button>
                          ))}
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <div className={s.cant}>
                        <Icon name="alert" size={16} />
                        <p className="body-sm text-primary">{t.reply.text}</p>
                      </div>
                      {t.reply.options.map((o) => (
                        <button key={o.title} type="button" className={s.option} onClick={() => (o.to ? nav(o.to) : o.ask && askQ(o.ask))}>
                          <Icon name={o.icon} size={16} />
                          <span className={s.grow}>
                            <span className="label-md text-primary">{o.title}</span>
                            <span className="body-xs text-tertiary">{o.meta}</span>
                          </span>
                          <Icon name="chevron-right" size={16} />
                        </button>
                      ))}
                      <Sources list={t.reply.sources} />
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        ))}
        <form
          className={s.composer}
          onSubmit={(e) => {
            e.preventDefault();
            if (!text.trim() && !files.length) return;
            askQ(withAttachments(text, files));
            setFiles([]);
          }}
        >
          <span className={s.composerIcon} aria-hidden="true">
            <Icon name="sparkles" size={16} />
          </span>
          <input className="body-md" aria-label="Ask KAI" placeholder="Ask about your courses, timetable, attendance or campus…" value={text} onChange={(e) => setText(e.target.value)} />
          <AttachButton files={files} onChange={setFiles} disabled={busy} />
          <MicButton value={text} onChange={setText} disabled={busy} />
          <button type="submit" className={s.send} aria-label="Send" disabled={(!text.trim() && !files.length) || busy}>
            <Icon name="send" size={16} />
          </button>
        </form>
        <p className="body-xs text-tertiary">KAI explains and checks your work. It never writes graded work for you, and it answers only from your records and published material.</p>
        <div ref={end} />
      </section>

      <aside className={s.used} aria-labelledby="ak-used">
        <h2 id="ak-used" className="heading-sm text-primary">
          What KAI used
        </h2>
        {used.length ? (
          <ul>
            {used.map((u) => (
              <li key={u} className="body-sm text-secondary">
                <Icon name="file" size={14} />
                {u}
              </li>
            ))}
          </ul>
        ) : (
          <p className="body-sm text-tertiary">Ask a question to see which of your records KAI reads.</p>
        )}
        <Link to="/student/settings/kai" className="label-sm text-link">
          Manage in KAI settings
        </Link>
      </aside>
    </div>
  );
}

function Sources({ list }: { list: string[] }) {
  if (!list.length) return null;
  return (
    <ul className={s.sources} aria-label="Sources">
      {list.map((x) => (
        <li key={x} className="label-sm">
          <Icon name="file" size={12} />
          {x}
        </li>
      ))}
    </ul>
  );
}
