import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon, type IconName } from '@/components/Icon';
import { Avatar } from '@/components/primitives';
import { SlotPicker } from '@/components/kai/SlotPicker';
import { AnswerChips, KaiMsg, MeMsg, reducedMotion, type AgentComposer } from '@/components/kai/AgentWorkspace';
import { ACKS, CLOCK, ON_CHAT, PERSONA, SCRIPTS, availability, callbackSlots, maskPhone, type ChatItem, type ChatLine, type CallbackItem } from '@/data/supportHandover.sample';
import { RatingCard, StaffMsg, StaffTyping, SysLine, UrgentHelp, cx, type PeopleTeam } from './HandoverParts';
import s from './handover.module.css';

type Team = { name: string; sla: string; person: string; initials: string };
type AnyCase = { id: string; thread: unknown[]; [x: string]: unknown };
export type HandoverCtx = {
  portal: 'student' | 'faculty';
  base: string;
  TEAMS: Record<string, Team>;
  TODAY: string;
  store: { nextId: () => string; add: (c: never) => void; update: (id: string, fn: (c: never) => never) => void };
  /** Case type to file a new request under when the conversation has none */
  typeFor: (teamId: string) => string;
};
/** What the person and KAI covered so far (handed to the staff member) */
export type HandoverTopic = {
  title: string;
  said: string;
  type: string | null;
  topic: string;
  tried?: { text: string; sources?: string[] } | null;
  /** Following up on an existing request (escalation from the request page) */
  existing?: { id: string; title: string };
};

type Mode = 'idle' | 'options' | 'queue' | 'live' | 'resolve' | 'rate' | 'callback' | 'urgent' | 'done';
type HBody =
  | { k: 'options'; lead: string }
  | { k: 'kai'; text: ReactNode }
  | { k: 'me'; text: string }
  | { k: 'queue' }
  | { k: 'shared' }
  | { k: 'staff'; text: string; time: string }
  | { k: 'sys'; text: string; icon?: IconName }
  | { k: 'resolve' }
  | { k: 'rate' }
  | { k: 'callback' }
  | { k: 'booked'; id: string; slot: string; phone: string }
  | { k: 'saved'; id: string; resolved: boolean }
  | { k: 'urgent' };
type HTurn = HBody & { s: number };

const ordinal = (n: number) => (n === 1 ? '1st' : n === 2 ? '2nd' : n === 3 ? '3rd' : `${n}th`);
const at = (min: number) => {
  const [h, m] = CLOCK.split(':').map(Number);
  const t = h * 60 + m + min;
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
};
const DETAILS = {
  student: 'Arjun R · B.Tech CS, Sem 6 · Block C, Room 214 · 98470 31214',
  faculty: 'Mallika · Department of Psychology · ext. 2214 · 98950 44817',
};

/**
 * “Talk to a person” for the Raise a request agent: handover options by team availability, a simulated live chat
 * (queue, staff joins, typing, resolve or convert, transcript saved, rating), callback booking, leave a message
 * (hands back to the drafted request) and urgent help. Everything runs on the sample clock and timers.
 */
export function useHandover(ctx: HandoverCtx, getTopic: () => HandoverTopic, place: (session: number) => void, onTicket: (teamId: string, lead: string) => void) {
  const navigate = useNavigate();
  const persona = PERSONA[ctx.portal];
  const [turns, setTurns] = useState<HTurn[]>([]);
  const [mode, setMode] = useState<Mode>('idle');
  const [session, setSession] = useState(0);
  const [teamId, setTeamId] = useState('desk');
  const [staff, setStaff] = useState<{ name: string; initials: string } | null>(null);
  const [typing, setTyping] = useState(false);
  const [queuePos, setQueuePos] = useState(0);
  const [slot, setSlot] = useState<string | null>(null);
  const [phone, setPhone] = useState<string>(persona.phone);
  const [editPhone, setEditPhone] = useState(false);
  const [saved, setSaved] = useState<{ id: string; rating?: number | null } | null>(null);
  const [logged, setLogged] = useState<string | null>(null);
  const lines = useRef<ChatLine[]>([]);
  const minute = useRef(0);
  const timers = useRef<number[]>([]);
  const sessionRef = useRef(0);
  const teamRef = useRef(teamId);
  teamRef.current = teamId;
  const staffRef = useRef(staff);
  staffRef.current = staff;

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, reducedMotion() ? Math.min(ms, 150) : ms));
  };
  const clearTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  const push = (...t: HBody[]) => setTurns((l) => [...l, ...t.map((x) => ({ ...x, s: sessionRef.current }) as HTurn)]);
  const tick = () => at(minute.current++);
  const line = (who: ChatLine['who'], text: string) => lines.current.push({ who, text, time: at(minute.current) });

  const team = ctx.TEAMS[teamId] ?? Object.values(ctx.TEAMS)[0];
  const avail = availability(teamId, ctx.TODAY);
  const first = persona.first;

  /* ── Start ── */
  const begin = () => {
    clearTimers();
    const n = sessionRef.current + 1;
    sessionRef.current = n;
    setSession(n);
    setSaved(null);
    setStaff(null);
    setTyping(false);
    setSlot(null);
    lines.current = [];
    place(n);
    return n;
  };
  /** Offer the handover options. `lead` is KAI’s first line (why it’s offering). */
  const start = (tid: string, lead = 'I’ll pass this to a person with everything we’ve covered so you don’t repeat yourself.', direct?: 'chat' | 'callback') => {
    begin();
    setTeamId(tid);
    teamRef.current = tid;
    if (direct === 'chat') return startChat(tid, lead);
    if (direct === 'callback') return startCallback(tid, lead);
    setMode('options');
    push({ k: 'options', lead });
  };
  const startUrgent = () => {
    begin();
    setLogged(null);
    setMode('urgent');
    push({ k: 'urgent' });
  };

  /* ── Live chat ── */
  function startChat(tid = teamRef.current, lead?: string, skipQueue = false) {
    const a = availability(tid, ctx.TODAY);
    const tm = ctx.TEAMS[tid] ?? team;
    const who = ON_CHAT[tid] ?? { name: tm.person, initials: tm.initials };
    setTeamId(tid);
    teamRef.current = tid;
    setStaff(who);
    lines.current = [];
    minute.current = 0;
    if (lead) push({ k: 'kai', text: lead });
    setMode('queue');
    const pos = skipQueue ? 0 : a.queue;
    setQueuePos(pos);
    push({ k: 'queue' });
    let delay = 0;
    for (let p = pos - 1; p >= 1; p--) {
      delay += 1400;
      later(() => setQueuePos(p), delay);
    }
    delay += 1400;
    later(() => {
      setQueuePos(0);
      setMode('live');
      line('sys', `${who.name} joined`);
      push({ k: 'sys', text: `${who.name} joined the chat`, icon: 'user' }, { k: 'shared' });
      runScript(tid, who);
    }, delay);
  }
  function runScript(tid: string, who: { name: string; initials: string }) {
    const tm = ctx.TEAMS[tid] ?? team;
    const t = getTopic();
    const script = (SCRIPTS[tid] ?? SCRIPTS.default).map((x) =>
      x
        .replace('{first}', first)
        .replace('{staff}', who.name.replace(/^Dr\. /, 'Dr. '))
        .replace('{team}', tm.name)
        .replace('{title}', t.title),
    );
    let d = 600;
    script.forEach((text, i) => {
      later(() => setTyping(true), d);
      d += i === 0 ? 1600 : 2200;
      later(() => {
        setTyping(false);
        const tm2 = tick();
        line('staff', text);
        push({ k: 'staff', text, time: tm2 });
      }, d);
      d += 500;
    });
    later(() => {
      const ask = tid === 'welfare' ? 'Is this enough for now?' : 'Did this fix it?';
      line('sys', `${who.name} marked this solved · ${ask}`);
      push({ k: 'sys', text: `${who.name} marked this solved`, icon: 'check' }, { k: 'resolve' });
      setMode('resolve');
    }, d + 700);
  }
  const sendToStaff = (text: string) => {
    const who = staffRef.current;
    push({ k: 'me', text });
    line('me', text);
    if (!who) return;
    if (mode === 'queue') {
      push({ k: 'sys', text: `${who.name} will see this when they join` });
      return;
    }
    later(() => setTyping(true), 500);
    later(() => {
      setTyping(false);
      const t = ACKS[lines.current.filter((l) => l.who === 'me').length % ACKS.length];
      const tm2 = tick();
      line('staff', t);
      push({ k: 'staff', text: t, time: tm2 });
    }, 1900);
  };

  /** Save the chat: append to the request being followed up, or create one (“Live chat” channel). */
  const saveChat = (resolved: boolean, outcome: string) => {
    const who = staffRef.current!;
    const tid = teamRef.current;
    const tm = ctx.TEAMS[tid] ?? team;
    const t = getTopic();
    const startTime = lines.current[0]?.time ?? CLOCK;
    const item: ChatItem = { k: 'chat', day: ctx.TODAY, time: startTime, staff: who.name, initials: who.initials, teamName: tm.name, lines: [...lines.current], outcome };
    const now = at(minute.current);
    const ev = resolved
      ? { k: 'ev', day: ctx.TODAY, time: now, icon: 'ok', lead: 'You confirmed it’s fixed in the chat. ', strong: `Closed by ${tm.name}` }
      : { k: 'ev', day: ctx.TODAY, time: now, icon: 'up', lead: `${who.name} turned the chat into a request. Assigned to `, strong: tm.name };
    const res = resolved ? { state: 'staff', team: tid, at: ctx.TODAY } : { state: 'waiting', team: tid };
    if (t.existing) {
      const id = t.existing.id;
      ctx.store.update(id, ((x: AnyCase) => ({ ...x, thread: [...x.thread, item, ev], ...(resolved ? { status: 'resolved', res } : {}) })) as never);
      return id;
    }
    const id = ctx.store.nextId();
    const thread: unknown[] = [];
    if (t.said) thread.push({ k: 'me', day: ctx.TODAY, time: startTime, text: t.said });
    if (t.tried) thread.push({ k: 'kai', day: ctx.TODAY, time: startTime, text: t.tried.text, sources: t.tried.sources });
    thread.push(item, ev);
    ctx.store.add({
      id,
      type: t.type ?? ctx.typeFor(tid),
      topic: t.topic,
      course: '',
      title: t.title,
      channel: 'chat',
      status: resolved ? 'resolved' : 'progress',
      res,
      day: ctx.TODAY,
      time: startTime,
      thread,
      kaiTried: t.tried ?? undefined,
    } as never);
    return id;
  };
  const resolve = (yes: boolean) => {
    const who = staffRef.current!;
    const welfare = teamRef.current === 'welfare';
    clearTimers();
    setTyping(false);
    const said = yes ? (welfare ? 'Yes, thank you' : 'Yes, that fixed it') : welfare ? 'I’d like to meet in person' : 'No, I still need help';
    push({ k: 'me', text: said });
    line('me', said);
    setMode('live');
    later(() => setTyping(true), 300);
    later(() => {
      setTyping(false);
      const t = yes
        ? welfare
          ? 'I’m glad we talked. I’m here until 22:00 if you want to come back, and the welfare office is always open to you.'
          : 'Great, glad that’s sorted. I’ll close this now. Take care!'
        : welfare
          ? 'Of course. I’ll keep a quiet room for you tomorrow at 13:00. You’ll see it in your requests, and you can move it anytime.'
          : 'No problem. I’ll make this a request so it stays with our team and you get updates in your request history.';
      const tm2 = tick();
      line('staff', t);
      push({ k: 'staff', text: t, time: tm2 });
      const outcome = yes ? 'Solved in chat' : 'Turned into a request';
      line('sys', `${who.name} left the chat`);
      const id = saveChat(yes, outcome);
      setSaved({ id });
      push({ k: 'sys', text: `${who.name} left the chat`, icon: 'logout' }, { k: 'saved', id, resolved: yes }, { k: 'rate' });
      setMode('rate');
    }, 1500);
  };
  const endChat = () => {
    const who = staffRef.current;
    clearTimers();
    setTyping(false);
    if (!who || mode === 'queue') {
      push({ k: 'sys', text: 'You left the queue' });
      setMode('options');
      push({ k: 'options', lead: 'No problem. You can pick another way to reach them.' });
      return;
    }
    line('sys', 'You ended the chat');
    const id = saveChat(false, 'Ended by you');
    setSaved({ id });
    push({ k: 'sys', text: 'You ended the chat', icon: 'logout' }, { k: 'saved', id, resolved: false }, { k: 'rate' });
    setMode('rate');
  };
  const rate = (r: number | null, comment: string) => {
    if (!saved) return;
    setSaved({ ...saved, rating: r });
    if (r)
      ctx.store.update(saved.id, ((x: AnyCase) => {
        const thread = [...x.thread] as { k: string }[];
        for (let i = thread.length - 1; i >= 0; i--)
          if (thread[i].k === 'chat') {
            thread[i] = { ...(thread[i] as ChatItem), rating: r, comment: comment || undefined } as never;
            break;
          }
        return { ...x, thread };
      }) as never);
    setMode('done');
  };

  /* ── Callback ── */
  function startCallback(tid = teamRef.current, lead?: string) {
    setTeamId(tid);
    teamRef.current = tid;
    setSlot(null);
    setPhone(persona.phone);
    setEditPhone(false);
    if (lead) push({ k: 'kai', text: lead });
    push({ k: 'callback' });
    setMode('callback');
  }
  const book = () => {
    if (!slot) return;
    const tid = teamRef.current;
    const tm = ctx.TEAMS[tid] ?? team;
    const t = getTopic();
    const shown = maskPhone(phone);
    push({ k: 'me', text: `Book a callback · ${slot}` });
    const item: CallbackItem = { k: 'callback', day: ctx.TODAY, time: CLOCK, slot, phone: shown, state: 'booked', teamName: tm.name };
    const cb = { slot, phone: shown, state: 'booked' as const, teamName: tm.name };
    let id: string;
    if (t.existing) {
      id = t.existing.id;
      ctx.store.update(id, ((x: AnyCase) => ({ ...x, callback: cb, thread: [...x.thread, item] })) as never);
    } else {
      id = ctx.store.nextId();
      const thread: unknown[] = [];
      if (t.said) thread.push({ k: 'me', day: ctx.TODAY, time: CLOCK, text: t.said });
      if (t.tried) thread.push({ k: 'kai', day: ctx.TODAY, time: CLOCK, text: t.tried.text, sources: t.tried.sources });
      thread.push(item, { k: 'ev', day: ctx.TODAY, time: CLOCK, icon: 'up', lead: 'You booked a callback. Assigned to ', strong: tm.name });
      ctx.store.add({
        id,
        type: t.type ?? ctx.typeFor(tid),
        topic: t.topic,
        course: '',
        title: t.title,
        channel: 'callback',
        status: 'progress',
        res: { state: 'waiting', team: tid },
        day: ctx.TODAY,
        time: CLOCK,
        thread,
        kaiTried: t.tried ?? undefined,
        callback: cb,
      } as never);
    }
    push({ k: 'booked', id, slot, phone: shown });
    setSaved({ id });
    setMode('done');
  };

  /* ── Urgent ── */
  const urgentChat = () => {
    const tid = persona.urgentTeam;
    startChat(tid, `Connecting you to the ${tid === 'welfare' ? 'counsellor on duty' : 'HR helpdesk'} now. You can stop anytime.`, true);
  };
  const logPrivately = () => {
    const id = ctx.store.nextId();
    const tid = persona.urgentTeam;
    const tm = ctx.TEAMS[tid] ?? team;
    const t = getTopic();
    ctx.store.add({
      id,
      type: persona.urgentType,
      topic: '',
      course: '',
      title: 'Private · needs a follow-up',
      channel: 'kai',
      status: 'new',
      res: { state: 'raised', team: tid },
      day: ctx.TODAY,
      time: CLOCK,
      thread: [
        { k: 'me', day: ctx.TODAY, time: CLOCK, text: t.said || 'I needed urgent help.' },
        { k: 'ev', day: ctx.TODAY, time: CLOCK, icon: 'up', lead: 'Logged privately. Only visible to ', strong: tm.name },
      ],
    } as never);
    setLogged(id);
  };

  /* ── Free text while choosing ── */
  const kaiText = (text: string) => {
    push({ k: 'me', text });
    const low = text.toLowerCase();
    if (/call|phone|ring/.test(low)) return startCallback();
    if (/chat|now|live|talk/.test(low) && avail.online) return startChat();
    if (/message|ticket|request|later|email/.test(low) && !getTopic().existing) return ticket();
    push({ k: 'kai', text: avail.online ? 'Pick live chat, a callback or a message below.' : `The ${team.name} is offline right now, so a callback or a message is best.` });
    setMode('options');
    push({ k: 'options', lead: 'Here are the ways to reach them.' });
  };
  const ticket = () => {
    clearTimers();
    setMode('idle');
    onTicket(
      teamRef.current,
      avail.online
        ? `OK. I’ll draft it as a message to the ${team.name} with what we covered. They usually reply ${team.sla}.`
        : `The ${team.name} is offline (${avail.status.replace('Offline · ', '')}). I’ll draft it as a message with what we covered so it’s first in line. They usually reply ${team.sla}.`,
    );
  };
  const choose = (v: string) => {
    if (v === 'chat') {
      push({ k: 'me', text: 'Live chat now' });
      return startChat();
    }
    if (v === 'callback') {
      push({ k: 'me', text: 'Request a callback' });
      return startCallback();
    }
    push({ k: 'me', text: 'Leave a message' });
    ticket();
  };

  const reset = () => {
    clearTimers();
    setTurns([]);
    setMode('idle');
    setSaved(null);
    setStaff(null);
    setTyping(false);
    setLogged(null);
  };

  /* ── Render one handover session in the page’s conversation ── */
  const lastOf = (k: HTurn['k']) => turns.map((x) => x.k).lastIndexOf(k);
  const render = (sid: number): ReactNode => {
    const current = sid === session;
    const t = getTopic();
    return turns.map((x, i) => {
      if (x.s !== sid) return null;
      const live = current && i === lastOf(x.k);
      let node: ReactNode = null;
      switch (x.k) {
        case 'options': {
          const active = live && mode === 'options';
          const a = availability(teamId, ctx.TODAY);
          node = (
            <KaiMsg>
              <p className="body-md text-primary">{x.lead}</p>
              {x.lead !== 'I’ll pass this to a person with everything we’ve covered so you don’t repeat yourself.' && (
                <p className="body-sm text-secondary">I’ll pass on everything we’ve covered so you don’t repeat yourself.</p>
              )}
              <div className={s.teamLine}>
                <Avatar initials={team.initials} size="sm" />
                <span className={s.grow}>
                  <span className="label-md text-primary">{team.name}</span>
                  <span className="body-xs text-tertiary">{a.hours}</span>
                </span>
                <span className={cx('body-xs', s.status, a.online ? 'text-success' : 'text-secondary')}>
                  <span className={cx(s.dot, a.online && s.dotOn)} aria-hidden="true" />
                  {a.status}
                </span>
              </div>
              {active && (
                <AnswerChips
                  label="How would you like to reach them?"
                  layout="list"
                  options={[
                    {
                      value: 'chat',
                      label: 'Live chat now',
                      icon: 'message',
                      disabled: !a.online,
                      hint: a.online ? `Usually replies in ${a.wait} min · you’re ${ordinal(a.queue)} in line` : `${a.status}. Try a callback or a message`,
                      badge: a.online ? 'Online now' : undefined,
                    },
                    { value: 'callback', label: 'Request a callback', icon: 'phone', hint: `Pick a time within their hours · ${a.hours}` },
                    ...(t.existing
                      ? []
                      : [{ value: 'ticket', label: 'Leave a message', icon: 'mail' as IconName, hint: `Becomes a request with what KAI tried · reply ${team.sla}`, badge: a.online ? undefined : 'Best now' }]),
                  ]}
                  onPick={([v]) => choose(v)}
                  extra={
                    <label className={cx('body-xs text-secondary', s.wrap)}>
                      Not the right team?
                      <select className={s.teamSelect} value={teamId} onChange={(e) => setTeamId(e.target.value)} aria-label="Team to talk to">
                        {Object.entries(ctx.TEAMS).map(([id, tm]) => (
                          <option key={id} value={id}>
                            {tm.name} · {availability(id, ctx.TODAY).status}
                          </option>
                        ))}
                      </select>
                    </label>
                  }
                />
              )}
            </KaiMsg>
          );
          break;
        }
        case 'kai':
          node = <KaiMsg tone="quiet">{x.text}</KaiMsg>;
          break;
        case 'me':
          node = <MeMsg>{x.text}</MeMsg>;
          break;
        case 'queue': {
          const waiting = live && mode === 'queue';
          const a = availability(teamId, ctx.TODAY);
          node = (
            <div className={s.queue} role="status">
              <span className={s.queueIcon} aria-hidden="true">
                <Icon name={waiting ? 'clock' : 'check'} size={16} />
              </span>
              <span className={s.grow}>
                <span className="label-md text-primary">{waiting ? `Connecting you to the ${team.name}` : `Connected to the ${team.name}`}</span>
                <span className="body-xs text-secondary">
                  {waiting ? `Usually replies in ${a.wait} min${queuePos ? ` · you’re ${ordinal(queuePos)} in line` : ' · you’re next'}` : `${staff?.name ?? team.person} picked up`}
                </span>
              </span>
            </div>
          );
          break;
        }
        case 'shared':
          node = (
            <div className={s.shared}>
              <p className={cx('label-sm', s.sharedHead)}>
                <Icon name="sparkles" size={14} /> Shared with {staff?.name ?? team.person}
              </p>
              <ul className={cx('body-sm', s.sharedList)}>
                <li>
                  <span className="text-secondary">KAI summary</span>
                  <span className="text-primary">
                    {t.existing ? `${t.existing.id} · ${t.existing.title}` : t.title}
                    {t.said && t.said !== t.title ? ` · “${t.said}”` : ''}
                  </span>
                </li>
                <li>
                  <span className="text-secondary">What KAI tried</span>
                  <span className="text-primary">{t.tried?.text ?? 'Nothing yet. You asked for a person straight away.'}</span>
                </li>
                <li>
                  <span className="text-secondary">Your details</span>
                  <span className="text-primary">{DETAILS[ctx.portal]}</span>
                </li>
              </ul>
              <p className="body-xs text-tertiary">
                Only {staff?.name ?? team.person} and the {team.name} see this.
              </p>
            </div>
          );
          break;
        case 'staff':
          node = (
            <StaffMsg name={staff?.name ?? team.person} initials={staff?.initials ?? team.initials} team={team.name} time={x.time}>
              {x.text}
            </StaffMsg>
          );
          break;
        case 'sys':
          node = <SysLine icon={x.icon}>{x.text}</SysLine>;
          break;
        case 'resolve': {
          const welfare = teamId === 'welfare';
          node = (
            <div className={s.queue}>
              <span className={s.grow}>
                <span className="label-md text-primary">{welfare ? 'Is this enough for now?' : 'Marked solved · Did this fix it?'}</span>
                {live && mode === 'resolve' ? (
                  <AnswerChips
                    label={welfare ? 'Is this enough for now?' : 'Did this fix it?'}
                    options={[
                      { value: 'yes', label: welfare ? 'Yes, thank you' : 'Yes, that fixed it', hint: welfare ? 'You can come back anytime' : 'Closes it and saves the chat' },
                      { value: 'no', label: welfare ? 'I’d like to meet in person' : 'No, I still need help', hint: welfare ? 'They’ll hold a time for you' : `${staff?.name.split(' ')[0]} turns it into a request` },
                    ]}
                    onPick={([v]) => resolve(v === 'yes')}
                  />
                ) : (
                  <span className="body-xs text-secondary">Answered</span>
                )}
              </span>
            </div>
          );
          break;
        }
        case 'saved':
          node = (
            <KaiMsg>
              <p className="body-md text-primary">
                {t.existing ? `Added the chat to ${x.id}.` : x.resolved ? `Saved the chat as ${x.id} in your request history, closed as solved.` : `${x.id} is open with the ${team.name}. The chat transcript is on it.`}{' '}
                Channel: Live chat.
              </p>
            </KaiMsg>
          );
          break;
        case 'rate':
          node = (
            <KaiMsg>
              <RatingCard name={staff?.name ?? team.person} done={mode === 'rate' && live ? undefined : (saved?.rating ?? null)} onDone={rate} />
              {(mode === 'done' || !live) && saved && (
                <div className={s.wrap}>
                  <Button size="sm" variant="primary" onClick={() => navigate(`${ctx.base}/${saved.id}`)}>
                    View request
                  </Button>
                  <Button size="sm" onClick={() => navigate(ctx.base)}>
                    Request history
                  </Button>
                </div>
              )}
            </KaiMsg>
          );
          break;
        case 'callback': {
          const active = live && mode === 'callback';
          const a = availability(teamId, ctx.TODAY);
          node = (
            <KaiMsg>
              <p className="body-md text-primary">
                When should the {team.name} call you? These times are within their hours ({a.hours}).
              </p>
              <SlotPicker
                label="Callback time"
                slots={callbackSlots(teamId, ctx.TODAY)}
                picked={active ? undefined : (slot ?? undefined)}
                disabled={!active}
                source={`Suggested from the ${team.name} rota and your timetable`}
                onPick={(sl) => setSlot(sl.label)}
              />
              {active && slot && <p className="body-sm text-primary">Picked: {slot}</p>}
              <div className={s.wrap}>
                <span className="body-sm text-secondary">They’ll call</span>
                {editPhone && active ? (
                  <input className={s.phone} value={phone} onChange={(e) => setPhone(e.target.value)} aria-label="Phone number for the callback" inputMode="tel" />
                ) : (
                  <span className="label-md text-primary tabular">{maskPhone(phone)}</span>
                )}
                {active && (
                  <button type="button" className={s.toggle} onClick={() => setEditPhone(!editPhone)}>
                    {editPhone ? 'Done' : 'Change number'}
                  </button>
                )}
              </div>
            </KaiMsg>
          );
          break;
        }
        case 'booked':
          node = (
            <KaiMsg>
              <p className="body-md text-primary">
                <Icon name="check" size={14} /> <b>Callback booked · {x.slot}.</b> The {team.name} calls {x.phone}. {t.existing ? `It’s on ${x.id}.` : `Saved as ${x.id} in your request history.`}
              </p>
              <p className="body-sm text-secondary">You can reschedule or cancel it from the request.</p>
              <div className={s.wrap}>
                <Button size="sm" variant="primary" onClick={() => navigate(`${ctx.base}/${x.id}`)}>
                  View request
                </Button>
                <Button size="sm" onClick={() => navigate(ctx.base)}>
                  Request history
                </Button>
              </div>
            </KaiMsg>
          );
          break;
        case 'urgent':
          node = (
            <KaiMsg>
              <p className="body-md text-primary">I’m sorry you’re dealing with this. You’re not alone, and you can reach someone right now.</p>
              <UrgentHelp portal={ctx.portal} onChat={urgentChat} onLog={logPrivately} logged={logged} />
            </KaiMsg>
          );
          break;
      }
      return <Fragment key={i}>{node}</Fragment>;
    });
  };
  const tail: ReactNode = typing && staff ? <StaffTyping name={staff.name} initials={staff.initials} /> : null;

  /* ── Composer and footer while the handover runs ── */
  let composer: AgentComposer | false | undefined;
  let footer: ReactNode;
  if (mode === 'queue' || mode === 'live' || mode === 'resolve') {
    const who = staff?.name ?? team.person;
    composer = { placeholder: mode === 'queue' ? `Type a message. ${who} sees it when they join` : `Message ${who}`, onSend: sendToStaff, label: `Message ${who}` };
    footer = (
      <>
        <p className="body-xs text-secondary">{mode === 'queue' ? 'You’re in the queue. KAI’s summary goes with you.' : `You’re chatting with ${who}, a person from the ${team.name}.`}</p>
        <span className={s.grow} />
        <Button size="sm" icon="logout" onClick={endChat}>
          {mode === 'queue' ? 'Leave the queue' : 'End chat'}
        </Button>
      </>
    );
  } else if (mode === 'options') composer = { placeholder: 'Or tell me: chat now, call me back, or leave a message', onSend: kaiText };
  else if (mode === 'callback') {
    composer = false;
    footer = (
      <>
        <p className="body-xs text-secondary">Nothing is booked until you confirm.</p>
        <span className={s.grow} />
        <Button size="sm" onClick={() => (setMode('options'), push({ k: 'options', lead: 'Sure. Here are the other ways to reach them.' }))}>
          Other options
        </Button>
        <Button variant="primary" icon="phone" disabled={!slot || phone.replace(/\D/g, '').length < 10} onClick={book}>
          {slot ? `Book callback · ${slot}` : 'Pick a time first'}
        </Button>
      </>
    );
  } else if (mode === 'urgent')
    composer = {
      placeholder: 'You can type here if you want to. You don’t have to.',
      onSend: (text) => {
        push({ k: 'me', text });
        push({ k: 'kai', text: 'I hear you. The people above can help straight away. Tap Call or Chat now, whenever you’re ready.' });
      },
    };
  else if (mode === 'rate' || mode === 'done') composer = false;

  const peopleTeams = (tid: string): PeopleTeam[] => [...new Set([tid, 'it', persona.urgentTeam])].filter((id) => ctx.TEAMS[id]).map((id) => ({ id, name: ctx.TEAMS[id].name }));

  return {
    active: mode !== 'idle',
    mode,
    session,
    teamId,
    start,
    startUrgent,
    reset,
    render,
    tail,
    composer,
    footer,
    peopleTeams,
    status: mode === 'queue' ? 'Connecting to a person' : mode === 'live' || mode === 'resolve' ? `Live chat · ${staff?.name}` : mode === 'done' && saved ? `${saved.id} saved` : undefined,
    scrollKey: `${turns.length}-${typing}-${queuePos}-${mode}-${slot}`,
  };
}
