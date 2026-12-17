import { useCallback, useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowExpand01Icon, ArrowShrink01Icon } from '@hugeicons/core-free-icons';
import { Button } from '@/components/Button';
import { Icon, type IconName } from '@/components/Icon';
import { IconButton } from '@/components/primitives';
import { studentCourses } from '@/data/student/courses.sample';
import { CourseTutor } from '@/screens/student/learn/CourseTutor';
import { useKai } from './KaiContext';
import { launcherDefaultFor } from './launcherPrompts';
import { suggestedFor } from './askKai/suggestedQuestions';
import { suggestedAnswerFor } from './askKai/suggestedAnswers';
import { OpeningState, openingQuestions } from './askKai/OpeningState';
import { AnswerView, BlockedView, ThinkingView, type DraftState } from './askKai/AnswerView';
import { replyFor as facultyReplyFor, slashCommands as facultySlash, type KaiReply } from './askKai/answers.sample';
import { studentReplyFor, studentSlashCommands } from './askKai/studentAnswers.sample';
import { GREETING_NAME, quickQuestionsFor, refAnswerFor, scopeLineFor, type RefAnswer } from './askKai/refAnswers.sample';
import { isStudentPath } from './studentNav';
import { isAdminPath } from './adminNav';
import { adminReplyFor, adminSlashCommands } from './askKai/adminAnswers.sample';
import { StudentKaiWindow } from './askKai/student/StudentKaiWindow';
import { kaiActionsFor } from './kaiActions';
import { raiseBus, raiseTypeFor } from './raiseBus';
import { clarifyFor, type Clarify } from './askKai/clarify';
import { agentReplyFor, askContextFor, type AgentReply, type AskContext } from './askKai/agent';
import { moduleAnswerFor, moduleFallback, moduleInsights, moduleReads, moduleStarters } from './askKai/moduleAnswers.sample';
import { AgentView, type AgentState } from './askKai/AgentViews';
import { KaiStatusBanner, useKaiPause } from './askKai/KaiStatusBanner';
import { useVisibleBox } from './askKai/useVisibleBox';
import { flowFor, withFrom } from './askKai/handoff';
import { notify } from './topbar/notifyBus';
import { featureOn, logKaiAction, logStudentUse, useKaiStatus } from './askKai/kaiStatus';
import { AskHandover, askHandoverKind } from '@/screens/shared/handover/AskHandover';
import s from './askKai/AskKai.module.css';
import { MicButton } from '@/components/kai/MicButton';
import { AttachButton, withAttachments, type Attachment } from '@/components/kai/AttachButton';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

type Turn = {
  id: number;
  question: string;
  status: 'thinking' | 'done' | 'clarify';
  /** Vague question: KAI asks one quick thing first (see clarify.ts) */
  clarify?: Clarify;
  picked?: string;
  /** Index of the thinking step shown */
  step: number;
  drafts: DraftState;
  /** Action preview, plan, draft reply or guardrail reply (agent.ts) */
  agent?: AgentReply;
  agentState?: AgentState;
  /** Reference-style answer: one paragraph, Source line, follow-up chips (refAnswers.sample.ts) */
  ref?: RefAnswer;
  /** Where it was asked (Chat history shows where a chat happened) */
  where?: string;
  course?: string;
};

/** A conversation in Chat history. Kept in this browser, per portal. */
type Chat = { id: string; title: string; where: string; course?: string; at: number; turns: Turn[] };
type Role = 'faculty' | 'student' | 'admin';
type Store = { chats: Chat[]; cur: string | null };

const CHATS_KEY = 'vedhra.askKai.chats.v1';
const VIEW_KEY = 'vedhra.askKai.view';
const MAX_CHATS = 30;

let seq = 0;
const uid = () => Date.now() * 100 + (seq++ % 100);

function loadStores(): Record<Role, Store> {
  const empty = { faculty: { chats: [], cur: null }, student: { chats: [], cur: null }, admin: { chats: [], cur: null } };
  try {
    const raw = window.localStorage.getItem(CHATS_KEY);
    if (!raw) return empty;
    const p = JSON.parse(raw) as Partial<Record<Role, Store>>;
    const clean = (st?: Store): Store => ({
      chats: Array.isArray(st?.chats) ? st!.chats.map((c) => ({ ...c, turns: c.turns.map((t) => (t.status === 'thinking' ? { ...t, status: 'done' as const } : t)) })) : [],
      cur: st?.cur ?? null,
    });
    return { faculty: clean(p.faculty), student: clean(p.student), admin: clean(p.admin) };
  } catch {
    return empty;
  }
}

function loadFull() {
  try {
    return window.localStorage.getItem(VIEW_KEY) === 'full';
  } catch {
    return false;
  }
}

const DAY = 86_400_000;
function whenLabel(at: number) {
  const d = new Date(at);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (at >= today.getTime()) return 'Today';
  if (at >= today.getTime() - DAY) return 'Yesterday';
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}

/** What the student AI use log records: a type, never the question. */
function useType(t: Turn) {
  if (t.agent?.kind === 'plan') return 'Action plan';
  if (t.agent?.kind === 'preview') return t.agent.mode === 'draft' ? 'Draft' : 'Open a KAI tool';
  return 'Question';
}

/** Rich canned replies end in this when nothing matched; the reference "won't guess" reply is used instead. */
const isGeneral = (r: KaiReply) => r.kind === 'answer' && r.intro.startsWith('KAI didn’t find');

/** Student follow-up chips that open a Vedhra tool straight away (reference student akFu). */
function studentDirect(label: string, ctx: AskContext): string | null {
  if (/^practi[cs]e 5 questions with kai$/i.test(label)) return `/student/courses/${ctx.course?.id ?? 'cs-601'}?kai=quiz`;
  if (/^add assignment to my study plan$/i.test(label)) return '/student/study-plan?add=assign';
  if (/^add quiz prep to my study plan$/i.test(label)) return '/student/study-plan?add=avl';
  if (/^add a study goal$/i.test(label)) return '/student/study-plan?add=custom';
  return null;
}

/** Simulated thinking: each step shows this long; a one-step reply still thinks for MIN_THINK_MS. */
const STEP_MS = 700;
const MIN_THINK_MS = 1100;
const DRAFT_MS = 900;

/**
 * Ask KAI, both portals, following the reference KAI LMS “Ask KAI”.
 * - Floating chat by default (above the Ask KAI pill). Expand switches to the full chat view (a large right-anchored
 *   window, full screen on phones). The chosen view is remembered in this browser.
 * - Header: Ask KAI · Course tutor (students) · Chat history / Back to chat · New · Expand / Collapse · Close.
 * - Context chips (page, course) and the scope line; greeting with starter chips for the page; then the conversation:
 *   your questions on the right, KAI's answers on the left with “Source: …” and follow-up chips.
 * - Actions preview first (“Before I do this: …” Confirm / Edit first / Cancel); multi-step plans check permissions and
 *   log to the KAI activity log; drafts stay “Draft · not sent”; guardrail replies never guess or delete.
 *   Actions that belong to a Vedhra KAI agent flow hand off to that flow, pre-filled.
 * - First use: the AI policy dialog. Exam mode and KAI-unavailable pause the chat.
 */
export function AskKaiPanel() {
  /** Course tutor drawer (students), opened from the Ask KAI header or a follow-up chip. */
  const [tutor, setTutor] = useState<string | null>(null);
  const { pathname } = useLocation();
  useEffect(() => {
    if (!isStudentPath(pathname)) setTutor(null);
  }, [pathname]);
  const course = tutor ? studentCourses.find((c) => c.id === tutor) : undefined;
  return (
    <>
      <KaiStatusBanner />
      {isStudentPath(pathname) ? <StudentKaiWindow onTutor={setTutor} tutorOpen={!!course} /> : <AskKaiWindow onTutor={setTutor} tutorOpen={!!course} />}
      {course && (
        <div className={s.tutorHost}>
          <CourseTutor course={course} open onClose={() => setTutor(null)} />
        </div>
      )}
    </>
  );
}

function AskKaiWindow({ onTutor, tutorOpen }: { onTutor: (courseId: string) => void; tutorOpen: boolean }) {
  const { panelOpen, panelQuestion, panelPrefill, closePanel, launcher } = useKai();
  const { pathname } = useLocation();
  // Each portal answers from its own data (student answers never mention faculty work)
  const student = isStudentPath(pathname);
  const admin = isAdminPath(pathname);
  const role: Role = admin ? 'admin' : student ? 'student' : 'faculty';
  const replyFor = admin ? adminReplyFor : student ? studentReplyFor : facultyReplyFor;
  const slashCommands = admin ? adminSlashCommands : student ? studentSlashCommands : facultySlash;
  const navigate = useNavigate();
  const [text, setText] = useState('');
  const [files, setFiles] = useState<Attachment[]>([]);
  const [announce, setAnnounce] = useState('');
  /** Full chat view (true) or the floating chat (false, default). Remembered in this browser. */
  const [full, setFull] = useState(loadFull);
  const [view, setView] = useState<'chat' | 'history'>('chat');
  const panelRef = useRef<HTMLDivElement>(null);
  const convoRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const titleId = useId();
  const slashId = useId();
  const box = useVisibleBox();

  const ctx: AskContext = askContextFor(pathname);
  // Going to another page (sidebar, a link or an action in the chat) closes the chat so that page shows; it stays in Chat history
  // (only when the chat was already open before the page changed; opening KAI and moving page together keeps it open)
  const prevNav = useRef({ path: pathname, open: panelOpen });
  useEffect(() => {
    const was = prevNav.current;
    if (was.path !== pathname && was.open && panelOpen) closePanel();
    prevNav.current = { path: pathname, open: panelOpen };
  }, [pathname, panelOpen]); // eslint-disable-line react-hooks/exhaustive-deps
  const kaiStatus = useKaiStatus();
  const pause = useKaiPause();
  /** Faculty can turn Ask KAI off per course (AI settings → Where AI appears). */
  const courseOff = !student && ctx.course && !featureOn(kaiStatus, ctx.course.id, 'askKai') ? ctx.course : null;
  const paused = !!pause || !!courseOff;
  /** First use: the institution asks people to accept the AI policy before their first KAI request. */
  /** The first-use AI notice was removed: KAI answers straight away. */
  const needConsent = false;

  // KAI opens as the side chat over the page you are on (never takes you to a full page); Expand still offers the full view
  useEffect(() => {
    if (panelOpen) setFull(false);
  }, [panelOpen]);
  useEffect(() => {
    const on = panelOpen && full;
    if (on) document.body.setAttribute('data-ask-full', '');
    else document.body.removeAttribute('data-ask-full');
    return () => document.body.removeAttribute('data-ask-full');
  }, [panelOpen, full]);

  useEffect(() => {
    try {
      window.localStorage.setItem(VIEW_KEY, full ? 'full' : 'float');
    } catch {
      /* storage unavailable: lasts for this visit only */
    }
  }, [full]);

  /* ───── Chats (current + history), per portal, kept in this browser ───── */
  const [stores, setStores] = useState<Record<Role, Store>>(loadStores);
  useEffect(() => {
    try {
      window.localStorage.setItem(CHATS_KEY, JSON.stringify(stores));
    } catch {
      /* storage full or unavailable */
    }
  }, [stores]);
  const store = stores[role];
  const current = store.chats.find((c) => c.id === store.cur) ?? null;
  const turns = current?.turns ?? [];

  const setTurns = useCallback(
    (fn: (t: Turn[]) => Turn[]) =>
      setStores((all) => {
        const st = all[role];
        let chat = st.chats.find((c) => c.id === st.cur);
        if (!chat) chat = { id: String(uid()), title: 'New chat', where: '', at: Date.now(), turns: [] };
        const next = fn(chat.turns);
        const last = next[next.length - 1];
        const updated: Chat = {
          ...chat,
          turns: next,
          title: next[0] ? next[0].question.slice(0, 56) : 'New chat',
          where: last?.where ?? chat.where,
          course: last ? last.course : chat.course,
          at: next.length !== chat.turns.length ? Date.now() : chat.at,
        };
        const others = st.chats.filter((c) => c.id !== updated.id);
        return { ...all, [role]: { chats: (next.length !== chat.turns.length ? [updated, ...others] : st.chats.map((c) => (c.id === updated.id ? updated : c))).slice(0, MAX_CHATS), cur: updated.id } };
      }),
    [role],
  );

  const newChat = () => {
    setStores((all) => ({ ...all, [role]: { chats: all[role].chats.filter((c) => c.turns.length), cur: null } }));
    setView('chat');
    setText('');
    requestAnimationFrame(() => inputRef.current?.focus());
  };
  const openChat = (c: Chat) => {
    setStores((all) => ({ ...all, [role]: { ...all[role], cur: c.id } }));
    setView('chat');
  };

  const makeTurn = (question: string): Turn => {
    // Every module has its own chat layer (moduleAnswers.sample.ts): this page's answers come first, then the
    // reference answers, then any other module's, then the canned answers, then this module's own fallback.
    if (admin) return { id: uid(), question, status: 'thinking', step: 0, drafts: {}, where: ctx.page };
    const suggestedRef = suggestedAnswerFor(question, ctx.student);
    const local = suggestedRef ?? moduleAnswerFor(question, ctx, 'page');
    let agent = suggestedRef ? undefined : (agentReplyFor(question, ctx) ?? undefined);
    // “Why did my quiz drop?” is a question about marks, not a request to delete something
    if (local && agent?.kind === 'refuse' && /^why\b/i.test(question.trim())) agent = undefined;
    // A plain question about this page (“Is my night-out approved?”) gets an answer, not an action
    if (local && agent && agent.kind !== 'refuse' && /^(is|are|when|what|which|how|who|where|am|do|does)\b/i.test(question.trim())) agent = undefined;
    let ref: RefAnswer | undefined;
    if (!agent) {
      ref = local ?? refAnswerFor(question, ctx, 'pre') ?? moduleAnswerFor(question, ctx, 'any') ?? undefined;
      if (!ref && isGeneral(replyFor(question))) ref = moduleFallback(question, ctx) ?? (student || ctx.course || ctx.page === 'Home' ? refAnswerFor(question, ctx, 'fallback') : undefined);
    }
    const t: Turn = { id: uid(), question, status: 'thinking', step: 0, drafts: {}, agent, agentState: agent ? { status: 'pending' } : undefined, ref, where: ctx.page, course: ctx.course?.code };
    if (student) logStudentUse(useType(t), ctx.course ? `${ctx.course.code} · ${ctx.page}` : ctx.page);
    return t;
  };
  const stepsOf = (t: Turn) => t.agent?.steps ?? t.ref?.steps ?? replyFor(t.question).steps;

  /* Opening with a question starts a fresh conversation about it (after the first-use policy, if it is needed). */
  useEffect(() => {
    if (panelOpen && panelQuestion && !paused && !needConsent) {
      setStores((all) => ({ ...all, [role]: { chats: all[role].chats.filter((c) => c.turns.length), cur: null } }));
      setView('chat');
      const c = admin ? null : clarifyFor(panelQuestion, student);
      const t = makeTurn(panelQuestion);
      setTurns(() => [c ? { ...t, status: 'clarify', clarify: c } : t]);
      setText('');
    }
  }, [panelOpen, panelQuestion, needConsent]);

  /* Pre-fill from a session or resource: “About “…”: ” for the person to finish. */
  useEffect(() => {
    if (!panelOpen || !panelPrefill) return;
    setView('chat');
    setText(panelPrefill.text);
    requestAnimationFrame(() => {
      const el = inputRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(el.value.length, el.value.length);
    });
  }, [panelPrefill]);

  /* Simulated thinking: walk through the reply's steps, then show it. */
  const thinking = turns.find((t) => t.status === 'thinking');
  useEffect(() => {
    if (!thinking) return;
    const steps = stepsOf(thinking);
    if (thinking.step === 0) setAnnounce('KAI is working on it');
    const last = thinking.step >= steps.length - 1;
    const delay = steps.length === 1 ? MIN_THINK_MS : STEP_MS;
    const id = thinking.id;
    const t = setTimeout(() => {
      setTurns((all) => all.map((x) => (x.id !== id ? x : last ? { ...x, status: 'done' } : { ...x, step: x.step + 1 })));
      if (last)
        setAnnounce(
          thinking.agent?.kind === 'plan'
            ? 'Plan ready. Nothing changes until you confirm.'
            : thinking.agent?.kind === 'preview'
              ? 'Action preview ready'
              : !thinking.ref && replyFor(thinking.question).kind === 'blocked'
                ? 'KAI can’t answer this one'
                : 'Answer ready',
        );
    }, delay);
    return () => clearTimeout(t);
  }, [thinking?.id, thinking?.step]);

  /* Keep the newest message in view. */
  const lastTurn = turns[turns.length - 1];
  useEffect(() => {
    const box = convoRef.current;
    if (!box || !lastTurn) return;
    requestAnimationFrame(() => box.scrollTo?.({ top: box.scrollHeight, behavior: 'smooth' }));
  }, [lastTurn?.id, lastTurn?.status, lastTurn?.agentState?.status, view, current?.id]);

  /* Esc closes. The full view traps focus (it covers the page); focus returns to the opener. */
  useEffect(() => {
    if (!panelOpen) return;
    const prev = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;
    requestAnimationFrame(() => inputRef.current?.focus());
    const focusables = () => (panel ? [...panel.querySelectorAll<HTMLElement>('button, [href], input, textarea, select, [tabindex]:not([tabindex="-1"])')].filter((el) => !el.hasAttribute('disabled')) : []);
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (tutorOpen || document.body.dataset.overlay !== undefined) return; // the tutor or a dialog handles its own keys
      if (e.key === 'Escape') {
        if (inputRef.current === document.activeElement && inputRef.current?.value.startsWith('/')) return; // clears the slash menu first
        e.preventDefault();
        closePanel();
      }
      if (e.key === 'Tab' && full) {
        const els = focusables();
        if (!els.length) return;
        const first = els[0];
        const last = els[els.length - 1];
        if (!panel?.contains(document.activeElement)) {
          e.preventDefault();
          first.focus();
        } else if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      prev?.focus?.();
    };
  }, [panelOpen, closePanel, full, tutorOpen]);

  const busy = !!thinking;

  const send = (question: string) => {
    let q = question.trim();
    if (!q || busy || paused || needConsent) return;
    if (q.startsWith('/')) {
      const match = slashCommands.find((c) => c.command.startsWith(q.split(' ')[0].toLowerCase()));
      if (match) q = match.label;
    }
    setView('chat');
    const c = admin ? null : clarifyFor(q, student);
    const turn = makeTurn(q);
    setTurns((all) => [...all.map((t) => (t.status === 'clarify' && !t.picked ? { ...t, picked: 'typed' } : t)), c ? { ...turn, status: 'clarify', clarify: c } : turn]);
    setText('');
  };

  const setAgentState = (id: number, next: AgentState) => setTurns((all) => all.map((t) => (t.id === id ? { ...t, agentState: next } : t)));

  /** The person confirmed a plan or preview: run it (sample), log it, and end on a clear done state. */
  const confirmAgent = (t: Turn, steps: string[], via?: 'edit') => {
    const a = t.agent;
    if (!a) return;
    if (a.kind === 'plan') {
      setAgentState(t.id, { status: 'done', edited: steps });
      if (student) logStudentUse('Action plan confirmed', ctx.page);
      else steps.forEach((st, i) => logKaiAction(`Ask KAI plan · ${st}`, `${a.plan[i]?.tool ?? 'Course'}${a.plan[i]?.target ? ` · ${a.plan[i].target}` : ''}`, a.logWhere));
      setAnnounce(`Done. ${steps.length} ${steps.length === 1 ? 'step' : 'steps'} completed.`);
      // What KAI finished also lands in the bell
      notify(role === 'student' ? 'student' : 'faculty', {
        icon: 'check',
        title: `Done · ${steps.length} ${steps.length === 1 ? 'step' : 'steps'} by KAI`,
        meta: `${steps[0]}${steps.length > 1 ? ` and ${steps.length - 1} more` : ''} · ${ctx.course?.code ?? ctx.page}`,
        to: pathname,
      });
      return;
    }
    if (a.kind === 'preview') {
      setAgentState(t.id, { ...t.agentState, status: 'done', via });
      if (student) logStudentUse(a.logWhat, a.logWhere);
      else logKaiAction(a.logWhat, a.mode === 'draft' ? 'Ask KAI · draft only, not sent' : 'Ask KAI · action preview', a.logWhere);
      if (a.mode !== 'navigate')
        notify(role === 'student' ? 'student' : 'faculty', {
          icon: a.mode === 'draft' ? 'edit' : 'check',
          title: `${a.mode === 'draft' ? 'Draft ready' : 'Done'} · ${a.logWhat}`,
          meta: `${a.mode === 'draft' ? 'Not sent yet · ' : ''}${a.logWhere}`,
          to: pathname,
        });
      if (a.mode === 'navigate' && a.to) {
        closePanel();
        navigate(withFrom(a.to, pathname));
      } else setAnnounce('Draft ready. Nothing has been sent.');
    }
  };

  /** An action that belongs to a KAI agent flow: hand the work to that flow instead of answering inline. */
  const handoff = (to: string) => {
    const flow = flowFor(to) ?? 'a KAI flow';
    if (student) logStudentUse('Open a KAI tool', ctx.course ? `${ctx.course.code} · ${ctx.page}` : ctx.page);
    else logKaiAction(`Ask KAI · handed off to ${flow}`, 'Ask KAI · nothing created until you confirm in the flow', ctx.course?.code ?? ctx.page);
    closePanel();
    navigate(withFrom(to, pathname));
  };

  const openTutor = () => onTutor(ctx.course?.id ?? 'cs-601');

  /** Follow-up and starter chips: open the Course tutor, open a student tool, or ask (actions preview first). */
  const followUp = (label: string) => {
    if (/^open course tutor$/i.test(label)) return openTutor();
    const direct = student ? studentDirect(label, ctx) : null;
    if (direct) return handoff(direct);
    send(label);
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim() && !files.length) return;
    send(withAttachments(text, files));
    setFiles([]);
  };

  const draft = (id: number, actionIndex: number) => {
    setTurns((all) => all.map((t) => (t.id === id ? { ...t, drafts: { ...t.drafts, [actionIndex]: 'working' } } : t)));
    setAnnounce('KAI is drafting');
    setTimeout(() => {
      setTurns((all) => all.map((t) => (t.id === id ? { ...t, drafts: { ...t.drafts, [actionIndex]: 'done' } } : t)));
      setAnnounce('Drafts ready for your review. Nothing has been sent.');
    }, DRAFT_MS);
  };

  const slashOpen = text.startsWith('/');
  const slashMatches = slashOpen ? slashCommands.filter((c) => text === '/' || c.command.startsWith(text.split(' ')[0].toLowerCase())) : [];

  const onInputKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (slashOpen && e.key === 'Escape') {
      e.preventDefault();
      setText('');
    }
    if (slashOpen && e.key === 'Enter' && slashMatches.length) {
      e.preventDefault();
      send(slashMatches[0].label);
    }
  };

  if (!panelOpen) return null;

  // Starter chips: the reference starters, then this page's own two prompts
  const cfg = launcher ?? launcherDefaultFor(pathname);
  // Faculty: what KAI noticed on this page, shown first when the chat opens
  const noticed = moduleInsights(ctx);
  // Page-specific suggested questions (exactly four), then the general questions behind a disclosure
  const quick = quickQuestionsFor(ctx);
  const { suggested, more: moreQuick } = openingQuestions(suggestedFor(ctx.student, pathname), [...(launcher ? cfg.suggestions : []), ...moduleStarters(ctx)], quick);
  // KAI tools for this page: guided builders (hand-offs), the page's own action, then Raise a request
  const builders = kaiActionsFor(pathname);
  const tools: { key: string; label: string; icon: IconName; run: () => void }[] = [
    ...builders.map((a) => ({ key: a.id, label: a.label, icon: a.icon, run: () => handoff(a.to) })),
    ...(cfg.onOpen && cfg.openLabel
      ? [
          {
            key: 'page',
            label: cfg.openLabel,
            icon: 'calendar' as IconName,
            run: () => {
              closePanel();
              cfg.onOpen!();
            },
          },
        ]
      : []),
    {
      key: 'raise',
      label: 'Raise a request',
      icon: 'support',
      run: () => {
        closePanel();
        raiseBus.open(raiseTypeFor(pathname) ?? undefined);
      },
    },
  ];
  const history = store.chats.filter((c) => c.turns.length);
  const name = student ? GREETING_NAME.student : GREETING_NAME.faculty;

  return (
    <div className={s.scrim} style={box ? { inset: 'auto', ...box } : undefined}>
      <div ref={panelRef} className={cx(s.panel, full && s.panelFull)} role="dialog" aria-modal={full || undefined} aria-labelledby={titleId} data-view={full ? 'full' : 'float'}>
        <header className={s.header}>
          <span className={s.mark} aria-hidden="true">
            <Icon name="sparkles" size={14} />
          </span>
          <h2 id={titleId} className={cx('heading-sm text-primary', s.title)}>
            Ask KAI
          </h2>
          <div className={s.headerButtons}>
            {student && (
              <button type="button" className={cx('label-sm', s.headBtn)} aria-pressed={tutorOpen} onClick={openTutor}>
                Course tutor
              </button>
            )}
            <button type="button" className={cx('label-sm', s.headBtn, s.headBtnIcon)} aria-pressed={view === 'history'} onClick={() => setView((v) => (v === 'history' ? 'chat' : 'history'))}>
              <Icon name={view === 'history' ? 'chevron-left' : 'clock'} size={14} />
              {view === 'history' ? 'Back to chat' : `Chat history${history.length ? ` · ${history.length}` : ''}`}
            </button>
            <button type="button" className={cx('label-sm', s.headBtn, s.headBtnIcon)} onClick={newChat} disabled={busy} title={busy ? 'Wait for the current answer' : undefined}>
              <Icon name="plus" size={14} />
              New chat
            </button>
            <IconButton
              icon={full ? ArrowShrink01Icon : ArrowExpand01Icon}
              iconSize={16}
              className={s.headIcon}
              aria-label={full ? 'Collapse to the floating chat' : 'Expand to the full chat view'}
              aria-pressed={full}
              title={full ? 'Collapse' : 'Expand'}
              onClick={() => {
                setFull((f) => !f);
                requestAnimationFrame(() => inputRef.current?.focus());
              }}
            />
            <IconButton icon="close" iconSize={16} className={s.headIcon} aria-label="Close Ask KAI" onClick={closePanel} />
          </div>
        </header>

        <div className={s.context} aria-label="What KAI is using">
          <span className={cx('label-sm', s.ctxChip)}>{ctx.page}</span>
          {ctx.course && <span className={cx('label-sm', s.ctxChip, s.ctxChipPlain)}>{ctx.course.code}</span>}
          <p className="body-xs text-secondary">
            {admin
              ? 'Uses the daily brief, help desk and intelligence data for your scope.'
              : !ctx.course && moduleReads(ctx)
                ? `${(moduleReads(ctx) as string).replace(/^uses/, 'Uses')}. ${student ? 'Only your own records.' : 'Actions need your confirmation.'}`
                : scopeLineFor(ctx)}
          </p>
        </div>

        <div className={s.chatBody}>
          <div className={s.chatMain}>
            <div ref={convoRef} className={s.conversation}>
              <p className="visually-hidden" role="status" aria-live="polite">
                {announce}
              </p>
              <div className={s.column}>
                {paused && (
                  <div className={cx(s.paused, pause?.kind === 'exam' && s.pausedExam)} role="status">
                    <p className="heading-sm">{pause ? pause.title : `Ask KAI is off for ${courseOff?.code}`}</p>
                    <p className="body-sm">{pause ? pause.body : 'You turned Ask KAI off for this course in AI settings. Everything else in Vedhra keeps working.'}</p>
                    {!pause && (
                      <div>
                        <Button to="/settings/kai?tab=where" onClick={closePanel} className={s.compact} icon="settings">
                          Open AI settings
                        </Button>
                      </div>
                    )}
                  </div>
                )}

                {!paused && view === 'history' && (
                  <div className={s.history}>
                    {history.length ? (
                      <ul className={s.historyList} aria-label="Chat history">
                        {history.map((c) => (
                          <li key={c.id}>
                            <button type="button" className={s.historyItem} aria-current={c.id === store.cur || undefined} onClick={() => openChat(c)}>
                              <span className="label-md text-primary">{c.title}</span>
                              <span className="body-xs text-tertiary">
                                {c.where}
                                {c.course ? ` · ${c.course}` : ''} · {c.turns.length * 2} messages · {whenLabel(c.at)}
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className={cx('body-sm text-secondary', s.empty)}>No saved chats yet.</p>
                    )}
                  </div>
                )}

                {!paused && view === 'chat' && !turns.length && (
                  <>
                    <OpeningState name={name} page={ctx.page} courseCode={ctx.course?.code} insight={noticed[0]} suggested={suggested} more={moreQuick} onAsk={send} />
                    <div className={s.tools} role="group" aria-label="KAI tools for this page">
                      <p className="caption-overline text-tertiary">KAI tools here</p>
                      <div className={s.toolGrid}>
                        {tools.map((d) => (
                          <button key={d.key} type="button" className={cx('label-md', s.toolChip, d.key === 'raise' && s.toolRaise)} onClick={d.run}>
                            <span className={s.toolIcon} aria-hidden="true">
                              <Icon name={d.icon} size={16} />
                            </span>
                            <span className={s.toolLabel}>{d.label}</span>
                            <Icon name="chevron-right" size={14} className={s.toolGo} />
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {!paused &&
                  view === 'chat' &&
                  turns.map((t, i) => {
                    const reply = t.ref || t.agent ? null : replyFor(t.question);
                    // Talk to a person: asking for a human (or urgent words) gets the handover instead of an answer
                    const hand = t.status === 'done' && !admin ? askHandoverKind(t.question, reply?.kind === 'blocked') : null;
                    return (
                      <div key={t.id} className={s.turn} data-turn={t.id}>
                        <p className={cx('body-sm', s.me)}>{t.question}</p>
                        <div className={cx(s.kai, s.kaiReply)}>
                          {t.status === 'clarify' && t.clarify ? (
                            <div className={s.clarify}>
                              <p className="body-sm text-primary">{t.clarify.ask}</p>
                              <p className="body-xs text-tertiary">{t.clarify.why}</p>
                              <div className={s.clarifyOptions} role="group" aria-label={t.clarify.ask}>
                                {t.clarify.options.map((o) => (
                                  <button
                                    key={o.label}
                                    type="button"
                                    className={cx(s.clarifyOption, o.pick && s.clarifyPick, t.picked === o.label && s.clarifyPicked)}
                                    disabled={!!t.picked}
                                    onClick={() => {
                                      setTurns((all) => all.map((x) => (x.id === t.id ? { ...x, picked: o.label } : x)));
                                      if (o.to) {
                                        closePanel();
                                        navigate(o.to);
                                      } else if (o.q) {
                                        const next = makeTurn(o.q);
                                        setTurns((all) => [...all, next]);
                                      }
                                    }}
                                  >
                                    {o.pick && (
                                      <span className={cx('caption-overline', s.clarifyTag)}>
                                        <Icon name="sparkles" size={12} /> KAI’s pick
                                      </span>
                                    )}
                                    <span className="label-md">{o.label}</span>
                                    {o.hint && <span className="body-xs text-tertiary">{o.hint}</span>}
                                  </button>
                                ))}
                              </div>
                              {!t.picked && <p className="body-xs text-tertiary">Or just type it below.</p>}
                            </div>
                          ) : t.status === 'thinking' ? (
                            <ThinkingView step={stepsOf(t)[Math.min(t.step, stepsOf(t).length - 1)]} />
                          ) : hand === 'human' || hand === 'urgent' ? (
                            <AskHandover kind={hand} question={t.question} student={student} from={pathname} onGo={closePanel} />
                          ) : t.agent && t.agentState ? (
                            <AgentView reply={t.agent} state={t.agentState} onChange={(next) => setAgentState(t.id, next)} onConfirm={(steps, via) => confirmAgent(t, steps, via)} onNavigate={closePanel} />
                          ) : t.ref ? (
                            <div className={s.answer}>
                              <p className={cx('body-sm text-primary', s.preWrap)}>{t.ref.t}</p>
                              <p className={cx('body-xs text-tertiary', s.source)}>Source: {t.ref.src}</p>
                              {!!t.ref.fu?.length && (
                                <div className={s.chips}>
                                  {t.ref.fu.map((f) => (
                                    <button key={f} type="button" className={cx('label-sm', s.chip)} disabled={busy} onClick={() => followUp(f)}>
                                      {f}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          ) : reply?.kind === 'blocked' ? (
                            <BlockedView reply={reply} drafts={t.drafts} onDraft={(ai) => draft(t.id, ai)} onNavigate={closePanel} onHandoff={handoff} />
                          ) : reply ? (
                            <AnswerView answer={reply} latest={i === turns.length - 1} busy={busy} drafts={t.drafts} onDraft={(ai) => draft(t.id, ai)} onFollowUp={followUp} onNavigate={closePanel} onHandoff={handoff} />
                          ) : null}
                          {hand === 'support' && <AskHandover kind="support" question={t.question} student={student} from={pathname} onGo={closePanel} />}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>

            <form className={s.composer} onSubmit={onSubmit}>
              {slashOpen && (
                <div id={slashId} className={s.slashMenu} role="group" aria-label="Actions">
                  {slashMatches.length ? (
                    slashMatches.map((c) => (
                      <button key={c.command} type="button" className={s.slashItem} onClick={() => send(c.label)}>
                        <span className="label-md text-ai">{c.command}</span>
                        <span className="body-sm text-secondary">{c.label}</span>
                      </button>
                    ))
                  ) : (
                    <p className={cx('body-sm text-secondary', s.slashEmpty)}>No action matches. Press Esc to clear.</p>
                  )}
                </div>
              )}
              <div className={s.composerRow}>
                <span className={s.composerIcon} aria-hidden="true">
                  <Icon name="sparkles" size={16} />
                </span>
                <input
                  ref={inputRef}
                  className={cx('body-md', s.input)}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={onInputKey}
                  placeholder={paused ? 'Ask KAI is paused' : `Ask about this ${ctx.course ? 'course' : 'page'}…`}
                  disabled={paused}
                  aria-label="Message KAI"
                  aria-controls={slashOpen ? slashId : undefined}
                  autoComplete="off"
                />
                <AttachButton files={files} onChange={setFiles} disabled={paused} />
                <MicButton value={text} onChange={setText} disabled={paused} />
                <Button
                  type="submit"
                  variant="primary"
                  className={s.send}
                  icon={null}
                  disabled={paused}
                  aria-disabled={(!text.trim() && !files.length) || busy || undefined}
                  aria-label="Send"
                  title={paused ? 'Ask KAI is paused' : busy ? 'Wait for the current answer' : !text.trim() && !files.length ? 'Type a question or an instruction first' : undefined}
                >
                  <Icon name="send" size={16} />
                </Button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
