import { Icon } from '@/components/Icon';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useBlocker, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Input, SelectField } from '@/components/controls';
import { Badge } from '@/components/primitives';
import { AgentLoader, AgentNote, AgentResult, AgentThread, AgentWorkspace, KaiBullets, KaiMsg, KaiThinking, MeMsg, useKaiPace } from '@/components/kai/AgentWorkspace';
import { Chip, cx, DraftsMenu, guideStyles as gs, LeaveModal } from '@/components/kai/guide/GuidePieces';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { useKaiLauncher } from '@/layout/KaiContext';
import { dayLabel, TODAY_ISO, type PlanTask } from '@/data/student/learn.sample';
import { blockers, courseMarks, GRADES, marksOf, sem7Prereq, topicGoals, type Grade } from '@/data/student/goals.sample';
import { examPapers } from '@/data/student/exams.sample';
import { drives, seedInterviews } from '@/data/student/placements.sample';
import { sem7Courses, nextSem } from '@/data/student/results.sample';
import { learn, uid, useLearn } from '@/screens/student/learn/store';
import {
  bandByGrade,
  bandOf,
  candidatesFor,
  courseState,
  deadlineOptions,
  defaultDeadline,
  draftActions,
  feelFromMarks,
  fmt1,
  KIND_META,
  linkedOwner,
  needFor,
  nowGrade,
  parseGoalText,
  planTasks,
  plural,
  proposeGrades,
  SEM_LABEL,
  SGPA_NOW,
  sgpaOf,
  subjectPlanFor,
  titleOf,
  unitsOf,
} from './model';
import { UnitCards } from './GoalParts';
import { goalPath } from './GoalsHub';
import type { ChatDraft, ChatStep, Feel, GoalAction, GoalChatDraft, StudentGoal, SubjectPlan } from './types';
import s from './goals.module.css';

const HUB = '/student/progress?tab=goals';
const RAIL = ['Goal type', 'Target', 'Subjects', 'What’s in the way', 'Your time', 'KAI drafts', 'Confirm'];
const STEP_ORDER: ChatStep[] = ['type', 'target', 'subjects', 'blockers', 'time'];
const FEELS: { id: Feel; label: string }[] = [
  { id: 'confident', label: 'Confident' },
  { id: 'okay', label: 'Okay' },
  { id: 'struggling', label: 'Struggling' },
];
type Phase = 'collect' | 'build' | 'review' | 'done';
type Turn = { id: number; who: 'kai' | 'me'; node: ReactNode };

/** A subject is at risk when its grade has to go up and it feels hard or needs over 80% on what is left. */
const atRisk = (id: string, v: SubjectPlan) => !v.keep && bandByGrade(v.grade).min > courseState(marksOf(id)!).nowPct && (v.feel === 'struggling' || needFor(marksOf(id)!, v.grade) > 80 || (marksOf(id)!.attended / marksOf(id)!.held) < 0.75);
const applies = (d: ChatDraft, st: ChatStep) => (st === 'subjects' ? d.kind === 'sgpa' || d.kind === 'grade' : st === 'blockers' ? d.kind !== 'habit' && d.kind !== 'placement' && d.kind !== 'custom' : true);
const nextOf = (d: ChatDraft): ChatStep | null => STEP_ORDER.find((st) => applies(d, st) && !d.done[st]) ?? null;
const emptyDraft = (): ChatDraft => ({ done: {}, inferred: {} });
const stampNow = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${String(d.getFullYear()).slice(2)}, ${p(d.getHours())}:${p(d.getMinutes())}`;
};
const sem7Sgpa = (subj: Record<string, SubjectPlan>) => sem7Courses.reduce((n, c) => n + c.credits * bandByGrade(subj[c.code]?.grade ?? 'A').pts, 0) / nextSem.credits;
const sem7Default = (target: number): Record<string, SubjectPlan> =>
  Object.fromEntries(
    sem7Courses.map((c) => {
      const p = sem7Prereq[c.code];
      const pct = p.from.reduce((n, id) => n + courseState(marksOf(id)!).nowPct, 0) / p.from.length;
      const g = (target > 9 ? (c.fit >= 0.8 ? 'O' : 'A+') : c.fit >= 0.85 ? 'A+' : 'A') as Grade;
      return [c.code, { grade: g, feel: pct >= 85 ? 'confident' : pct < 72 ? 'struggling' : 'okay' }];
    }),
  );
const subjectsSgpa = (d: ChatDraft) => {
  const subj = d.subjects ?? {};
  if (d.term === 7) return sem7Sgpa(subj);
  return sgpaOf(Object.fromEntries(courseMarks.map((c) => [c.id, subj[c.id]?.keep ? nowGrade(c) : subj[c.id]?.grade ?? nowGrade(c)])) as Record<string, Grade>);
};
const asGoal = (d: ChatDraft, id: string, createdAt: string): StudentGoal => ({
  id,
  kind: d.kind ?? 'custom',
  by: 'kai',
  title: titleOf(d),
  target: d.target ?? 0,
  term: d.term,
  courseId: d.courseId,
  topic: d.topic,
  company: d.company,
  text: d.text,
  check: d.check,
  deadline: d.deadline ?? defaultDeadline(d),
  hoursWeek: d.hoursWeek ?? 6,
  days: d.days,
  subjects: d.subjects,
  blockers: d.blockers,
  state: 'active',
  createdAt,
  updatedAt: createdAt,
  actions: [],
  step: 'path',
  history: [{ at: createdAt, text: 'Set with KAI' }],
  checkins: [],
});

/**
 * Set a goal with KAI · /student/progress/goals/new (?edit=<id> changes a goal, ?draft=<id> reopens an unfinished one,
 * ?term=7 starts with a Semester 7 SGPA goal, ?q=<text> reads a typed goal). One question at a time:
 * Goal type → Target → Subjects → What’s in the way → Your time → KAI drafts → Confirm. Several goals in one sentence
 * become several goals. Nothing is saved until the student confirms.
 */
export function GoalGuide() {
  const [params] = useSearchParams();
  return <Guide key={`${params.get('edit') ?? ''}-${params.get('draft') ?? ''}-${params.get('term') ?? ''}`} />;
}

function Guide() {
  const [params] = useSearchParams();
  const editId = params.get('edit');
  const draftParam = params.get('draft');
  usePageBreadcrumb(editId ? 'My progress / Goals / Change goal with KAI' : 'My progress / Goals / Set a goal with KAI');
  useKaiLauncher({ context: 'About your goals', suggestions: ['Which subject should I focus on?', 'Is 9.25 realistic this term?'], offset: 72 });
  const navigate = useNavigate();
  const myGoals = useLearn((st) => st.myGoals);
  const tasks = useLearn((st) => st.tasks);
  const goalDrafts = useLearn((st) => st.goalDrafts);
  const pace = useKaiPace(650);
  const [drafts, setDraftsState] = useState<ChatDraft[]>([emptyDraft()]);
  const draftsRef = useRef(drafts);
  const setDrafts = (d: ChatDraft[]) => {
    draftsRef.current = d;
    setDraftsState(d);
  };
  const [cur, setCur] = useState(0);
  const [phase, setPhase] = useState<Phase>('collect');
  const [turns, setTurns] = useState<Turn[]>([]);
  const [asked, setAsked] = useState<string>('');
  const [acts, setActs] = useState<GoalAction[][]>([]);
  const [addPlan, setAddPlan] = useState(true);
  const [created, setCreated] = useState<StudentGoal[]>([]);
  const [dirty, setDirty] = useState(false);
  const [recId, setRecId] = useState<string | null>(draftParam);
  const [saved, setSaved] = useState('');
  const [leaving, setLeaving] = useState(false);
  const idRef = useRef(0);
  const editing = editId ? myGoals.find((g) => g.id === editId) : undefined;

  const say = (who: Turn['who'], node: ReactNode) => setTurns((t) => [...t, { id: ++idRef.current, who, node }]);
  const d = drafts[cur] ?? emptyDraft();
  const step = phase === 'collect' ? nextOf(d) : null;

  /* ── Opening ── */
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const rec = draftParam ? goalDrafts.find((x) => x.id === draftParam) : undefined;
    say(
      'kai',
      <>
        <p className="body-md text-primary">{editing ? `Let’s change “${editing.title}”. Your answers are filled in; change any step on the right, or type what to change.` : 'Let’s set a goal. Here is what I pulled from your records:'}</p>
        {!editing && (
          <KaiBullets
            items={[
              `Semester 6 SGPA on released marks: ${SGPA_NOW.toFixed(2)} (35% of most courses assessed) · Semester 5 was 9.25 · CGPA 8.80`,
              'Lowest: Operating Systems 64.0% (B+) after Quiz 3 on deadlocks, 4 of 10 · OS attendance 71.4%, below 75%',
              'Quiz 3 in Data Structures: 2 of 4 B-tree answers wrong · Quiz 4 on Thu 3 Dec covers B-trees',
              'Mid-sems from Wed 9 Dec (7 days away) · Razorpay online assessment Thu 3 Dec',
            ]}
          />
        )}
      </>,
    );
    if (editing) {
      const x: ChatDraft = { kind: editing.kind, target: editing.target, term: editing.term, courseId: editing.courseId, topic: editing.topic, company: editing.company, text: editing.text, check: editing.check, subjects: editing.subjects ?? (editing.kind === 'sgpa' && editing.term !== 7 ? subjectPlanFor(editing) : undefined), blockers: editing.blockers ?? [], hoursWeek: editing.hoursWeek, days: editing.days, deadline: editing.deadline, done: { type: true, target: true, subjects: true, blockers: true, time: true }, inferred: {} };
      setDrafts([x]);
    } else if (rec) {
      setDrafts(rec.drafts);
      say('kai', `Welcome back. Your answers from ${rec.savedAt} are as you left them; let’s carry on.`);
    } else if (params.get('term') === '7') {
      setDrafts([{ kind: 'sgpa', term: 7, done: { type: true }, inferred: {} }]);
    }
    const q = params.get('q');
    if (q) window.setTimeout(() => onType(q), 50);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ── When the question changes, KAI asks it (after a short pause) ── */
  const key = `${phase}-${cur}-${step ?? 'final'}`;
  useEffect(() => {
    if (phase !== 'collect' || asked === key) return;
    pace.say(() => setAsked(key), turns.length ? 500 : 300);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, asked]);

  const patch = (p: Partial<ChatDraft>, st?: ChatStep, said?: string) => {
    const next = draftsRef.current.map((x, i) => (i === cur ? { ...x, ...p, done: { ...x.done, ...(st ? { [st]: true } : {}) }, inferred: { ...x.inferred, ...(st ? { [st]: false } : {}) } } : x));
    setDrafts(next);
    setDirty(true);
    setSaved('');
    if (said) say('me', said);
    if (st && !nextOf(next[cur]) && next[cur + 1]) {
      setCur(cur + 1);
      say('kai', `That’s goal ${cur + 1} done. Now goal ${cur + 2}: ${KIND_META[next[cur + 1].kind ?? 'custom'].label.toLowerCase()}.`);
    }
  };
  const allDone = drafts.every((x) => x.kind && !nextOf(x));

  /* ── Typed text ── */
  const onType = (text: string) => {
    say('me', text);
    const p = parseGoalText(text);
    const ds = draftsRef.current;
    const c = ds[cur] ?? emptyDraft();
    if (phase === 'review') {
      if (p.hours) {
        setDrafts(ds.map((x) => ({ ...x, hoursWeek: p.hours })));
        return pace.say(() => say('kai', `Set to ${p.hours} h a week. I checked the weekly time against each plan below.`));
      }
      return pace.say(() => say('kai', 'Untick any action below to drop it, or open Details to see why I picked it. To change the target, go back to that step on the right.'));
    }
    if (phase !== 'collect') return pace.say(() => say('kai', 'Your goals are saved. Open one to change it, or start a new goal.'));
    let next = [...ds];
    const understood = [...p.understood];
    // Grades named while setting an SGPA goal fill in the subjects, not new goals
    if (c.kind === 'sgpa' && c.term !== 7 && p.drafts.length && p.drafts.every((x) => x.kind === 'grade')) {
      const subj = { ...(c.subjects ?? subjectPlanFor({ target: c.target ?? 9.25 })) };
      p.drafts.forEach((x) => (subj[x.courseId!] = { ...(subj[x.courseId!] ?? { feel: 'okay' }), grade: bandOf(x.target!).g as Grade, keep: false }));
      next[cur] = { ...c, subjects: subj, inferred: { ...c.inferred, subjects: true } };
    } else if (p.drafts.length) {
      const fresh = p.drafts.map((x) => ({ ...x, deadline: p.deadline ?? x.deadline, hoursWeek: p.hours ?? x.hoursWeek }));
      if (!c.kind) next = [...next.slice(0, cur), ...fresh, ...next.slice(cur + 1)];
      else next = [...next, ...fresh];
      if (c.kind && fresh.length) understood.push(`I’ll set ${fresh.length === 1 ? 'that' : 'those'} up after this goal`);
    }
    if (p.weak.length) {
      next = next.map((x) => (x.kind === 'sgpa' && x.term !== 7 ? { ...x, subjects: Object.fromEntries(Object.entries(x.subjects ?? subjectPlanFor({ target: x.target ?? 9.25 })).map(([k, v]) => [k, p.weak.includes(k) ? { ...v, feel: 'struggling' as Feel } : v])) } : x));
      if (!next.some((x) => x.kind === 'sgpa')) understood.push('I’ll weigh that when I rank what to focus on');
    }
    if (p.hours || p.deadline) next = next.map((x, i) => (i >= cur ? { ...x, hoursWeek: p.hours ?? x.hoursWeek, deadline: p.deadline ?? x.deadline, inferred: { ...x.inferred, time: true } } : x));
    setDrafts(next);
    setDirty(true);
    setAsked('');
    // KAI's reply comes first; the next question follows after a short pause (the effect below)
    if (!understood.length) return say('kai', 'I couldn’t match that to a goal. Try “A in OS”, “OS attendance to 75%”, “9.25 SGPA” or pick an option above.');
    say(
      'kai',
      <>
        <p className="body-md text-primary">Got it:</p>
        <KaiBullets items={understood} />
        {next.length > 1 && <p className="body-sm text-secondary">That is {plural(next.length, 'goal')}. I’ll ask only what’s missing for each.</p>}
      </>,
    );
  };

  /* ── 6 · KAI drafts ── */
  const create = () => {
    if (!allDone || phase !== 'collect') return;
    say('me', editing ? '✦ Update goal' : `✦ Create ${drafts.length === 1 ? 'goal' : `${drafts.length} goals`}`);
    setPhase('build');
  };
  const built = () => {
    const ds = draftsRef.current;
    setActs(ds.map((x) => draftActions({ ...x, deadline: x.deadline ?? defaultDeadline(x) })));
    setDrafts(ds.map((x) => (x.kind === 'sgpa' && x.term !== 7 ? { ...x, split: Object.entries(x.subjects ?? {}).filter(([id, v]) => atRisk(id, v)).map(([id]) => id) } : x)));
    setPhase('review');
    say('kai', 'Done. Here is the plan, subject by subject, ordered by priority. Untick anything you won’t do, then confirm. Nothing is saved until you do.');
  };

  /* ── 9 · Confirm ── */
  const confirm = () => {
    const ds = draftsRef.current;
    const now = TODAY_ISO;
    const goals: StudentGoal[] = [];
    ds.forEach((x, i) => {
      const id = editing && i === 0 ? editing.id : uid('mg');
      const base = asGoal(x, id, editing && i === 0 ? editing.createdAt : now);
      base.actions = acts[i] ?? [];
      goals.push(base);
      (x.split ?? []).forEach((cid) => {
        const sp = x.subjects?.[cid];
        if (!sp) return;
        const child = asGoal({ kind: 'grade', courseId: cid, target: bandByGrade(sp.grade).min, deadline: x.deadline ?? defaultDeadline(x), hoursWeek: 2, done: {}, inferred: {} }, uid('mg'), now);
        child.parentId = id;
        child.actions = draftActions(child);
        goals.push(child);
      });
    });
    let all = [...myGoals.filter((g) => !goals.some((x) => x.id === g.id)), ...goals];
    const made: PlanTask[] = [];
    if (addPlan)
      goals.forEach((g, i) => {
        const r = planTasks(g, all, [...tasks, ...made]);
        goals[i] = { ...g, actions: r.actions, step: 'track' };
        all = all.map((x) => (x.id === g.id ? goals[i] : x));
        made.push(...r.tasks);
      });
    if (editing) {
      const [first, ...rest] = goals;
      const changed = first.target !== editing.target || first.deadline !== editing.deadline;
      const fmtT = (g: StudentGoal) => `${titleOf(g)} by ${dayLabel(g.deadline)}`;
      const old = new Map(editing.actions.map((a) => [a.catId, a]));
      learn.updateMyGoal(editing.id, () => ({
        ...first,
        actions: first.actions.map((a) => (old.get(a.catId)?.taskId && !a.taskId ? { ...a, taskId: old.get(a.catId)!.taskId, slotIso: old.get(a.catId)!.slotIso, slotTime: old.get(a.catId)!.slotTime } : a)),
        history: [...editing.history, { at: now, text: changed ? `Changed from ${fmtT(editing)} to ${fmtT(first)}` : 'Reviewed with KAI' }],
        checkins: editing.checkins,
        revised: changed ? { at: now, from: fmtT(editing), to: fmtT(first) } : editing.revised,
      }));
      if (rest.length) learn.addMyGoals(rest);
    } else learn.addMyGoals(goals);
    if (made.length) learn.addTasks(made);
    if (recId) learn.removeGoalDraft(recId);
    setCreated(goals);
    setPhase('done');
    setDirty(false);
    say('me', editing ? 'Save changes' : `Create ${plural(goals.length, 'goal')}`);
    say(
      'kai',
      <>
        <p className="body-md text-primary">
          {editing ? 'Saved.' : `Created ${plural(goals.length, 'goal')}.`} {made.length ? `${plural(made.length, 'task')} went into My Study Plan, marked “Planned with KAI”. ` : ''}You’ll see {goals.length === 1 ? 'it' : 'them'} on the Goals tab, on My progress and on Home.
        </p>
        <div className={gs.actions}>
          {goals.slice(0, 3).map((g, i) => (
            <Button key={g.id} size="sm" variant={i === 0 ? 'primary' : 'secondary'} to={goalPath(g.id)}>
              Open “{g.title}”
            </Button>
          ))}
          <Button size="sm" to={HUB}>
            All goals
          </Button>
        </div>
      </>,
    );
  };

  /* ── Drafts ── */
  const saveDraft = () => {
    const id = recId ?? `gd${Date.now().toString(36)}`;
    const rec: GoalChatDraft = { id, savedAt: stampNow(), at: Date.now(), drafts: draftsRef.current, editId: editId ?? undefined, ready: phase === 'review' };
    learn.saveGoalDraft(rec);
    setRecId(id);
    setDirty(false);
    setSaved('Saved. Continue any time from “Your unfinished goals”.');
  };
  const mustAsk = dirty && phase !== 'done' && drafts.some((x) => x.kind);
  const mustRef = useRef(mustAsk);
  mustRef.current = mustAsk;
  const blocker = useBlocker(({ currentLocation, nextLocation }) => mustRef.current && currentLocation.pathname !== nextLocation.pathname);

  /* ── Rail ── */
  const railIdx = phase === 'build' ? 5 : phase === 'review' ? 6 : phase === 'done' ? 7 : step ? STEP_ORDER.indexOf(step) : 5;
  const val = (st: ChatStep): string | undefined => {
    if (!d.done[st] && !d.inferred[st]) return undefined;
    if (st === 'type') return d.kind ? `${KIND_META[d.kind].label}${d.kind === 'sgpa' ? ` · ${SEM_LABEL(d.term)}` : ''}` : undefined;
    if (st === 'target') return d.kind ? titleOf(d) : undefined;
    if (st === 'subjects') return applies(d, 'subjects') ? (d.subjects ? `${Object.keys(d.subjects).length} subjects · SGPA ${subjectsSgpa(d).toFixed(2)}` : 'From released marks') : 'Not needed';
    if (st === 'blockers') return applies(d, 'blockers') ? `${d.blockers?.length ?? 0} picked` : 'Not needed';
    return `${d.hoursWeek ?? 6} h a week · by ${dayLabel(d.deadline ?? defaultDeadline(d))}`;
  };
  const stepValues = [...STEP_ORDER.map(val), phase === 'review' || phase === 'done' ? `${plural(acts.flat().filter((a) => a.included).length, 'action')}` : undefined, phase === 'done' ? `${plural(created.length, 'goal')} saved` : undefined];
  const stepDone = [...STEP_ORDER.map((st) => !!d.done[st] || (!applies(d, st) && !!d.kind)), phase === 'review' || phase === 'done', phase === 'done'];

  const deadlineFor = (x: ChatDraft) => x.deadline ?? defaultDeadline(x);
  const tooMuch = (i: number) => (acts[i] ?? []).filter((a) => a.included && a.iso <= addDaysIso(7)).reduce((n, a) => n + a.mins, 0) > (drafts[i]?.hoursWeek ?? 6) * 60;

  const railActions = (
    <>
      {phase === 'collect' || phase === 'build' ? (
        <button type="button" className={cx('label-md', gs.create, allDone && phase === 'collect' && gs.createReady)} disabled={!allDone || phase !== 'collect'} onClick={create} title={allDone ? undefined : 'Answer the steps first'}>
          <Icon name="sparkles" size={16} />
          {editing ? 'Update goal' : 'Create goal'}
        </button>
      ) : phase === 'review' ? (
        <Button variant="primary" className={gs.full} onClick={confirm}>
          {editing ? 'Save changes' : `Create ${plural(drafts.length + drafts.reduce((n, x) => n + (x.split?.length ?? 0), 0), 'goal')}`}
        </Button>
      ) : (
        <Button variant="primary" className={gs.full} to={HUB}>
          Open goals
        </Button>
      )}
      {phase !== 'done' && (
        <Button className={gs.full} disabled={!drafts.some((x) => x.kind) || phase === 'build' || (!dirty && !!recId)} onClick={saveDraft}>
          Save as draft
        </Button>
      )}
      {saved && (
        <p className="body-xs text-secondary" role="status">
          {saved}
        </p>
      )}
    </>
  );

  const otherDrafts = goalDrafts.filter((x) => x.id !== recId);
  const questionNode = (() => {
    if (phase !== 'collect' || pace.thinking || asked !== key) return null;
    const multi = drafts.length > 1 ? `Goal ${cur + 1} of ${drafts.length}${d.kind ? ` · ${titleOf(d)}` : ''}. ` : '';
    if (!step)
      return (
        <KaiMsg>
          <p className="body-md text-primary">That’s everything. Here is what I’ll plan:</p>
          <ul className={gs.summary}>
            {drafts.map((x, i) => (
              <li key={i} className="body-sm">
                <strong>{titleOf(x)}</strong> · by {dayLabel(deadlineFor(x))} · {x.hoursWeek ?? 6} h a week{x.kind === 'sgpa' ? ` · subjects give SGPA ${subjectsSgpa(x).toFixed(2)}` : ''}
              </li>
            ))}
          </ul>
          <div className={gs.actions}>
            <button type="button" className={cx('label-md', gs.create, gs.createReady)} onClick={create}>
              <Icon name="sparkles" size={16} />
              {editing ? 'Update goal' : 'Create goal'}
            </button>
          </div>
        </KaiMsg>
      );
    if (step === 'type') return <TypeQ key={key} lead={multi} onAnswer={(list, said) => {
      const [first, ...rest] = list;
      const next = [...draftsRef.current];
      next[cur] = { ...next[cur], ...first, done: { ...next[cur].done, ...first.done, type: true } };
      next.splice(cur + 1, 0, ...rest);
      setDrafts(next);
      setDirty(true);
      say('me', said);
    }} />;
    if (step === 'target') return <TargetQ key={key} d={d} lead={multi} onAnswer={(p, said) => patch({ ...p, subjects: p.subjects ?? (d.kind === 'sgpa' ? undefined : d.subjects) }, 'target', said)} />;
    if (step === 'subjects') return <SubjectsQ key={key} d={d} lead={multi} onAnswer={(subjects, said) => patch({ subjects }, 'subjects', said)} />;
    if (step === 'blockers') return <BlockersQ key={key} d={d} lead={multi} onAnswer={(b, said) => patch({ blockers: b }, 'blockers', said)} />;
    return <TimeQ key={key} d={d} lead={multi} onAnswer={(p, said) => patch(p, 'time', said)} />;
  })();

  return (
    <>
      <AgentWorkspace
        variant="page"
        title={editing ? 'Change goal with KAI' : 'Set a goal with KAI'}
        context="Arjun R · B.Tech CS Semester 6 · from your released marks, attendance, timetable and exam dates"
        onExit={() => (mustAsk ? setLeaving(true) : navigate(HUB))}
        exitLabel="Goals"
        exitHint="Back to your goals"
        headerExtra={
          otherDrafts.length > 0 ? (
            <DraftsMenu
              label="Your unfinished goals"
              intro="Goals you started with KAI that are not saved yet."
              rows={otherDrafts.map((x) => ({ id: x.id, title: x.drafts.map((y) => (y.kind ? titleOf(y) : 'No goal type yet')).join(' · '), ready: x.ready, meta: `${x.ready ? 'Plan drafted, not saved' : 'Answers saved'} · ${x.savedAt}` }))}
              onContinue={(id) => navigate(`/student/progress/goals/new?draft=${id}`)}
            />
          ) : undefined
        }
        steps={RAIL}
        current={railIdx}
        stepValues={stepValues}
        stepDone={stepDone}
        onStep={(i) => {
          if (phase !== 'collect' || i >= STEP_ORDER.length) return;
          const st = STEP_ORDER[i];
          if (!applies(d, st)) return;
          pace.cancel();
          const next = draftsRef.current.map((x, k) => (k === cur ? { ...x, done: { ...x.done, [st]: false } } : x));
          setDrafts(next);
          setAsked('');
        }}
        railActions={railActions}
        rail={{
          source: 'Released marks per course · attendance · timetable · exam dates · Semester 7 course list (provisional)',
          tiles: [
            { label: 'SGPA on released marks', value: SGPA_NOW.toFixed(2) },
            { label: 'Overall attendance', value: '82%' },
            { label: 'Mid-sems start', value: 'Wed 9 Dec' },
            { label: 'Free a week', value: '≈ 9 h' },
          ],
          scope: courseMarks.map((c) => {
            const st = courseState(c);
            return { label: `${c.code} ${c.short}`, value: `${fmt1(st.nowPct)}% on ${st.relW}% released · att. ${fmt1((c.attended / c.held) * 100)}%` };
          }),
          rulesTitle: 'KAI follows',
          rules: [
            { text: 'Released marks are fixed; only open assessments can change a grade', tag: 'Marks', tone: 'neutral' },
            { text: 'SGPA = Σ credits × grade points ÷ 21', tag: 'Rule', tone: 'ai' },
            { text: 'Nothing is saved until you confirm', tag: 'Guardrail', tone: 'success' },
          ],
          footnote: 'A plan, not a promise: grades depend on your exams and your lecturers’ marking.',
        }}
        composer={{
          placeholder: phase === 'review' ? 'Tell KAI what to change, e.g. “only 5 hours a week”' : 'Type your goal, e.g. “A in OS and 80% attendance” or “I’m weak in networks”',
          onSend: onType,
          disabled: pace.thinking || phase === 'build',
        }}
        scrollKey={`${turns.length}-${phase}-${asked}-${pace.thinking}`}
      >
        <AgentThread>
          {turns.map((t) => (t.who === 'me' ? <MeMsg key={t.id}>{t.node}</MeMsg> : <KaiMsg key={t.id}>{t.node}</KaiMsg>))}
          {questionNode}
          {phase === 'build' && (
            <KaiMsg>
              <p className="body-md text-primary">Starting now. I’ll rank your subjects and pick actions from your own records.</p>
              <AgentLoader title="KAI is drafting your plan" steps={['Reading released marks in 6 courses', 'Checking what is still open, with dates', 'Ranking subjects by credits and gap', 'Picking 2 to 3 actions per subject', 'Fitting them into your weekly hours']} seconds={3.4} source="Released marks · attendance · timetable · exam dates" onDone={built} />
            </KaiMsg>
          )}
          {phase === 'review' &&
            drafts.map((x, i) => {
              const pseudo = { ...asGoal(x, `draft-${i}`, '9999-12-31'), actions: acts[i] ?? [] };
              const units = unitsOf(pseudo);
              const inc = (acts[i] ?? []).filter((a) => a.included && !linkedOwner(pseudo, a, myGoals));
              return (
                <KaiMsg key={i}>
                  <AgentResult title={titleOf(x)} meta={`${KIND_META[x.kind ?? 'custom'].label} · by ${dayLabel(deadlineFor(x))} · ${x.hoursWeek ?? 6} h a week · ${plural(inc.length, 'action')}`}>
                    {x.kind === 'sgpa' && (
                      <p className="label-md text-primary">
                        These grades → SGPA {subjectsSgpa(x).toFixed(2)} <span className="body-sm text-secondary">(target {(x.target ?? 0).toFixed(2)})</span>
                      </p>
                    )}
                    <UnitCards goal={pseudo} units={units} actions={acts[i] ?? []} all={myGoals} readOnly={false} openFirst={3} onToggle={(id) => setActs((all) => all.map((list, k) => (k === i ? list.map((a) => (a.id === id ? { ...a, included: !a.included } : a)) : list)))} />
                    {tooMuch(i) && <AgentNote tone="warning">The actions due in the next 7 days need more than your {x.hoursWeek ?? 6} h a week. Untick one, or tell me a higher number.</AgentNote>}
                    {phase === 'review' && x.kind === 'sgpa' && x.term !== 7 && (
                      <div className={gs.chips} role="group" aria-label="Track subjects separately">
                        {Object.entries(x.subjects ?? {})
                          .filter(([cid, v]) => !v.keep && bandByGrade(v.grade).min > courseState(marksOf(cid)!).nowPct)
                          .map(([cid, v]) => (
                            <Chip
                              key={cid}
                              toggle
                              on={x.split?.includes(cid)}
                              suggested={atRisk(cid, v)}
                              label={`Track ${marksOf(cid)!.short} (${v.grade}) as its own goal`}
                              reason={`Linked to this goal · actions counted once · ${Math.round(Math.max(0, needFor(marksOf(cid)!, v.grade)))}% needed on what is left`}
                              onClick={() => setDrafts(draftsRef.current.map((y, k) => (k === i ? { ...y, split: y.split?.includes(cid) ? y.split.filter((z) => z !== cid) : [...(y.split ?? []), cid] } : y)))}
                            />
                          ))}
                      </div>
                    )}
                  </AgentResult>
                </KaiMsg>
              );
            })}
          {phase === 'review' && (
            <KaiMsg>
              <div className={gs.chips}>
                <Chip toggle suggested on={addPlan} label={`Add ${plural(acts.flat().filter((a) => a.included).length, 'action')} to My Study Plan`} reason="In free evenings before each one counts · marked “Planned with KAI”" onClick={() => setAddPlan((v) => !v)} />
              </div>
              <div className={gs.actions}>
                <Button variant="primary" onClick={confirm}>
                  {editing ? 'Save changes' : `Create ${plural(drafts.length + drafts.reduce((n, y) => n + (y.split?.length ?? 0), 0), 'goal')}`}
                </Button>
              </div>
            </KaiMsg>
          )}
          {pace.thinking && <KaiThinking />}
        </AgentThread>
      </AgentWorkspace>
      {(leaving || blocker.state === 'blocked') && (
        <LeaveModal
          title="Save as draft?"
          body="Keep your answers and continue later from “Your unfinished goals”."
          onSave={() => {
            saveDraft();
            if (blocker.state === 'blocked') blocker.proceed?.();
            else navigate(HUB);
          }}
          onDiscard={() => {
            setDirty(false);
            mustRef.current = false;
            if (blocker.state === 'blocked') blocker.proceed?.();
            else navigate(HUB);
          }}
          onStay={() => {
            setLeaving(false);
            if (blocker.state === 'blocked') blocker.reset?.();
          }}
        />
      )}
    </>
  );
}
const addDaysIso = (n: number) => {
  const x = new Date(`${TODAY_ISO}T00:00:00`);
  x.setDate(x.getDate() + n);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};

/* ════════════ Questions ════════════ */

type TypeOpt = { id: string; label: string; reason: ReactNode; kai?: boolean; draft: ChatDraft };
const TYPE_OPTS: TypeOpt[] = [
  { id: 'sgpa6', label: 'Semester 6 SGPA (this term)', kai: true, reason: `Mid-sems are 7 days away · ${SGPA_NOW.toFixed(2)} on released marks, 9.25 last term`, draft: { kind: 'sgpa', term: 6, done: { type: true }, inferred: {} } },
  { id: 'osatt', label: 'Get Operating Systems attendance to 75%', kai: true, reason: '71.4% (20 of 28) · below the 75% rule for the end-sem', draft: { kind: 'attendance', courseId: 'cs-602', target: 75, done: { type: true, target: true }, inferred: {} } },
  { id: 'osgrade', label: 'A in CS-602 Operating Systems', kai: true, reason: '64.0% (B+) now · A needs 72% on what is left', draft: { kind: 'grade', courseId: 'cs-602', target: 70, done: { type: true, target: true }, inferred: {} } },
  { id: 'grade', label: 'One subject’s grade', reason: 'Pick the course and the grade next', draft: { kind: 'grade', done: { type: true }, inferred: {} } },
  { id: 'attendance', label: 'Attendance in a course', reason: 'All other courses are above 80%', draft: { kind: 'attendance', done: { type: true }, inferred: {} } },
  { id: 'topic', label: 'A skill or topic', reason: 'B-trees, OS deadlocks or graph theory, from your quiz answers', draft: { kind: 'topic', done: { type: true }, inferred: {} } },
  { id: 'habit', label: 'A study habit', reason: 'You practised 2 times last week', draft: { kind: 'habit', done: { type: true }, inferred: {} } },
  { id: 'placement', label: 'Placement readiness', reason: 'Razorpay online assessment Thu 3 Dec · Goldman slot to book by Sat 5 Dec', draft: { kind: 'placement', done: { type: true }, inferred: {} } },
  { id: 'sgpa7', label: 'Semester 7 SGPA (next term)', reason: 'No Sem 7 marks yet; based on Sem 6 and prerequisites · course list provisional', draft: { kind: 'sgpa', term: 7, done: { type: true }, inferred: {} } },
  { id: 'custom', label: 'Something else', reason: 'Write it in your words, with a check for when it’s done', draft: { kind: 'custom', done: { type: true }, inferred: {} } },
];

function TypeQ({ lead, onAnswer }: { lead: string; onAnswer: (d: ChatDraft[], said: string) => void }) {
  const [on, setOn] = useState<string[]>(['sgpa6']);
  return (
    <KaiMsg>
      <p className="body-md text-primary">{lead}What kind of goal? I ticked the one your dates point to. Tick more than one to set several goals at once.</p>
      <div className={gs.chips} role="group" aria-label="Goal type">
        {TYPE_OPTS.map((o) => (
          <Chip key={o.id} toggle on={on.includes(o.id)} suggested={o.kai} label={o.label} reason={o.reason} onClick={() => setOn((p) => (p.includes(o.id) ? p.filter((x) => x !== o.id) : [...p, o.id]))} />
        ))}
      </div>
      <div className={gs.actions}>
        <Button variant="primary" disabled={!on.length} onClick={() => onAnswer(TYPE_OPTS.filter((o) => on.includes(o.id)).map((o) => ({ ...o.draft, done: { ...o.draft.done }, inferred: {} })), TYPE_OPTS.filter((o) => on.includes(o.id)).map((o) => o.label).join(' · '))}>
          Continue{on.length > 1 ? ` · ${on.length} goals` : ''}
        </Button>
      </div>
    </KaiMsg>
  );
}

function TargetQ({ d, lead, onAnswer }: { d: ChatDraft; lead: string; onAnswer: (p: Partial<ChatDraft>, said: string) => void }) {
  const needsCourse = (d.kind === 'grade' || d.kind === 'attendance') && !d.courseId;
  const [courseId, setCourseId] = useState(d.courseId ?? 'cs-602');
  const [topic, setTopic] = useState(d.topic ?? 'btree');
  const [company, setCompany] = useState(d.company ?? 'Razorpay');
  const [custom, setCustom] = useState('');
  const [text, setText] = useState(d.text ?? '');
  const [check, setCheck] = useState(d.check ?? '');
  const ctx: ChatDraft = { ...d, courseId, topic, company };
  const cands = candidatesFor(ctx);
  const pick = cands.find((c) => c.tag === 'KAI pick') ?? cands[0];
  const [val, setVal] = useState<number | undefined>(d.target ?? pick?.value);
  const max = d.kind === 'sgpa' || d.kind === 'topic' ? 10 : d.kind === 'habit' ? 7 : d.kind === 'placement' ? 5 : 100;
  const n = custom ? Number(custom) : NaN;
  const err = custom ? (Number.isNaN(n) || n < 0 || n > max ? `Enter a number between 0 and ${max}` : d.kind === 'sgpa' && d.term !== 7 && !proposeGrades(n).reachable ? `${n} isn’t reachable from released marks, even with 100% on everything left. The highest you can reach is about ${proposeGrades(10).sgpa.toFixed(2)}.` : '') : '';
  if (d.kind === 'custom')
    return (
      <KaiMsg>
        <p className="body-md text-primary">{lead}What is the goal, and how will you know it’s done? A measurable check keeps it honest.</p>
        <div className={s.fields}>
          <label className={s.field}>
            <span className="label-sm text-secondary">Your goal</span>
            <Input aria-label="Your goal" placeholder="e.g. Finish the CN lab record" value={text} onChange={(e) => setText(e.target.value)} width={320} />
          </label>
          <label className={s.field}>
            <span className="label-sm text-secondary">Done when</span>
            <Input aria-label="Done when" placeholder="e.g. All 8 experiments signed" value={check} onChange={(e) => setCheck(e.target.value)} width={320} />
          </label>
        </div>
        <div className={gs.actions}>
          <Button variant="primary" disabled={!text.trim() || !check.trim()} onClick={() => onAnswer({ text: text.trim().slice(0, 80), check: check.trim().slice(0, 80), target: 1 }, `${text.trim()} · done when ${check.trim()}`)}>
            Continue
          </Button>
        </div>
      </KaiMsg>
    );
  const q =
    d.kind === 'sgpa'
      ? d.term === 7
        ? 'What SGPA for Semester 7? No Sem 7 marks exist yet, so I used Semester 6 and prerequisites. The course list is provisional.'
        : `What SGPA for Semester 6? On released marks you are at ${SGPA_NOW.toFixed(2)}. I picked the highest target that fits a realistic lift in the time left.`
      : d.kind === 'grade'
        ? 'Which course, and what grade? Each option says what it needs on the assessments still open.'
        : d.kind === 'attendance'
          ? 'Which course, and what attendance? Only Operating Systems is below 75%.'
          : d.kind === 'topic'
            ? 'Which topic, and what score out of 10 on a final check?'
            : d.kind === 'placement'
              ? 'Which round are you preparing for? I counted the areas you are ready in from your record and seniors’ round reports.'
              : 'How many practice sessions a week?';
  return (
    <KaiMsg>
      <p className="body-md text-primary">
        {lead}
        {q}
      </p>
      {(needsCourse || d.kind === 'grade' || d.kind === 'attendance') && (
        <div className={s.miniChips} role="radiogroup" aria-label="Course">
          {courseMarks.map((c) => (
            <button key={c.id} type="button" role="radio" aria-checked={courseId === c.id} className={cx('label-sm', s.hourChip, courseId === c.id && s.hourOn)} onClick={() => (setCourseId(c.id), setVal(undefined))}>
              {c.code} {c.short} · {d.kind === 'attendance' ? `${fmt1((c.attended / c.held) * 100)}%` : `${fmt1(courseState(c).nowPct)}%`}
            </button>
          ))}
        </div>
      )}
      {d.kind === 'topic' && (
        <div className={s.miniChips} role="radiogroup" aria-label="Topic">
          {Object.entries(topicGoals).map(([k, t]) => (
            <button key={k} type="button" role="radio" aria-checked={topic === k} className={cx('label-sm', s.hourChip, topic === k && s.hourOn)} onClick={() => setTopic(k)}>
              {t.label} · {t.now}/10 now
            </button>
          ))}
        </div>
      )}
      {d.kind === 'placement' && (
        <div className={s.miniChips} role="radiogroup" aria-label="Company">
          {['Razorpay', 'Goldman Sachs', 'Amazon'].map((c) => {
            const dr = drives.find((x) => x.company === c);
            const iv = seedInterviews.find((x) => x.appId === `app-${dr?.id}`);
            return (
              <button key={c} type="button" role="radio" aria-checked={company === c} className={cx('label-sm', s.hourChip, company === c && s.hourOn)} onClick={() => setCompany(c)}>
                {c} · {iv?.date ? `${iv.round} ${iv.date}` : iv?.bookBy ? `book by ${iv.bookBy}` : dr?.deadline}
              </button>
            );
          })}
        </div>
      )}
      <div className={gs.chips} role="radiogroup" aria-label="Target">
        {cands.map((c) => (
          <Chip
            key={c.label}
            toggle
            on={val === c.value && !custom}
            disabled={c.tag === 'Not reachable'}
            suggested={c.tag === 'KAI pick'}
            label={
              <>
                {c.label} {c.tag === 'Stretch' && <Badge tone="warning">Stretch</Badge>}
                {c.tag === 'Not reachable' && <Badge>Not reachable</Badge>}
              </>
            }
            reason={`${c.needs} · ${c.why}`}
            onClick={() => (setVal(c.value), setCustom(''))}
          />
        ))}
      </div>
      {d.kind !== 'placement' && (
        <label className={s.numRow}>
          <span className="body-sm text-secondary">Or type your own (0 to {max})</span>
          <Input aria-label="Your own target" type="number" step={d.kind === 'sgpa' ? 0.05 : 1} value={custom} width={120} onChange={(e) => setCustom(e.target.value)} />
        </label>
      )}
      {err && (
        <p className="body-sm text-danger" role="alert">
          {err}
        </p>
      )}
      <div className={gs.actions}>
        <Button
          variant="primary"
          disabled={!!err || (custom ? Number.isNaN(n) : val === undefined)}
          onClick={() => {
            const t = custom ? n : val!;
            const p: Partial<ChatDraft> = { target: t, courseId: d.kind === 'grade' || d.kind === 'attendance' ? courseId : d.courseId, topic: d.kind === 'topic' ? topic : d.topic, company: d.kind === 'placement' ? company : d.company };
            if (d.kind === 'topic') p.courseId = topicGoals[topic].courseId;
            if (d.kind === 'sgpa') p.subjects = d.term === 7 ? sem7Default(t) : subjectPlanFor({ target: t });
            if (d.kind === 'grade') p.subjects = { [courseId]: { grade: bandOf(t).g as Grade, feel: feelFromMarks(marksOf(courseId)!) } };
            onAnswer(p, titleOf({ ...d, ...p }));
          }}
        >
          Continue
        </Button>
      </div>
    </KaiMsg>
  );
}

function SubjectsQ({ d, lead, onAnswer }: { d: ChatDraft; lead: string; onAnswer: (s: Record<string, SubjectPlan>, said: string) => void }) {
  const sem7 = d.kind === 'sgpa' && d.term === 7;
  const [subj, setSubj] = useState<Record<string, SubjectPlan>>(() => d.subjects ?? (sem7 ? sem7Default(d.target ?? 9.25) : subjectPlanFor({ target: d.target ?? 9.25 })));
  const set = (id: string, p: Partial<SubjectPlan>) => setSubj((x) => ({ ...x, [id]: { ...x[id], ...p } }));
  const draft = { ...d, subjects: subj };
  const sg = subjectsSgpa(draft);
  const ids = sem7 ? sem7Courses.map((c) => c.code) : d.kind === 'grade' ? [d.courseId!] : courseMarks.map((c) => c.id);
  return (
    <KaiMsg>
      <p className="body-md text-primary">
        {lead}
        {sem7
          ? 'Here are your Semester 7 subjects. No Sem 7 marks yet; based on Sem 6 and prerequisites. I proposed a grade for each; change any.'
          : d.kind === 'grade'
            ? 'Here is where this subject stands. Tell me how it feels; I pre-filled it from your marks.'
            : 'Subject by subject: where you stand from released marks, what is still open, and the grade I propose. More credits and more headroom come first. Change any grade or how it feels.'}
      </p>
      <div className={s.subjGrid}>
        {ids.map((id) => {
          const sp = subj[id] ?? { grade: 'A' as Grade, feel: 'okay' as Feel };
          if (sem7) {
            const c = sem7Courses.find((x) => x.code === id)!;
            const p = sem7Prereq[id];
            return (
              <div key={id} className={s.subj}>
                <p className="label-md text-primary">
                  {c.code} · {c.title}
                </p>
                <p className="body-xs text-tertiary">
                  {c.credits} credits · Credits count × {c.credits} · provisional
                </p>
                <p className="body-xs text-secondary">
                  Signal: {p.from.map((x) => `${marksOf(x)!.short} ${fmt1(courseState(marksOf(x)!).nowPct)}%`).join(', ')} · {p.note}
                </p>
                <SubjControls sp={sp} onChange={(p2) => set(id, p2)} />
              </div>
            );
          }
          const c = marksOf(id)!;
          const st = courseState(c);
          const att = (c.attended / c.held) * 100;
          const lastQ = [...st.rel].reverse().find((x) => x.type === 'Quiz');
          const need = needFor(c, sp.grade);
          return (
            <div key={id} className={cx(s.subj, sp.keep && s.subjKeep)}>
              <p className="label-md text-primary">
                {c.code} · {c.title}
              </p>
              <p className="body-xs text-tertiary">
                {c.credits} credits · Credits count × {c.credits} · {c.lecturer}
              </p>
              <ul className={cx('body-xs text-secondary', s.subjFacts)}>
                <li>
                  Internals so far: {Math.round(st.got * 10) / 10} of {st.relW} released ({fmt1(st.nowPct)}%, {nowGrade(c)})
                </li>
                <li className={att < 75 ? 'text-danger' : undefined}>
                  Attendance {fmt1(att)}% ({c.attended} of {c.held}){att < 75 ? ' · below 75%' : ''}
                </li>
                {lastQ && (
                  <li>
                    Latest quiz: {lastQ.title.split(' · ').pop()} {lastQ.mine}/{lastQ.of}
                  </li>
                )}
                <li>Open: {st.open.map((x) => `${x.title.split(' · ')[0].replace('examination', '').trim()} ${x.date} (${x.weight}%)`).join(' · ')}</li>
              </ul>
              <p className="body-xs text-primary">
                ✦ {sp.keep ? `Keep ${nowGrade(c)}: holding your level is enough.` : need <= 0 ? `${sp.grade} is already there on released marks.` : `${sp.grade} needs ${Math.round(need)}% on what is left${need > 90 ? ' · hard' : need > 80 ? ' · a stretch' : ' · realistic'}.`}
              </p>
              <SubjControls sp={sp} onChange={(p2) => set(id, p2)} keepable={d.kind === 'sgpa'} nowG={nowGrade(c)} />
            </div>
          );
        })}
      </div>
      {d.kind === 'sgpa' && (
        <p className={cx('label-md', sg >= (d.target ?? 0) - 1e-9 ? 'text-success' : 'text-warning')} aria-live="polite">
          These grades give SGPA {sg.toFixed(2)} (target {(d.target ?? 0).toFixed(2)}){sg < (d.target ?? 0) - 1e-9 ? ' · raise a grade or lower the target' : ''}
        </p>
      )}
      {d.kind === 'sgpa' && (
        <details className={s.disclosure}>
          <summary className="label-md text-primary">How this is calculated</summary>
          <p className="body-xs text-secondary tabular">
            {(sem7 ? sem7Courses.map((c) => `${c.credits} × ${bandByGrade(subj[c.code]?.grade ?? 'A').pts}`) : courseMarks.map((c) => `${c.credits} × ${bandByGrade(subj[c.id]?.keep ? nowGrade(c) : subj[c.id]?.grade ?? nowGrade(c)).pts}`)).join(' + ')} = {Math.round(sg * 21)} ÷ 21 credits = {sg.toFixed(2)}. Grade points: O 10 · A+ 9 · A 8 · B+ 7 · B 6 · C 5.
          </p>
        </details>
      )}
      <div className={gs.actions}>
        <Button variant="primary" onClick={() => onAnswer(subj, d.kind === 'sgpa' ? `Subjects: ${ids.map((id) => `${sem7 ? id : marksOf(id)!.short} ${subj[id]?.keep ? 'keep' : subj[id]?.grade}`).join(', ')} → ${sg.toFixed(2)}` : `${marksOf(ids[0])!.short} feels ${subj[ids[0]]?.feel}`)}>
          Continue
        </Button>
      </div>
    </KaiMsg>
  );
}

function SubjControls({ sp, onChange, keepable, nowG }: { sp: SubjectPlan; onChange: (p: Partial<SubjectPlan>) => void; keepable?: boolean; nowG?: Grade }) {
  return (
    <div className={s.subjControls}>
      <SelectField<Grade> label="Target grade" value={sp.keep && nowG ? nowG : sp.grade} onChange={(v) => onChange({ grade: v, keep: false })} options={GRADES.map((g) => ({ value: g.g, label: `${g.g} · ${g.min}%+` }))} />
      <div className={s.feel} role="radiogroup" aria-label="How it feels">
        {FEELS.map((f) => (
          <button key={f.id} type="button" role="radio" aria-checked={sp.feel === f.id} className={cx('label-sm', s.hourChip, sp.feel === f.id && s.hourOn)} onClick={() => onChange({ feel: f.id })}>
            {f.label}
          </button>
        ))}
      </div>
      {keepable && (
        <label className={cx('body-xs text-secondary', s.keep)}>
          <input type="checkbox" checked={!!sp.keep} onChange={(e) => onChange({ keep: e.target.checked })} /> This subject is fine, keep as is
        </label>
      )}
    </div>
  );
}

function BlockersQ({ d, lead, onAnswer }: { d: ChatDraft; lead: string; onAnswer: (b: string[], said: string) => void }) {
  const relevant = blockers.filter((b) => !b.courseId || d.kind === 'sgpa' || b.courseId === d.courseId || (d.kind === 'topic' && b.courseId === topicGoals[d.topic ?? 'btree'].courseId));
  const [on, setOn] = useState<string[]>(d.blockers ?? relevant.filter((b) => b.pre && (d.kind === 'sgpa' || b.courseId === d.courseId)).map((b) => b.id));
  return (
    <KaiMsg>
      <p className="body-md text-primary">{lead}What’s getting in the way? I ticked what your marks and attendance show. Untick anything that isn’t true for you.</p>
      <div className={gs.chips} role="group" aria-label="What gets in the way">
        {relevant.map((b) => (
          <Chip key={b.id} toggle on={on.includes(b.id)} suggested={b.pre && (d.kind === 'sgpa' || b.courseId === d.courseId)} label={b.label} reason={b.why} onClick={() => setOn((p) => (p.includes(b.id) ? p.filter((x) => x !== b.id) : [...p, b.id]))} />
        ))}
      </div>
      <div className={gs.actions}>
        <Button variant="primary" onClick={() => onAnswer(on, on.length ? relevant.filter((b) => on.includes(b.id)).map((b) => b.label).join(' · ') : 'Nothing in particular')}>
          Continue
        </Button>
      </div>
    </KaiMsg>
  );
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
function TimeQ({ d, lead, onAnswer }: { d: ChatDraft; lead: string; onAnswer: (p: Partial<ChatDraft>, said: string) => void }) {
  const [hours, setHours] = useState<number>(d.hoursWeek ?? 6);
  const [own, setOwn] = useState('');
  const [days, setDays] = useState<string[]>(d.days ?? ['Mon', 'Tue', 'Wed', 'Thu', 'Sat']);
  const opts = deadlineOptions(d);
  const [date, setDate] = useState(d.deadline ?? opts[0].iso);
  const exams = examPapers.filter((p) => d.kind !== 'grade' || p.code === marksOf(d.courseId)?.code).slice(0, 4);
  return (
    <KaiMsg>
      <p className="body-md text-primary">{lead}How much time can you give this, and by when? From your timetable you have about 9 h free a week after classes and labs; My Study Plan already uses about 3 h.</p>
      <p className="label-sm text-secondary">Weekly hours</p>
      <div className={s.miniChips} role="radiogroup" aria-label="Weekly hours">
        {[4, 6, 8, 10].map((h) => (
          <button key={h} type="button" role="radio" aria-checked={hours === h && !own} className={cx('label-sm', s.hourChip, hours === h && !own && s.hourOn)} onClick={() => (setHours(h), setOwn(''))}>
            {h === 10 ? '10+ h' : `${h} h`}
            {h === 6 ? ' · ✦ KAI pick' : ''}
          </button>
        ))}
        <Input aria-label="Type hours a week" type="number" min={1} max={30} placeholder="Type" width={90} value={own} onChange={(e) => (setOwn(e.target.value), Number(e.target.value) > 0 && setHours(Number(e.target.value)))} />
      </div>
      <p className="label-sm text-secondary">Days that suit you · busy: Mon and Wed 14:00–16:00 labs, Fri 14:00–16:00 OS lab</p>
      <div className={s.miniChips} role="group" aria-label="Days">
        {DAYS.map((x) => (
          <button key={x} type="button" aria-pressed={days.includes(x)} className={cx('label-sm', s.hourChip, days.includes(x) && s.hourOn)} onClick={() => setDays((p) => (p.includes(x) ? p.filter((y) => y !== x) : [...p, x]))}>
            {x}
          </button>
        ))}
      </div>
      <p className="label-sm text-secondary">Target date</p>
      <div className={gs.chips} role="radiogroup" aria-label="Target date">
        {opts.map((o, i) => (
          <Chip key={o.iso} toggle on={date === o.iso} suggested={i === 0} label={o.label} reason={o.why} onClick={() => setDate(o.iso)} />
        ))}
      </div>
      <p className="body-xs text-tertiary">Exam dates already known: {exams.map((p) => `${p.short} ${p.date}`).join(' · ')}</p>
      <div className={gs.actions}>
        <Button variant="primary" disabled={!days.length || hours <= 0} onClick={() => onAnswer({ hoursWeek: hours, days, deadline: date }, `${hours} h a week · ${days.join(', ')} · by ${dayLabel(date)}`)}>
          Continue
        </Button>
      </div>
    </KaiMsg>
  );
}

