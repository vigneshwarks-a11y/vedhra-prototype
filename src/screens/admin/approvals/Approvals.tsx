import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Avatar, type BadgeTone } from '@/components/primitives';
import { PageHeader, SelectField, Tabs, TextArea, Toast } from '@/components/controls';
import { AP_KIND, DECLINE_REASONS, HOD, type ApKind } from '@/data/admin/approvals.sample';
import { approve, askInfo, canUndo, daysLeft, decline, dueText, failed, isOpen, mine, undo, useApprovals, yesLabel, type Approval, type ApState } from './store';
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

/** “You decide” or “You recommend · the Principal approves” */
export const whoDecides = (a: Approval) => (mine(a) ? 'You decide' : `You recommend · the ${a.approver} decides`);

/**
 * HOD · Approvals (/admin/approvals). Every request from the Psychology department that needs the HOD:
 * OD, staff leave, timetable changes, condonation, revaluation, supervisor and elective changes.
 * Left: the list, soonest due first. Right: the request, KAI's summary, the policy checks and the decision.
 */
export function Approvals() {
  const list = useApprovals();
  const { approvalId } = useParams();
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
  const sel = list.find((a) => a.id === approvalId) ?? shown[0];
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
        subtitle="Requests from Psychology students and staff. You decide most of them; the rest go on to the Principal or the Controller with your recommendation."
        kaiLine={false}
        actions={
          <Button variant="ai" to="/admin/kai/approvals">
            Clear today’s approvals with KAI
          </Button>
        }
      />

      <div className={s.layout}>
        <section className={s.listPane} aria-label="Requests">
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
            <SelectField<'all' | ApKind>
              label="Type"
              size="sm"
              value={kind}
              onChange={setKind}
              options={[{ value: 'all', label: 'All types' }, ...kinds.map((k) => ({ value: k, label: AP_KIND[k] }))]}
            />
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
                            {miss > 0 && <span className={s.warn}> · {miss} check{miss === 1 ? '' : 's'} not met</span>}
                          </>
                        ) : (
                          <span className={a.state === 'approved' ? s.ok : s.bad}>{a.state === 'approved' ? yesLabel(a) : STATE[a.state].label}</span>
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
            {!shown.length && (
              <li className={s.empty}>
                {tab === 'decide' ? 'Nothing left to decide. Good work.' : tab === 'waiting' ? 'No requests are waiting for a reply.' : 'Nothing decided yet.'}
              </li>
            )}
          </ul>
        </section>

        {sel ? <Detail key={sel.id} a={sel} onDone={after} /> : <section className={s.panel} />}
      </div>
      {toast && <Toast tone="success" message={toast.msg} action={toast.undo ? { label: 'Undo', onClick: () => (toast.undo!(), setToast(null)) } : undefined} onClose={() => setToast(null)} />}
    </div>
  );
}

function Detail({ a, onDone }: { a: Approval; onDone: (a: Approval, msg: string) => void }) {
  const [mode, setMode] = useState<null | 'info' | 'decline'>(null);
  const [text, setText] = useState('');
  const [reason, setReason] = useState(DECLINE_REASONS[0]);
  const first = a.who.name.replace(/^(Dr\.|Prof\.)\s+/, '').split(' ')[0];
  const miss = failed(a);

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
            {a.state === 'info'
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
                    approve(a);
                    onDone(a, mine(a) ? `Approved · ${first} is notified` : `Recommended · sent to the ${a.approver}`);
                  }}
                >
                  {mine(a) ? 'Approve' : `Recommend to the ${a.approver}`}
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
