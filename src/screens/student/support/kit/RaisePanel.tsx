import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon, type IconName } from '@/components/Icon';
import { Avatar, IconButton } from '@/components/primitives';
import { FloatingPanel } from '@/components/kai/FloatingPanel';
import { SlotPicker } from '@/components/kai/SlotPicker';
import {
  APPROVERS, COURSES, GROUPS, ROUTES, TEAMS, TODAY, TYPES,
  type Schedule, type ThreadItem, type Topic, type TeamId, type TypeId,
} from '@/data/student/supportRequests.sample';
import { cap, nowTime, supportStore } from './store';
import { AttachIcon, KaiMark, Sources, cx } from './parts';
import s from '../Support.module.css';

type ChipItem = { label: string; v: string; icon?: IconName };
type Form = { type: TypeId; topic: string; course: string; subject: string; details: string; when: string; whenField: string; files: string[]; err: { subject?: boolean; details?: boolean }; done: boolean; tried?: { text: string; sources?: string[] }; approver?: string; impact?: string };
type Msg =
  | { t: 'kai'; text: string; sources?: string[] }
  | { t: 'me'; text: string }
  | { t: 'hint'; text: string }
  | { t: 'sys'; text: string }
  | { t: 'chips'; id: 'topic' | 'confirm' | 'offer' | 'offer2'; items: ChipItem[]; picked?: string }
  | { t: 'welcome' }
  | { t: 'picker'; picked?: string; compact?: boolean; open?: boolean }
  | ({ t: 'form' } & Form)
  | { t: 'slots'; sched: Schedule; next: 'offer' | 'form'; picked?: string }
  | { t: 'done'; id: string; title: string; type: TypeId; team: TeamId; approver?: string };
type Ctx = { type: TypeId | null; topic: Topic | null; log: ThreadItem[]; user: string[]; stage: 'topic' | 'details' | 'answered' | 'offer' | 'form' | 'free'; when?: string; tried?: { text: string; sources?: string[] } };

export const SHORTCUTS: { type: TypeId; topic: string; note: string }[] = [
  { type: 'hostel', topic: 'Fan, light or plumbing repair', note: 'KAI books the visit while you’re in class' },
  { type: 'fees', topic: 'Instalment plan', note: '₹34,200 due 15 Dec · no late fee if you ask by 7 Dec' },
  { type: 'wellbeing', topic: 'Talk to a counsellor', note: 'Private · free slots when you have no class' },
];

const classify = (text: string): TypeId => ROUTES.find(([re]) => re.test(text))?.[1] ?? 'other';
const matchTopic = (type: TypeId, text: string) => TYPES[type].topics.find((t) => t.kw?.test(text)) ?? null;
const formTeam = (f: Form): TeamId => TYPES[f.type].topics.find((x) => x.label === f.topic)?.team ?? TYPES[f.type].team;

export type RaiseRequest = { type?: TypeId; nonce: number };

/**
 * F12 Raise a request with KAI (prototype panel). KAI answers from policies and records when it can,
 * otherwise drafts a request for the right team. Nothing reaches a team until the person picks Raise request.
 */
export function RaisePanel({ request, onClose, onRaised }: { request: RaiseRequest | null; onClose: () => void; onRaised: (msg: string) => void }) {
  const [, setTick] = useState(0);
  const bump = () => setTick((n) => n + 1);
  const P = useRef({ msgs: [] as Msg[], ctx: null as Ctx | null, busy: false, draft: '', started: false, formOpen: false }).current;
  const convoRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const timer = useRef<number>();
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const push = (m: Msg) => P.msgs.push(m);
  const lastOf = <T extends Msg['t']>(t: T) => [...P.msgs].reverse().find((m) => m.t === t) as Extract<Msg, { t: T }> | undefined;
  const logMe = (text: string) => P.ctx?.log.push({ k: 'me', day: TODAY, time: nowTime(), text });
  const kai = (text: string, sources?: string[]) => {
    push({ t: 'kai', text, sources });
    P.ctx?.log.push({ k: 'kai', day: TODAY, time: nowTime(), text, sources });
  };
  const greet = (again: boolean) => {
    if (!again) push({ t: 'welcome' });
    else push({ t: 'hint', text: 'Anything else? Pick a shortcut or a case type, or describe it below.' });
    push({ t: 'picker', compact: again });
  };
  const think = (fn: () => void) => {
    P.busy = true;
    bump();
    timer.current = window.setTimeout(() => {
      P.busy = false;
      fn();
      bump();
      inputRef.current?.focus();
    }, 650);
  };

  const answer = (tp: Topic) => {
    kai(tp.answer!, tp.sources);
    push({ t: 'hint', text: 'Did this solve it?' });
    push({ t: 'chips', id: 'confirm', items: [{ label: 'Yes, close', v: 'done', icon: 'check' }, { label: tp.raise ? `No, ${tp.raise.charAt(0).toLowerCase()}${tp.raise.slice(1)}` : 'No, raise a request', v: 'raise', icon: 'edit' }] });
    P.ctx!.tried = { text: tp.answer!, sources: tp.sources };
    P.ctx!.stage = 'answered';
  };
  const offer = (lead = 'Thanks. ') => {
    const C = P.ctx!;
    const tm = TEAMS[C.topic?.team ?? TYPES[C.type!].team];
    kai(`${lead}I checked ${TYPES[C.type!].checked}. This needs the ${tm.name} to look at it, which I can’t do from here.`);
    C.tried = C.tried ?? { text: `KAI checked ${TYPES[C.type!].checked} and couldn’t resolve it from there.` };
    push({ t: 'hint', text: `Want me to draft a request for the ${tm.name}?` });
    push({ t: 'chips', id: 'offer', items: [{ label: 'Raise a request', v: 'raise', icon: 'edit' }, { label: 'Not now', v: 'no' }] });
    C.stage = 'offer';
  };
  const pickType = (id: TypeId) => {
    const pk = lastOf('picker');
    if (pk && !pk.picked) pk.picked = id;
    const T = TYPES[id];
    push({ t: 'me', text: T.label });
    P.ctx = { type: id, topic: null, log: [], user: [], stage: 'topic' };
    if (T.topics.length) {
      push({ t: 'kai', text: 'What’s it about?' });
      push({ t: 'chips', id: 'topic', items: [...T.topics.map((tp, i) => ({ label: tp.label, v: String(i) })), { label: 'Something else', v: 'else' }] });
    } else {
      push({ t: 'kai', text: `Tell me what you need in a line or two. It goes to the ${TEAMS[T.team].name}.` });
      push({ t: 'hint', text: 'Add the details below, or raise the request now and add them in the form.' });
      push({ t: 'chips', id: 'offer', items: [{ label: 'Raise a request', v: 'raise', icon: 'edit' }, { label: 'Not now', v: 'no' }] });
      P.ctx.stage = 'details';
    }
  };
  const offerChips = () =>
    push({ t: 'chips', id: 'offer', items: [{ label: 'Raise a request', v: 'raise', icon: 'edit' }, { label: 'Not now', v: 'no' }] });
  /** Topics with a date: KAI suggests slots from the timetable and calendars instead of asking the person to type dates. */
  const askSlots = (next: 'offer' | 'form') => {
    const sc = P.ctx!.topic!.schedule!;
    kai(sc.ask, [`From ${sc.source}`]);
    push({ t: 'slots', sched: sc, next });
  };
  const toForm = () => (P.ctx?.topic?.schedule && !P.ctx.when ? askSlots('form') : openForm());
  const pickSlot = (m: Extract<Msg, { t: 'slots' }>, label: string) => {
    if (m.picked || P.busy || !P.ctx) return;
    m.picked = label;
    P.ctx.when = label;
    push({ t: 'me', text: label });
    logMe(label);
    if (m.next === 'form') think(openForm);
    else {
      push({ t: 'kai', text: `Noted: ${label}. I’ll put it in the request.` });
      offerChips();
    }
    bump();
  };

  /** Popular shortcuts jump straight to a case type + topic. */
  const pickShortcut = (type: TypeId, topic: string) => {
    pickType(type);
    const ch = lastOf('chips');
    const idx = TYPES[type].topics.findIndex((x) => x.label === topic);
    if (ch && idx >= 0) {
      ch.picked = String(idx);
      pickTopic(String(idx));
    }
    bump();
  };

  const pickTopic = (v: string) => {
    const C = P.ctx!;
    if (v === 'else') {
      push({ t: 'me', text: 'Something else' });
      push({ t: 'kai', text: `Describe it in a line or two, with the course or date if there is one. It goes to the ${TEAMS[TYPES[C.type!].team].name}.` });
      push({ t: 'hint', text: 'Add the details below, or raise the request now and add them in the form.' });
      push({ t: 'chips', id: 'offer', items: [{ label: 'Raise a request', v: 'raise', icon: 'edit' }, { label: 'Not now', v: 'no' }] });
      C.stage = 'details';
      return;
    }
    const tp = TYPES[C.type!].topics[+v];
    C.topic = tp;
    push({ t: 'me', text: tp.label });
    logMe(tp.label);
    if (tp.answer) think(() => answer(tp));
    else {
      const tm = TEAMS[tp.team ?? TYPES[C.type!].team];
      if (tp.schedule) {
        push({ t: 'kai', text: `Got it. This needs the ${tm.name}.` });
        askSlots('offer');
        C.stage = 'details';
        return;
      }
      push({ t: 'kai', text: `Got it. This needs the ${tm.name}. ${tp.hint}` });
      push({ t: 'hint', text: `Add the details below, or raise the request now and add them in the form.` });
      push({ t: 'chips', id: 'offer', items: [{ label: 'Raise a request', v: 'raise', icon: 'edit' }, { label: 'Not now', v: 'no' }] });
      C.stage = 'details';
    }
  };
  const guessCourse = (C: Ctx) => {
    const m = `${C.user.join(' ')} ${C.topic?.answer ?? ''}`.match(/(CS|MA)-?\d{3}/i);
    if (!m) return '';
    const code = m[0].toUpperCase().replace(/^(CS|MA)(\d)/, '$1-$2');
    return COURSES.find((c) => c.startsWith(`${code} `)) ?? '';
  };
  const openForm = () => {
    const C = P.ctx!;
    const T = TYPES[C.type!];
    const first = C.user[0] ?? '';
    const course = guessCourse(C);
    const subject = C.topic ? (C.topic.raise && APPROVERS[C.topic.raise] ? C.topic.raise + (C.when ? ` · ${C.when}` : '') : C.topic.label) + (course ? ` · ${course.split(' · ')[0]}` : '') : first ? cap(first.replace(/[.?!]+$/, '')).slice(0, 80) : `${T.label} request`;
    push({ t: 'kai', text: 'I’ve drafted the request from our chat and opened it as a form. Check it and send it when it looks right.' });
    push({ t: 'form', type: C.type!, topic: C.topic?.label ?? '', course, subject, details: C.user.length ? C.user.join('\n') : C.topic ? `${C.topic.label}.` : '', when: C.when ?? '', whenField: C.topic?.schedule?.field ?? '', files: ['KAI chat transcript'], err: {}, done: false, tried: C.tried, approver: C.topic ? APPROVERS[C.topic.label] ?? (C.topic.raise ? APPROVERS[C.topic.raise] : undefined) : undefined, impact: C.topic?.schedule?.slots.find((x) => x.label === C.when)?.why });
    C.stage = 'form';
    P.formOpen = true;
  };

  const send = (raw: string) => {
    const text = raw.trim();
    if (!text || P.busy) return;
    P.draft = '';
    if (!P.ctx) {
      P.ctx = { type: null, topic: null, log: [], user: [], stage: 'free' };
      const pk = lastOf('picker');
      if (pk && !pk.picked) pk.picked = 'typed';
    }
    const C = P.ctx;
    push({ t: 'me', text });
    C.user.push(text);
    logMe(text);
    const ch = lastOf('chips');
    if (ch && !ch.picked) ch.picked = 'typed';
    if (!C.type) {
      C.type = classify(text);
      C.topic = matchTopic(C.type, text);
      think(() => {
        push({ t: 'sys', text: `Filed under ${TYPES[C.type!].label}${C.topic ? ` · ${C.topic.label}` : ''}` });
        if (C.topic?.answer) answer(C.topic);
        else offer();
      });
    } else if (C.stage === 'topic') {
      C.topic = matchTopic(C.type, text);
      think(() => (C.topic?.answer ? answer(C.topic) : offer()));
    } else if (C.stage === 'offer') {
      think(() => {
        push({ t: 'kai', text: 'Noted. I’ll put that in the request.' });
        push({ t: 'chips', id: 'offer', items: [{ label: 'Raise a request', v: 'raise', icon: 'edit' }, { label: 'Not now', v: 'no' }] });
      });
    } else if (C.stage === 'form') {
      think(() => {
        push({ t: 'kai', text: 'I’ve added that to the details.' });
        const f = lastOf('form');
        if (f && !f.done) f.details = (f.details ? `${f.details}\n` : '') + text;
      });
    } else think(() => offer());
    bump();
  };

  const submitForm = () => {
    const f = lastOf('form');
    if (!f || f.done) return;
    f.err = { subject: !f.subject.trim(), details: !f.details.trim() };
    if (f.err.subject || f.err.details) {
      bump();
      setTimeout(() => document.getElementById(f.err.subject ? 'srSubject' : 'srDetails')?.focus());
      return;
    }
    const team = formTeam(f);
    const tm = TEAMS[team];
    const id = supportStore.nextId();
    const t = nowTime();
    const thread: ThreadItem[] = [...(P.ctx?.log ?? [])];
    if (!thread.some((x) => x.k === 'me')) thread.unshift({ k: 'me', day: TODAY, time: t, text: f.details });
    const firstMe = thread.findIndex((x) => x.k === 'me');
    const userFiles = f.files.filter((n) => n !== 'KAI chat transcript');
    if (firstMe >= 0 && userFiles.length) thread[firstMe] = { ...(thread[firstMe] as Extract<ThreadItem, { k: 'me' }>), files: userFiles };
    thread.push(f.approver ? { k: 'ev', day: TODAY, time: t, icon: 'wait', lead: 'You sent this for approval. Waiting for ', strong: f.approver } : { k: 'ev', day: TODAY, time: t, icon: 'up', lead: 'You raised this from KAI chat. Assigned to ', strong: tm.name });
    const title = f.subject.trim();
    supportStore.add({
      id, type: f.type, topic: f.topic, course: f.course, title, channel: 'kai', status: f.approver ? 'progress' : 'new', res: f.approver ? { state: 'waiting', team } : { state: 'raised', team }, day: TODAY, time: t, thread,
      kaiTried: f.tried,
      approval: f.approver ? { approver: f.approver, state: 'waiting', impact: f.impact } : undefined,
    });
    f.done = true;
    P.formOpen = false;
    push({ t: 'done', id, title, type: f.type, team, approver: f.approver });
    push({ t: 'kai', text: f.approver ? `Sent ${id} for approval. You’ll see “Waiting for ${f.approver}” in your request history, and a notification when they decide.` : `Raised ${id} with the ${tm.name}. They usually reply ${tm.sla}. Replies show in your request history and in notifications.` });
    P.ctx = null;
    greet(true);
    onRaised(`Request ${id} raised with the ${tm.name}`);
    bump();
  };

  const closeByKai = () => {
    const C = P.ctx!;
    const T = TYPES[C.type!];
    const id = supportStore.nextId();
    const t = nowTime();
    supportStore.add({
      id, type: C.type!, topic: C.topic?.label ?? '', course: guessCourse(C),
      title: C.user[0] ? cap(C.user[0]).slice(0, 80) : C.topic?.label ?? T.label,
      channel: 'kai', status: 'resolved', res: { state: 'kai', at: TODAY }, day: TODAY, time: t,
      thread: [...C.log, { k: 'ev', day: TODAY, time: t, icon: 'ok', lead: 'You confirmed the answer helped. ', strong: 'Closed by KAI' }],
    });
    push({ t: 'kai', text: `Glad that helped. I’ve saved it as ${id} in your request history, closed by KAI, so you can find the answer later.` });
    P.ctx = null;
    greet(true);
  };

  const onChip = (m: Extract<Msg, { t: 'chips' }>, it: ChipItem) => {
    if (m.picked || P.busy) return;
    m.picked = it.v;
    if (m.id === 'topic') pickTopic(it.v);
    else if (m.id === 'confirm') {
      push({ t: 'me', text: it.label });
      logMe(it.label);
      if (it.v === 'done') closeByKai();
      else if (it.v === 'raise') think(toForm);
      else think(() => offer('Sorry that didn’t sort it. '));
    } else {
      push({ t: 'me', text: it.label });
      if (it.v === 'raise') think(toForm);
      else {
        push({ t: 'kai', text: 'No problem. Our chat stays here if you change your mind.' });
        push({ t: 'chips', id: 'offer2', items: [{ label: 'Raise a request', v: 'raise', icon: 'edit' }] });
      }
    }
    bump();
    inputRef.current?.focus();
  };

  /** New chat: clears the conversation and any unsent draft, then greets again from empty. */
  const restart = () => {
    window.clearTimeout(timer.current);
    P.busy = false;
    P.ctx = null;
    P.draft = '';
    P.msgs = [];
    greet(false);
    bump();
    inputRef.current?.focus();
  };

  // Open (optionally straight into a case type)
  useEffect(() => {
    if (!request) return;
    if (!P.started) {
      P.started = true;
      greet(false);
    }
    if (request.type) {
      const of = lastOf('form');
      if (of && !of.done) {
        of.done = true;
        push({ t: 'sys', text: 'Earlier draft discarded' });
      }
      P.msgs.forEach((m) => {
        if (m.t === 'chips' && !m.picked) m.picked = 'x';
      });
      const pk = lastOf('picker');
      if (!pk || pk.picked) {
        push({ t: 'hint', text: 'Starting a new request.' });
        push({ t: 'picker' });
      }
      pickType(request.type);
    }
    bump();
    setTimeout(() => inputRef.current?.focus());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request?.nonce]);

  // Keep the newest message in view unless the person is typing in the draft form
  useLayoutEffect(() => {
    const el = convoRef.current?.parentElement;
    // A fresh chat (welcome + picker only) starts at the top so the greeting is visible.
    if (el && P.msgs.length <= 2 && P.msgs[0]?.t === 'welcome') {
      el.scrollTop = 0;
      return;
    }
    if (el && !(document.activeElement as HTMLElement | null)?.closest?.('[data-kform]')) el.scrollTop = el.scrollHeight;
  });

  const ph = P.ctx?.stage === 'details' ? 'Add the details…' : P.ctx?.stage === 'form' ? 'Add more detail to the request…' : 'Describe the problem or ask a question…';
  const lastFormIdx = P.msgs.map((m) => m.t).lastIndexOf('form');

  return (
    <FloatingPanel
      className={s.chatSkin}
      open={!!request}
      onClose={onClose}
      title={
        <span className={s.panelTitle}>
          <KaiMark size="md" />
          <span className={s.panelTitleText}>
            <span className="heading-sm text-primary">KAI · Raise a request</span>
            <span className={cx('body-xs text-secondary', s.online)}>Answers from policies and your records</span>
          </span>
        </span>
      }
      headerExtra={<IconButton icon="edit" aria-label="New chat" title="New chat" onClick={restart} />}
      footer={
        <div className={s.composerWrap}>
          <form
            className={s.composer}
            onSubmit={(e) => {
              e.preventDefault();
              send(P.draft);
            }}
          >
            <input
              ref={inputRef}
              className="body-sm"
              aria-label="Message KAI"
              autoComplete="off"
              placeholder={ph}
              value={P.draft}
              aria-busy={P.busy || undefined}
              onChange={(e) => {
                P.draft = e.target.value;
                bump();
              }}
            />
            <IconButton icon="mic" iconSize={16} aria-label="Speak your message" onClick={() => onRaised('Voice input isn’t part of this prototype')} />
            <button type="submit" className={s.sendBtn} aria-label="Send" disabled={!P.draft.trim() || P.busy}>
              <Icon name="send" size={16} />
            </button>
          </form>
          <p className={cx('body-xs text-tertiary', s.composerNote)}>Nothing reaches a team until you choose Raise request.</p>
        </div>
      }
    >
      <div ref={convoRef} className={s.convo} aria-live="polite">
        {P.msgs.map((m, i) => {
          switch (m.t) {
            case 'kai':
              return (
                <div key={i} className={s.kMsg}>
                  <KaiMark />
                  <div className={cx('body-sm text-primary', s.bubble)}>
                    <span className="visually-hidden">KAI: </span>
                    {m.text}
                    <Sources list={m.sources} />
                  </div>
                </div>
              );
            case 'me':
              return (
                <p key={i} className={cx('body-sm', s.kMe)}>
                  <span className="visually-hidden">You: </span>
                  {m.text}
                </p>
              );
            case 'hint':
              return <p key={i} className={cx('body-sm text-secondary', s.kIndent)}>{m.text}</p>;
            case 'sys':
              return <p key={i} className={cx('body-xs text-tertiary', s.kSys)}>{m.text}</p>;
            case 'chips':
              return (
                <div key={i} className={cx(s.chips, s.kIndent)} role="group" aria-label="Options">
                  {m.items.map((it) => (
                    <button
                      key={it.v}
                      type="button"
                      className={cx('label-sm', s.chip, m.picked === it.v && s.chipPicked)}
                      disabled={!!m.picked || P.busy}
                      onClick={() => onChip(m, it)}
                    >
                      {it.icon && <Icon name={it.icon} size={14} />}
                      {it.label}
                    </button>
                  ))}
                </div>
              );
            case 'welcome':
              return (
                <div key={i} className={s.welcome}>
                  <KaiMark size="md" />
                  <p className="heading-md text-primary">Hi Arjun, what do you need?</p>
                  <p className="body-sm text-secondary">I answer from university policies and your records. If a team needs to act, I draft the request for you to check.</p>
                </div>
              );
            case 'picker': {
              const live = !m.picked && !P.busy;
              const showGrid = !m.compact || m.open;
              return (
                <div key={i} className={s.picker} role="group" aria-label="Start a request">
                  {live && (
                    <div className={s.shortcuts}>
                      <p className="caption-overline text-tertiary">Popular</p>
                      {SHORTCUTS.map((sc) => (
                        <button key={sc.topic} type="button" className={s.shortcut} onClick={() => pickShortcut(sc.type, sc.topic)}>
                          <span className={s.shortcutIcon}>
                            <Icon name={TYPES[sc.type].icon} size={16} />
                          </span>
                          <span className={s.shortcutText}>
                            <span className="label-md text-primary">{sc.topic}</span>
                            <span className="body-xs text-tertiary">{sc.note}</span>
                          </span>
                          <Icon name="chevron-right" size={16} />
                        </button>
                      ))}
                    </div>
                  )}
                  {live && !showGrid && (
                    <button
                      type="button"
                      className={cx('label-sm text-link', s.moreTypes)}
                      onClick={() => {
                        m.open = true;
                        bump();
                      }}
                    >
                      Browse all case types
                      <Icon name="chevron-down" size={14} />
                    </button>
                  )}
                  {(showGrid || m.picked) && (
                    <div className={s.pickerGroup}>
                      {live && <p className="caption-overline text-tertiary">All case types</p>}
                      <div className={s.typeGrid}>
                        {GROUPS.flatMap((g) => g.types).map((ty) =>
                          m.picked && m.picked !== ty ? null : (
                            <button
                              key={ty}
                              type="button"
                              className={cx(s.typeTile, m.picked === ty && s.typeTilePicked)}
                              disabled={!live}
                              onClick={() => {
                                pickType(ty);
                                bump();
                              }}
                            >
                              <Icon name={TYPES[ty].icon} size={16} />
                              <span className="label-sm">{TYPES[ty].label}</span>
                            </button>
                          ),
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            }
            case 'form':
              if (m.done || i !== lastFormIdx) return null;
              if (P.formOpen)
                return (
                  <div key={i} className={cx(s.kIndentBox)}>
                    <div className="label-md text-primary">{m.approver ? 'Request approval' : 'Raise a request'}</div>
                    <DraftForm
                      f={m}
                      onChange={bump}
                      onCancel={() => {
                        m.done = true;
                        P.formOpen = false;
                        push({ t: 'kai', text: 'Request discarded. Nothing was sent.' });
                        push({ t: 'chips', id: 'offer2', items: [{ label: 'Raise a request', v: 'raise', icon: 'edit' }] });
                        if (P.ctx) P.ctx.stage = 'offer';
                        bump();
                      }}
                      onSubmit={submitForm}
                    />
                  </div>
                );
              return (
                <div key={i} className={cx(s.doneCard, s.kIndentBox)}>
                  <span className={s.tile}>
                    <Icon name="edit" size={16} />
                  </span>
                  <span className={s.doneText}>
                    <span className="label-md text-primary">{m.subject || 'New request'}</span>
                    <span className="body-xs text-secondary">{m.approver ? `Needs approval from ${m.approver}` : 'Draft · not sent yet'}</span>
                  </span>
                  <button type="button" className={cx('label-sm', s.smallBtn)} onClick={() => ((P.formOpen = true), bump())}>
                    Open form
                  </button>
                </div>
              );
            case 'slots':
              return (
                <div
                  key={i}
                  className={s.kIndent}
                  onClick={() => requestAnimationFrame(() => convoRef.current?.parentElement?.scrollTo({ top: 1e6, behavior: 'smooth' }))}
                >
                  <SlotPicker
                    label={m.sched.field}
                    slots={m.sched.slots}
                    picked={m.picked}
                    disabled={P.busy}
                    onPick={(sl) => pickSlot(m, sl.label)}
                    onPickDate={(_, label) => pickSlot(m, label)}
                  />
                </div>
              );
            case 'done':
              return (
                <div key={i} className={cx(s.doneCard, s.kIndentBox)}>
                  <span className={s.tile}>
                    <Icon name={TYPES[m.type].icon} size={16} />
                  </span>
                  <span className={s.doneText}>
                    <span className="label-md text-primary">
                      {m.id} · {m.title}
                    </span>
                    <span className="body-xs text-secondary">{m.approver ? `Waiting for ${m.approver}’s approval` : `Sent to ${TEAMS[m.team].name}`}</span>
                  </span>
                  <Link className={cx('label-sm', s.smallBtn)} to={`/student/support/${m.id}`} onClick={onClose}>
                    View
                  </Link>
                </div>
              );
          }
          return null;
        })}
        {P.busy && (
          <div className={s.kMsg}>
            <KaiMark />
            <span className={cx('body-sm text-secondary', s.typing)} role="status">
              KAI is checking
              <span className={s.dots}>
                <span />
                <span />
                <span />
              </span>
            </span>
          </div>
        )}
      </div>
    </FloatingPanel>
  );
}

function DraftForm({ f, onChange, onCancel, onSubmit }: { f: Form; onChange: () => void; onCancel: () => void; onSubmit: () => void }) {
  const T = TYPES[f.type];
  const team = TEAMS[formTeam(f)];
  const set = (fn: () => void) => {
    fn();
    onChange();
  };
  return (
    <div className={s.formSheet} data-kform role="group" aria-label="Request form">
      {f.tried && (
        <div className={s.tried}>
          <span className={cx('caption-overline text-ai', s.triedHead)}>
            <Icon name="sparkles" size={12} />
            KAI tried first
          </span>
          <p className="body-sm text-primary">{f.tried.text}</p>
          {f.tried.sources && <Sources list={f.tried.sources} />}
          <span className="body-xs text-tertiary">This and the chat transcript go with the request, so no one asks you again.</span>
        </div>
      )}
      <div className={s.fieldRow}>
        <label className={s.field}>
          <span className="label-md text-primary">Case type</span>
          <span className={s.selectWrap}>
            <select
              className={cx('body-sm', s.select)}
              value={f.type}
              onChange={(e) =>
                set(() => {
                  f.type = e.target.value as TypeId;
                  if (!TYPES[f.type].topics.some((x) => x.label === f.topic)) f.topic = '';
                  if (!TYPES[f.type].course) f.course = '';
                })
              }
            >
              {GROUPS.map((g) => (
                <optgroup key={g.label} label={g.label}>
                  {g.types.map((t) => (
                    <option key={t} value={t}>
                      {TYPES[t].label}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            <Icon name="chevron-down" size={14} />
          </span>
        </label>
        <label className={s.field}>
          <span className="label-md text-primary">Topic</span>
          <span className={s.selectWrap}>
            <select className={cx('body-sm', s.select)} value={f.topic} onChange={(e) => set(() => (f.topic = e.target.value))}>
              <option value="">Something else</option>
              {T.topics.map((x) => (
                <option key={x.label}>{x.label}</option>
              ))}
            </select>
            <Icon name="chevron-down" size={14} />
          </span>
        </label>
      </div>
      {T.course && (
        <label className={s.field}>
          <span className="label-md text-primary">Course</span>
          <span className={s.selectWrap}>
            <select className={cx('body-sm', s.select)} value={f.course} onChange={(e) => set(() => (f.course = e.target.value))}>
              <option value="">Not about one course</option>
              {COURSES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <Icon name="chevron-down" size={14} />
          </span>
        </label>
      )}
      {f.whenField && (
        <div className={s.field}>
          <label className="label-md text-primary" htmlFor="srWhen">
            {f.whenField}
          </label>
          <input id="srWhen" className={cx('body-sm', s.input)} value={f.when} placeholder="Pick a date in the chat or type one" onChange={(e) => set(() => (f.when = e.target.value))} />
        </div>
      )}
      <div className={s.field}>
        <label className="label-md text-primary" htmlFor="srSubject">
          Subject
        </label>
        <input
          id="srSubject"
          className={cx('body-sm', s.input)}
          value={f.subject}
          aria-invalid={f.err.subject || undefined}
          aria-describedby={f.err.subject ? 'srSubjectErr' : undefined}
          onChange={(e) => set(() => (f.subject = e.target.value))}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              onSubmit();
            }
          }}
        />
        {f.err.subject && (
          <p id="srSubjectErr" className="body-xs text-danger">
            Add a subject.
          </p>
        )}
      </div>
      <div className={s.field}>
        <label className="label-md text-primary" htmlFor="srDetails">
          Details
        </label>
        <textarea
          id="srDetails"
          rows={3}
          className={cx('body-sm', s.input, s.textarea)}
          value={f.details}
          aria-invalid={f.err.details || undefined}
          aria-describedby={f.err.details ? 'srDetailsErr' : undefined}
          onChange={(e) => set(() => (f.details = e.target.value))}
        />
        {f.err.details && (
          <p id="srDetailsErr" className="body-xs text-danger">
            Add what you need.
          </p>
        )}
      </div>
      <div className={s.field}>
        <span className="label-md text-primary">Attachments</span>
        <div className={s.files}>
          {f.files.map((n, i) => (
            <span key={n + i} className={cx('label-sm', s.file)}>
              <Icon name={n === 'KAI chat transcript' ? 'message' : 'file'} size={14} />
              {n}
              <button type="button" className={s.fileX} aria-label={`Remove ${n}`} onClick={() => set(() => f.files.splice(i, 1))}>
                <Icon name="close" size={12} />
              </button>
            </span>
          ))}
          <label className={cx('label-sm', s.smallBtn)}>
            <Icon name={AttachIcon} size={14} />
            Attach file
            <input
              className="visually-hidden"
              type="file"
              multiple
              onChange={(e) => set(() => Array.from(e.target.files ?? []).forEach((x) => f.files.push(x.name)))}
            />
          </label>
        </div>
      </div>
      {f.approver ? (
        <div className={s.route}>
          <span className={s.tile}>
            <Icon name="user" size={16} />
          </span>
          <span className={s.routeText}>
            <span className="label-md text-primary">Needs approval from {f.approver}</span>
            <span className="body-xs text-tertiary">{f.impact ? `${f.impact} · ` : ''}You’ll be notified when they decide</span>
          </span>
        </div>
      ) : (
        <div className={s.route}>
          <Avatar initials={team.initials} size="sm" className={s.staffAvatar} />
          <span className={s.routeText}>
            <span className="label-md text-primary">Goes to {team.name}</span>
            <span className="body-xs text-tertiary">Usually replies {team.sla}</span>
          </span>
        </div>
      )}
      <div className={s.kCardFoot}>
        <span className="body-xs text-tertiary">Nothing is sent until you send it.</span>
        <Button onClick={onCancel}>Discard</Button>
        <Button variant="primary" icon="send" onClick={onSubmit}>
          {f.approver ? 'Send for approval' : 'Raise request'}
        </Button>
      </div>
    </div>
  );
}
