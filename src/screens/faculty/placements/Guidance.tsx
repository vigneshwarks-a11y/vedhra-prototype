import { Fragment, useCallback, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { InfoTip } from '@/components/InfoTip';
import { Avatar, Badge } from '@/components/primitives';
import { Chip, EmptyState, PageHeader, Tabs, TextArea, Toast } from '@/components/controls';
import t from '@/components/table.module.css';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { NEXT_STEPS, PAST, REQUESTS, TO_RECORD, UPCOMING, type GuidanceRequest, type Session } from '@/data/internships.sample';
import s from './guidance.module.css';

type Tab = 'requests' | 'upcoming' | 'record' | 'past';
const TABS: Tab[] = ['requests', 'upcoming', 'record', 'past'];

/** Faculty · Placements · Guidance (Ken42 Mentoring): requests to accept, sessions ahead, outcomes to record, past sessions. */
export function Guidance() {
  usePageBreadcrumb('Placements / Guidance');
  const [params, setParams] = useSearchParams();
  const raw = params.get('tab') as Tab | null;
  const tab: Tab = raw && TABS.includes(raw) ? raw : 'requests';
  const [requests, setRequests] = useState(REQUESTS);
  const [upcoming, setUpcoming] = useState(UPCOMING);
  const [toRecord, setToRecord] = useState(TO_RECORD);
  const [past, setPast] = useState(PAST);
  const [open, setOpen] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; undo?: () => void } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);

  const setTab = (id: Tab) => {
    setOpen(null);
    setParams(id === 'requests' ? {} : { tab: id }, { replace: true });
  };
  const snapshot = () => {
    const b = { requests, upcoming, toRecord, past };
    return () => {
      setRequests(b.requests);
      setUpcoming(b.upcoming);
      setToRecord(b.toRecord);
      setPast(b.past);
    };
  };

  const accept = (r: GuidanceRequest, slot: string) => {
    const undo = snapshot();
    setRequests((l) => l.filter((x) => x.id !== r.id));
    if (r.kind === 'session') {
      setUpcoming((l) => [...l, { id: `s-${r.id}`, mentee: { name: r.name, initials: r.initials, roll: r.roll } as Session['mentee'], topic: r.topic, when: slot, mode: 'In person', place: 'Cabin 214' }]);
    }
    setToast({ message: r.kind === 'mentor' ? `${r.name} added as a mentee · first chat ${slot}` : `Booked ${slot} with ${r.name}`, undo });
  };
  const decline = (r: GuidanceRequest, reason: string) => {
    const undo = snapshot();
    setRequests((l) => l.filter((x) => x.id !== r.id));
    setToast({ message: reason ? `Declined · ${r.name} will see your reason` : `Declined · ${r.name} will be told`, undo });
  };
  const record = (x: Session, notes: string, next: string) => {
    const undo = snapshot();
    setToRecord((l) => l.filter((y) => y.id !== x.id));
    setPast((l) => [{ ...x, when: x.when.split(' · ')[0].replace(/^\w+ /, ''), notes, next }, ...l]);
    setOpen(null);
    setToast({ message: `Session with ${x.mentee.name} recorded`, undo });
  };

  return (
    <div className={s.page}>
      <PageHeader title="Guidance" kaiLine={false} />
      <Tabs<Tab>
        label="Guidance"
        value={tab}
        onChange={setTab}
        items={[
          { id: 'requests', label: 'Requests', count: requests.length },
          { id: 'upcoming', label: 'Upcoming', count: upcoming.length },
          { id: 'record', label: 'To record', count: toRecord.length },
          { id: 'past', label: 'Past', count: past.length },
        ]}
      />

      {tab === 'requests' &&
        (requests.length === 0 ? (
          <EmptyState icon="check" title="No requests waiting" />
        ) : (
          <ul className={s.grid} aria-label="Requests">
            {requests.map((r) => (
              <RequestCard key={r.id} r={r} busy={upcoming.map((u) => u.when)} onAccept={accept} onDecline={decline} />
            ))}
          </ul>
        ))}

      {tab === 'upcoming' &&
        (upcoming.length === 0 ? (
          <EmptyState icon="calendar" title="No sessions booked" />
        ) : (
          <div className={`${t.wrap} ${s.tableScroll}`}>
            <table className={t.table}>
              <thead>
                <tr>
                  <th scope="col">Mentee</th>
                  <th scope="col">Topic</th>
                  <th scope="col">When</th>
                  <th scope="col">Where</th>
                </tr>
              </thead>
              <tbody>
                {upcoming.map((x) => (
                  <tr key={x.id}>
                    <td>{menteeCell(x)}</td>
                    <td>{x.topic}</td>
                    <td>{x.when}</td>
                    <td>
                      <span className={s.person}>
                        <Badge tone="info">{x.mode}</Badge>
                        <span className={s.muted}>{x.place}</span>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}

      {tab === 'record' &&
        (toRecord.length === 0 ? (
          <EmptyState icon="check" title="Every session is recorded" />
        ) : (
          <div className={`${t.wrap} ${s.tableScroll}`}>
            <table className={t.table}>
              <thead>
                <tr>
                  <th scope="col">Mentee</th>
                  <th scope="col">Topic</th>
                  <th scope="col">When</th>
                  <th scope="col">Status</th>
                  <th scope="col" className={s.actionsCol}>
                    <span className={s.sr}>Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {toRecord.map((x) => {
                  const isOpen = open === x.id;
                  return (
                    <Fragment key={x.id}>
                      <tr>
                        <td>{menteeCell(x)}</td>
                        <td>{x.topic}</td>
                        <td>{x.when}</td>
                        <td>
                          <Badge tone="warning">Not recorded</Badge>
                        </td>
                        <td className={s.actionsCol}>
                          <Button size="sm" icon={isOpen ? 'close' : 'edit'} aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : x.id)}>
                            {isOpen ? 'Close' : 'Record'}
                          </Button>
                        </td>
                      </tr>
                      {isOpen && (
                        <tr>
                          <td colSpan={5} className={s.formCell}>
                            <RecordForm session={x} onSave={record} />
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        ))}

      {tab === 'past' && (
        <div className={`${t.wrap} ${s.tableScroll}`}>
          <table className={t.table}>
            <thead>
              <tr>
                <th scope="col">Mentee</th>
                <th scope="col">Topic</th>
                <th scope="col">Date</th>
                <th scope="col">Next step</th>
              </tr>
            </thead>
            <tbody>
              {past.map((x) => (
                <tr key={x.id}>
                  <td>{menteeCell(x)}</td>
                  <td>
                    <span className={s.person}>
                      {x.topic}
                      {x.notes && (
                        <InfoTip label="Notes" size={14}>
                          {x.notes}
                        </InfoTip>
                      )}
                    </span>
                  </td>
                  <td>{x.when}</td>
                  <td>{x.next && x.next !== 'None' ? <Badge tone="info">{x.next}</Badge> : <span className={s.muted}>—</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {toast && <Toast message={toast.message} onClose={closeToast} action={toast.undo ? { label: 'Undo', onClick: () => (toast.undo?.(), setToast(null)) } : undefined} />}
    </div>
  );
}

function menteeCell(x: Session) {
  return (
    <span className={s.person}>
      <Avatar initials={x.mentee.initials} size="sm" />
      <span className="label-md">{x.mentee.name}</span>
    </span>
  );
}

function splitSlot(slot: string) {
  const [day, time] = slot.split(' · ');
  return { day, time };
}

function RequestCard({ r, busy, onAccept, onDecline }: { r: GuidanceRequest; busy: string[]; onAccept: (r: GuidanceRequest, slot: string) => void; onDecline: (r: GuidanceRequest, reason: string) => void }) {
  const [slot, setSlot] = useState<string>(() => r.slots.find((x) => !busy.includes(x)) ?? r.slots[0]);
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState('');
  const { day, time } = splitSlot(slot);
  return (
    <li>
      <article className={s.req} aria-label={`Request from ${r.name}`}>
        <div className={s.top}>
          <Avatar initials={r.initials} />
          <div className={s.who}>
            <span className={s.name}>{r.name}</span>
            <span className={s.meta}>
              {r.roll} · asked {r.asked}
            </span>
          </div>
          <Badge tone="neutral">{r.kind === 'mentor' ? 'Mentor request' : 'Session'}</Badge>
        </div>
        <p className={s.topic}>{r.topic}</p>
        <fieldset className={s.slots}>
          <legend className={s.slotsLabel}>Pick a time</legend>
          {r.slots.map((x) => {
            const p = splitSlot(x);
            return (
              <button key={x} type="button" role="radio" aria-checked={slot === x} className={`${s.slot} ${slot === x ? s.slotOn : ''}`} onClick={() => setSlot(x)}>
                <span className={s.radio} aria-hidden="true" />
                <span className={s.slotDay}>{p.day}</span>
                <span className={s.slotTime}>{p.time}</span>
              </button>
            );
          })}
        </fieldset>
        {declining ? (
          <div className={s.reason}>
            <label className={s.field}>
              <span className={s.reasonLabel}>Reason (optional)</span>
              <TextArea aria-label="Decline reason" placeholder="Shared with the student" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} />
            </label>
            <div className={s.reasonActions}>
              <button type="button" className={s.ghost} onClick={() => setDeclining(false)}>
                Cancel
              </button>
              <Button size="sm" onClick={() => onDecline(r, reason.trim())}>
                Confirm decline
              </Button>
            </div>
          </div>
        ) : (
          <div className={s.foot}>
            <button type="button" className={s.ghost} onClick={() => setDeclining(true)}>
              Decline
            </button>
            <Button variant="primary" onClick={() => onAccept(r, slot)}>
              Accept · {day}, {time}
            </Button>
          </div>
        )}
      </article>
    </li>
  );
}

function RecordForm({ session, onSave }: { session: Session; onSave: (x: Session, notes: string, next: string) => void }) {
  const [notes, setNotes] = useState('');
  const [next, setNext] = useState<string>('Follow-up session');
  return (
    <div className={s.form} role="region" aria-label={`Record session with ${session.mentee.name}`}>
      <label className={s.field}>
        <span className={s.fieldLabel}>What you covered</span>
        <TextArea aria-label="Session notes" placeholder="A line or two" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </label>
      <div className={s.field}>
        <span className={s.fieldLabel}>Next step</span>
        <div className={s.chips} role="group" aria-label="Next step">
          {NEXT_STEPS.map((n) => (
            <Chip key={n} selected={next === n} onClick={() => setNext(n)}>
              {n}
            </Chip>
          ))}
        </div>
      </div>
      <div className={s.formFoot}>
        <Button variant="primary" disabled={!notes.trim()} onClick={() => onSave(session, notes.trim(), next)}>
          Save
        </Button>
      </div>
    </div>
  );
}
