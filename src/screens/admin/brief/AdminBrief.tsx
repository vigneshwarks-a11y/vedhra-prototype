import { approvesForOthers, hasModule, inFocus, type AdminModule } from '@/screens/admin/roleAccess';
const CHANGE_MODULE: Record<string, AdminModule> = { 'Average attendance': 'academic', 'Question papers approved': 'exams', 'Overdue fees': 'fees', 'Escalated to admin': 'support' };
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/Button';
import { share, useChartTip } from '@/components/ChartTip';
import { Icon } from '@/components/Icon';
import { DotStatus, EmptyState, InfoTip, PageHeader, SelectField, Toast } from '@/components/controls';
import { CHANGES, INDICATORS, INTEL, type RoleKey } from '@/data/admin/brief.sample';
import { useAdminRole, type AdminRole } from '@/screens/admin/adminRole';
import { approveRec, awaitingMe, briefFor, catLabel, fmtN, impactLabel, prefsOf, QUESTION_TYPES, recById, returnRec, roleById, SUPPORT, undoLowered, useBrief, viewFor, decisionFor, type Decision } from './briefStore';
import { RecInlineAction, useBriefActions } from './briefActions';
import { cx, Panel, RecActions, RecSections, RecTags } from './parts';
import { HomeSwitch, KaiHome } from '@/screens/shared/kaiHome/KaiHome';
import { adminHome } from '@/screens/shared/kaiHome/kaiHomeData';
import s from './brief.module.css';

const firstName = (n: string) => n.replace(/^Dr\.\s*/, '').split(' ')[0];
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
  useBrief();
  return <HomeSwitch key={role.key} kai={(open) => <KaiHome model={adminHome(role)} onOpenBrief={open} />} overview={<AdminBriefOverview />} />;
}

function AdminBriefOverview() {
  const { bind, tipEl } = useChartTip();
  const role = useAdminRole();
  const st = useBrief();
  const prefs = prefsOf(st, role.id);
  const [openId, setOpenId] = useState<string | undefined>(undefined);
  const [toast, setToast] = useState<{ message: string; undo?: () => void } | null>(null);
  const ba = useBriefActions(role);

  const list = briefFor(st, role.id).filter((r) => inFocus(role.key, r.rec.category));
  const shown = list.slice(0, 5);
  const effective = openId === undefined ? shown[0]?.rec.id : openId;
  const sup = SUPPORT(role.id);
  const types = QUESTION_TYPES(role.id);
  const max = Math.max(...types.map((t) => t.n));
  const approvals = approvesForOthers(role.key) ? awaitingMe(st, role.id) : [];
  const notice = (message: string, undo?: () => void) => setToast({ message, undo });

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

      {/* 1 · Support summary first */}
      <Panel title="Questions to KAI and the help desk · last 30 days" icon="support" link={{ label: 'Open Support & Request', to: '/admin/requests' }}>
        <div className={s.metrics}>
          <Metric label="Questions raised" value={fmtN(sup.raised)} />
          <Metric label="Answered by KAI" value={fmtN(sup.answered)} meta={`${Math.round((sup.answered / sup.raised) * 100)}%`} />
          <Metric label="Pending with staff" value={fmtN(sup.pending)} />
          <Metric label="Open past SLA" value={fmtN(sup.pastSla)} hot />
          <Metric label="Escalated to admin today" value={fmtN(sup.escalated)} />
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

      {/* 2 · Intelligence at a glance */}
      <div>
        <h2 className="heading-sm" style={{ marginBottom: 8 }}>
          Intelligence at a glance
        </h2>
        {prefs.indicators.length > 0 && (
          <div className={s.pinnedBar}>
            <span className="label-sm text-secondary">My indicators</span>
            {prefs.indicators.map((id) => (
              <span key={id} className={s.pin}>
                <span className="body-sm text-secondary">{INDICATORS.find((i) => i.id === id)?.label ?? id}</span>
                <span className="label-md tabular">{indicatorValue(id, role.id).value}</span>
              </span>
            ))}
          </div>
        )}
        <div className={s.intel}>
          {INTEL[role.id].filter((t) => hasModule(role.key, t.id)).map((t) => (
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

      {/* 3 · What matters today */}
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
      <Panel
        title={
          <>
            What matters today
            <InfoTip label="How this is ranked">Ranked by modelled impact, urgency, KAI confidence and the priority order in Tune my brief. Risk items always show.</InfoTip>
          </>
        }
        icon="idea"
        link={{ label: `See all decisions${list.length > 5 ? ` (${list.length})` : ''}`, to: '/admin/decisions' }}
        flush
      >
        {shown.length === 0 ? (
          <EmptyState
            icon="check"
            title="Nothing needs you right now"
            body="No recommendation passes your thresholds."
            action={
              <Button variant="secondary" to="/admin/settings/brief">
                Tune my brief
              </Button>
            }
          />
        ) : (
          <div className={s.recList}>
            {shown.map((r, i) => {
              const open = effective === r.rec.id;
              const d = decisionFor(st, role.id, r.rec.id);
              return (
                <article key={r.rec.id} className={s.rec}>
                  <button type="button" className={s.recHead} aria-expanded={open} onClick={() => setOpenId(open ? '' : r.rec.id)}>
                    <span className={s.rank}>{i + 1}</span>
                    <span className={s.recMain}>
                      <span className="heading-sm">{r.view.title}</span>
                      <span className="body-sm text-secondary">{r.view.why}</span>
                      <RecTags rec={r.rec} />
                    </span>
                    <span className={s.recSide}>
                      <div>
                        <span className="numeric-md tabular">{impactLabel(r.rec, r.value)}</span>
                        <span className="body-xs text-secondary">Modelled impact</span>
                        <span className="label-sm text-secondary">{r.rec.confidence}% confidence</span>
                      </div>
                      <span className={s.chev}>
                        <Icon name={open ? 'chevron-up' : 'chevron-down'} size={16} />
                      </span>
                    </span>
                  </button>
                  {open && (
                    <div className={s.recBody}>
                      <RecSections rec={r.rec} view={r.view} />
                      <RecInlineAction recId={r.rec.id} role={role} ba={ba} />
                      <RecActions rec={r.rec} role={role} decision={d} view={r.view} onNotice={notice} compact />
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </Panel>

      {/* 4 · Awaiting your approval */}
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

      {/* 5 · What changed */}
      <Panel title="What changed since your last brief" icon="refresh" flush>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr>
                <th>Metric</th>
                <th>Now</th>
                <th>Change</th>
                <th>Note</th>
              </tr>
            </thead>
            <tbody>
              {CHANGES[role.id].filter((c) => hasModule(role.key, CHANGE_MODULE[c.metric] ?? 'brief')).map((c) => (
                <tr key={c.metric} style={{ cursor: 'default' }}>
                  <td className="label-md">{c.metric}</td>
                  <td className="tabular">{c.value}</td>
                  <td>
                    <span className={cx(s.delta, 'label-md', c.good ? s.good : s.bad)}>
                      {c.dir === 'up' ? '▲' : '▼'} {c.delta}
                    </span>
                  </td>
                  <td className={s.muted}>{c.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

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
