import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useBlocker, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { MicButton } from '@/components/kai/MicButton';
import { AttachButton, withAttachments, type Attachment } from '@/components/kai/AttachButton';
import { Icon } from '@/components/Icon';
import { BackLink, Dialog, Input, TextArea } from '@/components/controls';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { useKaiLauncher } from '@/layout/KaiContext';
import { PLAN_WISHES, SYLLABUS_READ_NOTES, type PlanOutcome, type PlanUnit } from '@/data/coursePlanKai.sample';
import type { Course } from '@/data/courses.sample';
import { CourseNotFound, findCourse } from '../workspace/CourseShell';
import { setPlan, usePlan } from '../workspace/CourseSessions.store';
import { guidesOf, removeGuide, saveGuide, setCourseKai, useCourseKai, type ConfirmedSyllabus, type GuideDraft } from './coursePlan.store';
import {
  STEP_KEYS,
  STEP_LABEL,
  cloneAnswers,
  courseCtx,
  datesOk,
  datesText,
  emptyAnswers,
  instructions,
  interpret,
  needed,
  newRows,
  nextStep,
  plannable,
  plural,
  rangeOf,
  requiredDone,
  rewriteRows,
  stamp,
  stepFilled,
  stepValue,
  totalNeeded,
  unitByNo,
  unitNames,
  unitOf,
  writePlan,
  type Answers,
  type CourseCtx,
  type StepKey,
  type UnitEdit,
  type Written,
} from './guideEngine';
import { TODAY, longDate, nowStamp, toSessionRows, type PlanDraft } from './planEngine';
import { PlanBuild } from './PlanBuild';
import { PlanReview } from './PlanReview';
import s from './planCourse.module.css';
import { Chip, DraftsMenu, LeaveModal, TypeText, cx, reduced } from '@/components/kai/guide/GuidePieces';

const unique = <T,>(l: T[]) => [...new Set(l)];
/** Adds a wish in the person's words to the notes, one sentence each. */
const addNote = (notes: string, t: string) => (notes ? `${notes.replace(/[.\s]*$/, '')}. ${t}` : t).slice(0, 1000);

/* ── Feed ── */
type CtlType = 'syllabus' | 'units' | 'check' | 'dates' | 'notes' | 'final' | 'drop' | 'reading' | 'sylfound' | 'nothing' | 'build' | 'ready' | 'added' | 'gotit';
type Ctl = { t: CtlType; items?: string[]; mode?: 'new' | 'none' };
type Item = { id: number; who: 'kai' | 'you' | 'thinking'; text: string; ctl?: Ctl; typed?: boolean; settled?: boolean };
/** Controls that stay visible after the conversation moves on */
const KEEP: CtlType[] = ['gotit', 'build', 'ready', 'added'];
type Phase = 'collect' | 'build' | 'review' | 'done';
type Cur = StepKey | 'final' | 'build' | 'review' | 'apply' | '';
type Found = { name: string; units: PlanUnit[]; outcomes: PlanOutcome[]; notes: string[]; share: boolean };

/**
 * Lesson planning with KAI. Route `/courses/:courseId/plan-course` (`?form=1` the form, `?draft=<id>` reopens an
 * unfinished plan). A guided chat, the same steps as the KAI LMS reference: 1 Syllabus · 2 Units · 3 Check · 4 Class
 * dates · 5 Wishes (optional) · 6 KAI writes it · 7 Review · 8 Add to course. KAI drafts only: nothing is added to the
 * course until the person approves it (and the HoD, when the course plan is HoD-approved).
 */
export function PlanCourse() {
  const course = findCourse(useParams().courseId);
  if (!course) return <CourseNotFound />;
  return <PlanPage key={course.id} course={course} />;
}

/** Keeps one guide per opened plan: a new `?draft=` from elsewhere starts it again; our own save does not. */
function PlanPage({ course }: { course: Course }) {
  const [params] = useSearchParams();
  const draftParam = params.get('draft');
  const own = useRef<string | null>(draftParam);
  const [inst, setInst] = useState({ k: 0, draft: draftParam });
  useEffect(() => {
    if (draftParam !== own.current) {
      own.current = draftParam;
      setInst((i) => ({ k: i.k + 1, draft: draftParam }));
    }
  }, [draftParam]);
  const onOwnDraft = useCallback((id: string) => {
    own.current = id;
  }, []);
  return <Guide key={inst.k} course={course} draftId={inst.draft} form={params.get('form') === '1'} onOwnDraft={onOwnDraft} />;
}

function Guide({ course, draftId: initialDraft, form, onOwnDraft }: { course: Course; draftId: string | null; form: boolean; onOwnDraft: (id: string) => void }) {
  usePageBreadcrumb(`Courses / ${course.code} / Lesson Planning / Plan Course with KAI`);
  useKaiLauncher({ context: `About lesson planning for ${course.code}`, suggestions: ['Which units still need sessions?', 'How many free classes are left this term?'], offset: 72 });
  const navigate = useNavigate();
  const sessions = usePlan(course.id);
  const kaiState = useCourseKai(course.id);
  const lessonPath = `/courses/${course.id}/lesson-planning`;
  const rm = reduced();

  const liveCtx = useMemo(
    () => courseCtx(course.id, course.code, course.title, sessions, kaiState.extraUnits, kaiState.syllabus),
    [course.id, course.code, course.title, sessions, kaiState.extraUnits, kaiState.syllabus],
  );
  const ctxRef = useRef<CourseCtx | null>(liveCtx);
  const [phase, setPhaseState] = useState<Phase>('collect');
  const phaseRef = useRef<Phase>('collect');
  const setPhase = (p: Phase) => {
    phaseRef.current = p;
    setPhaseState(p);
  };
  // While a plan is written and reviewed, the course as it was at "Create plan" stays the reference
  const [buildCtx, setBuildCtx] = useState<CourseCtx | null>(null);
  if (phase === 'collect' && liveCtx) ctxRef.current = liveCtx;
  const ctx = (phase !== 'collect' && buildCtx) || ctxRef.current;

  const [a, setA] = useState<Answers>(emptyAnswers);
  const aRef = useRef<Answers>(a);
  const [items, setItems] = useState<Item[]>([]);
  const idRef = useRef(0);
  const [current, setCurrent] = useState<Cur>('');
  const [dirty, setDirtyState] = useState(false);
  const dirtyRef = useRef(false);
  const setDirty = (v: boolean) => {
    dirtyRef.current = v;
    setDirtyState(v);
  };
  const [draftId, setDraftId] = useState<string | null>(initialDraft);
  const draftIdRef = useRef<string | null>(initialDraft);
  const [saved, setSaved] = useState('');
  const [written, setWritten] = useState<Written | null>(null);
  const [planD, setPlanDState] = useState<PlanDraft | null>(null);
  const planRef = useRef<PlanDraft | null>(null);
  const setPlanD = (p: PlanDraft | null) => {
    planRef.current = p;
    setPlanDState(p);
  };
  const [notes, setNotes] = useState<string[]>([]);
  const [barSaid, setBarSaid] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [found, setFound] = useState<Found | null>(null);
  const [numBox, setNumBox] = useState<{ id: number; value: string } | null>(null);
  const [text, setText] = useState('');
  const [files, setFiles] = useState<Attachment[]>([]);
  const feedRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLTextAreaElement>(null);
  const started = useRef(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (fn: () => void, ms: number) => timers.current.push(setTimeout(fn, rm ? Math.min(ms, 300) : ms));

  /* ── Answers ── */
  const upd = (fn: (x: Answers) => void, markDirty = true) => {
    const next = cloneAnswers(aRef.current);
    fn(next);
    aRef.current = next;
    setA(next);
    if (markDirty) {
      setDirty(true);
      setSaved('');
    }
  };

  /* ── Feed ── */
  const push = (it: Omit<Item, 'id'>) => {
    const id = ++idRef.current;
    setItems((p) => [...p, { ...it, id }]);
    return id;
  };
  const kai = (t: string, ctl?: Ctl) => push({ who: 'kai', text: t, ctl, typed: false });
  const you = (t: string) => push({ who: 'you', text: t });
  const settle = () => {
    setNumBox(null);
    setItems((p) => (p.some((i) => !i.settled) ? p.map((i) => (i.settled ? i : { ...i, settled: true })) : p));
  };
  const typedDone = useCallback((id: number) => setItems((p) => p.map((i) => (i.id === id ? { ...i, typed: true } : i))), []);

  /* ── Questions ── */
  const question = (key: Cur, c: CourseCtx, x: Answers): [string, Ctl | undefined] => {
    if (key === 'syllabus') {
      if (!c.syllabus) return [`There is no syllabus for ${c.label} yet. Drop it here and I'll read its units, topics, hours and course outcomes for you to check. Every plan is made from it, and you only do this once.`, { t: 'drop', mode: 'none' }];
      return [`I'll plan from ${c.syllabus.name} (version ${c.syllabus.version}, confirmed ${c.syllabus.confirmed}). Shall I use it?`, { t: 'syllabus' }];
    }
    if (key === 'units') {
      if (!plannable(c).length) return ['Every unit of this syllabus already has sessions for all its topics, so there is nothing new for me to plan. I never replace or move existing sessions.', { t: 'nothing' }];
      const had = c.units.filter((u) => u.state !== 'none').map((u) => u.no);
      return [
        had.length
          ? `${had.join(', ')} already ${had.length === 1 ? 'has' : 'have'} sessions, so I'll plan only what is left. Untick any unit you don't want planned now.`
          : "No unit has sessions yet, so I'll plan all of them. Untick any unit you don't want planned now.",
        { t: 'units' },
      ];
    }
    if (key === 'check') return ["Here is what I'll plan, from the syllabus. Check it, and edit a unit if something is off.", { t: 'check' }];
    if (key === 'dates') return [datesText(c, x).text, { t: 'dates' }];
    if (key === 'notes') return [`${requiredDone(c, x) ? 'I have what I need, so you can create the plan now. ' : ''}Anything to keep in mind for the plan? Pick below, or type it in your own words.`, { t: 'notes' }];
    return ["That's everything. Here is what I'll plan:", { t: 'final' }];
  };

  const ask = (key0: Cur) => {
    const c = ctxRef.current;
    if (!c) return;
    let key = key0;
    if (key === 'final' && !requiredDone(c, aRef.current)) key = STEP_KEYS.find((k) => k !== 'notes' && !stepFilled(c, aRef.current, k)) ?? 'syllabus';
    if (key === 'units' && !aRef.current.units.length && !aRef.current.done.units && plannable(c).length) upd((x) => void (x.units = plannable(c)), false);
    settle();
    setCurrent(key);
    const [t, ctl] = question(key, c, aRef.current);
    kai(t, ctl);
  };
  const askNext = () => ask(ctxRef.current ? nextStep(ctxRef.current, aRef.current) : 'syllabus');

  const answer = (key: StepKey, said: string) => {
    upd((x) => {
      x.done[key] = true;
      delete x.inferred[key];
    });
    settle();
    you(said);
    askNext();
  };

  /* ── Opening ── */
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const c = ctxRef.current;
    if (!c) return;
    const g = initialDraft ? guidesOf(kaiState, course.id).find((x) => x.id === initialDraft) : undefined;
    if (g) {
      const x = cloneAnswers(g.answers);
      if (c.syllabus) x.syllabus = true;
      aRef.current = x;
      setA(x);
      if (g.status === 'ready' && g.plan) {
        setPlanD(g.plan);
        setNotes(g.notes ?? []);
        setBuildCtx(c);
        setPhase('review');
        setCurrent('review');
        kai(`Welcome back to the plan for ${c.label}. I wrote it on ${g.savedAt}, and it is below as you left it. Nothing is added to the course until you approve it.`, { t: 'ready' });
        return;
      }
      kai(`Welcome back to the plan for ${c.label}. Your answers are as you left them; let's carry on.`);
    } else {
      kai(
        c.syllabus
          ? `Let's plan the lessons for ${c.label}. I'll use your confirmed syllabus and the class dates from your timetable, and ask a few quick things. You can also just type what you want.`
          : `Let's plan the lessons for ${c.label}. I plan from the course syllabus and the class dates from your timetable, step by step, as you see on the right.`,
      );
    }
    askNext();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ── Auto-scroll to the newest message ── */
  useEffect(() => {
    const last = feedRef.current?.lastElementChild as HTMLElement | null;
    if (!last || form) return;
    const r = last.getBoundingClientRect();
    if (r.bottom > window.innerHeight - 120 || r.top < 0) last.scrollIntoView({ block: 'end', behavior: rm ? 'auto' : 'smooth' });
  }, [items, form, rm]);

  /* ── Syllabus upload: read → check → confirm ── */
  const askNewSyllabus = (label: string) => {
    settle();
    you(label);
    kai("Drop the new syllabus here. I'll read it and show you what I found; the current version stays in use until you confirm the new one.", { t: 'drop', mode: 'new' });
  };
  const onFile = (file: File, share: boolean) => {
    const c = ctxRef.current;
    if (!c) return;
    settle();
    you(`📄 ${file.name}`);
    kai("Reading it now: I'm finding the units, topics, hours and course outcomes. This takes a moment.", { t: 'reading' });
    later(() => {
      const f: Found = { name: file.name, units: c.req.units.map((u) => ({ ...u })), outcomes: c.outcomes.map((o) => ({ ...o })), notes: SYLLABUS_READ_NOTES[course.id] ?? [], share };
      setFound(f);
      settle();
      kai(`I found ${plural(f.units.length, 'unit')} and ${plural(f.outcomes.length, 'course outcome')}. Check them, edit anything that's off, then confirm. You only do this once.`, { t: 'sylfound' });
    }, 4200);
  };
  const confirmSyllabus = (units: PlanUnit[], outcomes: PlanOutcome[]) => {
    const c = ctxRef.current;
    if (!c || !found) return;
    const version = (c.syllabus?.version ?? 0) + 1;
    const syl: ConfirmedSyllabus = { name: found.name, version, confirmed: longDate(TODAY), units, outcomes };
    setCourseKai(course.id, { syllabus: syl });
    const fresh = courseCtx(course.id, course.code, course.title, sessions, kaiState.extraUnits, syl);
    if (fresh) ctxRef.current = fresh;
    upd((x) => {
      x.units = [];
      x.edits = {};
      x.syllabus = true;
      x.done = { syllabus: true, notes: x.done.notes };
      x.inferred = {};
    });
    settle();
    you('Confirm syllabus');
    kai(`Syllabus confirmed (version ${version}). Now let's choose what to plan.`);
    askNext();
  };

  /* ── Typed text ── */
  const send = (raw: string) => {
    const t = raw.trim();
    if (!t || phaseRef.current === 'build') return;
    settle();
    you(t);
    const tid = push({ who: 'thinking', text: '' });
    later(() => {
      setItems((p) => p.filter((i) => i.id !== tid));
      read(t);
    }, 1100);
  };

  const read = (t: string) => {
    const c = ctxRef.current;
    if (!c) return;
    if (phaseRef.current === 'review' && planRef.current) {
      const out = interpret(t, c, aRef.current);
      const unitsAsked = out.updates.flatMap((u) => (u.key === 'units' ? u.values : []));
      const next: PlanDraft = JSON.parse(JSON.stringify(planRef.current));
      const inPlan = unique(newRows(next).map((r) => r.unit));
      const targets = unitsAsked.filter((u) => inPlan.includes(u));
      const pick = targets.length ? targets : inPlan;
      rewriteRows(
        (next.rows ?? []).filter((r) => r.kind === 'new' && pick.includes(r.unit)),
        t,
        c.req.slots.find((x) => /lab/i.test(x.room))?.room,
      );
      setPlanD(next);
      setDirty(true);
      setSaved('');
      const said = `Rewrote ${pick.join(', ')} as you asked. Open a session to check it.`;
      setBarSaid(said);
      kai(said);
      return;
    }
    if (phaseRef.current === 'done') {
      kai('This plan is already with the course. Change a session on the Lesson Planning tab, or start a new plan from there.');
      return;
    }
    const out = interpret(t, c, aRef.current);
    const cur = current;
    if (out.yes) {
      const x = aRef.current;
      if (cur === 'syllabus' && c.syllabus) {
        upd((y) => void (y.syllabus = true));
        return answer('syllabus', 'Use this syllabus');
      }
      if (cur === 'units' && x.units.length) return answer('units', unitNames(x));
      if (cur === 'check') return answer('check', 'Looks right');
      if (cur === 'dates' && datesOk(c, x)) return answer('dates', 'OK, use these dates');
      if (cur === 'notes') return answer('notes', instructions(x) || 'Nothing special');
      if (cur === 'final') return create();
    }
    if (!out.updates.length && !out.question && !out.missing.length) {
      upd((x) => {
        x.notes = addNote(x.notes, t);
        x.done.notes = true;
        x.inferred.notes = true;
      });
      kai("I'll keep that as a note for when I write it.");
      return askNext();
    }
    const keys: StepKey[] = [];
    let refused: string[] = [];
    upd((x) => {
      out.updates.forEach((u) => {
        if (u.key === 'units') {
          refused = refused.concat(u.values.filter((v) => unitByNo(c, v)?.state === 'full'));
          const values = u.values.filter((v) => unitByNo(c, v)?.state !== 'full');
          if (!values.length && u.mode !== 'remove') return;
          x.units = (u.mode === 'set' ? unique(values) : u.mode === 'add' ? unique(x.units.concat(values)) : x.units.filter((v) => !values.includes(v) && !u.values.includes(v))).filter((v) => unitByNo(c, v)?.state !== 'full');
          x.syllabus = true;
          keys.push('units', 'syllabus');
          delete x.done.check;
        } else if (u.key === 'sessions') {
          x.sessions = u.value;
          keys.push('dates');
        } else if (u.key === 'notes') {
          x.notes = addNote(x.notes, u.text);
          keys.push('notes');
        } else if (u.key === 'styles') {
          x.styles = unique(x.styles.concat(u.values));
          keys.push('notes');
        }
      });
      unique(keys).forEach((k) => {
        x.done[k] = true;
        x.inferred[k] = true;
      });
    });
    if (refused.length) {
      const r = unique(refused);
      kai(`${r.join(', ')} already ${r.length === 1 ? 'has sessions for all its topics' : 'have sessions for all their topics'}, so there is nothing new to plan for ${r.length === 1 ? 'it' : 'them'}. I never replace or move existing sessions.`);
      if (!keys.length) return ask(c.syllabus ? 'units' : 'syllabus');
    }
    if (keys.length) {
      const x = aRef.current;
      kai('Got it:', { t: 'gotit', items: out.understood.length ? out.understood : unique(keys).map((k) => `${STEP_LABEL[k]}: ${stepValue(c, x, k)}`) });
    }
    if (out.missing.length) kai(`There is no ${unique(out.missing).join(' or ')} in this syllabus. It has ${c.units.map((u) => u.no).join(', ')}.`);
    if (out.question) {
      kai(out.question);
      setCurrent('');
      return;
    }
    askNext();
  };

  /* ── 6 · KAI writes it ── */
  const create = () => {
    const c = ctxRef.current;
    if (!c || !requiredDone(c, aRef.current) || phaseRef.current !== 'collect') return;
    const w = writePlan(c, aRef.current);
    setWritten(w);
    setPlanD(w.draft);
    setNotes(w.notes);
    setBuildCtx(c);
    setPhase('build');
    setCurrent('build');
    setDirty(true);
    setSaved('');
    settle();
    kai("Starting now. I'll write each unit in front of you.", { t: 'build' });
  };
  const finishBuild = () => {
    setPhase('review');
    setCurrent('review');
    kai(readyText(), { t: 'ready' });
    later(() => document.getElementById('lp-review')?.scrollIntoView({ block: 'start', behavior: rm ? 'auto' : 'smooth' }), 1200);
  };
  const readyText = () => {
    const rows = newRows(planRef.current);
    const us = unique(rows.map((r) => r.unit));
    return `Done. Here is your plan: ${plural(rows.length, 'session')} for ${us.join(', ')}, on free class dates from ${rangeOf(rows)}. It is below; nothing is added to the course until you approve it.`;
  };

  /* ── 8 · Add to course ── */
  const apply = () => {
    const c = buildCtx ?? ctxRef.current;
    const d = planRef.current;
    if (!c || !d) return;
    const at = nowStamp();
    const rows = newRows(d);
    if (c.hod) {
      setCourseKai(course.id, { plan: { ...d, status: 'pending', savedAt: at, submittedAt: at } });
    } else {
      const stampId = Date.now().toString(36);
      const fresh = toSessionRows({ ...d, rows }).map((r, i) => ({ ...r, id: `kai-${stampId}-${i + 1}`, origin: 'planned' as const }));
      setPlan(course.id, (st) => ({ status: st.status === 'none' ? 'draft' : st.status, rows: [...st.rows, ...fresh] }));
      setCourseKai(course.id, { plan: { ...d, status: 'applied', appliedAt: at } });
    }
    if (draftIdRef.current) removeGuide(course.id, draftIdRef.current);
    setConfirmOpen(false);
    setPhase('done');
    setCurrent('');
    setDirty(false);
    settle();
    you(c.hod ? 'Submit for HoD approval' : 'Approve and add to course');
    kai(
      c.hod
        ? `Submitted. ${c.hod.by} approved plan v${c.hod.version}, so the ${plural(rows.length, 'new session')} wait for approval. The plan shows on the Lesson Planning tab as “Awaiting HoD approval”, and the current plan stays in use until then.`
        : `Added. ${plural(rows.length, 'session')} ${rows.length === 1 ? 'is' : 'are'} on the Lesson Planning tab, marked “Planned with KAI”. Existing sessions were not changed.`,
      { t: 'added' },
    );
  };

  /* ── Drafts ── */
  const hasAny = (x: Answers) => Boolean(x.units.length || x.notes || x.styles.length || x.sessions || x.done.syllabus);
  const saveDraft = (updateUrl = true) => {
    const id = draftIdRef.current ?? `g${Date.now().toString(36)}`;
    const g: GuideDraft = { id, savedAt: stamp(), at: Date.now(), answers: cloneAnswers(aRef.current), status: planRef.current ? 'ready' : 'collecting', plan: planRef.current, notes };
    saveGuide(course.id, g);
    draftIdRef.current = id;
    setDraftId(id);
    onOwnDraft(id);
    setDirty(false);
    setSaved('Saved. Continue any time from “Your unfinished plans”.');
    if (updateUrl) navigate({ search: form ? `?form=1&draft=${id}` : `?draft=${id}` }, { replace: true });
  };
  const drafts = guidesOf(kaiState, course.id).filter((g) => g.id !== draftId);

  /* ── Leaving ── */
  const mustAsk = phase !== 'done' && dirty && (phase !== 'collect' || hasAny(a));
  const mustAskRef = useRef(mustAsk);
  mustAskRef.current = mustAsk;
  const blocker = useBlocker(({ currentLocation, nextLocation }) => mustAskRef.current && (currentLocation.pathname !== nextLocation.pathname || new URLSearchParams(nextLocation.search).get('draft') !== draftIdRef.current));
  useEffect(() => {
    if (!mustAsk) return;
    const h = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [mustAsk]);

  /* ── Form view ── */
  const draftFromForm = (rows: { no: string; on: boolean; edit: UnitEdit }[]) => {
    const c = ctxRef.current;
    if (!c) return;
    upd((x) => {
      x.syllabus = true;
      x.units = rows.filter((r) => r.on).map((r) => r.no);
      x.edits = {};
      rows.forEach((r) => {
        const u = unitOf(c, { ...x, edits: {} }, r.no);
        if (r.edit.name !== u.name || r.edit.hours !== u.hours || r.edit.co !== u.co || r.edit.topics.join('\n') !== u.topics.join('\n')) x.edits[r.no] = r.edit;
      });
      x.sessions = 0;
      x.done = { ...x.done, syllabus: true, units: true, check: true, dates: true, notes: true };
    });
    navigate({ search: draftIdRef.current ? `?draft=${draftIdRef.current}` : '' });
    settle();
    you('Draft the plan from the form');
    create();
  };

  if (!ctx) {
    return (
      <div className={s.page}>
        <BackLink to={lessonPath}>Lesson Planning</BackLink>
        <h1 className="heading-xl text-primary">Plan Course with KAI</h1>
        <p className="body-md text-secondary">There is no syllabus or timetable for {course.code} on record, so KAI can't plan it yet.</p>
      </div>
    );
  }

  /* ── Controls inside KAI's messages ── */
  const renderCtl = (it: Item): ReactNode => {
    const ctl = it.ctl!;
    const c = ctx;
    switch (ctl.t) {
      case 'syllabus':
        return (
          <div className={s.chips}>
            <Chip
              suggested
              label="Use this syllabus"
              reason={`${c.syllabus?.name} · v${c.syllabus?.version} · ${c.syllabus?.confirmed}`}
              onClick={() => {
                upd((x) => void (x.syllabus = true));
                answer('syllabus', 'Use this syllabus');
              }}
            />
            <Chip label="Upload a new syllabus" onClick={() => askNewSyllabus('Upload a new syllabus')} />
          </div>
        );
      case 'drop':
        return <DropZone onFile={onFile} />;
      case 'reading':
        return <Reading />;
      case 'sylfound':
        return found ? (
          <SyllabusFound
            found={found}
            onConfirm={confirmSyllabus}
            onOther={() => {
              settle();
              kai("Drop the new syllabus here. I'll read it and show you what I found; the current version stays in use until you confirm the new one.", { t: 'drop', mode: 'new' });
            }}
          />
        ) : null;
      case 'nothing':
        return (
          <>
            <ul className={s.summary}>
              {c.units.map((u) => (
                <li key={u.no} className="body-sm">
                  {u.no} · {u.name}: {plural(u.planned, 'session')}
                </li>
              ))}
            </ul>
            <div className={s.chips}>
              <Chip suggested label="Open the Lesson Planning tab" reason="See and change the sessions you have" onClick={() => navigate(lessonPath)} />
              <Chip label="Upload a new syllabus" reason="If the syllabus has changed, I'll plan the new parts" onClick={() => askNewSyllabus('Upload a new syllabus')} />
            </div>
          </>
        );
      case 'units':
        return (
          <>
            <div className={s.chips} role="group" aria-label="Units to plan">
              {c.units.map((u) => {
                const full = u.state === 'full';
                const reason = full ? 'Fully planned' : u.state === 'part' ? `${plural(u.planned, 'session')} planned, ${plural(u.left.length, 'topic')} left` : 'Not planned yet';
                return (
                  <Chip
                    key={u.no}
                    toggle
                    on={a.units.includes(u.no)}
                    disabled={full}
                    suggested={!full && !a.done.units}
                    label={`${u.no} · ${u.name}`}
                    reason={reason}
                    onClick={() =>
                      upd((x) => {
                        x.units = x.units.includes(u.no) ? x.units.filter((v) => v !== u.no) : c.units.filter((v) => v.no === u.no || x.units.includes(v.no)).map((v) => v.no);
                        delete x.done.check;
                        delete x.inferred.units;
                      })
                    }
                  />
                );
              })}
            </div>
            <div className={s.actions}>
              <Button size="sm" variant="primary" disabled={!a.units.length} onClick={() => answer('units', unitNames(aRef.current))}>
                Continue
              </Button>
            </div>
            {!a.units.length && (
              <p className={cx('body-sm', s.hint)} role="alert">
                Tick at least one unit to plan.
              </p>
            )}
          </>
        );
      case 'check':
        return (
          <>
            <div className={s.unitCards}>
              {a.units.map((no) => (
                <CheckCard
                  key={no}
                  ctx={c}
                  a={a}
                  no={no}
                  onSave={(e) =>
                    upd((x) => {
                      x.edits[no] = e;
                    })
                  }
                />
              ))}
            </div>
            <div className={s.actions}>
              <Button size="sm" variant="primary" onClick={() => answer('check', 'Looks right')}>
                Looks right
              </Button>
            </div>
          </>
        );
      case 'dates': {
        if (!datesOk(c, a)) {
          return c.free.length > 0 && !c.ended ? (
            <div className={s.actions}>
              <Button
                size="sm"
                variant="primary"
                onClick={() => {
                  upd((x) => {
                    delete x.done.units;
                    delete x.done.check;
                  });
                  settle();
                  you('Choose fewer units');
                  ask('units');
                }}
              >
                Choose fewer units
              </Button>
            </div>
          ) : null;
        }
        const byHours = Math.min(totalNeeded(c, a), c.free.length);
        const box = numBox?.id === it.id ? numBox : null;
        return (
          <>
            <div className={s.chips} role="group" aria-label="How many sessions">
              <Chip
                toggle
                on={!a.sessions}
                suggested={!a.sessions}
                label={`About ${plural(byHours, 'session')}, from the syllabus hours`}
                onClick={() => {
                  upd((x) => void (x.sessions = 0));
                  answer('dates', 'OK, use these dates');
                }}
              />
              <Chip toggle on={!!a.sessions} label="Choose a number" onClick={() => setNumBox({ id: it.id, value: String(a.sessions || byHours) })} />
            </div>
            {box && (
              <form
                className={s.numRow}
                onSubmit={(e) => {
                  e.preventDefault();
                  const n = Math.max(a.units.length, Math.min(500, parseInt(box.value, 10) || 0));
                  upd((x) => {
                    x.sessions = n;
                    x.done.dates = true;
                    delete x.inferred.dates;
                  });
                  settle();
                  you(plural(n, 'session'));
                  ask('dates');
                }}
              >
                <Input aria-label="Number of sessions" type="number" min={a.units.length} max={c.free.length} value={box.value} onChange={(e) => setNumBox({ id: it.id, value: e.target.value })} autoFocus width={120} />
                <Button size="sm" variant="primary" type="submit">
                  Use this number
                </Button>
              </form>
            )}
            {!!a.sessions && (
              <div className={s.actions}>
                <Button size="sm" variant="primary" onClick={() => answer('dates', 'OK, use these dates')}>
                  OK, use these dates
                </Button>
              </div>
            )}
          </>
        );
      }
      case 'notes':
        return (
          <>
            <div className={s.chips} role="group" aria-label="Wishes for the plan">
              {PLAN_WISHES.map((w) => (
                <Chip
                  key={w.value}
                  toggle
                  compact
                  on={a.styles.includes(w.value)}
                  label={w.label}
                  onClick={() =>
                    upd((x) => {
                      x.styles = x.styles.includes(w.value) ? x.styles.filter((v) => v !== w.value) : PLAN_WISHES.map((p) => p.value).filter((v) => v === w.value || x.styles.includes(v));
                    })
                  }
                />
              ))}
            </div>
            <div className={s.actions}>
              <Button size="sm" variant="primary" onClick={() => answer('notes', instructions(aRef.current) || 'Nothing special')}>
                Continue
              </Button>
              <button type="button" className={cx('label-md', s.linkBtn)} onClick={() => answer('notes', 'Nothing special')}>
                Skip
              </button>
            </div>
          </>
        );
      case 'final':
        return (
          <>
            <ul className={s.summary}>
              {STEP_KEYS.map((k) => {
                const v = stepValue(c, a, k);
                return v ? (
                  <li key={k} className="body-sm">
                    <strong>{STEP_LABEL[k]}:</strong> {v}
                  </li>
                ) : null;
              })}
            </ul>
            <div className={s.actions}>
              <button type="button" className={cx('label-md', s.create, s.createReady)} onClick={create}>
                <Icon name="sparkles" size={16} />
                Create plan
              </button>
            </div>
          </>
        );
      case 'gotit':
        return (
          <ul className={s.gotit}>
            {(ctl.items ?? []).map((g, i) => (
              <li key={i} className="body-md">
                {g}
              </li>
            ))}
          </ul>
        );
      case 'build':
        return written ? <PlanBuild written={written} onFinish={finishBuild} /> : null;
      case 'ready':
        return (
          <button type="button" className={cx('label-md', s.linkBtn)} onClick={() => document.getElementById('lp-review')?.scrollIntoView({ block: 'start', behavior: rm ? 'auto' : 'smooth' })}>
            ↓ Go to the plan
          </button>
        );
      case 'added':
        return (
          <div className={s.actions}>
            <Button size="sm" variant="primary" to={lessonPath}>
              Open the Lesson Planning tab
            </Button>
          </div>
        );
      default:
        return null;
    }
  };

  /* ── Stepper ── */
  const steps: { key: Cur; label: string; optional?: boolean; value: string; filled: boolean; later?: boolean; inferred?: boolean }[] = [
    ...STEP_KEYS.map((k) => ({ key: k as Cur, label: STEP_LABEL[k], optional: k === 'notes', value: stepValue(ctx, a, k), filled: stepFilled(ctx, a, k) || (phase !== 'collect' && k !== 'notes'), inferred: !!a.inferred[k] })),
    { key: 'build', label: 'KAI writes it', later: true, value: planD && phase !== 'build' ? `${plural(newRows(planD).length, 'session')} written` : '', filled: phase === 'review' || phase === 'done' },
    { key: 'review', label: 'Review', later: true, value: phase === 'done' ? 'Approved by you' : '', filled: phase === 'done' },
    { key: 'apply', label: 'Add to course', later: true, value: phase === 'done' ? (ctx.hod ? 'Sent to the HoD for approval' : 'Added to the Lesson Planning tab') : '', filled: phase === 'done' },
  ];
  const ready = requiredDone(ctx, a);
  const canSave = phase !== 'done' && phase !== 'build' && (phase === 'review' ? dirty : hasAny(a) && (dirty || !draftId));
  const approveLabel = ctx.hod ? 'Submit for HoD approval' : 'Approve and add to course';

  const rail = (
    <aside className={s.rail} aria-label="Plan steps">
      <div className={s.railCard}>
        <ol className={s.track}>
          {steps.map((st, i) => {
            const isCur = current === st.key || (st.key === 'apply' && confirmOpen);
            const clickable = !st.later && phase === 'collect';
            return (
              <li key={st.key} className={cx(s.trackStep, st.filled && s.isDone, isCur && s.isCurrent, st.later && s.isLater)}>
                <button
                  type="button"
                  className={s.trackBtn}
                  disabled={!clickable}
                  aria-current={isCur ? 'step' : undefined}
                  title={clickable ? `Change: ${st.label}${st.value ? ` · ${st.value}` : ''}` : undefined}
                  onClick={() => {
                    if (!clickable || st.key === current) return;
                    ask(st.key);
                  }}
                >
                  <span className={s.trackN} aria-hidden="true">
                    {st.filled ? '✓' : i + 1}
                  </span>
                  <span className={s.trackText}>
                    <span className={cx('label-md', s.trackLabel)}>
                      {st.label}
                      {st.optional && <span className={cx('body-xs', s.trackOpt)}>optional</span>}
                      <span className="visually-hidden">{st.filled ? ' · done' : isCur ? ' · current step' : ''}</span>
                    </span>
                    {st.value && (
                      <span className={cx('body-xs', s.trackValue)}>
                        {st.inferred && (
                          <span className={s.inferred} title="Read from what you typed">
                            <Icon name="sparkles" size={12} />{' '}
                          </span>
                        )}
                        {st.value}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
        <div className={s.railActions}>
          {phase === 'collect' || phase === 'build' ? (
            <button type="button" className={cx('label-md', s.create, ready && phase === 'collect' && s.createReady)} disabled={!ready || phase !== 'collect'} onClick={create} title={ready ? undefined : 'Answer Syllabus, Units, Check and Class dates first'}>
              <Icon name="sparkles" size={16} />
              Create plan
            </button>
          ) : phase === 'review' ? (
            <Button variant="primary" className={s.full} onClick={() => setConfirmOpen(true)}>
              {approveLabel}
            </Button>
          ) : (
            <Button variant="primary" className={s.full} to={lessonPath}>
              Open the Lesson Planning tab
            </Button>
          )}
          {phase !== 'done' && (
            <Button className={s.full} disabled={!canSave} onClick={() => saveDraft()}>
              Save as draft
            </Button>
          )}
          {saved && (
            <p className={cx('body-xs text-secondary', s.saveState)} role="status">
              {saved}
            </p>
          )}
        </div>
      </div>
    </aside>
  );

  const firstUntyped = items.findIndex((i) => i.who === 'kai' && !i.typed);
  const visible = firstUntyped < 0 ? items : items.slice(0, firstUntyped + 1);
  const reviewRows = planD ? newRows(planD) : [];

  return (
    <div className={s.page}>
      <BackLink to={lessonPath}>Lesson Planning</BackLink>
      <div className={s.head}>
        <span className={s.runAvatar} aria-hidden="true">
          <Icon name="sparkles" size={20} />
        </span>
        <div className={s.headText}>
          <h1 className="heading-md text-primary">Plan Course with KAI</h1>
          <p className="body-sm text-secondary">
            {ctx.label} · {ctx.term}
          </p>
        </div>
        <div className={s.meta}>
          {drafts.length > 0 && (
            <DraftsMenu
              intro="Plans you started for this course that are not added to the course yet."
              rows={drafts.map((g) => ({ id: g.id, title: g.answers.units.join(', ') || 'No units chosen yet', ready: g.status === 'ready', meta: `${g.status === 'ready' ? 'Plan written, not added to the course yet' : 'Answers saved, plan not created yet'} · ${g.savedAt}` }))}
              onContinue={(id) => navigate({ search: `?draft=${id}` })}
            />
          )}
          {form ? (
            <Link className={cx('body-sm', s.metaLink)} to={{ search: draftId ? `?draft=${draftId}` : '' }}>
              Prefer to talk it through? Switch to KAI
            </Link>
          ) : (
            <Link className={cx('body-sm', s.metaLink)} to={{ search: draftId ? `?form=1&draft=${draftId}` : '?form=1' }}>
              Prefer a form? Switch to the form
            </Link>
          )}
        </div>
      </div>

      {form ? (
        <PlanForm ctx={ctx} a={a} onDraft={draftFromForm} onCancel={() => navigate(lessonPath)} onUpload={() => { navigate({ search: draftId ? `?draft=${draftId}` : '' }); askNewSyllabus('Upload a new syllabus'); }} />
      ) : (
        <div className={s.layout}>
          <div className={s.main}>
            <div ref={feedRef} className={s.feed} role="log" aria-live="polite" aria-label="Conversation with KAI">
              {visible.map((it, idx) => {
                if (it.who === 'you')
                  return (
                    <div key={it.id} className={cx(s.msg, s.you)}>
                      <p className={cx('body-md', s.youBubble)}>{it.text}</p>
                    </div>
                  );
                if (it.who === 'thinking')
                  return (
                    <div key={it.id} className={cx(s.msg, s.kai)}>
                      <span className={s.avatar} aria-hidden="true">
                        <Icon name="sparkles" size={16} />
                      </span>
                      <div className={cx(s.bubble, s.thinking)}>
                        <span className={s.dots} aria-hidden="true">
                          <i />
                          <i />
                          <i />
                          <i />
                        </span>
                        <span className="body-sm text-secondary">Reading that…</span>
                      </div>
                    </div>
                  );
                const typing = idx === firstUntyped;
                const showCtl = it.ctl && it.typed && (!it.settled || KEEP.includes(it.ctl.t));
                return (
                  <div key={it.id} className={cx(s.msg, s.kai)}>
                    <span className={s.avatar} aria-hidden="true">
                      <Icon name="sparkles" size={16} />
                    </span>
                    <div className={cx(s.bubble, it.ctl?.t === 'build' && s.bubbleWide)}>
                      <p className={cx('body-md text-primary', s.text)}>{typing ? <TypeText key={it.id} text={it.text} onDone={() => typedDone(it.id)} /> : it.text}</p>
                      {showCtl && <div className={s.controls}>{renderCtl(it)}</div>}
                    </div>
                  </div>
                );
              })}
            </div>

            {planD && (phase === 'review' || phase === 'done') && (
              <PlanReview
                ctx={ctx}
                plan={planD}
                notes={notes}
                readOnly={phase === 'done'}
                onChange={(next, said) => {
                  setPlanD(next);
                  setBarSaid(said);
                  setDirty(true);
                  setSaved('');
                }}
                bar={
                  phase === 'done'
                    ? {
                        text: ctx.hod ? `Submitted for HoD approval. ${plural(reviewRows.length, 'session')} wait for ${ctx.hod.by}.` : `Added to ${course.code}. ${plural(reviewRows.length, 'session')} ${reviewRows.length === 1 ? 'is' : 'are'} on the Lesson Planning tab, marked “Planned with KAI”.`,
                        actions: (
                          <Button size="sm" variant="primary" to={lessonPath}>
                            Open the Lesson Planning tab
                          </Button>
                        ),
                      }
                    : {
                        text: `Here is your plan: ${plural(reviewRows.length, 'session')} for ${unique(reviewRows.map((r) => r.unit)).join(', ')}, on your free class dates from ${rangeOf(reviewRows)}. Open a session to read or edit it, or ask me to rewrite a unit.`,
                        next: (
                          <>
                            {barSaid && <span className="text-ai"><Icon name="sparkles" size={12} /> {barSaid} </span>}
                            {ctx.hod
                              ? `When it looks right, submit it for HoD approval. ${ctx.hod.by} approved plan v${ctx.hod.version}, so new sessions need approval; the current plan stays in use until then.`
                              : 'When it looks right, approve it and I’ll add the sessions to the Lesson Planning tab, marked “Planned with KAI”. Existing sessions stay as they are.'}
                          </>
                        ),
                        actions: (
                          <>
                            <Button size="sm" variant="primary" onClick={() => setConfirmOpen(true)}>
                              {approveLabel}
                            </Button>
                            <Button size="sm" disabled={!dirty} onClick={() => saveDraft()}>
                              Save as draft
                            </Button>
                          </>
                        ),
                      }
                }
              />
            )}

            <form
              className={s.composer}
              onSubmit={(e) => {
                e.preventDefault();
                const t = withAttachments(text, files);
                setText('');
                setFiles([]);
                if (boxRef.current) boxRef.current.style.height = '';
                send(t);
              }}
            >
              <span className={s.composerIcon} aria-hidden="true"><Icon name="sparkles" size={16} /></span>
              <textarea
                ref={boxRef}
                className={cx('body-md', s.composerBox)}
                rows={1}
                value={text}
                aria-label="Message KAI"
                disabled={phase === 'build'}
                placeholder={phase === 'review' ? 'Tell KAI what to change, e.g. “make Unit 5 more active”' : 'Type what you want, e.g. “plan units 5 and 6, with a lab every week”'}
                onChange={(e) => {
                  setText(e.target.value);
                  e.target.style.height = 'auto';
                  e.target.style.height = `${Math.min(e.target.scrollHeight, 160)}px`;
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    e.currentTarget.form?.requestSubmit();
                  }
                }}
              />
              <AttachButton files={files} onChange={setFiles} disabled={phase === 'build'} />
              <MicButton value={text} onChange={setText} disabled={phase === 'build'} />
              <button type="submit" className={s.send} aria-label="Send" disabled={(!text.trim() && !files.length) || phase === 'build'}>
                <Icon name="send" size={16} />
              </button>
            </form>
          </div>
          {rail}
        </div>
      )}

      <Dialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        width={480}
        title={ctx.hod ? 'Submit the plan for HoD approval?' : `Add ${plural(reviewRows.length, 'session')} to ${course.code}?`}
        description={
          ctx.hod
            ? `${ctx.hod.by} approved plan v${ctx.hod.version}, so new sessions need approval. The current plan stays in use until then.`
            : 'They go on the Lesson Planning tab, marked “Planned with KAI”. Existing sessions stay as they are.'
        }
        footer={
          <>
            <Button onClick={() => setConfirmOpen(false)}>Cancel</Button>
            <Button variant="primary" onClick={apply}>
              {ctx.hod ? 'Submit for HoD approval' : 'Add to course'}
            </Button>
          </>
        }
      >
        <ul className={s.summary}>
          {unique(reviewRows.map((r) => r.unit)).map((u) => (
            <li key={u} className="body-sm">
              {u}: {plural(reviewRows.filter((r) => r.unit === u).length, 'session')}
            </li>
          ))}
          <li className="body-sm">Class dates: {rangeOf(reviewRows)}, on free classes only</li>
          <li className="body-sm">Nothing is sent to students from here</li>
        </ul>
      </Dialog>

      {blocker.state === 'blocked' && (
        <LeaveModal
          title={phase === 'build' || phase === 'review' ? 'Save this plan as a draft?' : 'Save as draft?'}
          body={phase === 'build' || phase === 'review' ? 'The plan KAI wrote waits in “Your unfinished plans” until you add it to the course.' : 'Keep your answers and continue this plan later from “Your unfinished plans”.'}
          onSave={() => {
            saveDraft(false);
            blocker.proceed?.();
          }}
          onDiscard={() => blocker.proceed?.()}
          onStay={() => blocker.reset?.()}
        />
      )}
    </div>
  );
}


/* ════════════ Pieces ════════════ */

/** Step 3: one unit as KAI will plan it, with an inline edit form. */
function CheckCard({ ctx, a, no, onSave }: { ctx: CourseCtx; a: Answers; no: string; onSave: (e: UnitEdit) => void }) {
  const u = unitOf(ctx, a, no);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(u.name);
  const [hours, setHours] = useState(String(u.hours));
  const [co, setCo] = useState(u.co);
  const [topics, setTopics] = useState(u.allTopics.join('\n'));
  const n = needed(ctx, a, no);
  if (editing)
    return (
      <form
        className={s.unitCard}
        onSubmit={(e) => {
          e.preventDefault();
          onSave({ name: name.trim() || u.name, hours: Math.max(0, parseFloat(hours) || 0), co: co.toUpperCase().split(/[\s,;]+/).filter(Boolean).join(', '), topics: topics.split('\n').map((t) => t.trim()).filter(Boolean) });
          setEditing(false);
        }}
      >
        <label className={s.field}>
          <span className="label-sm text-secondary">Unit name</span>
          <Input aria-label="Unit name" value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <div className={s.fieldRow}>
          <label className={s.field}>
            <span className="label-sm text-secondary">Hours</span>
            <Input aria-label="Hours" type="number" min={0} value={hours} onChange={(e) => setHours(e.target.value)} />
          </label>
          <label className={s.field}>
            <span className="label-sm text-secondary">Course outcomes</span>
            <Input aria-label="Course outcomes" value={co} onChange={(e) => setCo(e.target.value)} />
          </label>
        </div>
        <label className={s.field}>
          <span className="label-sm text-secondary">Topics (one per line)</span>
          <TextArea aria-label="Topics, one per line" rows={5} value={topics} onChange={(e) => setTopics(e.target.value)} autoFocus />
        </label>
        <div className={s.actions}>
          <Button size="sm" variant="primary" type="submit">
            Done
          </Button>
        </div>
      </form>
    );
  const list = u.topics;
  return (
    <div className={s.unitCard}>
      <div className={s.unitCardHead}>
        <p className="heading-sm text-primary">
          {u.no} · {u.name}
        </p>
        <p className="body-xs text-secondary">
          {u.hours} h · {u.co} · about {plural(n, 'session')}
        </p>
      </div>
      <ul className={s.topics}>
        {list.slice(0, 8).map((t) => (
          <li key={t} className="body-sm text-primary">
            {t}
          </li>
        ))}
        {list.length > 8 && <li className="body-sm text-tertiary">+{list.length - 8}</li>}
      </ul>
      <button type="button" className={cx('label-sm', s.linkBtn)} onClick={() => setEditing(true)}>
        ✎ Edit
      </button>
    </div>
  );
}

/** Dashed drop zone for a syllabus file + "Also add to the course resources" box. */
function DropZone({ onFile }: { onFile: (f: File, share: boolean) => void }) {
  const [over, setOver] = useState(false);
  const [share, setShare] = useState(false);
  return (
    <div className={s.dropWrap}>
      <label
        className={cx(s.drop, over && s.dropOver)}
        onDragEnter={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          const f = e.dataTransfer.files[0];
          if (f) onFile(f, share);
        }}
      >
        <input type="file" accept=".pdf,.docx,.doc,.txt" hidden onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0], share)} />
        <span className={s.dropIcon} aria-hidden="true">
          <Icon name="upload" size={20} />
        </span>
        <span className="label-md text-brand">Drop the syllabus here, or click to choose a file</span>
        <span className="body-xs text-secondary">PDF, Word or text · up to 50 MB</span>
      </label>
      <label className={cx('body-sm', s.check)}>
        <input type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} />
        Also add the syllabus to the course resources for students
      </label>
    </div>
  );
}

/** Dots + a running clock while KAI reads a file. */
function Reading() {
  const [sec, setSec] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setSec((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className={s.reading}>
      <span className={s.dots} aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </span>
      <span className="body-xs text-secondary tabular">
        {Math.floor(sec / 60)}:{String(sec % 60).padStart(2, '0')}
      </span>
    </div>
  );
}

/** What KAI read from a syllabus file: editable units and course outcomes, then Confirm. */
function SyllabusFound({ found, onConfirm, onOther }: { found: Found; onConfirm: (u: PlanUnit[], o: PlanOutcome[]) => void; onOther: () => void }) {
  const [units, setUnits] = useState<PlanUnit[]>(found.units);
  const [outs, setOuts] = useState<PlanOutcome[]>(found.outcomes);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState<PlanUnit | null>(null);
  return (
    <div className={s.sylFound}>
      {found.notes.length > 0 && (
        <div className={s.sylNotes}>
          <p className="label-md text-warning">Please check:</p>
          <ul>
            {found.notes.map((n) => (
              <li key={n} className="body-sm text-warning">
                {n}
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="caption-overline text-tertiary">Units</p>
      <div className={s.unitCards}>
        {units.map((u) =>
          editing === u.no && draft ? (
            <div key={u.no} className={s.unitCard}>
              <label className={s.field}>
                <span className="label-sm text-secondary">Unit name</span>
                <Input aria-label="Unit name" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
              </label>
              <div className={s.fieldRow}>
                <label className={s.field}>
                  <span className="label-sm text-secondary">Hours</span>
                  <Input aria-label="Hours" type="number" value={String(draft.hours)} onChange={(e) => setDraft({ ...draft, hours: Math.max(0, parseFloat(e.target.value) || 0) })} />
                </label>
                <label className={s.field}>
                  <span className="label-sm text-secondary">Course outcomes</span>
                  <Input aria-label="Course outcomes" value={draft.co} onChange={(e) => setDraft({ ...draft, co: e.target.value })} />
                </label>
              </div>
              <label className={s.field}>
                <span className="label-sm text-secondary">Topics (one per line)</span>
                <TextArea aria-label="Topics, one per line" rows={5} value={draft.topics} onChange={(e) => setDraft({ ...draft, topics: e.target.value })} />
              </label>
              <div className={s.actions}>
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => {
                    setUnits((l) => l.map((x) => (x.no === u.no ? { ...draft, name: draft.name.trim() || u.name, co: draft.co.toUpperCase() } : x)));
                    setEditing(null);
                  }}
                >
                  Done
                </Button>
              </div>
            </div>
          ) : (
            <div key={u.no} className={s.unitCard}>
              <div className={s.unitCardHead}>
                <p className="heading-sm text-primary">
                  {u.no} · {u.name}
                </p>
                <p className="body-xs text-secondary">
                  {u.hours} h · {u.co}
                </p>
              </div>
              <ul className={s.topics}>
                {u.topics
                  .split('\n')
                  .filter(Boolean)
                  .slice(0, 6)
                  .map((t) => (
                    <li key={t} className="body-sm text-primary">
                      {t}
                    </li>
                  ))}
                {u.topics.split('\n').filter(Boolean).length > 6 && <li className="body-sm text-tertiary">+{u.topics.split('\n').filter(Boolean).length - 6}</li>}
              </ul>
              <button
                type="button"
                className={cx('label-sm', s.linkBtn)}
                onClick={() => {
                  setDraft({ ...u });
                  setEditing(u.no);
                }}
              >
                ✎ Edit
              </button>
            </div>
          ),
        )}
      </div>
      <p className="caption-overline text-tertiary">Course outcomes</p>
      <div className={s.coRows}>
        {outs.map((o, i) => (
          <label key={o.id} className={s.coRow}>
            <span className="label-md text-primary">{o.id}</span>
            <Input aria-label={`${o.id} statement`} value={o.text} onChange={(e) => setOuts((l) => l.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)))} />
          </label>
        ))}
      </div>
      <div className={s.actions}>
        <Button size="sm" variant="primary" icon="check" onClick={() => onConfirm(units, outs)}>
          Confirm syllabus
        </Button>
        <button type="button" className={cx('label-md', s.linkBtn)} onClick={onOther}>
          Upload a different file
        </button>
      </div>
    </div>
  );
}

/** `?form=1`: the same plan as a form. “Draft the plan” runs the same build as the chat. */
function PlanForm({ ctx, a, onDraft, onCancel, onUpload }: { ctx: CourseCtx; a: Answers; onDraft: (rows: { no: string; on: boolean; edit: UnitEdit }[]) => void; onCancel: () => void; onUpload: () => void }) {
  const open = ctx.units.filter((u) => u.state !== 'full');
  const [rows, setRows] = useState(() =>
    open.map((u) => {
      const x = unitOf(ctx, a, u.no);
      return { no: u.no, on: a.units.length ? a.units.includes(u.no) : true, edit: { name: x.name, hours: x.hours, co: x.co, topics: x.allTopics === x.topics ? x.topics : x.topics } as UnitEdit };
    }),
  );
  const set = (no: string, patch: Partial<UnitEdit> | { on: boolean }) =>
    setRows((l) => l.map((r) => (r.no !== no ? r : 'on' in patch ? { ...r, on: patch.on } : { ...r, edit: { ...r.edit, ...patch } })));
  const full = ctx.units.filter((u) => u.state === 'full').map((u) => u.no);
  const chosen = rows.filter((r) => r.on).length;
  const ok = !!ctx.syllabus && chosen > 0 && !ctx.ended && ctx.free.length >= chosen;
  return (
    <div className={s.form}>
      <section className={s.formSection}>
        <h2 className="heading-md text-primary">Approved syllabus</h2>
        <div className={s.sylCard}>
          <Icon name="file" size={20} />
          <div className={s.sylText}>
            {ctx.syllabus ? (
              <>
                <p className="label-md text-brand">{ctx.syllabus.name}</p>
                <p className="body-sm text-secondary">Version {ctx.syllabus.version} · confirmed {ctx.syllabus.confirmed} · on record for this course</p>
              </>
            ) : (
              <>
                <p className="label-md text-primary">No syllabus on record yet</p>
                <p className="body-sm text-secondary">Every plan is made from the syllabus. Upload it and KAI reads it for you to check.</p>
              </>
            )}
          </div>
          <Button size="sm" icon="upload" onClick={onUpload}>
            Upload syllabus
          </Button>
        </div>
      </section>

      {ctx.syllabus && (
        <section className={s.formSection}>
          <h2 className="heading-md text-primary">
            Units and requirements <span className="body-sm text-secondary">extracted from the syllabus · edit anything</span>
          </h2>
          {open.length ? (
            <div className={s.tableWrap}>
              <table className={s.table}>
                <thead>
                  <tr className="caption-overline text-tertiary">
                    <th scope="col">Plan</th>
                    <th scope="col">Unit</th>
                    <th scope="col">Name</th>
                    <th scope="col">Hours</th>
                    <th scope="col">CO</th>
                    <th scope="col">Topics (one per line)</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.no}>
                      <td>
                        <input type="checkbox" checked={r.on} onChange={(e) => set(r.no, { on: e.target.checked })} aria-label={`Plan ${r.no}`} />
                      </td>
                      <th scope="row" className="label-md text-primary">
                        {r.no}
                      </th>
                      <td>
                        <Input aria-label={`${r.no} name`} value={r.edit.name} onChange={(e) => set(r.no, { name: e.target.value })} />
                      </td>
                      <td>
                        <Input aria-label={`${r.no} hours`} type="number" min={0} width={72} value={String(r.edit.hours)} onChange={(e) => set(r.no, { hours: Math.max(0, parseFloat(e.target.value) || 0) })} />
                      </td>
                      <td>
                        <Input aria-label={`${r.no} course outcomes`} width={88} value={r.edit.co} onChange={(e) => set(r.no, { co: e.target.value })} />
                      </td>
                      <td>
                        <TextArea aria-label={`${r.no} topics, one per line`} rows={3} value={r.edit.topics.join('\n')} onChange={(e) => set(r.no, { topics: e.target.value.split('\n') })} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="body-sm text-secondary">Every unit already has sessions for all its topics, so there is nothing new to plan.</p>
          )}
          {full.length > 0 && open.length > 0 && <p className="body-xs text-secondary">Left out because every topic already has a session: {full.join(', ')}.</p>}
        </section>
      )}

      <section className={s.formSection}>
        <div className={s.datesCard}>
          <h2 className="heading-md text-primary">Teaching dates</h2>
          <p className="body-sm text-secondary">From your timetable and the academic calendar. KAI plans sessions only on these class dates and never adds dates of its own. To change them, update your timetable.</p>
          <dl className={s.datesList}>
            <div>
              <dt className="label-md text-primary">Term</dt>
              <dd className="body-sm text-primary">{ctx.term}</dd>
            </div>
            <div>
              <dt className="label-md text-primary">Weekly classes</dt>
              <dd className="body-sm text-primary">
                <ul>
                  {ctx.classes.split('; ').map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              </dd>
            </div>
            <div>
              <dt className="label-md text-primary">Free classes left</dt>
              <dd className="body-sm text-primary">{ctx.free.length}, after exams and holidays in the academic calendar</dd>
            </div>
          </dl>
        </div>
      </section>

      <div className={s.actions}>
        <Button variant="primary" icon="sparkles" disabled={!ok} onClick={() => onDraft(rows.map((r) => ({ ...r, edit: { ...r.edit, topics: r.edit.topics.map((t) => t.trim()).filter(Boolean) } })))}>
          Draft the plan
        </Button>
        <Button onClick={onCancel}>Cancel</Button>
      </div>
    </div>
  );
}
