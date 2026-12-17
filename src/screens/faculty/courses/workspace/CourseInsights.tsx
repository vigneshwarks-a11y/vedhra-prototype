import { useCallback, useMemo, useState } from 'react';
import { InfoTip } from '@/components/InfoTip';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Avatar, Badge } from '@/components/primitives';
import { Card, KaiBusy, KaiNote } from '@/components/composites';
import { Dialog, EmptyState, KaiPromptBar, SidePanel, Switch, Tabs, TextArea, Toast } from '@/components/controls';
import { Icon } from '@/components/Icon';
import { useKai, useKaiLauncher } from '@/layout/KaiContext';
import type { Course } from '@/data/courses.sample';
import {
  classify,
  courseInsights,
  DEFAULT_GROUP_RULES,
  defaultDetail,
  draftGroupMessage,
  GROUP_LABEL,
  GROUP_META,
  insightsExtra,
  PASS_MARK,
  RULE_ROWS,
  signalDetail,
  type AiUseEntry,
  type CourseInsightsData,
  type GroupId,
  type GroupRules,
  type InsightsExtra,
  type SignalDetail,
  type StudentSignal,
  type SuggestedAction,
} from '@/data/courseInsights.sample';
import { CourseNotFound, CourseShell, coursePath, findCourse } from './CourseShell';
import { evaluatePath, useCourseAssessments } from './assessmentStore';
import { CreateQuizKai } from './kaiBuilders/QuizChat';
import { useChartTip } from '@/components/ChartTip';
import { KaiTaskPanel } from '@/components/kai/KaiTaskPanel';
import { Tag, wz } from './kaiBuilders/KaiWizard';
import s from './CourseInsights.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

type ToastState = { message: string; undo?: () => void; tone?: 'success' } | null;

/** A student with their group and evidence (rules that matched). */
type Flagged = { st: StudentSignal; d: SignalDetail; group: GroupId; reasons: string[]; meta: string; high: boolean };

const nowLabel = () => {
  const d = new Date();
  return `Today ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

/** Usual CO attainment target; below it shows amber */
const CO_TARGET = 65;
const GROUP_ORDER: GroupId[] = ['risk', 'slow', 'fast', 'track'];
const groupTone = (g: GroupId) => (g === 'risk' ? 'bad' : g === 'slow' ? 'warn' : g === 'fast' ? 'ok' : 'muted');

function groupAll(students: StudentSignal[], courseId: string, rules: GroupRules): Flagged[] {
  return students.map((st) => {
    const d = signalDetail[courseId]?.[st.id] ?? defaultDetail(st);
    const c = classify(st, d, rules);
    return { st, d, group: c.group, reasons: c.evidence, meta: c.evidence.join(' · '), high: c.group === 'risk' && c.evidence.length >= 2 };
  });
}

/** F02.12 Course · AI Insights (Figma 113:16930). Route `/courses/:courseId/insights`. */
export function CourseInsights() {
  const course = findCourse(useParams().courseId);
  const data = course && courseInsights[course.id];
  if (!course || !data) return <CourseNotFound />;
  return <Insights key={course.id} course={course} data={data} />;
}

type DetailTab = 'students' | 'outcomes' | 'engagement' | 'grades' | 'interventions';

function Insights({ course, data }: { course: Course; data: CourseInsightsData }) {
  const { ask } = useKai();
  const navigate = useNavigate();
  useKaiLauncher({ context: `${course.title} · AI Insights`, suggestions: data.launcher });
  const extra: InsightsExtra | undefined = insightsExtra[course.id];
  const { items, submissions } = useCourseAssessments(course.id);

  const [rules, setRules] = useState<GroupRules>(DEFAULT_GROUP_RULES);
  const [rulesOpen, setRulesOpen] = useState(false);
  const all = useMemo(() => groupAll(data.students, course.id, rules), [data.students, course.id, rules]);
  const byGroup = (g: GroupId) => all.filter((f) => f.group === g);
  const attention = [...byGroup('risk'), ...byGroup('slow')].sort((a, b) => a.d.overall - b.d.overall);

  const [view, setView] = useState<'summary' | 'detail'>('summary');
  const [tab, setTab] = useState<DetailTab>('students');
  const [groupTab, setGroupTab] = useState<GroupId>('risk');
  const [expanded, setExpanded] = useState<string | null>(null);
  const [student, setStudent] = useState<Flagged | null>(null);
  const [quizIntent, setQuizIntent] = useState<string | null>(null);
  const [assessId, setAssessId] = useState(extra?.assessments[0]?.id ?? '');
  const [refreshing, setRefreshing] = useState(false);
  const [refreshedAt, setRefreshedAt] = useState('today 02:00');
  const [contacted, setContacted] = useState<Record<string, string>>({});
  const [intervention, setIntervention] = useState<InsightsExtra['interventions'][number] | null>(null);
  const [followUps, setFollowUps] = useState(extra?.followUps ?? []);
  const [outcome, setOutcome] = useState<string | null>(null);
  const [digestOn, setDigestOn] = useState(true);

  const [saved, setSaved] = useState<Record<string, string>>({});
  const [checkIn, setCheckIn] = useState<Flagged[] | null>(null);
  const [aiUse, setAiUse] = useState<AiUseEntry[]>(data.aiUse);
  const [toast, setToast] = useState<ToastState>(null);
  const closeToast = useCallback(() => setToast(null), []);

  const [running, setRunning] = useState<string | null>(null);
  // Pending evaluation, live from the Assessments store
  const pendingEval = items
    .filter((a) => a.kind === 'assignment' && (a.status === 'evaluating' || a.status === 'released'))
    .map((a) => ({ a, n: (submissions[a.id] ?? []).filter((x) => !x.released).length }))
    .filter((p) => p.n > 0);
  const pendingCount = pendingEval.reduce((n, p) => n + p.n, 0);

  const runAction = (a: SuggestedAction) => {
    if (a.id === 'checkins') {
      setCheckIn(attention);
      return;
    }
    if (a.id === 'practice' && extra?.weak[0]?.practice) {
      setQuizIntent(extra.weak[0].practice);
      return;
    }
    if (!a.to) return;
    // Opens as a KAI chat: KAI shows its checks, then the draft opens only when the faculty says so
    setRunning(a.id);
  };
  const runningAction = running ? data.actions.find((a) => a.id === running) : undefined;

  const saveDrafts = (drafts: Record<string, string>) => {
    const before = saved;
    const n = Object.keys(drafts).length;
    setSaved((cur) => ({ ...cur, ...drafts }));
    setContacted((cur) => ({ ...cur, ...Object.fromEntries(Object.keys(drafts).map((k) => [k, 'Draft saved'])) }));
    setAiUse((cur) => [{ what: `Draft message${n > 1 ? 's' : ''} · AI Insights`, when: nowLabel() }, ...cur]);
    setCheckIn(null);
    setToast({ message: `${n} message draft${n > 1 ? 's' : ''} saved · nothing sent`, tone: 'success', undo: () => setSaved(before) });
  };

  const exportCsv = () => {
    const rows = [
      ['Student', 'Roll', 'Group', 'Overall %', 'Missed of last 3', 'Days since login', 'Evidence', 'Predicted (not official)'],
      ...all.map((f) => [f.st.name, f.d.roll, GROUP_LABEL[f.group], String(f.d.overall), String(f.st.missedOfLast3), String(f.st.daysSinceLogin), f.meta, f.d.predicted]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const el = document.createElement('a');
    el.href = url;
    el.download = `${course.code}-ai-insights.csv`;
    el.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setToast({ message: `Exported ${course.code}-ai-insights.csv · faculty only`, tone: 'success' });
  };

  const refresh = () => {
    setRefreshing(true);
    window.setTimeout(() => {
      setRefreshing(false);
      setRefreshedAt(`just now (${nowLabel().replace('Today ', '')})`);
      setToast({ message: 'Insights refreshed from LMS marks, activity and logins', tone: 'success' });
    }, 900);
  };

  const noRoster = data.students.length === 0;
  const assess = extra?.assessments.find((a) => a.id === assessId);

  return (
    <CourseShell
      course={course}
      tab="insights"
      crumb="AI Insights"
      actions={
        <>
          <Button icon="settings" onClick={() => setRulesOpen(true)} disabled={noRoster}>
            Thresholds
          </Button>
          <Button icon="download" onClick={exportCsv} disabled={noRoster} title={noRoster ? 'No students enrolled yet' : undefined}>
            Export
          </Button>
        </>
      }
    >
      <KaiPromptBar prompts={data.prompts} onAsk={ask} topic="this course’s results" />

      {noRoster ? (
        <Card>
          <EmptyState icon="users" title="No insights yet" body="KAI looks at marks, attendance and activity once students are on the roster. Nothing to show for this course yet." />
        </Card>
      ) : view === 'summary' ? (
        <>
          {/* ── Assessment insights ── */}
          {extra && assess && (
            <Card aria-labelledby="assess-title">
              <div className={s.headRow}>
                <div className={s.headText}>
                  <h2 id="assess-title" className="heading-sm text-primary">
                    Assessment Insights{' '}
                    <InfoTip>Results interpreted by KAI · faculty only · sample analysis: groups and misconceptions are illustrative. Marks, attempts and averages remain in Quiz → Results and Assignment.</InfoTip>
                  </h2>
                </div>
              </div>
              <div className={wz.chips} role="group" aria-label="Assessment">
                {extra.assessments.map((x) => (
                  <button key={x.id} type="button" className={cx('label-sm', wz.chip, assessId === x.id && wz.chipOn)} aria-pressed={assessId === x.id} onClick={() => setAssessId(x.id)}>
                    {x.label}
                  </button>
                ))}
              </div>
              {(assess.found || assess.attempted) && (
                <div className={s.foundRow}>
                  <p className={cx('label-md text-ai', s.foundTitle)}>
                    <Icon name="sparkles" size={14} /> {assess.found} <Tag>Sample output</Tag>
                  </p>
                  {assess.attempted && <span className="body-xs text-secondary">{assess.attempted}</span>}
                </div>
              )}
              <div className={s.assessGrid}>
                <div>
                  <p className="label-md text-primary">Marks · {assess.meta}</p>
                  <Histogram bars={assess.bins.map((b) => ({ label: b.label, n: b.n }))} unit="students" />
                </div>
                <div className={s.stack}>
                  <p className="label-md text-primary">Most missed</p>
                  {assess.missed.map((m) => (
                    <div key={m.q} className={s.missRow}>
                      <Tag tone="bad">{m.q}</Tag>
                      <div>
                        <p className="label-md text-primary">{m.text}</p>
                        <p className="body-xs text-secondary">{m.detail}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              {assess.learnerGroups && (
                <>
                  <table className={wz.table} aria-label="Learner groups">
                    <thead>
                      <tr>
                        <th scope="col">Group</th>
                        <th scope="col">Average</th>
                        <th scope="col">Students</th>
                      </tr>
                    </thead>
                    <tbody>
                      {assess.learnerGroups.map((g) => (
                        <tr key={g.name}>
                          <td>
                            <span className="label-md text-primary">{g.name}</span>
                            {g.rule && <InfoTip size={14}>{g.rule}</InfoTip>}
                          </td>
                          <td className={wz.numCell}>{g.average}</td>
                          <td className="body-sm">{g.students.join(', ')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </>
              )}
              <div className={s.stack}>
                <p className={cx('label-md text-primary', wz.row)}>
                  Misconception groups <Tag>Faculty only</Tag>
                </p>
                {assess.groups.map((g) => (
                  <div key={g.name} className={s.groupRow}>
                    <p className="label-md text-primary">
                      {g.name} · {g.students.length}
                    </p>
                    <p className="body-xs text-secondary">{g.students.join(', ')}</p>
                    <p className="body-xs text-ai">✦ Suggested: {g.action}</p>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* ── At a glance ── */}
          <Card aria-labelledby="glance-title">
            <div className={s.headRow}>
              <div className={s.headText}>
                <h2 id="glance-title" className="heading-sm text-primary">
                  At a glance <span className="body-xs text-tertiary">{course.code}</span>
                </h2>
              </div>
              <span className={cx('body-xs text-tertiary', s.lock)}>
                <Icon name="lock" size={12} /> Faculty, TAs and HoD only
              </span>
            </div>
            <div className={s.tiles}>
              <Tile value={String(data.students.length)} label="Total students" meta={`Enrolled in ${course.code}`} icon="users" />
              <Tile value={extra?.glance.participation ?? '—'} label="Participation" meta={extra?.glance.participationMeta ?? 'From LMS activity'} icon="attendance" />
              <Tile value={extra?.glance.average ?? '—'} label="Class average" meta={extra?.glance.averageMeta ?? 'Released items'} icon="chart" />
              <Tile
                value={String(pendingCount)}
                label="Pending evaluations"
                meta={pendingEval.length ? pendingEval.map((p) => p.a.label).join(', ') : 'Nothing waiting'}
                icon="exam"
                to={pendingEval[0] ? evaluatePath(course.id, pendingEval[0].a.id) : undefined}
              />
            </div>
          </Card>

          {/* ── Learner pace: fast and slow learners, classified by KAI ── */}
          <LearnerPace
            all={all}
            onOpen={(g) => {
              setGroupTab(g);
              setTab('students');
              setView('detail');
              window.scrollTo({ top: 0 });
            }}
            onStretch={(names) => setQuizIntent(`5 challenge questions for fast learners (${names}): harder applications of this unit`)}
            onSupport={(list) => setCheckIn(list)}
            onRules={() => setRulesOpen(true)}
          />

          <div className={s.columns}>
            <div className={s.col}>
              {/* ── Needs attention ── */}
              <Card className={s.listCard} aria-labelledby="attention-title">
                <div className={s.headRow}>
                  <div className={s.headText}>
                    <h2 id="attention-title" className="heading-sm text-primary">
                      Needs attention
                    </h2>
                  </div>
                  <button type="button" className={cx('label-sm', s.linkButton)} onClick={() => setRulesOpen(true)}>
                    Thresholds
                  </button>
                </div>
                {attention.length === 0 ? (
                  <EmptyState icon="check" title="No students match these rules" body="Change the thresholds to widen the list." />
                ) : (
                  attention.map((f) => {
                    const open = expanded === f.st.id;
                    return (
                      <div key={f.st.id} className={s.attnItem}>
                        <div className={s.row}>
                          <Tag tone={f.d.overall < PASS_MARK ? 'bad' : f.d.overall < 55 ? 'warn' : 'muted'}>{f.d.overall}%</Tag>
                          <div className={s.rowText}>
                            <span className="label-md text-primary">{f.st.name}</span>
                            <p className="body-xs text-secondary">{f.meta}</p>
                          </div>
                          {saved[f.st.id] && <Badge tone="ai">Draft saved</Badge>}
                          <Tag tone={groupTone(f.group)}>{GROUP_LABEL[f.group].replace(/s$/, '')}</Tag>
                          <Button size="sm" aria-expanded={open} onClick={() => setExpanded(open ? null : f.st.id)}>
                            {open ? 'Hide' : 'Details'}
                          </Button>
                        </div>
                        {open && (
                          <div className={s.attnDetail}>
                            <p className="label-md text-primary">
                              {f.st.name} · {f.d.roll}
                            </p>
                            <p className="body-xs text-secondary">
                              Progress {f.d.overall}% · {f.meta}
                            </p>
                            <p className="body-sm text-primary">
                              Predicted grade: <strong>{f.d.predicted}</strong> <Tag tone="warn">Predictive, not official · never shown to students</Tag>
                            </p>
                            <div className={wz.row}>
                              <Button size="sm" variant="ai" onClick={() => setCheckIn([f])}>
                                {saved[f.st.id] ? 'Edit draft message' : 'Draft a message'}
                              </Button>
                              <Button size="sm" onClick={() => setStudent(f)}>
                                View student
                              </Button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </Card>

              {/* Suggested actions sit under Needs attention so both columns end at a similar height */}
              {data.actions.length > 0 && (
                <Card aria-labelledby="actions-title">
                  <h2 id="actions-title" className="heading-sm text-primary">
                    Suggested actions
                  </h2>
                  {data.actions.map((a) => {
                    const n = attention.length;
                    const title = a.id === 'checkins' ? `Draft ${n} check-in message${n === 1 ? '' : 's'}` : a.title;
                    const empty = a.id === 'checkins' && n === 0;
                    return (
                      <div key={a.id} className={s.actionRow}>
                        <div>
                          <span className="label-md text-primary">{title}</span>
                          <span className="body-xs text-secondary">{empty ? 'No students match the rules' : a.meta}</span>
                        </div>
                        <Button variant="ai" size="sm" disabled={empty} onClick={() => runAction(a)} aria-label={`Draft: ${title}`}>
                          Draft
                        </Button>
                      </div>
                    );
                  })}
                  {runningAction && (
                    <KaiTaskPanel
                      open
                      onClose={() => setRunning(null)}
                      title={runningAction.title}
                      context={`${course.code} · uses quiz results, attendance and activity in this course`}
                      command={`${runningAction.title}.`}
                      intro={`On it. ${runningAction.meta}. I’ll work through it here, then open the draft for you to review. Nothing is sent.`}
                      steps={runningAction.steps.map((t) => ({ text: t }))}
                      resultTitle={runningAction.title}
                      rows={[
                        { label: 'Why', value: runningAction.meta },
                        { label: 'Opens', value: 'As a draft, for you to review and edit' },
                      ]}
                      confirmLabel="Open the draft"
                      confirmIcon="arrow-right"
                      onConfirm={() => {
                        const to = runningAction.to!;
                        const id = runningAction.id;
                        setRunning(null);
                        navigate(to, { state: { kaiDraft: id } });
                      }}
                      footnote="Draft only. It opens for you to review; nothing is sent."
                    />
                  )}
                </Card>
              )}
            </div>

            <div className={s.col}>
              {/* ── Weak topics ── */}
              {extra && (
                <Card aria-labelledby="weak-title">
                  <h2 id="weak-title" className="heading-sm text-primary">
                    Weak topics and assessment issues
                  </h2>
                  {extra.weak.map((w) => (
                    <div key={w.tag} className={s.missRow}>
                      <Tag tone="bad">{w.tag}</Tag>
                      <div className={s.rowText}>
                        <p className="label-md text-primary">{w.title}</p>
                        <p className="body-xs text-secondary">{w.meta}</p>
                      </div>
                      {w.practice && (
                        <Button size="sm" variant="ai" onClick={() => setQuizIntent(w.practice!)}>
                          Practice quiz
                        </Button>
                      )}
                    </div>
                  ))}
                  {pendingEval.map((p) => (
                    <div key={p.a.id} className={s.missRow}>
                      <Tag tone="warn">{p.a.label.replace('Assignment ', 'A')}</Tag>
                      <div className={s.rowText}>
                        <p className="label-md text-primary">
                          {p.n} {p.n === 1 ? 'submission' : 'submissions'} not released yet
                        </p>
                        <p className="body-xs text-secondary">{p.a.label}</p>
                      </div>
                      <Button size="sm" to={evaluatePath(course.id, p.a.id)}>
                        Open
                      </Button>
                    </div>
                  ))}
                  <p className="body-xs text-warning">To confirm: course-outcome (CO) attainment, pending CO configuration.</p>
                </Card>
              )}

              <Card aria-labelledby="ai-use-title">
                <div className={s.headText}>
                  <h2 id="ai-use-title" className="heading-sm text-primary">
                    My AI use
                  </h2>
                  <InfoTip>What is recorded: the kind of request, where and when. Never your questions or the answers.</InfoTip>
                </div>
                {aiUse.map((u, i) => (
                  <div key={`${u.what}-${i}`} className={s.useRow}>
                    <span className="body-sm text-primary">{u.what}</span>
                    <span className="body-xs text-tertiary tabular">{u.when}</span>
                  </div>
                ))}
              </Card>
            </div>
          </div>

          <div className={s.center}>
            <Button icon="layers" onClick={() => (setView('detail'), window.scrollTo({ top: 0 }))}>
              Show detailed insights: student list, topic analysis, interventions
            </Button>
          </div>
        </>
      ) : (
        /* ── Detailed insights ── */
        <Card aria-labelledby="detail-title">
          <div className={s.headRow}>
            <div className={s.headText}>
              <h2 id="detail-title" className="heading-sm text-primary">
                Detailed insights
              </h2>
              <p className="body-xs text-secondary">
                {course.code} · institution thresholds · groups visible only to you, mentors and the HoD · refreshed {refreshedAt}
              </p>
            </div>
            <Button size="sm" onClick={() => setRulesOpen(true)}>
              Thresholds
            </Button>
            {refreshing ? (
              <KaiBusy>Refreshing…</KaiBusy>
            ) : (
              <Button size="sm" icon="refresh" onClick={refresh}>
                Refresh now
              </Button>
            )}
            <Button size="sm" onClick={() => setView('summary')}>
              Back to summary
            </Button>
          </div>
          <Tabs<DetailTab>
            label="Detailed insights"
            value={tab}
            onChange={setTab}
            items={[
              { id: 'students', label: 'Students needing attention' },
              { id: 'outcomes', label: 'Course outcomes' },
              { id: 'engagement', label: 'Engagement and progress' },
              { id: 'grades', label: 'Grades and predictions' },
              { id: 'interventions', label: 'Interventions' },
            ]}
          />

          {tab === 'students' && (
            <>
              <div className={s.tiles}>
                {GROUP_ORDER.map((g) => (
                  <button key={g} type="button" className={cx(s.groupTile, s[`groupTile_${g}`], groupTab === g && s.groupTileOn)} aria-pressed={groupTab === g} onClick={() => setGroupTab(g)}>
                    <span className="numeric-md">{byGroup(g).length}</span>
                    <span className="label-md">{GROUP_LABEL[g]}</span>
                    <span className="body-xs text-secondary">{GROUP_META[g]}</span>
                  </button>
                ))}
              </div>
              {extra && (
                <div className={wz.section}>
                  <p className={cx('label-md text-primary', wz.row)}>
                    Class topic strengths <Tag>Sample data</Tag>
                  </p>
                  {extra.topicStrengths.map((t) => (
                    <div key={t.topic} className={s.barRow}>
                      <span className="body-sm text-primary">{t.topic}</span>
                      <div className={wz.bar}>
                        <div className={cx(wz.barFill, t.pct < 60 ? wz.barWarn : undefined)} style={{ width: `${t.pct}%` }} />
                      </div>
                      <span className="label-sm tabular">{t.pct}%</span>
                      <span className="body-xs text-tertiary">{t.n} students assessed</span>
                    </div>
                  ))}
                  <div className={wz.row}>
                    <span className="body-xs text-secondary">
                      Weakest for the class: {extra.topicStrengths[0].topic} ({extra.topicStrengths[0].pct}%, mostly the central executive).
                    </span>
                    <Button size="sm" to={coursePath(course.id, 'planning')}>
                      Plan a recap session
                    </Button>
                    <Button size="sm" variant="ai" onClick={() => setQuizIntent(extra.weak[0]?.practice ?? '5 easy MCQs on working memory')}>
                      Create a practice set
                    </Button>
                  </div>
                </div>
              )}
              <Tabs<GroupId> label="Learner group" value={groupTab} onChange={setGroupTab} items={(['risk', 'slow', 'fast'] as GroupId[]).map((g) => ({ id: g, label: GROUP_LABEL[g], count: byGroup(g).length }))} />
              <table className={wz.table} aria-label={GROUP_LABEL[groupTab]}>
                <thead>
                  <tr>
                    <th scope="col">Student</th>
                    <th scope="col">Evidence</th>
                    <th scope="col">Follow-up</th>
                    <th scope="col">
                      <span className="visually-hidden">Action</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {byGroup(groupTab).length === 0 && (
                    <tr>
                      <td colSpan={4} className="body-sm text-secondary">
                        No students in this group with the current thresholds.
                      </td>
                    </tr>
                  )}
                  {byGroup(groupTab).map((f) => (
                    <tr key={f.st.id}>
                      <td>
                        <span className="label-md text-primary">{f.st.name}</span>
                        <br />
                        <span className="body-xs text-tertiary">{f.d.roll}</span>
                      </td>
                      <td className="body-sm">{f.meta}</td>
                      <td>
                        <Tag tone={contacted[f.st.id] ? 'info' : 'muted'}>{contacted[f.st.id] ?? 'Not contacted'}</Tag>
                      </td>
                      <td>
                        <Button size="sm" onClick={() => setStudent(f)} aria-label={`View ${f.st.name}`}>
                          View student
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="body-xs text-tertiary">Groups follow the rules in Thresholds and use LMS data only. Students with fewer than 2 graded items show “not enough data”.</p>
            </>
          )}

          {tab !== 'students' && !extra && <EmptyState icon="chart" title="Not enough data yet" body="KAI shows this once the course has released marks, outcome mapping and a few weeks of activity." />}

          {tab === 'outcomes' && extra && (
            <>
              <p className="body-sm text-secondary">
                What this shows: how well the class has done on each course outcome, from student marks. Each quiz question and assignment part is linked to a CO; attainment is the class’s average mark on the questions
                linked to that CO. It is not about what you have uploaded or taught; “Taught” is shown alongside for context. <Tag>Sample data</Tag>
              </p>
              <table className={wz.table}>
                <thead>
                  <tr>
                    <th scope="col">CO</th>
                    <th scope="col">Outcome</th>
                    <th scope="col">Class attainment (student marks)</th>
                    <th scope="col">Based on</th>
                    <th scope="col">Taught</th>
                  </tr>
                </thead>
                <tbody>
                  {extra.outcomes.map((o) => (
                    <tr key={o.co}>
                      <td className="label-md text-primary">{o.co}</td>
                      <td className="body-sm">{o.text}</td>
                      <td>
                        {o.pct ? (
                          <div className={s.barRow}>
                            <div className={wz.bar}>
                              <div className={cx(wz.barFill, o.pct < CO_TARGET ? wz.barWarn : undefined)} style={{ width: `${o.pct}%` }} />
                            </div>
                            <span className="label-sm tabular">{o.pct}%</span>
                          </div>
                        ) : (
                          <Tag>Not assessed yet</Tag>
                        )}
                      </td>
                      <td className="body-sm">{o.from}</td>
                      <td className={wz.numCell}>{o.taught ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="body-xs text-tertiary">Amber means below {CO_TARGET}%, the usual attainment target. The CO mapping and target are to be confirmed with the university.</p>
            </>
          )}

          {tab === 'engagement' && extra && (
            <>
              {extra.engagement && (
                <>
                  <div className={s.tiles}>
                    {extra.engagement.tiles.map((t) => (
                      <div key={t.label} className={s.engTile}>
                        <span className="numeric-md text-primary">{t.value}</span>
                        <span className="label-md text-primary">{t.label}</span>
                        <span className="body-xs text-secondary">{t.meta}</span>
                      </div>
                    ))}
                  </div>
                  <table className={wz.table} aria-label="Activity">
                    <thead>
                      <tr>
                        <th scope="col">Activity</th>
                        <th scope="col">Submitted or attempted</th>
                        <th scope="col">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {extra.engagement.activity.map((a) => (
                        <tr key={a.item}>
                          <td>{a.item}</td>
                          <td>
                            {a.pct === undefined ? (
                              <span className="body-xs text-secondary">{a.done}</span>
                            ) : (
                              <div className={s.barRow}>
                                <div className={wz.bar}>
                                  <div className={wz.barFill} style={{ width: `${a.pct}%` }} />
                                </div>
                                <span className="label-sm tabular">{a.done}</span>
                              </div>
                            )}
                          </td>
                          <td>
                            <Tag tone={/released|Graded$/.test(a.status) && a.status !== 'Graded forum' ? 'ok' : /to grade/.test(a.status) ? 'warn' : 'muted'}>{a.status}</Tag>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <InfoTip>Engagement shows activity only. Watching a lecture isn’t evidence that a student understood it.</InfoTip>
                </>
              )}
              <div className={s.assessGrid}>
                <div>
                  <p className="label-md text-primary">Active students per week</p>
                  <Histogram bars={extra.weeks.map((w) => ({ label: w.label, n: w.active }))} unit="active" max={data.students.length} />
                </div>
                <div className={s.stack}>
                  <p className="label-md text-primary">This week</p>
                  <p className="body-sm text-secondary">
                    Session videos watched: {Math.round(all.reduce((n, f) => n + f.d.videos, 0) / all.length)}% on average · resources opened: {all.reduce((n, f) => n + f.d.resources, 0)} · practice sets done:{' '}
                    {all.reduce((n, f) => n + f.d.practiceSets, 0)}
                  </p>
                </div>
              </div>
              <table className={wz.table}>
                <thead>
                  <tr>
                    <th scope="col">Student</th>
                    <th scope="col">Active weeks (last 4)</th>
                    <th scope="col">Last login</th>
                    <th scope="col">Videos watched</th>
                    <th scope="col">Practice sets</th>
                  </tr>
                </thead>
                <tbody>
                  {all.map((f) => (
                    <tr key={f.st.id}>
                      <td>{f.st.name}</td>
                      <td className={wz.numCell}>{f.d.activeWeeks} of 4</td>
                      <td className={wz.numCell}>{f.st.daysSinceLogin === 0 ? 'today' : f.st.daysSinceLogin === 1 ? 'yesterday' : `${f.st.daysSinceLogin} days ago`}</td>
                      <td className={wz.numCell}>{f.d.videos}%</td>
                      <td className={wz.numCell}>{f.d.practiceSets}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}

          {tab === 'grades' && extra && (
            <>
              <div className={s.assessGrid}>
                <div className={wz.section}>
                  <p className="label-md text-primary">Gradebook alerts</p>
                  {pendingEval.map((p) => (
                    <div key={p.a.id} className={s.missRow}>
                      <Tag tone="warn">{p.n}</Tag>
                      <div className={s.rowText}>
                        <p className="label-md text-primary">Marks not released</p>
                        <p className="body-xs text-secondary">
                          {p.a.label}: {p.n} {p.n === 1 ? 'student' : 'students'} without a released mark
                        </p>
                      </div>
                      <Button size="sm" to={evaluatePath(course.id, p.a.id)}>
                        Open gradebook
                      </Button>
                    </div>
                  ))}
                  {(() => {
                    const near = all.filter((f) => f.d.overall >= PASS_MARK - 5 && f.d.overall <= PASS_MARK + 8);
                    return near.length ? (
                      <div className={s.missRow}>
                        <Tag tone="bad">{near.length}</Tag>
                        <div className={s.rowText}>
                          <p className="label-md text-primary">Near the pass mark ({PASS_MARK}%)</p>
                          <p className="body-xs text-secondary">{near.map((f) => f.st.name).join(', ')}</p>
                        </div>
                        <Button size="sm" onClick={() => setStudent(near[0])}>
                          Review marks
                        </Button>
                      </div>
                    ) : null;
                  })()}
                </div>
              </div>
              <div className={wz.section}>
                <p className={cx('label-md text-primary', wz.row)}>
                  Comparisons <Tag>Sample data</Tag>
                </p>
                <table className={wz.table}>
                  <thead>
                    <tr>
                      <th scope="col">Item</th>
                      <th scope="col">Tutorial group 1</th>
                      <th scope="col">Tutorial group 2</th>
                      <th scope="col">2025 batch (same item)</th>
                      <th scope="col">What KAI notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {extra.comparisons.map((c) => (
                      <tr key={c.item}>
                        <td>{c.item}</td>
                        <td className={wz.numCell}>{c.g1}</td>
                        <td className={wz.numCell}>{c.g2}</td>
                        <td className={wz.numCell}>{c.batch}</td>
                        <td>{c.note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <InfoTip>Gradebook check compares tutorial groups and flags gaps above 5 points for review. It never changes marks.</InfoTip>
              </div>
              <div className={wz.section}>
                <p className="label-md text-primary">Predicted grade distribution</p>
                <Histogram bars={extra.predicted.map((p) => ({ label: p.grade, n: p.n }))} unit="students" />
                <p className="body-xs text-tertiary">Predictive, not an official result. Never shown to students. Estimated from internal marks so far ({data.students.length} students); typical range is ± one grade.</p>
              </div>
            </>
          )}

          {tab === 'interventions' && extra && (
            <>
              <table className={wz.table}>
                <thead>
                  <tr>
                    <th scope="col">Group</th>
                    <th scope="col">Students</th>
                    <th scope="col">Evidence</th>
                    <th scope="col">Proposed support</th>
                    <th scope="col">
                      <span className="visually-hidden">Action</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {extra.interventions.map((iv) => (
                    <tr key={iv.group}>
                      <td className="label-md text-primary">{iv.group}</td>
                      <td>{iv.students.join(', ')}</td>
                      <td className="body-sm">{iv.evidence}</td>
                      <td className="body-sm">{iv.support}</td>
                      <td>
                        <Button size="sm" variant="ai" onClick={() => setIntervention(iv)} aria-label={`Review: ${iv.group}`}>
                          Review
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="label-md text-primary">Follow-up</p>
              <table className={wz.table}>
                <thead>
                  <tr>
                    <th scope="col">Intervention</th>
                    <th scope="col">Students</th>
                    <th scope="col">Date</th>
                    <th scope="col">Status</th>
                    <th scope="col">
                      <span className="visually-hidden">Action</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {followUps.map((f) => (
                    <tr key={f.what + f.date}>
                      <td>{f.what}</td>
                      <td>{f.students}</td>
                      <td className={wz.numCell}>{f.date}</td>
                      <td>{f.status}</td>
                      <td>
                        <Button size="sm" onClick={() => setOutcome(`${f.what}: ${f.outcome}`)}>
                          Check outcome
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {outcome && (
                <KaiNote
                  actions={
                    <Button size="sm" onClick={() => setOutcome(null)}>
                      Close
                    </Button>
                  }
                  source="from LMS replies, logins and marks since the message"
                >
                  {outcome}
                </KaiNote>
              )}
              <div className={wz.section}>
                <div className={wz.row}>
                  <div className={s.headText}>
                    <p className="label-md text-primary">Monday digest</p>
                    <p className="body-xs text-secondary">{digestOn ? 'Sent to you every Monday at 07:30 · next: Mon 30 Nov' : 'Off · turn it on to get this summary every Monday'}</p>
                  </div>
                  <Switch label="Monday digest" checked={digestOn} onChange={(v) => (setDigestOn(v), setToast({ message: v ? 'Monday digest on · next Mon 30 Nov 07:30' : 'Monday digest off', tone: 'success' }))} />
                </div>
                <ul className={s.digest}>
                  {extra.digest.map((d) => (
                    <li key={d} className="body-sm text-primary">
                      {d}
                    </li>
                  ))}
                </ul>
                <InfoTip>Top five suggested actions. Groups and figures refresh nightly from LMS marks, activity and logins (last refresh: {refreshedAt}). Only you receive it.</InfoTip>
              </div>
            </>
          )}
        </Card>
      )}

      {student && (
        <StudentPanel
          f={student}
          courseTitle={course.title}
          onClose={() => setStudent(null)}
          onMessage={() => {
            setCheckIn([student]);
            setStudent(null);
          }}
          onPractice={(topic) => {
            setStudent(null);
            setQuizIntent(`5 easy MCQs on ${topic.toLowerCase()} for ${student.st.name}`);
          }}
          onNote={(message) => setToast({ message, tone: 'success' })}
        />
      )}
      {rulesOpen && (
        <ThresholdsDialog
          courseId={course.id}
          students={data.students}
          rules={rules}
          onClose={() => setRulesOpen(false)}
          onSave={(r) => {
            const before = rules;
            setRules(r);
            setRulesOpen(false);
            setToast({ message: 'Thresholds saved · groups recalculated', tone: 'success', undo: () => setRules(before) });
          }}
        />
      )}
      {intervention && (
        <InterventionDialog
          iv={intervention}
          onClose={() => setIntervention(null)}
          onDone={(sent, n) => {
            const iv = intervention;
            setIntervention(null);
            if (sent) {
              setFollowUps((l) => [
                { what: iv.support, students: n === 1 ? iv.students[0] : `${n} students`, date: 'Today', status: 'Sent · waiting', outcome: 'Sent today. KAI checks replies, logins and marks over the next week.' },
                ...l,
              ]);
              setContacted((c) => ({ ...c, ...Object.fromEntries(all.filter((f) => iv.students.includes(f.st.name)).map((f) => [f.st.id, 'Message sent'])) }));
              setToast({ message: `Sent to ${n} students · added to Follow-up`, tone: 'success' });
            } else setToast({ message: 'Saved as a draft · nothing sent', tone: 'success' });
          }}
        />
      )}
      <CheckInDialog
        key={checkIn ? `checkin-${checkIn.map((f) => f.st.id).join()}` : 'checkin-closed'}
        course={course}
        source={data.checkInSource}
        targets={checkIn}
        saved={saved}
        onClose={() => setCheckIn(null)}
        onSave={saveDrafts}
      />
      <CreateQuizKai open={quizIntent !== null} onClose={() => setQuizIntent(null)} course={course} initialRequest={quizIntent ?? undefined} />
      {toast && <Toast message={toast.message} tone={toast.tone} onClose={closeToast} action={toast.undo ? { label: 'Undo', onClick: () => (toast.undo?.(), setToast(null)) } : undefined} />}
    </CourseShell>
  );
}

const PACE_ORDER: GroupId[] = ['fast', 'track', 'slow', 'risk'];
const PACE_HINT: Record<GroupId, string> = {
  fast: 'High first-attempt scores, finish early',
  track: 'Steady marks, no flags',
  slow: '40–55%, or below median in units',
  risk: 'Below pass, missed work or inactive',
};

/**
 * How many students are fast and slow learners, as KAI classifies them from LMS evidence with the Thresholds rules.
 * Counts per group, share of class, group average, a few names, and what KAI suggests for each end of the class.
 */
function LearnerPace({ all, onOpen, onStretch, onSupport, onRules }: { all: Flagged[]; onOpen: (g: GroupId) => void; onStretch: (names: string) => void; onSupport: (list: Flagged[]) => void; onRules: () => void }) {
  const total = all.length;
  const of = (g: GroupId) => all.filter((f) => f.group === g);
  const avg = (list: Flagged[]) => (list.length ? Math.round(list.reduce((n, f) => n + f.d.overall, 0) / list.length) : 0);
  const pct = (n: number) => (total ? Math.round((n / total) * 100) : 0);
  const fast = of('fast');
  const slow = [...of('slow'), ...of('risk')];
  const first = (list: Flagged[]) => list.map((f) => f.st.name.split(' ')[0]);
  const names = (list: Flagged[]) => {
    const n = first(list);
    return n.length <= 3 ? n.join(', ') : `${n.slice(0, 3).join(', ')} +${n.length - 3}`;
  };
  const gap = fast.length && slow.length ? avg(fast) - avg(slow) : 0;

  return (
    <Card aria-labelledby="pace-title">
      <div className={s.headRow}>
        <div className={s.headText}>
          <h2 id="pace-title" className={cx('heading-sm text-primary', wz.row)}>
            Fast and slow learners <Tag tone="ai">Classified by KAI</Tag>
          </h2>
          <p className="body-xs text-secondary">
            {total} students grouped from marks, first-attempt scores, quiz time, missed work and LMS activity ·{' '}
            <button type="button" className={cx('body-xs', s.linkButton)} onClick={onRules}>
              see the rules
            </button>
          </p>
        </div>
        <span className={cx('body-xs text-tertiary', s.lock)}>
          <Icon name="lock" size={12} /> Faculty only · students never see their group
        </span>
      </div>

      <div className={s.paceBar} role="img" aria-label={PACE_ORDER.map((g) => `${GROUP_LABEL[g]} ${of(g).length}`).join(', ')}>
        {PACE_ORDER.map((g) => (of(g).length ? <span key={g} className={s[`pace_${g}`]} style={{ flexGrow: of(g).length }} title={`${GROUP_LABEL[g]} · ${of(g).length}`} /> : null))}
      </div>

      <div className={s.tiles}>
        {PACE_ORDER.map((g) => {
          const list = of(g);
          return (
            <button key={g} type="button" className={cx(s.groupTile, s[`groupTile_${g}`])} onClick={() => onOpen(g)} aria-label={`${list.length} ${GROUP_LABEL[g]}: see students`}>
              <span className="numeric-md">{list.length}</span>
              <span className="label-md text-primary">{GROUP_LABEL[g]}</span>
              <span className="body-xs text-secondary">
                {pct(list.length)}% of class{list.length ? ` · avg ${avg(list)}%` : ''}
              </span>
              <span className="body-xs text-tertiary">{list.length ? names(list) : PACE_HINT[g]}</span>
            </button>
          );
        })}
      </div>

      <div className={s.paceReads}>
        <div className={s.paceRead}>
          <p className={cx('label-md text-ai', s.lock)}>
            <Icon name="sparkles" size={14} /> {fast.length} fast {fast.length === 1 ? 'learner' : 'learners'}
          </p>
          <p className="body-sm text-secondary">
            {fast.length
              ? `${names(fast)} ${fast.length === 1 ? 'scores' : 'score'} high on the first attempt and finish quizzes early. Keep them stretched with optional harder work.`
              : 'Nobody meets all the fast-learner rules yet. Check again after the next quiz.'}
          </p>
          {fast.length > 0 && (
            <div>
              <Button size="sm" variant="ai" onClick={() => onStretch(first(fast).join(', '))}>
                Draft challenge work
              </Button>
            </div>
          )}
        </div>
        <div className={s.paceRead}>
          <p className={cx('label-md text-ai', s.lock)}>
            <Icon name="sparkles" size={14} /> {slow.length} slow or at-risk {slow.length === 1 ? 'learner' : 'learners'}
          </p>
          <p className="body-sm text-secondary">
            {slow.length
              ? `${names(slow)} need more time or support${gap ? `. Their average is ${gap} points below the fast group` : ''}. A short check-in and a recap usually helps most.`
              : 'No students match the slow-learner or at-risk rules right now.'}
          </p>
          {slow.length > 0 && (
            <div className={wz.row}>
              <Button size="sm" variant="ai" onClick={() => onSupport(slow)}>
                Draft check-ins
              </Button>
              <Button size="sm" onClick={() => onOpen(of('risk').length ? 'risk' : 'slow')}>
                See evidence
              </Button>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}

function Tile({ value, label, meta, icon, to }: { value: string; label: string; meta: string; icon: 'users' | 'attendance' | 'chart' | 'exam'; to?: string }) {
  const body = (
    <>
      <span className={s.tileIcon} aria-hidden="true">
        <Icon name={icon} size={16} />
      </span>
      <span className="numeric-lg text-primary">{value}</span>
      <span className="label-md text-primary">{label}</span>
      <span className="body-xs text-secondary">{meta}</span>
    </>
  );
  return to ? (
    <Link to={to} className={cx(s.tile, s.tileLink)}>
      {body}
    </Link>
  ) : (
    <div className={s.tile}>{body}</div>
  );
}

function Histogram({ bars, unit, max }: { bars: { label: string; n: number }[]; unit: string; max?: number }) {
  const top = max ?? Math.max(1, ...bars.map((b) => b.n));
  const all = bars.reduce((a, b) => a + b.n, 0);
  const { bind, tipEl } = useChartTip();
  return (
    <div className={s.hist}>
      {tipEl}
      {bars.map((b) => (
        <div
          key={b.label}
          className={s.histCol}
          {...bind(b.label, {
            title: b.label,
            rows: [
              { label: unit.charAt(0).toUpperCase() + unit.slice(1), value: String(b.n), color: 'var(--brand-600, #173b9b)' },
              ...(max ? [{ label: 'Of cohort', value: `${Math.round((b.n / Math.max(1, max)) * 100)}%` }] : [{ label: 'Share', value: `${Math.round((b.n / Math.max(1, all)) * 100)}%` }]),
            ],
          })}
        >
          <div className={s.histTrack}>
            <div className={s.histBar} style={{ height: `${(b.n / top) * 100}%` }} />
          </div>
          <span className="label-sm tabular text-primary">{b.n}</span>
          <span className="body-xs text-tertiary">{b.label}</span>
        </div>
      ))}
    </div>
  );
}

/** View student: why KAI flagged this, LMS signals, marks, topic strengths. Faculty only. */
function StudentPanel({
  f,
  courseTitle,
  onClose,
  onMessage,
  onPractice,
  onNote,
}: {
  f: Flagged;
  courseTitle: string;
  onClose: () => void;
  onMessage: () => void;
  onPractice?: (topic: string) => void;
  onNote?: (message: string) => void;
}) {
  const first = f.st.name.split(' ')[0];
  const sorted = [...f.d.topics].sort((a, b) => b.pct - a.pct);
  const d = f.d;
  const signals: [string, string][] = [
    ['Attendance (from the LMS)', `${f.st.attendance}%`],
    ['Weakest course outcome', d.weakestCo],
    ['Session videos watched', `${d.videos}%`],
    ['Resources opened', String(d.resources)],
    ['Practice sets done', String(d.practiceSets)],
    ['Quiz time vs class', `${d.quizTime}×`],
    ['First-attempt score', `${d.firstAttempt}%`],
    ['Active weeks (last 4)', `${d.activeWeeks} of 4`],
    ['Missed · failed (last 3)', `${f.st.missedOfLast3} · ${d.failedOfLast3}`],
    ['Last login', f.st.daysSinceLogin === 0 ? 'today' : f.st.daysSinceLogin === 1 ? 'yesterday' : `${f.st.daysSinceLogin} days ago`],
  ];
  return (
    <SidePanel
      open
      onClose={onClose}
      title={
        <span className={s.panelTitle}>
          <Avatar initials={f.st.initials} size="sm" />
          <span className="heading-md">{f.st.name}</span>
          <span className="body-xs text-tertiary">{d.roll}</span>
        </span>
      }
      footer={
        <div className={s.panelBody}>
          <p className="label-sm text-tertiary">Choose an action</p>
          <div className={wz.row}>
            <Button variant="ai" size="sm" onClick={onMessage}>
              Draft message
            </Button>
            <Button size="sm" onClick={() => onPractice?.(sorted[sorted.length - 1]?.topic ?? 'the weakest topic')}>
              Assign practice
            </Button>
            <Button size="sm" onClick={() => onNote?.(`Mentor alert for ${f.st.name} drafted · nothing is sent until you confirm`)}>
              Alert mentor
            </Button>
            <Button size="sm" onClick={() => onNote?.(`Meeting request for ${first} drafted for your next office hour · not sent`)}>
              Schedule meeting
            </Button>
          </div>
          <span className="body-xs text-tertiary">Faculty only · never shown to {first}</span>
        </div>
      }
    >
      <div className={s.panelBody}>
        <div>
          <p className="label-sm text-tertiary">Why KAI flagged this</p>
          <p className="body-sm text-primary">
            <Tag tone={groupTone(f.group)}>{GROUP_LABEL[f.group]}</Tag> {f.meta}
          </p>
        </div>
        <div>
          <p className="label-sm text-tertiary">LMS signals</p>
          <table className={wz.table}>
            <tbody>
              {signals.map(([k, v]) => (
                <tr key={k}>
                  <td>{k}</td>
                  <td className={wz.numCell}>{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {d.marks.length > 0 && (
          <div>
            <p className="label-sm text-tertiary">Assessed marks</p>
            <table className={wz.table}>
              <tbody>
                {d.marks.map((m) => (
                  <tr key={m.item}>
                    <td>{m.item}</td>
                    <td className={wz.numCell}>{m.score}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="body-xs text-secondary">Trend: {d.trend}</p>
        {d.topics.length > 0 && (
          <div>
            <p className="label-sm text-tertiary">Topic strengths (quiz and assignment answers)</p>
            {d.topics.map((t) => (
              <div key={t.topic} className={s.barRow}>
                <span className="body-sm text-primary">{t.topic}</span>
                <div className={wz.bar}>
                  <div className={cx(wz.barFill, t.pct < 40 ? wz.barBad : t.pct < 60 ? wz.barWarn : undefined)} style={{ width: `${t.pct}%` }} />
                </div>
                <span className="label-sm tabular">{t.pct}%</span>
              </div>
            ))}
            {sorted.length > 1 && (
              <p className="body-xs text-secondary">
                Strongest: {sorted[0].topic} · Needs work: {sorted[sorted.length - 1].topic}
              </p>
            )}
          </div>
        )}
        <p className="body-sm text-primary">
          Predicted grade: <strong>{d.predicted}</strong> <Tag tone="warn">Predictive, not official</Tag>
        </p>
        <p className="body-xs text-tertiary">From {courseTitle} marks, attendance, logins and activity in the LMS · updated today 02:00</p>
      </div>
    </SidePanel>
  );
}

/** Learner group rules, editable, with a live preview of who would move. Nothing changes until Save rules. */
function ThresholdsDialog({ courseId, students, rules, onClose, onSave }: { courseId: string; students: StudentSignal[]; rules: GroupRules; onClose: () => void; onSave: (r: GroupRules) => void }) {
  const [r, setR] = useState<GroupRules>(rules);
  const now = useMemo(() => groupAll(students, courseId, rules), [students, courseId, rules]);
  const next = useMemo(() => groupAll(students, courseId, r), [students, courseId, r]);
  const counts = GROUP_ORDER.map((g) => `${GROUP_LABEL[g].replace(/s$/, '')} ${next.filter((f) => f.group === g).length}`).join(' · ');
  const moves = next.filter((f) => now.find((x) => x.st.id === f.st.id)?.group !== f.group);
  const invalid = RULE_ROWS.some((row) => row.key && !(Number.isFinite(r[row.key]) && r[row.key] >= 0)) || r.slowFrom > r.slowTo;
  return (
    <Dialog
      open
      onClose={onClose}
      width={760}
      title="Learner group rules"
      description="The rules from “KAI Learner Groups · Definitions and Rules”, using LMS data only. Change a value to preview who moves; nothing changes until you save. Sample data"
      footer={
        <>
          <Button onClick={() => setR(DEFAULT_GROUP_RULES)}>Reset to starting values</Button>
          <span style={{ flex: 1 }} />
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" disabled={invalid} title={invalid ? 'Fix the highlighted values' : undefined} onClick={() => onSave(r)}>
            Save rules
          </Button>
        </>
      }
    >
      <div className={wz.stack}>
        <div className={cx('body-sm', wz.note, wz.note_info)} role="status" aria-live="polite">
          <div>
            <strong>With these values:</strong> {counts} (of {students.length} students with records).{' '}
            {moves.length === 0
              ? 'No one moves.'
              : `Would move: ${moves.map((m) => `${m.st.name} (${GROUP_LABEL[now.find((x) => x.st.id === m.st.id)!.group].replace(/s$/, '')} → ${GROUP_LABEL[m.group].replace(/s$/, '')})`).join('; ')}.`}
          </div>
        </div>
        <div className={s.rulesScroll}>
          <table className={wz.table}>
            <thead>
              <tr>
                <th scope="col">Type</th>
                <th scope="col">Group</th>
                <th scope="col">Rule</th>
                <th scope="col">Value</th>
              </tr>
            </thead>
            <tbody>
              {RULE_ROWS.map((row) => {
                const v = row.key ? r[row.key] : null;
                const bad = row.key ? !(Number.isFinite(v) && (v as number) >= 0) || ((row.key === 'slowFrom' || row.key === 'slowTo') && r.slowFrom > r.slowTo) : false;
                return (
                  <tr key={row.rule}>
                    <td>{row.key ? <Tag tone="ok">Can change</Tag> : <Tag>Fixed</Tag>}</td>
                    <td>{row.group}</td>
                    <td>{row.rule}</td>
                    <td>
                      {row.key ? (
                        <input
                          className={cx(wz.markInput, bad && wz.controlInvalid)}
                          type="number"
                          step={row.step ?? 1}
                          min={0}
                          value={Number.isFinite(v) ? (v as number) : ''}
                          aria-label={row.rule}
                          onChange={(e) => setR((cur) => ({ ...cur, [row.key!]: e.target.value === '' ? NaN : Number(e.target.value) }))}
                        />
                      ) : (
                        <span className="label-md">{row.fixed}</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {r.slowFrom > r.slowTo && <p className="body-xs text-danger">“Overall marks from” must not be above “Overall marks to”.</p>}
      </div>
    </Dialog>
  );
}

function InterventionDialog({ iv, onClose, onDone }: { iv: InsightsExtra['interventions'][number]; onClose: () => void; onDone: (sent: boolean, n: number) => void }) {
  // A KAI chat: the evidence KAI used → the drafted message (editable) → Send, or Save draft
  const [text, setText] = useState(iv.message);
  const n = iv.students.length;
  return (
    <KaiTaskPanel
      open
      onClose={onClose}
      title={`Review: ${iv.group}`}
      context="AI Insights · uses marks, attendance and LMS activity"
      command={`Draft a message for ${iv.students.join(' and ')}.`}
      steps={[{ text: `Evidence: ${iv.evidence}` }, { text: `Matched the support to offer: ${iv.support}` }, { text: 'Drafted one message; {first} becomes each student’s first name' }]}
      resultTitle={`Message to ${n} ${n === 1 ? 'student' : 'students'}`}
      preview={
        <>
          <TextArea aria-label="Intervention message" className={s.draftArea} value={text} onChange={(e) => setText(e.target.value)} />
          <p className="body-xs text-tertiary">
            Preview for {iv.students[0].split(' ')[0]}: {text.replace('{first}', iv.students[0].split(' ')[0])}
          </p>
        </>
      }
      followUps={[
        { label: 'Why these students?', reply: `${iv.evidence.replace(/\.$/, '')}. That matches the “${iv.group}” rule in your thresholds.` },
        { label: 'What do they see?', reply: `Each student gets only their own message in their LMS inbox, with the support offered: ${iv.support}.` },
      ]}
      confirmLabel={`Send to ${n} students`}
      confirmIcon="send"
      blocked={!text.trim()}
      onConfirm={() => onDone(true, n)}
      editLabel="Save draft"
      onEdit={() => onDone(false, n)}
      footnote="Nothing is sent until you choose Send. KAI then checks replies, logins and marks over the next week."
    />
  );
}

const CHECKIN_STEPS = ['Reading marks, attendance and activity', 'Drafting a message for each student'];

function CheckInDialog({
  course,
  source,
  targets,
  saved,
  onClose,
  onSave,
}: {
  course: Course;
  source: string;
  targets: Flagged[] | null;
  saved: Record<string, string>;
  onClose: () => void;
  onSave: (drafts: Record<string, string>) => void;
}) {
  // A KAI chat: what KAI read for each student → its checks → one editable message each → Save draft(s). Nothing is sent.
  const [texts, setTexts] = useState<Record<string, string>>(() => Object.fromEntries((targets ?? []).map((f) => [f.st.id, saved[f.st.id] ?? draftGroupMessage(f.st.name, f.group, f.reasons, course.title)])));
  if (!targets) return null;
  const n = targets.length;
  const emptyOne = Object.values(texts).some((t) => !t.trim());
  return (
    <KaiTaskPanel
      open
      onClose={onClose}
      title={n === 1 ? `Message for ${targets[0].st.name}` : `Messages for ${n} students`}
      context={`${course.code} · uses marks, attendance and activity`}
      command={n === 1 ? `Draft a check-in message for ${targets[0].st.name}.` : `Draft check-in messages for ${n} students.`}
      intro={`On it. ${source}. I draft one message per student; you edit them. Saved as drafts only, nothing is sent.`}
      steps={[...CHECKIN_STEPS.map((t) => ({ text: t })), ...targets.slice(0, 4).map((f) => ({ text: `${f.st.name}: ${f.reasons.join(', ') || GROUP_LABEL[f.group]}` }))]}
      resultTitle={n === 1 ? 'Check-in message' : `${n} check-in messages`}
      preview={
        <>
          {targets.map((f) => (
            <div key={f.st.id} className={s.draftItem}>
              <label className="label-md text-primary" htmlFor={`ci-${f.st.id}`}>
                {f.st.name}
              </label>
              <TextArea id={`ci-${f.st.id}`} aria-label={`Message for ${f.st.name}`} className={s.draftArea} value={texts[f.st.id]} onChange={(e) => setTexts((cur) => ({ ...cur, [f.st.id]: e.target.value }))} />
            </div>
          ))}
        </>
      }
      needs={emptyOne ? <p className="body-sm text-primary">A message is empty. Write it or close this to keep things as they are.</p> : undefined}
      blocked={emptyOne}
      followUps={[
        { label: 'Why these students?', reply: targets.map((f) => `${f.st.name}: ${f.meta}`).join(' · ') },
        { label: 'What happens when I save?', reply: 'The messages are saved as drafts on each student. Nothing is sent; you send them from the student’s row when ready.' },
      ]}
      confirmLabel={n === 1 ? 'Save draft' : `Save ${n} drafts`}
      onConfirm={() => onSave(Object.fromEntries(Object.entries(texts).map(([k, v]) => [k, v.trim()])))}
      footnote="Saved as drafts only. Nothing is sent to students."
    />
  );
}
