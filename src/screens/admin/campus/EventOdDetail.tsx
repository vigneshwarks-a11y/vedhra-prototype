import { Fragment, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon, type IconName } from '@/components/Icon';
import { Pager, usePaged } from '@/components/Pager';
import tb from '@/components/table.module.css';
import { Avatar, Badge } from '@/components/primitives';
import { BackLink, SelectField, Toast } from '@/components/controls';
import { Checkbox } from '@/components/Checkbox';
import { ActionBar } from '@/screens/admin/kit/ActionBar';
import { RowActions, RowActionPanel, useRowActions } from '@/screens/admin/kit/RowActions';
import { useActionHost } from '@/screens/admin/kit/useActionHost';
import { NextSteps } from '@/screens/admin/academics/nextSteps';
import { odActions, pairsOf, useCredited, withOdEffects } from './eventOdActions';
import { Card } from '@/components/composites';
import { useActivities, type Activity } from '@/data/studentActivities.sample';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { useOdRules } from '@/store/odRules';
import {
  approveOd,
  askForDoc,
  canApprove,
  classesMissed,
  dayLabel,
  declineOd,
  docMissing,
  eventsFrom,
  markProof,
  overCap,
  proofDueDate,
  proofOverdue,
  proofPath,
  proofToCheck,
  remindProof,
  studentOf,
  teachersAffected,
  toPrincipal,
  usedAfter,
  waitingForMe,
  whenLabel,
} from './eventOd';
import { eventStatus, KIND } from './EventsOd';
import p from '../people/people.module.css';
import c from './campus.module.css';

/**
 * HOD · Campus life · one event (/admin/campus/events/:eventKey), a full page. Who's going, the classes they miss,
 * their OD days, and the decision or proof check for each; bulk approve and proof reminders in the header.
 */
export function EventOdDetail() {
  const { eventKey } = useParams();
  const acts = useActivities();
  const rules = useOdRules();
  const e = eventsFrom(acts).find((x) => x.key === eventKey);
  usePageBreadcrumb(`Events and OD / ${e?.title ?? 'Event'}`);
  const [toast, setToast] = useState<{ msg: string; undo?: () => void } | null>(null);
  const onToast = setToast;
  const [declining, setDeclining] = useState<Activity | null>(null);
  const paged = usePaged(e?.acts ?? [], [eventKey]);
  const credited = useCredited();
  const host = withOdEffects(useActionHost());
  const ctl = useRowActions(host);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const toggle = (k: string) =>
    setSel((c) => {
      const n = new Set(c);
      if (n.has(k)) n.delete(k);
      else n.add(k);
      return n;
    });
  if (!e) return <Navigate to="/admin/campus/events" replace />;
  const eligible = e.acts.filter((a) => canApprove(e, a));
  const overdue = e.acts.filter((a) => proofOverdue(e, a));
  const due = e.acts.filter((a) => a.proof === 'due');
  const toCheck = e.acts.filter(proofToCheck);
  const decided = e.acts.filter((a) => a.od === 'approved' || a.od === 'declined');
  const teachers = teachersAffected(
    e,
    e.acts.filter((a) => a.od === 'approved'),
  );
  const name = (a: Activity) => studentOf(a.studentId)?.name ?? a.studentId;

  const status = (a: Activity) => {
    if (a.proof === 'received') return <Badge tone="success">{credited.has(a.id) ? 'Proof accepted, attendance credited' : 'Proof accepted'}</Badge>;
    if (a.proof === 'submitted') return <Badge tone="warning">Proof to check</Badge>;
    if (a.proof === 'lapsed') return <Badge tone="danger">Lapsed, no proof</Badge>;
    if (a.proof === 'due')
      return a.proofAsk ? <Badge tone="info">Asked for a new copy</Badge> : proofOverdue(e, a) ? <Badge tone="danger">Proof overdue{a.reminded ? ', reminded' : ''}</Badge> : <Badge tone="info">Proof due</Badge>;
    if (a.od === 'approved') return <Badge tone="success">{credited.has(a.id) ? 'OD approved, attendance credited' : 'OD approved'}</Badge>;
    if (a.od === 'declined') return <Badge tone="danger">Declined</Badge>;
    if (waitingForMe(a))
      return docMissing(a) ? (
        <Badge tone="warning">{a.reminded ? 'Asked for the letter' : 'Letter missing'}</Badge>
      ) : overCap(e, a) ? (
        <Badge tone="warning">Over the cap</Badge>
      ) : (
        <Badge tone="warning">Waiting for you</Badge>
      );
    return <Badge>With the {a.approver}</Badge>;
  };
  /** One row action: icon + label, text-link style (danger for Decline / Let it lapse) */
  const act = (icon: IconName, label: string, onClick: () => void, danger = false) => (
    <button key={label} type="button" className={`${p.link} ${p.iconLink} ${danger ? c.dangerLink : ''}`} onClick={onClick}>
      <Icon name={icon} size={16} />
      {label}
    </button>
  );
  const actions = (a: Activity) => {
    if (waitingForMe(a) && docMissing(a))
      return [!a.reminded && act('mail', 'Ask for it', () => onToast({ msg: `Asked ${name(a)} for the letter`, undo: askForDoc(e, a.id) })), act('close', 'Decline', () => setDeclining(a), true)];
    if (waitingForMe(a))
      return overCap(e, a)
        ? [act('send', 'Send to the Principal', () => onToast({ msg: `${name(a)}’s request sent to the Principal`, undo: toPrincipal(e, a.id) }))]
        : [act('check', 'Approve', () => onToast({ msg: `OD approved for ${name(a)}`, undo: approveOd(e, [a.id]) })), act('close', 'Decline', () => setDeclining(a), true)];
    if (a.proofFile && a.proof !== 'lapsed')
      return [
        <Link key="proof" to={proofPath(e, a)} className={`${p.link} ${p.iconLink}`}>
          <Icon name="eye" size={16} />
          {a.proof === 'submitted' ? 'Check proof' : 'View proof'}
        </Link>,
      ];
    if (a.proof === 'due')
      return [
        act('file', 'Received on paper', () => onToast({ msg: `Paper proof from ${name(a)} accepted`, undo: markProof(e, [a.id], 'received') })),
        proofOverdue(e, a) && rules.lapse === 'absent' && act('close', 'Let it lapse', () => onToast({ msg: `${name(a)}’s OD lapsed; the day counts as absent`, undo: markProof(e, [a.id], 'lapsed') }), true),
      ];
    return [];
  };
  /** One line under the status: why it's in this state */
  const why = (a: Activity) => {
    if (waitingForMe(a) && docMissing(a)) return a.reminded ? 'Waiting for the organiser’s letter' : 'Organiser’s letter not uploaded';
    if (waitingForMe(a) && overCap(e, a)) return `Goes over the ${rules.cap}-day cap · the Principal decides`;
    if (a.proof === 'submitted') return 'Uploaded · check it against the event';
    if (a.proof === 'due' && proofOverdue(e, a)) return `Was due ${dayLabel(proofDueDate(e))}`;
    if (a.proof === 'due') return `Due by ${dayLabel(proofDueDate(e))}`;
    return '';
  };

  const remind = overdue.filter((a) => !a.reminded);
  const pairs = pairsOf([e]);
  const picked = pairs.filter((x) => sel.has(x.a.id));
  const allOn = paged.rows.length > 0 && paged.rows.every((a) => sel.has(a.id));

  return (
    <div className={p.page}>
      <BackLink to="/admin/campus/events">Events and OD</BackLink>

      <Card className={p.recordHead}>
        <div className={p.recordTitle}>
          <h1 className="heading-xl text-primary">{e.title}</h1>
          <p className="body-md text-secondary">
            {KIND[e.kind]} · {e.org} · {e.place} · {whenLabel(e)}
          </p>
          <span className={p.badges}>{eventStatus(e).badge}</span>
        </div>
        <span className={p.rowActions}>
          {remind.length > 0 && (
            <Button
              onClick={() =>
                onToast({
                  msg: `Reminder sent to ${remind.length} students`,
                  undo: remindProof(
                    e,
                    remind.map((a) => a.id),
                  ),
                })
              }
            >
              Remind {remind.length}
            </Button>
          )}
          {eligible.length > 0 && (
            <Button
              variant="primary"
              onClick={() =>
                onToast({
                  msg: `OD approved for ${eligible.length} students · teachers can see it`,
                  undo: approveOd(
                    e,
                    eligible.map((a) => a.id),
                  ),
                })
              }
            >
              Approve OD for {eligible.length}
            </Button>
          )}
        </span>
      </Card>

      <dl className={c.eventFacts}>
        {(
          [
            ['When', whenLabel(e)],
            ['Where', e.place],
            ['Organiser', e.org],
            ['OD rule', `${rules.cap} days a semester · proof within ${rules.proofDays} ${rules.proofDays === 1 ? 'day' : 'days'}${e.acts[0]?.proofAfter ? ` (by ${dayLabel(proofDueDate(e))})` : ''}`],
          ] as [string, string][]
        ).map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>

      <section className={p.card} aria-labelledby="ev-students">
        <div className={c.tableHead}>
          <h2 id="ev-students" className={p.h}>
            Students
          </h2>
          <span className={p.rowMeta}>
            {decided.length} of {e.acts.length} decided
            {toCheck.length ? ` · ${toCheck.length} ${toCheck.length === 1 ? 'proof' : 'proofs'} to check` : ''}
            {due.length ? ` · proof due from ${due.length}` : ''}
          </span>
        </div>
        <ActionBar count={picked.length} actions={odActions(picked, credited)} onClear={() => setSel(new Set())} host={host} />
        <table className={tb.table} aria-label="Students going">
          <thead>
            <tr>
              <th scope="col" style={{ width: 40 }}>
                <Checkbox
                  aria-label="Select all students on this page"
                  checked={allOn}
                  indeterminate={!allOn && paged.rows.some((a) => sel.has(a.id))}
                  onChange={() => setSel(allOn ? new Set() : new Set(paged.rows.map((a) => a.id)))}
                />
              </th>
              <th scope="col">Student</th>
              <th scope="col">Classes missed</th>
              <th scope="col">OD days</th>
              <th scope="col">Status</th>
              <th scope="col">
                <span className="visually-hidden">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {paged.rows.map((a, ai) => {
              const st = studentOf(a.studentId);
              const miss = classesMissed(e, a.studentId);
              const after = usedAfter(e, a);
              const over = overCap(e, a) && a.od === 'pending';
              const w = why(a);
              return (
                <Fragment key={a.id}>
                  <tr>
                    <td>
                      <Checkbox aria-label={`Select ${name(a)}`} checked={sel.has(a.id)} onChange={() => toggle(a.id)} />
                    </td>
                    <td>
                      <span className={p.cell}>
                        <Avatar initials={st?.initials ?? '?'} size="sm" />
                        <span className={p.rowMain}>
                          <span className={`${p.rowTitle} ${c.nowrap}`}>{name(a)}</span>
                          <span className={p.rowMeta}>{st?.roll ?? ''}</span>
                        </span>
                      </span>
                    </td>
                    <td>
                      {miss.length ? (
                        <span className={c.chips}>
                          {miss.map((m) => (
                            <span key={`${m.code}${m.start}`} className={c.chip}>
                              {m.code} · {m.start}
                            </span>
                          ))}
                        </span>
                      ) : (
                        <span className={p.muted}>None</span>
                      )}
                    </td>
                    <td>
                      <span className={c.meter}>
                        <span className={`body-sm tabular ${over ? p.bad : ''}`}>
                          {a.od === 'pending' ? `${a.odUsed} → ${after}` : after} of {rules.cap}
                        </span>
                        <span className={`${c.meterBar} ${over ? c.meterOver : ''}`} aria-hidden="true">
                          <span style={{ width: `${Math.min(100, (a.odUsed / rules.cap) * 100)}%` }} />
                          {a.od === 'pending' && <span className={c.meterAdd} style={{ width: `${Math.min(100, ((after - a.odUsed) / rules.cap) * 100)}%` }} />}
                        </span>
                      </span>
                    </td>
                    <td>
                      <span className={c.statusCell}>
                        {status(a)}
                        {w && <span className={p.rowMeta}>{w}</span>}
                      </span>
                    </td>
                    <td className={p.actionCell}>
                      <span className={p.rowActions}>
                        {actions(a)}
                        <RowActions rowId={a.id} label={name(a)} ctl={ctl} up={ai >= paged.rows.length - 2 && paged.rows.length > 2} actions={odActions([{ e, a }], credited)} />
                      </span>
                    </td>
                  </tr>
                  <RowActionPanel rowId={a.id} colSpan={6} ctl={ctl} />
                </Fragment>
              );
            })}
          </tbody>
        </table>
        <Pager paged={paged} noun="students" />
        {teachers.length > 0 && (
          <p className={`${p.formNote} ${c.tableFoot}`}>
            {teachers.join(', ')} {teachers.length === 1 ? 'sees' : 'see'} the approved OD on Student activities; it counts as present.{' '}
            <Link to="/activities" className={p.link}>
              See it as Dr. Mallika K
            </Link>
          </p>
        )}
      </section>

      <NextSteps actions={odActions(pairs, credited)} host={host} hint="What is still open on this event. Open one to do it here." />
      {declining && (
        <DeclineDialog
          who={name(declining)}
          onClose={() => setDeclining(null)}
          onDecline={(reason) => {
            onToast({
              msg: `OD declined for ${name(declining)}; they’ve been told why`,
              undo: declineOd(e, declining.id, reason),
            });
            setDeclining(null);
          }}
        />
      )}
      {host.toast}
      {toast && (
        <Toast
          tone="success"
          message={toast.msg}
          action={
            toast.undo
              ? {
                  label: 'Undo',
                  onClick: () => (toast.undo!(), setToast(null)),
                }
              : undefined
          }
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
}

const REASONS = ['No letter from the organisers yet', 'Clashes with an internal assessment', 'Attendance is already below 75%', 'Not a recognised event for OD'];

function DeclineDialog({ who, onClose, onDecline }: { who: string; onClose: () => void; onDecline: (reason: string) => void }) {
  const [reason, setReason] = useState(REASONS[0]);
  return (
    <section className={`${p.card} ${p.cardPad}`} aria-label={`Decline ${who}’s OD`}>
      <h2 className={p.h}>Decline {who}’s OD</h2>
      <label className={p.field}>
        <span className={p.fieldLabel}>Reason</span>
        <SelectField<string> label="Reason" value={reason} onChange={setReason} options={REASONS.map((r) => ({ value: r, label: r }))} />
      </label>
      <div className={p.formActions}>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="danger" onClick={() => onDecline(reason)}>
          Decline and tell them
        </Button>
      </div>
    </section>
  );
}
