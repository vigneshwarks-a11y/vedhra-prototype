import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Card } from '@/components/composites';
import { Tabs, Toast, type TabItem } from '@/components/controls';
import { KpiCards, type Kpi } from '@/components/KpiCards';
import { Icon } from '@/components/Icon';
import t from '@/components/table.module.css';
import { DataSource, EmptyState, Skeleton, WidgetError } from '@/components/dataTrust';
import { useKai } from '@/layout/KaiContext';
import { useLinkGuard } from '@/layout/linkGuard';
import { useAdminRole } from '@/screens/admin/adminRole';
import { hasModule } from '@/screens/admin/roleAccess';
import { CAMPUS, HISTORY } from '@/data/admin/group.sample';
import { DATA_AS_OF } from '@/data/admin/institutionOps.sample';
import { FollowButton } from '@/screens/admin/following/FollowButton';
import { shortName, useAssignments } from '@/screens/admin/assign/assignStore';
import { Crumbs, Eyebrow, PairBars, Pill, TrendLine } from '@/screens/admin/explore/exploreKit';
import { GENERIC_LENSES, TOPICS, campusComparison, intelFor, isBroad, kindOf, type Intel, type Option, type Read } from './priorityData';
import { PriorityDialog, editFromForm, type PriorityForm } from './PriorityDialog';
import { STAGE_LABEL, STATUS, approveOption, canApprove, canEdit, canFull, reviewProposal, setLens, updatePriority, useObjectives, usePriorityState } from './priorityStore';
import s from '@/screens/admin/explore/explore.module.css';
import { countsByTier } from '@/store/atRisk';

/**
 * Priority detail (Rubina's /priorities/:id). UI pass (21 Dec): compact KPI tiles on top, then Analysis (lenses and the
 * finding) and Recommended actions (options with owner, impact, Approve; evidence links) as separate sections, and the
 * charts, levers and school-wise comparison in tabs. Contents: what Vedhra found, "Get specific first" lenses for a broad objective, the
 * options to compare (cost, recommended, expected impact, trade-off, owner, Approve), a chart, evidence cards to the
 * deep dive, budget, students at risk and history, the levers and the school-wise comparison. Approving an option
 * hands it to its owner in Tasks under the objective (the shared work model), so it is tracked where the work runs.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
type DetailTab = 'charts' | 'levers' | 'schools';
const sum = (xs: any[], f: (x: any) => number) => xs.reduce((a, x) => a + f(x), 0);

export default function PriorityDetail() {
  const { id = '' } = useParams();
  const role = useAdminRole();
  // The Chairman's Priorities are a view of Strategic Goals; everyone else has the Priorities page
  const chairCrumb = hasModule(role.key, 'chair');
  const listTo = chairCrumb ? '/admin/chair/goals?view=priorities' : '/admin/priorities';
  const { openPanel } = useKai();
  const canOpen = useLinkGuard();
  const list = useObjectives();
  const ps = usePriorityState();
  const o = list.find((x) => x.id === id);
  const [editing, setEditing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [tabPick, setTab] = useState<DetailTab>('charts');

  const kind = o ? kindOf(o.id, o.category, o.title) : '';
  const intel: Intel | Error | null = useMemo(() => {
    if (!o) return null;
    try {
      return intelFor(kind);
    } catch (e) {
      return e instanceof Error ? e : new Error('KAI could not read the figures');
    }
    // attempt: Retry re-reads
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [o?.id, kind, attempt]);
  const lenses = intel && !(intel instanceof Error) ? (intel.lenses ?? (o && isBroad(o.title, kind) && o.origin === 'manual' ? GENERIC_LENSES : undefined)) : undefined;
  const lens = (o && ps.lens[o.id]) || lenses?.[0]?.id || 'default';
  const read: Read | undefined = intel && !(intel instanceof Error) ? (intel.reads[lens] ?? intel.reads.default) : undefined;

  // Choosing a lens re-reads the findings, options and levers (a short load, as the prototype refetches)
  useEffect(() => {
    if (!loading) return;
    const tm = setTimeout(() => setLoading(false), 450);
    return () => clearTimeout(tm);
  }, [loading]);

  if (!o)
    return (
      <div className={s.page}>
        <Crumbs items={[{ label: chairCrumb ? 'Strategic Goals · Priorities' : 'Priorities', to: listTo }, { label: 'Not found' }]} />
        <Card>
          <EmptyState title="This priority does not exist" hint="It may have been removed, or the link is from another browser." />
          <div>
            <Button to={listTo}>Back to Priorities</Button>
          </div>
        </Card>
      </div>
    );

  const st = STATUS[o.statusKind];
  const topic = TOPICS.find((x) => x.id === o.topic)!;
  const approvedId = ps.approved[o.id]?.[lens];
  const mayApprove = canApprove(o, role.key);
  const C = CAMPUS as any[];
  const budget = sum(C, (c) => c.budget.budget);
  const spent = sum(C, (c) => c.budget.spent);
  const students = sum(C, (c) => c.students);
  const comparison = campusComparison();

  const hasLevers = !!(read?.levers && read.levers.length > 0);
  const tabItems: TabItem<DetailTab>[] = [
    { id: 'charts', label: 'Charts' },
    ...(hasLevers
      ? [
          {
            id: 'levers' as const,
            label: 'Levers',
            count: read!.levers!.length,
          },
        ]
      : []),
    {
      id: 'schools',
      label: 'School-wise comparison',
      count: comparison.length,
    },
  ];
  const tab: DetailTab = tabPick === 'levers' && !hasLevers ? 'charts' : tabPick;
  const kpis: Kpi[] = [
    {
      label: 'Current',
      icon: 'chart',
      value: o.currentValue ?? (o.currentText || '—'),
      meta: o.baselineValue ? `Baseline ${o.baselineValue}` : 'Recorded by the owner',
    },
    {
      label: 'Target',
      icon: 'target',
      value: o.targetValue ?? (o.targetText || '—'),
      meta: o.deadline ? `By ${o.deadline}` : 'No deadline set',
    },
    {
      label: 'Progress',
      icon: 'trend-up',
      value: `${o.progress}%`,
      meta: o.statusLabel,
      ring: o.progress,
    },
    {
      label: 'Status',
      icon: 'alert',
      value: st.label,
      meta: o.plan ? `Approved plan: ${o.plan}` : `Owner: ${o.owner.split(',')[0]}`,
      tone: st.tone === 'danger' ? 'danger' : st.tone === 'warning' ? 'warning' : undefined,
    },
  ];
  const approve = (opt: Option) => {
    const who = approveOption(o, opt, lens);
    setToast(`Approved · assigned to ${who}`);
  };
  const submit = (f: PriorityForm) => {
    updatePriority(o, editFromForm(o, f));
    setEditing(false);
    setToast('Priority updated');
  };
  const ev = (label: string, linkLabel: string, to: string, value: string, sub: string) => (
    <Card className={`${s.signal} ${s.signalCompact}`}>
      <div className={s.signalHead}>
        <span className={s.signalLabel}>
          <span className={`${s.dot} ${s.dot_info}`} /> {label}
        </span>
        {canOpen(to) ? (
          <Link className={s.link} to={to}>
            {linkLabel}
          </Link>
        ) : (
          <span className={s.locked}>Not in your access</span>
        )}
      </div>
      <p className={s.signalValue}>{value}</p>
      <p className="body-xs text-secondary" style={{ margin: 0 }}>
        {sub}
      </p>
    </Card>
  );

  return (
    <div className={s.page}>
      <div className={s.stack}>
        <Crumbs items={[{ label: chairCrumb ? 'Strategic Goals · Priorities' : 'Priorities', to: listTo }, { label: o.title }]} />
        <p className={s.overline}>
          {o.category} · {o.scopeLabel} · Owner: {o.owner}
        </p>
        <div className={s.titleRow}>
          <h1 className="heading-xl text-primary">{o.title}</h1>
          <div className={s.actions}>
            <Pill tone={st.tone === 'neutral' ? 'neutral' : st.tone} dot>
              {st.label}
            </Pill>
            {canEdit(o, role.key) && (
              <Button size="sm" icon="edit" onClick={() => setEditing(true)}>
                Edit
              </Button>
            )}
            <FollowButton
              subject={{
                id: `priority:${o.id}`,
                title: o.title,
                scope: o.scope,
                subjectType: 'Priority',
                latestSignal: `${o.currentText} → ${o.targetText}`,
                targetRoute: `/admin/priorities/${o.id}`,
              }}
            />
            <Button size="sm" variant="ai" onClick={() => openPanel(`About the priority “${o.title}”: where do we stand, and what would move it fastest?`)}>
              Ask Vedhra
            </Button>
          </div>
        </div>
      </div>

      {o.stage !== 'active' && (
        <div className={s.stage}>
          <span>{STAGE_LABEL[o.stage]}. Options can be approved once the Chairman approves the priority.</span>
          <span className={s.actions}>
            {role.key === 'vc' && (o.stage === 'withVC' || o.stage === 'vcApproved') && (
              <Button size="sm" variant="primary" onClick={() => (reviewProposal(o, 'forward'), setToast('Sent to the Chairman'))}>
                Send to the Chairman
              </Button>
            )}
            {role.key === 'super' && o.stage !== 'returned' && (
              <Button size="sm" variant="primary" onClick={() => (reviewProposal(o, 'approve'), setToast('Priority approved'))}>
                Approve
              </Button>
            )}
            {canFull(role.key) && o.stage !== 'returned' && (
              <Button size="sm" onClick={() => (reviewProposal(o, 'return'), setToast('Returned to the owner'))}>
                Return
              </Button>
            )}
          </span>
        </div>
      )}

      <KpiCards items={kpis} label={`${o.title} at a glance`} className={`${s.kpis4} ${s.kpiCompact}`} />

      {o.journeyTo && (
        <div className={s.journeyLine}>
          <span className={s.signalLabel}>
            <span className={`${s.dot} ${s.dot_success}`} /> Connected journey
          </span>
          <span style={{ flex: 1, minWidth: 200 }}>Runs as objective → plan → action → task. Options approved here join it.</span>
          {canOpen(o.journeyTo) ? (
            <Link className={s.link} to={o.journeyTo}>
              Open the journey <Icon name="arrow-right" size={14} />
            </Link>
          ) : (
            <span className={s.locked}>Not in your access</span>
          )}
        </div>
      )}

      {o.from === 'ask' && (
        <p className="body-sm text-secondary" data-testid="priority-origin" style={{ margin: 0 }}>
          <Icon name="sparkles" size={14} /> Set as a priority from Ask Vedhra. {o.note}
        </p>
      )}
      <WorkAndOutcome o={o} canOpen={canOpen} />

      {intel instanceof Error ? (
        <Card>
          <WidgetError message={`Priority intelligence could not load: ${intel.message}`} onRetry={() => setAttempt((n) => n + 1)} />
        </Card>
      ) : (
        <>
          <Card className={s.sectionCard} aria-labelledby="pd-analysis">
            <Eyebrow id="pd-analysis">Analysis</Eyebrow>
            {lenses && (
              <div className={s.stack}>
                <div className={s.foundHead}>
                  <span className={s.signalLabel}>Get specific first</span>
                  <span className="body-xs text-secondary">
                    {(intel && intel.prompt) || '“This objective” can mean different things. Pick what you want to optimise for: KAI adjusts the findings, options and levers.'}
                  </span>
                </div>
                <div className={s.lenses} role="group" aria-label="Lens">
                  {lenses.map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      className={s.lens}
                      aria-pressed={lens === l.id}
                      onClick={() => {
                        if (l.id === lens) return;
                        setLens(o.id, l.id);
                        setLoading(true);
                      }}
                    >
                      <span className={s.lensTitle}>{l.label}</span>
                      <span className="body-xs text-secondary">{l.description}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
            {loading || !read ? (
              <Skeleton lines={3} />
            ) : (
              <div className={s.found}>
                <div className={s.foundHead}>
                  <span className={s.signalLabel}>What Vedhra found</span>
                  <span className="body-xs text-secondary">
                    Now: <b className="text-primary">{o.currentText || 'not recorded'}</b> · Target: <b className="text-brand">{o.targetText || 'not set'}</b>
                  </span>
                </div>
                <p className={s.verdict}>{read.verdict}</p>
              </div>
            )}
          </Card>

          <Card className={s.sectionCard} aria-labelledby="pd-actions">
            <Eyebrow id="pd-actions" hint={mayApprove ? undefined : o.stage === 'active' ? 'The Chairman, the Vice-Chancellor or the owner approves' : undefined}>
              Recommended actions
            </Eyebrow>
            <span className={s.signalLabel}>Compare your options</span>
            {loading || !read ? (
              <Skeleton lines={4} />
            ) : (
              <div className={s.grid3}>
                {read.options.map((opt) => (
                  <Card key={opt.id} className={`${s.opt} ${s.optCompact} ${opt.recommended ? s.optRec : ''}`}>
                    <div className={s.optHead}>
                      <span className={s.cost}>{opt.cost}</span>
                      {opt.recommended && <span className={s.rec}>Vedhra recommends</span>}
                    </div>
                    <h3 className={s.prioTitle}>{opt.title}</h3>
                    <p className={s.desc}>{opt.summary}</p>
                    <div className={s.impact}>
                      <span>
                        <b className={s.good}>Expected impact:</b> {opt.impact}
                      </span>
                      <span>
                        <b className={s.trade}>Trade-off:</b> {opt.tradeOff}
                      </span>
                    </div>
                    <div className={s.cardFoot}>
                      <span className={s.owner}>
                        <Icon name="user" size={12} /> {opt.owner}
                      </span>
                      {approvedId === opt.id ? (
                        <span className={s.approved}>
                          <Icon name="check" size={14} /> Approved
                        </span>
                      ) : mayApprove ? (
                        <Button size="sm" variant={opt.recommended ? 'primary' : 'secondary'} onClick={() => approve(opt)}>
                          Approve option
                        </Button>
                      ) : null}
                    </div>
                  </Card>
                ))}
              </div>
            )}
            <span className={s.signalLabel} style={{ marginTop: 4 }}>
              Evidence and connected modules
            </span>
            <div className={s.evidenceGrid}>
              {ev(
                'Current standing',
                'Open deep dive',
                topic.domain === 'rankings' ? '/admin/rankings' : `/admin/explore/domain/${topic.domain}`,
                o.currentText || 'Not recorded yet',
                `Target: ${o.targetText || 'not set'}`,
              )}
              {ev(
                'Budget headroom',
                'Open budget',
                '/admin/budget',
                `₹${(budget - spent).toFixed(2)} Cr unspent in 2026-27`,
                `${((spent / budget) * 100).toFixed(1)}% of ₹${budget.toFixed(2)} Cr spent; room to reallocate before 31 March.`,
              )}
              {ev(
                'Student risk',
                'View at-risk',
                '/admin/intel/academic?tab=risk',
                `${countsByTier('group').total} students flagged (${((countsByTier('group').total / students) * 100).toFixed(1)}%)`,
                'KAI early warning across the group.',
              )}
              {ev('Accountability', 'View history', '/admin/history', o.owner.split(',')[0], 'Tracked in Priorities and Institutional history.')}
            </div>
          </Card>
        </>
      )}

      <Card className={s.sectionCard} aria-label="Charts and records">
        <Tabs items={tabItems} value={tab} onChange={setTab} label="Charts and records" />
        {tab === 'charts' && (
          <div className={s.split}>
            {read?.chart && !loading ? (
              <div className={s.chart}>
                <div className={s.chartHead}>
                  <h3 className="heading-sm" style={{ margin: 0 }}>
                    {read.chart.title}
                  </h3>
                </div>
                <PairBars rows={read.chart.rows} a={read.chart.a} b={read.chart.b} label={read.chart.title} unit={read.chart.unit} />
              </div>
            ) : null}
            {o.goal?.history?.length > 1 ? (
              <div className={s.chart}>
                <div className={s.chartHead}>
                  <h3 className="heading-sm" style={{ margin: 0 }}>
                    Progress over time
                  </h3>
                  <span className="body-xs text-tertiary">Target {o.targetText}</span>
                </div>
                <TrendLine
                  points={o.goal.history.map((v: number) => Math.round(v * 10) / 10)}
                  labels={(HISTORY.quarters as string[]).slice(-o.goal.history.length)}
                  target={+o.goal.target}
                  label={`${o.title} over time`}
                />
              </div>
            ) : (
              !read?.chart && <EmptyState title="No chart yet" hint="Charts appear once the objective has a measured figure over two periods." />
            )}
          </div>
        )}
        {tab === 'levers' && read?.levers && (
          <div className={s.tableWrap}>
            <table className={`${t.table} ${t.dense}`} aria-label="Levers">
              <thead>
                <tr>
                  <th>Lever</th>
                  <th className={t.num}>Current weight</th>
                  <th className={t.num}>Proposed weight</th>
                  <th>What it surfaces</th>
                  <th>Cost / effort</th>
                </tr>
              </thead>
              <tbody>
                {read.levers.map((l) => (
                  <tr key={l.lever}>
                    <td className="label-md">{l.lever}</td>
                    <td className={t.num}>{l.current}</td>
                    <td className={t.num}>
                      <b className="text-brand">{l.proposed}</b>
                    </td>
                    <td className="body-sm text-secondary">{l.surfaces}</td>
                    <td className="body-sm">{l.cost}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {tab === 'schools' && (
          <div className={s.tableWrap}>
            <table className={`${t.table} ${t.dense}`} aria-label="Campus comparison">
              <thead>
                <tr>
                  <th>Campus</th>
                  <th className={t.num}>Students</th>
                  <th className={t.num}>Budget utilised</th>
                  <th className={t.num}>At-risk %</th>
                  <th className={t.num}>Placed %</th>
                </tr>
              </thead>
              <tbody>
                {comparison.map((r) => (
                  <tr key={r.id}>
                    <td className="label-md">{r.name}</td>
                    <td className={t.num}>{r.students.toLocaleString('en-IN')}</td>
                    <td className={t.num}>{r.budgetUsed.toFixed(1)}%</td>
                    <td className={t.num}>{r.atRiskPct.toFixed(1)}%</td>
                    <td className={t.num}>{r.placedPct.toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <DataSource source="Strategic Goals, the group’s figures and KAI’s option estimates (sample data)" updated={DATA_AS_OF.label} />

      <PriorityDialog open={editing} editing={o} role={role.key} defaultOwner={o.owner} onClose={() => setEditing(false)} onSubmit={submit} />
      {toast && <Toast message={toast} tone="success" onClose={() => setToast(null)} />}
    </div>
  );
}

/**
 * The objective's work and its actual outcome (Garima, 21 Dec: connect each objective to its tasks and real outcome).
 * Work comes from the shared Tasks store (assignStore), never a separate list: the objective itself, the actions
 * approved here, and their hand-offs. The outcome is the measured figure against baseline and target, not tasks done.
 */
function WorkAndOutcome({ o, canOpen }: { o: ReturnType<typeof useObjectives>[number]; canOpen: (to: string) => boolean }) {
  const st = useAssignments();
  const work = Object.values(st)
    .filter((a) => {
      const d = a.data as { goalId?: string } | undefined;
      return d?.goalId === o.id || a.itemId === `prio-${o.id}` || a.itemId.startsWith(`prio-opt-${o.id}-`) || a.itemId.startsWith(`obj-${o.id}-`);
    })
    .sort((a, b) => b.steps[0].at - a.steps[0].at);
  const g = o.goal;
  const moved = g ? +g.current - +g.baseline : null;
  const fmt = (x: number) => `${Math.round(x * 10) / 10}`;
  const unit = g ? (String(g.unit).startsWith('%') ? ' pts' : ` ${g.unit}`) : '';
  const open = work.filter((a) => a.status === 'open').length;
  return (
    <Card className={s.sectionCard} aria-labelledby="work-outcome">
      <Eyebrow id="work-outcome" hint={`${work.length} in Tasks · ${open} open`}>
        Work and actual outcome
      </Eyebrow>
      <div className={s.detailGrid} style={{ paddingLeft: 0 }}>
        <div>
          <span className={s.ctLabel}>Actual outcome</span>
          {g ? (
            <p className={s.insight} data-testid="actual-outcome">
              {o.currentValue} now against a baseline of {o.baselineValue} and a target of {o.targetValue}
              {o.deadline ? ` by ${o.deadline}` : ''}:{' '}
              <b>
                {moved! >= 0 ? '+' : ''}
                {fmt(moved!)}
                {unit} since the baseline, {o.progress}% of the way
              </b>
              . Measured from the group’s figures, not from tasks ticked off.
            </p>
          ) : (
            <p className={s.insight} data-testid="actual-outcome">
              {o.currentText || 'Not recorded yet'} → {o.targetText || 'no target yet'} · progress {o.progress}% (as reported by the owner; no live measure yet).
            </p>
          )}
        </div>
        <div>
          <span className={s.ctLabel}>Tasks under this objective</span>
          {work.length === 0 ? (
            <p className="body-xs text-tertiary" style={{ margin: '4px 0 0' }}>
              No tasks yet. Approving an option below gives it to its owner in Tasks.
            </p>
          ) : (
            <ul className={s.workList}>
              {work.slice(0, 6).map((a) => (
                <li key={a.id}>
                  <Pill tone={a.status === 'done' ? 'success' : 'info'} dot>
                    {a.status === 'done' ? (a.decision === 'returned' ? 'Returned' : 'Done') : a.kind === 'approval' ? 'Awaiting approval' : 'Open'}
                  </Pill>
                  <span className={s.workTitle}>{a.title}</span>
                  <span className="body-xs text-tertiary">{shortName(a.holder)}</span>
                  {canOpen(`/admin/assigned/${a.id}`) ? (
                    <Link className={s.link} to={`/admin/assigned/${a.id}`}>
                      Open <Icon name="arrow-right" size={12} />
                    </Link>
                  ) : (
                    <span />
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Card>
  );
}
