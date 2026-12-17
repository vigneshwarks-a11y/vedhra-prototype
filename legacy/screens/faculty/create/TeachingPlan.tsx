import { useCallback, useEffect, useState } from 'react';
import { Alert02Icon, Clock01Icon, File02Icon, RefreshIcon } from '@hugeicons/core-free-icons';
import type { IconSvgElement } from '@hugeicons/react';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { Icon, type IconName } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { Card, CardHeader, StatStrip } from '@/components/composites';
import { Chip, Input, SidePanel, Toast } from '@/components/controls';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { KaiLauncher } from '@/layout/KaiLauncher';
import {
  currentWeek,
  planColumns,
  sampleChecks,
  sampleInputs,
  samplePlan,
  samplePlanStats,
  sampleSuggestion,
  type PlanSession,
  type PlanWeek,
  type SessionKind,
} from '@/data/teachingPlan.sample';
import f from './flow.module.css';
import s from './TeachingPlan.module.css';

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

const INPUT_ICON: Record<string, IconName | IconSvgElement> = { file: File02Icon, clock: Clock01Icon, event: 'event', calendar: 'calendar' };

const KIND_CLASS: Record<SessionKind, string> = {
  module1: s.kModule1,
  module2: s.kModule2,
  module3: s.kModule3,
  module4: s.kModule4,
  module5: s.kModule5,
  revision: s.kRevision,
  assessment: s.kAssessment,
  buffer: s.kBuffer,
  rescheduled: s.kDashed,
  holiday: s.kHoliday,
  exam: s.kHoliday,
};

/** Choices in the session editor */
const EDIT_KINDS: { kind: SessionKind; label: string }[] = [
  { kind: 'module1', label: 'Module 1' },
  { kind: 'module2', label: 'Module 2' },
  { kind: 'module3', label: 'Module 3' },
  { kind: 'module4', label: 'Module 4' },
  { kind: 'module5', label: 'Module 5' },
  { kind: 'revision', label: 'Revision' },
  { kind: 'buffer', label: 'Buffer' },
  { kind: 'holiday', label: 'No class' },
];

const clonePlan = (p: PlanWeek[]) => p.map((w) => ({ ...w, sessions: w.sessions.map((x) => ({ ...x })) as PlanWeek['sessions'] }));

type Suggestion = 'open' | 'kept' | 'dismissed';
type Editing = { weekId: string; index: number; session: PlanSession } | null;

/** 17 Teaching plan (Figma 35:3349). KAI drafts the plan; nothing changes in the timetable until the faculty applies it. */
export function TeachingPlan() {
  usePageBreadcrumb('Courses / Cognitive Psychology / Teaching plan');
  const [plan, setPlan] = useState<PlanWeek[]>(() => clonePlan(samplePlan));
  const [suggestion, setSuggestion] = useState<Suggestion>('open');
  const [showAll, setShowAll] = useState(false);
  const [editing, setEditing] = useState<Editing>(null);
  const [edited, setEdited] = useState<Set<string>>(() => new Set());
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [notifyMoved, setNotifyMoved] = useState(true);
  const [applied, setApplied] = useState<string | null>(null);
  const [regenerating, setRegenerating] = useState(false);
  const [toast, setToast] = useState<{ message: string; undo?: () => void } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);

  const weeks = showAll ? plan : plan.filter((w) => w.week >= 5 && w.week <= 10);
  const key = (weekId: string, i: number) => `${weekId}:${i}`;
  const isSuggested = (weekId: string, i: number) => suggestion === 'open' && weekId === sampleSuggestion.weekId && i === sampleSuggestion.index;

  const sessionCount = plan.reduce((n, w) => n + w.sessions.filter((x) => x.kind !== 'holiday' && x.kind !== 'exam').length, 0);
  const buffers = plan.flatMap((w) => w.sessions.filter((x) => x.kind === 'buffer').map(() => w.week));
  const stats = samplePlanStats.map((st) =>
    st.label === 'Sessions'
      ? { ...st, value: String(sessionCount) }
      : st.label === 'Buffer'
      ? {
          ...st,
          value: `${buffers.length} ${buffers.length === 1 ? 'session' : 'sessions'}`,
          meta: buffers.length ? buffers.map((b) => `Week ${b}`).join(' and ') : 'none left',
        }
      : st,
  );

  const setSession = (weekId: string, index: number, session: PlanSession) =>
    setPlan((p) => p.map((w) => (w.id === weekId ? { ...w, sessions: w.sessions.map((x, i) => (i === index ? session : x)) as PlanWeek['sessions'] } : w)));

  const keep = () => {
    const before = plan.find((w) => w.id === sampleSuggestion.weekId)!.sessions[sampleSuggestion.index];
    setSession(sampleSuggestion.weekId, sampleSuggestion.index, { ...sampleSuggestion.session });
    setSuggestion('kept');
    setApplied(null);
    setToast({
      message: 'Week 9 buffer now holds a Module 3 recap',
      undo: () => {
        setSession(sampleSuggestion.weekId, sampleSuggestion.index, before);
        setSuggestion('open');
      },
    });
  };

  const dismiss = () => {
    setSuggestion('dismissed');
    setToast({ message: 'Suggestion dismissed. The Week 9 buffer stays free.', undo: () => setSuggestion('open') });
  };

  // Regenerate: simulate KAI rebuilding the plan from the same inputs.
  useEffect(() => {
    if (!regenerating) return;
    const t = setTimeout(() => {
      const prev = { plan, suggestion, edited, applied };
      setPlan(clonePlan(samplePlan));
      setSuggestion('open');
      setEdited(new Set());
      setApplied(null);
      setRegenerating(false);
      setToast({
        message: prev.edited.size ? 'Plan regenerated. Your edits were replaced.' : 'Plan regenerated from the same sources',
        undo: () => {
          setPlan(prev.plan);
          setSuggestion(prev.suggestion);
          setEdited(prev.edited);
          setApplied(prev.applied);
        },
      });
    }, 1600);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [regenerating]);

  const apply = () => {
    const at = new Date().toTimeString().slice(0, 5);
    setApplied(at);
    setConfirmOpen(false);
    setToast({ message: `${sessionCount} sessions added to your timetable`, undo: () => setApplied(null) });
  };

  const saveEdit = (session: PlanSession) => {
    if (!editing) return;
    const before = editing.session;
    const { weekId, index } = editing;
    const k = key(weekId, index);
    setSession(weekId, index, session);
    setEdited((e) => new Set(e).add(k));
    if (isSuggested(weekId, index)) setSuggestion('dismissed');
    setApplied(null);
    setEditing(null);
    setToast({
      message: 'Session updated',
      undo: () => {
        setSession(weekId, index, before);
        setEdited((e) => {
          const n = new Set(e);
          n.delete(k);
          return n;
        });
      },
    });
  };

  return (
    <>
      <header className={s.header}>
        <div className={s.headerText}>
          <div className={s.titleRow}>
            <h1 className="heading-xl text-primary">Teaching plan</h1>
            {applied ? <Badge tone="success">Applied {applied}</Badge> : <Badge tone="ai">Draft by KAI</Badge>}
          </div>
          <p className="body-sm text-tertiary">Cognitive Psychology · Semester 3 · built from your syllabus, credit hours and the academic calendar</p>
        </div>
        <div className={s.headerActions}>
          <Button width={184} icon={null} disabled={regenerating} onClick={() => setRegenerating(true)}>
            <span className={f.iconLabel}>
              <Icon name={RefreshIcon} size={16} />
              {regenerating ? 'Regenerating…' : 'Regenerate'}
            </span>
          </Button>
          {applied ? (
            <Button width={184} icon="calendar" to="/timetable">
              Open timetable
            </Button>
          ) : (
            <Button variant="primary" icon="calendar" width={184} disabled={regenerating} onClick={() => setConfirmOpen(true)}>
              Apply to timetable
            </Button>
          )}
        </div>
      </header>

      <StatStrip stats={stats} label="Plan summary" />

      <div className={f.columns}>
        <div className={f.left}>
          <Card className={f.card} aria-labelledby="weeks">
            <div className={f.cardHead}>
              <h2 id="weeks" className="heading-sm text-primary">
                Week by week
              </h2>
              <button type="button" className={f.textButton} aria-pressed={showAll} onClick={() => setShowAll((v) => !v)}>
                {showAll ? 'Show weeks 5 to 10' : 'Show all 16 weeks'}
              </button>
            </div>
            <div className={cx(s.gridWrap, regenerating && s.busy)} aria-busy={regenerating}>
              <table className={s.grid}>
                <caption className="visually-hidden">Teaching plan by week. Select a session to change it.</caption>
                <thead>
                  <tr>
                    <th scope="col" className={cx('caption-overline', s.weekCol)}>
                      Week
                    </th>
                    {planColumns.map((c) => (
                      <th key={c} scope="col" className="caption-overline">
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {weeks.map((w) => {
                    const past = w.week < currentWeek;
                    const now = w.week === currentWeek;
                    return (
                      <tr key={w.id} className={cx(now && s.rowNow)}>
                        <th scope="row" className={s.weekCol}>
                          <span className={cx('label-md', now ? s.textBrand : 'text-primary')}>W{w.week}</span>
                          <span className="body-xs text-tertiary">{w.date}</span>
                        </th>
                        {w.sessions.map((x, i) => {
                          const suggested = isSuggested(w.id, i);
                          const wasEdited = edited.has(key(w.id, i));
                          return (
                            <td key={i}>
                              <button
                                type="button"
                                className={cx(s.block, KIND_CLASS[x.kind], suggested && s.kDashed, past && s.past)}
                                onClick={() => setEditing({ weekId: w.id, index: i, session: x })}
                                aria-label={`Week ${w.week}, ${planColumns[i]}: ${x.label}, ${x.title}${suggested ? ', affected by a KAI suggestion' : ''}${past ? ', taught' : ''}. Change session`}
                              >
                                <span className={cx('caption-overline', s.blockLabel)}>
                                  {x.label}
                                  {wasEdited && ' · edited'}
                                </span>
                                <span className={cx('label-sm', s.blockTitle)}>{x.title}</span>
                              </button>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        <div className={f.right}>
          <Card className={f.card} aria-labelledby="used">
            <CardHeader id="used" title="What KAI used" />
            <ul className={s.inputs}>
              {sampleInputs.map((it) => (
                <li key={it.id} className={s.inputRow}>
                  <span className={f.tile}>
                    <Icon name={INPUT_ICON[it.icon]} size={16} />
                  </span>
                  <span className={f.fileText}>
                    <span className="label-md text-primary">{it.title}</span>
                    <span className="body-xs text-tertiary">{it.meta}</span>
                  </span>
                </li>
              ))}
            </ul>
          </Card>

          {suggestion === 'open' && (
            <section className={f.kaiBox} aria-label={`KAI: ${sampleSuggestion.title}`}>
              <div className={f.kaiMeta}>
                <Icon name="sparkles" size={14} />
                <span className="caption-overline">KAI</span>
                <span className="body-xs text-tertiary">{sampleSuggestion.source}</span>
              </div>
              <h3 className="heading-sm text-primary">{sampleSuggestion.title}</h3>
              <p className="body-sm text-secondary">{sampleSuggestion.body}</p>
              <div className={f.kaiActions}>
                <Button size="sm" icon="check" onClick={keep}>
                  Keep the change
                </Button>
                <Button size="sm" onClick={dismiss}>
                  Not now
                </Button>
              </div>
            </section>
          )}

          <Card className={f.card} aria-labelledby="checks">
            <CardHeader id="checks" title="Checks" />
            <ul className={s.checks}>
              {sampleChecks.map((c) => (
                <li key={c.id} className={s.check}>
                  <span className={c.ok ? s.checkOk : s.checkWarn}>
                    <Icon name={c.ok ? 'check' : Alert02Icon} size={16} label={c.ok ? 'Passed' : 'Needs attention'} />
                  </span>
                  <span className="body-sm text-primary">{c.text}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      <SessionEditor editing={editing} onClose={() => setEditing(null)} onSave={saveEdit} />

      <SidePanel
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title={<span className="heading-md text-primary">Apply plan to your timetable?</span>}
        footer={
          <>
            <Button onClick={() => setConfirmOpen(false)}>Keep as draft</Button>
            <Button variant="primary" icon="calendar" onClick={apply}>
              Apply {sessionCount} sessions
            </Button>
          </>
        }
      >
        <div className={f.panelBody}>
          <p className="body-md text-secondary">This adds the plan to your timetable. You can still move or cancel any session afterwards.</p>
          <ul className={s.checks}>
            <li className={s.check}>
              <span className={s.checkOk}>
                <Icon name="check" size={16} />
              </span>
              <span className="body-sm text-primary">{sessionCount} sessions on Mon and Wed 09:00, Fri 11:00</span>
            </li>
            <li className={s.check}>
              <span className={s.checkOk}>
                <Icon name="check" size={16} />
              </span>
              <span className="body-sm text-primary">
                {buffers.length} buffer {buffers.length === 1 ? 'session' : 'sessions'} kept free
                {buffers.length ? ` (Week ${buffers.join(' and Week ')})` : ''}
              </span>
            </li>
            <li className={s.check}>
              <span className={s.checkWarn}>
                <Icon name={Alert02Icon} size={16} />
              </span>
              <span className="body-sm text-primary">Fri 27 Nov tutorial moves to Thu 26 Nov, 12:00</span>
            </li>
          </ul>
          <label className={f.checkRow}>
            <Checkbox aria-label="Tell students about the moved tutorial" checked={notifyMoved} onChange={() => setNotifyMoved((v) => !v)} />
            <span className="body-sm text-primary">Tell Section A about the moved tutorial</span>
          </label>
          <p className="body-xs text-tertiary">Students only see sessions in their timetable. Lesson content is published separately.</p>
        </div>
      </SidePanel>

      {toast && (
        <Toast
          message={toast.message}
          action={toast.undo ? { label: 'Undo', onClick: () => { toast.undo?.(); setToast(null); } } : undefined}
          onClose={closeToast}
        />
      )}
      <KaiLauncher />
    </>
  );
}

function SessionEditor({ editing, onClose, onSave }: { editing: Editing; onClose: () => void; onSave: (s: PlanSession) => void }) {
  const [kind, setKind] = useState<SessionKind>('module3');
  const [title, setTitle] = useState('');
  useEffect(() => {
    if (editing) {
      setKind(editing.session.kind);
      setTitle(editing.session.title);
    }
  }, [editing]);

  const locked = editing && ['assessment', 'exam', 'rescheduled'].includes(editing.session.kind);
  const label = EDIT_KINDS.find((k) => k.kind === kind)?.label ?? editing?.session.label ?? '';

  return (
    <SidePanel
      open={!!editing}
      onClose={onClose}
      title={<span className="heading-md text-primary">Change session</span>}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" icon="check" disabled={!!locked || !title.trim()} onClick={() => onSave({ kind, label, title: title.trim() })}>
            Save session
          </Button>
        </>
      }
    >
      {editing && (
        <div className={f.panelBody}>
          {locked ? (
            <p className="body-sm text-secondary">
              {editing.session.label} · {editing.session.title}. Assessment, exam and rescheduled slots come from the academic calendar and your
              timetable, so they cannot be changed here.
            </p>
          ) : (
            <>
              <div className={f.field}>
                <span className="label-md text-primary">Type</span>
                <div className={f.chips} role="group" aria-label="Session type">
                  {EDIT_KINDS.map((k) => (
                    <Chip key={k.kind} selected={kind === k.kind} onClick={() => setKind(k.kind)}>
                      {k.label}
                    </Chip>
                  ))}
                </div>
              </div>
              <label className={f.field}>
                <span className="label-md text-primary">Topic</span>
                <Input aria-label="Session topic" value={title} onChange={(e) => setTitle(e.target.value)} />
              </label>
              <p className="body-xs text-tertiary">KAI re-runs the checks after you save. Nothing changes in your timetable until you apply the plan.</p>
            </>
          )}
        </div>
      )}
    </SidePanel>
  );
}
