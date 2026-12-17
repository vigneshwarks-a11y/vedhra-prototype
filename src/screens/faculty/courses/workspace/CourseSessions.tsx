import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { RefreshIcon } from '@hugeicons/core-free-icons';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { InfoTip } from '@/components/InfoTip';
import { Badge, IconButton, type BadgeTone } from '@/components/primitives';
import { Alert, Card } from '@/components/composites';
import { Dialog, EmptyState, Input, KaiWorking, SelectField, Tabs, TextArea, Toast } from '@/components/controls';
import { useKaiLauncher } from '@/layout/KaiContext';
import { BLOOM_LEVELS, coursePlans, planSteps, sessionLauncherPrompts, type Bloom, type CoursePlan, type PlanSession } from '@/data/courseSessions.sample';
import { courseKaiPlans } from '@/data/coursePlanKai.sample';
import type { Course } from '@/data/courses.sample';
import { CourseNotFound, CourseShell, findCourse } from './CourseShell';
import { proposalFor, sessionNumber, setPlan, usePlan, type PlanRow, type PlanState } from './CourseSessions.store';
import { SessionKaiBuilder, type SavedSessionPlan } from './kaiBuilders/SessionKaiBuilder';
import { KaiTaskPanel } from '@/components/kai/KaiTaskPanel';
import { setCourseKai, useCourseKai, useUnfinishedPlans, type SessionDraft } from '../plan/coursePlan.store';
import { changesOf, counts, issuesOf, niceDate, nowStamp, TODAY, toSessionRows } from '../plan/planEngine';
import { AddToPlanDialog, AddUnitDialog, AssistWithKai, BulkUploadDialog, RefineDialog, RowMenu, datedRows, type AssistKind, type BulkRow, type MenuItem } from '../plan/sessionKai';
import s from './CourseSessions.module.css';
import l from './lms.module.css';
import { useKaiParam } from '@/layout/kaiActions';
import { spotlightFor } from '../plan/sessionKai';
import { useUnitCoverage } from './coverage';
import { noRecordSessions, sessionMaterials, useCourseResources } from './resourcesStore';
import { BULK_SAMPLE_ROWS, TERM_LABEL } from '@/data/coursePlanKai.sample';

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

type ToastState = { message: string; tone?: 'neutral' | 'success'; undo?: () => void; action?: { label: string; to?: string; onClick?: () => void } } | null;


/** Prepare-session route for a session number (F02.4–F02.7). */
export const preparePath = (courseId: string, n: number) => `/courses/${courseId}/create-resource?session=${n}`;
/** Plan course with KAI (whole course). */
export const planCoursePath = (courseId: string) => `/courses/${courseId}/plan-course`;

/**
 * Lesson Planning tab (KAI LMS reference; was F02.3 Sessions, Figma 112:15659). Route `/courses/:courseId/lesson-planning`
 * (the older /sessions redirects here). Spotlight, Quick actions, then the session plan with unit filter chips,
 * Session plan / Drafts, material chips per session and row actions (✦ Prepare session, Upload recording, Don't record,
 * Edit, ✦ Refine with KAI, …). Each session opens a session view at /lesson-planning/:n.
 * The session plan: delivered sessions, the upcoming plan (KAI proposal or the published Plan course with KAI
 * revision) and Drafts from KAI. There is no HoD approval step (not in the reference LMS). "Plan course with KAI" (whole term) is its own page; this tab
 * keeps the quick per-session KAI tools: Prepare session, Refine with KAI, Plan a session agenda, Add unit, and Assist
 * with KAI in the session editor. Nothing reaches students from here.
 */
/** Sessions listed before "Show all N sessions" on the Session Plan tab. */
const SESSIONS_SHOWN = 5;

export function CourseSessions() {
  const course = findCourse(useParams().courseId);
  const plan = course ? coursePlans[course.id] : undefined;
  if (!course) return <CourseNotFound />;
  if (!plan) {
    return (
      <CourseShell course={course} tab="planning" crumb="Lesson Planning">
        <Card>
          <EmptyState icon="calendar" title="No syllabus to plan from" body="KAI plans sessions from an approved syllabus. This course has none yet." />
        </Card>
      </CourseShell>
    );
  }
  return <SessionsPlan key={course.id} course={course} plan={plan} />;
}

const savedSessionPlans: Record<string, Record<string, SavedSessionPlan>> = {};

type DialogState = null | 'send' | 'discard' | 'discardRevision' | 'addUnit' | 'bulk' | { edit: PlanRow | null } | { refine: PlanRow } | { addToPlan: SessionDraft };

function SessionsPlan({ course, plan }: { course: Course; plan: CoursePlan }) {
  const state = usePlan(course.id) as PlanState;
  const kai = useCourseKai(course.id);
  const kp = courseKaiPlans[course.id];
  const [toast, setToast] = useState<ToastState>(null);
  const closeToast = useCallback(() => setToast(null), []);
  const working = null as number | null;
  const [dialog, setDialog] = useState<DialogState>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const [planner, setPlanner] = useState<null | { start?: string }>(null);
  const [tab, setTab] = useState<'plan' | 'drafts'>('plan');
  const [unitFilter, setUnitFilter] = useState<string>('all');
  // The plan shows the first sessions, then "Show all N sessions" (a unit filter always shows the whole unit)
  const [allSessions, setAllSessions] = useState(false);
  const [showEarlier, setShowEarlier] = useState(false);
  const navigate = useNavigate();
  const cov = useUnitCoverage(course.id);
  const res = useCourseResources(course.id);
  const spotlight = spotlightFor(course.id, state, course.code);
  const unfinished = useUnfinishedPlans(course.id);
  useKaiParam('plan', () => setPlanner({}));
  // Session view › Edit session plan opens the editor here (?edit=<session no>)
  const [search, setSearch] = useSearchParams();
  useEffect(() => {
    const e = Number(search.get('edit'));
    if (!e) return;
    const row = state.rows[e - plan.firstNumber - plan.delivered.length];
    if (row) setDialog({ edit: row });
    search.delete('edit');
    setSearch(search, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Saved KAI session plans persist across navigation (module-level, per course) until a full reload
  const [sessionPlans, setSessionPlansState] = useState<Record<string, SavedSessionPlan>>(() => savedSessionPlans[course.id] ?? {});
  const setSessionPlans = (fn: Record<string, SavedSessionPlan> | ((p: Record<string, SavedSessionPlan>) => Record<string, SavedSessionPlan>)) =>
    setSessionPlansState((prev) => {
      const next = typeof fn === 'function' ? fn(prev) : fn;
      savedSessionPlans[course.id] = next;
      return next;
    });
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useKaiLauncher({ context: `About the ${course.code} session plan`, suggestions: sessionLauncherPrompts });
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => {
    if (!flash) return;
    const id = setTimeout(() => setFlash(null), 900);
    return () => clearTimeout(id);
  }, [flash]);

  /** Edits to a published plan apply straight away (no approval step). `opts` kept for existing callers. */
  const update = (patch: Partial<PlanState> | ((st: PlanState) => Partial<PlanState>), opts: { keepStatus?: boolean } = {}) =>
    setPlan(course.id, (st) => {
      void opts;
      return typeof patch === 'function' ? patch(st) : patch;
    });
  const snapshot = () => ({ ...state, rows: state.rows.map((r) => ({ ...r })) });
  const warnIfPublished = () => '';

  const sent = state.status === 'sent';
  const published = state.status === 'published';
  const busy = working !== null;
  const locked = sent || busy;
  const rows = state.rows;
  const all: (PlanSession & Partial<PlanRow> & { delivered?: boolean })[] = [...plan.delivered.map((d) => ({ ...d, delivered: true })), ...rows];
  const label = (i: number) => `S${sessionNumber(plan, i)}`;
  const rowIndex = (id: string) => all.findIndex((r) => r.id === id);
  const labelOf = (id: string) => label(rowIndex(id));
  const dated = datedRows(course.id, state);
  const unitOf = (id: string) => rows.find((r) => r.id === id)?.unit ?? dated.rows.find((r) => r.id === id)?.unit ?? '';
  const dateOf = (id: string) => {
    const r = rows.find((x) => x.id === id);
    return r?.date ? r : dated.rows.find((x) => x.id === id);
  };

  /* ── In-page KAI proposal (regenerates the upcoming units only) ── */
  // Regenerate opens a KAI chat: KAI shows its checks and the new proposal, and replaces the draft only when the faculty says so
  const [regenChat, setRegenChat] = useState(false);
  const applyRegen = () => {
    const before = snapshot();
    const generation = state.generation + 1;
    update({ status: 'draft', rows: proposalFor(course.id, generation % 2), generation });
    setRegenChat(false);
    setToast({ message: 'KAI drafted a new proposal · your earlier version was replaced', undo: () => setPlan(course.id, before) });
  };
  /* ── Row actions ── */
  const move = (id: string, dir: -1 | 1) => {
    const i = rows.findIndex((r) => r.id === id);
    const j = i + dir;
    if (j < 0 || j >= rows.length) return;
    const next = [...rows];
    [next[i], next[j]] = [next[j], next[i]];
    // dated rows keep their slots: swap dates so the order and the calendar agree
    if (next[i].date && next[j].date) {
      const a = next[i];
      const b = next[j];
      next[i] = { ...a, date: b.date, start: b.start, end: b.end };
      next[j] = { ...b, date: a.date, start: a.start, end: a.end };
    }
    update({ rows: next });
    setFlash(id);
  };

  const remove = (row: PlanRow) => {
    const before = snapshot();
    const name = labelOf(row.id);
    update({ rows: rows.filter((r) => r.id !== row.id) });
    setToast({ message: `${name} · ${row.topic} removed from the plan${warnIfPublished() || ''}`, undo: () => setPlan(course.id, before) });
  };

  const saveRow = (row: PlanRow | null, values: SessionValues) => {
    if (row) {
      update({ rows: rows.map((r) => (r.id === row.id ? { ...r, ...values, origin: r.origin === 'added' ? 'added' : 'edited' } : r)) });
      setToast({ message: `${labelOf(row.id)} updated${warnIfPublished() || ''}`, tone: 'success' });
    } else {
      const id = `added-${Date.now()}`;
      update({ status: state.status === 'none' ? 'draft' : state.status, rows: [...rows, { id, ...values, origin: 'added' }] });
      setToast({ message: `${label(all.length)} added to the plan`, tone: 'success' });
      setFlash(id);
    }
    setDialog(null);
  };

  /** Add ▾ › Bulk upload from spreadsheet: pasted rows are added at the end of the plan. */
  const bulkCreate = (list: BulkRow[]) => {
    const before = snapshot();
    const stamp = Date.now();
    const added: PlanRow[] = list.map((b, i) => ({
      id: `bulk-${stamp}-${i}`,
      topic: b.topic,
      co: /CO\d+/.exec(b.outcomes[0] ?? '')?.[0] ?? plan.outcomes[0] ?? 'CO1',
      bloom: 'Understand' as Bloom,
      activity: b.method,
      unit: b.unit,
      hours: b.hours,
      outcomes: b.outcomes.length ? b.outcomes : undefined,
      description: b.dates !== 'To be scheduled' ? `Planned for ${b.dates} · ${b.mode}` : undefined,
      origin: 'added',
    }));
    update({ status: state.status === 'none' ? 'draft' : state.status, rows: [...rows, ...added] });
    setDialog(null);
    setTab('plan');
    setToast({ message: `${added.length} ${added.length === 1 ? 'session' : 'sessions'} created from the uploaded rows`, tone: 'success', undo: () => setPlan(course.id, before) });
  };

  const bookLab = (row: PlanRow) => {
    const before = snapshot();
    const lab = row.lab!;
    update({ rows: rows.map((r) => (r.id === row.id ? { ...r, activity: lab.bookedActivity, lab: undefined, origin: r.origin === 'added' ? 'added' : 'edited' } : r)) });
    setToast({ message: `${labelOf(row.id)} moved to ${lab.freeOn} · ${lab.room} held (local)`, undo: () => setPlan(course.id, before) });
  };

  /* ── Refine with KAI / pending changes ── */
  const submitChange = (row: PlanRow, p: { topic: string; obj: string; act: string; hours: number; bloom: Bloom; co: string }) => {
    const before = snapshot();
    update(
      {
        rows: rows.map((r) =>
          r.id === row.id
            ? { ...r, topic: p.topic, activity: p.act, bloom: p.bloom, co: p.co, objective: p.obj, pending: undefined }
            : r,
        ),
      },
      { keepStatus: true },
    );
    setDialog(null);
    setToast({ message: `${labelOf(row.id)} updated in the plan`, tone: 'success', undo: () => setPlan(course.id, before) });
  };
  const withdrawChange = (row: PlanRow) => {
    const prev = row.pending?.prev;
    update(
      {
        rows:
          row.pending?.kind === 'add'
            ? rows.filter((r) => r.id !== row.id)
            : rows.map((r) => (r.id === row.id ? { ...r, ...(prev ?? {}), pending: undefined } : r)),
      },
      { keepStatus: true },
    );
    setToast({ message: row.pending?.kind === 'add' ? `${row.topic} withdrawn from the plan` : `${labelOf(row.id)} change withdrawn · the previous version is back`, tone: 'success' });
  };
  const approveChange = (row: PlanRow) => {
    update({ rows: rows.map((r) => (r.id === row.id ? { ...r, pending: undefined, origin: published ? 'planned' : r.origin } : r)) }, { keepStatus: true });
    setToast({ message: `HoD approval recorded for ${labelOf(row.id)} (prototype)`, tone: 'success' });
  };

  /* ── Drafts (Refine saved as draft, Add unit sessions) ── */
  const drafts = kai.drafts;
  const saveRefineDraft = (row: PlanRow, p: { topic: string; obj: string; act: string; hours: number; bloom: Bloom; co: string }) => {
    const d: SessionDraft = { id: `dr-${Date.now()}`, kind: 'refine', refOf: row.id, refLabel: `${labelOf(row.id)} · ${row.topic}`, unit: unitOf(row.id) || 'Unit 1', topic: p.topic, obj: p.obj, act: p.act, hours: p.hours, bloom: p.bloom, co: p.co, createdAt: nowStamp() };
    setCourseKai(course.id, (k) => ({ drafts: [d, ...k.drafts] }));
    setDialog(null);
    setTab('drafts');
    setToast({ message: `Refinement saved to Drafts · ${labelOf(row.id)} stays unchanged until you add it to the plan`, tone: 'success' });
  };
  const discardDraft = (d: SessionDraft) => {
    const before = kai.drafts;
    setCourseKai(course.id, { drafts: kai.drafts.filter((x) => x.id !== d.id) });
    setToast({ message: `Draft “${d.topic}” discarded`, undo: () => setCourseKai(course.id, { drafts: before }) });
  };
  const addDraftToPlan = (d: SessionDraft, v: { unit: string; date: string; start: string; end: string; hours: number }) => {
    // No approval step: changes and new sessions join the plan straight away
    const approved = false;
    const ref = d.refOf ? rows.find((r) => r.id === d.refOf) : undefined;
    let next: PlanRow[];
    let msg: string;
    if (ref) {
      next = rows.map((r) =>
        r.id === ref.id
          ? { ...r, topic: d.topic, activity: d.act, bloom: d.bloom, co: d.co, objective: d.obj, unit: v.unit, date: v.date, start: v.start, end: v.end, hours: v.hours, pending: undefined }
          : r,
        );
      msg = `${labelOf(ref.id)} updated in the plan${approved ? ' · awaiting HoD approval' : ''}`;
    } else {
      const row: PlanRow = { id: `draft-${d.id}`, topic: d.topic, co: d.co, bloom: d.bloom, activity: d.act, objective: d.obj, origin: 'added', unit: v.unit, date: v.date, start: v.start, end: v.end, hours: v.hours, pending: undefined };
      // place it by date among dated sessions, else at the end
      const at = rows.findIndex((r) => {
        const dr = dateOf(r.id);
        return !!dr?.date && dr.date + dr.start > v.date + v.start;
      });
      next = at < 0 ? [...rows, row] : [...rows.slice(0, at), row, ...rows.slice(at)];
      msg = `Added to the session plan on ${niceDate(v.date)}${approved ? ' · awaiting HoD approval' : ''}`;
    }
    update({ status: state.status === 'none' ? 'draft' : state.status, rows: next }, { keepStatus: true });
    setCourseKai(course.id, (k) => ({ drafts: k.drafts.filter((x) => x.id !== d.id) }));
    setDialog(null);
    setTab('plan');
    setToast({ message: msg, tone: 'success' });
  };

  /* ── Plan course with KAI revision (saved from the plan page) ── */
  const rev = kai.plan;
  const revCounts = rev ? counts(rev) : null;
  const publishRevision = () => {
    if (!rev) return;
    const at = nowStamp();
    const version = (kp?.approved?.version ?? 0) + (state.version ? state.version : 1);
    setPlan(course.id, { status: 'published', rows: toSessionRows(rev), appliedAt: at, version, sentAt: undefined });
    setCourseKai(course.id, { plan: { ...rev, status: 'applied', appliedAt: at } });
    setToast({ message: `Plan v${version} published · sessions KAI added or changed are marked “Planned with KAI”`, tone: 'success' });
  };
  const revisionBanner = rev && rev.status !== 'new' && (rev.status !== 'applied' || published) && (
    <section className={cx(s.revision, rev.status === 'applied' && s.revisionDone)} aria-label="Plan Course with KAI revision">
      <span className={s.revisionIcon}>
        <Icon name={rev.status === 'applied' ? 'check' : 'sparkles'} size={16} />
      </span>
      <div className={s.revisionText}>
        <p className="label-md text-primary">
          {rev.status === 'draft' && 'Course plan revision · Draft'}
          {rev.status === 'pending' && 'Course plan revision · Awaiting HoD approval'}
          {rev.status === 'approved' && 'Course plan revision · HoD approved'}
          {rev.status === 'applied' && `Planned with KAI · plan v${state.version ?? 2} applied at ${state.appliedAt}`}
        </p>
        <p className="body-xs text-secondary">
          {revCounts && `${revCounts.new} new · ${revCounts.changed} changed · ${revCounts.removed} removed`}
          {rev.status === 'draft' && ` · saved ${rev.savedAt ?? ''} · only you can see it`}
          {rev.status === 'pending' && ` · submitted ${rev.submittedAt ?? ''} to ${kp?.approved?.by ?? 'the HoD'} · the current plan stays in use until then`}
          {rev.status === 'approved' && ` · approved ${rev.approvedAt ?? ''} (prototype) · publish it to update the sessions below`}
          {rev.status === 'applied' && ' · delivered sessions unchanged'}
        </p>
      </div>
      {rev.status === 'draft' && (
        <>
          <Button size="sm" onClick={() => setDialog('discardRevision')}>
            Discard
          </Button>
          <Button size="sm" variant="ai" to={planCoursePath(course.id)}>
            Open draft
          </Button>
        </>
      )}
      {rev.status === 'pending' && (
        <>
          <Badge tone="info">Awaiting HoD approval</Badge>
          <Button size="sm" to={planCoursePath(course.id)}>
            Open
          </Button>
          <Button
            size="sm"
            onClick={() => {
              setCourseKai(course.id, { plan: { ...rev, status: 'draft', submittedAt: undefined } });
              setToast({ message: 'Submission withdrawn · the course plan revision is a draft again', tone: 'success' });
            }}
          >
            Withdraw
          </Button>
          <Button
            size="sm"
            icon="check"
            title="No approval service is connected; this stands in for the HoD’s decision"
            onClick={() => {
              setCourseKai(course.id, { plan: { ...rev, status: 'approved', approvedAt: nowStamp() } });
              setToast({ message: 'HoD approval recorded (prototype) · publish the plan when you are ready', tone: 'success' });
            }}
          >
            Record HoD approval
          </Button>
        </>
      )}
      {rev.status === 'approved' && (
        <>
          <Button size="sm" to={planCoursePath(course.id)}>
            Open
          </Button>
          <Button size="sm" variant="primary" icon="check" disabled={!changesOf(rev) || issuesOf(rev).some((i) => i.sev === 'r' && i.rid)} onClick={publishRevision}>
            Publish plan
          </Button>
        </>
      )}
      {rev.status === 'applied' && (
        <Button size="sm" variant="ai" to={planCoursePath(course.id)}>
          Plan a new revision
        </Button>
      )}
    </section>
  );

  /* ── Checks before sending (in-page proposal) ── */
  const required = [...new Set([...plan.delivered, ...plan.proposal].map((r) => r.syllabus).filter(Boolean) as string[])];
  const covered = new Set(all.map((r) => r.syllabus).filter(Boolean));
  const missing = published ? [] : required.filter((x) => !covered.has(x));
  const labRows = rows.filter((r) => r.lab);
  type Check = { ok: boolean; text: string; action?: { label: string; onClick: () => void } };
  const checks: Check[] = [
    missing.length
      ? { ok: false, text: `Not covered yet: ${missing.join(', ')}. Add a session or regenerate the plan.` }
      : { ok: true, text: published ? 'Every unit has its required hours (checked in Plan Course with KAI)' : `All ${plan.units.replace(/^Units?/, 'Unit')} topics from the syllabus are covered` },
    { ok: true, text: 'Every session maps to a course outcome and Bloom level' },
    ...labRows.map((r) => ({
      ok: false,
      text: `${labelOf(r.id)} lab needs ${r.lab!.room}; it is free on ${r.lab!.freeOn} only`,
      action: sent ? undefined : { label: `Move to ${r.lab!.freeOn}`, onClick: () => bookLab(r) },
    })),
  ];
  const openChecks = checks.filter((c) => !c.ok);
  const sendReason = rows.length === 0 ? 'Add at least one proposed session to publish the plan' : null;

  // No HoD approval step (not in the reference LMS): the draft is published straight to the Lesson Planning tab.
  const send = () => {
    const before = snapshot();
    const version = (state.version ?? 0) + 1;
    update({ status: 'published', sentAt: undefined, appliedAt: nowStamp(), version });
    setDialog(null);
    setToast({ message: `Plan v${version} published · ${rows.length} ${rows.length === 1 ? 'session' : 'sessions'} added to Lesson Planning`, tone: 'success', undo: () => setPlan(course.id, before) });
  };
  const discard = () => {
    const before = snapshot();
    update({ status: 'none', rows: [] });
    setDialog(null);
    setToast({ message: 'Plan draft discarded · delivered sessions are kept', undo: () => setPlan(course.id, before) });
  };
  const withdraw = () => {
    const before = snapshot();
    update({ status: 'draft', sentAt: undefined });
    setToast({ message: 'Request withdrawn · the plan is a draft again', undo: () => setPlan(course.id, before) });
  };

  /* ── Header actions: the in-page proposal's HoD flow ── */
  const actions =
    state.status === 'none' || published ? (
      <></>
    ) : sent ? (
      <>
        <Button onClick={withdraw}>Withdraw request</Button>
        <Button variant="primary" icon="check" disabled title="Waiting for the HoD to approve">
          Sent for approval
        </Button>
      </>
    ) : (
      <>
        <Button disabled={busy} onClick={() => setDialog('discard')}>
          Discard draft
        </Button>
        <Button variant="primary" icon="check" disabled={busy || !!sendReason} title={sendReason ?? undefined} onClick={() => setDialog('send')}>
          Publish plan
        </Button>
      </>
    );

  const exportPlan = () => {
    const lines = [['Session', 'Topic', 'Unit', 'Date', 'CO', 'Bloom', 'Activity', 'Status']];
    all.forEach((r, i) => {
      const w = r.delivered ? undefined : dateOf(r.id);
      lines.push([`S${sessionNumber(plan, i)}`, r.topic, unitOfRow(r, i), w?.date ? `${niceDate(w.date)} ${w.start}` : '', r.co, r.bloom, r.activity, r.delivered ? 'Delivered' : 'Planned']);
    });
    const csv = lines.map((x) => x.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const el = document.createElement('a');
    el.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    el.download = `${course.code}-session-plan.csv`;
    el.click();
    URL.revokeObjectURL(el.href);
    setToast({ message: 'Session plan exported as CSV', tone: 'success' });
  };
  const noRecord = (n: number, on: boolean) => {
    noRecordSessions[course.id] = { ...(noRecordSessions[course.id] ?? {}), [n]: on };
    setToast({ message: on ? `S${n} will not be recorded · students see “No recording for this session”` : `S${n} will be recorded as usual`, tone: 'success' });
  };
  /** Sessions delivered before this plan's list starts (S1 to S{firstNumber-1}): shown so every unit has its sessions */
  const earlier = (cov.deliveredRows as { unit: string; hours: number; topic?: string; date?: string; start?: string }[]).slice(0, Math.max(0, plan.firstNumber - 1));
  const deliveredUnits = plan.delivered.length ? cov.deliveredRows.slice(-plan.delivered.length).map((d) => d.unit) : [];
  /** Unit of any row: delivered rows from the syllabus order, planned rows from the dated plan. */
  function unitOfRow(r: { id: string; delivered?: boolean }, i: number) {
    if (r.delivered) return deliveredUnits[i] ?? '';
    return unitOf(r.id);
  }

  const kaiCount = rows.length;
  const todayRows = dated.rows.filter((x) => x.date === TODAY);
  const editedCount = rows.filter((r) => r.origin === 'edited' || r.origin === 'added').length;
  const plannedCount = rows.filter((r) => r.origin === 'planned').length;

  return (
    <CourseShell course={course} tab="planning" crumb="Lesson Planning" actions={actions}>
      <div className={s.stack}>
        {revisionBanner}
        {regenChat && (() => {
          const next = proposalFor(course.id, (state.generation + 1) % 2);
          return (
            <KaiTaskPanel
              open
              onClose={() => setRegenChat(false)}
              title="Regenerate the session plan"
              context={`${course.code} · uses ${plan.source.replace(/^from /, '')}${state.instructions.trim() ? ' and your instructions' : ''}`}
              command="Draft a new proposal for the session plan."
              steps={[...planSteps.map((t) => ({ text: t })), ...(editedCount > 0 ? [{ text: `You changed ${editedCount} ${editedCount === 1 ? 'session' : 'sessions'}; a new proposal replaces those changes`, warn: true }] : [])]}
              resultTitle={`New proposal · ${next.length} sessions`}
              preview={
                <ol className="body-sm text-primary">
                  {next.slice(0, 6).map((r) => (
                    <li key={r.id}>
                      {r.topic}
                      {r.date ? <span className="text-secondary"> · {niceDate(r.date)}</span> : null}
                    </li>
                  ))}
                  {next.length > 6 && <li className="text-secondary">and {next.length - 6} more</li>}
                </ol>
              }
              followUps={[{ label: 'What stays the same?', reply: 'Delivered sessions, holidays and exam dates stay as they are. The plan stays a draft until you publish it.' }]}
              confirmLabel="Replace the draft"
              onConfirm={applyRegen}
              footnote="Your earlier version is replaced; you can undo right after. Nothing is published until you choose Publish plan."
            />
          );
        })()}

        {/* KAI status: only while working, with the HoD, or published (no draft chatter) */}
        {(busy || sent || published) && (
        <section className={s.kaiStatus} aria-label="KAI plan status" aria-live="polite">
          <span className={s.kaiStatusIcon}>
            <Icon name="sparkles" size={16} />
          </span>
          {busy ? (
            <KaiWorking
              className={s.working}
              title={state.status === 'none' ? 'KAI is planning your sessions' : 'KAI is drafting a new proposal'}
              steps={planSteps}
              current={working!}
              source={`Using ${plan.source.replace(/^from /, '')}${state.instructions.trim() ? ' and your instructions' : ''}`}
            />
          ) : (
            <div className={s.kaiStatusText}>
              {state.status === 'none' && (
                <p className="body-sm text-primary">
                  No upcoming sessions planned
                </p>
              )}
              {state.status === 'draft' && (
                <p className="body-sm text-primary">
                  {kaiCount} {kaiCount === 1 ? 'session' : 'sessions'} proposed
                  {editedCount > 0 && ` · ${editedCount} edited`}
                </p>
              )}
              {sent && (
                <p className="body-sm text-primary">
                  Sent to {plan.hod} at {state.sentAt}
                </p>
              )}
              {published && (
                <p className="body-sm text-primary">
                  Plan v{state.version ?? 2} published at {state.appliedAt} · {plannedCount} by KAI
                </p>
              )}
            </div>
          )}
          {!busy && state.status === 'draft' && (
            <div className={s.kaiStatusActions}>
              <Button size="sm" icon={RefreshIcon} onClick={() => setRegenChat(true)}>
                Regenerate
              </Button>
            </div>
          )}
          {!busy && published && <Badge tone="success">Published</Badge>}
        </section>
        )}

        <div className={s.planLayout}>
        <div className={s.planMain}>
        <Card className={s.planCard} aria-labelledby="plan-title">
          <div className={s.planHead}>
            <div className={s.planTitle}>
              <h2 id="plan-title" className="heading-sm text-primary">
                Session plan · {TERM_LABEL.replace(' ', ' Semester ')}
              </h2>
              <p className="body-xs text-secondary">
                {published
                  ? `Plan v${state.version ?? 2} · whole term · published`
                  : kp?.approved
                    ? `Plan v${kp.approved.version} · since ${kp.approved.on}`
                    : plan.scope}
              </p>
            </div>
            <div className={s.planHeadActions}>
              <Button size="sm" variant="ai" to={planCoursePath(course.id)}>
                Plan Course with KAI
              </Button>
              <Button size="sm" variant="ai" to={`/courses/${course.id}/create-resource`}>
                Prepare Session with KAI
              </Button>
              <RowMenu
                label="Add to the session plan"
                button={{ text: 'Add', icon: 'plus' }}
                items={[
                  { label: 'Add session', desc: 'One session you fill in yourself', disabled: locked, hint: sent ? 'Withdraw the request to change the plan' : undefined, onClick: () => setDialog({ edit: null }) },
                  { label: 'Bulk upload from spreadsheet', desc: 'Paste a term of sessions from Excel or Google Sheets', disabled: locked, onClick: () => setDialog('bulk') },
                  { label: 'Add unit', desc: 'A unit from the approved syllabus', onClick: () => setDialog('addUnit') },
                ]}
              />
              <IconButton icon="download" appearance="secondary" aria-label="Export session plan as CSV" title="Export session plan (CSV)" onClick={exportPlan} />
            </div>
          </div>
          {unfinished.length > 0 && (
            <div className={s.unfinished} role="region" aria-labelledby="unfinished-title">
              <p id="unfinished-title" className="body-sm text-primary">
                <span className="label-md text-ai">✦ KAI plans not added yet</span> <InfoTip>Only you can see these. Open one to continue, review it and add it to the course.</InfoTip>
              </p>
              <ul className={s.unfinishedList}>
                {unfinished.map((u) => (
                  <li key={u.id} className={s.unfinishedRow}>
                    <span className="label-md text-primary">{u.title}</span>
                    <span className="body-xs text-tertiary">
                      {u.savedAt}
                    </span>
                    <Link to={u.to} className={cx('label-sm', l.link, s.unfinishedGo)}>
                      Continue →
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {cov.units.length > 0 && (() => {
            const count = (no: string) => all.filter((r, k) => unitOfRow(r, k) === no).length + earlier.filter((d) => d.unit === no).length;
            const sel = cov.units.find((u) => u.no === unitFilter);
            return (
              <div className={s.unitBar}>
                <div className={s.unitTabs} role="group" aria-label="Filter by unit">
                  <button type="button" className={cx(s.unitTab, unitFilter === 'all' && s.unitTabOn)} aria-pressed={unitFilter === 'all'} onClick={() => setUnitFilter('all')}>
                    <span className="label-sm">All units</span>
                    <span className="body-xs tabular text-secondary">{all.length + earlier.length} sessions</span>
                  </button>
                  {cov.units.map((u) => {
                    const pct = u.hours ? Math.min(100, Math.round((u.delivered / u.hours) * 100)) : 0;
                    return (
                      <button key={u.no} type="button" className={cx(s.unitTab, unitFilter === u.no && s.unitTabOn)} aria-pressed={unitFilter === u.no} onClick={() => setUnitFilter(u.no)} title={`${u.no} · ${u.name} · ${u.delivered} of ${u.hours} h delivered`} aria-label={`${u.no}, ${u.name}, ${u.delivered} of ${u.hours} hours delivered`}>
                        <span className={s.unitTabTop}>
                          <span className="label-sm">{u.no}</span>
                          <span className="body-xs tabular text-secondary">
                            {u.delivered}/{u.hours} h
                          </span>
                        </span>
                        <span className={s.unitTrack} aria-hidden="true">
                          <span className={cx(s.unitFill, pct >= 100 && s.unitFillDone)} style={{ width: `${pct}%` }} />
                        </span>
                      </button>
                    );
                  })}
                </div>
                <p className={cx('body-sm', s.unitNow)}>
                  {sel ? (
                    <>
                      <span className="label-md text-primary">
                        {sel.no} · {sel.name}
                      </span>
                      <span className="text-secondary tabular">
                        {' '}
                        · {sel.delivered} of {sel.hours} h delivered · {count(sel.no)} {count(sel.no) === 1 ? 'session' : 'sessions'}
                      </span>
                    </>
                  ) : null}
                </p>
              </div>
            );
          })()}
          <div className={s.tabsRow}>
            <Tabs
              label="Session plan views"
              value={tab}
              onChange={setTab}
              items={[
                { id: 'plan', label: 'Session Plan', count: all.length },
                { id: 'drafts', label: 'Drafts', count: drafts.length + (rev && (rev.status === 'draft' || rev.status === 'pending') ? 1 : 0) },
              ]}
            />
          </div>

          {tab === 'plan' ? (
            <ul className={s.weekList} aria-label="Sessions">
              {unitFilter === 'all' && earlier.length > 0 && (
                <li className={s.earlierRow}>
                  <span className="body-sm text-secondary">
                    <span className="label-md text-success">S1–S{earlier.length}</span> · {earlier.length} earlier sessions delivered
                  </span>
                  <Button size="sm" aria-expanded={showEarlier} onClick={() => setShowEarlier((v) => !v)}>
                    {showEarlier ? 'Hide' : 'Show'}
                  </Button>
                </li>
              )}
              {(unitFilter !== 'all' || showEarlier) &&
                earlier.map((d, k) =>
                  unitFilter !== 'all' && d.unit !== unitFilter ? null : (
                    <li key={`early-${k}`} className={s.week}>
                      <div className={s.weekTile} aria-hidden="true">
                        <span className="heading-sm text-success">S{k + 1}</span>
                        <span className="caption-overline text-tertiary">{d.unit}</span>
                      </div>
                      <div className={s.weekMain}>
                        <div className={s.weekTop}>
                          <span className={cx('heading-sm', s.weekTitle)}>{d.topic ?? `Session ${k + 1}`}</span>
                        </div>
                        <div className={s.weekChips}>
                          <Badge tone="success">Delivered</Badge>
                          <span className="body-sm text-secondary tabular">
                            {d.date ? `${niceDate(d.date)} · ${d.start}` : 'Delivered session'} · {d.hours} {d.hours === 1 ? 'hour' : 'hours'}
                          </span>
                        </div>
                      </div>
                    </li>
                  ),
                )}
              {all.map((r, i) => {
                if (unitFilter !== 'all' && unitOfRow(r, i) !== unitFilter) return null;
                if (unitFilter === 'all' && !allSessions && i >= SESSIONS_SHOWN) return null;
                const n = sessionNumber(plan, i);
                const mats = sessionMaterials(res, n);
                const noRec = !!noRecordSessions[course.id]?.[n];
                const pi = r.delivered ? -1 : rows.findIndex((x) => x.id === r.id);
                const row = r as PlanRow;
                const badge: { tone: BadgeTone; text: string } = r.delivered
                  ? { tone: 'success', text: 'Delivered' }
                  : row.pending
                    ? { tone: 'warning', text: row.pending.kind === 'add' ? 'Awaiting HoD approval' : 'Change awaiting HoD' }
                    : sent
                      ? { tone: 'warning', text: 'Awaiting HoD' }
                      : published && row.origin === 'planned'
                        ? { tone: 'ai', text: '✦ Planned with KAI' }
                        : published && row.origin === 'kai'
                          ? { tone: 'success', text: 'Approved' }
                          : row.origin === 'edited'
                            ? { tone: 'info', text: 'Edited by you' }
                            : row.origin === 'added'
                              ? { tone: 'info', text: 'Added by you' }
                              : row.origin === 'planned'
                                ? { tone: 'ai', text: '✦ Planned with KAI' }
                                : { tone: 'ai', text: '✦ Proposed' };
                const when = !r.delivered ? dateOf(r.id) : undefined;
                const overdue = !r.delivered && !!when?.date && when.date < TODAY;
                const recording = mats.find((m) => m.kind === 'Recording' && !(m.kai && m.hidden));
                const recordItems: MenuItem[] = [
                  { label: 'Upload recording', icon: 'upload', onClick: () => navigate(`/courses/${course.id}/recording?session=${n}`) },
                  ...(r.delivered ? [] : [{ label: noRec ? 'Record this session' : 'Don’t record this session', icon: 'video' as const, onClick: () => noRecord(n, !noRec) }]),
                ];
                const items: MenuItem[] = r.delivered
                  ? [{ label: 'Prepare session', icon: 'sparkles', ai: true, onClick: () => navigate(preparePath(course.id, n)) }, ...recordItems]
                  : [
                      ...recordItems,
                      { label: 'Edit', icon: 'edit', disabled: locked, onClick: () => setDialog({ edit: row }) },
                      { label: 'Refine with KAI', icon: 'sparkles', ai: true, disabled: locked || !!row.pending, hint: undefined, onClick: () => setDialog({ refine: row }) },
                      { label: 'Plan the session agenda', icon: 'clock', ai: true, onClick: () => setPlanner({ start: r.id }) },
                      ...(row.pending
                        ? [
                            { label: row.pending.kind === 'add' ? 'Withdraw from the plan' : 'Withdraw change', icon: 'refresh' as const, onClick: () => withdrawChange(row) },
                            { label: 'Record HoD approval (prototype)', icon: 'check' as const, onClick: () => approveChange(row) },
                          ]
                        : []),
                      { label: 'Move earlier', icon: 'chevron-up', disabled: locked || pi === 0, onClick: () => move(r.id, -1) },
                      { label: 'Move later', icon: 'chevron-down', disabled: locked || pi === rows.length - 1, onClick: () => move(r.id, 1) },
                      { label: 'Delete', icon: 'delete', danger: true, disabled: locked, onClick: () => remove(row) },
                    ];
                const outcomes = row.outcomes?.length ? row.outcomes : [`${r.co} · ${r.bloom}${row.objective ? ` · ${row.objective}` : ''}`];
                // Compact row: title + actions · date, status and recording · outcome, hours, activity and attachments
                const recLabel = recording ? recording.meta.split(' · ')[0] : noRec || !r.delivered ? 'Not recorded' : 'No recording yet';
                return (
                  <li key={r.id} className={cx(s.week, flash === r.id && s.rowMoved)}>
                    <div className={s.weekTile} aria-hidden="true">
                      <span className={cx('heading-sm', r.delivered ? 'text-success' : overdue ? 'text-danger' : 'text-brand')}>S{n}</span>
                      <span className="caption-overline text-tertiary">{unitOfRow(r, i) || '—'}</span>
                    </div>
                    <div className={s.weekMain}>
                      <div className={s.weekTop}>
                        <Link to={`/courses/${course.id}/lesson-planning/${n}`} className={cx('heading-sm', s.weekTitle)}>
                          {r.topic}
                        </Link>
                        <div className={s.weekActions}>
                          {r.delivered ? (
                            <Button size="sm" to={`/courses/${course.id}/lesson-planning/${n}`}>
                              View
                            </Button>
                          ) : (
                            <Button size="sm" variant="ai" to={preparePath(course.id, n)}>
                              Prepare session
                            </Button>
                          )}
                          <RowMenu label={`More actions for S${n}`} items={items} />
                        </div>
                      </div>
                      <div className={s.weekChips}>
                        <span className="body-sm text-secondary tabular">{r.delivered ? 'Delivered session' : when?.date ? `${niceDate(when.date)} · ${when.start}` : 'Date to be set'}</span>
                        <Badge tone={overdue ? 'danger' : badge.tone}>{overdue ? 'Overdue' : badge.text}</Badge>
                        {overdue && <Badge tone={badge.tone}>{badge.text}</Badge>}
                        <Link
                          to={recording ? `/courses/${course.id}/lesson-planning/${n}` : `/courses/${course.id}/recording?session=${n}`}
                          className={cx('label-sm', s.recPill, recording && s.recPillOn)}
                          aria-label={recording ? `Recording of S${n} · ${recLabel}` : `Upload a recording for S${n} · ${recLabel}`}
                        >
                          <Icon name={recording ? 'play' : 'video'} size={14} />
                          {recLabel}
                        </Link>
                      </div>
                      <p className={cx('body-sm text-secondary', s.weekMeta)}>
                        {outcomes.map((o) => (
                          <span key={o}>{o}</span>
                        ))}
                      </p>
                      {(mats.some((m) => m.kai && m.hidden) || sessionPlans[r.id]) && (
                        <span className={cx(l.materials, s.weekMaterials)}>
                          {mats
                            .filter((m) => m.kai && m.hidden)
                            .map((m) => (
                              <Badge key={m.id} tone="warning">
                                {m.material ?? m.kind} · draft
                              </Badge>
                            ))}
                          {sessionPlans[r.id] && (
                            <Badge tone="success">
                              Agenda ready · {sessionPlans[r.id].minutes} min · {sessionPlans[r.id].blocks.length} blocks
                            </Badge>
                          )}
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
              {unitFilter === 'all' && all.length > SESSIONS_SHOWN && (
                <li className={s.weekMore}>
                  <button type="button" className={cx('label-sm', s.moreBtn)} aria-expanded={allSessions} onClick={() => setAllSessions((v) => !v)}>
                    {allSessions ? 'Show fewer sessions' : `Show all ${all.length} sessions`}
                  </button>
                </li>
              )}
              {rows.length > 0 && unitFilter !== 'all' && !all.some((r, i) => unitOfRow(r, i) === unitFilter) && !earlier.some((d) => d.unit === unitFilter) && (
                <li className={s.weekEmpty}>
                  {(() => {
                    const saved = unfinished.find((u) => u.title.split(/,\s*/).includes(unitFilter));
                    return saved ? (
                      <EmptyState icon="calendar" title={`${unitFilter} isn’t planned yet`} body={`Your KAI plan for ${saved.title} is saved but not added to the course. Continue it to review the sessions and add them.`} action={<Button size="sm" variant="primary" to={saved.to}>Continue the plan</Button>} />
                    ) : (
                      <EmptyState icon="calendar" title={`No sessions in ${unitFilter} yet`} body="Plan the unit with KAI, or add a session yourself." action={<Button size="sm" onClick={() => setUnitFilter('all')}>Show all units</Button>} />
                    );
                  })()}
                </li>
              )}
              {rows.length === 0 && (
                <li className={s.weekEmpty}>
                  <EmptyState
                    icon="calendar"
                    title={busy ? 'KAI is drafting sessions' : 'No upcoming sessions'}
                    body={busy ? 'The proposal appears here when KAI finishes.' : 'Plan the course with KAI, or add sessions yourself.'}
                    action={
                      busy ? undefined : (
                        <Button size="sm" variant="ai" to={planCoursePath(course.id)}>
                          Plan Course with KAI
                        </Button>
                      )
                    }
                  />
                </li>
              )}
            </ul>
          ) : (
            <div className={s.drafts}>
              {rev && (rev.status === 'draft' || rev.status === 'pending') && (
                <div className={s.draftCard}>
                  <div className={s.draftText}>
                    <p className="label-md text-primary">Course plan revision · whole term</p>
                    <p className="body-xs text-secondary">
                      {revCounts?.new} new · {revCounts?.changed} changed · {revCounts?.removed} removed
                    </p>
                  </div>
                  <Badge tone={rev.status === 'pending' ? 'info' : 'warning'}>{rev.status === 'pending' ? 'Awaiting HoD approval' : 'Draft'}</Badge>
                  <Button size="sm" variant="ai" to={planCoursePath(course.id)}>
                    Open in Plan Course with KAI
                  </Button>
                </div>
              )}
              {drafts.map((d) => (
                <div key={d.id} className={s.draftCard}>
                  <div className={s.draftText}>
                    <p className="label-md text-primary">{d.topic}</p>
                    <p className="body-xs text-secondary">
                      {d.kind === 'refine' ? `Refines ${d.refLabel}` : `New in ${d.unit}`} · {d.hours} h
                    </p>
                  </div>
                  <Badge tone="ai">✦ Draft by KAI</Badge>
                  <Button size="sm" onClick={() => discardDraft(d)}>
                    Discard
                  </Button>
                  <Button size="sm" icon="plus" onClick={() => setDialog({ addToPlan: d })}>
                    Add to plan
                  </Button>
                </div>
              ))}
              {!drafts.length && !(rev && (rev.status === 'draft' || rev.status === 'pending')) && (
                <EmptyState icon="file" title="No drafts" body="Use Plan Course with KAI, Refine, or Add ▸ Add unit to create one." />
              )}
            </div>
          )}
        </Card>

        </div>
        <aside className={s.planAside} aria-label="Today, spotlight and quick actions">
          <section className={l.listCard} aria-labelledby="today-title">
            <div className={s.asideHead}>
              <h2 id="today-title" className="heading-md text-primary">
                Today
              </h2>
              <span className="body-xs text-tertiary">{niceDate(TODAY)}</span>
            </div>
            {todayRows.length ? (
              <ul className={s.todayList}>
                {todayRows.map((x) => (
                  <li key={x.id} className="body-sm text-primary">
                    <span className="label-md">{x.start}</span> · {x.topic}
                  </li>
                ))}
              </ul>
            ) : (
              <p className={cx('body-sm text-tertiary', s.todayEmpty)}>None today</p>
            )}
            <div className={s.asideFoot}>
              <Link to="/timetable" className={cx('label-sm', l.link)}>
                View full calendar →
              </Link>
            </div>
          </section>

          <section className={s.spot} aria-labelledby="spot-title">
            <p id="spot-title" className="caption-overline">
              Spotlight
            </p>
            <span className={s.spotIcon} aria-hidden="true">
              <Icon name="star" size={16} />
            </span>
            <p className="heading-md">{spotlight ? spotlight.title : 'On track'}</p>
            {spotlight && course.id === 'psy-301' && (
              <Link to="/kai/psy-301-home?focus=replan" className="label-sm" style={{ color: 'inherit', textDecoration: 'underline', textUnderlineOffset: 3 }}>
                Re-plan the rest of the term →
              </Link>
            )}
          </section>

          <section className={l.listCard} aria-labelledby="quick-title">
            <div className={s.asideHead}>
              <h2 id="quick-title" className="heading-md text-primary">
                Quick actions
              </h2>
            </div>
            <div className={s.quickGrid}>
              {[
                { label: 'Add lesson session', icon: 'plus' as const, onClick: () => setDialog({ edit: null }), disabled: locked },
                { label: 'Upload resource', icon: 'upload' as const, onClick: () => navigate(`/courses/${course.id}/resources`) },
                { label: 'Grade submissions', icon: 'check' as const, onClick: () => navigate(`/courses/${course.id}/assignment`) },
                { label: 'Post announcement', icon: 'message' as const, onClick: () => navigate(`/courses/${course.id}/forum?kai=announce`) },
              ].map((q) => (
                <button key={q.label} type="button" className={cx('label-md', s.quickTile)} onClick={q.onClick} disabled={q.disabled}>
                  <span className={s.quickIcon} aria-hidden="true">
                    <Icon name={q.icon} size={14} />
                  </span>
                  {q.label}
                </button>
              ))}
            </div>
          </section>

        {/* Checks before sending (in the side column so both columns end at a similar height) */}
        {tab === 'plan' && rows.length > 0 && !published && (
          <Card className={s.card} aria-labelledby="plan-checks">
            <h2 id="plan-checks" className="heading-sm text-primary">
              Checks before sending
            </h2>
            <ul className={s.checkList}>
              {checks.map((c) => (
                <li key={c.text} className={s.check}>
                  <span className={cx(s.checkIcon, c.ok ? s.checkOk : s.checkWarn)}>
                    <Icon name={c.ok ? 'check' : 'alert'} size={16} label={c.ok ? 'Done:' : 'Needs attention:'} />
                  </span>
                  <span className={cx('body-sm text-primary', s.checkText)}>{c.text}</span>
                  {c.action && (
                    <Button size="sm" icon="calendar" onClick={c.action.onClick}>
                      {c.action.label}
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          </Card>
        )}
        </aside>
        </div>
      </div>

      {dialog === 'send' && (
        <Dialog
          open
          onClose={() => setDialog(null)}
          title="Publish the plan?"
          description={`${rows.length} proposed ${rows.length === 1 ? 'session' : 'sessions'} for ${plan.units} are added to Lesson Planning. Students see each session when you publish its materials.`}
          footer={
            <>
              <Button onClick={() => setDialog(null)}>Cancel</Button>
              <Button variant="primary" icon="check" onClick={send}>
                Publish plan
              </Button>
            </>
          }
        >
          {openChecks.length > 0 ? (
            <Alert tone="warning" title={`${openChecks.length} ${openChecks.length === 1 ? 'check needs' : 'checks need'} attention`}>
              <ul className={s.sendList}>
                {openChecks.map((c) => (
                  <li key={c.text}>{c.text}</li>
                ))}
              </ul>
              <p>You can still publish it and fix these later in Lesson Planning.</p>
            </Alert>
          ) : (
            <Alert tone="success" title="All checks passed" />
          )}
        </Dialog>
      )}

      {dialog === 'discard' && (
        <Dialog
          open
          onClose={() => setDialog(null)}
          title="Discard this plan draft?"
          description="KAI’s proposal and your changes are removed. Delivered sessions are kept as they are."
          footer={
            <>
              <Button onClick={() => setDialog(null)}>Cancel</Button>
              <Button variant="danger" onClick={discard}>
                Discard draft
              </Button>
            </>
          }
        />
      )}

      {dialog === 'discardRevision' && rev && (
        <Dialog
          open
          onClose={() => setDialog(null)}
          title="Discard the course plan revision?"
          description="The saved Plan Course with KAI draft is removed. The session plan below is not changed."
          footer={
            <>
              <Button onClick={() => setDialog(null)}>Cancel</Button>
              <Button
                variant="danger"
                onClick={() => {
                  const before = rev;
                  setCourseKai(course.id, { plan: null });
                  setDialog(null);
                  setToast({ message: 'Course plan revision discarded', undo: () => setCourseKai(course.id, { plan: before }) });
                }}
              >
                Discard revision
              </Button>
            </>
          }
        />
      )}

      {dialog === 'bulk' && <BulkUploadDialog sample={BULK_SAMPLE_ROWS} onClose={() => setDialog(null)} onCreate={bulkCreate} />}

      {dialog === 'addUnit' && (
        <AddUnitDialog
          courseId={course.id}
          onClose={() => setDialog(null)}
          onSave={(u, sessions) => {
            setCourseKai(course.id, (k) => ({
              extraUnits: [...k.extraUnits, u],
              drafts: [
                ...sessions.map((r, i): SessionDraft => ({ id: `du-${Date.now()}-${i}`, kind: 'unit', unit: u.no, topic: r.topic, obj: r.obj, act: r.act, hours: r.hours, bloom: r.bloom, co: u.co, createdAt: nowStamp() })),
                ...k.drafts,
              ],
            }));
            setDialog(null);
            if (sessions.length) {
              setTab('drafts');
              setToast({ message: `${u.no} · ${u.name} added with ${sessions.length} draft ${sessions.length === 1 ? 'session' : 'sessions'} · add them to the plan from Drafts`, tone: 'success' });
            } else {
              setToast({ message: `${u.no} · ${u.name} added · Plan Course with KAI picks it up`, tone: 'success', action: { label: 'Plan course', to: planCoursePath(course.id) } });
            }
          }}
        />
      )}

      {dialog && typeof dialog === 'object' && 'refine' in dialog && (
        <RefineDialog
          label={labelOf(dialog.refine.id)}
          row={dialog.refine}
          unit={unitOf(dialog.refine.id) || 'this unit'}
          onClose={() => setDialog(null)}
          onDraft={(p) => saveRefineDraft(dialog.refine, p)}
          onSubmit={(p) => submitChange(dialog.refine, p)}
        />
      )}

      {dialog && typeof dialog === 'object' && 'addToPlan' in dialog && (
        <AddToPlanDialog
          courseId={course.id}
          state={state}
          draft={dialog.addToPlan}
          refLabel={dialog.addToPlan.refOf && rowIndex(dialog.addToPlan.refOf) >= 0 ? `${labelOf(dialog.addToPlan.refOf)} · ${rows.find((r) => r.id === dialog.addToPlan.refOf)?.topic}` : dialog.addToPlan.refLabel}
          approved={false}
          onClose={() => setDialog(null)}
          onAdd={(v) => addDraftToPlan(dialog.addToPlan, v)}
        />
      )}

      {dialog && typeof dialog === 'object' && 'edit' in dialog && (
        <SessionDialog
          key={dialog.edit?.id ?? 'new'}
          title={dialog.edit ? `Edit S${sessionNumber(plan, rowIndex(dialog.edit.id))}` : `Add S${sessionNumber(plan, all.length)}`}
          row={dialog.edit}
          outcomes={plan.outcomes}
          unit={dialog.edit ? unitOf(dialog.edit.id) : undefined}
          unitCo={dialog.edit ? kp?.units.find((u) => u.no === unitOf(dialog.edit!.id))?.co : undefined}
          onClose={() => setDialog(null)}
          onSave={(v) => saveRow(dialog.edit, v)}
        />
      )}

      <SessionKaiBuilder
        key={planner?.start ?? 'any'}
        open={!!planner}
        onClose={() => setPlanner(null)}
        courseTitle={course.title}
        sessions={rows.map((r) => ({ id: r.id, label: labelOf(r.id), topic: r.topic }))}
        start={planner?.start}
        onSave={(id, p) => {
          const before = sessionPlans;
          setSessionPlans({ ...before, [id]: p });
          setPlanner(null);
          setToast({ message: `Agenda saved to ${labelOf(id)} · ${p.minutes} min · students see nothing`, tone: 'success', undo: () => setSessionPlans(before) });
        }}
      />
      {toast && (
        <Toast
          message={toast.message}
          tone={toast.tone}
          onClose={closeToast}
          action={
            toast.undo
              ? {
                  label: 'Undo',
                  onClick: () => {
                    toast.undo?.();
                    setToast(null);
                  },
                }
              : toast.action
                ? {
                    label: toast.action.label,
                    onClick: () => {
                      if (toast.action?.to) navigate(toast.action.to);
                      toast.action?.onClick?.();
                      setToast(null);
                    },
                  }
                : undefined
          }
        />
      )}
    </CourseShell>
  );
}

/* ── Session editor (Add / Edit) with Assist with KAI ── */
type SessionValues = Pick<PlanSession, 'topic' | 'co' | 'bloom' | 'activity'> & Pick<PlanRow, 'description' | 'outcomes' | 'summary'>;

function SessionDialog({
  title,
  row,
  outcomes,
  unit,
  unitCo,
  onClose,
  onSave,
}: {
  title: string;
  row: PlanRow | null;
  outcomes: string[];
  unit?: string;
  unitCo?: string;
  onClose: () => void;
  onSave: (v: SessionValues) => void;
}) {
  const [v, setV] = useState({
    topic: row?.topic ?? '',
    co: row?.co ?? outcomes[0],
    bloom: row?.bloom ?? ('Understand' as Bloom),
    activity: row?.activity ?? '',
    description: row?.description ?? row?.objective ?? '',
    outcomes: (row?.outcomes ?? []).join('\n'),
    summary: row?.summary ?? '',
  });
  const [tried, setTried] = useState(false);
  const [note, setNote] = useState('');
  const noTopic = !v.topic.trim();
  const noActivity = !v.activity.trim();
  const submit = () => {
    setTried(true);
    if (noTopic || noActivity) return;
    onSave({
      topic: v.topic.trim(),
      co: v.co,
      bloom: v.bloom,
      activity: v.activity.trim(),
      description: v.description.trim() || undefined,
      outcomes: v.outcomes.split('\n').map((x) => x.trim()).filter(Boolean),
      summary: v.summary.trim() || undefined,
    });
  };
  const join = (a: string, b: string, sep = '\n\n') => (a.trim() ? `${a.trim()}${sep}${b}` : b);
  const apply = (kind: AssistKind, mode: 'replace' | 'append', text: string) => {
    if (kind === 'desc') setV((x) => ({ ...x, description: mode === 'append' ? join(x.description, text) : text }));
    if (kind === 'outs') setV((x) => ({ ...x, outcomes: mode === 'append' ? join(x.outcomes, text, '\n') : text }));
    if (kind === 'sum') setV((x) => ({ ...x, summary: mode === 'append' ? join(x.summary, text) : text }));
    if (kind === 'co') {
      if (mode === 'replace') setV((x) => ({ ...x, co: outcomes.includes(text) ? text : x.co }));
      else setV((x) => ({ ...x, outcomes: join(x.outcomes, `Maps to ${text}`, '\n') }));
    }
    setNote(kind === 'sum' ? 'Inserted as a draft summary · students see it only after you publish the session' : 'Inserted · review the wording before you save');
  };
  return (
    <Dialog
      open
      onClose={onClose}
      width={640}
      title={title}
      description={row ? 'Changes apply to this session in the plan.' : 'The new session is added at the end of the plan.'}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" icon={row ? 'check' : 'plus'} onClick={submit}>
            {row ? 'Save session' : 'Add session'}
          </Button>
        </>
      }
    >
      <form
        className={s.fields}
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        {tried && (noTopic || noActivity) && (
          <Alert title={`Add ${noTopic && noActivity ? 'a topic and an activity' : noTopic ? 'a topic' : 'an activity'}`}>Every session needs both.</Alert>
        )}
        <div className={s.field}>
          <span className="label-sm text-secondary">Topic</span>
          <Input aria-label="Topic" className={cx(tried && noTopic && s.fieldError)} aria-invalid={tried && noTopic} value={v.topic} onChange={(e) => setV({ ...v, topic: e.target.value })} autoFocus />
        </div>
        <div className={s.fieldRow}>
          <div className={s.field}>
            <span className="label-sm text-secondary">Course outcome</span>
            <SelectField label="Course outcome" value={v.co} onChange={(co) => setV({ ...v, co })} options={outcomes.map((o) => ({ value: o, label: o }))} />
          </div>
          <div className={s.field}>
            <span className="label-sm text-secondary">Bloom level</span>
            <SelectField label="Bloom level" value={v.bloom} onChange={(bloom) => setV({ ...v, bloom })} options={BLOOM_LEVELS.map((b) => ({ value: b, label: b }))} />
          </div>
        </div>
        <div className={s.field}>
          <span className="label-sm text-secondary">Activity</span>
          <Input
            aria-label="Activity"
            className={cx(tried && noActivity && s.fieldError)}
            aria-invalid={tried && noActivity}
            value={v.activity}
            placeholder="For example: lecture with examples"
            onChange={(e) => setV({ ...v, activity: e.target.value })}
          />
        </div>
        <AssistWithKai topic={v.topic} activity={v.activity} unit={unit} unitCo={unitCo ?? v.co} bloom={v.bloom} onApply={apply} />
        {note && (
          <p className="body-xs text-ai" role="status">
            {note}
          </p>
        )}
        <div className={s.field}>
          <span className="label-sm text-secondary">Session description</span>
          <TextArea aria-label="Session description" rows={4} value={v.description} onChange={(e) => setV({ ...v, description: e.target.value })} />
        </div>
        <div className={s.field}>
          <span className="label-sm text-secondary">Learning outcomes (one per line)</span>
          <TextArea aria-label="Learning outcomes (one per line)" rows={3} value={v.outcomes} onChange={(e) => setV({ ...v, outcomes: e.target.value })} />
        </div>
        <div className={s.field}>
          <span className="label-sm text-secondary">Student summary · draft, students see it only after you publish the session</span>
          <TextArea aria-label="Student summary" rows={3} value={v.summary} onChange={(e) => setV({ ...v, summary: e.target.value })} />
        </div>
        <button type="submit" hidden />
      </form>
    </Dialog>
  );
}
