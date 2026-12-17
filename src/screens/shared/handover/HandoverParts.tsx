import { useState, type ReactNode } from 'react';
import { Button } from '@/components/Button';
import { Icon, type IconName } from '@/components/Icon';
import { Avatar, Badge } from '@/components/primitives';
import { SlotPicker } from '@/components/kai/SlotPicker';
import { ESCALATE_REASONS, SUPERVISORS, URGENT_CONTACTS, availability, callbackSlots, type Availability, type CallbackItem, type ChatItem, type Callback, type Escalation } from '@/data/supportHandover.sample';
import s from './handover.module.css';

export const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

/** “Online now · ~3 min” with a dot. Status in words, colour as support. */
export function StatusLine({ a, className }: { a: Pick<Availability, 'online' | 'status' | 'chat'>; className?: string }) {
  return (
    <span className={cx('body-xs', s.status, a.online ? 'text-success' : 'text-secondary', className)}>
      <span className={cx(s.dot, a.online ? s.dotOn : a.chat ? undefined : s.dotWarn)} aria-hidden="true" />
      {a.status}
    </span>
  );
}

/** A staff member’s message in a live chat */
export function StaffMsg({ name, initials, team, time, children }: { name: string; initials: string; team: string; time?: string; children: ReactNode }) {
  return (
    <div className={s.staff}>
      <Avatar initials={initials} size="sm" />
      <div className={s.staffBody}>
        <p className={cx('label-sm text-primary', s.who)}>
          {name} <Badge tone="info">{team}</Badge>
          {time && <span className="body-xs text-tertiary">{time}</span>}
        </p>
        <div className={cx('body-sm text-primary', s.staffBubble)}>
          <span className="visually-hidden">{name}: </span>
          {children}
        </div>
      </div>
    </div>
  );
}

export function StaffTyping({ name, initials }: { name: string; initials: string }) {
  return (
    <div className={s.staff} role="status">
      <Avatar initials={initials} size="sm" />
      <span className={s.typing}>
        <span className={s.dots} aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span className="body-xs text-secondary">{name} is typing…</span>
      </span>
    </div>
  );
}

export function SysLine({ children, icon }: { children: ReactNode; icon?: IconName }) {
  return (
    <p className={cx('body-xs', s.sys)}>
      {icon && <Icon name={icon} size={12} />}
      {children}
    </p>
  );
}

/** 1–5 rating with an optional comment. */
export function RatingCard({ name, onDone, done }: { name: string; onDone: (rating: number | null, comment: string) => void; done?: number | null }) {
  const [r, setR] = useState<number | null>(null);
  const [c, setC] = useState('');
  if (done !== undefined) return <p className="body-sm text-secondary">{done ? `You rated the chat ${done} out of 5. Thanks, ${name.split(' ')[0]}’s team will see it.` : 'Skipped the rating.'}</p>;
  const words = ['Very poor', 'Poor', 'OK', 'Good', 'Very good'];
  return (
    <div className={s.grow} style={{ gap: 'var(--space-12)' }}>
      <p className="body-md text-primary">
        <b>How was your chat with {name}?</b>
      </p>
      <div className={s.wrap}>
        <span className={s.stars} role="group" aria-label={`Rate your chat with ${name}, 1 to 5`}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" className={cx('label-md', s.star, r === n && s.starOn)} aria-pressed={r === n} aria-label={`${n} of 5 · ${words[n - 1]}`} onClick={() => setR(n)}>
              {n}
            </button>
          ))}
        </span>
        <span className="body-xs text-secondary">{r ? words[r - 1] : '1 = very poor · 5 = very good'}</span>
      </div>
      <textarea className={s.comment} value={c} onChange={(e) => setC(e.target.value)} placeholder="Anything you’d like to add? (optional)" aria-label="Comment (optional)" />
      <div className={s.wrap}>
        <Button size="sm" variant="primary" icon="check" disabled={!r} onClick={() => onDone(r, c.trim())}>
          Send rating
        </Button>
        <Button size="sm" onClick={() => onDone(null, '')}>
          Skip
        </Button>
      </div>
    </div>
  );
}

/** Urgent help: the right people with one-tap actions. No forms first. */
export function UrgentHelp({ portal, onChat, onLog, logged }: { portal: 'student' | 'faculty'; onChat: () => void; onLog?: () => void; logged?: string | null }) {
  const list = URGENT_CONTACTS[portal];
  return (
    <div className={s.urgent}>
      <p className="body-md text-primary">
        <b>You don’t have to explain anything to get help.</b> These people can help right now.
      </p>
      <ul className={s.contacts}>
        {list.map((c) => (
          <li key={c.who} className={cx(s.contact, c.tone === 'danger' && s.contactDanger)}>
            <span className={s.contactIcon} aria-hidden="true">
              <Icon name={c.tone === 'danger' ? 'shield' : c.chat ? 'heart' : 'phone'} size={16} />
            </span>
            <span className={s.grow}>
              <span className="label-md text-primary">{c.who}</span>
              <span className="body-xs text-secondary">{c.role}</span>
              <span className={cx('body-xs', s.status, 'text-success')}>
                <span className={cx(s.dot, s.dotOn)} aria-hidden="true" />
                {c.status}
              </span>
            </span>
            {c.phone && (
              <a className={s.callLink} href={`tel:${c.phone.replace(/\s/g, '')}`} aria-label={`Call ${c.who}, ${c.phone}`}>
                <Icon name="phone" size={14} />
                Call {c.phone}
              </a>
            )}
            {c.chat && (
              <Button size="sm" icon="message" onClick={onChat}>
                Chat now
              </Button>
            )}
          </li>
        ))}
      </ul>
      <p className="body-sm text-secondary">If you or someone else is in danger right now, call Campus security or 112.</p>
      {onLog &&
        (logged ? (
          <p className="body-sm text-primary">
            <Icon name="lock" size={14} /> Logged privately as {logged}. Only the {portal === 'student' ? 'Student welfare office' : 'HR helpdesk'} can see it, and they’ll follow up gently.
          </p>
        ) : (
          <div className={s.wrap}>
            <span className="body-sm text-secondary">When you’re ready, I can log this privately so someone follows up. Nothing is shared beyond {portal === 'student' ? 'the welfare office' : 'HR'}.</span>
            <Button size="sm" icon="lock" onClick={onLog}>
              Log it privately
            </Button>
          </div>
        ))}
    </div>
  );
}

export type PeopleTeam = { id: string; name: string };
/** Rail block: who can help, their hours and whether they’re on chat now, plus the urgent line. */
export function PeopleBlock({ teams, today, onUrgent }: { teams: PeopleTeam[]; today: string; onUrgent?: () => void }) {
  return (
    <div className={s.people}>
      <p className="caption-overline text-tertiary">People who can help</p>
      <ul className={s.peopleList}>
        {teams.map((t) => {
          const a = availability(t.id, today);
          return (
            <li key={t.id} className={s.person}>
              <span className={s.grow}>
                <span className="label-md text-primary">{t.name}</span>
                <span className="body-xs text-tertiary">{a.hours}</span>
                <StatusLine a={a} />
              </span>
            </li>
          );
        })}
      </ul>
      <p className={cx('body-xs', s.urgentLine)}>
        <Icon name="alert" size={14} />
        <span className={s.grow}>Unsafe or in crisis? Campus security 24×7 · Tele-MANAS 14416</span>
        {onUrgent && (
          <button type="button" onClick={onUrgent}>
            Get help now
          </button>
        )}
      </p>
    </div>
  );
}

/* ═════════ Request page ═════════ */

/** Live-chat transcript or callback in a request’s conversation */
export function HandoverThreadItem({ x }: { x: ChatItem | CallbackItem }) {
  const [open, setOpen] = useState(false);
  if (x.k === 'callback')
    return (
      <div className={s.cbItem}>
        <span className={s.queueIcon} aria-hidden="true">
          <Icon name="phone" size={16} />
        </span>
        <span className={s.grow}>
          <span className="label-md text-primary">
            {x.state === 'cancelled' ? 'Callback cancelled' : x.state === 'rescheduled' ? 'Callback moved' : 'Callback booked'} · {x.slot}
          </span>
          <span className="body-xs text-secondary">
            {x.teamName} calls {x.phone} · {x.time}
          </span>
        </span>
        <Badge tone={x.state === 'cancelled' ? 'neutral' : 'info'}>{x.state === 'cancelled' ? 'Cancelled' : 'Callback'}</Badge>
      </div>
    );
  const people = x.lines.filter((l) => l.who !== 'sys').length;
  return (
    <div className={s.transcript}>
      <div className={s.transcriptHead}>
        <Avatar initials={x.initials} size="sm" />
        <span className={s.grow}>
          <span className="label-md text-primary">
            Live chat with {x.staff} · {x.teamName}
          </span>
          <span className="body-xs text-secondary">
            {x.time} · {people} messages · {x.outcome}
            {x.rating ? ` · you rated it ${x.rating}/5` : ''}
          </span>
        </span>
        <button type="button" className={s.toggle} aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? 'Hide transcript' : 'Show transcript'}
        </button>
      </div>
      {open && (
        <ul className={s.lines} aria-label="Chat transcript">
          {x.lines.map((l, i) => (
            <li key={i}>
              <span className="body-xs text-tertiary tabular">{l.time}</span>
              <span className={cx('body-sm', l.who === 'sys' ? 'text-tertiary' : 'text-primary')}>
                {l.who === 'me' ? <b>You: </b> : l.who === 'staff' ? <b>{x.staff.split(' ')[0]}: </b> : null}
                {l.text}
              </span>
            </li>
          ))}
        </ul>
      )}
      {x.comment && <p className="body-xs text-secondary">Your comment: “{x.comment}”</p>}
    </div>
  );
}

/** Side card on a request with a booked callback: Reschedule / Cancel. */
export function CallbackCard({ cb, teamId, today, onMove, onCancel }: { cb: Callback; teamId: string; today: string; onMove: (slot: string) => void; onCancel: () => void }) {
  const [moving, setMoving] = useState(false);
  const slots = callbackSlots(teamId, today).filter((x) => x.label !== cb.slot);
  return (
    <div className={s.grow} style={{ gap: 'var(--space-8)' }}>
      <p className="label-md text-primary">
        <Icon name="phone" size={14} /> {cb.state === 'booked' ? `Callback booked · ${cb.slot}` : 'Callback cancelled'}
      </p>
      <p className="body-xs text-secondary">
        {cb.teamName} calls {cb.phone}. Keep your phone nearby; they try twice.
      </p>
      {cb.state === 'booked' &&
        (moving ? (
          <>
            <SlotPicker label="New callback time" slots={slots} source={`Within ${cb.teamName} hours`} onPick={(sl) => (setMoving(false), onMove(sl.label))} />
            <div className={s.wrap}>
              <Button size="sm" onClick={() => setMoving(false)}>
                Keep {cb.slot}
              </Button>
            </div>
          </>
        ) : (
          <div className={s.wrap}>
            <Button size="sm" icon="calendar" onClick={() => setMoving(true)}>
              Reschedule
            </Button>
            <Button size="sm" icon="close" onClick={onCancel}>
              Cancel callback
            </Button>
          </div>
        ))}
    </div>
  );
}

/**
 * Banner on an open request that is past the team’s reply time: Talk to a person (chat now, callback) or escalate
 * to the supervisor with a reason. Nothing is sent until the person confirms.
 */
export function OverdueCard({
  late,
  sla,
  teamId,
  teamName,
  today,
  escalated,
  onChat,
  onCallback,
  onEscalate,
}: {
  late: number;
  sla: string;
  teamId: string;
  teamName: string;
  today: string;
  escalated?: Escalation;
  onChat: () => void;
  onCallback: () => void;
  onEscalate: (to: string, reason: string, note: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [esc, setEsc] = useState(false);
  const [reason, setReason] = useState(ESCALATE_REASONS[0]);
  const [note, setNote] = useState('');
  const a = availability(teamId, today);
  const sup = SUPERVISORS[teamId] ?? SUPERVISORS.default;
  return (
    <section className={s.overdue} aria-labelledby="hoOverdue">
      <div className={s.overdueHead}>
        <span className={s.overdueIcon} aria-hidden="true">
          <Icon name="clock" size={16} />
        </span>
        <span className={s.grow}>
          <span id="hoOverdue" className="label-md text-primary">
            Waiting longer than usual · {late} {late === 1 ? 'day' : 'days'} past the reply time
          </span>
          <span className="body-xs text-secondary">
            The {teamName} usually replies {sla}. {escalated ? `Escalated to ${escalated.to} on ${escalated.day} at ${escalated.time}.` : 'You can talk to someone now instead of waiting.'}
          </span>
        </span>
        {!open && (
          <Button size="sm" icon="user" onClick={() => setOpen(true)}>
            Talk to a person
          </Button>
        )}
      </div>
      {open && !esc && (
        <div className={s.escOpts} role="group" aria-label="Talk to a person">
          <button type="button" className={s.escOpt} onClick={onChat} disabled={!a.online}>
            <span className="label-md">
              <Icon name="message" size={14} /> Chat now
            </span>
            <StatusLine a={a} />
          </button>
          <button type="button" className={s.escOpt} onClick={onCallback}>
            <span className="label-md">
              <Icon name="phone" size={14} /> Request a callback
            </span>
            <span className="body-xs text-secondary">Pick a time · {a.hours}</span>
          </button>
          <button type="button" className={s.escOpt} onClick={() => setEsc(true)} disabled={!!escalated}>
            <span className="label-md">
              <Icon name="arrow-up" size={14} /> Escalate to supervisor
            </span>
            <span className="body-xs text-secondary">{escalated ? 'Already escalated' : sup}</span>
          </button>
        </div>
      )}
      {open && esc && (
        <div className={s.escForm}>
          <p className="label-md text-primary">Escalate to {sup}</p>
          <label>
            <span className="body-sm text-secondary">Reason</span>
            <select value={reason} onChange={(e) => setReason(e.target.value)}>
              {ESCALATE_REASONS.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </label>
          <label>
            <span className="body-sm text-secondary">Anything they should know? (optional)</span>
            <textarea className={s.comment} value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
          <p className="body-xs text-tertiary">The whole conversation and what KAI tried go with it. The {teamName} is told too.</p>
          <div className={s.actions}>
            <Button size="sm" onClick={() => setEsc(false)}>
              Back
            </Button>
            <Button
              size="sm"
              variant="primary"
              icon="send"
              onClick={() => {
                onEscalate(sup, reason, note.trim());
                setEsc(false);
                setOpen(false);
              }}
            >
              Escalate to supervisor
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
