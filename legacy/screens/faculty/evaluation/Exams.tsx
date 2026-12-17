import { useMemo, useRef, useState } from 'react';
import { ArrowRight01Icon, Alert02Icon, File02Icon, TaskAdd01Icon } from '@hugeicons/core-free-icons';
import type { IconSvgElement } from '@hugeicons/react';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { Card, CardHeader, KaiInsight, KaiNote } from '@/components/composites';
import { EmptyState, PageHeader, SidePanel, Tabs, Toast } from '@/components/controls';
import t from '@/components/table.module.css';
import { useKai } from '@/layout/KaiContext';
import { KaiLauncher } from '@/layout/KaiLauncher';
import {
  EXAM_STATUS,
  TODAY_KEY,
  sampleBundles,
  sampleDistributions,
  samplePaperDraft as paper,
  sampleExamTasks,
  sampleSeating,
  sampleWeek,
  type ExamStatus,
  type ExamTask,
  type ExamType,
} from '@/data/exams.sample';
import { GradeChart } from './GradeChart';
import { KaiSource, SelectMenu, cx } from './shared';
import s from './Exams.module.css';

type TabId = 'all' | ExamType;
type StatusFilter = 'any' | ExamStatus;

const TYPE_ICON: Record<ExamType, IconSvgElement> = {
  paper: File02Icon,
  invigilation: Alert02Icon,
  evaluation: TaskAdd01Icon,
};
const TYPE_LABEL: Record<ExamType, string> = {
  paper: 'Question papers',
  invigilation: 'Invigilation',
  evaluation: 'Evaluation',
};

type Panel = { kind: 'paper' | 'seating' | 'bundle'; taskId: string } | null;

/** 12 Exams (Figma 28:2852) */
export function Exams() {
  const { ask } = useKai();
  const [tasks, setTasks] = useState<ExamTask[]>(sampleExamTasks);
  const [tab, setTab] = useState<TabId>('all');
  const [status, setStatus] = useState<StatusFilter>('any');
  const [panel, setPanel] = useState<Panel>(null);
  const [toast, setToast] = useState<{ message: string; undo?: () => void } | null>(null);
  const [insightOpen, setInsightOpen] = useState(true);
  const [uploadFor, setUploadFor] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const countBy = (type: ExamType) => tasks.filter((x) => x.type === type).length;
  const tabs = [
    { id: 'all' as const, label: 'All', count: tasks.length },
    { id: 'paper' as const, label: 'Question papers', count: countBy('paper') },
    { id: 'invigilation' as const, label: 'Invigilation', count: countBy('invigilation') },
    { id: 'evaluation' as const, label: 'Evaluation', count: countBy('evaluation') },
  ];

  const visible = tasks.filter((x) => (tab === 'all' || x.type === tab) && (status === 'any' || x.status === status));
  const firstVisibleId = visible[0]?.id;

  /** Remove a handled task, with Undo that puts it back where it was. */
  const resolve = (task: ExamTask, message: string) => {
    const index = tasks.findIndex((x) => x.id === task.id);
    setTasks((prev) => prev.filter((x) => x.id !== task.id));
    setPanel(null);
    setToast({
      message,
      undo: () => {
        setTasks((prev) => {
          if (prev.some((x) => x.id === task.id)) return prev;
          const next = [...prev];
          next.splice(index, 0, task);
          return next;
        });
        setToast(null);
      },
    });
  };

  const runAction = (task: ExamTask) => {
    switch (task.action) {
      case 'Review draft':
        setPanel({ kind: 'paper', taskId: task.id });
        break;
      case 'View seating':
        setPanel({ kind: 'seating', taskId: task.id });
        break;
      case 'Open bundle':
        setPanel({ kind: 'bundle', taskId: task.id });
        break;
      case 'Upload':
        setUploadFor(task.id);
        fileRef.current?.click();
        break;
      case 'Accept':
        resolve(task, task.doneMessage);
        break;
    }
  };

  const paperTask = tasks.find((x) => x.id === 't1');
  const panelTask = panel ? tasks.find((x) => x.id === panel.taskId) : undefined;

  return (
    <>
      <PageHeader
        title="Exams"
        subtitle="Your exam schedule, requests and evaluation tasks"
        actions={
          <SelectMenu<StatusFilter>
            label="Filter by status"
            value={status}
            onChange={setStatus}
            options={[
              { value: 'any', label: 'Any status' },
              { value: 'draft-ready', label: 'Draft ready' },
              { value: 'pending', label: 'Pending' },
              { value: 'today', label: 'Today' },
              { value: 'scores-drafted', label: 'Scores drafted' },
            ]}
          />
        }
      />

      <Tabs items={tabs} value={tab} onChange={setTab} label="Exam task types" />

      <div className={s.columns}>
        <div className={s.left}>
          <Card aria-labelledby="exam-attention-title">
            <CardHeader id="exam-attention-title" title="Needs attention" />
            {visible.length === 0 ? (
              <EmptyState
                title={tasks.length === 0 ? 'Nothing needs you right now' : 'No tasks match this view'}
                body={tasks.length === 0 ? 'New papers, duties and scripts will show up here.' : 'Try another tab or status.'}
                action={
                  tasks.length > 0 && (status !== 'any' || tab !== 'all') ? (
                    <Button size="sm" onClick={() => { setStatus('any'); setTab('all'); }}>
                      Show all tasks
                    </Button>
                  ) : undefined
                }
              />
            ) : (
              <ul className={s.rowList}>
                {visible.map((task) => {
                  const primary = task.id === firstVisibleId;
                  const st = EXAM_STATUS[task.status];
                  return (
                    <li key={task.id} className={s.attentionRow}>
                      <span className={s.tile}>
                        <Icon name={TYPE_ICON[task.type]} size={16} />
                      </span>
                      <div className={s.rowText}>
                        <p className="label-md text-primary">{task.title}</p>
                        <p className="body-xs text-tertiary">{task.meta}</p>
                      </div>
                      <Badge tone={st.tone}>{st.label}</Badge>
                      <Button
                        size="sm"
                        icon={null}
                        variant={primary ? 'primary' : 'secondary'}
                        width={132}
                        onClick={() => runAction(task)}
                        aria-label={`${task.action}: ${task.title}`}
                      >
                        {task.action}
                      </Button>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          <GradeDistribution />
        </div>

        <div className={s.right}>
          <ScheduleCard />

          {insightOpen && paperTask && (
            <KaiInsight
              title="End-term paper drafted from your blueprint"
              body={paper.summary}
              source={paper.source}
              action={{ label: 'Review draft', onClick: () => setPanel({ kind: 'paper', taskId: 't1' }) }}
              onDismiss={() => setInsightOpen(false)}
            />
          )}

          <Card aria-labelledby="by-type-title">
            <h2 id="by-type-title" className="heading-sm text-primary">
              By type
            </h2>
            <ul className={s.typeList}>
              {(['paper', 'invigilation', 'evaluation'] as ExamType[]).map((type) => (
                <li key={type}>
                  <button
                    type="button"
                    className={cx(s.typeRow, tab === type && s.typeRowActive)}
                    aria-pressed={tab === type}
                    onClick={() => setTab(tab === type ? 'all' : type)}
                  >
                    <span className={s.typeTile}>
                      <Icon name={TYPE_ICON[type]} size={16} />
                    </span>
                    <span className={s.rowText}>
                      <span className="label-md text-primary">{TYPE_LABEL[type]}</span>
                      <span className="body-xs text-tertiary">{typeMeta(type, tasks)}</span>
                    </span>
                    <Icon name={ArrowRight01Icon} size={16} className={s.chev} />
                  </button>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept=".pdf,.doc,.docx"
        className="visually-hidden"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          const file = e.target.files?.[0];
          const task = tasks.find((x) => x.id === uploadFor);
          if (file && task) resolve(task, `${file.name} uploaded for ${task.title.split(' · ')[1]}.`);
          e.target.value = '';
          setUploadFor(null);
        }}
      />

      {/* Paper draft review: KAI drafted it, the faculty approves. */}
      <SidePanel
        open={panel?.kind === 'paper' && !!panelTask}
        onClose={() => setPanel(null)}
        title={<span className="heading-md text-primary">Review paper draft</span>}
        footer={
          <>
            <Button variant="ai" onClick={() => ask('Revise the Cognitive Psychology end-term paper: make Section B more applied')}>
              Ask KAI to revise
            </Button>
            <Button variant="primary" icon="check" onClick={() => panelTask && resolve(panelTask, panelTask.doneMessage)}>
              Approve paper
            </Button>
          </>
        }
      >
        <div className={s.panelStack}>
          <KaiSource>{paper.source}</KaiSource>
          <h3 className="heading-sm text-primary">{paper.title}</h3>
          <p className="body-sm text-secondary">{paper.summary}</p>
          <div className={t.wrap}>
            <table className={t.table}>
              <thead>
                <tr>
                  <th scope="col">Section</th>
                  <th scope="col" className={t.num}>Questions</th>
                  <th scope="col" className={t.num}>Marks</th>
                  <th scope="col">COs</th>
                </tr>
              </thead>
              <tbody>
                {paper.sections.map((sec) => (
                  <tr key={sec.name}>
                    <th scope="row" className="label-md">{sec.name}</th>
                    <td className={t.num}>{sec.questions}</td>
                    <td className={t.num}>{sec.marks}</td>
                    <td>{sec.cos}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="body-xs text-tertiary">Approving marks the draft as yours. Nothing is sent to the Controller of Examinations until you send it.</p>
        </div>
      </SidePanel>

      <SidePanel
        open={panel?.kind === 'seating' && !!panelTask}
        onClose={() => setPanel(null)}
        title={<span className="heading-md text-primary">Seating · Exam Hall 2</span>}
        footer={<Button onClick={() => setPanel(null)}>Close seating</Button>}
      >
        <div className={s.panelStack}>
          <p className="body-sm text-secondary">Today 10:00 to 11:30 · 30 students · from the exam cell</p>
          <div className={t.wrap}>
            <table className={t.table}>
              <thead>
                <tr>
                  <th scope="col">Seats</th>
                  <th scope="col">Batch</th>
                  <th scope="col" className={t.num}>Students</th>
                </tr>
              </thead>
              <tbody>
                {sampleSeating.map((r) => (
                  <tr key={r.seat}>
                    <th scope="row" className="label-md tabular">{r.seat}</th>
                    <td>{r.batch}</td>
                    <td className={t.num}>{r.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </SidePanel>

      {panel?.kind === 'bundle' && panelTask && (
        <BundlePanel task={panelTask} onClose={() => setPanel(null)} onConfirm={() => resolve(panelTask, panelTask.doneMessage)} />
      )}

      {toast && <Toast message={toast.message} action={toast.undo ? { label: 'Undo', onClick: toast.undo } : undefined} onClose={() => setToast(null)} />}
      <KaiLauncher />
    </>
  );
}

function typeMeta(type: ExamType, tasks: ExamTask[]) {
  const of = tasks.filter((x) => x.type === type);
  if (type === 'paper') {
    const pending = of.filter((x) => x.status === 'pending').length;
    const drafts = of.filter((x) => x.status === 'draft-ready').length;
    return `${pending} pending · ${drafts} draft ready`;
  }
  if (type === 'invigilation') {
    const today = of.filter((x) => x.status === 'today').length;
    return `${of.length} ${of.length === 1 ? 'duty' : 'duties'} · ${today} today`;
  }
  const scripts = of.reduce((n, x) => n + (sampleBundles[x.id]?.length ?? 0), 0);
  const scored = of.filter((x) => x.status === 'scores-drafted').length;
  return `${scripts} scripts · ${scored} bundle scored`;
}

/** Script bundle. KAI may have drafted scores; the faculty confirms each one. */
function BundlePanel({ task, onClose, onConfirm }: { task: ExamTask; onClose: () => void; onConfirm: () => void }) {
  const scripts = sampleBundles[task.id] ?? [];
  const drafted = scripts.some((x) => x.draft !== null);
  const [confirmed, setConfirmed] = useState<Set<string>>(new Set());
  const all = confirmed.size === scripts.length;
  const toggle = (roll: string) =>
    setConfirmed((prev) => {
      const next = new Set(prev);
      if (next.has(roll)) next.delete(roll);
      else next.add(roll);
      return next;
    });

  return (
    <SidePanel
      open
      onClose={onClose}
      title={<span className="heading-md text-primary">{task.title.replace('Evaluate ', '')}</span>}
      footer={
        drafted ? (
          <>
            <span className={cx('body-xs text-tertiary', s.footerNote)}>{all ? 'All scores checked' : `Check ${scripts.length - confirmed.size} more to confirm`}</span>
            <Button variant="primary" icon="check" disabled={!all} onClick={onConfirm}>
              Confirm {scripts.length} scores
            </Button>
          </>
        ) : (
          <Button variant="primary" to="/internal-marks/entry">
            Start mark entry
          </Button>
        )
      }
    >
      <div className={s.panelStack}>
        {drafted ? (
          <KaiNote>KAI drafted these scores from the scanned scripts and your rubric. Tick each one you agree with.</KaiNote>
        ) : (
          <p className="body-sm text-secondary">No scores yet. Open mark entry to score these {scripts.length} scripts.</p>
        )}
        <div className={t.wrap}>
          <table className={t.table}>
            <thead>
              <tr>
                {drafted && (
                  <th scope="col" style={{ width: 20 }}>
                    <Checkbox
                      aria-label="Confirm all scores"
                      checked={all}
                      indeterminate={confirmed.size > 0 && !all}
                      onChange={() => setConfirmed(all ? new Set() : new Set(scripts.map((x) => x.roll)))}
                    />
                  </th>
                )}
                <th scope="col">Student</th>
                <th scope="col" className={t.num}>Score /50</th>
              </tr>
            </thead>
            <tbody>
              {scripts.map((x) => (
                <tr key={x.roll} className={drafted ? t.clickable : undefined} onClick={drafted ? () => toggle(x.roll) : undefined}>
                  {drafted && (
                    <td onClick={(e) => e.stopPropagation()}>
                      <Checkbox aria-label={`Confirm ${x.name}'s score`} checked={confirmed.has(x.roll)} onChange={() => toggle(x.roll)} />
                    </td>
                  )}
                  <th scope="row">
                    <span className="label-md text-primary">{x.name}</span>
                    <span className="body-xs text-tertiary" style={{ display: 'block' }}>
                      {x.roll}
                    </span>
                  </th>
                  <td className={t.num}>
                    {x.draft === null ? (
                      <Badge>Not scored</Badge>
                    ) : confirmed.has(x.roll) ? (
                      <span className="label-md">{x.draft}</span>
                    ) : (
                      <Badge tone="ai">{`${x.draft} · drafted`}</Badge>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </SidePanel>
  );
}

function GradeDistribution() {
  const { ask } = useKai();
  const [semester, setSemester] = useState('all');
  const courses = sampleDistributions.filter((d) => semester === 'all' || d.semester === semester);
  const [course, setCourse] = useState(sampleDistributions[0].course);
  const current = courses.find((d) => d.course === course) ?? courses[0];

  const semesters = useMemo(() => [...new Set(sampleDistributions.map((d) => d.semester))], []);

  return (
    <Card aria-labelledby="grade-title">
      <h2 id="grade-title" className="heading-sm text-primary">
        Grade distribution · Internal 1
      </h2>
      <div className={s.chartHead}>
        <p className="body-xs text-tertiary">Internal marks out of 50 · representative sample · not official results</p>
        <SelectMenu
          size="sm"
          label="Semester"
          value={semester}
          onChange={(v) => {
            setSemester(v);
            const first = sampleDistributions.find((d) => v === 'all' || d.semester === v);
            if (first && !(v === 'all' || sampleDistributions.find((d) => d.course === course)?.semester === v)) setCourse(first.course);
          }}
          options={[{ value: 'all', label: 'All semesters' }, ...semesters.map((x) => ({ value: x, label: x }))]}
        />
        <SelectMenu size="sm" label="Course" value={current.course} onChange={setCourse} options={courses.map((d) => ({ value: d.course, label: d.course }))} />
      </div>
      <GradeChart data={current} />
      {current.flag && (
        <div className={s.kaiNoteRow}>
          <span className="text-ai">
            <Icon name="sparkles" size={14} />
          </span>
          <p className="body-sm text-primary">{current.flag.note}</p>
          <button type="button" className={cx('label-sm', s.textLink)} onClick={() => ask(current.flag!.prompt)}>
            {current.flag.action}
          </button>
        </div>
      )}
    </Card>
  );
}

function ScheduleCard() {
  const [day, setDay] = useState(TODAY_KEY);
  const selected = sampleWeek.find((d) => d.key === day)!;
  return (
    <Card aria-labelledby="schedule-title">
      <CardHeader id="schedule-title" title="Your schedule" link={{ label: 'Timetable', to: '/timetable' }} />
      <div className={s.weekStrip} role="group" aria-label="Pick a day">
        {sampleWeek.map((d) => {
          const isToday = d.key === TODAY_KEY;
          return (
            <button
              key={d.key}
              type="button"
              aria-pressed={d.key === day}
              aria-label={`${d.dow} ${d.date} Nov${isToday ? ', today' : ''}, ${d.items.length} ${d.items.length === 1 ? 'item' : 'items'}`}
              className={cx(s.day, d.key === day && s.daySelected)}
              onClick={() => setDay(d.key)}
            >
              <span className="body-xs">{d.dow}</span>
              <span className="label-md tabular">{d.date}</span>
              <span className={cx(s.dayDot, d.items.length === 0 && s.dayDotNone)} aria-hidden="true" />
            </button>
          );
        })}
      </div>
      {selected.items.length === 0 ? (
        <p className="body-sm text-tertiary">Nothing scheduled on {selected.dow} {selected.date} Nov.</p>
      ) : (
        <ul className={s.schedList}>
          {selected.items.map((it) => (
            <li key={it.start + it.title} className={s.schedItem}>
              <span className={s.schedTime}>
                <span className="label-md text-link tabular">{it.start}</span>
                <span className="body-xs text-tertiary tabular">{it.end}</span>
              </span>
              <span className={s.rowText}>
                <span className="label-md text-primary">{it.title}</span>
                <span className="body-xs text-tertiary">{it.place}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
