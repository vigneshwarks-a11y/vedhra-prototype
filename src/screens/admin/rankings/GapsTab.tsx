import { addUploads, approveUploads, useAccreditation } from './accreditationStore';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { Icon, type IconName } from '@/components/Icon';
import { Card } from '@/components/composites';
import { DotStatus, EmptyState, Input, SelectField } from '@/components/controls';
import { Badge } from '@/components/primitives';
import { ActionPanel, type ActionItem, type Recipient } from '@/screens/admin/intel/actions';
import type { Gap, GapStatus } from '@/data/admin/rankings.sample';
import type { AdminRole } from '@/screens/admin/adminRole';
import { logAction } from '@/screens/admin/kit/auditStore';
import { recordSend, recordUndo } from '@/screens/admin/kit/useActionHost';
import s from './rankings.module.css';
import { DateField } from '@/components/DateField';

type Fw = 'all' | 'NIRF' | 'NAAC';
type St = 'all' | GapStatus;
type Notify = (message: string, action?: { label: string; onClick: () => void }) => void;
const ST_LABEL: Record<GapStatus, string> = { open: 'Open', requested: 'Requested', overdue: 'Overdue', done: 'Done' };
const ST_TONE: Record<GapStatus, 'neutral' | 'info' | 'danger' | 'success'> = { open: 'neutral', requested: 'info', overdue: 'danger', done: 'success' };

/* Prototype "today" for the 14-day window; the seeded due dates are January 2027. */
const ASOF = new Date('2027-01-02').getTime();
const toDate = (d: string) => new Date(`${d} 2027`).getTime();
const toIso = (d: string) => new Date(toDate(d) + 12 * 3600e3).toISOString().slice(0, 10);
const fromIso = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
const dueSoon = (g: Gap) => g.status !== 'done' && toDate(g.due) <= ASOF + 14 * 864e5;

/** An evidence request addressed to the owners of the given gaps. */
export function evidenceItem(list: Gap[]): ActionItem {
  const owners = [...new Set(list.map((g) => g.owner))];
  const people: Recipient[] = owners.map((o, i) => {
    const mine = list.filter((g) => g.owner === o);
    return {
      id: i,
      name: o,
      prog: mine.length > 1 ? `${mine[0].metric} +${mine.length - 1}` : mine[0].metric,
      val: mine.map((g) => g.due).sort((a, b) => toDate(a) - toDate(b))[0],
      last: mine.some((g) => g.status === 'requested') ? 'Requested' : 'Not yet',
    };
  });
  return {
    key: 'rkEvid',
    item: 'Evidence gaps: request evidence from owners',
    affected: `${list.length} gaps · ${owners.length} owners`,
    owner: 'IQAC',
    due: '10 Jan',
    verb: 'Request evidence',
    sentLabel: 'Request sent',
    noun: owners.length === 1 ? 'owner' : 'owners',
    count: owners.length,
    segment: `${owners.length} owners holding ${list.length} open NIRF and NAAC evidence gaps`,
    progHead: 'Metric',
    col: 'Due',
    fmt: 'date',
    outcome: 'Uploaded',
    channel: 'email',
    kind: 'faculty',
    people,
    fields: ['name', 'metric', 'due date'],
    template: 'Dear {name}, we still need evidence for {metric}. Please upload it to the evidence tracker by {due date}; it feeds our NIRF data and NAAC SSR.',
    state: 'todo',
    statusText: 'To do',
    history: [],
    replies: 0,
    acted: 0,
  };
}

export function GapsTab({ role, gaps, setGaps, notify }: { role: AdminRole; gaps: Gap[]; setGaps: (g: Gap[]) => void; notify: Notify }) {
  const [q, setQ] = useState('');
  const [fw, setFw] = useState<Fw>('all');
  const [st, setSt] = useState<St>('all');
  const [owner, setOwner] = useState('all');
  const [soon, setSoon] = useState(false);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [edit, setEdit] = useState<{ id: string; expects: string; owner: string; due: string; status: GapStatus } | null>(null);
  const [confirm, setConfirm] = useState<string[] | null>(null);
  const [panel, setPanel] = useState<{ ids: string[]; row: boolean } | null>(null);
  const [menu, setMenu] = useState<string | null>(null);
  const [bulkMode, setBulkMode] = useState<'owner' | 'due' | null>(null);
  const [bulkOwner, setBulkOwner] = useState('');
  const [bulkDue, setBulkDue] = useState('2027-01-20');

  const ev = useAccreditation();
  /** IQAC-level roles approve uploaded proof. */
  const approver = ['super', 'vc', 'dean'].includes(role.key);
  const base = useMemo(() => gaps.filter((g) => role.id !== 'dept' || g.dept), [gaps, role.id]);
  const owners = useMemo(() => [...new Set(base.map((g) => g.owner))].sort(), [base]);
  const live = base.filter((g) => g.status !== 'done');
  const split = (list: Gap[]) => `NIRF ${list.filter((g) => g.fw === 'NIRF').length} · NAAC ${list.filter((g) => g.fw === 'NAAC').length}`;
  const by = (x: GapStatus) => live.filter((g) => g.status === x);
  const kpis: { id: string; label: string; icon: IconName; list: Gap[]; tone: string; on: boolean; go: () => void }[] = [
    {
      id: 'all',
      label: 'Total gaps',
      icon: 'layers',
      list: live,
      tone: '',
      on: st === 'all' && !soon,
      go: () => {
        setSt('all');
        setSoon(false);
      },
    },
    {
      id: 'open',
      label: 'Open',
      icon: 'alert',
      list: by('open'),
      tone: s.gTileWarn,
      on: st === 'open' && !soon,
      go: () => {
        setSt('open');
        setSoon(false);
      },
    },
    {
      id: 'requested',
      label: 'Requested',
      icon: 'send',
      list: by('requested'),
      tone: '',
      on: st === 'requested' && !soon,
      go: () => {
        setSt('requested');
        setSoon(false);
      },
    },
    {
      id: 'overdue',
      label: 'Overdue',
      icon: 'clock',
      list: by('overdue'),
      tone: s.gTileDanger,
      on: st === 'overdue' && !soon,
      go: () => {
        setSt('overdue');
        setSoon(false);
      },
    },
    {
      id: 'soon',
      label: 'Due in next 14 days',
      icon: 'calendar',
      list: base.filter(dueSoon),
      tone: s.gTileWarn,
      on: soon,
      go: () => {
        setSt('all');
        setSoon(true);
      },
    },
  ];

  const ql = q.trim().toLowerCase();
  const rows = base.filter(
    (g) =>
      (fw === 'all' || g.fw === fw) &&
      (st === 'all' || g.status === st) &&
      (owner === 'all' || g.owner === owner) &&
      (!soon || dueSoon(g)) &&
      (!ql || [g.metric, g.owner, g.expects].some((x) => x.toLowerCase().includes(ql))),
  );
  const filtered = q || fw !== 'all' || st !== 'all' || owner !== 'all' || soon;
  const clear = () => {
    setQ('');
    setFw('all');
    setSt('all');
    setOwner('all');
    setSoon(false);
  };
  const picked = rows.filter((g) => sel.has(g.id)).map((g) => g.id);
  const allOn = rows.length > 0 && picked.length === rows.length;
  const toggle = (id: string) =>
    setSel((c) => {
      const n = new Set(c);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const patch = (ids: string[], fn: (g: Gap) => Gap) => setGaps(gaps.map((g) => (ids.includes(g.id) ? fn(g) : g)));
  const noun = (n: number) => `${n} ${n === 1 ? 'gap' : 'gaps'}`;

  const remove = (ids: string[]) => {
    const before = gaps;
    setGaps(gaps.filter((g) => !ids.includes(g.id)));
    setSel(new Set());
    setConfirm(null);
    notify(`Deleted ${noun(ids.length)}`, { label: 'Undo', onClick: () => setGaps(before) });
  };
  const markDone = (ids: string[]) => {
    const before = gaps;
    patch(ids, (g) => ({ ...g, status: 'done' }));
    setSel(new Set());
    logAction(role, { action: 'Mark done', title: 'Evidence gaps', count: ids.length, noun: ids.length === 1 ? 'gap' : 'gaps', text: `${role.name} marked ${noun(ids.length)} done` });
    notify(`${noun(ids.length)} marked done`, {
      label: 'Undo',
      onClick: () => {
        setGaps(before);
        logAction(role, { action: 'Undo', title: 'Evidence gaps', count: ids.length, noun: 'gaps', text: `${role.name} undid marking ${noun(ids.length)} done` });
      },
    });
  };
  const saveEdit = () => {
    if (!edit) return;
    patch([edit.id], (g) => ({ ...g, expects: edit.expects, owner: edit.owner, due: fromIso(edit.due), status: edit.status }));
    setEdit(null);
  };
  const confirmBar = (ids: string[]) => (
    <span className={s.confirm}>
      <span className="label-md text-primary">
        Delete {noun(ids.length)}? This removes {ids.length === 1 ? 'it' : 'them'} from the tracker.
      </span>
      <Button variant="danger" size="sm" onClick={() => remove(ids)}>
        Delete
      </Button>
      <Button size="sm" onClick={() => setConfirm(null)}>
        Cancel
      </Button>
    </span>
  );
  const panelFor = (ids: string[]) => {
    const list = gaps.filter((g) => ids.includes(g.id));
    return (
      <ActionPanel
        key={ids.join()}
        item={evidenceItem(list)}
        role={role}
        onCancel={() => setPanel(null)}
        onSend={(r) => {
          const before = gaps;
          const item = evidenceItem(list);
          patch(ids, (g) => (g.status === 'open' ? { ...g, status: 'requested' } : g));
          recordSend(role, item, r);
          notify(r.toast, {
            label: 'Undo',
            onClick: () => {
              setGaps(before);
              recordUndo(role, item, r.sent);
            },
          });
          setPanel(null);
          setSel(new Set());
        }}
      />
    );
  };

  return (
    <>
      <ul className={s.gKpis} aria-label="Evidence gap figures">
        {kpis.map((k) => (
          <li key={k.id}>
            <button type="button" className={`${s.gKpi} ${k.on ? s.gKpiOn : ''}`} onClick={k.go} aria-pressed={k.on}>
              <span className={`${s.gTile} ${k.tone}`}>
                <Icon name={k.icon} size={16} />
              </span>
              <span className={s.gKpiText}>
                <span className="body-sm text-secondary">{k.label}</span>
                <span className="numeric-lg tabular">{k.list.length}</span>
                <span className="body-xs text-tertiary tabular">{split(k.list)}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>

      <Card aria-label="Evidence gaps" className={s.gCard}>
        <div className={s.toolbar}>
          <Input aria-label="Search gaps" icon="search" placeholder="Search metric, owner, expected" value={q} onChange={(e) => setQ(e.target.value)} width={280} />
          <SelectField<Fw>
            label="Framework"
            size="sm"
            value={fw}
            onChange={setFw}
            active={fw !== 'all'}
            options={[
              { value: 'all', label: 'Framework: All' },
              { value: 'NIRF', label: 'NIRF' },
              { value: 'NAAC', label: 'NAAC' },
            ]}
          />
          <SelectField<St>
            label="Status"
            size="sm"
            value={st}
            onChange={setSt}
            active={st !== 'all'}
            options={[
              { value: 'all', label: 'Status: All' },
              { value: 'open', label: 'Open' },
              { value: 'requested', label: 'Requested' },
              { value: 'overdue', label: 'Overdue' },
              { value: 'done', label: 'Done' },
            ]}
          />
          <SelectField<string> label="Owner" size="sm" value={owner} onChange={setOwner} active={owner !== 'all'} options={[{ value: 'all', label: 'Owner: All' }, ...owners.map((o) => ({ value: o, label: o }))]} />
          {soon && <Badge tone="info">Due in 14 days</Badge>}
          <span className="grow">
            <span className="body-sm text-tertiary tabular">{noun(rows.length)}</span>
            {filtered && (
              <button type="button" className={`label-sm ${s.link}`} onClick={clear}>
                Clear filters
              </button>
            )}
          </span>
        </div>

        {picked.length > 0 && (
          <div className={s.bulk} role="toolbar" aria-label="Bulk actions">
            <span className={`label-md ${s.sel}`}>{picked.length} selected</span>
            {confirm ? (
              confirmBar(confirm)
            ) : bulkMode ? (
              <span className={s.confirm}>
                {bulkMode === 'owner' ? (
                  <SelectField<string> label="New owner" size="sm" value={bulkOwner || owners[0]} onChange={setBulkOwner} options={owners.map((o) => ({ value: o, label: o }))} />
                ) : (
                  <DateField label="New due date" value={bulkDue} onChange={setBulkDue} />
                )}
                <Button
                  size="sm"
                  onClick={() => {
                    patch(picked, (g) => (bulkMode === 'owner' ? { ...g, owner: bulkOwner || owners[0] } : { ...g, due: fromIso(bulkDue) }));
                    setBulkMode(null);
                    setSel(new Set());
                    notify(`Updated ${noun(picked.length)}`);
                  }}
                >
                  Apply
                </Button>
                <Button size="sm" onClick={() => setBulkMode(null)}>
                  Cancel
                </Button>
              </span>
            ) : (
              <>
                <Button size="sm" icon="send" onClick={() => setPanel({ ids: picked, row: false })}>
                  Request evidence
                </Button>
                <Button size="sm" onClick={() => setBulkMode('owner')}>
                  Change owner
                </Button>
                <Button size="sm" onClick={() => setBulkMode('due')}>
                  Set due date
                </Button>
                <Button size="sm" icon="check" onClick={() => markDone(picked)}>
                  Mark done
                </Button>
                <Button size="sm" icon="delete" onClick={() => setConfirm(picked)}>
                  Delete
                </Button>
              </>
            )}
          </div>
        )}
        {panel && !panel.row && <div className={s.panelBox}>{panelFor(panel.ids)}</div>}

        {rows.length ? (
          <table className={s.gTable} aria-label="Evidence gaps">
            <colgroup>
              <col style={{ width: 44 }} />
              <col style={{ width: '21%' }} />
              <col />
              <col style={{ width: 96 }} />
              <col style={{ width: 104 }} />
              <col style={{ width: '13%' }} />
              <col style={{ width: 84 }} />
              <col style={{ width: 104 }} />
              <col style={{ width: 104 }} />
            </colgroup>
            <thead>
              <tr>
                <th>
                  <Checkbox aria-label="Select all gaps" checked={allOn} indeterminate={picked.length > 0 && !allOn} onChange={() => setSel(allOn ? new Set() : new Set(rows.map((g) => g.id)))} />
                </th>
                <th>Metric</th>
                <th>Expected</th>
                <th>You have</th>
                <th>Gap</th>
                <th>Owner</th>
                <th>Due</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((g, idx) => {
                const editing = edit?.id === g.id;
                const up = rows.length > 3 && idx >= rows.length - 2;
                const link = g.plan ? `/admin/rankings?tab=nirf&plan=${g.plan}` : '/admin/rankings?tab=naac';
                return (
                  <FragmentRow key={g.id}>
                    <tr>
                      <td>
                        <Checkbox aria-label={`Select ${g.metric}`} checked={sel.has(g.id)} onChange={() => toggle(g.id)} />
                      </td>
                      <td title={g.metric}>
                        <span className={s.metricCell}>
                          <span className="label-md">{g.metric}</span>
                          <Badge tone={g.fw === 'NIRF' ? 'info' : 'neutral'}>{g.fw}</Badge>
                        </span>
                      </td>
                      <td title={g.expects} className="text-secondary">
                        {editing ? <Input aria-label="Expected" className={s.editCell} value={edit.expects} onChange={(e) => setEdit({ ...edit, expects: e.target.value })} /> : g.expects}
                      </td>
                      <td title={g.have} className="tabular">
                        {g.have}
                        {ev.evidence[g.id] && (
                          <span className="body-xs" style={{ display: 'block', color: ev.evidence[g.id].approved ? 'var(--text-success)' : 'var(--text-warning)' }}>
                            {ev.evidence[g.id].files.length} file{ev.evidence[g.id].files.length > 1 ? 's' : ''} · {ev.evidence[g.id].approved ? 'approved' : 'waiting for approval'}
                          </span>
                        )}
                      </td>
                      <td title={g.gap}>{g.gap}</td>
                      <td title={g.owner}>
                        {editing ? <SelectField<string> label="Owner" size="sm" value={edit.owner} onChange={(v) => setEdit({ ...edit, owner: v })} options={owners.map((o) => ({ value: o, label: o }))} /> : g.owner}
                      </td>
                      <td className="tabular">{editing ? <DateField label="Due date" value={edit.due} onChange={(due) => setEdit({ ...edit, due })} /> : g.due}</td>
                      <td>
                        {editing ? (
                          <SelectField<GapStatus>
                            label="Status"
                            size="sm"
                            value={edit.status}
                            onChange={(v) => setEdit({ ...edit, status: v })}
                            options={(Object.keys(ST_LABEL) as GapStatus[]).map((x) => ({ value: x, label: ST_LABEL[x] }))}
                          />
                        ) : (
                          <DotStatus tone={ST_TONE[g.status]}>{ST_LABEL[g.status]}</DotStatus>
                        )}
                      </td>
                      <td className={s.actCell}>
                        {editing ? (
                          <span className={s.acts}>
                            <Button size="sm" onClick={saveEdit}>
                              Save
                            </Button>
                            <Button size="sm" onClick={() => setEdit(null)}>
                              Cancel
                            </Button>
                          </span>
                        ) : (
                          <span className={s.acts}>
                            <label className={s.iconBtn} title="Upload proof files" aria-label={`Upload proof for ${g.metric}`}>
                              <Icon name="upload" size={16} />
                              <input
                                type="file"
                                multiple
                                hidden
                                onChange={(e) => {
                                  if (!e.target.files?.length) return;
                                  const n = e.target.files.length;
                                  addUploads(g.id, e.target.files, role.name);
                                  e.target.value = '';
                                  notify(`${n} file${n > 1 ? 's' : ''} uploaded for ${g.metric}. IQAC approves them before they go into the report.`);
                                }}
                              />
                            </label>
                            {ev.evidence[g.id] && !ev.evidence[g.id].approved && approver && (
                              <button
                                type="button"
                                className={s.iconBtn}
                                title="Approve uploaded proof"
                                aria-label={`Approve proof for ${g.metric}`}
                                onClick={() => {
                                  approveUploads(g.id);
                                  markDone([g.id]);
                                  notify(`Proof for ${g.metric} approved. It now counts in the report.`);
                                }}
                              >
                                <Icon name="check" size={16} />
                              </button>
                            )}
                            <Link to={link} className={s.iconBtn} aria-label={`View ${g.metric}`} title="View">
                              <Icon name="eye" size={16} />
                            </Link>
                            <button
                              type="button"
                              className={s.iconBtn}
                              aria-label={`Edit ${g.metric}`}
                              title="Edit"
                              onClick={() => setEdit({ id: g.id, expects: g.expects, owner: g.owner, due: toIso(g.due), status: g.status })}
                            >
                              <Icon name="edit" size={16} />
                            </button>
                            <button
                              type="button"
                              className={s.iconBtn}
                              aria-label={`More actions for ${g.metric}`}
                              aria-expanded={menu === g.id}
                              title="More"
                              onClick={() => setMenu(menu === g.id ? null : g.id)}
                              onBlur={() => setTimeout(() => setMenu((m) => (m === g.id ? null : m)), 150)}
                            >
                              <Icon name="more" size={16} />
                            </button>
                            {menu === g.id && (
                              <span className={`${s.menu} ${up ? s.menuUp : ''}`} role="menu">
                                <button
                                  type="button"
                                  role="menuitem"
                                  className={s.menuItem}
                                  onMouseDown={() => {
                                    setPanel({ ids: [g.id], row: true });
                                    setMenu(null);
                                  }}
                                >
                                  <Icon name="send" size={16} /> Request evidence
                                </button>
                                <button
                                  type="button"
                                  role="menuitem"
                                  className={s.menuItem}
                                  onMouseDown={() => {
                                    markDone([g.id]);
                                    setMenu(null);
                                  }}
                                >
                                  <Icon name="check" size={16} /> Mark done
                                </button>
                                <button
                                  type="button"
                                  role="menuitem"
                                  className={`${s.menuItem} ${s.menuDanger}`}
                                  onMouseDown={() => {
                                    setConfirm([g.id]);
                                    setMenu(null);
                                  }}
                                >
                                  <Icon name="delete" size={16} /> Delete
                                </button>
                              </span>
                            )}
                          </span>
                        )}
                      </td>
                    </tr>
                    {confirm?.length === 1 && confirm[0] === g.id && picked.length === 0 && (
                      <tr>
                        <td colSpan={9} style={{ height: 'auto', background: 'var(--bg-subtle)', whiteSpace: 'normal' }}>
                          {confirmBar([g.id])}
                        </td>
                      </tr>
                    )}
                    {panel?.row && panel.ids[0] === g.id && (
                      <tr>
                        <td colSpan={9} style={{ padding: 0, height: 'auto', background: 'var(--bg-subtle)', whiteSpace: 'normal' }}>
                          {panelFor([g.id])}
                        </td>
                      </tr>
                    )}
                  </FragmentRow>
                );
              })}
            </tbody>
          </table>
        ) : (
          <EmptyState title="No gaps match" />
        )}
      </Card>
    </>
  );
}
const FragmentRow = ({ children }: { children: React.ReactNode }) => <>{children}</>;
