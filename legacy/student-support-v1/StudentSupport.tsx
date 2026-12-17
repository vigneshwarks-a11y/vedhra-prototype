import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge, type BadgeTone } from '@/components/primitives';
import { Card, StatStrip } from '@/components/composites';
import { EmptyState, Input, KaiPromptBar, PageHeader, Tabs, TextArea, Toast } from '@/components/controls';
import { FloatingPanel } from '@/components/kai/FloatingPanel';
import { KaiTaskPanel } from '@/components/kai/KaiTaskPanel';
import { useKai, useKaiLauncher } from '@/layout/KaiContext';
import { caseTypes, popularTopics, studentRequests, type SRequest, type SStatus, type Topic } from '@/data/student/support.sample';
import s from './support.module.css';

type Tab = 'all' | 'open' | 'you' | 'resolved';
const TABS: Tab[] = ['all', 'open', 'you', 'resolved'];
const STATUS: Record<SStatus, [string, BadgeTone]> = { new: ['New', 'info'], progress: ['In progress', 'info'], you: ['Waiting on you', 'warning'], resolved: ['Resolved', 'success'] };
const REPLY_TASK = 'Draft a reply to Kavya M';

/** Kept outside the component so raised requests survive route changes (sample session store). */
let store: SRequest[] = studentRequests;
let nextId = 3109;

type Draft = { area: string; team: string; subject: string; details: string; icon: Topic['icon'] };
type Msg = { who: 'me'; text: string; sources?: undefined } | { who: 'kai'; text: string; sources?: string[] } | { who: 'draft'; draft: Draft; raised?: string } | { who: 'offer'; topic: Topic; done?: boolean };

function draftFor(text: string): Draft {
  const t = popularTopics.find((p) => new RegExp(p.area.split(' ')[0], 'i').test(text) || p.label.toLowerCase() === text.toLowerCase());
  if (t) return { area: t.area, team: t.team, subject: t.subject, details: t.details, icon: t.icon };
  const c = caseTypes.find((x) => new RegExp(x.label.split(' ')[0], 'i').test(text)) ?? caseTypes[caseTypes.length - 1];
  return { area: c.label, team: c.team, subject: text.length > 60 ? text.slice(0, 57) + '…' : text, details: text, icon: c.icon };
}

/** S21 Support (All 182:7260 · Raise 182:7656 · Open 195:16457 · Waiting 195:16762 · Resolved 195:17073). `?tab=` picks the tab. */
export function StudentSupport() {
  const { ask } = useKai();
  const [params, setParams] = useSearchParams();
  const tab: Tab = TABS.includes(params.get('tab') as Tab) ? (params.get('tab') as Tab) : 'all';
  const setTab = (t: Tab) => setParams(t === 'all' ? {} : { tab: t }, { replace: true });
  const [list, setListState] = useState(store);
  const setList = (l: SRequest[]) => {
    store = l;
    setListState(l);
  };
  const [raise, setRaise] = useState(false);
  const [reply, setReply] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const closeToast = useCallback(() => setToast(null), []);
  const closeRaise = useCallback(() => setRaise(false), []);
  const launcher = useMemo(() => ({ context: 'About support', suggestions: ['Where is my scholarship request?', 'What does the Finance office need?'] as [string, string], onOpen: () => setRaise(true) }), []);
  useKaiLauncher(launcher);

  const n = {
    all: list.length,
    open: list.filter((r) => r.status !== 'resolved').length,
    you: list.filter((r) => r.status === 'you').length,
    resolved: list.filter((r) => r.status === 'resolved').length,
    kai: list.filter((r) => r.res.kind === 'kai').length,
  };
  const shown = list.filter((r) => (tab === 'all' ? true : tab === 'open' ? r.status !== 'resolved' : tab === 'you' ? r.status === 'you' : r.status === 'resolved'));

  const sendReply = () => {
    setReply(false);
    setList(
      list.map((r) =>
        r.id === 'SR-3102'
          ? { ...r, status: 'progress', res: { kind: 'waiting', team: 'Finance office' }, when: 'Today, 10:05', last: 'You: Attached my 2025–26 income certificate.', thread: [...r.thread, { who: 'You', time: 'Today, 10:05', text: 'Attached my 2025–26 income certificate.' }] }
          : r,
      ),
    );
    setToast('Reply sent to Kavya M with your income certificate');
  };

  const onRaised = (d: Draft) => {
    const id = `SR-${nextId++}`;
    setList([{ id, area: d.area, icon: d.icon, title: d.subject, last: `You: ${d.details}`, when: 'Today, ' + new Date().toTimeString().slice(0, 5), status: 'new', channel: 'kai', res: { kind: 'raised', team: d.team }, thread: [{ who: 'You', time: 'Today', text: d.details }] }, ...store]);
    setToast(`${id} raised to the ${d.team}`);
    return id;
  };

  return (
    <div className={s.page}>
      <PageHeader
        title="Support"
        subtitle="Raise a request with KAI. It answers what it can from university policies and your records, and sends the rest to the right team."
        actions={
          <Button variant="primary" icon="plus" onClick={() => setRaise(true)}>
            Raise a request
          </Button>
        }
      />
      <KaiPromptBar
        topic="Support"
        onAsk={(q) => (q === REPLY_TASK ? setReply(true) : ask(q))}
        prompts={['Where is my scholarship request?', 'What does the Finance office need?', { label: REPLY_TASK, kind: 'draft' }]}
      />
      <StatStrip
        label="Requests"
        variant="compact"
        stats={[
          { label: 'Open', value: n.open, meta: 'requests' },
          { label: 'Waiting on you', value: n.you, meta: 'needs your reply', tone: n.you ? 'warning' : undefined },
          { label: 'Resolved', value: n.resolved, meta: 'this term' },
          { label: 'Closed by KAI', value: n.kai, meta: 'no ticket needed' },
        ]}
      />
      <Card aria-labelledby="sup-hist">
        <h2 id="sup-hist" className="heading-sm text-primary">
          Request history
        </h2>
        <Tabs
          label="Request history"
          value={tab}
          onChange={setTab}
          items={[
            { id: 'all', label: 'All', count: n.all },
            { id: 'open', label: 'Open', count: n.open },
            { id: 'you', label: 'Waiting on you', count: n.you },
            { id: 'resolved', label: 'Resolved', count: n.resolved },
          ]}
        />
        {shown.length === 0 ? (
          <EmptyState title={tab === 'you' ? 'Nothing is waiting on you' : 'No requests here'} body="New requests you raise with KAI show up in this list." />
        ) : (
          <ul className={s.list}>
            {shown.map((r) => {
              const [label, tone] = STATUS[r.status];
              const open = openId === r.id;
              return (
                <li key={r.id} className={s.item}>
                  <button type="button" className={s.row} aria-expanded={open} onClick={() => setOpenId(open ? null : r.id)}>
                    <span className={s.rowMain}>
                      <span className={`body-xs text-secondary ${s.meta}`}>
                        {r.id} · <Icon name={r.icon} size={12} /> {r.area}
                      </span>
                      <span className="label-md text-primary">{r.title}</span>
                      <span className="body-sm text-secondary">{r.last}</span>
                      <span className={s.tags}>
                        <span className={`label-sm ${s.tag}`}>
                          <Icon name={r.channel === 'kai' ? 'message' : 'mail'} size={12} />
                          {r.channel === 'kai' ? 'KAI chat' : 'Email'}
                        </span>
                        <ResTag r={r} />
                      </span>
                    </span>
                    <span className={s.rowSide}>
                      <span className="body-xs text-secondary">{r.when}</span>
                      <Badge tone={tone}>{label}</Badge>
                    </span>
                  </button>
                  {open && (
                    <ol className={s.thread} aria-label={`${r.id} conversation`}>
                      {r.thread.map((t, i) => (
                        <li key={i}>
                          <span className="label-sm text-primary">{t.who}</span> <span className="body-xs text-tertiary">· {t.time}</span>
                          <p className="body-sm text-secondary">{t.text}</p>
                        </li>
                      ))}
                    </ol>
                  )}
                  {r.status === 'you' && (tab === 'you' || open) && (
                    <div className={s.kaiStrip}>
                      <Icon name="sparkles" size={14} />
                      <p className="body-sm text-primary">Kavya M needs your 2025–26 income certificate. KAI found it in your uploads from August.</p>
                      <button type="button" className="label-sm text-link" onClick={() => setReply(true)}>
                        Attach and reply
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <RaiseChat open={raise} onClose={closeRaise} onRaised={onRaised} />

      <KaiTaskPanel
        open={reply}
        onClose={() => setReply(false)}
        context="Support · SR-3102 · uses your request and your uploads"
        command="Draft a reply to Kavya M with my income certificate."
        steps={[{ text: 'Read Kavya M’s message on SR-3102' }, { text: 'Found “Income certificate 2025–26.pdf” in your uploads from 14 Aug' }, { text: 'Drafted a short reply with it attached' }]}
        resultTitle="Reply to Kavya M · Finance office"
        resultIcon="mail"
        rows={[
          { label: 'To', value: 'Kavya M · Finance office' },
          { label: 'Attachment', value: 'Income certificate 2025–26.pdf' },
        ]}
        preview={<p className="body-sm text-primary">Hi Kavya, I’ve attached my 2025–26 income certificate for the merit scholarship. Thank you. Arjun R</p>}
        confirmLabel="Send reply"
        confirmIcon="send"
        onConfirm={sendReply}
        footnote="Nothing is sent until you choose Send reply."
      />
      {toast && <Toast tone="success" message={toast} onClose={closeToast} />}
    </div>
  );
}

function ResTag({ r }: { r: SRequest }) {
  const { kind, team } = r.res;
  const [icon, text, cls] =
    kind === 'raised'
      ? (['sparkles', `KAI raised to ${team}`, s.tagAi] as const)
      : kind === 'replied'
        ? (['user', `${team} replied · your reply needed`, s.tagWarn] as const)
        : kind === 'waiting'
          ? (['clock', `Waiting on ${team}`, ''] as const)
          : kind === 'kai'
            ? (['sparkles', 'Closed by KAI', s.tagAi] as const)
            : (['check', `Closed by ${team}`, ''] as const);
  return (
    <span className={`label-sm ${s.tag} ${cls}`}>
      <Icon name={icon} size={12} />
      {text}
    </span>
  );
}

/** S21.1 Raise a request with KAI. KAI answers from policy when it can, otherwise drafts the request. Nothing reaches a team until Raise request. */
function RaiseChat({ open, onClose, onRaised }: { open: boolean; onClose: () => void; onRaised: (d: Draft) => string }) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const timer = useRef<number>();
  const body = useRef<HTMLDivElement>(null);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    body.current?.lastElementChild?.scrollIntoView({ block: 'end' });
  }, [msgs, busy]);

  const later = (fn: () => void) => {
    setBusy(true);
    timer.current = window.setTimeout(() => {
      fn();
      setBusy(false);
    }, 700);
  };
  const pickTopic = (t: Topic) => {
    setMsgs((m) => [...m, { who: 'me', text: t.label }]);
    later(() =>
      setMsgs((m) => [...m, ...(t.answer ? [{ who: 'kai', text: t.answer, sources: t.sources } as Msg, { who: 'offer', topic: t } as Msg] : [{ who: 'kai', text: `I’ve drafted this for the ${t.team}. Check it, then raise it.` } as Msg, { who: 'draft', draft: draftFor(t.label) } as Msg])]),
    );
  };
  const send = (q: string) => {
    if (!q.trim() || busy) return;
    setText('');
    setMsgs((m) => [...m, { who: 'me', text: q.trim() }]);
    const d = draftFor(q.trim());
    later(() => setMsgs((m) => [...m, { who: 'kai', text: `This needs the ${d.team}. I’ve drafted the request. Check it, then raise it.` }, { who: 'draft', draft: d }]));
  };
  const updateDraft = (i: number, patch: Partial<Draft>) => setMsgs((m) => m.map((x, j) => (j === i && x.who === 'draft' ? { ...x, draft: { ...x.draft, ...patch } } : x)));

  return (
    <FloatingPanel
      open={open}
      onClose={onClose}
      className={s.float}
      title={
        <span className={s.head}>
          <span className={s.mark}>
            <Icon name="sparkles" size={16} />
          </span>
          <span className={s.headText}>
            <span className="label-md text-primary">KAI · Support</span>
            <span className="body-xs text-tertiary">Answers from policies and your records</span>
          </span>
        </span>
      }
      footer={
        <div className={s.foot}>
          <form
            className={s.composer}
            onSubmit={(e) => {
              e.preventDefault();
              send(text);
            }}
          >
            <input className="body-sm" aria-label="Describe the problem or ask a question" placeholder="Describe the problem or ask a question…" value={text} onChange={(e) => setText(e.target.value)} />
            <button type="submit" className={s.send} aria-label="Send" disabled={!text.trim() || busy}>
              <Icon name="send" size={16} />
            </button>
          </form>
          <p className="body-xs text-tertiary">Nothing reaches a team until you choose Raise request.</p>
        </div>
      }
    >
      <div className={s.chat} ref={body}>
        <div className={s.welcome}>
          <span className={s.markLg}>
            <Icon name="sparkles" size={16} />
          </span>
          <p className="heading-sm text-primary">Hi Arjun, what do you need?</p>
          <p className="body-sm text-secondary">I answer from university policies and your records. If a team needs to act, I draft the request for you to check.</p>
        </div>
        {msgs.length === 0 && (
          <>
            <p className="caption-overline text-tertiary">Popular</p>
            {popularTopics.map((t) => (
              <button key={t.label} type="button" className={s.topic} onClick={() => pickTopic(t)}>
                <span className={s.tile}>
                  <Icon name={t.icon} size={16} />
                </span>
                <span className={s.grow}>
                  <span className="label-md text-primary">{t.label}</span>
                  <span className="body-xs text-tertiary">{t.meta}</span>
                </span>
                <Icon name="chevron-right" size={16} />
              </button>
            ))}
            <p className="caption-overline text-tertiary">All case types</p>
            <div className={s.types}>
              {caseTypes.map((c) => (
                <button key={c.label} type="button" className={`label-sm ${s.type}`} onClick={() => send(`I need help with ${c.label.toLowerCase()}`)}>
                  <Icon name={c.icon} size={16} />
                  {c.label}
                </button>
              ))}
            </div>
          </>
        )}
        {msgs.map((m, i) =>
          m.who === 'me' ? (
            <p key={i} className={`body-sm ${s.me}`}>
              {m.text}
            </p>
          ) : m.who === 'kai' ? (
            <div key={i} className={s.kai}>
              <p className="body-sm text-primary">{m.text}</p>
              {m.sources && <p className="body-xs text-tertiary">Source: {m.sources.join(' · ')}</p>}
            </div>
          ) : m.who === 'offer' ? (
            <div key={i} className={s.chips}>
              <Button
                size="sm"
                disabled={m.done}
                onClick={() => {
                  setMsgs((x) => [...x.map((y, j) => (j === i ? { ...m, done: true } : y)), { who: 'me', text: 'That answers it, thanks' }, { who: 'kai', text: 'Glad it helped. No request was raised.' }]);
                }}
              >
                That answers it
              </Button>
              <Button
                size="sm"
                variant="ai"
                disabled={m.done}
                onClick={() => {
                  setMsgs((x) => [...x.map((y, j) => (j === i ? { ...m, done: true } : y)), { who: 'kai', text: `Here’s a draft for the ${m.topic.team}.` }, { who: 'draft', draft: draftFor(m.topic.label) }]);
                }}
              >
                Draft a request
              </Button>
            </div>
          ) : (
            <div key={i} className={s.draft}>
              <p className="caption-overline text-ai">Draft request · {m.draft.team}</p>
              {m.raised ? (
                <>
                  <p className="label-md text-primary">{m.draft.subject}</p>
                  <p className="body-sm text-success">
                    <Icon name="check" size={14} /> Raised as {m.raised}. You’ll see replies in Request history.
                  </p>
                </>
              ) : (
                <>
                  <label className="label-sm text-secondary">
                    Subject
                    <Input aria-label="Subject" value={m.draft.subject} onChange={(e) => updateDraft(i, { subject: e.target.value })} />
                  </label>
                  <label className="label-sm text-secondary">
                    Details
                    <TextArea aria-label="Details" rows={3} value={m.draft.details} onChange={(e) => updateDraft(i, { details: e.target.value })} />
                  </label>
                  <div className={s.chips}>
                    <Button size="sm" variant="primary" icon="send" disabled={!m.draft.subject.trim()} onClick={() => {
                      const id = onRaised(m.draft);
                      setMsgs((x) => x.map((y, j) => (j === i && y.who === 'draft' ? { ...y, raised: id } : y)));
                    }}>
                      Raise request
                    </Button>
                    <Button size="sm" onClick={() => setMsgs((x) => [...x.filter((_, j) => j !== i), { who: 'kai', text: 'Discarded. Nothing was sent.' }])}>
                      Discard
                    </Button>
                  </div>
                </>
              )}
            </div>
          ),
        )}
        {busy && <p className="body-sm text-secondary">KAI is checking policies and your records…</p>}
      </div>
    </FloatingPanel>
  );
}
