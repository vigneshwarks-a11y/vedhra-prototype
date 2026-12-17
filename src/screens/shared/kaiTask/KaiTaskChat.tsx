import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { openKaiTask } from './kaiTaskPopupBus';
import { DateField } from '@/components/DateField';
import { EmptyState, Input } from '@/components/controls';
import { useKaiPace } from '@/components/kai/AgentWorkspace';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { askContextFor } from '@/layout/askKai/agent';
import { moduleAnswerFor, moduleFallback } from '@/layout/askKai/moduleAnswers.sample';
import { logKaiAction, logStudentUse } from '@/layout/askKai/kaiStatus';
import { isStudentPath } from '@/layout/studentNav';
import { isAdminPath } from '@/layout/adminNav';
import { useAdminRole } from '@/screens/admin/adminRole';
import { adminChat } from '@/screens/admin/serviceDesk/queueChat';
import { campus } from '@/screens/student/campus/campusStore';
import { facultyWatch } from '@/layout/askKai/facultyWatch';
import { findKaiTask, type KaiTask, type TaskAction, type TaskQuestion } from '@/data/kaiTasks.sample';
import { TimelineChat } from './TimelineChat';
import { insightAnswer, suggestionsFor, type Suggestion } from './kaiTaskSuggestions';
import s from './kaiTask.module.css';

type Phase = 'pick' | 'ask' | 'build' | 'review' | 'done';
type Turn = { id: number } & ({ kind: 'me'; text: string } | { kind: 'kai'; node: ReactNode } | { kind: 'q'; qid: string } | { kind: 'drafts' });

/* Questions every task asks after the specific ones: tone (only when KAI drafts messages), timing, anything else. */
const TONE: TaskQuestion = {
  id: 'tone',
  step: 'Tone',
  ask: 'How should the messages sound?',
  options: [
    { id: 'warm', label: 'Warm and personal', hint: 'As I drafted them', kai: true },
    { id: 'brief', label: 'Short and to the point', hint: 'Two sentences each' },
    { id: 'formal', label: 'Formal', hint: '“Dear …”, no first names' },
  ],
};
const WHEN: TaskQuestion = {
  id: 'when',
  step: 'When',
  ask: 'When should I do this once you confirm?',
  options: [
    { id: 'now', label: 'Straight away', hint: 'As soon as you confirm', kai: true },
    { id: 'later', label: 'Later today, 17:00', hint: 'Queued; you can cancel until then' },
    { id: 'tomorrow', label: 'Tomorrow, 08:00', hint: 'First thing in the morning' },
    { id: 'watch', label: 'Now, and keep an eye on it', hint: 'KAI follows up if a reply or result doesn’t come through, and tells you first' },
    { id: 'custom', label: 'Pick a date and time', hint: 'Choose exactly when' },
  ],
};
/** "Fri 4 Dec, 15:30" from <input type=date> and <input type=time> values */
const fmtAt = (date: string, time: string) => {
  const d = new Date(`${date}T${time || '00:00'}`);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}, ${time}`;
};
/** What KAI watches after each kind of action (follow-through, not just a reminder) */
const followFor = (label: string) =>
  /pay|fee|instal/i.test(label)
    ? 'I’ll remind you 2 days before each due date and check the payment went through.'
    : /remind me|reminder/i.test(label)
      ? 'I’ll send it on time and tell you if anything it depends on changes.'
      : /\bmove|reschedul/i.test(label)
        ? 'If a student says they can’t make the new time or the room booking changes, I’ll tell you and offer another slot.'
        : /note|message|remind|email|ask |reply|letter|request/i.test(label)
          ? 'If there’s no reply in 2 days, I’ll tell you and draft a short follow-up.'
          : /book|slot|meeting|room|court/i.test(label)
            ? 'If anyone declines or the slot changes, I’ll offer the next free time.'
            : /pay|fee|instal/i.test(label)
              ? 'I’ll remind you 2 days before each due date and check the payment went through.'
              : /attendance|class|absent/i.test(label)
                ? 'I’ll check attendance after the next class and tell you if it didn’t improve.'
                : /plan|study|block|practice|quiz/i.test(label)
                  ? 'If a block is missed, I’ll move it to your next free slot and tell you.'
                  : 'I’ll check on it and tell you if something needs you.';
const WISH: TaskQuestion = { id: 'wish', step: 'Anything else', ask: 'Anything else I should know before I draft? Type it below, or skip.', options: [] };
const OTHER = '__other';
const isMessage = (body: string) => /^(Hi|Hello|Dear)\b/m.test(body);
const kaiPicks = (q: TaskQuestion) =>
  q.options
    .filter((o) => o.kai)
    .map((o) => o.id)
    .slice(0, q.multi ? undefined : 1);
const words = (x: string) =>
  x
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 2);

/**
 * Screen-level KAI chat (/kai/:task for faculty, /student/kai/:task for students), opened by each screen's
 * “… with KAI” button. Works as an agent, the same way as Plan Course with KAI: KAI says what it noticed, offers
 * actions (✦ KAI suggested ticked), then asks its questions one at a time (the task's own, tone, timing, anything
 * else), each a step on the rail. It drafts everything with those answers, and runs it only after one confirm.
 * The composer stays open: typing answers the current question, changes drafts, or asks about the screen.
 */
export function KaiTaskChat() {
  const { task: id } = useParams();
  const { pathname } = useLocation();
  const portal = isAdminPath(pathname) ? 'admin' : isStudentPath(pathname) ? 'student' : 'faculty';
  // The admin chat is built from the live queue when it opens
  const t = useMemo(() => (portal === 'admin' ? adminChat(id) : findKaiTask(portal, id)), [portal, id]);
  usePageBreadcrumb(t ? `${t.from.label} / ${t.title}` : 'KAI');
  if (!t) return <EmptyState icon="search" title="This KAI chat isn’t available" body="Open it again from the screen’s “with KAI” button." />;
  // Faculty: no separate KAI page. Go to the screen the chat belongs to and open the side chat with the ask pre-filled.
  if (portal === 'faculty') return <ToPopup to={t.from.to} id={t.id} />;
  return <Chat key={`${portal}-${t.id}`} t={t} />;
}

function ToPopup({ to, id }: { to: string; id: string }) {
  const navigate = useNavigate();
  useEffect(() => {
    // Faculty: no separate KAI page. Show the screen the task belongs to, with the task open over it as a pop-up.
    navigate(to, { replace: true });
    openKaiTask(id);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

/** The task chat itself, also shown in the faculty “… with KAI” pop-up (KaiTaskPopup). */
export function Chat({ t }: { t: KaiTask }) {
  const adminRole = useAdminRole();
  const pace = useKaiPace(650);
  const idRef = useRef(1);
  const [phase, setPhase] = useState<Phase>('pick');
  // `?focus=<actionId>` (e.g. from a tab-aware header button) pre-ticks just that job
  const [params] = useSearchParams();
  const focus = params.get('focus');
  const [picked, setPicked] = useState<string[]>(() => (focus && t.actions.some((a) => a.id === focus) ? [focus] : t.actions.filter((a) => a.kai).map((a) => a.id)));
  const [answers, setAnswers] = useState<Record<string, string[]>>(() => Object.fromEntries([...(t.questions ?? []), TONE, WHEN].map((q) => [q.id, kaiPicks(q)])));
  const [flow, setFlow] = useState<TaskQuestion[]>([]);
  const [qi, setQi] = useState(0);
  const [, setWish] = useState('');
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [turns, setTurns] = useState<Turn[]>([]);
  // “Something else”: the student or faculty member's own request, and their own answer to any question
  const [otherOn, setOtherOn] = useState(false);
  const [otherAct, setOtherAct] = useState('');
  const [other, setOther] = useState<Record<string, string>>({});
  const ctx = useMemo(() => askContextFor(t.from.to), [t.from.to]);
  // Faculty start screen: typing a request in the prompt box starts with it as the one action
  const pendingCustom = useRef(false);

  const custom =
    otherOn && otherAct.trim()
      ? [
          {
            id: OTHER,
            label: otherAct.trim(),
            why: 'Your own request',
            draft: { title: 'Your request', body: `${otherAct.trim()}\n\nI’ll work this out with you here: I draft what’s needed, ask if anything is unclear, and nothing is sent until you confirm.` },
            done: `Started: “${otherAct.trim()}” · KAI follows up in this chat`,
          },
        ]
      : [];
  const allActions: TaskAction[] = [...t.actions, ...custom];
  const chosen = allActions.filter((a) => picked.includes(a.id) || a.id === OTHER);
  const push = (x: Omit<Turn, 'id'> & Record<string, unknown>) => setTurns((v) => [...v, { ...(x as Turn), id: idRef.current++ }]);
  const sayKai = (node: ReactNode) => push({ kind: 'kai', node });

  /** The questions for the picked actions, in order */
  const flowFor = (ids: string[]) => {
    const acts = t.actions.filter((a) => ids.includes(a.id));
    return [...(t.questions ?? []).filter((q) => !q.forAction || ids.includes(q.forAction)), ...(acts.some((a) => isMessage(a.draft.body)) ? [TONE] : []), WHEN, WISH];
  };
  const [whenAt, setWhenAt] = useState({ date: '', time: '' });
  const customWhen = answers.when?.[0] === 'custom';
  const whenText = whenAt.date && whenAt.time ? fmtAt(whenAt.date, whenAt.time) : '';
  /** Options whose `onlyIf` matches an earlier answer (e.g. alumni who fit the field picked) */
  const shown = (q: TaskQuestion) => q.options.filter((o) => !o.onlyIf || (answers[o.onlyIf.q] ?? []).some((x) => o.onlyIf!.any.includes(x)));
  const labelOf = (q: TaskQuestion) =>
    q.id === 'when' && customWhen
      ? whenText || 'Pick a date and time'
      : [
          ...shown(q)
            .filter((o) => (answers[q.id] ?? []).includes(o.id))
            .map((o) => o.label),
          ...((answers[q.id] ?? []).includes(OTHER) && other[q.id]?.trim() ? [other[q.id].trim()] : []),
        ].join(', ');
  const answered = (q: TaskQuestion) =>
    (q.id === 'when' && customWhen ? !!whenText : false) ||
    (!(q.id === 'when' && customWhen) && (answers[q.id] ?? []).some((x) => x !== OTHER && shown(q).some((o) => o.id === x))) ||
    !!((answers[q.id] ?? []).includes(OTHER) && other[q.id]?.trim());

  /** Fill `{key}` placeholders and apply tone */
  const fills = () => {
    const v: Record<string, string> = {};
    (t.questions ?? []).forEach((q) =>
      shown(q)
        .filter((o) => (answers[q.id] ?? []).includes(o.id))
        .forEach((o) => Object.entries(o.fill ?? {}).forEach(([k, val]) => (v[k] = v[k] ? `${v[k]}, ${val}` : val))),
    );
    // A typed “Other” answer fills every placeholder that question sets
    (t.questions ?? []).forEach((q) => {
      const own = (answers[q.id] ?? []).includes(OTHER) ? other[q.id]?.trim() : '';
      if (!own) return;
      new Set(q.options.flatMap((o) => Object.keys(o.fill ?? {}))).forEach((k) => (v[k] = v[k] ? `${v[k]}, ${own}` : own));
    });
    return v;
  };
  const fill = (x: string, v: Record<string, string>) => x.replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m);
  const toneOf = (x: string) => {
    const tone = answers.tone?.[0];
    if (!isMessage(x) || tone === 'warm' || !flow.includes(TONE)) return x;
    if (tone === 'brief')
      return x
        .split('\n\n')
        .map((para) =>
          /^(Hi|Hello|Dear) /.test(para)
            ? para
                .split(/(?<=[.!?])\s+/)
                .slice(0, 3)
                .join(' ')
            : para,
        )
        .join('\n\n');
    return x
      .replace(/^(Hi|Hello) /gm, 'Dear ')
      .replace(/\bI’m\b/g, 'I am')
      .replace(/\bcan’t\b/g, 'cannot')
      .replace(/\bdon’t\b/g, 'do not')
      .replace(/\bwe’ll\b/g, 'we will');
  };
  const whenSuffix = () =>
    customWhen && whenText
      ? ` · scheduled for ${whenText}`
      : answers.when?.[0] === 'later'
        ? ' · queued for 17:00 today'
        : answers.when?.[0] === 'tomorrow'
          ? ' · queued for tomorrow, 08:00'
          : answers.when?.[0] === 'watch'
            ? ' · KAI is watching'
            : '';
  const watching = answers.when?.[0] === 'watch';

  const startQuestions = (only?: string[]) => {
    const ids0 = only ?? picked;
    const chosenNow = only ? t.actions.filter((a) => only.includes(a.id)) : chosen;
    // A typed multi-step request (“move Friday’s class and tell students”) becomes the task's built-in move job
    if (otherOn && /\b(move|reschedule|shift|postpone)\b/i.test(otherAct) && /\b(class|session|lecture|lab)\b/i.test(otherAct) && t.actions.some((a) => a.id === 'move')) {
      const ids = [...new Set([...picked.filter((x) => x !== OTHER), 'move'])];
      setOtherOn(false);
      setPicked(ids);
      push({ kind: 'me', text: otherAct.trim() });
      push({ kind: 'kai', node: <p className="body-md text-primary">That’s several steps: move the class, tell the students, book a room and shift the lesson plan. I’ll do them together after a few questions.</p> });
      const f = flowFor(ids);
      setFlow(f);
      setQi(0);
      setPhase('ask');
      pace.say(() => push({ kind: 'q', qid: f[0].id }));
      return;
    }
    if (!chosenNow.length) return;
    if (only) setPicked(only);
    push({ kind: 'me', text: chosenNow.map((a) => a.label).join(' · ') });
    const f = flowFor(ids0);
    setFlow(f);
    setQi(0);
    setPhase('ask');
    pace.say(() => push({ kind: 'q', qid: f[0].id }));
  };
  useEffect(() => {
    if (!pendingCustom.current || !otherOn || !otherAct.trim()) return;
    pendingCustom.current = false;
    startQuestions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [otherOn, otherAct]);
  const sug = useMemo(() => suggestionsFor(t), [t]);
  const [asked, setAsked] = useState<string[]>([]);
  /** A tapped suggestion: a job goes straight into KAI's questions; a question is answered in the thread. Picks and phase stay as they are. */
  const tapSuggestion = (x: Suggestion | '__insight') => {
    if (x !== '__insight' && x.kind === 'action') return startQuestions([x.id]);
    const text = x === '__insight' ? 'Tell me more about this' : x.text;
    const ans = x === '__insight' ? insightAnswer(t) : { a: x.a, src: x.src };
    if (x !== '__insight') setAsked((v) => [...v, x.text]);
    push({ kind: 'me', text });
    pace.say(() =>
      sayKai(
        <>
          <p className="body-md text-primary">{ans.a}</p>
          <p className="body-xs text-tertiary">Source: {ans.src}</p>
        </>,
      ),
    );
  };
  const next = (wishText?: string) => {
    const q = flow[qi];
    push({ kind: 'me', text: q.id === 'wish' ? wishText?.trim() || 'Nothing else' : labelOf(q) || 'Skip' });
    if (qi + 1 < flow.length) {
      setQi(qi + 1);
      pace.say(() => push({ kind: 'q', qid: flow[qi + 1].id }));
      return;
    }
    const v = fills();
    setDrafts(Object.fromEntries(chosen.map((a) => [a.id, toneOf(fill(a.draft.body, v))])));
    setPhase('build');
  };
  const choose = (q: TaskQuestion, oid: string) =>
    setAnswers((a) => {
      const cur = a[q.id] ?? [];
      return { ...a, [q.id]: q.multi ? (cur.includes(oid) ? cur.filter((x) => x !== oid) : [...cur, oid]) : [oid] };
    });
  const confirm = () => {
    setPhase('done');
    const where = t.from.label;
    const v = fills();
    t.onConfirm?.(v, drafts);
    chosen.forEach((a) => (t.portal === 'student' ? logStudentUse(t.title.replace(/ with KAI$/, ''), where) : logKaiAction(`${t.title} · ${fill(a.done, v)}`, where)));
    // “Now, and keep an eye on it”: each action becomes something KAI follows through on
    if (answers.when?.[0] === 'watch') {
      const stamp = Date.now();
      chosen.forEach((a, i) => {
        const label = fill(a.done, v);
        if (t.portal === 'student') campus.addWatch({ id: `w-${t.id}-${a.id}-${stamp}-${i}`, label: `${label} · ${followFor(a.label)}`, kind: 'status', created: 'Today', topic: 'general' });
        else facultyWatch.add({ id: `fw-${t.id}-${a.id}-${stamp}-${i}`, label, follow: followFor(a.label), created: 'Today' });
      });
    }
  };

  /** Typed messages: answer the current question, change drafts, or ask about the screen. */
  const onType = (text: string) => {
    const q = text.trim();
    if (!q) return;
    const l = q.toLowerCase();
    if (phase === 'ask' && flow[qi]?.id === 'wish') {
      setWish(q);
      return next(q);
    }
    push({ kind: 'me', text: q });
    pace.say(() => {
      if (phase === 'ask') {
        const cur = flow[qi];
        const w = words(q);
        const hit = shown(cur)
          .map((o) => ({ o, n: words(`${o.label} ${o.hint ?? ''}`).filter((x) => w.includes(x)).length }))
          .sort((a, b) => b.n - a.n)[0];
        if (hit && hit.n > 0) {
          setAnswers((a) => ({ ...a, [cur.id]: cur.multi ? [...new Set([...(a[cur.id] ?? []), hit.o.id])] : [hit.o.id] }));
          return sayKai(<p className="body-md text-primary">Got it: “{hit.o.label}”. Press Continue when you’re ready, or pick something else above.</p>);
        }
        if (cur.options.length && !/\?$/.test(q)) {
          setOther((o) => ({ ...o, [cur.id]: q }));
          setAnswers((a) => ({ ...a, [cur.id]: cur.multi ? [...new Set([...(a[cur.id] ?? []), OTHER])] : [OTHER] }));
          return sayKai(<p className="body-md text-primary">Got it, I’ll use your answer: “{q}”. Press Continue when you’re ready.</p>);
        }
      }
      if (phase === 'review' && /shorter|shorten|brief|concise/.test(l)) {
        setDrafts((d) =>
          Object.fromEntries(
            Object.entries(d).map(([k, v]) => [
              k,
              v
                .split(/(?<=[.!?])\s+/)
                .slice(0, 2)
                .join(' '),
            ]),
          ),
        );
        return sayKai(<p className="body-md text-primary">Done. I made each draft shorter; check them above before you confirm.</p>);
      }
      if (phase === 'review' && /formal|polite/.test(l)) {
        setDrafts((d) => Object.fromEntries(Object.entries(d).map(([k, v]) => [k, v.replace(/^(Hi|Hello) /gm, 'Dear ')])));
        return sayKai(<p className="body-md text-primary">Done. The messages now open more formally. Everything else is unchanged.</p>);
      }
      const add = t.actions.find(
        (a) =>
          !picked.includes(a.id) &&
          l
            .split(/\W+/)
            .filter((w) => w.length > 4)
            .some((w) => a.label.toLowerCase().includes(w)),
      );
      if (phase === 'pick' && add && /\b(also|add|and)\b/.test(l)) {
        setPicked((p) => [...p, add.id]);
        return sayKai(<p className="body-md text-primary">Added “{add.label}”. Press Continue when you’re ready.</p>);
      }
      const ans = moduleAnswerFor(q, ctx, 'page') ?? moduleAnswerFor(q, ctx, 'any') ?? moduleFallback(q, ctx);
      sayKai(
        ans ? (
          <>
            <p className="body-md text-primary">{ans.t}</p>
            <p className="body-xs text-tertiary">Source: {ans.src}</p>
          </>
        ) : (
          <p className="body-md text-primary">
            I can’t change that from here. {phase === 'ask' ? 'Pick an answer above, or' : 'Edit the draft directly, or'} ask me about {t.from.label.toLowerCase()}.
          </p>
        ),
      );
    });
  };

  const curQ = phase === 'ask' ? flow[qi] : undefined;
  /** KAI's latest typed reply (shown under the focus card), cleared when a new question appears */
  const lastQ = turns.reduce((n, x, i) => (x.kind === 'q' || x.kind === 'me' ? i : n), -1);
  const lastReplyTurn = turns
    .slice(lastQ + 1)
    .filter((x) => x.kind === 'kai')
    .pop();
  const lastReply = lastReplyTurn && lastReplyTurn.kind === 'kai' ? lastReplyTurn.node : null;
  const v = phase === 'done' ? fills() : {};

  return (
    <TimelineChat
      t={t}
      firstName={t.portal === 'student' ? 'Arjun' : t.portal === 'admin' ? adminRole.name.split(' ').slice(0, 2).join(' ') : 'Dr. Mallika'}
      phase={phase}
      actions={allActions}
      picked={picked}
      onToggle={(id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]))}
      onStart={() => startQuestions()}
      suggestions={sug}
      asked={asked}
      onTap={tapSuggestion}
      thread={turns.filter((y) => y.kind === 'me' || y.kind === 'kai').map((y) => ({ id: y.id, me: y.kind === 'me', node: y.kind === 'me' ? y.text : (y as { node: ReactNode }).node }))}
      onNewChat={() => {
        setPhase('pick');
        setTurns([]);
        setAsked([]);
        setQi(0);
        setWish('');
        setPicked([]);
      }}
      onStartCustom={(text) => {
        pendingCustom.current = true;
        setPicked([]);
        setOtherOn(true);
        setOtherAct(text);
      }}
      chosen={chosen}
      onChange={() => {
        setPhase('pick');
        setTurns([]);
        setQi(0);
        setWish('');
      }}
      flow={flow}
      qi={qi}
      onBack={() => setQi((i) => Math.max(0, i - 1))}
      question={curQ}
      options={curQ ? shown(curQ) : []}
      selected={curQ ? (answers[curQ.id] ?? []) : []}
      onChoose={(oid) => curQ && choose(curQ, oid)}
      other={curQ ? (other[curQ.id] ?? '') : ''}
      onOther={(text) => curQ && setOther((o) => ({ ...o, [curQ.id]: text }))}
      otherId={OTHER}
      answered={curQ ? answered(curQ) : false}
      labelOf={labelOf}
      whenPicker={
        curQ?.id === 'when' && customWhen ? (
          <div className={s.whenPick}>
            <DateField label="Date" value={whenAt.date} today="2026-12-02" min="2026-12-02" onChange={(d) => setWhenAt((w) => ({ ...w, date: d }))} />
            <label className={s.whenField}>
              <span className="label-sm text-secondary">Time</span>
              <Input type="time" aria-label="Time" step={900} value={whenAt.time} onChange={(e) => setWhenAt((w) => ({ ...w, time: e.target.value }))} />
            </label>
          </div>
        ) : null
      }
      onNext={next}
      drafts={drafts}
      onDraft={(id, text) => setDrafts((d) => ({ ...d, [id]: text }))}
      onBuilt={() => setPhase('review')}
      onConfirm={confirm}
      doneLine={(a) => `${fill(a.done, v)}${whenSuffix()}`}
      watching={watching}
      followFor={followFor}
      reply={lastReply}
      onType={onType}
      thinking={pace.thinking}
      sources={t.sources}
    />
  );
}
