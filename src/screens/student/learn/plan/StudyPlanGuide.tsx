import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useBlocker, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { MicButton } from '@/components/kai/MicButton';
import { AttachButton, withAttachments, type Attachment } from '@/components/kai/AttachButton';
import { Icon } from '@/components/Icon';
import { BackLink, Dialog, Input } from '@/components/controls';
import { Chip, cx, Dots, DraftsMenu, guideStyles as s, LeaveModal, reduced, StepRail, TypeText, type RailStep } from '@/components/kai/guide/GuidePieces';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { useKaiLauncher } from '@/layout/KaiContext';
import { dayLabel, type Goal, type PlanTask } from '@/data/student/learn.sample';
import { STUDY_GOALS, STUDY_PREFS, type GoalId } from '@/data/student/studyGuide.sample';
import { learn, learnState, uid, useLearn } from '../store';
import {
  STEP_KEYS,
  STEP_LABEL,
  allCourseInfo,
  chosenTopics,
  cloneAnswers,
  courseOf,
  coursesText,
  defaultCourses,
  defaultTopics,
  emptyAnswers,
  goalLabel,
  interpret,
  nextStep,
  plural,
  prefsText,
  rangeEnd,
  requiredDone,
  rewriteTasks,
  shortName,
  stepFilled,
  stepValue,
  timeInfo,
  timeText,
  topicsOf,
  writePlan,
  type Answers,
  type DraftTask,
  type StepKey,
  type Topic,
  type Written,
} from './studyGuide';
import { removeStudyDraft, saveStudyDraft, stamp, useStudyDrafts, type StudyDraft } from './studyGuide.store';
import { StudyBuild } from './StudyBuild';
import { StudyReview } from './StudyReview';
import g from './studyGuide.module.css';

type CtlType = 'goal' | 'courses' | 'topics' | 'time' | 'prefs' | 'final' | 'gotit' | 'build' | 'ready' | 'added';
type Ctl = { t: CtlType; items?: string[] };
type Item = { id: number; who: 'kai' | 'you' | 'thinking'; text: string; ctl?: Ctl; typed?: boolean; settled?: boolean };
const KEEP: CtlType[] = ['gotit', 'build', 'ready', 'added'];
type Phase = 'collect' | 'build' | 'review' | 'done';
type Cur = StepKey | 'final' | 'build' | 'review' | 'apply' | '';
const GOAL_IDS: GoalId[] = ['midsem', 'catchup', 'assignment', 'weak', 'other'];
const PLAN_PATH = '/student/study-plan';
const addNote = (notes: string, t: string) => (notes ? `${notes.replace(/[.\s]*$/, '')}. ${t}` : t).slice(0, 600);
const STATE_CLASS: Record<Topic['state'], string | undefined> = { weak: g.stWeak, todo: g.stTodo, new: g.stNew, secure: g.stSecure, shaky: g.stWeak, own: undefined };
const STATE_LABEL: Record<Topic['state'], string> = { weak: 'Weak', todo: 'To do', new: 'Not studied yet', secure: 'Secure', shaky: 'Shaky', own: 'Yours' };

/**
 * Study planning with KAI. Route `/student/study-plan/new` (`?goal=midsem|catchup|assignment|weak|other` opens with a
 * goal, `?draft=<id>` reopens an unfinished plan, `?form=1` the form). The student twin of Lesson planning with KAI:
 * 1 Goal · 2 Courses · 3 Topics · 4 Free time · 5 Preferences (optional) · 6 KAI writes it · 7 Review ·
 * 8 Add to my study plan. KAI coaches only: it plans time to study and never does graded work. Study tasks are personal;
 * missing one never changes grades. Nothing goes into My Study Plan until the student adds it.
 */
export function StudyPlanGuide() {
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
  const goal = params.get('goal') as GoalId | null;
  // A new ?goal= from elsewhere (Home, Exams, Ask KAI) starts a fresh chat
  return <Guide key={`${inst.k}-${goal ?? ''}`} draftId={inst.draft} preset={goal && GOAL_IDS.includes(goal) ? goal : null} form={params.get('form') === '1'} onOwnDraft={onOwnDraft} />;
}

function Guide({ draftId: initialDraft, preset, form, onOwnDraft }: { draftId: string | null; preset: GoalId | null; form: boolean; onOwnDraft: (id: string) => void }) {
  usePageBreadcrumb('My Study Plan / Study planning with KAI');
  useKaiLauncher({ context: 'About planning your study', suggestions: ['How much free time do I have this week?', 'Which topics are my weakest?'], offset: 72 });
  const navigate = useNavigate();
  const rm = reduced();
  const liveTasks = useLearn((st) => st.tasks);
  const allDrafts = useStudyDrafts();
  // While a plan is written and reviewed, the study plan as it was at “Create plan” stays the reference
  const frozen = useRef<PlanTask[] | null>(null);

  const [phase, setPhaseState] = useState<Phase>('collect');
  const phaseRef = useRef<Phase>('collect');
  const setPhase = (p: Phase) => {
    phaseRef.current = p;
    setPhaseState(p);
  };
  if (phase === 'collect') frozen.current = liveTasks;
  const existing = frozen.current ?? liveTasks;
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
  const [tasks, setTasksState] = useState<DraftTask[] | null>(null);
  const tasksRef = useRef<DraftTask[] | null>(null);
  const setTasks = (t: DraftTask[] | null) => {
    tasksRef.current = t;
    setTasksState(t);
  };
  const [notes, setNotes] = useState<string[]>([]);
  const [barSaid, setBarSaid] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [numBox, setNumBox] = useState<{ id: number; value: string } | null>(null);
  const [goalBox, setGoalBox] = useState<{ id: number; value: string } | null>(null);
  const [added, setAdded] = useState(0);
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
    const prevGoal = aRef.current.goal;
    const next = cloneAnswers(aRef.current);
    fn(next);
    if (next.goal !== prevGoal && prevGoal !== null) {
      // A new goal changes which courses and topics make sense
      next.courses = defaultCourses(next.goal);
      next.topics = {};
      delete next.done.courses;
      delete next.done.topics;
    }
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
    setGoalBox(null);
    setItems((p) => (p.some((i) => !i.settled) ? p.map((i) => (i.settled ? i : { ...i, settled: true })) : p));
  };
  const typedDone = useCallback((id: number) => setItems((p) => p.map((i) => (i.id === id ? { ...i, typed: true } : i))), []);

  /* ── Questions ── */
  const question = (key: Cur, x: Answers): [string, Ctl | undefined] => {
    if (key === 'goal') return ['What do you want this plan to do? I picked the one your deadlines point to.', { t: 'goal' }];
    if (key === 'courses') {
      const sug = allCourseInfo(x.goal).filter((c) => c.suggested && !c.disabled).length;
      return [sug ? `I ticked the courses that need it most, from your results and exam dates. Untick any you don't want in this plan, or tick others.` : 'Which courses should this plan cover? Tick at least one.', { t: 'courses' }];
    }
    if (key === 'topics') return ["Here is what I'll plan in each course, from your own results and class progress. Weak topics get the most time. Edit a course to add or remove topics.", { t: 'topics' }];
    if (key === 'time') return [timeText(x, timeInfo(x, learnState().tasks)), { t: 'time' }];
    if (key === 'prefs') return [`${requiredDone(x) ? 'I have what I need, so you can create the plan now. ' : ''}How do you like to study? Pick any, or type it in your own words.`, { t: 'prefs' }];
    return ["That's everything. Here is what I'll plan:", { t: 'final' }];
  };

  const ask = (key0: Cur) => {
    let key = key0;
    if (key === 'final' && !requiredDone(aRef.current)) key = nextStep(aRef.current);
    if (key === 'courses' && !aRef.current.courses.length && !aRef.current.done.courses) upd((x) => void (x.courses = defaultCourses(x.goal)), false);
    settle();
    setCurrent(key);
    const [t, ctl] = question(key, aRef.current);
    kai(t, ctl);
  };
  const askNext = () => ask(nextStep(aRef.current));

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
    const d = initialDraft ? allDrafts.find((x) => x.id === initialDraft) : undefined;
    if (d) {
      const x = cloneAnswers(d.answers);
      aRef.current = x;
      setA(x);
      if (d.status === 'ready' && d.tasks) {
        setTasks(d.tasks);
        setNotes(d.notes ?? []);
        setPhase('review');
        setCurrent('review');
        kai(`Welcome back to your plan for “${goalLabel(x)}”. I wrote it on ${d.savedAt}, and it is below as you left it. Nothing goes into your study plan until you add it.`, { t: 'ready' });
        return;
      }
      kai(`Welcome back to your plan for “${goalLabel(x) || 'your study'}”. Your answers are as you left them; let's carry on.`);
    } else {
      if (preset) {
        const x = { ...emptyAnswers(), goal: preset, courses: defaultCourses(preset), done: { goal: preset !== 'other' } };
        aRef.current = x;
        setA(x);
      }
      const what: Record<GoalId, string> = { midsem: 'the end-sems (from Wed 27 Jan)', catchup: 'catching up on Operating Systems', assignment: 'your assignments', weak: 'a weak topic', other: 'what you have in mind' };
      kai(`Let's plan your study for ${preset ? what[preset] : 'the next few weeks'}. I'll use your timetable, deadlines and your own results, and ask a few quick things. You can also just type what you want.`);
    }
    askNext();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ── Auto-scroll ── */
  useEffect(() => {
    const last = feedRef.current?.lastElementChild as HTMLElement | null;
    if (!last || form) return;
    const r = last.getBoundingClientRect();
    if (r.bottom > window.innerHeight - 120 || r.top < 0) last.scrollIntoView({ block: 'end', behavior: rm ? 'auto' : 'smooth' });
  }, [items, form, rm]);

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
    if (phaseRef.current === 'review' && tasksRef.current) {
      const r = rewriteTasks(tasksRef.current, () => true, t, aRef.current, learnState().tasks);
      setTasks(r.tasks);
      setDirty(true);
      setSaved('');
      setBarSaid(r.said);
      kai(`${r.said} Open a task to check it.`);
      return;
    }
    if (phaseRef.current === 'done') {
      kai('This plan is already in My Study Plan. Change a task there, or start a new plan.');
      return;
    }
    const x = aRef.current;
    // Something else: the typed text is the goal
    if (current === 'goal' && goalBox) {
      upd((y) => {
        y.goal = 'other';
        y.goalText = t.slice(0, 80);
      });
      return answer('goal', t);
    }
    const out = interpret(t, x);
    if (out.yes) {
      if (current === 'goal' && x.goal) return answer('goal', goalLabel(x));
      if (current === 'courses' && x.courses.length) return answer('courses', coursesText(x.courses));
      if (current === 'topics') return answer('topics', 'Looks right');
      if (current === 'time') return answer('time', 'OK, use this');
      if (current === 'prefs') return answer('prefs', prefsText(x) || 'Nothing special');
      if (current === 'final') return create();
    }
    if (!out.apply) {
      if (out.question) {
        kai(out.question);
        setCurrent('');
        return;
      }
      upd((y) => {
        y.notes = addNote(y.notes, t);
        y.done.prefs = true;
        y.inferred.prefs = true;
      });
      kai("I'll keep that as a note for when I write the plan.");
      return askNext();
    }
    upd((y) => {
      out.apply!(y);
      out.keys.forEach((k) => (y.inferred[k] = true));
    });
    kai('Got it:', { t: 'gotit', items: out.understood });
    askNext();
  };

  /* ── 6 · KAI writes it ── */
  const create = () => {
    if (!requiredDone(aRef.current) || phaseRef.current !== 'collect') return;
    const w = writePlan(aRef.current, learnState().tasks);
    setWritten(w);
    setTasks(w.tasks);
    setNotes(w.notes);
    setPhase('build');
    setCurrent('build');
    setDirty(true);
    setSaved('');
    settle();
    kai("Starting now. I'll place each block in your free time in front of you.", { t: 'build' });
  };
  const finishBuild = () => {
    setPhase('review');
    setCurrent('review');
    const ts = tasksRef.current ?? [];
    kai(
      ts.length
        ? `Done. Here is your plan: ${plural(ts.length, 'study task')} for ${coursesText([...new Set(ts.map((t) => t.courseId))])}, from ${dayLabel(ts[0].iso)} to ${dayLabel(ts[ts.length - 1].iso)}. It is below; nothing goes into your study plan until you add it.`
        : "I couldn't find free time for any block in that window. Choose more hours or fewer courses, and I'll try again.",
      { t: 'ready' },
    );
    later(() => document.getElementById('lp-review')?.scrollIntoView({ block: 'start', behavior: rm ? 'auto' : 'smooth' }), 1200);
  };

  /* ── 8 · Add to my study plan ── */
  const apply = () => {
    const ts = tasksRef.current;
    const x = aRef.current;
    if (!ts?.length) return;
    const end = rangeEnd(x);
    const goal: Goal = {
      id: uid('g'),
      title: goalLabel(x),
      courseId: x.courses[0] ?? 'cs-601',
      kind: x.goal === 'midsem' ? 'exam' : (x.goal ?? 'custom'),
      target: end,
      mins: x.prefs.includes('short') ? 30 : 45,
      days: [],
      format: 'Planned with KAI',
      crit: `Do the planned study tasks by ${dayLabel(end)}`,
      status: 'active',
    };
    const out: PlanTask[] = ts.map((t) => ({ id: uid('kt'), title: t.title, iso: t.iso, time: t.time, mins: t.mins, kind: x.goal === 'midsem' ? 'exam' : 'goal', course: courseOf(t.courseId)?.code, goalId: goal.id, to: t.to, kai: true, type: t.type }));
    learn.addGoal(goal);
    learn.addTasks(out);
    if (draftIdRef.current) removeStudyDraft(draftIdRef.current);
    setAdded(out.length);
    setConfirmOpen(false);
    setPhase('done');
    setCurrent('');
    setDirty(false);
    settle();
    you('Add to my study plan');
    kai(`Added. ${plural(out.length, 'task')} ${out.length === 1 ? 'is' : 'are'} in My Study Plan, marked “Planned with KAI”. Your classes and other tasks were not changed, and missing a task never changes your grades.`, { t: 'added' });
  };

  /* ── Drafts ── */
  const hasAny = (x: Answers) => Boolean(x.goal || x.courses.length || x.notes || x.prefs.length);
  const saveDraft = (updateUrl = true) => {
    const id = draftIdRef.current ?? `sg${Date.now().toString(36)}`;
    const d: StudyDraft = { id, savedAt: stamp(), at: Date.now(), answers: cloneAnswers(aRef.current), status: tasksRef.current && phaseRef.current !== 'collect' ? 'ready' : 'collecting', tasks: phaseRef.current !== 'collect' ? tasksRef.current : null, notes };
    saveStudyDraft(d);
    draftIdRef.current = id;
    setDraftId(id);
    onOwnDraft(id);
    setDirty(false);
    setSaved('Saved. Continue any time from “Your unfinished plans”.');
    if (updateUrl) navigate({ search: form ? `?form=1&draft=${id}` : `?draft=${id}` }, { replace: true });
  };
  const drafts = allDrafts.filter((d) => d.id !== draftId);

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
  const draftFromForm = (x: Answers) => {
    const next = cloneAnswers(x);
    next.done = { goal: true, courses: true, topics: true, time: true, prefs: true };
    next.inferred = {};
    aRef.current = next;
    setA(next);
    setDirty(true);
    navigate({ search: draftIdRef.current ? `?draft=${draftIdRef.current}` : '' });
    settle();
    you('Draft the plan from the form');
    create();
  };

  /* ── Controls inside KAI's messages ── */
  const renderCtl = (it: Item): ReactNode => {
    const ctl = it.ctl!;
    switch (ctl.t) {
      case 'goal': {
        const box = goalBox?.id === it.id ? goalBox : null;
        return (
          <>
            <div className={s.chips} role="group" aria-label="Goal">
              {STUDY_GOALS.map((goal) => (
                <Chip
                  key={goal.id}
                  toggle
                  compact={false}
                  on={a.goal === goal.id}
                  suggested={goal.suggested && !a.done.goal}
                  label={goal.label}
                  reason={goal.id === 'other' ? goal.why : <><strong>Why:</strong> {goal.why}</>}
                  onClick={() => {
                    if (goal.id === 'other') return setGoalBox({ id: it.id, value: a.goal === 'other' ? a.goalText : '' });
                    upd((x) => void (x.goal = goal.id));
                    answer('goal', goal.label);
                  }}
                />
              ))}
            </div>
            {box && (
              <form
                className={s.numRow}
                onSubmit={(e) => {
                  e.preventDefault();
                  const v = box.value.trim();
                  if (!v) return;
                  upd((x) => {
                    x.goal = 'other';
                    x.goalText = v.slice(0, 80);
                  });
                  answer('goal', v);
                }}
              >
                <Input aria-label="Your goal" placeholder="e.g. Get ready for the CN quiz on Friday" value={box.value} onChange={(e) => setGoalBox({ id: it.id, value: e.target.value })} autoFocus width={340} />
                <Button size="sm" variant="primary" type="submit" disabled={!box.value.trim()}>
                  Use this goal
                </Button>
              </form>
            )}
          </>
        );
      }
      case 'courses': {
        const info = allCourseInfo(a.goal);
        return (
          <>
            <div className={s.chips} role="group" aria-label="Courses to plan">
              {info.map((c) => (
                <Chip
                  key={c.id}
                  toggle
                  on={a.courses.includes(c.id)}
                  disabled={!!c.disabled}
                  suggested={c.suggested && !c.disabled && !a.done.courses}
                  label={`${c.code} · ${c.name}`}
                  reason={c.reason}
                  onClick={() =>
                    upd((x) => {
                      x.courses = x.courses.includes(c.id) ? x.courses.filter((v) => v !== c.id) : info.filter((v) => v.id === c.id || x.courses.includes(v.id)).map((v) => v.id);
                      delete x.done.topics;
                      delete x.inferred.courses;
                    })
                  }
                />
              ))}
            </div>
            <div className={s.actions}>
              <Button size="sm" variant="primary" disabled={!a.courses.length} onClick={() => answer('courses', coursesText(aRef.current.courses))}>
                Continue
              </Button>
            </div>
            {!a.courses.length && (
              <p className={cx('body-sm', s.hint)} role="alert">
                Tick at least one course.
              </p>
            )}
          </>
        );
      }
      case 'topics':
        return (
          <>
            <div className={s.unitCards}>
              {a.courses.map((c) => (
                <TopicCard
                  key={c}
                  a={a}
                  courseId={c}
                  onSave={(ids, extra) =>
                    upd((x) => {
                      x.extra[c] = extra;
                      x.topics[c] = ids;
                      delete x.inferred.topics;
                    })
                  }
                />
              ))}
            </div>
            <div className={s.actions}>
              <Button size="sm" variant="primary" disabled={!a.courses.some((c) => chosenTopics(c, a).length)} onClick={() => answer('topics', 'Looks right')}>
                Looks right
              </Button>
            </div>
          </>
        );
      case 'time': {
        const ti = timeInfo(a, existing);
        const box = numBox?.id === it.id ? numBox : null;
        return (
          <>
            <div className={s.chips} role="group" aria-label="How much time">
              <Chip
                toggle
                on={a.time.mode === 'auto'}
                suggested={a.time.mode === 'auto'}
                label={`About ${ti.sugWeekH} h a week, from what's left`}
                reason={`${ti.freeWeekH} h free a week · ${plural(ti.days, 'day')} until ${dayLabel(ti.end)}`}
                onClick={() => {
                  upd((x) => void (x.time = { ...x.time, mode: 'auto' }));
                  answer('time', 'OK, use this');
                }}
              />
              <Chip toggle on={a.time.mode === 'day'} label="Choose hours a day" reason={`Up to about ${ti.maxDayH} h on your freest day`} onClick={() => setNumBox({ id: it.id, value: String(a.time.hoursDay) })} />
            </div>
            {box && (
              <form
                className={s.numRow}
                onSubmit={(e) => {
                  e.preventDefault();
                  const n = Math.max(0.5, Math.min(8, Math.round((parseFloat(box.value) || 0) * 2) / 2));
                  upd((x) => {
                    x.time = { mode: 'day', hoursDay: n };
                    x.done.time = true;
                    delete x.inferred.time;
                  });
                  settle();
                  you(`${n} h a day`);
                  ask('time');
                }}
              >
                <Input aria-label="Hours a day" type="number" min={0.5} max={8} step={0.5} value={box.value} onChange={(e) => setNumBox({ id: it.id, value: e.target.value })} autoFocus width={120} />
                <Button size="sm" variant="primary" type="submit">
                  Use this number
                </Button>
              </form>
            )}
            {a.time.mode === 'day' && a.done.time && (
              <div className={s.actions}>
                <Button size="sm" variant="primary" onClick={() => answer('time', 'OK, use this')}>
                  OK, use this
                </Button>
                {!ti.fits && (
                  <Button
                    size="sm"
                    onClick={() => {
                      upd((x) => {
                        delete x.done.courses;
                        delete x.done.topics;
                      });
                      settle();
                      you('Choose fewer courses');
                      ask('courses');
                    }}
                  >
                    Choose fewer courses
                  </Button>
                )}
              </div>
            )}
          </>
        );
      }
      case 'prefs':
        return (
          <>
            <div className={s.chips} role="group" aria-label="How you like to study">
              {STUDY_PREFS.map((p) => (
                <Chip key={p.id} toggle compact on={a.prefs.includes(p.id)} label={p.label} onClick={() => upd((x) => void (x.prefs = x.prefs.includes(p.id) ? x.prefs.filter((v) => v !== p.id) : STUDY_PREFS.map((q) => q.id).filter((v) => v === p.id || x.prefs.includes(v))))} />
              ))}
            </div>
            <div className={s.actions}>
              <Button size="sm" variant="primary" onClick={() => answer('prefs', prefsText(aRef.current) || 'Nothing special')}>
                Continue
              </Button>
              <button type="button" className={cx('label-md', s.linkBtn)} onClick={() => answer('prefs', 'Nothing special')}>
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
                const v = stepValue(a, k, existing);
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
            {(ctl.items ?? []).map((x, i) => (
              <li key={i} className="body-md">
                {x}
              </li>
            ))}
          </ul>
        );
      case 'build':
        return written ? <StudyBuild written={written} onFinish={finishBuild} /> : null;
      case 'ready':
        return (
          <button type="button" className={cx('label-md', s.linkBtn)} onClick={() => document.getElementById('lp-review')?.scrollIntoView({ block: 'start', behavior: rm ? 'auto' : 'smooth' })}>
            ↓ Go to the plan
          </button>
        );
      case 'added':
        return (
          <div className={s.actions}>
            <Button size="sm" variant="primary" to={PLAN_PATH}>
              Open My Study Plan
            </Button>
          </div>
        );
      default:
        return null;
    }
  };

  /* ── Rail ── */
  const steps: RailStep[] = [
    ...STEP_KEYS.map((k) => ({ key: k, label: STEP_LABEL[k], optional: k === 'prefs', value: stepValue(a, k, existing), filled: stepFilled(a, k) || (phase !== 'collect' && k !== 'prefs'), inferred: !!a.inferred[k] })),
    { key: 'build', label: 'KAI writes it', later: true, value: tasks && phase !== 'build' ? `${plural(tasks.length, 'task')} placed` : '', filled: phase === 'review' || phase === 'done' },
    { key: 'review', label: 'Review', later: true, value: phase === 'done' ? 'Checked by you' : '', filled: phase === 'done' },
    { key: 'apply', label: 'Add to my study plan', later: true, value: phase === 'done' ? `${plural(added, 'task')} added` : '', filled: phase === 'done' },
  ];
  const ready = requiredDone(a);
  const canSave = phase !== 'done' && phase !== 'build' && (phase === 'review' ? dirty : hasAny(a) && (dirty || !draftId));

  const rail = (
    <StepRail steps={steps} current={confirmOpen ? 'apply' : current} clickable={(st) => !st.later && phase === 'collect'} onPick={(k) => ask(k as Cur)}>
      {phase === 'collect' || phase === 'build' ? (
        <button type="button" className={cx('label-md', s.create, ready && phase === 'collect' && s.createReady)} disabled={!ready || phase !== 'collect'} onClick={create} title={ready ? undefined : 'Answer Goal, Courses, Topics and Free time first'}>
          <Icon name="sparkles" size={16} />
          Create plan
        </button>
      ) : phase === 'review' ? (
        <Button variant="primary" className={s.full} disabled={!tasks?.length} onClick={() => setConfirmOpen(true)}>
          Add to my study plan
        </Button>
      ) : (
        <Button variant="primary" className={s.full} to={PLAN_PATH}>
          Open My Study Plan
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
    </StepRail>
  );

  const firstUntyped = items.findIndex((i) => i.who === 'kai' && !i.typed);
  const visible = firstUntyped < 0 ? items : items.slice(0, firstUntyped + 1);
  const rows = tasks ?? [];
  const byCourse = [...new Set(rows.map((t) => t.courseId))];

  return (
    <div className={s.page}>
      <BackLink to={PLAN_PATH}>My Study Plan</BackLink>
      <div className={s.head}>
        <span className={s.runAvatar} aria-hidden="true">
          <Icon name="sparkles" size={20} />
        </span>
        <div className={s.headText}>
          <h1 className="heading-md text-primary">Study planning with KAI</h1>
          <p className="body-sm text-secondary">From your timetable, deadlines and results</p>
        </div>
        <div className={s.meta}>
          {drafts.length > 0 && (
            <DraftsMenu
              intro="Study plans you started that are not in My Study Plan yet."
              rows={drafts.map((d) => ({
                id: d.id,
                title: `${goalLabel(d.answers) || 'No goal yet'}${d.answers.courses.length ? ` · ${coursesText(d.answers.courses)}` : ''}`,
                ready: d.status === 'ready',
                meta: `${d.status === 'ready' ? 'Plan written, not added yet' : 'Answers saved, plan not created yet'} · ${d.savedAt}`,
              }))}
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
        <StudyForm a={a} onDraft={draftFromForm} onCancel={() => navigate(PLAN_PATH)} />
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
                        <Dots />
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

            {tasks && (phase === 'review' || phase === 'done') && (
              <StudyReview
                a={a}
                tasks={tasks}
                notes={notes}
                existing={existing}
                readOnly={phase === 'done'}
                onChange={(next, said) => {
                  setTasks(next);
                  setBarSaid(said);
                  setDirty(true);
                  setSaved('');
                }}
                bar={
                  phase === 'done'
                    ? {
                        text: `Added to My Study Plan. ${plural(added, 'task')}, marked “Planned with KAI”.`,
                        actions: (
                          <>
                            {new URLSearchParams(location.hash.split('?')[1] ?? '').get('from') === 'exams' && (
                              <Button size="sm" to="/student/exams">
                                Back to Exams
                              </Button>
                            )}
                            <Button size="sm" variant="primary" to={PLAN_PATH}>
                              Open My Study Plan
                            </Button>
                          </>
                        ),
                      }
                    : {
                        text: rows.length
                          ? `Here is your plan: ${plural(rows.length, 'study task')} for ${coursesText(byCourse)}, from ${dayLabel(rows[0].iso)} to ${dayLabel(rows[rows.length - 1].iso)}, only in your free time. Open a task to read or edit it, or ask me to rewrite the plan.`
                          : 'No task fitted in your free time. Go back and choose more hours or fewer courses.',
                        next: (
                          <>
                            {barSaid && <span className="text-ai"><Icon name="sparkles" size={12} /> {barSaid} </span>}
                            When it looks right, add it and the tasks go into My Study Plan, marked “Planned with KAI”. Your classes stay as they are, and missing a task never changes your grades.
                          </>
                        ),
                        actions: (
                          <>
                            <Button size="sm" variant="primary" disabled={!rows.length} onClick={() => setConfirmOpen(true)}>
                              Add to my study plan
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
                placeholder={phase === 'review' ? 'Tell KAI what to change, e.g. “no study on Sunday”' : 'Type what you want, e.g. “only OS and DBMS, 1 hour a day, evenings”'}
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
        title={`Add ${plural(rows.length, 'task')} to My Study Plan?`}
        description="They go into My Study Plan, marked “Planned with KAI”. Your classes and other tasks stay as they are."
        footer={
          <>
            <Button onClick={() => setConfirmOpen(false)}>Cancel</Button>
            <Button variant="primary" onClick={apply}>
              Add to my study plan
            </Button>
          </>
        }
      >
        <ul className={s.summary}>
          {byCourse.map((c) => (
            <li key={c} className="body-sm">
              {shortName(c)}: {plural(rows.filter((t) => t.courseId === c).length, 'task')}
            </li>
          ))}
          {rows.length > 0 && (
            <li className="body-sm">
              Dates: {dayLabel(rows[0].iso)} to {dayLabel(rows[rows.length - 1].iso)}, in free time only
            </li>
          )}
          <li className="body-sm">Personal study tasks: missing one never changes your grades</li>
        </ul>
      </Dialog>

      {blocker.state === 'blocked' && (
        <LeaveModal
          title={phase === 'build' || phase === 'review' ? 'Save this plan as a draft?' : 'Save as draft?'}
          body={phase === 'build' || phase === 'review' ? 'The plan KAI wrote waits in “Your unfinished plans” until you add it to your study plan.' : 'Keep your answers and continue this plan later from “Your unfinished plans”.'}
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

/** Step 3: one course's topics with the reason for each, and an inline edit to add or remove topics. */
function TopicCard({ a, courseId, onSave }: { a: Answers; courseId: string; onSave: (ids: string[], extra: string[]) => void }) {
  const all = topicsOf(courseId, a);
  const chosen = chosenTopics(courseId, a);
  const [editing, setEditing] = useState(false);
  const [ids, setIds] = useState<string[]>(chosen.map((t) => t.id));
  const [extra, setExtra] = useState<string[]>(a.extra[courseId] ?? []);
  const [add, setAdd] = useState('');
  const c = courseOf(courseId);
  const head = (
    <div className={s.unitCardHead}>
      <p className="heading-sm text-primary">
        {c?.code} · {c?.title}
      </p>
      <p className="body-xs text-secondary">{plural(chosen.length, 'topic')} in this plan</p>
    </div>
  );
  if (editing) {
    const list = topicsOf(courseId, { goal: a.goal, extra: { [courseId]: extra } });
    return (
      <form
        className={s.unitCard}
        onSubmit={(e) => {
          e.preventDefault();
          onSave(ids, extra);
          setEditing(false);
        }}
      >
        {head}
        <ul className={g.topicRows}>
          {list.map((t) => (
            <li key={t.id} className={g.topicRow}>
              <input type="checkbox" id={`tp-${courseId}-${t.id}`} checked={ids.includes(t.id)} onChange={(e) => setIds((l) => (e.target.checked ? [...l, t.id] : l.filter((x) => x !== t.id)))} />
              <label htmlFor={`tp-${courseId}-${t.id}`} className="body-sm text-primary">
                {t.label}
              </label>
              <span className="body-xs text-secondary">{t.reason}</span>
            </li>
          ))}
        </ul>
        <div className={g.addRow}>
          <Input aria-label={`Add a topic to ${c?.title}`} placeholder="Add a topic, e.g. Banker’s algorithm" value={add} onChange={(e) => setAdd(e.target.value)} width={280} />
          <Button
            size="sm"
            icon="plus"
            disabled={!add.trim()}
            onClick={() => {
              const v = add.trim().slice(0, 60);
              setExtra((l) => [...new Set([...l, v])]);
              setIds((l) => [...new Set([...l, `x:${v}`])]);
              setAdd('');
            }}
          >
            Add topic
          </Button>
        </div>
        <div className={s.actions}>
          <Button size="sm" variant="primary" type="submit" disabled={!ids.length}>
            Done
          </Button>
          {!ids.length && <span className={cx('body-sm', s.hint)}>Keep at least one topic.</span>}
        </div>
      </form>
    );
  }
  return (
    <div className={s.unitCard}>
      {head}
      <ul className={g.topicRows}>
        {chosen.map((t) => (
          <li key={t.id} className={g.topicRow}>
            <span className="body-sm text-primary">{t.label}</span>
            <span className={cx('label-sm', g.topicState, STATE_CLASS[t.state])}>{STATE_LABEL[t.state]}</span>
            <span className="body-xs text-secondary">{t.reason.replace(/^(Weak|Shaky|Secure|Not studied yet) · /, '')}</span>
          </li>
        ))}
        {all.length > chosen.length && <li className="body-xs text-tertiary">{plural(all.length - chosen.length, 'more topic')} left out</li>}
      </ul>
      <button
        type="button"
        className={cx('label-sm', s.linkBtn)}
        onClick={() => {
          setIds(chosen.map((t) => t.id));
          setExtra(a.extra[courseId] ?? []);
          setEditing(true);
        }}
      >
        ✎ Edit
      </button>
    </div>
  );
}

/** `?form=1`: the same inputs as a form. “Draft the plan” runs the same build as the chat. */
function StudyForm({ a, onDraft, onCancel }: { a: Answers; onDraft: (x: Answers) => void; onCancel: () => void }) {
  const [x, setX] = useState<Answers>(() => {
    const y = cloneAnswers(a);
    if (!y.goal) y.goal = 'midsem';
    if (!y.courses.length) y.courses = defaultCourses(y.goal);
    return y;
  });
  const existing = useLearn((st) => st.tasks);
  const set = (fn: (y: Answers) => void) =>
    setX((p) => {
      const y = cloneAnswers(p);
      fn(y);
      return y;
    });
  const info = allCourseInfo(x.goal);
  const ti = timeInfo(x, existing);
  const ok = !!x.goal && (x.goal !== 'other' || !!x.goalText.trim()) && x.courses.length > 0 && x.courses.some((c) => chosenTopics(c, x).length);
  return (
    <div className={s.form}>
      <section className={s.formSection}>
        <h2 className="heading-md text-primary">Goal</h2>
        <div className={s.chips} role="radiogroup" aria-label="Goal">
          {STUDY_GOALS.map((goal) => (
            <Chip
              key={goal.id}
              toggle
              on={x.goal === goal.id}
              suggested={goal.suggested}
              label={goal.label}
              reason={goal.why}
              onClick={() =>
                set((y) => {
                  if (y.goal !== goal.id) {
                    y.goal = goal.id;
                    y.courses = defaultCourses(goal.id);
                    y.topics = {};
                  }
                })
              }
            />
          ))}
        </div>
        {x.goal === 'other' && <Input aria-label="Your goal" placeholder="Your goal in a few words" value={x.goalText} onChange={(e) => set((y) => void (y.goalText = e.target.value.slice(0, 80)))} width={360} />}
      </section>

      <section className={s.formSection}>
        <h2 className="heading-md text-primary">
          Courses <span className="body-sm text-secondary">tick the ones this plan covers</span>
        </h2>
        <div className={s.chips} role="group" aria-label="Courses">
          {info.map((c) => (
            <Chip key={c.id} toggle on={x.courses.includes(c.id)} disabled={!!c.disabled} label={`${c.code} · ${c.name}`} reason={c.reason} onClick={() => set((y) => void (y.courses = y.courses.includes(c.id) ? y.courses.filter((v) => v !== c.id) : info.filter((v) => v.id === c.id || y.courses.includes(v.id)).map((v) => v.id)))} />
          ))}
        </div>
        {!x.courses.length && (
          <p className={cx('body-sm', s.hint)} role="alert">
            Tick at least one course.
          </p>
        )}
      </section>

      {x.courses.length > 0 && (
        <section className={s.formSection}>
          <h2 className="heading-md text-primary">
            Topics <span className="body-sm text-secondary">from your own results and class progress · weak topics get the most time</span>
          </h2>
          <div className={g.formGrid}>
            {x.courses.map((c) => {
              const ids = x.topics[c] ?? defaultTopics(c, x);
              return (
                <div key={c} className={s.unitCard}>
                  <p className="heading-sm text-primary">{shortName(c)}</p>
                  <ul className={g.topicRows}>
                    {topicsOf(c, x).map((t) => (
                      <li key={t.id} className={g.topicRow}>
                        <input type="checkbox" id={`ft-${c}-${t.id}`} checked={ids.includes(t.id)} onChange={(e) => set((y) => void (y.topics[c] = e.target.checked ? [...ids, t.id] : ids.filter((v) => v !== t.id)))} />
                        <label htmlFor={`ft-${c}-${t.id}`} className="body-sm text-primary">
                          {t.label}
                        </label>
                        <span className={cx('label-sm', g.topicState, STATE_CLASS[t.state])}>{STATE_LABEL[t.state]}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section className={s.formSection}>
        <div className={s.datesCard}>
          <h2 className="heading-md text-primary">Free time</h2>
          <p className="body-sm text-secondary">
            From your timetable: about {ti.freeWeekH} h free a week until {dayLabel(ti.end)}, after classes, labs and events. KAI puts study blocks only in free time and never moves your classes.
          </p>
          <div className={s.chips} role="radiogroup" aria-label="How much time">
            <Chip toggle on={x.time.mode === 'auto'} label={`About ${ti.sugWeekH} h a week, from what's left`} onClick={() => set((y) => void (y.time = { ...y.time, mode: 'auto' }))} />
            <Chip toggle on={x.time.mode === 'day'} label="Choose hours a day" onClick={() => set((y) => void (y.time = { ...y.time, mode: 'day' }))} />
          </div>
          {x.time.mode === 'day' && (
            <label className={s.numRow}>
              <Input aria-label="Hours a day" type="number" min={0.5} max={8} step={0.5} width={120} value={String(x.time.hoursDay)} onChange={(e) => set((y) => void (y.time.hoursDay = Math.max(0.5, Math.min(8, parseFloat(e.target.value) || 0.5))))} />
              <span className="body-sm text-secondary">hours a day</span>
            </label>
          )}
          <p className={cx('body-sm', ti.fits ? 'text-success' : 'text-warning')}>{ti.fits ? 'Everything fits in that time.' : 'Not everything fits: weak topics go first and secure ones become quick recaps.'}</p>
        </div>
      </section>

      <section className={s.formSection}>
        <h2 className="heading-md text-primary">
          Preferences <span className="body-sm text-secondary">optional</span>
        </h2>
        <div className={s.chips} role="group" aria-label="Preferences">
          {STUDY_PREFS.map((p) => (
            <Chip key={p.id} toggle compact on={x.prefs.includes(p.id)} label={p.label} onClick={() => set((y) => void (y.prefs = y.prefs.includes(p.id) ? y.prefs.filter((v) => v !== p.id) : [...y.prefs, p.id]))} />
          ))}
        </div>
      </section>

      <div className={s.actions}>
        <Button variant="primary" icon="sparkles" disabled={!ok} onClick={() => onDraft(x)}>
          Draft the plan
        </Button>
        <Button onClick={onCancel}>Cancel</Button>
      </div>
      <p className="body-xs text-tertiary">
        Want one quick goal for Data Structures instead? <Link to="/student/study-plan?wizard=choose">Use the 3-step goal form</Link>.
      </p>
    </div>
  );
}
