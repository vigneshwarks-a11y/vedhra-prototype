import { Pager, usePaged } from '@/components/Pager';
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Overview } from './Overview';
import { DecisionsPanel } from '@/screens/admin/brief/Decisions';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Input, PageHeader, SelectField, Tabs, Toast } from '@/components/controls';
import { ADMIN_TEAMS, PRIORITIES, type Priority } from '@/data/admin/serviceDesk.sample';
import { assign, isMine, markViewed, needsAttention, ownerName, setPriority, sla, useDesk, ME, type Ticket } from './store';
import { Badge } from '@/components/primitives';
import { Owner, Prio, Sla, StatusBadge, cx, displayStatus } from './parts';
import { TicketDetail } from './TicketDetail';
import s from './serviceDesk.module.css';

type Tab = 'open' | 'overdue' | 'unassigned' | 'mine' | 'closed';
type Kpi = null | 'attention' | 'risk' | 'unassigned' | 'done';
type Sort = 'new' | 'old' | 'prio' | 'sla';
type Filters = {
  tab: Tab;
  kpi: Kpi;
  q: string;
  portal: 'all' | 'faculty' | 'student';
  channel: 'all' | 'kai' | 'email' | 'chat';
  sort: Sort;
  team: string[];
  prio: string[];
  sla: string[];
  reply: string[];
};
const DEFAULTS: Filters = { tab: 'open', kpi: null, q: '', portal: 'all', channel: 'all', sort: 'sla', team: [], prio: [], sla: [], reply: [] };
/** Filters survive moving between the table and a request (and back) */
let saved: Filters = DEFAULTS;

const PR: Record<Priority, number> = { Urgent: 0, High: 1, Medium: 2, Low: 3 };
const TABS: Tab[] = ['open', 'overdue', 'unassigned', 'mine', 'closed'];
const inTab = (t: Ticket, tab: Tab) =>
  tab === 'closed' ? !t.open : !t.open ? false : tab === 'mine' ? isMine(t) : tab === 'unassigned' ? !t.meta.owner : tab === 'overdue' ? ['risk', 'overdue'].includes(sla(t).k) : true;
const replyBucket = (o: { kind: string; change?: number }) => (o.kind === 'manual' ? 'manual' : o.change ? 'edited' : 'asis');
const SLA_LABEL: Record<string, string> = { risk: 'At risk or overdue', ok: 'On track', paused: 'Paused' };
const REPLY_LABEL: Record<string, string> = { asis: 'KAI draft sent as is', edited: 'KAI draft edited', manual: 'Written by staff' };

function applyFilters(list: Ticket[], f: Filters) {
  const q = f.q.trim().toLowerCase();
  let l = list.filter((t) => (f.kpi === 'done' ? !t.open : f.kpi ? t.open : inTab(t, f.tab)));
  if (f.kpi === 'attention') l = l.filter(needsAttention);
  if (f.kpi === 'risk') l = l.filter((t) => ['risk', 'overdue'].includes(sla(t).k));
  if (f.kpi === 'unassigned') l = l.filter((t) => !t.meta.owner);
  if (f.portal !== 'all') l = l.filter((t) => t.portal === f.portal);
  if (f.channel !== 'all') l = l.filter((t) => t.c.channel === f.channel);
  if (q) l = l.filter((t) => [t.id, t.c.title, t.c.topic, t.typeLabel, t.req.name, t.req.role, t.team.name, ownerName(t), t.c.course].join(' ').toLowerCase().includes(q));
  if (f.team.length) l = l.filter((t) => f.team.includes(t.teamId));
  if (f.prio.length) l = l.filter((t) => f.prio.includes(t.meta.priority));
  if (f.sla.length) l = l.filter((t) => f.sla.some((k) => (k === 'risk' ? ['risk', 'overdue'].includes(sla(t).k) : sla(t).k === k)));
  if (f.reply.length) l = l.filter((t) => t.meta.origins.some((o) => f.reply.includes(replyBucket(o))));
  const slaKey = (t: Ticket) => (!t.open ? 9e15 : sla(t).k === 'paused' ? 8e15 : (t.due ?? 7e15));
  const cmp: Record<Sort, (a: Ticket, b: Ticket) => number> = {
    new: (a, b) => b.meta.createdAt - a.meta.createdAt,
    old: (a, b) => a.meta.createdAt - b.meta.createdAt,
    prio: (a, b) => PR[a.meta.priority] - PR[b.meta.priority] || slaKey(a) - slaKey(b),
    sla: (a, b) => slaKey(a) - slaKey(b) || PR[a.meta.priority] - PR[b.meta.priority],
  };
  return [...l].sort(cmp[f.sort]);
}

/**
 * Admin · Request center. Every request KAI couldn’t resolve in the Faculty and Student portals, in one queue.
 * Pick a request to open it beside the list (split view); ↑ ↓ browse, Esc closes.
 */
export function RequestCenter() {
  const { list } = useDesk();
  const { requestId } = useParams();
  const navigate = useNavigate();
  const [sp, setSp] = useSearchParams();
  const view: 'overview' | 'all' | 'decisions' = sp.get('view') === 'all' ? 'all' : sp.get('view') === 'decisions' ? 'decisions' : 'overview';
  const setView = (v: 'overview' | 'all' | 'decisions') => setSp(v === 'overview' ? {} : { view: v }, { replace: true });
  const [f, setFState] = useState<Filters>(saved);
  const setF = (patch: Partial<Filters>) => setFState((x) => (saved = { ...x, ...patch }));
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [fopen, setFopen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const shown = useMemo(() => applyFilters(list, f), [list, f]);
  const paged = usePaged(shown, [f]);
  const sel = requestId ? list.find((t) => t.id === requestId) : undefined;

  useEffect(() => {
    if (sel) markViewed(sel);
  }, [sel?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const open = (t: Ticket) => navigate(`/admin/requests/${t.id}`);
  const step = (d: number) => {
    if (!shown.length) return;
    const i = sel ? shown.findIndex((t) => t.id === sel.id) : -1;
    const n = shown[Math.max(0, Math.min(shown.length - 1, i < 0 ? 0 : i + d))];
    if (n) open(n);
  };
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement).tagName);
      if (e.key === 'Escape' && sel && !typing && !document.querySelector('[data-desk-menu]')) navigate('/admin/requests');
      if (typing || e.metaKey || e.ctrlKey) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        step(e.key === 'ArrowDown' ? 1 : -1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const counts: Record<Tab, number> = { open: 0, overdue: 0, unassigned: 0, mine: 0, closed: 0 };
  list.forEach((t) => TABS.forEach((tb) => inTab(t, tb) && counts[tb]++));
  const fCount = f.team.length + f.prio.length + f.sla.length + f.reply.length + (f.portal !== 'all' ? 1 : 0) + (f.channel !== 'all' ? 1 : 0);

  const chips = [
    f.kpi && { label: { attention: 'Needs attention', risk: 'At risk or overdue', unassigned: 'Unassigned', done: 'Resolved & closed' }[f.kpi], clear: () => setF({ kpi: null }) },
    f.portal !== 'all' && { label: f.portal === 'faculty' ? 'Faculty portal' : 'Student portal', clear: () => setF({ portal: 'all' }) },
    f.channel !== 'all' && { label: { kai: 'KAI chat', email: 'Email', chat: 'Live chat' }[f.channel], clear: () => setF({ channel: 'all' }) },
    ...f.team.map((v) => ({ label: ADMIN_TEAMS[v as keyof typeof ADMIN_TEAMS]?.name ?? v, clear: () => setF({ team: f.team.filter((x) => x !== v) }) })),
    ...f.prio.map((v) => ({ label: `${v} priority`, clear: () => setF({ prio: f.prio.filter((x) => x !== v) }) })),
    ...f.sla.map((v) => ({ label: SLA_LABEL[v], clear: () => setF({ sla: f.sla.filter((x) => x !== v) }) })),
    ...f.reply.map((v) => ({ label: REPLY_LABEL[v], clear: () => setF({ reply: f.reply.filter((x) => x !== v) }) })),
  ].filter(Boolean) as { label: string; clear: () => void }[];

  const toolbar = (inSplit: boolean) => (
    <>
      <div className={s.toolbar}>
        <Input
          className={s.search}
          icon="search"
          aria-label="Search requests"
          placeholder={inSplit ? 'Search requests' : 'Search by request, requester, topic, team or owner'}
          value={f.q}
          onChange={(e) => setF({ q: e.target.value })}
        />
        {inSplit && <SelectField label="View" size="sm" value={f.tab} onChange={(v) => setF({ tab: v, kpi: null })} options={TABS.map((tb) => ({ value: tb, label: `${TAB_LABEL[tb]} · ${counts[tb]}` }))} />}
        <FilterPop f={f} setF={setF} open={fopen} setOpen={setFopen} count={fCount} left={inSplit} />
      </div>
      {chips.length > 0 && (
        <div className={s.chips}>
          {chips.map((c) => (
            <span key={c.label} className={cx('body-xs', s.chip)}>
              {c.label}
              <button type="button" aria-label={`Remove ${c.label}`} onClick={c.clear}>
                <Icon name="close" size={12} />
              </button>
            </span>
          ))}
          <button type="button" className={s.linkBtn} onClick={() => setF({ kpi: null, portal: 'all', channel: 'all', team: [], prio: [], sla: [], reply: [] })}>
            Clear all
          </button>
        </div>
      )}
      {!inSplit && (
        <div className={cx('body-xs', s.meta)}>
          <span>
            {shown.length} request{shown.length === 1 ? '' : 's'}
            {f.kpi ? '' : ` · ${TAB_LABEL[f.tab].toLowerCase()}`}
          </span>
          <span>↑ ↓ to browse</span>
        </div>
      )}
      {checked.size > 0 && (
        <div className={s.bulk}>
          <span className="label-md">{checked.size} selected</span>
          <Button size="sm" icon="user" onClick={() => bulk((t) => assign(t, ME), 'assigned to you')}>
            Assign to me
          </Button>
          <SelectField label="Set priority" size="sm" value={'' as Priority} onChange={(v) => v && bulk((t) => setPriority(t, v), `set to ${v} priority`)}>
            <option value="">Set priority…</option>
            {PRIORITIES.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </SelectField>
          <button type="button" className={s.linkBtn} onClick={() => setChecked(new Set())}>
            Clear selection
          </button>
        </div>
      )}
    </>
  );
  const bulk = (fn: (t: Ticket) => void, what: string) => {
    const ts = list.filter((t) => checked.has(t.id));
    ts.forEach(fn);
    setChecked(new Set());
    setToast(`${ts.length} request${ts.length === 1 ? '' : 's'} ${what}`);
  };
  const toggle = (id: string, on: boolean) =>
    setChecked((c) => {
      const n = new Set(c);
      if (on) n.add(id);
      else n.delete(id);
      return n;
    });

  return (
    <div className={s.page}>
      <PageHeader
        title="Support &amp; Request"
        subtitle="Requests from Psychology students and staff that KAI passed to a person."
        kaiLine={false}
        actions={
          <Button variant="ai" to="/admin/kai/queue">
            Work through the queue with KAI
          </Button>
        }
      />
      {sel ? (
        <div className={s.split}>
          <section className={cx(s.work, s.listPane)} aria-label="Requests">
            {toolbar(true)}
            <div className={s.list}>
              {shown.length === 0 && <p className={s.empty}>No requests match these filters.</p>}
              {shown.map((t) => (
                <ListItem key={t.id} t={t} on={t.id === sel.id} onOpen={() => open(t)} />
              ))}
            </div>
          </section>
          <TicketDetail key={sel.id} t={sel} list={list} index={shown.findIndex((x) => x.id === sel.id)} total={shown.length} onStep={step} onClose={() => navigate('/admin/requests')} />
        </div>
      ) : requestId ? (
        <section className={s.work}>
          <p className={s.empty}>
            Request {requestId} isn’t in the queue.{' '}
            <button type="button" className={s.linkBtn} onClick={() => navigate('/admin/requests')}>
              Back to all requests
            </button>
          </p>
        </section>
      ) : (
        <>
          <Tabs<'overview' | 'all' | 'decisions'>
            label="Support views"
            value={view}
            onChange={setView}
            items={[
              { id: 'overview', label: 'Overview' },
              { id: 'all', label: 'All requests', count: counts.open },
              { id: 'decisions', label: 'Decisions' },
            ]}
          />
          {view === 'decisions' ? (
            <DecisionsPanel areas={['Support']} from={{ to: '/admin/requests?view=decisions', label: 'Support & Request' }} />
          ) : view === 'overview' ? (
            <Overview onAll={() => setView('all')} />
          ) : (
            <section className={s.work} aria-label="Requests">
              <Tabs<Tab>
                className={s.workTabs}
                label="Request views"
                value={f.tab}
                onChange={(tb) => {
                  setF({ tab: tb, kpi: null });
                  setChecked(new Set());
                }}
                items={TABS.map((tb) => ({ id: tb, label: TAB_LABEL[tb], count: counts[tb] }))}
              />
              {toolbar(false)}
              <div className={s.tableWrap}>
                <table className={cx(s.table, s.tableFixed)}>
                  <colgroup>
                    <col style={{ width: 40 }} />
                    <col />
                    <col style={{ width: 132 }} />
                    <col style={{ width: 124 }} />
                    <col style={{ width: 72 }} />
                    <col style={{ width: 80 }} />
                    <col style={{ width: 108 }} />
                    <col style={{ width: 132 }} />
                    <col style={{ width: 136 }} />
                    <col style={{ width: 64 }} />
                  </colgroup>
                  <thead>
                    <tr>
                      <th className={s.cb}>
                        <input
                          type="checkbox"
                          className={s.cbx}
                          aria-label="Select all"
                          checked={shown.length > 0 && shown.every((t) => checked.has(t.id))}
                          onChange={(e) => setChecked(e.target.checked ? new Set(shown.map((t) => t.id)) : new Set())}
                        />
                      </th>
                      <th>Request</th>
                      <th>Requested by</th>
                      <th>Team</th>
                      <th>Priority</th>
                      <th>Raised</th>
                      <th>Status</th>
                      <th>Owner</th>
                      <th>SLA</th>
                      <th>
                        <span className="visually-hidden">Action</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {shown.length === 0 && (
                      <tr>
                        <td colSpan={10} className={s.empty}>
                          No requests match these filters.
                        </td>
                      </tr>
                    )}
                    {paged.rows.map((t) => (
                      <tr key={t.id} className={s.tr} onClick={() => open(t)}>
                        <td className={s.cb} onClick={(e) => e.stopPropagation()}>
                          <input type="checkbox" className={s.cbx} aria-label={`Select ${t.id}`} checked={checked.has(t.id)} onChange={(e) => toggle(t.id, e.target.checked)} />
                        </td>
                        <td className={s.cell}>
                          <a
                            href={`#/admin/requests/${t.id}`}
                            className={s.reqTitle}
                            style={{ color: 'inherit', textDecoration: 'none' }}
                            title={t.c.title}
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              open(t);
                            }}
                          >
                            {t.c.title}
                          </a>
                        </td>
                        <td className={cx('body-sm', s.cell)} title={`${t.req.name} · ${t.portal === 'faculty' ? 'Faculty' : 'Student'}`}>
                          {t.req.name}
                        </td>
                        <td className={cx('body-sm', s.cell)}>{t.team.name}</td>
                        <td className={s.cell}>{t.meta.priority === 'Urgent' || t.meta.priority === 'High' ? <Prio p={t.meta.priority} /> : <span className="text-tertiary">—</span>}</td>
                        <td className={cx('body-sm text-secondary', s.cell)}>{agoText(t)}</td>
                        <td className={s.cell}>
                          <StatusBadge stage={t.stage} />
                        </td>
                        <td className={s.cell}>
                          {t.meta.owner ? (
                            <Owner t={t} />
                          ) : (
                            <span className={cx('body-sm', s.unOwner)}>
                              <Badge tone="neutral">Unassigned</Badge>
                            </span>
                          )}
                        </td>
                        <td className={s.cell}>{t.open || sla(t).k !== 'none' ? <Sla t={t} /> : <span className="text-tertiary">—</span>}</td>
                        <td className={s.actionCell}>
                          <span className={s.viewLink}>
                            <Icon name="eye" size={16} />
                            View
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pager paged={paged} noun="requests" />
            </section>
          )}
        </>
      )}
      {toast && <Toast tone="success" message={toast} onClose={() => setToast(null)} />}
    </div>
  );
}

const TAB_LABEL: Record<Tab, string> = { open: 'Open', overdue: 'Overdue or due soon', unassigned: 'Unassigned', mine: 'Mine', closed: 'Closed' };
const agoText = (t: Ticket) => {
  const d = Date.now() - t.meta.createdAt;
  const h = Math.floor(d / 3_600_000);
  return h < 1 ? `${Math.max(1, Math.floor(d / 60_000))}m ago` : h < 24 ? `${h}h ago` : `${Math.floor(h / 24)}d ago`;
};

function ListItem({ t, on, onOpen }: { t: Ticket; on: boolean; onOpen: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (on) ref.current?.scrollIntoView({ block: 'nearest' });
  }, [on]);
  const v = sla(t);
  return (
    <div ref={ref} role="button" tabIndex={0} aria-current={on || undefined} className={cx(s.li, on && s.liOn)} onClick={onOpen} onKeyDown={(e: KeyboardEvent) => e.key === 'Enter' && onOpen()}>
      <span className={s.liTitle}>{t.c.title}</span>
      <span className={s.liLine}>
        <span className={s.grow}>
          {t.req.name} · {t.portal === 'faculty' ? 'Faculty' : 'Student'}
        </span>
        {t.open && v.k !== 'none' ? <Sla t={t} /> : <span>{displayStatus(t.stage)}</span>}
      </span>
    </div>
  );
}

function FilterPop({ f, setF, open, setOpen, count, left }: { f: Filters; setF: (p: Partial<Filters>) => void; open: boolean; setOpen: (v: boolean) => void; count: number; left: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: globalThis.KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, setOpen]);
  const group = (key: 'team' | 'prio' | 'sla' | 'reply', legend: string, opts: [string, string][]) => (
    <fieldset>
      <legend>{legend}</legend>
      {opts.map(([v, l]) => (
        <label key={v}>
          <input type="checkbox" className={s.cbx} checked={f[key].includes(v)} onChange={(e) => setF({ [key]: e.target.checked ? [...f[key], v] : f[key].filter((x) => x !== v) })} />
          {l}
        </label>
      ))}
    </fieldset>
  );
  const radio = (key: 'portal' | 'sort' | 'channel', legend: string, opts: [string, string][]) => (
    <fieldset>
      <legend>{legend}</legend>
      {opts.map(([v, l]) => (
        <label key={v}>
          <input type="radio" className={s.cbx} name={`f-${key}`} checked={f[key] === v} onChange={() => setF({ [key]: v } as Partial<Filters>)} />
          {l}
        </label>
      ))}
    </fieldset>
  );
  return (
    <div className={s.popWrap} ref={ref}>
      <Button size="sm" icon="filter" aria-expanded={open} onClick={() => setOpen(!open)}>
        {count ? `Filters (${count})` : 'Filters'}
      </Button>
      {open && (
        <div className={cx(s.pop, left && s.popLeft)} role="dialog" aria-label="Filters" data-desk-menu="">
          {radio('portal', 'Raised from', [
            ['all', 'Both portals'],
            ['faculty', 'Faculty portal'],
            ['student', 'Student portal'],
          ])}
          {radio('sort', 'Sort by', [
            ['sla', 'SLA due first'],
            ['prio', 'Priority'],
            ['new', 'Newest'],
            ['old', 'Oldest'],
          ])}
          {radio('channel', 'Channel', [
            ['all', 'Any'],
            ['kai', 'KAI chat'],
            ['email', 'Email'],
            ['chat', 'Live chat'],
          ])}
          {group(
            'prio',
            'Priority',
            PRIORITIES.map((p) => [p, p]),
          )}
          {group('sla', 'SLA', [
            ['risk', 'At risk or overdue'],
            ['ok', 'On track'],
            ['paused', 'Paused (waiting on requester)'],
          ])}
          {group(
            'team',
            'Team',
            (Object.keys(ADMIN_TEAMS) as (keyof typeof ADMIN_TEAMS)[]).map((id) => [id, ADMIN_TEAMS[id].name]),
          )}
          {group('reply', 'Replies sent', [
            ['asis', 'KAI draft sent as is'],
            ['edited', 'KAI draft edited'],
            ['manual', 'Written by staff'],
          ])}
          <div className={s.popFoot}>
            <Button size="sm" onClick={() => setF({ portal: 'all', channel: 'all', sort: 'sla', team: [], prio: [], sla: [], reply: [] })}>
              Reset
            </Button>
            <Button size="sm" variant="primary" onClick={() => setOpen(false)}>
              Done
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
