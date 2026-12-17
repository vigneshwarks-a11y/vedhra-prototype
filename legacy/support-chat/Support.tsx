import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge, type BadgeTone } from '@/components/primitives';
import { Card } from '@/components/composites';
import { KaiWorking, PageHeader, Toast } from '@/components/controls';
import { useKaiLauncher } from '@/layout/KaiContext';
import {
  FIRST_NEW_REQUEST,
  GREETING,
  answeredStat,
  answers,
  drafts,
  fillIntro,
  genericDraft,
  olderRequests,
  reproduceSteps,
  requests as baseRequests,
  seed,
  starterPrompts,
  statusLabel,
  teamHints,
  teams,
  type AnswerAction,
  type RequestDraft,
  type SupportRequest,
  type TeamId,
} from '@/data/support.sample';
import { Composer, KaiAvatar, PersonAvatar, RequestCard, Typing } from './support/ChatParts';
import s from './Support.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

const LAUNCHER = {
  context: 'About Service & Support',
  suggestions: ['What is the status of my open tickets?', 'How do I apply for duty leave to attend a conference?'] as [string, string],
};
const STEP_MS = 700;

type UiAction = AnswerAction | { kind: 'escalate'; label: string; srId: string };

type Msg =
  | { id: number; kind: 'you'; text: string; files?: string[] }
  | { id: number; kind: 'kai'; text: string; sources?: string[]; actions?: UiAction[]; answered?: boolean; used?: string; query?: string }
  | { id: number; kind: 'chips' }
  | { id: number; kind: 'working'; steps: string[]; current: number }
  | { id: number; kind: 'fill'; text: string; draft: RequestDraft; state: 'draft' | 'editing' | 'sent'; srId?: string }
  | { id: number; kind: 'sent'; text: string; srId: string; escalated: boolean }
  | { id: number; kind: 'handoff'; summary: string }
  | { id: number; kind: 'person'; team: TeamId; text: string; file?: string }
  | { id: number; kind: 'typing'; team: TeamId }
  | { id: number; kind: 'banner'; text: string; tone: 'success' | 'info' }
  | { id: number; kind: 'feedback'; srId: string; choice?: 'yes' | 'reopen' };

type Thread = { mode: 'kai' } | { mode: 'raised'; srId: string; team: TeamId } | { mode: 'person'; srId: string; team: TeamId; asked: boolean };

type Core = {
  msgs: Msg[];
  reqs: SupportRequest[];
  stat: { answered: number; total: number };
  thread: Thread;
  nextNo: number;
  reqDrafts: Record<string, RequestDraft>;
  closed?: string;
};

let uid = 1000;
const nid = () => ++uid;

function seedCore(state: string | null): Core {
  const base: Core = { msgs: [], reqs: baseRequests, stat: answeredStat, thread: { mode: 'kai' }, nextNo: FIRST_NEW_REQUEST, reqDrafts: {} };
  const lms = drafts.lms;
  const sr = `SR-${FIRST_NEW_REQUEST}`;
  const newReq = (status: SupportRequest['status']): SupportRequest => ({ id: sr, title: lms.title, team: 'it', status, note: '' });
  if (state === 'raised') {
    return {
      ...base,
      reqs: [newReq('raised'), ...baseRequests],
      stat: { ...answeredStat },
      thread: { mode: 'raised', srId: sr, team: 'it' },
      nextNo: FIRST_NEW_REQUEST + 1,
      reqDrafts: { [sr]: lms },
      msgs: [
        { id: nid(), kind: 'you', text: seed.lmsQuestion },
        { id: nid(), kind: 'fill', text: fillIntro.lms, draft: lms, state: 'sent', srId: sr },
        { id: nid(), kind: 'you', text: seed.sendIt },
        { id: nid(), kind: 'sent', srId: sr, escalated: false, text: sentText(sr, 'it') },
      ],
    };
  }
  if (state === 'escalated') {
    const p = teams.it.person;
    return {
      ...base,
      reqs: [newReq('person'), ...baseRequests],
      thread: { mode: 'person', srId: sr, team: 'it', asked: true },
      nextNo: FIRST_NEW_REQUEST + 1,
      reqDrafts: { [sr]: lms },
      msgs: [
        { id: nid(), kind: 'handoff', summary: lms.summary },
        { id: nid(), kind: 'person', team: 'it', text: lms.personReply.text, file: lms.personReply.file },
        { id: nid(), kind: 'you', text: seed.thanks },
        { id: nid(), kind: 'banner', tone: 'success', text: `${p.first} marked ${sr} as resolved. ${lms.resolvedNote}` },
        { id: nid(), kind: 'feedback', srId: sr },
      ],
    };
  }
  const a = answers.leave;
  return {
    ...base,
    msgs: [
      { id: nid(), kind: 'kai', text: GREETING },
      { id: nid(), kind: 'chips' },
      { id: nid(), kind: 'you', text: starterPrompts[0] },
      { id: nid(), kind: 'kai', text: a.text, sources: a.sources, actions: a.actions },
    ],
  };
}

function sentText(sr: string, team: TeamId) {
  const t = teams[team];
  return `Sent as ${sr} to the ${t.desk}. Expected reply ${t.sla}. I’ll tell you when someone picks it up, and you can keep chatting here.`;
}

const guessTeam = (text: string): TeamId => teamHints.find(([re]) => re.test(text))?.[1] ?? 'desk';
const PROBLEM = /not working|broken|fail|error|can.?t|cannot|won.?t|doesn.?t|issue|problem|stuck/i;

export function Support() {
  useKaiLauncher(LAUNCHER);
  const [params, setParams] = useSearchParams();
  const [core, setCore] = useState<Core>(() => seedCore(params.get('state')));
  const coreRef = useRef(core);
  coreRef.current = core;
  const [busy, setBusy] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [toast, setToast] = useState<{ message: string; tone?: 'success' | 'neutral'; action?: { label: string; onClick: () => void } } | null>(null);
  const timers = useRef(new Set<number>());
  const logRef = useRef<HTMLOListElement>(null);
  const prevLen = useRef(core.msgs.length);

  useEffect(() => {
    const all = timers.current;
    return () => all.forEach((t) => clearTimeout(t));
  }, []);

  useEffect(() => {
    if (core.msgs.length > prevLen.current) { const el = logRef.current; if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' }); }
    prevLen.current = core.msgs.length;
  }, [core.msgs.length]);

  const later = useCallback((fn: () => void, ms: number) => {
    const t = window.setTimeout(() => {
      timers.current.delete(t);
      fn();
    }, ms);
    timers.current.add(t);
  }, []);

  const push = useCallback((...m: Msg[]) => setCore((c) => ({ ...c, msgs: [...c.msgs, ...m] })), []);
  const patch = useCallback(
    (id: number, fn: (m: Msg) => Msg | null) =>
      setCore((c) => ({ ...c, msgs: c.msgs.flatMap((m) => (m.id === id ? (fn(m) ? [fn(m)!] : []) : [m])) })),
    [],
  );
  const setReq = (id: string, status: SupportRequest['status']) =>
    setCore((c) => ({ ...c, reqs: c.reqs.map((r) => (r.id === id ? { ...r, status } : r)) }));

  /** KAI's timed working steps, then the result */
  const run = (steps: string[], done: () => void) => {
    const id = nid();
    setBusy(true);
    push({ id, kind: 'working', steps, current: 0 });
    steps.forEach((_, i) => later(() => patch(id, (m) => ({ ...m, current: i + 1 }) as Msg), STEP_MS * (i + 1)));
    later(() => {
      patch(id, () => null);
      setBusy(false);
      done();
    }, STEP_MS * steps.length + 300);
  };

  const answer = (key: keyof typeof answers, query?: string) => {
    const a = answers[key] as { steps: string[]; text: string; sources: string[]; actions?: AnswerAction[] };
    run(a.steps, () => push({ id: nid(), kind: 'kai', text: a.text, sources: a.sources, actions: a.actions, query }));
  };

  const fill = (draft: RequestDraft, intro: string, steps: string[]) =>
    run(steps, () => push({ id: nid(), kind: 'fill', text: intro, draft, state: 'draft' }));

  const statusOf = (id: string) => {
    const all = [...coreRef.current.reqs, ...olderRequests];
    const r = all.find((x) => x.id === id);
    run(['Reading your request tracker'], () => {
      if (!r) return push({ id: nid(), kind: 'kai', text: `I can’t find ${id} in your requests.`, sources: ['Request tracker'] });
      const t = teams[r.team];
      let text = r.note;
      const actions: UiAction[] = [];
      if (r.status === 'raised') {
        text = `${id} is with the ${t.desk}. Expected reply ${t.sla}. Nobody has picked it up yet.`;
        actions.push({ kind: 'escalate', label: 'Talk to a person now', srId: id });
      } else if (r.status === 'person') text = `${t.person.name} from ${t.person.from} is working on ${id}.`;
      else if (!text) text = `${id} is resolved.`;
      push({ id: nid(), kind: 'kai', text, sources: [`Request tracker · ${id}`], actions });
    });
  };

  const sendDraft = (fillId: number, withYou: boolean) => {
    const snap = coreRef.current;
    const m = snap.msgs.find((x) => x.id === fillId);
    if (!m || m.kind !== 'fill') return;
    const sr = `SR-${snap.nextNo}`;
    const team = m.draft.team;
    setCore((c) => ({
      ...c,
      msgs: [
        ...c.msgs.map((x) => (x.id === fillId ? ({ ...x, state: 'sent', srId: sr } as Msg) : x)),
        ...(withYou ? [{ id: nid(), kind: 'you', text: seed.sendIt } as Msg] : []),
      ],
      reqs: [{ id: sr, title: m.draft.title, team, status: 'raised', note: '' }, ...c.reqs],
      stat: { ...c.stat, total: c.stat.total + 1 },
      nextNo: c.nextNo + 1,
      thread: { mode: 'raised', srId: sr, team },
      reqDrafts: { ...c.reqDrafts, [sr]: m.draft },
      closed: undefined,
    }));
    setBusy(true);
    later(() => {
      setBusy(false);
      push({ id: nid(), kind: 'sent', srId: sr, escalated: false, text: sentText(sr, team) });
    }, 900);
    setToast({
      message: `${sr} sent to the ${teams[team].desk} (local)`,
      tone: 'success',
      action: {
        label: 'Undo',
        onClick: () => {
          timers.current.forEach((t) => clearTimeout(t));
          timers.current.clear();
          setBusy(false);
          setCore(snap);
          setToast({ message: 'Request not sent. You can still edit it.' });
        },
      },
    });
  };

  const escalate = (srId: string) => {
    const c = coreRef.current;
    const draft = c.reqDrafts[srId];
    if (!draft || c.thread.mode === 'person') return;
    const team = draft.team;
    const p = teams[team].person;
    setCore((x) => ({ ...x, msgs: x.msgs.map((m) => (m.kind === 'sent' && m.srId === srId ? { ...m, escalated: true } : m)) }));
    run([`Writing a summary for ${teams[team].desk}`, 'Handing over to a person'], () => {
      setCore((x) => ({
        ...x,
        thread: { mode: 'person', srId, team, asked: false },
        reqs: x.reqs.map((r) => (r.id === srId ? { ...r, status: 'person' } : r)),
      }));
      const typing = nid();
      push({ id: nid(), kind: 'handoff', summary: draft.summary }, { id: typing, kind: 'typing', team });
      setBusy(true);
      later(() => {
        setBusy(false);
        patch(typing, () => ({ id: typing, kind: 'person', team, text: draft.personReply.text, file: draft.personReply.file }));
      }, 1600);
      setToast({ message: `${p.name} from ${p.from} joined the chat` });
    });
  };

  const personReply = (thread: Extract<Thread, { mode: 'person' }>) => {
    const p = teams[thread.team].person;
    const draft = coreRef.current.reqDrafts[thread.srId];
    const typing = nid();
    push({ id: typing, kind: 'typing', team: thread.team });
    setBusy(true);
    later(() => {
      setBusy(false);
      if (!thread.asked) {
        patch(typing, () => ({ id: typing, kind: 'banner', tone: 'success', text: `${p.first} marked ${thread.srId} as resolved. ${draft?.resolvedNote ?? ''}`.trim() }));
        push({ id: nid(), kind: 'feedback', srId: thread.srId });
        setCore((c) => ({ ...c, thread: { ...thread, asked: true } }));
      } else {
        patch(typing, () => ({ id: typing, kind: 'person', team: thread.team, text: `Thanks, I’ve added that to ${thread.srId}.` }));
      }
    }, 1400);
  };

  const handleText = (text: string, files: string[] = []) => {
    const t = text || 'Here’s a file.';
    push({ id: nid(), kind: 'you', text: t, files: files.length ? files : undefined });
    const c = coreRef.current;
    if (c.thread.mode === 'person') return personReply(c.thread);
    const openDraft = [...c.msgs].reverse().find((m) => m.kind === 'fill' && m.state !== 'sent');
    if (/^(yes,? )?send( it)?\b/i.test(t) && openDraft) return sendDraft(openDraft.id, false);
    const sr = t.match(/SR-\d{4}/i)?.[0].toUpperCase();
    if (sr) return statusOf(sr);
    if (/\b(person|human|someone|agent)\b/i.test(t)) {
      if (c.thread.mode === 'raised') return escalate(c.thread.srId);
      return fill(genericDraft(t, 'desk'), fillIntro.generic, reproduceSteps.generic);
    }
    if (/duty leave|conference/i.test(t)) return answer('duty');
    if (/leave/i.test(t)) return answer('leave');
    if (/lms|gradebook|export/i.test(t)) return fill(drafts.lms, fillIntro.lms, reproduceSteps.lms);
    if (/room|make-?up/i.test(t)) return answer('room');
    if (/reimburs|travel claim/i.test(t)) return answer('reimbursement');
    if (/status|ticket|my requests|open requests/i.test(t)) return answer('tickets');
    if (/projector|flicker/i.test(t)) return statusOf('SR-2041');
    if (PROBLEM.test(t)) return fill(genericDraft(t, guessTeam(t)), fillIntro.generic, reproduceSteps.generic);
    if (c.thread.mode === 'raised') {
      const th = c.thread;
      return run(['Adding it to the request'], () =>
        push({ id: nid(), kind: 'kai', text: `Added to ${th.srId}. ${teams[th.team].short} will see it with the request.`, sources: ['Your message'] }),
      );
    }
    answer('unknown', t);
  };

  // /support?ask=… (links from Ask KAI and Home) starts the chat with that question
  useEffect(() => {
    const ask = params.get('ask');
    if (!ask) return;
    const t = window.setTimeout(() => {
      handleText(ask);
      setParams((p) => {
        p.delete('ask');
        return p;
      }, { replace: true });
    }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onAction = (msg: Extract<Msg, { kind: 'kai' }>, a: UiAction) => {
    if (a.kind === 'answered') {
      patch(msg.id, (m) => ({ ...m, answered: true }) as Msg);
      setCore((c) => ({ ...c, stat: { answered: c.stat.answered + 1, total: c.stat.total + 1 } }));
      return;
    }
    patch(msg.id, (m) => ({ ...m, used: a.label }) as Msg);
    if (a.kind === 'fill') return fill(drafts[a.draft], fillIntro.answer, ['Filling in the request from your records']);
    if (a.kind === 'raise') {
      const q = msg.query ?? 'Help needed';
      return fill(genericDraft(q, guessTeam(q)), fillIntro.generic, ['Filling in the request']);
    }
    escalate(a.srId);
  };

  const onFeedback = (id: number, srId: string, choice: 'yes' | 'reopen') => {
    patch(id, (m) => ({ ...m, choice }) as Msg);
    const team = coreRef.current.reqDrafts[srId]?.team ?? 'it';
    const p = teams[team].person;
    if (choice === 'yes') {
      setReq(srId, 'resolved');
      setCore((c) => ({ ...c, thread: { mode: 'kai' }, closed: srId }));
      push({ id: nid(), kind: 'kai', text: `Glad that’s sorted. ${srId} is closed. Ask me anything else.`, sources: [`Request tracker · ${srId}`] });
      setToast({ message: `${srId} closed`, tone: 'success' });
    } else {
      setReq(srId, 'person');
      setCore((c) => ({ ...c, thread: { mode: 'person', srId, team, asked: false } }));
      push({ id: nid(), kind: 'banner', tone: 'info', text: `${srId} reopened. ${p.first} has been told it isn’t fixed yet.` });
      const typing = nid();
      push({ id: typing, kind: 'typing', team });
      setBusy(true);
      later(() => {
        setBusy(false);
        patch(typing, () => ({ id: typing, kind: 'person', team, text: 'Sorry about that. Could you tell me what still isn’t working?' }));
      }, 1400);
    }
  };

  const { msgs, thread } = core;
  const latestDraft = [...msgs].reverse().find((m) => m.kind === 'fill' && m.state !== 'sent')?.id;
  const person = thread.mode === 'person' ? teams[thread.team].person : null;
  const title = person ? `Support chat · ${person.name} from ${person.from} joined` : 'Support chat with KAI';
  const badge: { label: string; tone: BadgeTone } =
    thread.mode === 'person'
      ? { label: 'With a person', tone: 'ai' }
      : thread.mode === 'raised'
        ? { label: `Request ${thread.srId} raised`, tone: 'ai' }
        : core.closed
          ? { label: `${core.closed} resolved`, tone: 'success' }
          : { label: 'KAI', tone: 'ai' };
  const placeholder = person
    ? `Reply to ${person.first}…`
    : thread.mode === 'raised'
      ? `Add more detail for ${teams[thread.team].short}…`
      : 'Describe the problem or ask a question…';
  const rows = [...core.reqs, ...(showAll ? olderRequests : [])];

  const render = (m: Msg) => {
    switch (m.kind) {
      case 'you':
        return (
          <div className={s.you}>
            <p className={cx('body-sm', s.youBubble)}>
              <span className="visually-hidden">You: </span>
              {m.text}
            </p>
            {m.files && (
              <div className={s.youFiles}>
                {m.files.map((f) => (
                  <Badge key={f}>{f}</Badge>
                ))}
              </div>
            )}
          </div>
        );
      case 'chips':
        return (
          <ul className={s.chips} aria-label="Suggested questions">
            {starterPrompts.map((p) => (
              <li key={p}>
                <button type="button" className={cx('label-sm', s.chip)} disabled={busy || thread.mode === 'person'} onClick={() => handleText(p)}>
                  {p}
                </button>
              </li>
            ))}
          </ul>
        );
      case 'handoff':
        return (
          <div className={s.handoff}>
            <p className={cx('label-sm text-ai', s.handoffHead)}>
              <Icon name="sparkles" size={14} />
              KAI handed this over with a summary
            </p>
            <p className="body-sm text-primary">{m.summary}</p>
          </div>
        );
      case 'banner':
        return (
          <p className={cx('body-sm', s.banner, m.tone === 'info' && s.bannerInfo)} role="status">
            <Icon name={m.tone === 'success' ? 'check' : 'info'} size={16} />
            {m.text}
          </p>
        );
      case 'feedback':
        return (
          <div className={s.feedback}>
            <span className="label-md text-primary">Was this resolved?</span>
            {m.choice ? (
              <span className={cx('body-sm', s.doneLine)}>
                <Icon name="check" size={14} />
                {m.choice === 'yes' ? 'Yes, closed' : 'Reopened'}
              </span>
            ) : (
              <>
                <Button size="sm" icon={null} className={s.compact} onClick={() => onFeedback(m.id, m.srId, 'yes')}>
                  Yes
                </Button>
                <Button size="sm" icon={null} className={s.compact} onClick={() => onFeedback(m.id, m.srId, 'reopen')}>
                  Reopen
                </Button>
              </>
            )}
          </div>
        );
      case 'typing':
        return (
          <div className={s.them}>
            <PersonAvatar initials={teams[m.team].person.initials} />
            <Typing name={teams[m.team].person.name} />
          </div>
        );
      case 'person': {
        const p = teams[m.team].person;
        return (
          <div className={s.them}>
            <PersonAvatar initials={p.initials} />
            <div className={s.bubble}>
              <span className="visually-hidden">{p.name}: </span>
              <p className="body-sm text-primary">{m.text}</p>
              {m.file && (
                <button type="button" className={cx('label-sm', s.file)} onClick={() => setToast({ message: `${m.file} is a sample file, so it isn’t downloaded` })}>
                  <Icon name="file" size={16} />
                  {m.file}
                </button>
              )}
            </div>
          </div>
        );
      }
      default:
        return (
          <div className={s.them}>
            <KaiAvatar />
            <div className={s.bubble}>
              <span className="visually-hidden">KAI: </span>
              {m.kind === 'working' && <KaiWorking steps={m.steps} current={m.current} title="KAI is working on it" />}
              {m.kind === 'kai' && (
                <>
                  <p className="body-sm text-primary">{m.text}</p>
                  {m.sources && m.sources.length > 0 && (
                    <div className={s.sources} aria-label="Sources">
                      {m.sources.map((src) => (
                        <Badge key={src}>{src}</Badge>
                      ))}
                    </div>
                  )}
                  {m.answered ? (
                    <p className={cx('body-xs', s.doneLine)}>
                      <Icon name="check" size={14} />
                      Marked as answered, no ticket needed
                    </p>
                  ) : (
                    m.actions &&
                    m.actions.length > 0 && (
                      <div className={s.actions}>
                        {m.actions.map((a) => (
                          <Button
                            key={a.label}
                            size="sm"
                            variant={a.kind === 'answered' ? 'secondary' : 'ai'}
                            icon={a.kind === 'answered' ? 'check' : a.kind === 'escalate' ? 'user' : 'sparkles'}
                            className={s.compact}
                            disabled={busy || !!m.used}
                            onClick={() => onAction(m, a)}
                          >
                            {a.label}
                          </Button>
                        ))}
                      </div>
                    )
                  )}
                </>
              )}
              {m.kind === 'fill' && (
                <>
                  <p className="body-sm text-primary">{m.text}</p>
                  <RequestCard
                    draft={m.draft}
                    state={m.state}
                    srId={m.srId}
                    primary={m.id === latestDraft}
                    disabled={busy}
                    onSend={() => sendDraft(m.id, true)}
                    onEdit={() => patch(m.id, (x) => ({ ...x, state: 'editing' }) as Msg)}
                    onCancel={() => patch(m.id, (x) => ({ ...x, state: 'draft' }) as Msg)}
                    onSave={(d) => patch(m.id, (x) => ({ ...x, draft: d, state: 'draft' }) as Msg)}
                  />
                </>
              )}
              {m.kind === 'sent' && (
                <>
                  <p className="body-sm text-primary">{m.text}</p>
                  <div className={s.actions}>
                    <Button size="sm" icon="user" className={s.compact} disabled={busy || m.escalated} onClick={() => escalate(m.srId)}>
                      {m.escalated ? 'Handed over to a person' : 'Talk to a person now'}
                    </Button>
                  </div>
                </>
              )}
            </div>
          </div>
        );
    }
  };

  return (
    <div className={s.page}>
      <PageHeader title="Service & Support" subtitle="Ask KAI first. If KAI can’t fix it, it raises the request for you and a person takes over." />
      <div className={s.layout}>
        <section className={s.chat} aria-labelledby="support-chat-title">
          <div className={s.chatHead}>
            <Icon name="sparkles" size={16} />
            <h2 id="support-chat-title" className="heading-sm text-primary">
              {title}
            </h2>
            <Badge tone={badge.tone}>{badge.label}</Badge>
          </div>
          <ol ref={logRef} className={s.log} aria-label="Conversation" aria-live="polite">
            {msgs.map((m) => (
              <li key={m.id}>{render(m)}</li>
            ))}
          </ol>
          <Composer
            placeholder={placeholder}
            busy={busy}
            onSend={handleText}
            listenSample={thread.mode === 'kai' ? 'The projector in Room 201 is flickering again' : 'It still fails when I export Internal 2 as well'}
          />
        </section>

        <aside className={s.side}>
          <Card>
            <div className={s.trackerHead}>
              <h2 className="heading-sm text-primary">My requests</h2>
              <button type="button" className={cx('label-sm', s.textLink)} aria-expanded={showAll} onClick={() => setShowAll((v) => !v)}>
                {showAll ? 'Fewer' : 'All'}
              </button>
            </div>
            <ul className={s.tracker}>
              {rows.map((r) => {
                const st = statusLabel(r);
                return (
                  <li key={r.id}>
                    <button
                      type="button"
                      className={s.trackRow}
                      disabled={busy}
                      onClick={() => {
                        push({ id: nid(), kind: 'you', text: `What’s the status of ${r.id}?` });
                        statusOf(r.id);
                      }}
                      aria-label={`${r.id}, ${r.title}, ${st.label}. Ask KAI for the status`}
                    >
                      <span className={s.trackText}>
                        <span className="label-sm text-secondary">{r.id}</span>
                        <span className="label-md text-primary">{r.title}</span>
                      </span>
                      <Badge tone={st.tone}>{st.label}</Badge>
                    </button>
                  </li>
                );
              })}
            </ul>
          </Card>
          <Card>
            <p className={s.stat}>
              <span className="numeric-md text-primary">
                {core.stat.answered} of {core.stat.total}
              </span>
              <span className="body-xs text-secondary">questions answered without a ticket</span>
            </p>
          </Card>
        </aside>
      </div>
      {toast && <Toast message={toast.message} tone={toast.tone} action={toast.action} onClose={() => setToast(null)} />}
    </div>
  );
}

export default Support;
