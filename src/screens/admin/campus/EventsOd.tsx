import { Pager, usePaged } from '@/components/Pager';
import { Fragment, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Checkbox } from '@/components/Checkbox';
import { ActionBar } from '@/screens/admin/kit/ActionBar';
import { RowActions, RowActionPanel, useRowActions } from '@/screens/admin/kit/RowActions';
import { useActionHost } from '@/screens/admin/kit/useActionHost';
import { odActions, pairsOf, useCredited, withOdEffects } from './eventOdActions';
import { Button } from '@/components/Button';
import { Badge } from '@/components/primitives';
import tb from '@/components/table.module.css';
import { PageHeader, Tabs } from '@/components/controls';
import { KaiNudge, StatStrip } from '@/components/composites';
import { TT_TODAY } from '@/data/admin/academics.sample';
import { useActivities, type Activity } from '@/data/studentActivities.sample';
import { useOdRules } from '@/store/odRules';
import { classesMissed, dayLabel, eventsFrom, isPast, proofDueDate, proofOverdue, proofToCheck, teachersAffected, waitingForMe, type EventRow } from './eventOd';
import p from '../people/people.module.css';
import c from './campus.module.css';

type Tab = 'needs' | 'upcoming' | 'past';
export const KIND: Record<Activity['kind'], string> = {
  event: 'Event',
  sport: 'Sport',
  club: 'Club',
};

/** What the event needs from the HOD, in order: decisions, overdue proof, proof due, others' decisions, done */
export function eventStatus(e: EventRow) {
  const mine = e.acts.filter(waitingForMe).length;
  const overdue = e.acts.filter((a) => proofOverdue(e, a)).length;
  const check = e.acts.filter(proofToCheck).length;
  const due = e.acts.filter((a) => a.proof === 'due').length;
  const others = e.acts.filter((a) => a.od === 'pending' && !waitingForMe(a));
  if (mine)
    return {
      needs: true,
      badge: <Badge tone="warning">{mine} waiting for you</Badge>,
    };
  if (check)
    return {
      needs: true,
      badge: (
        <Badge tone="warning">
          {check} {check === 1 ? 'proof' : 'proofs'} to check
        </Badge>
      ),
    };
  if (overdue)
    return {
      needs: true,
      badge: <Badge tone="danger">Proof overdue from {overdue}</Badge>,
    };
  if (due)
    return {
      needs: false,
      badge: <Badge tone="info">Proof due {dayLabel(proofDueDate(e))}</Badge>,
    };
  if (others.length)
    return {
      needs: false,
      badge: <Badge>With the {others[0].approver}</Badge>,
    };
  if (isPast(e)) return { needs: false, badge: <Badge tone="success">Done</Badge> };
  return { needs: false, badge: <Badge tone="success">OD decided</Badge> };
}

/**
 * HOD · Campus life · Events and OD (/admin/campus/events). Every event, sport or camp Psychology students are going
 * to, with the classes they'll miss and their OD days. The HOD approves department-event OD (in bulk or one by one),
 * sends over-cap requests to the Principal, and after the event checks the proof came in. Decisions show on the
 * teachers' Student activities page. Rows open the event as its own page (EventOdDetail). One “… with KAI” button.
 */
export function EventsOd() {
  const acts = useActivities();
  useOdRules();
  const [tab, setTab] = useState<Tab>('needs');
  const navigate = useNavigate();
  const openEvent = (e: EventRow) => navigate(`/admin/campus/events/${encodeURIComponent(e.key)}`);

  const events = eventsFrom(acts);
  const lists: Record<Tab, EventRow[]> = {
    needs: events.filter((e) => eventStatus(e).needs),
    upcoming: events.filter((e) => !isPast(e)),
    past: events.filter(isPast).reverse(),
  };
  const waiting = acts.filter(waitingForMe).length;
  const overdue = events.reduce((n, e) => n + e.acts.filter((a) => proofOverdue(e, a)).length, 0);
  const toCheck = acts.filter(proofToCheck).length;
  const awayWeek = new Set(events.filter((e) => e.dates.some((d) => d >= TT_TODAY && d <= '2026-11-29')).flatMap((e) => e.acts.filter((a) => a.od !== 'declined').map((a) => a.studentId))).size;

  const paged = usePaged(lists[tab], [tab]);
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
  const picked = lists[tab].filter((e) => sel.has(e.key));
  const allOn = paged.rows.length > 0 && paged.rows.every((e) => sel.has(e.key));

  return (
    <div className={p.page}>
      <PageHeader
        title="Events and OD"
        subtitle="Events, sports and camps Psychology students are going to. OD you decide here shows on the teachers’ Student activities page."
        kaiLine={false}
        actions={
          <Button variant="ai" to="/admin/kai/event-od">
            Approve event OD with KAI
          </Button>
        }
      />
      {waiting > 0 && (
        <KaiNudge
          title={`${waiting} OD ${waiting === 1 ? 'request is' : 'requests are'} waiting for you${overdue ? ` and ${overdue} proof ${overdue === 1 ? 'is' : 'are'} overdue` : ''}`}
          line="KAI has checked each against your OD rules and the classes students would miss. Approve the clean ones in one go and look only at the exceptions."
          action={
            <Button variant="ai" to="/admin/kai/event-od">
              Review with KAI
            </Button>
          }
        />
      )}
      <StatStrip
        variant="compact"
        label="Events and OD summary"
        stats={[
          {
            label: 'OD requests waiting for you',
            value: String(waiting),
            tone: waiting ? 'warning' : undefined,
          },
          {
            label: 'Proof overdue',
            value: String(overdue),
            tone: overdue ? 'danger' : undefined,
          },
          {
            label: 'Proofs to check',
            value: String(toCheck),
            tone: toCheck ? 'warning' : undefined,
          },
          { label: 'Students away this week', value: String(awayWeek) },
        ]}
      />
      <section className={p.card} aria-label="Events">
        <Tabs<Tab>
          className={p.tabs}
          label="Which events"
          value={tab}
          onChange={(t) => (setTab(t), setSel(new Set()))}
          items={[
            { id: 'needs', label: 'Needs you', count: lists.needs.length },
            { id: 'upcoming', label: 'Upcoming', count: lists.upcoming.length },
            { id: 'past', label: 'Past', count: lists.past.length },
          ]}
        />
        <ActionBar count={picked.length} actions={odActions(pairsOf(picked), credited)} onClear={() => setSel(new Set())} host={host} />
        <table className={tb.table} aria-label="Events">
          <thead>
            <tr>
              <th scope="col" style={{ width: 40 }}>
                <Checkbox
                  aria-label="Select all events on this page"
                  checked={allOn}
                  indeterminate={!allOn && paged.rows.some((e) => sel.has(e.key))}
                  onChange={() => setSel(allOn ? new Set() : new Set(paged.rows.map((e) => e.key)))}
                />
              </th>
              <th scope="col">Event</th>
              <th scope="col">When</th>
              <th scope="col">Students</th>
              <th scope="col">Classes missed</th>
              <th scope="col">Status</th>
              <th scope="col">
                <span className="visually-hidden">Action</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {paged.rows.map((e, ei) => {
              const missed = e.acts.reduce((n, a) => n + classesMissed(e, a.studentId).length, 0);
              return (
                <Fragment key={e.key}>
                  <tr className={tb.clickable} tabIndex={0} aria-label={`${e.title}. Open`} onClick={() => openEvent(e)} onKeyDown={(ev) => (ev.key === 'Enter' || ev.key === ' ') && (ev.preventDefault(), openEvent(e))}>
                    <td onClick={(ev) => ev.stopPropagation()}>
                      <Checkbox aria-label={`Select ${e.title}`} checked={sel.has(e.key)} onChange={() => toggle(e.key)} />
                    </td>
                    <td>
                      <span className={p.rowMain}>
                        <span className={p.rowTitle}>{e.title}</span>
                        <span className={p.rowMeta}>
                          {KIND[e.kind]} · {e.org} · {e.place}
                        </span>
                      </span>
                    </td>
                    <td className={c.nowrap}>{e.dates.map(dayLabel).join(', ')}</td>
                    <td>{e.acts.length}</td>
                    <td>{missed ? `${missed} · ${teachersAffected(e).join(', ')}` : <span className={p.muted}>None</span>}</td>
                    <td>{eventStatus(e).badge}</td>
                    <td className={p.actionCell}>
                      {(() => {
                        const acts = odActions(pairsOf([e]), credited);
                        return (
                          <span style={{ display: 'inline-block', marginRight: acts.length ? 0 : 36 }}>
                            <RowActions rowId={e.key} label={e.title} ctl={ctl} up={ei >= paged.rows.length - 2 && paged.rows.length > 2} onView={() => openEvent(e)} actions={acts} />
                          </span>
                        );
                      })()}
                    </td>
                  </tr>
                  <RowActionPanel rowId={e.key} colSpan={7} ctl={ctl} />
                </Fragment>
              );
            })}
            {!lists[tab].length && (
              <tr>
                <td colSpan={7} className={p.empty}>
                  {tab === 'needs' ? 'Nothing needs you. New OD requests, proofs to check and overdue proof show up here.' : 'No events.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
        <Pager paged={paged} noun="events" />
      </section>
      {host.toast}
    </div>
  );
}
