import { Fragment, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon, type IconName } from '@/components/Icon';
import { Avatar, Badge } from '@/components/primitives';
import { SlotPicker } from '@/components/kai/SlotPicker';
import { AgentResult, AgentSuccess, AgentThread, AgentWorkspace, AnswerChips, KaiBullets, KaiMsg, KaiThinking, MeMsg, useKaiPace, type AgentRule } from '@/components/kai/AgentWorkspace';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { RequestSearch } from './RequestSearch';
import { useHandover, type HandoverTopic } from '@/screens/shared/handover/useHandover';
import { PeopleBlock } from '@/screens/shared/handover/HandoverParts';
import { HUMAN_RE, NO_RE, URGENT_RE } from '@/data/supportHandover.sample';
import s from './raiseRequest.module.css';
import hs from '@/screens/shared/handover/handover.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

/* Loose shapes shared by the student and faculty support data (same structure, different content) */
type Team = { name: string; sla: string; person: string; initials: string };
type Slot = { label: string; why: string };
type Topic = { label: string; kw?: RegExp; team?: string; hint?: string; answer?: string; sources?: string[]; raise?: string; schedule?: { ask: string; field: string; source: string; slots: Slot[] } };
type CaseType = { label: string; icon: IconName; team: string; course?: boolean; checked: string; topics: Topic[] };
type Thread = { k: string; day: string; time: string; [x: string]: unknown };
type CaseLite = { id: string; status: string; title: string; type?: string; topic?: string; res?: { state?: string; team?: string }; kaiTried?: { text: string; sources?: string[] } };

export type RaiseConfig = {
  portal: 'student' | 'faculty';
  base: string; // '/student/support' | '/support'
  crumb: string; // 'Support' | 'Service & Support'
  TEAMS: Record<string, Team>;
  TYPES: Record<string, CaseType>;
  GROUPS: { label: string; types: string[] }[];
  ROUTES: [RegExp, string][];
  COURSES: string[];
  APPROVERS: Record<string, string>;
  SHORTCUTS: { type: string; topic: string; note: string }[];
  TODAY: string;
  store: { nextId: () => string; add: (c: never) => void; update: (id: string, fn: (c: never) => never) => void; get: () => CaseLite[]; subscribe: (f: () => void) => () => unknown };
  nowTime: () => string;
};

/** Where the conversation is. Questions are asked one at a time, in this order. */
type Stage = 'about' | 'topic' | 'checking' | 'solved' | 'when' | 'course' | 'details' | 'files' | 'preview' | 'sent' | 'closed' | 'handover';
/** `ho`: a “Talk to a person” session, rendered by useHandover */
type Turn = { k: 'me'; text: string; q?: number } | { k: 'kai'; text: string } | { k: 'q'; stage: Stage } | { k: 'answer' } | { k: 'tried' } | { k: 'ho'; s: number };

const STEPS = ['What it’s about', 'KAI checks first', 'Details', 'Check & send'];
const STEP_OF: Record<Stage, number> = { about: 0, topic: 0, checking: 1, solved: 1, when: 2, course: 2, details: 2, files: 2, preview: 3, sent: 4, closed: 4, handover: 1 };
const KAI_FILE = 'KAI check and sources';
const lower = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);
/** “within 1 working day” → “1 day”, “within 4 working hours” → “4 hrs” */
const slaShort = (sla: string) =>
  sla
    .replace(/^within\s+/, '')
    .replace(/working\s+/, '')
    .replace(/hours?$/, 'hrs');
/** “/student/attendance” → “Attendance” */
const pageName = (path: string) => {
  const seg = path
    .split('?')[0]
    .split('/')
    .filter(Boolean)
    .filter((x) => x !== 'student');
  const last = seg[seg.length - 1];
  if (!last) return 'Home';
  return (last.charAt(0).toUpperCase() + last.slice(1)).replace(/-/g, ' ');
};

/**
 * Raise a request (both portals), full-screen KAI agent workspace. KAI says what it can see, asks what it’s about
 * (search, case types, popular shortcuts), checks policies and records first and answers with sources (“Did this
 * solve it?”). Only after “No” does it ask for what the request still needs, one question at a time (when, course,
 * details, attachments), then shows the drafted request. Nothing reaches a team or an approver until Send.
 * Deep links: ?type ?topic ?q ?from, plus “Talk to a person”: ?handover=1 (with ?q) · ?urgent=1 · ?escalate=SR-…&mode=chat|callback.
 * “Talk to a person” is always in the header; KAI also offers it after a second “No”, when it can’t resolve something,
 * or when the person asks for a human or sounds frustrated. Urgent wellbeing or safety words skip KAI entirely.
 */
export function RaiseRequestPage({ cfg }: { cfg: RaiseConfig }) {
  usePageBreadcrumb(`${cfg.crumb} / Raise a request`);
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const from = params.get('from');
  const cases = useSyncExternalStore(cfg.store.subscribe, cfg.store.get);
  const pace = useKaiPace(700);

  const [started, setStarted] = useState(false);
  const [log, setLog] = useState<Turn[]>([]);
  const [stage, setStage] = useState<Stage>('about');
  const [text, setTextState] = useState('');
  const textRef = useRef('');
  const setText = (v: string) => {
    textRef.current = v;
    setTextState(v);
  };
  const [type, setType] = useState<string | null>(null);
  const [topic, setTopic] = useState<Topic | null>(null);
  const [when, setWhen] = useState('');
  const [subject, setSubject] = useState('');
  const [details, setDetails] = useState('');
  const [course, setCourse] = useState('');
  const [files, setFiles] = useState<string[]>([KAI_FILE]);
  const [uploaded, setUploaded] = useState<string[]>([]);
  const addFiles = (names: string[]) => {
    setUploaded((u) => [...u, ...names.filter((n) => !u.includes(n))]);
    setFiles((f) => [...f, ...names.filter((n) => !f.includes(n))]);
  };
  const [err, setErr] = useState<{ subject?: boolean; details?: boolean }>({});
  const [sent, setSent] = useState<{ id: string; approver?: string; team: string } | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const T = type ? cfg.TYPES[type] : null;
  const teamId = topic?.team ?? T?.team ?? 'desk';
  const team = cfg.TEAMS[teamId] ?? Object.values(cfg.TEAMS)[0];
  const approverOf = (tp: Topic | null) => (tp ? (cfg.APPROVERS[tp.label] ?? (tp.raise ? cfg.APPROVERS[tp.raise] : undefined)) : undefined);
  const approver = approverOf(topic);
  const impact = topic?.schedule?.slots.find((x) => x.label === when)?.why;
  const tried = useMemo(
    () =>
      topic?.answer
        ? { text: topic.answer, sources: topic.sources }
        : T
          ? { text: `KAI checked ${T.checked} and couldn’t resolve it from there, so it needs ${approver ? `${approver}’s approval` : `the ${team.name}`}.` }
          : null,
    [topic, T, team.name, approver],
  );
  const open = cases.filter((c) => c.status !== 'resolved');
  const waiting = cases.filter((c) => c.status === 'you');

  /* ── Talk to a person ── */
  const escId = params.get('escalate');
  const escCase = escId ? cases.find((c) => c.id === escId) : undefined;
  const noCount = useRef(0);
  const typeForTeam = (tid: string) => Object.keys(cfg.TYPES).find((k) => cfg.TYPES[k].team === tid) ?? (cfg.TYPES.other ? 'other' : Object.keys(cfg.TYPES)[0]);
  const hoTopic = useRef<HandoverTopic>({ title: '', said: '', type: null, topic: '' });
  hoTopic.current = escCase
    ? { title: escCase.title, said: '', type: escCase.type ?? null, topic: escCase.topic ?? '', tried: escCase.kaiTried ?? null, existing: { id: escCase.id, title: escCase.title } }
    : {
        title: subject.trim() || (topic ? (topic.raise && approver ? topic.raise : topic.label) : '') || (textRef.current ? textRef.current.replace(/[.?!]+$/, '').slice(0, 80) : '') || `Talk to the ${team.name}`,
        said: textRef.current,
        type,
        topic: topic?.label ?? '',
        tried: T ? tried : null,
      };
  const ho = useHandover(
    { portal: cfg.portal, base: cfg.base, TEAMS: cfg.TEAMS, TODAY: cfg.TODAY, store: cfg.store, typeFor: typeForTeam },
    () => hoTopic.current,
    (n) => setLog((l) => [...l, { k: 'ho', s: n }]),
    (tid, lead) => {
      // Leave a message: back to the drafted request, with the expected reply time
      const t = type ?? typeForTeam(tid);
      if (!type) setType(t);
      prepare(t, topic);
      nextField(null, t, topic, { k: 'kai', text: lead });
    },
  );
  /** Offer the handover. `said` = what the person typed (echoed first). */
  const talkToPerson = (lead?: string, said?: string, tid = teamId) => {
    pace.cancel();
    if (said) answer(said);
    setStage('handover');
    ho.start(tid, lead);
  };
  const urgentHelp = (said?: string) => {
    pace.cancel();
    if (said) {
      setText(said);
      answer(said);
    }
    setStage('handover');
    ho.startUrgent();
  };
  const routeTeam = (q: string) => {
    const t = cfg.ROUTES.find(([re]) => re.test(q))?.[1];
    return t ? cfg.TYPES[t].team : teamId;
  };

  const push = (...t: Turn[]) => setLog((l) => [...l, ...t]);
  /** KAI asks the next question after a short pause */
  const ask = (st: Stage, ...before: Turn[]) =>
    pace.say(() => {
      setStage(st);
      setLog((l) => [...l, ...before, { k: 'q', stage: st }]);
    });
  /** The index of the question being answered now (for “Change”) */
  const qIndex = (l: Turn[]) => l.map((x) => x.k).lastIndexOf('q');
  const answer = (said: string) => setLog((l) => [...l, { k: 'me', text: said, q: qIndex(l) }]);

  /* ── First turn, then deep links ── */
  useEffect(() => {
    pace.say(() => setStarted(true), 700);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!started) return;
    const q = params.get('q');
    if (params.get('urgent')) return urgentHelp(q ?? undefined);
    if (escCase) {
      const tid = escCase.res?.team ?? cfg.TYPES[escCase.type ?? '']?.team ?? 'desk';
      const mode = params.get('mode');
      const et = escCase.type && cfg.TYPES[escCase.type] ? escCase.type : null;
      if (et) {
        setType(et);
        setTopic(cfg.TYPES[et].topics.find((x) => x.label === escCase.topic) ?? null);
      }
      setStage('handover');
      return ho.start(tid, `${escCase.id} is past the usual reply time, so let’s get you to a person. They’ll see the whole request.`, mode === 'chat' || mode === 'callback' ? mode : undefined);
    }
    if (params.get('handover')) {
      if (q) setText(q);
      return talkToPerson(undefined, q ?? undefined, q ? routeTeam(q) : teamId);
    }
    if (q) return describe(q);
    const t = params.get('type');
    if (t && cfg.TYPES[t]) {
      const tp = cfg.TYPES[t].topics.find((x) => x.label === params.get('topic'));
      if (tp) return pickTopic(t, tp, `${cfg.TYPES[t].label} · ${tp.label}`);
      pickType(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started]);

  /* ── What it's about ── */
  function pickType(t: string) {
    setType(t);
    setTopic(null);
    answer(cfg.TYPES[t].label);
    if (!cfg.TYPES[t].topics.length) return check(t, null);
    ask('topic');
  }
  function pickTopic(t: string, tp: Topic | null, said?: string) {
    setType(t);
    answer(said ?? tp?.label ?? 'Something else');
    check(t, tp);
  }
  function describe(raw: string) {
    const q = raw.trim();
    if (!q) return;
    if (URGENT_RE.test(q)) return urgentHelp(q);
    setText(q);
    if (HUMAN_RE.test(q)) {
      const rt = cfg.ROUTES.find(([re]) => re.test(q))?.[1];
      const tp = rt ? (cfg.TYPES[rt].topics.find((x) => x.kw?.test(q)) ?? null) : null;
      if (rt) setType(rt);
      setTopic(tp);
      return talkToPerson(undefined, q, tp?.team ?? routeTeam(q));
    }
    const t = cfg.ROUTES.find(([re]) => re.test(q))?.[1] ?? (cfg.TYPES.other ? 'other' : Object.keys(cfg.TYPES)[0]);
    const tp = cfg.TYPES[t].topics.find((x) => x.kw?.test(q)) ?? null;
    setType(t);
    answer(q);
    if (!tp && cfg.TYPES[t].topics.length && t !== 'other') {
      setTopic(null);
      ask('topic', { k: 'kai', text: `That sounds like ${cfg.TYPES[t].label}.` });
      return;
    }
    check(t, tp);
  }

  /* ── KAI checks first ── */
  function check(t: string, tp: Topic | null) {
    setTopic(tp);
    setStage('checking');
    pace.say(() => {
      if (tp?.answer) {
        setStage('solved');
        setLog((l) => [...l, { k: 'answer' }]);
        return;
      }
      setLog((l) => [...l, { k: 'tried' }]);
      prepare(t, tp);
      nextField(null, t, tp);
    }, 1100);
  }
  /** Draft the subject and details from what KAI knows so far */
  const prepare = (t: string, tp: Topic | null) => {
    const ty = cfg.TYPES[t];
    const appr = approverOf(tp);
    const said = textRef.current;
    setSubject(tp ? (appr && tp.raise ? tp.raise : tp.label) : said ? said.replace(/[.?!]+$/, '').slice(0, 80) : `${ty.label} request`);
    setDetails((d) => d || said);
  };
  const fieldOrder = (t: string, tp: Topic | null): Stage[] => [...(tp?.schedule ? (['when'] as Stage[]) : []), ...(cfg.TYPES[t]?.course ? (['course'] as Stage[]) : []), 'details', 'files', 'preview'];
  function nextField(after: Stage | null, t = type!, tp = topic, ...before: Turn[]) {
    const order = fieldOrder(t, tp);
    const next = after ? (order[order.indexOf(after) + 1] ?? 'preview') : order[0];
    ask(next, ...before);
  }
  const closeByKai = () => {
    if (!topic) return;
    answer('Yes, that solved it');
    const id = cfg.store.nextId();
    const t = cfg.nowTime();
    cfg.store.add({
      id,
      type: type!,
      topic: topic.label,
      course: '',
      title: topic.label,
      channel: 'kai',
      status: 'resolved',
      res: { state: 'kai', at: cfg.TODAY },
      day: cfg.TODAY,
      time: t,
      thread: [
        { k: 'kai', day: cfg.TODAY, time: t, text: topic.answer, sources: topic.sources },
        { k: 'ev', day: cfg.TODAY, time: t, icon: 'ok', lead: 'You confirmed the answer helped. ', strong: 'Closed by KAI' },
      ],
    } as never);
    setSent({ id, team: 'KAI' });
    setStage('closed');
  };
  const notSolved = () => {
    noCount.current++;
    answer(topic?.raise ? `No, ${lower(topic.raise)}` : 'No, raise a request');
    prepare(type!, topic);
    nextField(null, type!, topic, {
      k: 'kai',
      text: approver ? `OK. I’ll draft it for ${approver} to approve, with my answer and its sources attached.` : `OK. I’ll draft it for the ${team.name}, with what I found attached so they don’t ask again.`,
    });
  };

  /* ── Answers to the form questions ── */
  const answerWhen = (label: string) => {
    setWhen(label);
    answer(label);
    const why = topic?.schedule?.slots.find((x) => x.label === label)?.why;
    nextField('when', type!, topic, ...(why ? [{ k: 'kai' as const, text: `Noted: ${label}. ${why.charAt(0).toUpperCase() + why.slice(1)}.` }] : []));
  };
  const answerCourse = (c: string) => {
    setCourse(c);
    answer(c || 'Not about one course');
    nextField('course');
  };
  const answerDetails = (d: string) => {
    setDetails(d);
    setErr((e) => ({ ...e, details: false }));
    answer(d);
    nextField('details');
  };
  const answerFiles = () => {
    const extra = files.filter((f) => f !== KAI_FILE);
    answer([files.includes(KAI_FILE) ? 'KAI’s check and sources' : '', ...extra].filter(Boolean).join(', ') || 'Nothing to attach');
    ask('preview');
  };
  const change = (qi: number) => {
    pace.cancel();
    const q = log[qi];
    if (!q || q.k !== 'q') return;
    if (q.stage === 'about' || q.stage === 'topic') return reset();
    setLog((l) => l.slice(0, qi + 1));
    setStage(q.stage);
  };

  /** Free text in the composer answers the current question */
  const onType = (t: string) => {
    const low = t.toLowerCase();
    // People first: urgent words skip KAI; asking for a human (or frustration, or a second “No”) offers a person
    if (URGENT_RE.test(t)) return urgentHelp(t);
    if (stage !== 'about' && HUMAN_RE.test(t)) return talkToPerson('I’ll get you to a person. I’ll pass on everything we’ve covered so you don’t repeat yourself.', t);
    if (stage !== 'about' && stage !== 'solved' && stage !== 'files' && NO_RE.test(low) && noCount.current >= 1) {
      noCount.current++;
      return talkToPerson('Sorry this still isn’t sorted. Let me get you to a person, with everything we’ve covered.', t);
    }
    switch (stage) {
      case 'about':
        return describe(t);
      case 'topic': {
        const tp = T!.topics.find((x) => x.kw?.test(t) || x.label.toLowerCase().includes(low));
        if (!text) setText(t);
        return pickTopic(type!, tp ?? null, t);
      }
      case 'solved':
        if (/^(yes|yep|yeah|solved|thanks|thank you|that helps|ok)/.test(low)) return closeByKai();
        if (NO_RE.test(low) && noCount.current >= 1) {
          noCount.current++;
          return talkToPerson('Sorry this still isn’t sorted. Let me get you to a person, with everything we’ve covered.', t);
        }
        if (!text) setText(t);
        setDetails(t);
        return notSolved();
      case 'when':
        return answerWhen(t);
      case 'course': {
        const c = cfg.COURSES.find((x) => low.includes(x.split(' · ')[0].toLowerCase()) || low.includes(x.split(' · ')[1]?.toLowerCase() ?? '§'));
        if (c) return answerCourse(c);
        if (/no|none|not/.test(low)) return answerCourse('');
        answer(t);
        return ask('course', { k: 'kai', text: 'I couldn’t match that to one of your courses. Pick one below, or “Not about one course”.' });
      }
      case 'details':
        return answerDetails(t);
      case 'files':
        if (/no|none|done|that’s all|that's all|skip/.test(low)) return answerFiles();
        answer(t);
        return ask('files', { k: 'kai', text: 'Use Attach file to add it. I can’t read files from a message.' });
      case 'preview':
        setDetails((d) => `${d}${d ? '\n' : ''}${t}`);
        answer(t);
        return pace.say(() => push({ k: 'kai', text: 'Added that to the details in the draft below.' }));
    }
  };

  const reset = () => {
    pace.cancel();
    ho.reset();
    noCount.current = 0;
    setType(null);
    setTopic(null);
    setWhen('');
    setText('');
    setCourse('');
    setSubject('');
    setDetails('');
    setFiles([KAI_FILE]);
    setUploaded([]);
    setSent(null);
    setErr({});
    setLog([]);
    setStage('about');
  };

  const submit = () => {
    const e = { subject: !subject.trim(), details: !details.trim() };
    setErr(e);
    if (e.subject || e.details) return;
    const id = cfg.store.nextId();
    const t = cfg.nowTime();
    const thread: Thread[] = [{ k: 'me', day: cfg.TODAY, time: t, text: details + (when ? `\n${topic?.schedule?.field ?? 'When'}: ${when}` : ''), files: files.filter((f) => f !== KAI_FILE) }];
    if (tried) thread.push({ k: 'kai', day: cfg.TODAY, time: t, text: tried.text, sources: tried.sources });
    thread.push(
      approver
        ? { k: 'ev', day: cfg.TODAY, time: t, icon: 'wait', lead: 'You sent this for approval. Waiting for ', strong: approver }
        : { k: 'ev', day: cfg.TODAY, time: t, icon: 'up', lead: 'You raised this after KAI’s check. Assigned to ', strong: team.name },
    );
    cfg.store.add({
      id,
      type: type!,
      topic: topic?.label ?? '',
      course,
      title: subject.trim() + (when && !subject.includes(when) ? ` · ${when}` : ''),
      channel: 'kai',
      status: approver ? 'progress' : 'new',
      res: approver ? { state: 'waiting', team: teamId } : { state: 'raised', team: teamId },
      day: cfg.TODAY,
      time: t,
      thread,
      kaiTried: tried ?? undefined,
      approval: approver ? { approver, state: 'waiting', impact } : undefined,
    } as never);
    setSent({ id, approver, team: team.name });
    setStage('sent');
  };

  /* ── Rail ── */
  const railRules: AgentRule[] = [
    { tag: 'Always', text: approver ? 'Nothing is sent until you choose Send for approval' : 'Nothing is sent until you choose Send request' },
    { tag: 'KAI first', tone: 'ai', text: `KAI checks ${T?.checked ?? 'university policies and your records'} before anything reaches a team` },
    approver
      ? { tag: 'Approval', tone: 'warning', text: `${topic?.label} needs ${approver}’s approval. It goes to them, not a team` }
      : { tag: 'Approval', tone: 'warning', text: 'Leave, night-outs and policy exceptions go to an approver instead of a team' },
    { tag: 'Shared', tone: 'neutral', text: 'What KAI tried and its sources go with the request, so nobody asks you again' },
  ];
  const rail = {
    source: 'Your request history, university policies and the team rota · updated today',
    tiles: [
      { value: open.length, label: 'Your open requests' },
      { value: waiting.length, label: 'Waiting on you' },
      { value: T ? slaShort(team.sla) : 'Not yet', label: T ? `Typical reply · ${team.name}` : 'Typical reply · pick a type first' },
      { value: cases.filter((c) => c.res?.state === 'kai').length, label: 'Closed by KAI so far' },
    ],
    scope: [
      { label: 'Case type', value: T?.label },
      { label: 'Topic', value: topic?.label ?? (T && STEP_OF[stage] > 0 ? 'Something else' : undefined) },
      { label: approver ? 'Approver' : 'Goes to', value: T ? (approver ?? team.name) : undefined },
      ...(topic?.schedule ? [{ label: topic.schedule.field, value: when || undefined }] : []),
      ...(T?.course ? [{ label: 'Course', value: course || (STEP_OF[stage] >= 3 || log.some((x) => x.k === 'me' && x.text === 'Not about one course') ? 'Not about one course' : undefined) }] : []),
    ],
    rules: railRules,
    children: <PeopleBlock teams={ho.peopleTeams(ho.active ? ho.teamId : teamId)} today={cfg.TODAY} onUrgent={() => urgentHelp()} />,
    footnote: stage === 'sent' ? 'Sent. The team or approver replies in your request history.' : 'KAI drafts the request. You decide whether it goes.',
  };

  const live = started && !pace.thinking;
  const lastQ = qIndex(log);
  const composer =
    ho.active && ho.composer !== undefined
      ? ho.composer
      : stage === 'handover'
        ? false
        : stage === 'sent' || stage === 'closed' || stage === 'checking'
          ? false
          : {
              placeholder:
                stage === 'about'
                  ? 'Type what you need, e.g. “the fan in my room isn’t working” or “apply for leave on Friday”'
                  : stage === 'topic'
                    ? 'Or describe it in your own words'
                    : stage === 'solved'
                      ? 'Or tell me what’s still wrong'
                      : stage === 'when'
                        ? 'Or type a day and time'
                        : stage === 'course'
                          ? 'Or type the course code'
                          : stage === 'details'
                            ? 'What happened, and what do you need?'
                            : stage === 'files'
                              ? 'Type “done” when you’ve attached everything'
                              : 'Add anything else to the details',
              onSend: onType,
              disabled: !live,
            };

  /* ── Conversation ── */
  const shortcutOptions = cfg.SHORTCUTS.map((sc) => ({ value: `${sc.type}|${sc.topic}`, label: sc.topic, hint: sc.note }));
  const intro = (
    <KaiMsg>
      <p className="body-md text-primary">Before you raise anything, here’s what I can see:</p>
      <KaiBullets
        items={[
          <>
            <b>Your requests:</b> {open.length} open
            {open.length
              ? ` (${open
                  .slice(0, 3)
                  .map((c) => c.id)
                  .join(', ')}${open.length > 3 ? '…' : ''})`
              : ''}{' '}
            · {waiting.length} waiting on you
          </>,
          from ? (
            <>
              <b>Where you came from:</b> {pageName(from)}
            </>
          ) : (
            <>
              <b>Where you came from:</b> {cfg.crumb}
            </>
          ),
          <>
            <b>What I check first:</b> university policies, your records and the help pages. If that answers it, nothing needs to go to a team.
          </>,
        ]}
      />
      <p className="body-md text-primary">
        <b>What’s it about?</b> Describe it, or pick a case type or a popular request.
      </p>
      {stage === 'about' && live && log.length === 0 && (
        <>
          <RequestSearch
            types={cfg.TYPES}
            autoFocus
            placeholder="Describe it or search, e.g. “fan in my room”, “course”, “leave”"
            onPick={(t, tp) => (tp ? pickTopic(t, cfg.TYPES[t].topics.find((x) => x.label === tp) ?? null, `${cfg.TYPES[t].label} · ${tp}`) : pickType(t))}
            onSubmit={describe}
          />
          <p className="caption-overline text-tertiary">Popular</p>
          <AnswerChips
            label="Popular requests"
            options={shortcutOptions}
            onPick={([v]) => {
              const [t, tp] = v.split('|');
              pickTopic(t, cfg.TYPES[t].topics.find((x) => x.label === tp) ?? null, tp);
            }}
          />
          {cfg.GROUPS.map((g) => (
            <div key={g.label} className={s.group}>
              <p className="caption-overline text-tertiary">{g.label}</p>
              <AnswerChips label={g.label} options={g.types.map((t) => ({ value: t, label: cfg.TYPES[t].label }))} onPick={([t]) => pickType(t)} />
            </div>
          ))}
        </>
      )}
    </KaiMsg>
  );

  const sourcesRow = (src?: string[]) =>
    src?.length ? (
      <div className={s.sources}>
        <span className={cx('body-xs text-secondary', s.srcLabel)}>Sources</span>
        {src.map((x) => (
          <span key={x} className="label-sm">
            {x}
          </span>
        ))}
      </div>
    ) : null;

  const question = (st: Stage, i: number): ReactNode => {
    const isLive = live && i === lastQ && stage === st;
    switch (st) {
      case 'topic':
        return (
          <KaiMsg>
            <div className={s.qHead}>
              <span className={s.typeChip}>
                <Icon name={T?.icon ?? 'support'} size={14} />
                {T?.label}
              </span>
              <p className={`body-md text-primary ${s.question}`}>Which of these is closest?</p>
            </div>
            {isLive && T && (
              <AnswerChips
                label="Topic"
                layout="list"
                options={[
                  ...T.topics.map((tp) => {
                    const tm = cfg.TEAMS[tp.team ?? T.team]?.name ?? 'the right team';
                    const appr = cfg.APPROVERS[tp.label] ?? (tp.raise ? cfg.APPROVERS[tp.raise] : undefined);
                    return tp.answer
                      ? { value: tp.label, label: tp.label, icon: 'sparkles' as IconName, hint: 'KAI answers from policy and your records first', badge: 'Instant answer' }
                      : tp.schedule
                        ? { value: tp.label, label: tp.label, icon: 'calendar' as IconName, hint: `KAI suggests a time, then it goes to ${appr ?? tm}` }
                        : { value: tp.label, label: tp.label, icon: (appr ? 'user' : 'support') as IconName, hint: appr ? `Needs approval from ${appr}` : `Goes to ${tm}` };
                  }),
                  { value: '§other', label: 'Something else', icon: 'edit' as IconName, hint: 'Describe it in your own words' },
                ]}
                onPick={([v]) => pickTopic(type!, T.topics.find((x) => x.label === v) ?? null, v === '§other' ? 'Something else' : v)}
              />
            )}
          </KaiMsg>
        );
      case 'when':
        return topic?.schedule ? (
          <KaiMsg>
            <p className={`body-md text-primary ${s.question}`}>{topic.schedule.ask}</p>
            <SlotPicker
              label={topic.schedule.field}
              slots={topic.schedule.slots}
              picked={isLive ? undefined : when || undefined}
              disabled={!isLive}
              source={`Suggested from ${topic.schedule.source}`}
              onPick={(sl) => answerWhen(sl.label)}
              onPickDate={isLive ? (_, label) => answerWhen(label) : undefined}
            />
          </KaiMsg>
        ) : null;
      case 'course':
        return (
          <KaiMsg>
            <p className={`body-md text-primary ${s.question}`}>Is this about one of your courses?</p>
            <p className="body-sm text-secondary">It helps the {team.name} find the right person.</p>
            {isLive && <AnswerChips label="Course" options={[...cfg.COURSES.map((c) => ({ value: c, label: c })), { value: '', label: 'Not about one course' }]} onPick={([v]) => answerCourse(v)} />}
          </KaiMsg>
        );
      case 'details':
        return (
          <KaiMsg>
            <p className={`body-md text-primary ${s.question}`}>{topic?.hint ?? 'Tell me in a sentence or two what happened and what you need.'}</p>
            <p className="body-sm text-secondary">Type it below.</p>
            {isLive && (text || topic) && (
              <AnswerChips
                label="Details"
                options={[
                  text
                    ? { value: text, label: 'Use what you told me', hint: `“${text.length > 70 ? `${text.slice(0, 70)}…` : text}”` }
                    : { value: `${topic!.label}.`, label: `Just “${topic!.label}”`, hint: 'You can add more in the draft' },
                ]}
                onPick={([v]) => answerDetails(v)}
              />
            )}
          </KaiMsg>
        );
      case 'files': {
        const asked = topic?.answer?.match(/attach (the [^.,]+)/i)?.[1];
        const what = asked ?? (/medical|sick/i.test(topic?.label ?? '') ? 'your medical certificate' : 'a screenshot');
        return (
          <KaiMsg>
            <p className="body-md text-primary">
              <b>What should go with it?</b> I’ve ticked my check and its sources. Attach {what} if you have one.
            </p>
            {isLive && (
              <AnswerChips
                multi
                label="Attachments"
                value={files}
                onToggle={(v) => setFiles((f) => (f.includes(v) ? f.filter((x) => x !== v) : [...f, v]))}
                options={[
                  { value: KAI_FILE, label: 'KAI check and sources', hint: tried?.sources?.join(' · ') ?? `What I checked in ${T?.checked ?? 'your records'}`, kai: 'So nobody asks you the same things again' },
                  ...uploaded.map((f) => ({ value: f, label: f, hint: 'Your file' })),
                ]}
                doneLabel="Continue"
                onPick={answerFiles}
                extra={
                  <>
                    <label className={cx('label-sm', s.attach)}>
                      <Icon name="plus" size={14} />
                      Attach file
                      <input ref={fileInput} type="file" multiple className="visually-hidden" onChange={(e) => addFiles(Array.from(e.target.files ?? []).map((x) => x.name))} />
                    </label>
                    {!files.length && (
                      <Button size="sm" onClick={answerFiles}>
                        Nothing to attach
                      </Button>
                    )}
                  </>
                }
              />
            )}
          </KaiMsg>
        );
      }
      case 'preview':
        return (
          <KaiMsg>
            <p className="body-md text-primary">Here’s the draft. Check it and change anything, then {approver ? 'send it for approval' : 'send it'}. Nothing goes anywhere until you do.</p>
          </KaiMsg>
        );
      default:
        return null;
    }
  };

  const renderTurn = (t: Turn, i: number): ReactNode => {
    switch (t.k) {
      case 'me': {
        const q = t.q !== undefined ? log[t.q] : undefined;
        const canChange = live && stage !== 'sent' && stage !== 'closed' && t.q !== undefined && (t.q === -1 || (q?.k === 'q' && q.stage !== 'preview' && q.stage !== 'files'));
        return (
          <MeMsg onChange={canChange ? () => (t.q === -1 ? reset() : change(t.q!)) : undefined} changeLabel={t.q === -1 ? 'Start over' : 'Change this answer'}>
            {t.text}
          </MeMsg>
        );
      }
      case 'kai':
        return <KaiMsg tone="quiet">{t.text}</KaiMsg>;
      case 'q':
        return question(t.stage, i);
      case 'answer':
        return topic?.answer ? (
          <KaiMsg>
            <p className="body-md text-primary">{topic.answer}</p>
            {sourcesRow(topic.sources)}
            <p className="body-md text-primary">
              <b>Did this solve it?</b>
            </p>
            {stage === 'solved' && live && (
              <AnswerChips
                label="Did this solve it?"
                options={[
                  { value: 'yes', label: 'Yes, close', hint: 'Saved in your history, closed by KAI' },
                  { value: 'no', label: topic.raise ? `No, ${lower(topic.raise)}` : 'No, raise a request', hint: approver ? `Goes to ${approver}` : `Goes to the ${team.name}` },
                ]}
                onPick={([v]) => (v === 'yes' ? closeByKai() : notSolved())}
              />
            )}
            {stage === 'solved' && live && (
              <p className="body-sm text-secondary">
                Prefer a person?{' '}
                <button type="button" className={cx('label-sm', s.linkBtn, s.talkLink)} onClick={() => talkToPerson()}>
                  Talk to a person
                </button>
              </p>
            )}
          </KaiMsg>
        ) : null;
      case 'tried':
        return (
          <KaiMsg>
            <p className="body-md text-primary">
              I checked {T?.checked} and couldn’t resolve it from there, so this needs {approver ? approver : `the ${team.name}`}. They usually reply {team.sla}.
            </p>
            <p className="body-sm text-secondary">
              I’ll ask a few things so they have everything the first time.{' '}
              {live && !ho.active && stage !== 'sent' && stage !== 'handover' && (
                <>
                  Or{' '}
                  <button
                    type="button"
                    className={cx('label-sm', s.linkBtn, s.talkLink)}
                    onClick={() => talkToPerson('I couldn’t sort this from policies and records, so a person is the quickest way. I’ll pass on what I checked.')}
                  >
                    talk to a person now
                  </button>
                  .
                </>
              )}
            </p>
          </KaiMsg>
        );
      case 'ho':
        return ho.render(t.s);
    }
  };

  const conversation = (
    <AgentThread>
      {started &&
        (escCase ? (
          <KaiMsg>
            <p className="body-md text-primary">
              You’re following up on <b>{escCase.id}</b> · {escCase.title}.
            </p>
          </KaiMsg>
        ) : (
          intro
        ))}
      {log.map((t, i) => (
        <Fragment key={i}>{renderTurn(t, i)}</Fragment>
      ))}
      {ho.tail}
      {pace.thinking && <KaiThinking label={stage === 'checking' ? `Checking ${T?.checked ?? 'policies and your records'}…` : started ? 'KAI is thinking…' : 'Looking at your requests…'} />}
    </AgentThread>
  );

  /* ── Draft preview ── */
  const preview = stage === 'preview' && !pace.thinking && (
    <AgentResult title={approver ? `Approval request to ${approver}` : `Request to the ${team.name}`} meta={`${T?.label}${topic ? ` · ${topic.label}` : ''} · drafted by KAI`}>
      <div className={s.form}>
        <label className={s.field}>
          <span className="label-md text-primary">Subject</span>
          <input className="body-sm" value={subject} onChange={(e) => setSubject(e.target.value)} aria-invalid={err.subject || undefined} />
          {err.subject && <span className="body-xs text-danger">Add a subject.</span>}
        </label>
        <label className={s.field}>
          <span className="label-md text-primary">Details</span>
          <textarea className="body-sm" rows={3} value={details} onChange={(e) => setDetails(e.target.value)} aria-invalid={err.details || undefined} placeholder="What happened, and what do you need?" />
          {err.details && <span className="body-xs text-danger">Add what you need.</span>}
        </label>
        {topic?.schedule && (
          <div className={s.field}>
            <span className="label-md text-primary">{topic.schedule.field}</span>
            <span className="body-sm text-primary">{when || 'Not chosen'}</span>
          </div>
        )}
        {T?.course && (
          <label className={s.field}>
            <span className="label-md text-primary">Course</span>
            <select className="body-sm" value={course} onChange={(e) => setCourse(e.target.value)}>
              <option value="">Not about one course</option>
              {cfg.COURSES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
        )}
        <div className={s.field}>
          <span className="label-md text-primary">Attachments</span>
          <div className={s.files}>
            {files.map((f, i) => (
              <span key={f + i} className={cx('label-sm', s.file)}>
                <Icon name={f === KAI_FILE ? 'sparkles' : 'file'} size={14} />
                {f}
                <button type="button" aria-label={`Remove ${f}`} onClick={() => setFiles(files.filter((_, j) => j !== i))}>
                  <Icon name="close" size={12} />
                </button>
              </span>
            ))}
            <label className={cx('label-sm', s.attach)}>
              <Icon name="plus" size={14} />
              Attach file
              <input type="file" multiple className="visually-hidden" onChange={(e) => addFiles(Array.from(e.target.files ?? []).map((f) => f.name))} />
            </label>
          </div>
        </div>
        {tried && (
          <div className={cx(s.field, s.tried)}>
            <span className="label-md text-ai">
              <Icon name="sparkles" size={14} /> KAI tried first
            </span>
            <span className="body-sm text-primary">{tried.text}</span>
            {sourcesRow(tried.sources)}
          </div>
        )}
        <div className={s.route}>
          {approver ? (
            <>
              <span className={s.tile}>
                <Icon name="user" size={16} />
              </span>
              <span className={s.grow}>
                <span className="label-md text-primary">Needs approval from {approver}</span>
                {impact ? <span className="body-xs text-secondary">{impact}</span> : <span className="body-xs text-secondary">You’ll get a notification when they decide.</span>}
              </span>
            </>
          ) : (
            <>
              <Avatar initials={team.initials} size="sm" />
              <span className={s.grow}>
                <span className="label-md text-primary">Goes to the {team.name}</span>
                <span className="body-xs text-secondary">
                  {team.person} picks it up · usually replies {team.sla}
                </span>
              </span>
            </>
          )}
        </div>
      </div>
    </AgentResult>
  );

  let main: ReactNode;
  let footer: ReactNode;
  if (stage === 'sent' && sent) {
    main = (
      <AgentSuccess
        title={sent.approver ? `Sent to ${sent.approver} for approval` : `Sent to the ${sent.team}`}
        actions={
          <>
            <Button onClick={reset}>Raise another</Button>
            <Button variant="primary" onClick={() => navigate(`${cfg.base}/${sent.id}`)}>
              View request
            </Button>
          </>
        }
      >
        <p>
          {sent.id} · {subject.trim()}
          {when && !subject.includes(when) ? ` · ${when}` : ''}
        </p>
        <p>{sent.approver ? `Waiting for ${sent.approver}’s approval. You’ll get a notification when they decide.` : `They usually reply ${team.sla}. What KAI checked and its sources went with it.`}</p>
      </AgentSuccess>
    );
  } else if (stage === 'closed' && sent) {
    main = (
      <AgentSuccess
        title="Glad that solved it"
        actions={
          <>
            <Button onClick={reset}>Something else</Button>
            <Button variant="primary" onClick={() => navigate(from ?? cfg.base)}>
              {from ? 'Back to where you were' : 'Request history'}
            </Button>
          </>
        }
      >
        <p>Saved as {sent.id} in your request history, closed by KAI, so you can find the answer later. Nothing was sent to a team.</p>
      </AgentSuccess>
    );
  } else {
    main = (
      <>
        {conversation}
        {preview}
      </>
    );
    if (ho.active && ho.footer) footer = ho.footer;
    else if (stage === 'preview' && !pace.thinking) {
      footer = (
        <>
          <p className="body-xs text-secondary">{approver ? 'Nothing is sent until you send it. KAI can’t approve.' : 'Nothing is sent until you send it.'}</p>
          <span className={s.grow} />
          <Button onClick={reset}>Discard</Button>
          <Button variant="primary" icon="send" onClick={submit}>
            {approver ? 'Send for approval' : 'Send request'}
          </Button>
        </>
      );
    }
  }

  return (
    <AgentWorkspace
      variant="page"
      title="Raise a request"
      context={`KAI checks first · ${T ? `${T.label}${topic ? ` · ${topic.label}` : ''}` : 'Policies, your records and help pages'}`}
      icon="support"
      onExit={() => navigate(from ?? cfg.base)}
      exitLabel={from ? 'Back' : 'Close'}
      exitHint={stage === 'sent' || stage === 'closed' ? undefined : 'Nothing has been sent'}
      steps={STEPS}
      current={STEP_OF[stage]}
      badge={stage === 'preview' ? <Badge tone="ai">Ready for your OK</Badge> : undefined}
      autosave={ho.status ?? (stage === 'sent' ? `${sent?.id} sent` : stage === 'closed' ? 'Closed by KAI' : false)}
      headerExtra={
        stage !== 'sent' && stage !== 'closed' ? (
          <span className={hs.headActions}>
            {!ho.active && (
              <Button size="sm" icon="user" onClick={() => talkToPerson()}>
                Talk to a person
              </Button>
            )}
            {ho.mode !== 'urgent' && (
              <Button size="sm" icon="alert" className={hs.urgentBtn} onClick={() => urgentHelp()}>
                Urgent · get help now
              </Button>
            )}
          </span>
        ) : undefined
      }
      rail={rail}
      railLabel="Data KAI is using"
      composer={composer}
      footer={footer}
      scrollKey={stage === 'sent' || stage === 'closed' ? undefined : `${log.length}-${stage}-${pace.thinking}-${started}-${ho.scrollKey}`}
    >
      {main}
    </AgentWorkspace>
  );
}
