import { Fragment, useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Card } from '@/components/composites';
import { Chip, PageHeader, Toast } from '@/components/controls';
import { Icon } from '@/components/Icon';
import { KpiCards, type Kpi } from '@/components/KpiCards';
import { IconButton, Progress } from '@/components/primitives';
import { DataSource, EmptyState } from '@/components/dataTrust';
import t from '@/components/table.module.css';
import { useKai } from '@/layout/KaiContext';
import { useAdminRole } from '@/screens/admin/adminRole';
import { hasModule } from '@/screens/admin/roleAccess';
import { DATA_AS_OF } from '@/data/admin/institutionOps.sample';
import { Eyebrow, Pill } from '@/screens/admin/explore/exploreKit';
import { TOPICS, type TopicId } from './priorityData';
import { PriorityDialog, editFromForm, type PriorityForm } from './PriorityDialog';
import { STAGE_LABEL, STATUS, addPriority, canEdit, canFull, healthOf, reviewProposal, updatePriority, useObjectives, type Health, type Objective } from './priorityStore';
import s from '@/screens/admin/explore/explore.module.css';

/**
 * Priorities (Rubina's /priorities, 21 Dec 2026), over the Strategic Goals: the same objectives, as a compact table by topic
 * (UI pass 21 Dec: rows with baseline, current, target, progress, deadline and status; projections, Journey and Ask expand),
 * with health filters, Add / Update priority, Ask and Analyze. Everyone reads every objective; the Chairman and
 * Vice-Chancellor add and edit any, owners edit their own and propose new ones (owner → VC → Chairman).
 */
const HEALTH: { v: Health; l: string }[] = [
  { v: 'all', l: 'All' },
  { v: 'attention', l: 'Needs attention' },
  { v: 'pending', l: 'Pending' },
  { v: 'ontrack', l: 'On track' },
];
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
/** "31 Mar 2027", "Jul 2028", "NIRF 2027", "2027 visit" → a sortable month index */
export function deadlineKey(d?: string): number {
  if (!d) return Infinity;
  const y = d.match(/20\d\d/);
  if (!y) return Infinity;
  const m = MONTHS.findIndex((x) => d.toLowerCase().includes(x));
  return +y[0] * 12 + (m < 0 ? 6 : m);
}

/** Where the Chairman's Priorities live: inside Strategic Goals (his one objective-management module) */
export const CHAIR_PRIORITIES = '/admin/chair/goals?view=priorities';
/** The list page for this role: the Chairman's Priorities view in Strategic Goals, or Priorities for everyone else */
export const prioritiesHome = (roleKey: string) => (hasModule(roleKey, 'chair') ? CHAIR_PRIORITIES : '/admin/priorities');

/**
 * `embedded`: rendered as the Priorities view of Strategic Goals (Chairman). Standalone /admin/priorities for the
 * Chairman lands there; every other role keeps the Priorities page as it is.
 */
export default function Priorities({ embedded = false }: { embedded?: boolean } = {}) {
  const role = useAdminRole();
  const nav = useNavigate();
  const { openPanel } = useKai();
  const list = useObjectives();
  const [topic, setTopic] = useState<'all' | TopicId>('all');
  const [health, setHealth] = useState<Health>('all');
  const [byTopic, setByTopic] = useState(true);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Objective | null>(null);
  // Strategic Goals' "Add priority" opens this view with ?add=1
  const [params, setParams] = useSearchParams();
  useEffect(() => {
    if (params.get('add') === '1') {
      setAdding(true);
      params.delete('add');
      setParams(params, { replace: true });
    }
  }, [params, setParams]);
  const [toast, setToast] = useState<string | null>(null);
  const [fresh, setFresh] = useState<string | null>(null);
  const [openRow, setOpenRow] = useState<string | null>(null);

  const active = list.filter((o) => o.stage === 'active');
  const onTrack = active.filter((o) => healthOf(o.statusKind) === 'ontrack').length;
  const next = useMemo(() => [...active].filter((o) => o.statusLabel !== 'Achieved').sort((a, b) => deadlineKey(a.deadline ?? a.targetText) - deadlineKey(b.deadline ?? b.targetText))[0], [active]);
  const kpis: Kpi[] = [
    {
      label: 'Total objectives',
      icon: 'target',
      value: String(active.length),
      meta: `${new Set(active.map((o) => o.topic)).size} strategic topics`,
    },
    {
      label: 'On track',
      icon: 'check',
      value: String(onTrack),
      meta: `${active.length ? Math.round((onTrack / active.length) * 100) : 0}% of objectives`,
      metaTone: 'success',
    },
    {
      label: 'Needs intervention',
      icon: 'alert',
      value: String(active.length - onTrack),
      meta: 'Underperforming or unverified',
      metaTone: active.length - onTrack ? 'danger' : undefined,
      tone: active.length - onTrack ? 'warning' : undefined,
      onClick: () => setHealth('attention'),
    },
    {
      label: 'Next major target',
      icon: 'calendar',
      value: next ? next.targetText : '—',
      meta: next?.title,
      onClick: next ? () => nav(`/admin/priorities/${next.id}`) : undefined,
    },
  ];

  const shown = list.filter((o) => (topic === 'all' || o.topic === topic) && (health === 'all' || healthOf(o.statusKind) === health));
  const groups = TOPICS.map((t) => ({
    ...t,
    items: shown.filter((o) => o.topic === t.id),
  })).filter((g) => g.items.length);
  const clear = () => {
    setTopic('all');
    setHealth('all');
  };

  const submit = (f: PriorityForm) => {
    if (editing) {
      updatePriority(editing, editFromForm(editing, f));
      setToast('Priority updated');
      setEditing(null);
      return;
    }
    const r = addPriority({
      title: f.title,
      category: f.category,
      owner: f.owner,
      currentText: f.currentText,
      targetText: f.targetText,
      note: f.note,
      baselineText: f.baselineText,
      deadline: f.deadline,
      progress: f.progress,
      scope: { institution: f.scopeInst, department: f.scopeDept, programme: f.scopeProg },
    });
    setAdding(false);
    setFresh(r.id);
    setTopic('all');
    setHealth('all');
    setOpenRow(r.id);
    setToast(r.existing ? 'Already a priority · opened the existing one' : r.proposed ? 'Priority added · sent to the Vice-Chancellor for review' : 'Priority added');
  };

  const ownerShort = (o: Objective) => (o.owner.includes(',') ? o.owner.split(',').slice(1).join(',').trim() : o.owner);
  const ask = (o: Objective) => openPanel(`About the priority “${o.title}”: where do we stand, and what would move it fastest?`);
  const stageActions = (o: Objective) => (
    <span className={s.actions}>
      {role.key === 'vc' && (o.stage === 'withVC' || o.stage === 'vcApproved') && (
        <Button
          size="sm"
          variant="primary"
          onClick={() => {
            reviewProposal(o, 'forward');
            setToast('Sent to the Chairman');
          }}
        >
          Send to the Chairman
        </Button>
      )}
      {role.key === 'super' && o.stage !== 'returned' && (
        <Button
          size="sm"
          variant="primary"
          onClick={() => {
            reviewProposal(o, 'approve');
            setToast('Priority approved');
          }}
        >
          Approve
        </Button>
      )}
      {canFull(role.key) && o.stage !== 'returned' && (
        <Button
          size="sm"
          onClick={() => {
            reviewProposal(o, 'return');
            setToast('Returned to the owner');
          }}
        >
          Return
        </Button>
      )}
    </span>
  );

  /** One objective as a compact table row; projections, plan, Journey and Ask open in the expanded row */
  const row = (o: Objective) => {
    const st = STATUS[o.statusKind];
    const tone = st.tone === 'success' ? 'success' : st.tone === 'danger' ? 'danger' : st.tone === 'warning' ? 'warning' : 'neutral';
    const isOpen = openRow === o.id;
    return (
      <Fragment key={o.id}>
        <tr className={`${s.prioRow} ${o.id === fresh ? s.freshRow : ''} ${isOpen ? s.rowOpen : ''}`} data-testid={`priority-card-${o.id}`}>
          <td className={s.objCell}>
            <div className={s.objInner}>
              <button type="button" className={s.expander} aria-expanded={isOpen} aria-label={`${isOpen ? 'Hide' : 'Show'} details of ${o.title}`} onClick={() => setOpenRow(isOpen ? null : o.id)}>
                <Icon name={isOpen ? 'chevron-down' : 'chevron-right'} size={16} />
              </button>
              <span className={s.objText}>
                <Link className={s.objTitle} to={`/admin/priorities/${o.id}`}>
                  {o.title}
                </Link>
                <span className={s.objMeta} data-testid={`priority-scope-${o.id}`}>
                  {o.category}
                  {o.scope !== 'group' ? ` · ${o.scopeLabel}` : ''}
                </span>
                {o.stage !== 'active' && (
                  <span className={s.stageInline}>
                    <span>{STAGE_LABEL[o.stage]}</span>
                    {stageActions(o)}
                  </span>
                )}
              </span>
            </div>
          </td>
          <td className={s.ownerCell} data-label="Owner">
            <span className={s.clamp2} title={o.owner}>
              {ownerShort(o)}
            </span>
          </td>
          <td className={t.num} data-label="Baseline">{o.baselineValue ?? '—'}</td>
          <td className={t.num} data-label="Current">{o.currentValue ?? (o.currentText || 'Not recorded')}</td>
          <td className={`${t.num} ${s.targetCell}`} data-label="Target">{o.targetValue ?? (o.targetText || 'Not set')}</td>
          <td className={s.progCell} data-label="Progress">
            <span className={s.bar}>
              <Progress value={o.progress} tone={tone === 'neutral' ? 'neutral' : tone} label={`${o.title} progress`} />
              <b className="label-sm tabular">{o.progress}%</b>
            </span>
          </td>
          <td className={s.nowrap} data-label="Deadline">{o.deadline ?? '—'}</td>
          <td data-label="Status">
            <Pill tone={st.tone === 'neutral' ? 'neutral' : st.tone} dot>
              {st.label}
            </Pill>
          </td>
          <td className={s.rowActions}>
            {canEdit(o, role.key) && <IconButton icon="edit" iconSize={16} aria-label={`Edit ${o.title}`} onClick={() => setEditing(o)} />}
            <IconButton icon="sparkles" iconSize={16} aria-label={`Ask Vedhra about ${o.title}`} title="Ask Vedhra" onClick={() => ask(o)} />
            <Link className={s.link} to={`/admin/priorities/${o.id}`} data-testid={`link-investigate-${o.id}`}>
              Analyze <Icon name="arrow-right" size={14} />
            </Link>
          </td>
        </tr>
        {isOpen && (
          <tr className={s.detailRow}>
            <td colSpan={9}>
              <div className={s.detailGrid}>
                <div>
                  <span className={s.ctLabel}>Projection &amp; risks</span>
                  <p className={s.insight}>{o.note || 'No projection yet: it appears once two periods are recorded.'}</p>
                </div>
                <div>
                  <span className={s.ctLabel}>Current → target</span>
                  <p className={s.insight}>
                    {o.currentText || 'Not recorded yet'} → <b className="text-brand">{o.targetText || 'Name a period and a benchmark'}</b>
                  </p>
                  {o.plan && (
                    <p className="body-xs text-secondary" style={{ margin: '4px 0 0' }}>
                      Approved plan: <b>{o.plan}</b>
                    </p>
                  )}
                </div>
                <div className={s.detailActions}>
                  <span className={s.ctLabel}>Owner · {o.owner}</span>
                  <span className={s.actions}>
                    {canEdit(o, role.key) && (
                      <Button size="sm" icon="edit" onClick={() => setEditing(o)}>
                        Edit
                      </Button>
                    )}
                    <Button size="sm" variant="ai" onClick={() => ask(o)}>
                      Ask Vedhra
                    </Button>
                    {o.journeyTo && (
                      <Button size="sm" to={o.journeyTo}>
                        Journey
                      </Button>
                    )}
                    <Button size="sm" variant="primary" to={`/admin/priorities/${o.id}`}>
                      Analyze
                    </Button>
                  </span>
                </div>
              </div>
            </td>
          </tr>
        )}
      </Fragment>
    );
  };
  const table = (rows: { key: string; title?: string; items: Objective[] }[]) => (
    <Card className={s.tableCard}>
      <div className={s.tableWrap}>
        <table className={`${t.table} ${t.dense} ${s.prioTable}`} aria-label="Objectives">
          <thead>
            <tr>
              <th>Objective</th>
              <th>Owner</th>
              <th className={t.num}>Baseline</th>
              <th className={t.num}>Current</th>
              <th className={t.num}>Target</th>
              <th>Progress</th>
              <th>Deadline</th>
              <th>Status</th>
              <th className={s.rowActionsHead}>
                <span className="visually-hidden">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((g) => (
              <Fragment key={g.key}>
                {g.title && (
                  <tr className={s.groupRow}>
                    <th colSpan={9} scope="colgroup" id={`topic-${g.key}`}>
                      {g.title} <span className={s.groupCount}>{`${g.items.length} objective${g.items.length === 1 ? '' : 's'}`}</span>
                    </th>
                  </tr>
                )}
                {g.items.map(row)}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );

  // The Chairman manages objectives in Strategic Goals: his Priorities page is a view there (deep links keep working)
  if (!embedded && hasModule(role.key, 'chair')) return <Navigate to={CHAIR_PRIORITIES} replace />;
  const addBtn = (
    <Button variant="primary" icon="plus" onClick={() => setAdding(true)} data-testid="button-add-priority">
      Add priority
    </Button>
  );
  return (
    <div className={s.page}>
      {/* Embedded in Strategic Goals: its header carries "Add priority" (opens this dialog with ?add=1) */}
      {!embedded && <PageHeader overline="AY 2026–27" title="Priorities" icon={false} actions={addBtn} />}
      <KpiCards items={kpis} label="Priorities at a glance" className={`${s.kpis4} ${s.kpiCompact}`} />

      <section className={s.stack} aria-label="Objectives">
        <div className={s.filters}>
          <div className={s.filterGroup} role="group" aria-label="Topic">
            <Chip solid selected={topic === 'all'} onClick={() => setTopic('all')}>
              All topics
            </Chip>
            {TOPICS.map((t) => (
              <Chip key={t.id} solid selected={topic === t.id} onClick={() => setTopic(t.id)}>
                {t.title}
              </Chip>
            ))}
          </div>
          <div className={s.filterRight}>
            <div className={s.filterGroup} role="group" aria-label="Health">
              {HEALTH.map((h) => (
                <Chip key={h.v} solid selected={health === h.v} onClick={() => setHealth(h.v)}>
                  {h.l}
                </Chip>
              ))}
            </div>
            <div className={s.toggle} role="group" aria-label="Grouping">
              <button type="button" aria-pressed={byTopic} onClick={() => setByTopic(true)}>
                By topic
              </button>
              <button type="button" aria-pressed={!byTopic} onClick={() => setByTopic(false)}>
                All
              </button>
            </div>
          </div>
        </div>

        {list.length === 0 ? (
          <Card>
            <EmptyState title="No priorities set" hint="Add the objectives you want Vedhra to track against." />
            <div>
              <Button variant="primary" icon="plus" onClick={() => setAdding(true)}>
                Add priority
              </Button>
            </div>
          </Card>
        ) : shown.length === 0 ? (
          <Card>
            <EmptyState title="No objectives match these filters" />
            <div>
              <Button onClick={clear}>Clear filters</Button>
            </div>
          </Card>
        ) : byTopic ? (
          table(groups.map((g) => ({ key: g.id, title: g.title, items: g.items })))
        ) : (
          <>
            <Eyebrow hint={`${shown.length} objective${shown.length === 1 ? '' : 's'}`}>All objectives</Eyebrow>
            {table([{ key: 'all', items: shown }])}
          </>
        )}
      </section>
      <div className={s.footer}>
        <DataSource source="Strategic Goals, Targets and the group’s figures (sample data)" updated={DATA_AS_OF.label} />
      </div>

      <PriorityDialog
        open={adding || !!editing}
        editing={editing}
        role={role.key}
        defaultOwner={`${role.name}, ${role.title.split(' · ')[0]}`}
        onClose={() => {
          setAdding(false);
          setEditing(null);
        }}
        onSubmit={submit}
        onKai={hasModule(role.key, 'chair') ? () => nav('/admin/chair/goals?kai=1') : undefined}
      />
      {toast && <Toast message={toast} tone="success" onClose={() => setToast(null)} />}
    </div>
  );
}
