import { approvesForOthers, hasModule, inFocus, type AdminModule } from '@/screens/admin/roleAccess';
const CHANGE_MODULE: Record<string, AdminModule> = { 'Average attendance': 'academic', 'Question papers approved': 'exams', 'Overdue fees': 'fees', 'Escalated to admin': 'support' };
import { PlacementHome } from '@/screens/admin/roles/PlacementPages';
import { ResearchHome } from '@/screens/admin/roles/ResearchPages';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { share, useChartTip } from '@/components/ChartTip';
import { Icon } from '@/components/Icon';
import { DotStatus, PageHeader, SelectField, Toast } from '@/components/controls';
import { CHANGES, INDICATORS, INTEL, type RoleKey } from '@/data/admin/brief.sample';
import { useAdminRole, type AdminRole } from '@/screens/admin/adminRole';
import { approveRec, awaitingMe, briefFor, catLabel, fmtN, impactLabel, prefsOf, QUESTION_TYPES, recById, returnRec, roleById, SUPPORT, undoLowered, useBrief, viewFor, type Decision } from './briefStore';
import { useBriefActions } from './briefActions';
import { cx, Panel } from './parts';
import { HomeSwitch, KaiHome } from '@/screens/shared/kaiHome/KaiHome';
import { adminHome } from '@/screens/shared/kaiHome/kaiHomeData';
import { BriefHero, HeroAside, HeroTile, type BriefTask } from '@/components/kai/BriefHero';
import type { IconName } from '@/components/Icon';
import type { Category } from '@/data/admin/brief.sample';
import s from './brief.module.css';

type Tile = (typeof INTEL)['admin'][number] | { id: string; label: string; status: 'On track' | 'Watch' | 'At risk'; a: { label: string; value: string }; b: { label: string; value: string }; to: string; icon: IconName };
/** Admissions Head and CIO have no academic, exam or fee tile: their own area shows instead. */
const EXTRA_TILES: Partial<Record<string, Tile[]>> = {
  admissions: [{ id: 'admissions', label: 'Admissions', status: 'Watch', a: { label: 'Seats filled for 2027', value: '70%' }, b: { label: 'Leads with first contact overdue', value: '2' }, to: '/admin/intel/admissions', icon: 'student' }],
  cio: [{ id: 'systems', label: 'Systems and Access', status: 'At risk', a: { label: 'Systems connected', value: '6 · 1 failing' }, b: { label: 'Data checks failing', value: '3' }, to: '/admin/systems', icon: 'shield' }],
};
/** Admissions Head and CIO get no KAI decisions yet: their own work items fill the card. */
const ROLE_TASKS: Partial<Record<string, BriefTask[]>> = {
  admissions: [
    { title: '2 new leads are waiting for their first call', icon: 'phone', action: { label: 'Open leads', to: '/admin/intel/admissions' } },
    { title: 'M.Sc Data Science is behind last year on seats filled', icon: 'student', action: { label: 'See seats', to: '/admin/intel/admissions' } },
    { title: 'Applications waiting for documents to be checked', icon: 'file', action: { label: 'Clear with KAI', to: '/admin/intel/admissions' } },
  ],
  cio: [
    { title: 'Payment gateway sync failed twice this morning', icon: 'alert', action: { label: 'Fix the sync', to: '/admin/systems' } },
    { title: '3 data checks are failing and block the NIRF upload', icon: 'shield', action: { label: 'See data checks', to: '/admin/systems' } },
    { title: '3 access requests are waiting for you', icon: 'user', action: { label: 'Review requests', to: '/admin/systems' } },
  ],
};
const IND_MODULE: Record<string, AdminModule> = { raised: 'support', answered: 'support', pending: 'support', pastSla: 'support', escalated: 'support', attendance: 'academic', attention: 'academic', papers: 'exams', overdue: 'fees', collection: 'fees' };
const CAT_ICON: Partial<Record<Category, IconName>> = { student: 'attendance', fees: 'wallet', exams: 'exam', support: 'support', rankings: 'trophy', faculty: 'user', risk: 'alert' };

const firstName = (n: string) => n.replace(/^(Dr|Prof|Mr|Ms|Mrs)\.\s*/, '').split(' ')[0];
const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
};
const today = () => new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const TONE = { 'On track': 'success', Watch: 'warning', 'At risk': 'danger' } as const;

function indicatorValue(id: string, role: RoleKey): { value: string; hot?: boolean } {
  const sup = SUPPORT(role);
  const [ac, ex, fe] = INTEL[role];
  switch (id) {
    case 'raised':
      return { value: fmtN(sup.raised) };
    case 'answered':
      return { value: fmtN(sup.answered) };
    case 'pending':
      return { value: fmtN(sup.pending) };
    case 'pastSla':
      return { value: fmtN(sup.pastSla), hot: true };
    case 'escalated':
      return { value: fmtN(sup.escalated) };
    case 'attendance':
      return { value: ac.a.value };
    case 'attention':
      return { value: ac.b.value };
    case 'papers':
      return { value: ex.a.value };
    case 'overdue':
      return { value: fe.a.value };
    default:
      return { value: fe.b.value };
  }
}

function ApprovalRow({ d, role, onNotice }: { d: Decision; role: AdminRole; onNotice: (m: string) => void }) {
  const rec = recById(d.recId)!;
  const view = viewFor(rec, d.owner)!;
  const [returning, setReturning] = useState(false);
  const [why, setWhy] = useState('Needs a smaller scope');
  const sender = roleById(d.owner);
  return (
    <tr>
      <td>
        <Link to={`/admin/decisions/${rec.id}`} className={s.titleCell}>
          {view.title}
        </Link>
        <p className="body-xs text-secondary">
          From {sender.name}, {sender.level}
        </p>
      </td>
      <td className={s.nowrap}>{impactLabel(rec, view.impactBase)}</td>
      <td>
        {returning ? (
          <div className={s.row}>
            <SelectField
              size="sm"
              label="Reason"
              value={why}
              onChange={setWhy}
              options={['Needs a smaller scope', 'Numbers need checking', 'Budget not available', 'Discuss first'].map((r) => ({ value: r, label: r }))}
            />
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                returnRec(role, d, why);
                onNotice('Returned for revision');
              }}
            >
              Return
            </Button>
          </div>
        ) : (
          <div className={s.row}>
            <Button
              size="sm"
              variant="secondary"
              icon="check"
              onClick={() => {
                approveRec(role, d);
                onNotice('Approved');
              }}
            >
              Approve
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setReturning(true)}>
              Return for revision
            </Button>
          </div>
        )}
      </td>
    </tr>
  );
}

export function AdminBrief() {
  const role = useAdminRole();
  const navigate = useNavigate();
  useBrief();
  // Chairman (Garima, 18 Dec 2026): Home is KAI home only; his cockpit is its own menu item, so no second view here
  // Roles added for the overall user flow have their own Home
  if (role.key === 'placement') return <PlacementHome />;
  if (role.key === 'research') return <ResearchHome />;
  if (hasModule(role.key, 'chair')) return <KaiHome key={role.key} model={adminHome(role)} onOpenBrief={() => navigate('/admin/chair/cockpit')} />;
  return <HomeSwitch key={role.key} kai={(open) => <KaiHome model={adminHome(role)} onOpenBrief={open} />} overview={<AdminBriefOverview />} />;
}

function AdminBriefOverview() {
  const { bind, tipEl } = useChartTip();
  const role = useAdminRole();
  const st = useBrief();
  const prefs = prefsOf(st, role.id);
  const [toast, setToast] = useState<{ message: string; undo?: () => void } | null>(null);
  const ba = useBriefActions(role);

  const list = briefFor(st, role.id).filter((r) => inFocus(role.key, r.rec.category));
  const shown = list.slice(0, 5);
  const sup = SUPPORT(role.id);
  const types = QUESTION_TYPES(role.id);
  const max = Math.max(...types.map((t) => t.n));
  const approvals = approvesForOthers(role.key) ? awaitingMe(st, role.id) : [];
  const notice = (message: string, undo?: () => void) => setToast({ message, undo });
  const top = shown.slice(0, 3);
  const indicators = prefs.indicators.filter((id) => hasModule(role.key, IND_MODULE[id] ?? 'brief'));
  const tiles = [...INTEL[role.id].filter((t) => hasModule(role.key, t.id)), ...(EXTRA_TILES[role.key] ?? [])];
  const changes = CHANGES[role.id].filter((c) => hasModule(role.key, CHANGE_MODULE[c.metric] ?? 'brief'));

  return (
    <div className={s.page}>
      <PageHeader
        title={`${greeting()}, ${firstName(role.name)}`}
        subtitle={`${today()} · ${role.scopeShort}`}
        kaiLine={false}
        actions={
          <Button variant="secondary" to="/admin/settings/brief" icon="settings">
            Tune my brief
          </Button>
        }
      />

      {/* 1 · What matters today: the summary in the blue card, with what changed since the last brief on the right */}
      {prefs.lowered.map((c) => (
        <div key={c} className={s.banner}>
          <span className={s.bannerText}>
            <span className={cx(s.tile, s.tileAi)}>
              <Icon name="sparkles" size={16} />
            </span>
            <span className="body-md">KAI lowered {catLabel(c)} for you after two dismissals.</span>
          </span>
          <Button size="sm" variant="secondary" onClick={() => undoLowered(role.id, c)}>
            Undo
          </Button>
        </div>
      ))}
      <BriefHero
        label="What matters today"
        text={(() => { const n = top.length || (ROLE_TASKS[role.key] ?? []).length; return n ? `${n === 1 ? 'One thing needs' : `${n} things need`} you today` : 'Nothing needs you right now'; })()}
        source="Ranked by modelled impact, urgency, KAI confidence and the priority order in Tune my brief. Updated 08:00."
        actions={list.length ? [{ label: `See all decisions (${list.length})`, to: '/admin/decisions' }] : []}
        tasks={top.length ? top.map((r) => ({ title: r.view.title, icon: CAT_ICON[r.rec.category] ?? 'idea', action: { label: `Review · ${impactLabel(r.rec, r.value)}`, to: `/admin/decisions/${r.rec.id}` } })) : (ROLE_TASKS[role.key] ?? [])}
        aside={
          changes.length > 0 ? (
            <HeroAside>
              {changes.slice(0, 3).map((c) => (
                <HeroTile key={c.metric} icon={c.dir === 'up' ? 'trend-up' : 'trend-down'} label={c.metric === 'Escalated to admin' ? 'Sent up to admin' : c.metric} title={c.value} meta={`${c.dir === 'up' ? '▲' : '▼'} ${c.delta} since last brief`} />
              ))}
            </HeroAside>
          ) : undefined
        }
      />

      {/* 2 · Intelligence, highlighted */}
      {tiles.length > 0 && (
      <div>
        <h2 className="heading-sm" style={{ marginBottom: 8 }}>
          Intelligence at a glance
        </h2>
        {indicators.length > 0 && (
          <div className={s.pinnedBar}>
            <span className="label-sm text-secondary">My indicators</span>
            {indicators.map((id) => (
              <span key={id} className={s.pin}>
                <span className="body-sm text-secondary">{INDICATORS.find((i) => i.id === id)?.label ?? id}</span>
                <span className="label-md tabular">{indicatorValue(id, role.id).value}</span>
              </span>
            ))}
          </div>
        )}
        <div className={s.intel}>
          {tiles.map((t) => (
            <Link key={t.id} to={t.to} className={s.intelTile}>
              <div className={s.intelHead}>
                <span className={cx(s.tile, t.status === 'At risk' ? s.tileDanger : t.status === 'Watch' ? s.tileWarn : s.tileOk)}>
                  <Icon name={t.icon} size={16} />
                </span>
                <span className={cx('heading-sm', s.grow)}>{t.label}</span>
                <DotStatus tone={TONE[t.status]}>{t.status}</DotStatus>
              </div>
              <div className={s.intelNums}>
                <div className={s.num}>
                  <span className="numeric-md tabular">{t.a.value}</span>
                  <span className="body-xs text-secondary">{t.a.label}</span>
                </div>
                <div className={s.num}>
                  <span className="numeric-md tabular">{t.b.value}</span>
                  <span className="body-xs text-secondary">{t.b.label}</span>
                </div>
              </div>
              <span className={cx('label-sm', s.link)}>
                Open
                <Icon name="arrow-right" size={14} />
              </span>
            </Link>
          ))}
        </div>
      </div>
      )}

      {/* 3 · Awaiting your approval */}
      {approvals.length > 0 && (
        <Panel title="Awaiting your approval" icon="shield" flush>
          <div className={s.tableWrap}>
            <table className={s.table} style={{ cursor: 'default' }}>
              <thead>
                <tr>
                  <th>Decision</th>
                  <th>Impact</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {approvals.map((d) => (
                  <ApprovalRow key={`${d.owner}:${d.recId}`} d={d} role={role} onNotice={notice} />
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      {/* 4 · Questions to KAI and the help desk */}
      {hasModule(role.key, 'support') && (
      <Panel title="Questions to KAI and the help desk · last 30 days" icon="support" link={{ label: 'Open Support & Request', to: '/admin/requests' }}>
        <div className={s.metrics}>
          <Metric label="Questions raised" value={fmtN(sup.raised)} />
          <Metric label="Answered by KAI" value={fmtN(sup.answered)} meta={`${Math.round((sup.answered / sup.raised) * 100)}%`} />
          <Metric label="Waiting for staff" value={fmtN(sup.pending)} />
          <Metric label="Late replies" value={fmtN(sup.pastSla)} hot />
          <Metric label="Sent up to admin today" value={fmtN(sup.escalated)} />
        </div>
        <div>
          <p className={cx('label-sm', s.sectionLabel)} style={{ marginBottom: 8 }}>
            Question types
          </p>
          <div className={s.bars}>
            {tipEl}
            {types.map((t) => (
              <div
                key={t.label}
                className={s.barRow}
                {...bind(t.label, {
                  title: t.label,
                  rows: [
                    { label: 'Questions', value: fmtN(t.n), color: 'var(--brand-600, #173b9b)' },
                    {
                      label: 'Share',
                      value: share(
                        t.n,
                        types.reduce((a, x) => a + x.n, 0),
                      ),
                    },
                  ],
                })}
              >
                <span className="body-sm">{t.label}</span>
                <span className={s.barTrack}>
                  <span className={s.barFill} style={{ width: `${(t.n / max) * 100}%`, display: 'block' }} />
                </span>
                <span className={cx('body-sm tabular', s.right)}>{fmtN(t.n)}</span>
              </div>
            ))}
          </div>
        </div>
      </Panel>
      )}

      {ba.toastEl}
      {toast && (
        <Toast
          message={toast.message}
          tone="success"
          action={
            toast.undo
              ? {
                  label: 'Undo',
                  onClick: () => {
                    toast.undo?.();
                    setToast(null);
                  },
                }
              : undefined
          }
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
}

function Metric({ label, value, meta, hot }: { label: string; value: string; meta?: string; hot?: boolean }) {
  return (
    <div className={cx(s.metric, hot && s.metricHot)}>
      <span className="body-xs text-secondary">{label}</span>
      <span className="numeric-lg tabular">
        {value}
        {meta && <span className="label-md text-secondary"> {meta}</span>}
      </span>
    </div>
  );
}
