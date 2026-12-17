import { Icon, type IconName } from '@/components/Icon';
import { Avatar, Badge } from '@/components/primitives';
import type { Origin, Portal, Priority } from '@/data/admin/serviceDesk.sample';
import { ME, STAFF, sla, type Stage, type Ticket } from './store';
import s from './serviceDesk.module.css';

export const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

/** Three statuses people read at a glance; the sub-stage carries the detail */
export const displayStatus = (st: Stage) => (st === 'new' ? 'Open' : ['resolved', 'closed', 'rejected'].includes(st) ? 'Closed' : 'In progress');
export const SUBSTAGE: Record<Stage, string> = {
  new: '',
  progress: '',
  approval: 'Waiting for approval',
  waiting: 'Waiting on requester',
  resolved: 'Solved · awaiting confirmation',
  closed: '',
  rejected: 'Declined',
};

export function StatusBadge({ stage }: { stage: Stage }) {
  const d = displayStatus(stage);
  return <Badge tone={d === 'Open' ? 'info' : d === 'Closed' ? 'neutral' : 'warning'}>{d}</Badge>;
}
export function Status({ t }: { t: Ticket }) {
  return (
    <span>
      <StatusBadge stage={t.stage} />
      {SUBSTAGE[t.stage] && <span className={s.substage}>{SUBSTAGE[t.stage]}</span>}
    </span>
  );
}

export function Prio({ p }: { p: Priority }) {
  return (
    <span className={cx('body-sm', s.prio, s[`prio_${p}`])}>
      <i aria-hidden="true" />
      {p}
    </span>
  );
}

export function Sla({ t }: { t: Ticket }) {
  const v = sla(t);
  const icon: IconName = v.k === 'paused' ? 'pause' : v.k === 'met' ? 'check' : v.k === 'overdue' || v.k === 'missed' ? 'alert' : 'clock';
  return (
    <span className={cx('body-sm', s.sla, s[`sla_${v.k}`])}>
      <Icon name={icon} size={16} />
      {v.text}
    </span>
  );
}

export function PortalTag({ p }: { p: Portal }) {
  return <span className={cx(s.portalTag, p === 'faculty' ? s.pFaculty : s.pStudent)}>{p === 'faculty' ? 'Faculty' : 'Student'}</span>;
}

export const CHANNEL: Record<string, { label: string; icon: IconName }> = {
  kai: { label: 'KAI chat', icon: 'sparkles' },
  email: { label: 'Email', icon: 'mail' },
  chat: { label: 'Live chat', icon: 'message' },
  callback: { label: 'Callback', icon: 'phone' },
};
export function Chan({ c }: { c: string }) {
  const ch = CHANNEL[c] ?? CHANNEL.kai;
  return (
    <span className={cx('body-sm', s.chan)}>
      <Icon name={ch.icon} size={16} />
      {ch.label}
    </span>
  );
}

export function Owner({ t, compact }: { t: Ticket; compact?: boolean }) {
  const o = t.meta.owner && STAFF[t.meta.owner];
  if (!o)
    return (
      <span className={s.owner}>
        {!compact && <span className={s.queueAv} aria-hidden="true">Q</span>}
        <span>
          <span className={s.queueName}>{t.team.name}</span>
          {!compact && <span className={s.substage}>Queue · unassigned</span>}
        </span>
      </span>
    );
  return (
    <span className={cx('body-sm', s.owner)}>
      {!compact && <Avatar initials={o.id === ME ? 'ME' : o.initials} size="sm" />}
      {o.name}
      {o.id === ME && <span className="body-xs text-tertiary">(you)</span>}
    </span>
  );
}

export function OriginTag({ o }: { o?: Origin }) {
  if (!o) return null;
  if (o.kind === 'manual')
    return (
      <span className={cx(s.otag, s.otagMan)}>
        <Icon name="user" size={12} />
        Written by staff
      </span>
    );
  const src = o.kind === 'prompt' ? 'KAI draft from prompt' : 'KAI suggested';
  return (
    <span className={cx(s.otag, o.change ? s.otagEdit : s.otagAi)}>
      <Icon name="sparkles" size={12} />
      {src} · {o.change ? `edited ${o.change}%` : 'sent as is'}
    </span>
  );
}
