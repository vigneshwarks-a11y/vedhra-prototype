import { Fragment, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Avatar, Badge, type BadgeTone } from '@/components/primitives';
import { Checkbox } from '@/components/Checkbox';
import tb from '@/components/table.module.css';
import { PageHeader, SelectField, Tabs, TextArea, Toast } from '@/components/controls';
import { AP_KIND, DECLINE_REASONS, HOD, type ApKind } from '@/data/admin/approvals.sample';
import { useAdminRole } from '@/screens/admin/adminRole';
import { ActionBar } from '@/screens/admin/kit/ActionBar';
import { RowActions, RowActionPanel, useRowActions } from '@/screens/admin/kit/RowActions';
import { useActionHost } from '@/screens/admin/kit/useActionHost';
import { approve, askInfo, canUndo, daysLeft, decline, dueText, failed, forward, gateFor, isOpen, mine, undo, useApprovals, visibleTo, yesLabel, type Approval, type ApState } from './store';
import { applyApprovals, approvalActions } from './approvalActions';
import s from './approvals.module.css';

type Tab = 'decide' | 'waiting' | 'decided';
const inTab = (a: Approval, t: Tab) => (t === 'decide' ? a.state === 'pending' : t === 'waiting' ? a.state === 'info' : !isOpen(a));
const STATE: Record<ApState, { label: string; tone: BadgeTone }> = {
  pending: { label: 'To decide', tone: 'neutral' },
  info: { label: 'Waiting for reply', tone: 'warning' },
  approved: { label: 'Approved', tone: 'success' },
  declined: { label: 'Declined', tone: 'danger' },
};
let savedTab: Tab = 'decide';

/** Label and tone for a request's state; forwarded and delegated ones wait with someone else */
const stateOf = (a: Approval): { label: string; tone: BadgeTone } =>
  a.state === 'info' && a.decided?.tag === 'forwarded'
    ? { label: a.decided.note ?? 'Forwarded', tone: 'info' }
    : a.state === 'info' && a.decided?.tag === 'delegated'
      ? { label: a.decided.note ?? 'Delegated', tone: 'info' }
      : STATE[a.state];
const amountText = (a: Approval) => (a.impactLakh >= 1 ? `₹${+a.impactLakh.toFixed(2)} lakh` : a.impactLakh > 0 ? `₹${Math.round(a.impactLakh * 1e5).toLocaleString('en-IN')}` : '—');

/** “You decide” or “You recommend · the Principal approves” */
export const whoDecides = (a: Approval) => (mine(a) ? 'You decide' : `You recommend · the ${a.approver} decides`);

/**
 * HOD · Approvals (/admin/approvals). Every request from the Psychology department that needs the HOD:
 * OD, staff leave, timetable changes, condonation, revaluation, supervisor and elective changes.
 * Left: the list, soonest due first. Right: the request, KAI's summary, the policy checks and the decision.
 */
export function Approvals() {
  const role = useAdminRole();
  const all = useApprovals();
  const list = all.filter((a) => visibleTo(role, a));
  const { approvalId } = useParams();
  const base = useActionHost();
  const host = { toast: base.toast, report: (it: Parameters<typeof base.report>[0], r: Parameters<typeof base.report>[1]) => base.report(it, r, applyApprovals(all)(it, r)) };
  const ctl = useRowActions(host);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const navigate = useNavigate();
  const [tab, setTabState] = useState<Tab>(savedTab);
  const [kind, setKind] = useState<'all' | ApKind>('all');
  const [toast, setToast] = useState<{ msg: string; undo?: () => void } | null>(null);
  const setTab = (t: Tab) => {
    savedTab = t;
    setTabState(t);
  };

  const kinds = [...new Set(list.map((a) => a.kind))];
  const shown = list.filter((a) => inTab(a, tab) && (kind === 'all' || a.kind === kind));
  const sel = approvalId ? (list.find((a) => a.id === approvalId) ?? shown[0]) : undefined;
  const count = (t: Tab) => list.filter((a) => inTab(a, t)).length;
  const open = (a: Approval) => navigate(`/admin/approvals/${a.id}`);

  const after = (a: Approval, msg: string) => {
    // Move on to the next request still to decide
    const next = shown.find((x) => x.id !== a.id && x.state === 'pending');
    setToast({ msg, undo: canUndo(a) ? () => undo(a) : undefined });
    if (next) navigate(`/admin/approvals/${next.id}`, { replace: true });
  };

  return (
    <div className={s.page}>
      <PageHeader
        title="Approvals"
        subtitle={role.id === 'dept' ? 'Requests from Psychology students and staff.' : 'Requests across the institution, soonest due first.'}
        kaiLine={false}
        actions={
          <Button variant="ai" to="/admin/kai/approvals">
            Clear today’s approvals with KAI
          </Button>
        }
      />

      {!sel && (
        <section className={s.tableCard} aria-label="Approvals">
          <Tabs<Tab>
            className={s.tabs}
            label="Approval views"
            value={tab}
            onChange={(t) => (setTab(t), setPicked(new Set()))}
            items={[
              { id: 'decide', label: 'To decide', count: count('decide') },
              { id: 'waiting', label: 'Waiting', count: count('waiting') },
              { id: 'decided', label: 'Decided', count: count('decided') },
            ]}
          />
          <div className={s.filter}>
            <SelectField<'all' | ApKind> label="Type" size="sm" value={kind} onChange={setKind} options={[{ value: 'all', label: 'All types' }, ...kinds.map((k) => ({ value: k, label: AP_KIND[k] }))]} />
            <Badge tone="neutral">Your limit {role.approveLimitLakh === Infinity ? 'none' : `₹${role.approveLimitLakh} lakh`}</Badge>
          </div>
          {tab === 'decide' && (
            <ActionBar
              count={picked.size}
              actions={approvalActions(
                role,
                shown.filter((a) => picked.has(a.id)),
              )}
              onClear={() => setPicked(new Set())}
              host={host}
            />
          )}
          <div className={tb.wrap}>
            <table className={tb.table} aria-label="Approvals">
              <thead>
                <tr>
                  {tab === 'decide' && (
                    <th style={{ width: 40 }}>
                      <Checkbox
                        aria-label="Select all"
                        checked={shown.length > 0 && shown.every((a) => picked.has(a.id))}
                        indeterminate={picked.size > 0 && !shown.every((a) => picked.has(a.id))}
                        onChange={() => setPicked(shown.every((a) => picked.has(a.id)) ? new Set() : new Set(shown.map((a) => a.id)))}
                      />
                    </th>
                  )}
                  <th>Request</th>
                  <th>From</th>
                  <th>Type</th>
                  <th>Amount</th>
                  <th>Due</th>
                  <th>Status</th>
                  <th style={{ width: 96 }}>
                    <span className="visually-hidden">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {shown.map((a) => {
                  const g = gateFor(role, a);
                  const st = stateOf(a);
                  return (
                    <Fragment key={a.id}>
                      <tr>
                        {tab === 'decide' && (
                          <td>
                            <Checkbox aria-label={`Select ${a.id}`} checked={picked.has(a.id)} onChange={() => setPicked((c) => (c.has(a.id) ? new Set([...c].filter((x) => x !== a.id)) : new Set(c).add(a.id)))} />
                          </td>
                        )}
                        <td>
                          <span className="label-md text-primary">{a.title}</span>
                          <span className="body-xs text-tertiary"> {a.id}</span>
                        </td>
                        <td className="body-sm">{a.who.name}</td>
                        <td className="body-sm">{AP_KIND[a.kind]}</td>
                        <td className="body-sm tabular">
                          {amountText(a)}
                          {a.state === 'pending' && g.needed && <span className="body-xs text-warning"> · over limit</span>}
                        </td>
                        <td className={`body-sm ${isOpen(a) && daysLeft(a) <= 1 ? 'text-warning' : ''}`}>{isOpen(a) ? dueText(a) : '—'}</td>
                        <td>
                          <Badge tone={st.tone}>{st.label}</Badge>
                        </td>
                        <td>
                          <RowActions rowId={a.id} label={a.id} ctl={ctl} onView={() => open(a)} actions={a.state === 'pending' ? approvalActions(role, [a]) : []} />
                        </td>
                      </tr>
                      <RowActionPanel rowId={a.id} colSpan={tab === 'decide' ? 8 : 7} ctl={ctl} />
                    </Fragment>
                  );
                })}
                {!shown.length && (
                  <tr>
                    <td colSpan={8} className={s.empty}>
                      {tab === 'decide' ? 'Nothing left to decide. Good work.' : tab === 'waiting' ? 'No requests are waiting for a reply.' : 'Nothing decided yet.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
      {sel && (
        <div className={s.layout}>
          <section className={s.listPane} aria-label="Requests">
            <div className={s.filter}>
              <Button size="sm" icon="chevron-left" onClick={() => navigate('/admin/approvals')}>
                All approvals
              </Button>
            </div>
            <Tabs<Tab>
              className={s.tabs}
              label="Approval views"
              value={tab}
              onChange={setTab}
              items={[
                { id: 'decide', label: 'To decide', count: count('decide') },
                { id: 'waiting', label: 'Waiting', count: count('waiting') },
                { id: 'decided', label: 'Decided', count: count('decided') },
              ]}
            />
            <div className={s.filter}>
              <SelectField<'all' | ApKind> label="Type" size="sm" value={kind} onChange={setKind} options={[{ value: 'all', label: 'All types' }, ...kinds.map((k) => ({ value: k, label: AP_KIND[k] }))]} />
            </div>
            <ul className={s.list}>
              {shown.map((a) => {
                const miss = failed(a).length;
                const soon = isOpen(a) && daysLeft(a) <= 1;
                return (
                  <li key={a.id}>
                    <button type="button" className={`${s.item} ${sel?.id === a.id ? s.itemOn : ''}`} aria-current={sel?.id === a.id || undefined} onClick={() => open(a)}>
                      <Avatar initials={a.who.initials} size="sm" />
                      <span className={s.itemMain}>
                        <span className={s.itemTitle}>{a.title}</span>
                        <span className={s.itemMeta}>
                          {a.who.name} · {AP_KIND[a.kind]}
                        </span>
                        <span className={s.itemMeta}>
                          {isOpen(a) ? (
                            <>
                              <span className={soon ? s.warn : undefined}>{dueText(a)}</span>
                              {miss > 0 && (
                                <span className={s.warn}>
                                  {' '}
                                  · {miss} check{miss === 1 ? '' : 's'} not met
                                </span>
                              )}
                            </>
                          ) : (
                            <span className={a.state === 'approved' ? s.ok : s.bad}>{a.state === 'approved' ? yesLabel(a) : stateOf(a).label}</span>
                          )}
                        </span>
                      </span>
                      <span className={s.itemView} aria-hidden="true">
                        <Icon name="eye" size={16} />
                        View
                      </span>
                    </button>
                  </li>
                );
              })}
              {!shown.length && <li className={s.empty}>{tab === 'decide' ? 'Nothing left to decide. Good work.' : tab === 'waiting' ? 'No requests are waiting for a reply.' : 'Nothing decided yet.'}</li>}
            </ul>
          </section>

          <Detail key={sel.id} a={sel} onDone={after} />
        </div>
      )}
      {host.toast}
      {toast && <Toast tone="success" message={toast.msg} action={toast.undo ? { label: 'Undo', onClick: () => (toast.undo!(), setToast(null)) } : undefined} onClose={() => setToast(null)} />}
    </div>
  );
}

function Detail({ a, onDone }: { a: Approval; onDone: (a: Approval, msg: string) => void }) {
  const [mode, setMode] = useState<null | 'info' | 'decline'>(null);
  const [text, setText] = useState('');
  const [reason, setReason] = useState(DECLINE_REASONS[0]);
  const first = a.who.name.replace(/^(Dr\.|Prof\.|Ms\.|Mr\.|Mrs\.)\s+/, '').split(' ')[0];
  const miss = failed(a);
  const role = useAdminRole();
  const gate = gateFor(role, a);

  const start = (m: 'info' | 'decline') => {
    setMode(m);
    setText(m === 'info' ? a.infoDraft : a.declineDraft.replace('{reason}', `Reason: ${reason.toLowerCase()}.`));
  };

  return (
    <section className={s.panel} aria-label={a.title}>
      <header className={s.head}>
        <p className={s.kicker}>
          {AP_KIND[a.kind]} · {a.id}
        </p>
        <h2 className={s.title}>{a.title}</h2>
        <div className={s.who}>
          <Avatar initials={a.who.initials} size="sm" />
          <span>
            <b>{a.who.name}</b> · {a.who.role} · {a.who.portal === 'student' ? 'Student portal' : 'Faculty portal'}
          </span>
        </div>
        <p className={s.meta}>
          Raised {a.raised} · Decide by {a.dueLabel} · {whoDecides(a)}
        </p>
      </header>

      {!isOpen(a) || a.state === 'info' ? (
        <div className={`${s.outcome} ${a.state === 'approved' ? s.outOk : a.state === 'declined' ? s.outBad : s.outWait}`}>
          <Icon name={a.state === 'approved' ? 'check' : a.state === 'declined' ? 'close' : 'clock'} size={16} />
          <span>
            {a.state === 'info' && a.decided?.tag
              ? `${a.decided.note} · ${a.decided.at.replace('Today, ', 'today at ')}`
              : a.state === 'info'
                ? `Waiting for ${first} to reply${a.decided ? ` · asked ${a.decided.at.replace('Today, ', 'today at ')}` : ''}`
                : `${a.state === 'approved' ? yesLabel(a) : STATE[a.state].label}${a.decided ? ` by ${a.decided.by === HOD.name ? 'you' : a.decided.by} · ${a.decided.at}` : ''}${a.state === 'approved' && !mine(a) ? ` · now with the ${a.approver}` : ''}${a.decided?.note && a.state === 'declined' ? ` · ${a.decided.note}` : ''}`}
          </span>
          {canUndo(a) && (
            <button type="button" className={s.link} onClick={() => undo(a)}>
              Undo
            </button>
          )}
        </div>
      ) : null}

      <h3 className={s.h}>Summary</h3>
      <p className={s.body}>{a.summary}</p>

      <h3 className={s.h}>Details</h3>
      <dl className={s.facts}>
        {a.facts.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>

      {a.checks.length > 0 && (
        <>
          <h3 className={s.h}>Policy checks</h3>
          <ul className={s.checks}>
            {a.checks.map((c) => (
              <li key={c.text} className={c.ok ? s.ok : s.warn}>
                <Icon name={c.ok ? 'check' : 'alert'} size={16} />
                <span>{c.text}</span>
              </li>
            ))}
          </ul>
          <p className={s.policy}>{a.policy}</p>
        </>
      )}

      <h3 className={s.h}>{mine(a) ? 'If you approve' : 'If you recommend'}</h3>
      <p className={s.body}>{mine(a) ? a.after : `It goes to the ${a.approver} with your recommendation. Once they approve, the request closes: ${a.after}`}</p>

      {isOpen(a) && (
        <div className={s.decide}>
          {mode ? (
            <div className={s.compose}>
              <p className={s.composeHead}>{mode === 'info' ? `Ask ${first} for information` : `Decline and tell ${first} why`}</p>
              {mode === 'decline' && (
                <SelectField
                  label="Reason"
                  size="sm"
                  value={reason}
                  onChange={(r) => {
                    setReason(r);
                    setText(a.declineDraft.replace('{reason}', `Reason: ${r.toLowerCase()}.`));
                  }}
                  options={DECLINE_REASONS.map((r) => ({ value: r, label: r }))}
                />
              )}
              <TextArea aria-label="Message" rows={6} value={text} onChange={(e) => setText(e.target.value)} />
              <div className={s.actions}>
                <Button
                  variant={mode === 'decline' ? 'danger' : 'primary'}
                  disabled={!text.trim()}
                  onClick={() => {
                    if (mode === 'info') {
                      askInfo(a, text);
                      onDone(a, `Message sent to ${first}`);
                    } else {
                      decline(a, reason, text);
                      onDone(a, `Declined · ${first} is told why`);
                    }
                    setMode(null);
                  }}
                >
                  {mode === 'info' ? 'Send' : 'Decline and send'}
                </Button>
                <Button onClick={() => setMode(null)}>Cancel</Button>
              </div>
            </div>
          ) : (
            <>
              {miss.length > 0 && (
                <p className={s.hold}>
                  <Icon name="alert" size={16} />
                  {miss.length === 1 ? 'One check isn’t met.' : `${miss.length} checks aren’t met.`} You can still {mine(a) ? 'approve' : 'recommend it'}, or ask {first} first.
                </p>
              )}
              <div className={s.actions}>
                <Button
                  variant="primary"
                  icon="check"
                  onClick={() => {
                    if (gate.needed) {
                      forward(a, gate.approver ?? 'Chairman');
                      onDone(a, `Forwarded to ${gate.approver}`);
                      return;
                    }
                    approve(a);
                    onDone(a, mine(a) ? `Approved · ${first} is notified` : `Recommended · sent to the ${a.approver}`);
                  }}
                >
                  {gate.needed ? `Forward to ${gate.approver}` : mine(a) ? 'Approve' : `Recommend to the ${a.approver}`}
                </Button>
                <Button icon="message" onClick={() => start('info')}>
                  Ask for information
                </Button>
                <Button icon="close" onClick={() => start('decline')}>
                  Decline
                </Button>
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}
