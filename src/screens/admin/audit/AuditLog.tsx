import { Fragment, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Checkbox } from '@/components/Checkbox';
import { ActionBar } from '@/screens/admin/kit/ActionBar';
import { RowActions, RowActionPanel, useRowActions } from '@/screens/admin/kit/RowActions';
import { useActionHost } from '@/screens/admin/kit/useActionHost';
import { auditActions } from './auditActions';
import { InfoTip, Input, PageHeader, SelectField } from '@/components/controls';
import { Card, StatStrip } from '@/components/composites';
import { Badge, IconButton, type BadgeTone } from '@/components/primitives';
import t from '@/components/table.module.css';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { useAudit } from '@/screens/admin/approvals/store';
import { useDesk } from '@/screens/admin/serviceDesk/store';
import { useActionAudit } from '@/screens/admin/kit/auditStore';
import s from './AuditLog.module.css';

type Row = { key?: string; at: number; by: string; area: string; action: string; recordId: string; title: string; detail?: string; to?: string };
type Who = 'all' | 'kai' | 'auto' | 'staff';

const D = 24 * 3_600_000;
const PER_PAGE = 25;

const ACTION: Record<string, string> = {
  raised: 'Raised',
  assign: 'Assigned',
  status: 'Status changed',
  email: 'Reply sent',
  approve: 'Approval recorded',
  reject: 'Declined',
  priority: 'Priority changed',
  reply: 'Requester replied',
};
const ACTION_TONE: Record<string, BadgeTone> = {
  Raised: 'info',
  'Reply sent': 'success',
  'Approval recorded': 'success',
  Declined: 'danger',
  Send: 'success',
  Approve: 'success',
  Reject: 'danger',
  Undo: 'warning',
  Forwarded: 'info',
  Delegated: 'info',
  'Mark done': 'info',
  'Auto-closed': 'info',
  'Requester replied': 'warning',
  'Priority changed': 'warning',
};

/** KAI, an automatic rule or intake, or a person. */
const whoOf = (by: string): Exclude<Who, 'all'> => (by === 'KAI' ? 'kai' : /rule|intake/i.test(by) ? 'auto' : 'staff');
const WHO_OPTIONS: { value: Who; label: string }[] = [
  { value: 'all', label: 'Anyone' },
  { value: 'kai', label: 'KAI' },
  { value: 'staff', label: 'Staff' },
  { value: 'auto', label: 'Rules and intake' },
];

const splitRecord = (record: string) => {
  const m = record.match(/^([A-Z]{2,}-\d+)\s*·\s*(.*)$/);
  return m ? { recordId: m[1], title: m[2] } : { recordId: '', title: record };
};
const dayOf = (at: number) => {
  const d = new Date(at);
  const today = new Date();
  const yest = new Date(today.getTime() - D);
  if (d.toDateString() === today.toDateString()) return 'Today';
  if (d.toDateString() === yest.toDateString()) return 'Yesterday';
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
};
const timeOf = (at: number) => new Date(at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

/** Admin · Decisions · Audit log (/admin/audit). Every decision and change in the admin portal, newest first. Read-only. */
export function AuditLog() {
  usePageBreadcrumb('Decisions / Audit log');
  const audit = useAudit();
  const { list } = useDesk();
  const acts = useActionAudit();
  const [q, setQ] = useState('');
  const [area, setArea] = useState('all');
  const [action, setAction] = useState('all');
  const [who, setWho] = useState<Who>('all');
  const [page, setPage] = useState(1);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const host = useActionHost();
  const ctl = useRowActions(host);
  const nav = useNavigate();

  const rows: Row[] = useMemo(
    () =>
      [
        ...acts.map((e) => ({
          at: e.at,
          by: e.who,
          area: 'Actions',
          action: e.action,
          recordId: '',
          title: e.title,
          detail: `${e.text ?? `${e.count} ${e.noun ?? ''}${e.channel ? ` · ${e.channel}` : ''}`.trim()}${e.approval ? ` · sent for approval to ${e.approval}` : ''}`,
        })),
        ...audit.map((e) => ({ at: e.at, by: e.by, area: e.area, action: e.action, detail: e.detail, ...splitRecord(e.record) })),
        ...list.flatMap((tk) =>
          tk.meta.log.map((l) => ({ at: l.at, by: l.by, area: 'Service desk', action: ACTION[l.kind] ?? l.kind, recordId: tk.id, title: tk.c.title, detail: l.text, to: `/admin/requests/${tk.id}` })),
        ),
      ]
        .sort((a, b) => b.at - a.at)
        .map((r, i, all) => {
          const base = `${r.at}|${r.by}|${r.action}|${r.recordId}|${r.title}`;
          return { ...r, key: `${base}|${all.slice(0, i).filter((x) => `${x.at}|${x.by}|${x.action}|${x.recordId}|${x.title}` === base).length}` };
        }),
    [audit, list, acts],
  );

  const stats = useMemo(() => {
    const now = Date.now();
    const today = new Date().toDateString();
    const week = rows.filter((r) => r.at > now - 7 * D);
    return [
      { label: 'Today', value: String(rows.filter((r) => new Date(r.at).toDateString() === today).length), meta: 'entries' },
      { label: 'Last 7 days', value: String(week.length), meta: 'entries' },
      { label: 'By KAI', value: String(week.filter((r) => whoOf(r.by) === 'kai').length), meta: 'last 7 days' },
      { label: 'By staff', value: String(week.filter((r) => whoOf(r.by) === 'staff').length), meta: 'last 7 days' },
    ];
  }, [rows]);

  const areas = useMemo(() => [...new Set([...rows.map((r) => r.area), 'Actions'])].sort(), [rows]);
  const actions = useMemo(() => [...new Set(rows.map((r) => r.action))].sort(), [rows]);

  const term = q.trim().toLowerCase();
  const shown = rows.filter(
    (r) =>
      (area === 'all' || r.area === area) &&
      (action === 'all' || r.action === action) &&
      (who === 'all' || whoOf(r.by) === who) &&
      (!term || [r.by, r.action, r.recordId, r.title, r.detail].join(' ').toLowerCase().includes(term)),
  );
  const pages = Math.max(1, Math.ceil(shown.length / PER_PAGE));
  const current = Math.min(page, pages);
  const slice = shown.slice((current - 1) * PER_PAGE, current * PER_PAGE);
  const ref = (r: Row) => ({ id: r.key!, at: r.at, by: r.by, area: r.area, action: r.action, title: r.recordId ? `${r.recordId} · ${r.title}` : r.title });
  const chosen = shown.filter((r) => picked.has(r.key!));
  const pageAll = slice.length > 0 && slice.every((r) => picked.has(r.key!));
  const pageSome = slice.some((r) => picked.has(r.key!));
  const togglePick = (key: string) =>
    setPicked((c) => {
      const n = new Set(c);
      if (n.has(key)) n.delete(key);
      else n.add(key);
      return n;
    });
  const filtersOn = !!term || area !== 'all' || action !== 'all' || who !== 'all';
  const reset =
    <T,>(set: (v: T) => void) =>
    (v: T) => (set(v), setPage(1));

  return (
    <div className={s.page}>
      <PageHeader
        title={
          <span className={s.titleRow}>
            Audit log
            <InfoTip>Every decision and change made in the admin portal, newest first. Read-only: entries are never edited, but you can follow up on them. Request numbers and SLAs are on Support &amp; Request.</InfoTip>
          </span>
        }
        kaiLine={false}
      />

      <StatStrip stats={stats} label="Audit activity" variant="compact" />

      <ActionBar count={chosen.length} actions={auditActions(chosen.map(ref))} onClear={() => setPicked(new Set())} host={host} />

      <Card aria-label="Activity" className={s.card}>
        <div className={s.toolbar}>
          <div className={s.search}>
            <Input icon="search" aria-label="Search the audit log" placeholder="Search person, record or action" value={q} onChange={(e) => reset(setQ)(e.target.value)} type="search" />
          </div>
          <SelectField<string> label="Area" value={area} onChange={reset(setArea)} active={area !== 'all'} options={[{ value: 'all', label: 'All areas' }, ...areas.map((a) => ({ value: a, label: a }))]} />
          <SelectField<string> label="Action" value={action} onChange={reset(setAction)} active={action !== 'all'} options={[{ value: 'all', label: 'All actions' }, ...actions.map((a) => ({ value: a, label: a }))]} />
          <SelectField<Who> label="Who" value={who} onChange={reset(setWho)} active={who !== 'all'} options={WHO_OPTIONS} />
          {filtersOn && (
            <button
              type="button"
              className={`label-sm text-link ${s.clear}`}
              onClick={() => {
                setQ('');
                setArea('all');
                setAction('all');
                setWho('all');
                setPage(1);
              }}
            >
              Clear
            </button>
          )}
        </div>

        <div className={t.wrap}>
          <table className={`${t.table} ${s.table}`}>
            <colgroup>
              <col className={s.cCb} />
              <col className={s.cTime} />
              <col className={s.cAction} />
              <col />
              <col className={s.cBy} />
              <col className={s.cDetail} />
              <col className={s.cActs} />
            </colgroup>
            <thead>
              <tr>
                <th scope="col">
                  <Checkbox
                    aria-label="Select all on this page"
                    checked={pageAll}
                    indeterminate={!pageAll && pageSome}
                    onChange={() =>
                      setPicked((c) => {
                        const n = new Set(c);
                        slice.forEach((r) => (pageAll ? n.delete(r.key!) : n.add(r.key!)));
                        return n;
                      })
                    }
                  />
                </th>
                <th scope="col">Time</th>
                <th scope="col">Action</th>
                <th scope="col">Record</th>
                <th scope="col">By</th>
                <th scope="col">Detail</th>
                <th scope="col">
                  <span className="visually-hidden">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {slice.map((r, i) => {
                const day = dayOf(r.at);
                const newDay = i === 0 || dayOf(slice[i - 1].at) !== day;
                return (
                  <Fragment key={r.key}>
                    {newDay && (
                      <tr className={s.dayRow}>
                        <th scope="rowgroup" colSpan={7} className="caption-overline text-tertiary">
                          {day}
                        </th>
                      </tr>
                    )}
                    <tr>
                      <td>
                        <Checkbox aria-label={`Select entry ${r.recordId || r.title}`} checked={picked.has(r.key!)} onChange={() => togglePick(r.key!)} />
                      </td>
                      <td className="body-sm text-secondary tabular">{timeOf(r.at)}</td>
                      <td>
                        <Badge tone={ACTION_TONE[r.action] ?? 'neutral'}>{r.action}</Badge>
                      </td>
                      <td>
                        <span className={s.record}>
                          {r.recordId &&
                            (r.to ? (
                              <Link to={r.to} className={`label-sm text-link ${s.id}`}>
                                {r.recordId}
                              </Link>
                            ) : (
                              <span className={`label-sm text-secondary ${s.id}`}>{r.recordId}</span>
                            ))}
                          <span className={`body-sm text-primary ${s.ell}`} title={r.title}>
                            {r.title}
                          </span>
                        </span>
                      </td>
                      <td>
                        <span className={s.by}>
                          <span className={`body-sm text-primary ${s.ell}`} title={r.by}>
                            {r.by}
                          </span>
                          <span className={`body-xs text-tertiary ${s.ell}`}>{r.area}</span>
                        </span>
                      </td>
                      <td className="body-sm text-secondary">
                        <span className={s.detail} title={r.detail}>
                          {r.detail ?? '—'}
                        </span>
                      </td>
                      <td>
                        <RowActions
                          rowId={r.key!}
                          label={`entry ${r.recordId || r.title}`}
                          ctl={ctl}
                          onView={r.to ? () => nav(r.to!) : undefined}
                          actions={auditActions([ref(r)])}
                          up={i > slice.length - 3 && slice.length > 4}
                        />
                      </td>
                    </tr>
                    <RowActionPanel rowId={r.key!} colSpan={7} ctl={ctl} />
                  </Fragment>
                );
              })}
              {!shown.length && (
                <tr>
                  <td colSpan={7} className={`body-sm text-secondary ${s.empty}`}>
                    No entries match.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className={s.pagination}>
          <span className="body-sm text-secondary tabular">{shown.length ? `${(current - 1) * PER_PAGE + 1}–${Math.min(current * PER_PAGE, shown.length)} of ${shown.length}` : '0 entries'}</span>
          <span className={s.pager}>
            <IconButton icon="chevron-left" iconSize={16} appearance="secondary" aria-label="Previous page" disabled={current <= 1} onClick={() => setPage(current - 1)} />
            <span className="body-sm text-secondary tabular">
              {current}/{pages}
            </span>
            <IconButton icon="chevron-right" iconSize={16} appearance="secondary" aria-label="Next page" disabled={current >= pages} onClick={() => setPage(current + 1)} />
          </span>
        </div>
      </Card>
      {host.toast}
    </div>
  );
}
