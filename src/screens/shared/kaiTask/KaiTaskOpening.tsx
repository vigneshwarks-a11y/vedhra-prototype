import { useMemo, useState, type ReactNode } from 'react';
import { Icon, type IconName } from '@/components/Icon';
import { InfoTip } from '@/components/InfoTip';
import { Composer } from '@/components/kai/AgentWorkspace';
import type { KaiTask } from '@/data/kaiTasks.sample';
import { useKai } from '@/layout/KaiContext';
import { BriefCard, HomeCard, RecentChats, recentChats } from '../kaiHome/KaiHome';
import { greetingFor } from '../kaiHome/kaiHomeData';
import h from '../kaiHome/kaiHome.module.css';
import { greetingTask, insightFor, suggestionsFor, type Suggestion } from './kaiTaskSuggestions';
import o from './kaiTaskOpening.module.css';

const DANGER = /overdue|overlap|clash|miss|late\b|unpaid|risk/i;
const WARN = /below|due|tomorrow|today|waiting|pending|short/i;
const lower = (x: string) => x.toLowerCase();

/** The job verb for a card button: “Send check-in notes to the 6 students…” → “Send check-in notes”. */
export const jobVerb = (label: string) => {
  const STOP = /\s+(a|an|the|your|my|of|to|for|in|and|with|me)$/i;
  const trim = (x: string) => {
    let y = x
      .replace(/[“"”].*$/, '')
      .replace(/[.,:;]$/, '')
      .trim();
    while (STOP.test(y)) y = y.replace(STOP, '');
    return y;
  };
  const head = label.split(/\s+(?:for|in|around|from|on|of|with|and|before|after)\s+/i)[0];
  const short = trim(head.split(/\s+/).slice(0, 3).join(' '));
  return short.includes(' ') ? short : trim(label.split(/\s+/).slice(0, 4).join(' '));
};

type Card = { key: string; tone: string; icon: IconName; title: string; line: string; cta: string; run: () => void };

/**
 * Opening screen of every “… with KAI” chat, in the KAI home look: greeting and one data line, the Ask anything composer,
 * one brief card, “For you here” (6 cards from the task: the jobs KAI can do, then its top questions), More questions, Recent chats.
 */
export function KaiTaskOpening({
  t,
  firstName,
  onJob,
  onQuestion,
  onSend,
  onReport,
  report,
  reportNode,
  asked,
  disabled,
}: {
  t: KaiTask;
  firstName: string;
  onJob: (id: string) => void;
  onQuestion: (s: Suggestion) => void;
  onSend: (text: string) => void;
  onReport: () => void;
  report: 'off' | 'busy' | 'ready';
  reportNode: ReactNode;
  asked: string[];
  disabled?: boolean;
}) {
  const { ask, openPanel } = useKai();
  const [more, setMore] = useState(false);
  const ins = insightFor(t);
  const sug = useMemo(() => suggestionsFor(t), [t]);
  const summary = t.tiles
    .slice(0, 3)
    .map((x) => `${x.value} ${lower(x.label)}`)
    .join(' · ');
  const chats = useMemo(
    () =>
      recentChats(t.portal, 50)
        .filter((c) => c.where === t.from.label || c.where === t.title)
        .slice(0, 3),
    [t],
  );

  const cards = useMemo<Card[]>(() => {
    const jobs = [...t.actions].sort((a, b) => Number(!!b.kai) - Number(!!a.kai));
    const qs = [...sug.top, ...sug.more].filter((x): x is Extract<Suggestion, { kind: 'q' }> => x.kind === 'q' && !asked.includes(x.text));
    const nJobs = Math.min(jobs.length, 6 - Math.min(qs.length, 3));
    const nQs = Math.min(qs.length, 6 - nJobs);
    const jobCards: Card[] = jobs.slice(0, nJobs).map((a) => {
      const tone = DANGER.test(a.why) ? 'danger' : WARN.test(a.why) ? 'warning' : a.kai ? 'ai' : 'info';
      return { key: a.id, tone, icon: tone === 'danger' ? 'alert' : tone === 'warning' ? 'clock' : a.kai ? 'sparkles' : 'task', title: a.label, line: a.why, cta: jobVerb(a.label), run: () => onJob(a.id) };
    });
    const qCards: Card[] = qs.slice(0, nQs).map((q, i) => {
      const tile = t.tiles[i % Math.max(1, t.tiles.length)];
      return { key: q.text, tone: 'info', icon: 'message', title: q.text, line: tile ? `${tile.label}: ${tile.value}` : (t.points[i] ?? t.noticed), cta: 'Ask', run: () => onQuestion(q) };
    });
    return [...jobCards, ...qCards];
  }, [t, sug, asked, onJob, onQuestion]);

  const extra = [...sug.more, ...sug.top].filter((x, i, a) => x.kind === 'q' && !asked.includes(x.text) && !cards.some((c) => c.key === x.text) && a.findIndex((y) => y.text === x.text) === i);

  if (t.portal === 'admin') {
    /* Admin: KAI opens the conversation itself and offers the next steps as answers to click */
    const jobs = cards.filter((c) => c.cta !== 'Ask');
    const qs = [...cards.filter((c) => c.cta === 'Ask'), ...extra.map((x) => ({ key: x.text, title: x.text, run: () => onQuestion(x as Extract<Suggestion, { kind: 'q' }>) }))];
    return (
      <div className={h.page}>
        <header className={o.taskHead}>
          <span className={o.taskIcon}>
            <Icon name="sparkles" size={20} />
          </span>
          <div className={o.taskText}>
            <p className="caption-overline text-tertiary">{t.from.label} · with KAI</p>
            <h1 className="heading-lg text-primary">{t.title}</h1>
          </div>
        </header>
        <div className={o.kaiMsg}>
          <span className={o.kaiAv} aria-hidden="true">
            <Icon name="sparkles" size={16} />
          </span>
          <div className={o.kaiBody}>
            <p className="body-md text-primary">
              I looked at {t.sources}.{' '}
              {summary && (
                <>
                  Right now: <b>{summary}</b>.
                </>
              )}
            </p>
            <p className="body-md text-primary">
              <b>{ins.title}</b>
            </p>
            <button type="button" className={`label-sm ${o.kaiLink}`} onClick={onReport}>
              Show me the short report
            </button>
            {report !== 'off' && <div className={o.report}>{report === 'busy' ? <p className="body-sm text-tertiary">Writing your report…</p> : reportNode}</div>}
            <p className="body-md text-primary">What would you like to do?</p>
            <div className={o.chips}>
              {jobs.map((c, i) => (
                <button key={c.key} type="button" className={`${o.chip} ${i === 0 ? o.chipPrimary : ''}`} onClick={c.run} disabled={disabled}>
                  {c.title}
                </button>
              ))}
            </div>
            {qs.length > 0 && (
              <>
                <p className="body-sm text-secondary">Or ask me</p>
                <div className={o.chips}>
                  {(more ? qs : qs.slice(0, 4)).map((c) => (
                    <button key={c.key} type="button" className={o.chip} onClick={c.run} disabled={disabled}>
                      {c.title}
                    </button>
                  ))}
                  {qs.length > 4 && (
                    <button type="button" className={`label-sm ${o.kaiLink}`} onClick={() => setMore((v) => !v)}>
                      {more ? 'Fewer questions' : `${qs.length - 4} more questions`}
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
        <div className={h.ask}>
          <Composer placeholder={`Or type your own, e.g. a question about ${t.from.label.toLowerCase()}`} label="Ask KAI" onSend={onSend} disabled={disabled} />
        </div>
        {chats.length > 0 && <RecentChats chats={chats} onPick={(c) => ask(c.title)} onAll={() => openPanel()} />}
      </div>
    );
  }

  return (
    <div className={h.page}>
      {
        <header className={h.greet}>
          <h1 className="heading-lg text-primary">
            {greetingFor()}, {firstName}.
          </h1>
          <p className="body-md text-secondary">{greetingTask(t)}</p>
          {summary && <p className="body-sm text-tertiary">{summary}</p>}
        </header>
      }

      <div className={h.ask}>
        <Composer placeholder="Ask anything" label="Ask KAI" onSend={onSend} disabled={disabled} />
      </div>

      <BriefCard
        title={ins.title}
        line={`From ${t.sources}`}
        label="What KAI noticed"
        infoLabel="About this"
        info="The most important thing KAI found on this page. Open it for a short report. Nothing is sent to anyone."
        onOpen={onReport}
      />
      {report !== 'off' && <div className={o.report}>{report === 'busy' ? <p className="body-sm text-tertiary">Writing your report…</p> : reportNode}</div>}

      <section className={h.section} aria-label="For you here">
        <div className={h.sectionHead}>
          <h2 className="heading-sm text-primary">For you here</h2>
          <InfoTip label="How these are ordered">Jobs KAI can do come first, with the ones it suggests at the top, then the questions it can answer. Taken from this page’s own records.</InfoTip>
        </div>
        <div className={h.grid}>
          {cards.map((c) => (
            <HomeCard key={c.key} tone={c.tone} icon={c.icon} title={c.title} line={c.line} cta={c.cta} onClick={c.run} />
          ))}
        </div>
      </section>

      {extra.length > 0 && (
        <section className={h.section} aria-label="More questions">
          <button type="button" className={`label-md ${o.disclosure}`} aria-expanded={more} onClick={() => setMore((v) => !v)}>
            More questions <Icon name={more ? 'chevron-up' : 'chevron-down'} size={14} />
          </button>
          {more && (
            <ul className={o.more}>
              {extra.map((x) => (
                <li key={x.text}>
                  <button type="button" className={h.recent} onClick={() => onQuestion(x as Extract<Suggestion, { kind: 'q' }>)}>
                    <Icon name="message" size={16} />
                    <span className="label-md text-primary">{x.text}</span>
                    <Icon name="arrow-right" size={14} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {chats.length > 0 && <RecentChats chats={chats} onPick={(c) => ask(c.title)} onAll={() => openPanel()} />}
    </div>
  );
}
