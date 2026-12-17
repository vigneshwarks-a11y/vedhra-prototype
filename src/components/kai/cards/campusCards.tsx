import { Icon } from '@/components/Icon';
/** Campus cards: rooms and courts, clubs, events, games, teams, equipment, tournaments. */
import { useState } from 'react';
import { Button } from '@/components/Button';
import { Badge, Progress } from '@/components/primitives';
import { Input, TextArea } from '@/components/controls';
import { clubTasks } from '@/data/student/clubs.sample';
import { clubEvents } from '@/data/student/clubs.sample';
import { sportsProgress } from '@/data/student/campus.sample';
import { campus, live, timeRange, useCampus, type Card } from '@/screens/student/campus/campusStore';
import {
  acceptInterview,
  bookOpened,
  bookProposal,
  borrowItem,
  cancelBooking,
  CLUB_PICKS,
  clubName,
  eventOf,
  extendBooking,
  facility,
  facilityName,
  handle,
  inviteToGame,
  inviteToTeam,
  item,
  joinSession,
  notifyMe,
  PLAYERS,
  postSpot,
  registerTeam,
  requestCancel,
  rsvpAll,
  sendApproval,
  sendLateEntry,
  session,
  slotsFor,
  startApplications,
  submitApp,
  tournament,
  withdrawApp,
} from '@/screens/student/campus/chat/campusKai';
import s from './cards.module.css';
import { cx, PersonChip, Shell } from './Shell';

/* ───────────── Rooms and courts ───────────── */

export function ProposalCard({ id, c }: { id: string; c: Extract<Card, { type: 'proposal' }> }) {
  const slots = slotsFor(c.facilityId, c.extra);
  const team = c.facilityId === 'mr' ? 4 : c.people.length + 1;
  const pick = slots.find((x) => x.label === c.slot) ?? slots[0];
  const f = facility(c.facilityId);
  const others = ['Rohan M', 'Priya N', 'Kabir S', 'Meera S'].filter((n) => !c.people.includes(n));
  if (c.state === 'booked') return <p className="body-xs text-tertiary">Booked · see the booking card below.</p>;
  return (
    <Shell title={facilityName(c.facilityId)} meta={f?.org}>
      <p className="label-sm text-secondary">Time</p>
      <div className={s.chips} role="radiogroup" aria-label="Time">
        {slots.map((x) => {
          const freeN = team - x.busy.filter((n) => n === 'You' || c.people.includes(n)).length;
          return (
            <button
              key={x.label}
              type="button"
              role="radio"
              aria-checked={pick?.label === x.label}
              className={cx(s.slot, pick?.label === x.label && s.slotOn, x.busy.length > 0 && s.slotBusy)}
              onClick={() => campus.updateCard(id, { slot: x.label })}
            >
              <span className="label-sm">{x.label}</span>
              <span className="body-xs">{c.facilityId === 'mr' || c.people.length ? (freeN === team ? `all ${team} free` : `${freeN} of ${team} free${x.why ? ` · ${x.why}` : ''}`) : (x.why ?? 'free')}</span>
            </button>
          );
        })}
      </div>
      <p className="label-sm text-secondary">People</p>
      <div className={s.chips}>
        <PersonChip p={{ name: 'You', status: 'me' }} />
        {c.people.map((n) => (
          <PersonChip key={n} p={{ name: n, status: 'pending' }} onRemove={() => campus.updateCard(id, { people: c.people.filter((x) => x !== n) })} />
        ))}
        {others.map((n) => (
          <button key={n} type="button" className={cx('label-sm', s.addPerson)} onClick={() => campus.updateCard(id, { people: [...c.people, n] })}>
            + {n}
          </button>
        ))}
      </div>
      <div className={s.cardActions}>
        <Button variant="primary" disabled={!pick} onClick={() => pick && bookProposal(id, c.facilityId, pick, c.people)}>
          Book {facilityName(c.facilityId)}
          {pick ? ` · ${pick.label.replace(/^.* · /, '')}` : ''}
        </Button>
        <span className="body-xs text-tertiary">{c.people.length ? 'Invites go out when you book.' : 'One tap · cancel any time before it starts.'}</span>
      </div>
    </Shell>
  );
}

export function BookingCard({ bookingId }: { bookingId: string }) {
  const b = useCampus((st) => st.bookings.find((x) => x.id === bookingId));
  if (!b) return null;
  const tone = b.status === 'Confirmed' ? 'success' : b.status === 'Awaiting approval' ? 'warning' : 'neutral';
  const off = b.status === 'Cancelled';
  return (
    <Shell title={b.name} meta={b.place} badge={<Badge tone={tone}>{b.status}</Badge>}>
      <p className={cx('label-md text-primary', off && s.struck)}>
        {timeRange(b)}
        {b.weekly ? ' · every Wednesday' : ''}
      </p>
      {b.approver && b.status === 'Awaiting approval' && <p className="body-xs text-secondary">Waiting for {b.approver} · usually within a day</p>}
      <div className={s.chips}>
        {b.people.map((p) => (
          <PersonChip key={p.name} p={p} />
        ))}
      </div>
      {!off && (
        <div className={s.cardActions}>
          <Button
            size="sm"
            onClick={() =>
              campus.post({
                who: 'kai',
                topic: 'rooms',
                at: 'Now',
                text: 'Tell me the new time, or pick one:',
                card: { type: 'chips', items: b.facilityId === 'mr' ? ['Move it to 12:30', 'Move it to 13:00'] : ['Move it to 19:00', 'Move it to 18:00'] },
              })
            }
          >
            Reschedule
          </Button>
          <Button
            size="sm"
            onClick={() =>
              campus.post({ who: 'kai', topic: 'rooms', at: 'Now', text: extendBooking(b, `${String(Number(b.end.slice(0, 2)) + (b.end.endsWith('30') ? 1 : 0)).padStart(2, '0')}:${b.end.endsWith('30') ? '00' : '30'}`) })
            }
          >
            Extend 30 min
          </Button>
          <Button size="sm" onClick={() => requestCancel(b.id)}>
            Cancel
          </Button>
          <Button size="sm" disabled={b.calendar} onClick={() => campus.updateBooking(b.id, { calendar: true })}>
            {b.calendar ? 'In your calendar ✓' : 'Add to calendar'}
          </Button>
        </div>
      )}
    </Shell>
  );
}

export function ConfirmCard({ id, c }: { id: string; c: Extract<Card, { type: 'confirm' }> }) {
  const b = useCampus((st) => st.bookings.find((x) => x.id === c.bookingId));
  if (!b) return null;
  if (c.state !== 'open') return <p className="body-xs text-tertiary">{c.state === 'done' ? `Cancelled ${b.name}.` : `Kept ${b.name}.`}</p>;
  const others = b.people.filter((p) => p.status !== 'me').map((p) => p.name);
  return (
    <Shell title={`Cancel ${b.name}?`} meta={`${timeRange(b)}${others.length ? ` · I’ll tell ${others.join(', ')}` : ''}`}>
      <div className={s.cardActions}>
        <Button variant="danger" onClick={() => cancelBooking(id, b.id)}>
          Cancel booking
        </Button>
        <Button onClick={() => campus.updateCard(id, { state: 'kept' })}>Keep it</Button>
      </div>
    </Shell>
  );
}

export function AlternativesCard({ id, c }: { id: string; c: Extract<Card, { type: 'alternatives' }> }) {
  const slots = slotsFor(c.facilityId);
  return (
    <Shell title={`${facilityName(c.facilityId)} · full today`} meta="Next free slots, a similar space, or I’ll tell you if a slot opens">
      <ul className={s.rows}>
        {slots.map((x) => (
          <li key={x.label} className={s.row}>
            <span className={s.grow}>
              <span className="label-sm text-primary">{x.label}</span>
              {x.why && <span className="body-xs text-secondary">{x.why}</span>}
            </span>
            <Button size="sm" onClick={() => bookProposal(campus.post({ who: 'kai', topic: 'rooms', at: 'Now', card: { type: 'proposal', facilityId: c.facilityId, people: [], state: 'booked' } }), c.facilityId, x, [])}>
              Book
            </Button>
          </li>
        ))}
        {c.facilityId === 'bc' && (
          <li className={s.row}>
            <span className={s.grow}>
              <span className="label-sm text-primary">Similar: Badminton court · Thu 3 Dec · 19:00–20:00</span>
              <span className="body-xs text-secondary">Indoor, Hall A</span>
            </span>
            <Button size="sm" onClick={() => handle('book badminton court thursday')}>
              See slot
            </Button>
          </li>
        )}
      </ul>
      <div className={s.cardActions}>
        {c.notify ? <span className="body-xs text-secondary">I’ll post here as soon as a slot opens today.</span> : <Button onClick={() => notifyMe(id, c.facilityId)}>Notify me if a slot opens</Button>}
      </div>
    </Shell>
  );
}

export function OpenedCard({ id, c }: { id: string; c: Extract<Card, { type: 'opened' }> }) {
  if (c.state !== 'open') return <p className="body-xs text-tertiary">{c.state === 'booked' ? 'Booked.' : 'Skipped.'}</p>;
  return (
    <Shell title={`A ${facilityName(c.facilityId).toLowerCase()} slot opened`} meta={`Today · ${c.start}–${c.end} · someone cancelled`}>
      <div className={s.cardActions}>
        <Button variant="primary" onClick={() => bookOpened(id, c.facilityId, c.start, c.end)}>
          Book it
        </Button>
        <Button onClick={() => campus.updateCard(id, { state: 'skipped' })}>Not now</Button>
      </div>
    </Shell>
  );
}

export function ApprovalCard({ id, c }: { id: string; c: Extract<Card, { type: 'approval' }> }) {
  const ap = useCampus((st) => st.approvals.find((x) => x.id === c.approvalId));
  const [text, setText] = useState(ap?.message ?? '');
  if (!ap) return null;
  const late = ap.kind === 'late-entry';
  const badge = ap.status === 'Approved' ? <Badge tone="success">{late ? 'Accepted ✓' : 'Approved ✓'}</Badge> : ap.status === 'Sent' ? <Badge tone="warning">Waiting</Badge> : <Badge tone="neutral">Draft</Badge>;
  return (
    <Shell title={ap.title ?? 'Approval · Seminar room B-301'} meta={`To ${ap.approver}`} badge={badge}>
      {c.editing && ap.status === 'Draft' ? <TextArea aria-label="Request message" rows={6} value={text} onChange={(e) => setText(e.target.value)} /> : <p className={cx('body-sm text-primary', s.pre)}>{ap.message}</p>}
      {ap.status === 'Draft' && (
        <div className={s.cardActions}>
          <Button
            variant="primary"
            onClick={() => {
              campus.updateApproval(ap.id, { message: text });
              campus.updateCard(id, { editing: false });
              if (late) sendLateEntry(ap.id);
              else sendApproval(ap.id);
            }}
          >
            Send
          </Button>
          <Button onClick={() => (c.editing ? (campus.updateApproval(ap.id, { message: text }), campus.updateCard(id, { editing: false })) : campus.updateCard(id, { editing: true }))}>
            {c.editing ? 'Done editing' : 'Edit'}
          </Button>
        </div>
      )}
      {ap.status === 'Sent' && <p className="body-xs text-secondary">Sent · {late ? 'the sports office replies the same day' : 'Prof. Mehta usually replies within a day'}. I’ll post here when they reply.</p>}
    </Shell>
  );
}

export function PostCard({ id, c }: { id: string; c: Extract<Card, { type: 'post' }> }) {
  if (c.state !== 'open') return <p className="body-xs text-tertiary">{c.state === 'sent' ? 'Posted to 85 E-Cell members ✓' : 'Not posted.'}</p>;
  return (
    <Shell title="Post to E-Cell members" meta="85 members · they get a notification">
      <p className="body-sm text-primary">{c.text}</p>
      <div className={s.cardActions}>
        <Button variant="primary" onClick={() => campus.updateCard(id, { state: 'sent' })}>
          Send
        </Button>
        <Button onClick={() => campus.updateCard(id, { state: 'skipped' })}>Not now</Button>
      </div>
    </Shell>
  );
}

/* ───────────── Clubs ───────────── */

export function OptionsCard({ id, c }: { id: string; c: Extract<Card, { type: 'options' }> }) {
  if (c.state === 'done') return <p className="body-xs text-tertiary">Picked: {c.picked.map((p) => CLUB_PICKS.find((x) => x.id === p)?.club).join(', ')}</p>;
  return (
    <Shell title="Clubs that fit you" meta="From your timetable and projects · never your grades">
      <ul className={s.rows}>
        {CLUB_PICKS.map((p) => {
          const on = c.picked.includes(p.id);
          return (
            <li key={p.id}>
              <button type="button" aria-pressed={on} className={cx(s.option, on && s.optionOn)} onClick={() => campus.updateCard(id, { picked: on ? c.picked.filter((x) => x !== p.id) : [...c.picked, p.id] })}>
                <span className={s.grow}>
                  {p.kai && (
                    <span className="caption-overline text-ai">
                      <Icon name="sparkles" size={12} /> KAI suggested
                    </span>
                  )}
                  <span className="label-md text-primary">{p.club}</span>
                  <span className="body-xs text-secondary">
                    {p.why} · {p.commitment}
                  </span>
                  <span className="body-xs text-tertiary">{p.worth}</span>
                </span>
                <span className={s.box} aria-hidden="true">
                  {on ? '✓' : ''}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className={s.cardActions}>
        <Button variant="primary" disabled={!c.picked.length} onClick={() => startApplications(id, c.picked)}>
          Continue
        </Button>
      </div>
    </Shell>
  );
}

const STAGES = ['Submitted', 'Interview', 'Accepted'] as const;
export function ApplicationCard({ id, c }: { id: string; c: Extract<Card, { type: 'application' }> }) {
  const a = useCampus((st) => st.apps.find((x) => x.id === c.appId));
  const [text, setText] = useState(a?.answer ?? '');
  if (!a) return null;
  const open = CLUB_PICKS.find((p) => p.id === a.clubId)?.join === 'open';
  const idx = STAGES.indexOf(a.stage as (typeof STAGES)[number]);
  return (
    <Shell
      title={a.club}
      meta={a.meta}
      badge={<Badge tone={a.stage === 'Accepted' ? 'success' : a.stage === 'Withdrawn' ? 'neutral' : a.stage === 'Draft' ? 'neutral' : 'info'}>{a.stage === 'Draft' ? (open ? 'Open club' : 'Draft') : a.stage}</Badge>}
    >
      {!open && a.stage !== 'Withdrawn' && (
        <ol className={s.timeline} aria-label="Application status">
          {STAGES.map((st, i) => (
            <li key={st} className={cx('body-xs', s.step, i <= idx && s.stepDone, i === idx && s.stepNow)}>
              {st}
            </li>
          ))}
        </ol>
      )}
      {a.interview && a.stage === 'Interview' && <p className="body-xs text-primary">Interview · {a.interview}</p>}
      {!open && (c.editing ? <TextArea aria-label="Your answer" rows={4} value={text} onChange={(e) => setText(e.target.value)} /> : a.answer && <p className="body-sm text-secondary">“{a.answer}”</p>)}
      {a.stage === 'Draft' && (
        <div className={s.cardActions}>
          {open ? (
            <Button variant="primary" onClick={() => submitApp(a.id)}>
              Join club
            </Button>
          ) : (
            <>
              <Button variant="primary" onClick={() => (campus.updateApp(a.id, { answer: text }), campus.updateCard(id, { editing: false }), submitApp(a.id))}>
                Submit application
              </Button>
              <Button onClick={() => (c.editing ? (campus.updateApp(a.id, { answer: text }), campus.updateCard(id, { editing: false })) : campus.updateCard(id, { editing: true }))}>
                {c.editing ? 'Done' : 'Review answer'}
              </Button>
            </>
          )}
        </div>
      )}
      {(a.stage === 'Submitted' || a.stage === 'Interview') &&
        (c.confirmWithdraw ? (
          <div className={s.cardActions}>
            <span className="body-xs text-secondary">Withdraw your application? The coordinators are told.</span>
            <Button variant="danger" size="sm" onClick={() => (withdrawApp(a.id), campus.updateCard(id, { confirmWithdraw: false }))}>
              Withdraw
            </Button>
            <Button size="sm" onClick={() => campus.updateCard(id, { confirmWithdraw: false })}>
              Keep it
            </Button>
          </div>
        ) : (
          <div className={s.cardActions}>
            <Button size="sm" onClick={() => campus.updateCard(id, { confirmWithdraw: true })}>
              Withdraw
            </Button>
          </div>
        ))}
    </Shell>
  );
}

export function InterviewCard({ id, c }: { id: string; c: Extract<Card, { type: 'interview' }> }) {
  const a = useCampus((st) => st.apps.find((x) => x.id === c.appId));
  if (!a) return null;
  if (c.state === 'accepted') return <Shell title={`Interview · ${a.club}`} meta={c.when} badge={<Badge tone="success">Accepted ✓</Badge>} />;
  return (
    <Shell title={`Interview · ${a.club}`} meta={`${c.when} · 10 minutes · Tech Lab 2`}>
      {c.state === 'picking' ? (
        <div className={s.chips}>
          {['Fri 4 Dec · 17:30–17:45', 'Mon 7 Dec · 17:30–17:45'].map((w) => (
            <button key={w} type="button" className={cx('label-sm', s.slot)} onClick={() => acceptInterview(id, a.id, w)}>
              {w}
            </button>
          ))}
        </div>
      ) : (
        <div className={s.cardActions}>
          <Button variant="primary" onClick={() => acceptInterview(id, a.id, c.when ?? '')}>
            Accept
          </Button>
          <Button onClick={() => campus.updateCard(id, { state: 'picking' })}>Pick another time</Button>
        </div>
      )}
    </Shell>
  );
}

/* ───────────── Events and summaries ───────────── */

export function EventCard({ id, c }: { id: string; c: Extract<Card, { type: 'event' }> }) {
  const e = eventOf(c.eventId);
  const r = useCampus((st) => st.rsvp[c.eventId]);
  const cal = useCampus((st) => st.calendar[c.eventId]);
  if (!e) return null;
  return (
    <Shell
      title={e.title}
      meta={`${clubName(e.clubId)} · ${e.day} ${e.date} · ${e.time} · ${e.place}`}
      badge={r === 'going' ? <Badge tone="success">Going ✓</Badge> : r === 'interested' ? <Badge tone="info">Interested</Badge> : undefined}
    >
      {e.clash ? <p className="body-xs text-warning">{e.clash}</p> : e.fit ? <p className="body-xs text-tertiary">{e.fit}</p> : null}
      {c.directions && (
        <p className="body-xs text-secondary">
          {e.place}: {e.place.startsWith('Tech Lab') ? 'CS Block, 2nd floor, end of the corridor' : e.place === 'Main gate' ? 'Meet by the security cabin' : 'Signposted from the main quad'}.
        </p>
      )}
      <div className={s.cardActions}>
        {r !== 'going' && (
          <Button size="sm" variant="primary" onClick={() => campus.setRsvp(e.id, 'going')}>
            Going
          </Button>
        )}
        {r !== 'interested' && r !== 'going' && (
          <Button size="sm" onClick={() => campus.setRsvp(e.id, 'interested')}>
            Interested
          </Button>
        )}
        {r === 'going' && (
          <Button size="sm" onClick={() => campus.setRsvp(e.id, 'no')}>
            Can’t go
          </Button>
        )}
        <Button size="sm" disabled={c.volunteered} onClick={() => campus.updateCard(id, { volunteered: true })}>
          {c.volunteered ? 'Volunteering ✓' : 'Volunteer'}
        </Button>
        <Button size="sm" onClick={() => campus.updateCard(id, { directions: !c.directions })}>
          Directions
        </Button>
        <Button size="sm" disabled={cal} onClick={() => campus.setCalendar(e.id, true)}>
          {cal ? 'In calendar ✓' : 'Add to calendar'}
        </Button>
      </div>
    </Shell>
  );
}

export function SummaryCard({ scope }: { scope: string }) {
  const st = useCampus((x) => x);
  const clubScope = scope !== 'all';
  const events = clubEvents.filter((e) => !e.date.includes('Dec') || /^\d+$/.test(e.date)).filter((e) => (scope === 'all' || scope === 'clubs' ? true : e.clubId === scope));
  const tasks = clubTasks.filter((t) => scope === 'all' || scope === 'clubs' || t.clubId === scope);
  const bookings = st.bookings.filter(live);
  const pending = [
    ...st.apps.filter((a) => a.stage === 'Submitted' || a.stage === 'Interview').map((a) => `${a.club} · ${a.stage}${a.interview ? ` ${a.interview}` : ''}`),
    ...st.approvals.filter((a) => a.status === 'Sent').map((a) => `${a.title ?? 'Seminar room B-301'} · waiting for ${a.approver.split(' ·')[0]}`),
  ];
  const games = Object.entries(st.play)
    .filter(([, v]) => v === 'going' || v === 'registered')
    .map(([k]) => session(k) ?? null)
    .filter((g) => g && !clubEvents.some((e) => e.id === g.id));
  return (
    <Shell title={clubScope ? (scope === 'clubs' ? 'Your clubs this week' : clubName(scope)) : 'Your week'} meta="Wed 2 Dec to Mon 7 Dec">
      {!clubScope && bookings.length > 0 && (
        <>
          <p className="label-sm text-secondary">Bookings</p>
          <ul className={s.rows}>
            {bookings.map((b) => (
              <li key={b.id} className={s.row}>
                <span className={s.grow}>
                  <span className="label-sm text-primary">{b.name}</span>
                  <span className="body-xs text-secondary">{timeRange(b)}</span>
                </span>
                <Badge tone={b.status === 'Confirmed' ? 'success' : 'warning'}>{b.status}</Badge>
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="label-sm text-secondary">Club events</p>
      <ul className={s.rows}>
        {events.map((e) => (
          <li key={e.id} className={s.row}>
            <span className={s.grow}>
              <span className="label-sm text-primary">{e.title}</span>
              <span className="body-xs text-secondary">
                {e.day} {e.date} · {e.time}
                {e.clash ? ` · ${e.clash}` : ''}
              </span>
            </span>
            {st.rsvp[e.id] === 'going' ? <Badge tone="success">Going</Badge> : st.rsvp[e.id] === 'interested' ? <Badge tone="info">Interested</Badge> : <Badge tone="neutral">No reply</Badge>}
          </li>
        ))}
      </ul>
      {!clubScope && games.length > 0 && (
        <>
          <p className="label-sm text-secondary">Sports</p>
          <ul className={s.rows}>
            {games.map((g) => (
              <li key={g!.id} className={s.row}>
                <span className={s.grow}>
                  <span className="label-sm text-primary">{g!.title}</span>
                  <span className="body-xs text-secondary">{g!.when}</span>
                </span>
                <Badge tone="success">Going</Badge>
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="label-sm text-secondary">Tasks</p>
      <ul className={s.rows}>
        {tasks.map((t) => (
          <li key={t.id} className={s.row}>
            <span className={s.grow}>
              <span className="label-sm text-primary">{t.title}</span>
              <span className="body-xs text-secondary">due {t.due}</span>
            </span>
          </li>
        ))}
      </ul>
      {pending.length > 0 && (
        <>
          <p className="label-sm text-secondary">Waiting on someone</p>
          <ul className={s.rows}>
            {pending.map((p) => (
              <li key={p} className="body-xs text-secondary">
                {p}
              </li>
            ))}
          </ul>
        </>
      )}
      <div className={s.cardActions}>
        <Button
          size="sm"
          variant="primary"
          onClick={() => campus.post({ who: 'kai', topic: 'events', at: 'Now', text: `Done. You’re going to ${rsvpAll(scope === 'all' ? 'clubs' : scope)} events. Anything that overlaps your calendar stays as it was.` })}
        >
          RSVP to all that fit
        </Button>
      </div>
    </Shell>
  );
}

/* ───────────── Sports ───────────── */

export function GameCard({ id, c }: { id: string; c: Extract<Card, { type: 'game' }> }) {
  const x = session(c.sessionId);
  const mine = useCampus((st) => st.play[c.sessionId]);
  const fill = useCampus((st) => st.fills[c.sessionId]);
  const [pick, setPick] = useState<string[]>(['Rohan M', 'Kabir S']);
  if (!x) return null;
  const filled = fill?.length ?? x.filled ?? 0;
  const full = x.spots ? filled >= x.spots : false;
  const own = x.owner === 'Started by you';
  return (
    <Shell
      title={full && x.id === 'doubles' ? 'Your doubles game · full' : x.title}
      meta={`${x.sport} · ${x.owner} · ${x.when} · ${x.place}`}
      badge={mine === 'going' || own ? <Badge tone="success">Going ✓</Badge> : mine === 'registered' ? <Badge tone="success">Registered</Badge> : mine === 'interested' ? <Badge tone="info">Interested</Badge> : undefined}
    >
      {x.spots ? (
        <>
          <p className="label-sm text-primary">
            {filled}/{x.spots} spots filled {full && '✓'}
          </p>
          <div className={s.chips}>
            {(fill ?? []).map((n) => (
              <PersonChip key={n} p={{ name: n, status: n === 'You' ? 'me' : 'accepted' }} />
            ))}
          </div>
        </>
      ) : (
        <p className="body-xs text-secondary">
          {x.going} going{x.note ? ` · ${x.note}` : ''}
        </p>
      )}
      {x.calendarClash && <p className="body-xs text-warning">{x.calendarClash}</p>}
      {own && !full && (
        <>
          {c.inviting ? (
            <p className="body-xs text-secondary">Invited {c.inviting.join(' and ')} · waiting for replies</p>
          ) : (
            <>
              <p className="label-sm text-secondary">Free Fri 19:00 and play badminton</p>
              <div className={s.chips}>
                {['Rohan M', 'Kabir S'].map((n) => (
                  <button
                    key={n}
                    type="button"
                    aria-pressed={pick.includes(n)}
                    className={cx('label-sm', s.addPerson, pick.includes(n) && s.addOn)}
                    onClick={() => setPick((p) => (p.includes(n) ? p.filter((y) => y !== n) : [...p, n]))}
                  >
                    {pick.includes(n) ? '✓ ' : '+ '}
                    {n}
                  </button>
                ))}
              </div>
            </>
          )}
          <div className={s.cardActions}>
            {!c.inviting && (
              <Button variant="primary" disabled={!pick.length} onClick={() => inviteToGame(id, x.id, pick)}>
                Invite {pick.length ? pick.map((n) => n.split(' ')[0]).join(' and ') : ''}
              </Button>
            )}
            {c.posted ? <span className="body-xs text-secondary">Posted to the Badminton Club as “1 spot open”</span> : <Button onClick={() => postSpot(id, x.id)}>Post “1 spot open” to the club</Button>}
          </div>
        </>
      )}
      {!own && !x.spots && (
        <div className={s.cardActions}>
          {mine === 'going' ? (
            <Button size="sm" onClick={() => campus.setPlay(x.id, undefined)}>
              Can’t go
            </Button>
          ) : (
            <>
              <Button size="sm" variant="primary" onClick={() => joinSession(x.id)}>
                {x.member ? 'Going' : 'Join session'}
              </Button>
              {mine !== 'interested' && (
                <Button size="sm" onClick={() => campus.setPlay(x.id, 'interested')}>
                  Interested
                </Button>
              )}
            </>
          )}
        </div>
      )}
      {!own && x.spots && !full && mine !== 'going' && (
        <div className={s.cardActions}>
          <Button size="sm" variant="primary" onClick={() => (campus.setFill(x.id, [...(fill ?? []), 'You']), campus.setPlay(x.id, 'going'))}>
            Take a spot
          </Button>
        </div>
      )}
    </Shell>
  );
}

export function TeamCard({ teamId }: { teamId: string }) {
  const t = useCampus((st) => st.teams.find((x) => x.id === teamId));
  const [pick, setPick] = useState<string[]>([]);
  if (!t) return null;
  const tt = tournament(t.tournamentId);
  const accepted = t.roster.filter((p) => p.status === 'accepted' || p.status === 'me');
  const open = Math.max(0, t.size - accepted.length);
  const can = PLAYERS.filter((n) => !t.roster.some((r) => r.name === n && r.status !== 'declined'));
  const ready = accepted.length >= 5;
  return (
    <Shell
      title={`Team · ${t.name}`}
      meta={`${tt?.title} · ${tt?.format} · sign-ups close ${tt?.closes}`}
      badge={t.status === 'Registered' ? <Badge tone="success">Registered ✓</Badge> : <Badge tone="neutral">{open} spots open</Badge>}
    >
      {t.status === 'Draft' && (
        <label className={s.field}>
          <span className="label-sm text-secondary">Team name</span>
          <Input aria-label="Team name" value={t.name} onChange={(e) => campus.updateTeam(t.id, { name: e.target.value })} />
        </label>
      )}
      <p className="label-sm text-secondary">Roster · captain: {t.captain}</p>
      <div className={s.chips}>
        {t.roster.map((p) => (
          <button
            key={p.name}
            type="button"
            className={cx(s.rosterBtn)}
            disabled={t.status !== 'Draft' || p.status === 'pending' || p.status === 'declined'}
            onClick={() => campus.updateTeam(t.id, { captain: p.name })}
            title="Make captain"
          >
            <PersonChip p={p} />
            {t.captain === p.name && <span className="body-xs text-ai"> ★</span>}
          </button>
        ))}
      </div>
      {t.status === 'Draft' && (
        <>
          <p className="label-sm text-secondary">Invite players</p>
          <div className={s.chips}>
            {can.map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={pick.includes(n)}
                className={cx('label-sm', s.addPerson, pick.includes(n) && s.addOn)}
                onClick={() => setPick((p) => (p.includes(n) ? p.filter((y) => y !== n) : [...p, n]))}
              >
                {pick.includes(n) ? '✓ ' : '+ '}
                {n}
              </button>
            ))}
          </div>
          <div className={s.cardActions}>
            <Button disabled={!pick.length} onClick={() => (inviteToTeam(t.id, pick), setPick([]))}>
              Send {pick.length || ''} {pick.length === 1 ? 'invite' : 'invites'}
            </Button>
            <Button variant="primary" disabled={!ready} onClick={() => registerTeam(t.id)} title={ready ? undefined : 'You need at least 5 confirmed players'}>
              Register team
            </Button>
            {!ready && (
              <span className="body-xs text-tertiary">
                {5 - accepted.length} more confirmed {5 - accepted.length === 1 ? 'player' : 'players'} to register
              </span>
            )}
          </div>
        </>
      )}
    </Shell>
  );
}

export function EquipmentCard({ id, c }: { id: string; c: Extract<Card, { type: 'equipment' }> }) {
  const it = item(c.itemId);
  if (!it) return null;
  if (c.state === 'skipped') return <p className="body-xs text-tertiary">No equipment.</p>;
  return (
    <Shell title={it.item} meta={`${it.from} · ${it.hours}`} badge={c.state === 'borrowed' ? <Badge tone="success">Reserved ✓</Badge> : undefined}>
      <p className="body-xs text-secondary">{it.returnBy}</p>
      {c.state === 'open' && (
        <div className={s.cardActions}>
          <Button variant="primary" size="sm" onClick={() => borrowItem(id, it.id, it.id === 'racket' ? 'Thu 3 Dec · 16:30' : 'Sat 5 Dec · 06:45')}>
            Borrow
          </Button>
          <Button size="sm" onClick={() => campus.updateCard(id, { state: 'skipped' })}>
            I have my own
          </Button>
        </div>
      )}
      {c.state === 'borrowed' && <p className="body-xs text-primary">Ready to collect · show your ID at the counter.</p>}
    </Shell>
  );
}

export function ProgressCard() {
  const p = sportsProgress;
  return (
    <Shell title="Your sports this term" meta={p.creditNote}>
      <p className="label-sm text-primary">
        Runs this month: {p.runsThisMonth} of {p.runsForCertificate} for the certificate
      </p>
      <Progress value={(p.runsThisMonth / p.runsForCertificate) * 100} label="Runs toward the certificate" />
      <div className={s.stats}>
        <span>
          <strong className="label-md text-primary">{p.streakWeeks} weeks</strong>
          <span className="body-xs text-secondary">streak</span>
        </span>
        <span>
          <strong className="label-md text-primary">{p.sessionsTerm}</strong>
          <span className="body-xs text-secondary">sessions</span>
        </span>
        <span>
          <strong className="label-md text-primary">{p.matches}</strong>
          <span className="body-xs text-secondary">matches</span>
        </span>
      </div>
      <p className="body-xs text-secondary">Certificates: {p.certificates.join(', ')}</p>
    </Shell>
  );
}

export function TournamentCard({ tournamentId }: { tournamentId: string }) {
  const t = tournament(tournamentId);
  const mine = useCampus((st) => st.play[tournamentId]);
  if (!t) return null;
  return (
    <Shell
      title={t.title}
      meta={`${t.when} · ${t.place} · ${t.format}`}
      badge={
        mine === 'registered' ? (
          <Badge tone="success">Registered</Badge>
        ) : mine === 'going' ? (
          <Badge tone="success">Nets added ✓</Badge>
        ) : t.closed ? (
          <Badge tone="neutral">Sign-ups closed</Badge>
        ) : (
          <Badge tone="warning">Closes {t.closes}</Badge>
        )
      }
    >
      {t.closed && mine !== 'registered' && <p className="body-xs text-secondary">Sign-ups closed yesterday ({t.closes}).</p>}
      {t.id === 'ct' && mine !== 'going' && (
        <div className={s.cardActions}>
          <Button size="sm" variant="primary" onClick={() => campus.setPlay('ct', 'going')}>
            Add Saturday nets practice
          </Button>
        </div>
      )}
    </Shell>
  );
}

/** `stacked`: the quick questions that open the chat (Ken42 “Ask Academics” style), one bold pill per line. */
export function ChipsCard({ items, stacked }: { items: string[]; stacked?: boolean }) {
  return (
    <div className={cx(s.chips, stacked && s.chipsStacked)}>
      {items.map((x) => (
        <button key={x} type="button" className={stacked ? s.quickQ : cx('label-sm', s.suggest)} onClick={() => handle(x)}>
          {x}
        </button>
      ))}
    </div>
  );
}
