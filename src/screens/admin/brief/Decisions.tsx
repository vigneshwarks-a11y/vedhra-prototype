import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Icon, type IconName } from '@/components/Icon';
import { BackLink, EmptyState, InfoTip, PageHeader, Tabs, Toast } from '@/components/controls';
import { Badge } from '@/components/primitives';
import { type Rec } from '@/data/admin/brief.sample';
import { useAdminRole } from '@/screens/admin/adminRole';
import {
  decisionFor,
  defaultParams,
  describeParams,
  impactLabel,
  impactValue,
  paramsChanged,
  rankedFor,
  recById,
  roleById,
  STATUS_LABEL,
  STATUS_TONE,
  timeAgo,
  useBrief,
  viewForDecision,
  type DStatus,
} from './briefStore';
import { cx, Compare, ModifyEditor, Panel, RecActions, RecSections, RecTags } from './parts';
import s from './brief.module.css';

type Row = { rec: Rec; title: string; impact: string; status: DStatus; sentTo?: string; at?: number; mine: boolean };
const GROUPS: { id: string; label: string; icon: IconName; match: (r: Row) => boolean }[] = [
  { id: 'open', label: 'Needs a decision', icon: 'idea', match: (r) => r.status === 'open' || r.status === 'returned' },
  { id: 'pending', label: 'Awaiting approval', icon: 'clock', match: (r) => r.status === 'pending' },
  { id: 'done', label: 'Accepted and approved', icon: 'check', match: (r) => r.status === 'accepted' || r.status === 'approved' },
  { id: 'deferred', label: 'Deferred', icon: 'calendar', match: (r) => r.status === 'deferred' },
  { id: 'dismissed', label: 'Dismissed', icon: 'close', match: (r) => r.status === 'dismissed' },
];
const ACTION_ICON: Record<string, IconName> = {
  Accepted: 'check',
  Approved: 'check',
  'Sent for approval': 'send',
  Modified: 'edit',
  Deferred: 'calendar',
  Dismissed: 'close',
  'Returned for revision': 'refresh',
  Reopened: 'refresh',
};

export function Decisions() {
  const { recId } = useParams();
  return recId ? <DecisionRecord recId={recId} /> : <Register />;
}

/** Every decision for this role, as the Decisions tab of Tasks (Garima, 18 Dec: decisions live inside Tasks). */
export function DecisionsInTasks() {
  return <Register embedded from={{ to: '/admin/assigned?tab=decisions', label: 'Tasks' }} />;
}

/** Decisions for one or more areas, shown as a tab inside an intelligence or support page. */
export function DecisionsPanel({ areas, from }: { areas: string[]; from: { to: string; label: string } }) {
  return <Register areas={areas} from={from} />;
}

function Register({ areas, from, embedded }: { areas?: string[]; from?: { to: string; label: string }; embedded?: boolean } = {}) {
  const role = useAdminRole();
  const st = useBrief();
  const nav = useNavigate();
  const inArea = (a: string) => !areas || areas.includes(a);
  const open = (id: string) => nav(`/admin/decisions/${id}`, { state: from ? { back: from } : undefined });

  const rows: Row[] = [];
  for (const r of rankedFor(st, role.id)) {
    if (!inArea(r.rec.area)) continue;
    const d = st.decisions[`${role.id}:${r.rec.id}`];
    rows.push({
      rec: r.rec,
      title: r.view.title,
      impact: impactLabel(r.rec, impactValue(r.rec, r.view, d?.params ?? defaultParams(r.rec))),
      status: d?.status ?? 'open',
      sentTo: d?.sentTo ? roleById(d.sentTo).title.split(',')[0].split('·')[0].trim() : undefined,
      at: d?.at,
      mine: true,
    });
  }
  for (const d of Object.values(st.decisions)) {
    if (d.status === 'pending' && d.sentTo === role.id) {
      const rec = recById(d.recId)!;
      if (!inArea(rec.area)) continue;
      const v = rec.views[d.owner]!;
      rows.push({ rec, title: v.title, impact: impactLabel(rec, impactValue(rec, v, d.params ?? defaultParams(rec))), status: 'pending', sentTo: 'You', at: d.at, mine: false });
    }
  }
  const history = st.history.filter((h) => inArea(recById(h.recId)?.area ?? ''));

  return (
    <div className={cx(!areas && !embedded && s.page, (areas || embedded) && s.embedded)}>
      {!areas && !embedded && (
        <PageHeader
          title="Decisions"
          subtitle={
            <>
              {role.level} · {role.scopeShort}
            </>
          }
          kaiLine={false}
        />
      )}
      {/* In Tasks, what waits for this person's approval comes first */}
      {(embedded ? [...GROUPS.filter((g) => g.id === 'pending'), ...GROUPS.filter((g) => g.id !== 'pending')] : GROUPS).map((g) => {
        const items = rows.filter(g.match);
        if ((areas || embedded) && items.length === 0 && g.id !== 'open') return null;
        return (
          <Panel
            key={g.id}
            icon={g.icon}
            flush
            title={
              <>
                {g.label} <Badge>{String(items.length)}</Badge>
              </>
            }
          >
            {items.length === 0 ? (
              <p className={cx('body-sm', s.none)}>Nothing here</p>
            ) : (
              <div className={s.tableWrap}>
                <table className={s.table}>
                  <thead>
                    <tr>
                      <th>Decision</th>
                      <th>Area</th>
                      <th>Impact</th>
                      <th>Status</th>
                      <th>Last change</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((r) => (
                      <tr key={r.rec.id + r.mine} onClick={() => open(r.rec.id)}>
                        <td>
                          <Link to={`/admin/decisions/${r.rec.id}`} state={from ? { back: from } : undefined} className={s.titleCell} onClick={(e) => e.stopPropagation()}>
                            {r.title}
                          </Link>
                        </td>
                        <td className={s.nowrap}>{r.rec.area}</td>
                        <td className={cx('tabular', s.nowrap)}>{r.impact}</td>
                        <td className={s.nowrap}>
                          <Badge tone={STATUS_TONE[r.status]}>{r.status === 'pending' ? (r.mine ? `Sent to ${r.sentTo}` : 'Needs your approval') : STATUS_LABEL[r.status]}</Badge>
                        </td>
                        <td className={cx(s.muted, s.nowrap)}>{r.at ? timeAgo(r.at) : 'No change yet'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        );
      })}

      <Panel
        title={
          <>
            Decision history
            <InfoTip label="About history">Everything done in this session, with who and why.</InfoTip>
          </>
        }
        icon="clock"
        flush
      >
        {history.length === 0 ? (
          <EmptyState icon="clock" title="No decisions yet" />
        ) : (
          <div className={s.timeline}>
            {history.map((h) => (
              <div key={h.id} className={s.tl}>
                <span className={cx(s.tile, h.action === 'Dismissed' || h.action.startsWith('Returned') ? s.tileWarn : h.action === 'Accepted' || h.action === 'Approved' ? s.tileOk : undefined)}>
                  <Icon name={ACTION_ICON[h.action] ?? 'check'} size={14} />
                </span>
                <div>
                  <p className="label-md">
                    {h.action} ·{' '}
                    <Link to={`/admin/decisions/${h.recId}`} className={s.titleCell}>
                      {h.title}
                    </Link>
                  </p>
                  <p className="body-sm text-secondary">
                    {h.who}
                    {h.reason ? ` · ${h.reason}` : ''}
                  </p>
                </div>
                <span className="body-xs text-tertiary nowrap">{timeAgo(h.at)}</span>
              </div>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}

type Tab = 'rec' | 'adjust' | 'decide' | 'history';

function DecisionRecord({ recId }: { recId: string }) {
  const back = (useLocation().state as { back?: { to: string; label: string } } | null)?.back ?? { to: '/admin/assigned?tab=decisions', label: 'Tasks' };
  const role = useAdminRole();
  const st = useBrief();
  const [tab, setTab] = useState<Tab>('rec');
  const [toast, setToast] = useState<string | null>(null);
  const rec = recById(recId);
  const d = rec ? decisionFor(st, role.id, recId) : undefined;
  const rv = rec ? viewForDecision(rec, role.id, d) : undefined;

  if (!rec || !rv) {
    return (
      <div className={s.page}>
        <BackLink to={back.to}>{back.label}</BackLink>
        <EmptyState icon="info" title="This decision is not in your scope" />
      </div>
    );
  }
  const { view } = rv;
  const status: DStatus = d?.status ?? 'open';
  const params = d?.params ?? defaultParams(rec);
  const recommended = impactValue(rec, view, defaultParams(rec));
  const yours = impactValue(rec, view, params);
  const edited = paramsChanged(rec, params);
  const final = d?.finalParams;
  const hist = st.history.filter((h) => h.recId === recId);
  const mine = !d || d.owner === role.id;

  return (
    <div className={s.page}>
      <BackLink to={back.to}>{back.label}</BackLink>
      <PageHeader title={view.title} subtitle={<RecTags rec={rec} />} kaiLine={false} actions={<Badge tone={STATUS_TONE[status]}>{STATUS_LABEL[status]}</Badge>} />
      <Tabs<Tab>
        label="Decision record"
        value={tab}
        onChange={setTab}
        items={[
          { id: 'rec', label: 'Recommendation' },
          { id: 'adjust', label: 'Adjust' },
          { id: 'decide', label: 'Decide' },
          { id: 'history', label: 'History', count: hist.length },
        ]}
      />

      {tab === 'rec' && (
        <Panel title="Recommendation" icon="sparkles">
          <RecSections rec={rec} view={view} />
        </Panel>
      )}

      {tab === 'adjust' && (
        <Panel title="Adjust" icon="edit">
          {mine && (status === 'open' || status === 'returned') ? (
            <>
              <ModifyEditor rec={rec} view={view} role={role.id} decision={d} />
              {edited && <Compare rec={rec} view={view} params={params} />}
            </>
          ) : (
            <p className="body-sm text-secondary">This decision can no longer be adjusted.</p>
          )}
        </Panel>
      )}

      {tab === 'decide' && (
        <>
          <div className={s.cols3}>
            <div className={s.col}>
              <div className={s.colHead}>
                <span className="heading-sm">As recommended</span>
                <Icon name="sparkles" size={16} />
              </div>
              <span className="numeric-md tabular">{impactLabel(rec, recommended)}</span>
              <div className={s.kv}>
                {describeParams(rec, defaultParams(rec))
                  .split(' · ')
                  .map((l) => (
                    <span key={l} className="body-sm text-secondary">
                      {l}
                    </span>
                  ))}
              </div>
              <p className="body-sm">{view.recommends}</p>
            </div>
            <div className={s.col}>
              <div className={s.colHead}>
                <span className="heading-sm">Your version</span>
                {edited && <Badge tone="info">Changed</Badge>}
              </div>
              <span className="numeric-md tabular">{impactLabel(rec, yours)}</span>
              <div className={s.kv}>
                {edited ? (
                  describeParams(rec, params)
                    .split(' · ')
                    .map((l) => (
                      <span key={l} className="body-sm text-secondary">
                        {l}
                      </span>
                    ))
                ) : (
                  <span className="body-sm text-secondary">No changes</span>
                )}
              </div>
            </div>
            <div className={s.col}>
              <div className={s.colHead}>
                <span className="heading-sm">Final approved</span>
                {(status === 'accepted' || status === 'approved') && <Badge tone="success">{STATUS_LABEL[status]}</Badge>}
              </div>
              {final ? (
                <>
                  <span className="numeric-md tabular">{impactLabel(rec, impactValue(rec, view, final))}</span>
                  <div className={s.kv}>
                    {describeParams(rec, final)
                      .split(' · ')
                      .map((l) => (
                        <span key={l} className="body-sm text-secondary">
                          {l}
                        </span>
                      ))}
                    {d?.approvedBy && <span className="body-xs text-tertiary">Approved by {d.approvedBy}</span>}
                  </div>
                </>
              ) : (
                <p className="body-sm text-tertiary">Not decided yet</p>
              )}
            </div>
          </div>
          <Panel title="Decide" icon="check">
            <RecActions rec={rec} role={role} decision={d} view={view} onNotice={setToast} />
          </Panel>
        </>
      )}

      {tab === 'history' && (
        <Panel title="History" icon="clock" flush>
          {hist.length === 0 ? (
            <p className={cx('body-sm', s.none)}>No changes yet</p>
          ) : (
            <div className={s.timeline}>
              {hist.map((h) => (
                <div key={h.id} className={s.tl}>
                  <span className={s.tile}>
                    <Icon name={ACTION_ICON[h.action] ?? 'check'} size={14} />
                  </span>
                  <div>
                    <p className="label-md">{h.action}</p>
                    <p className="body-sm text-secondary">
                      {h.who}
                      {h.reason ? ` · ${h.reason}` : ''}
                    </p>
                  </div>
                  <span className="body-xs text-tertiary">{timeAgo(h.at)}</span>
                </div>
              ))}
            </div>
          )}
        </Panel>
      )}
      {toast && <Toast message={toast} tone="success" onClose={() => setToast(null)} />}
    </div>
  );
}
