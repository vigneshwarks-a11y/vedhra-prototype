import { ArrowUp02Icon, Attachment01Icon, Mail01Icon } from '@hugeicons/core-free-icons';
import { Icon } from '@/components/Icon';
import { Avatar, Badge, type BadgeTone } from '@/components/primitives';
import { TEAMS, type Status, type SupportCase, type ThreadItem } from '@/data/student/supportRequests.sample';
import { dayLabel } from './store';
import { HandoverThreadItem } from '@/screens/shared/handover/HandoverParts';
import s from '../Support.module.css';

export const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');
export const MailIcon = Mail01Icon;
export const ArrowUpIcon = ArrowUp02Icon;
export const AttachIcon = Attachment01Icon;

const STATUS: Record<Status, [string, BadgeTone]> = {
  new: ['New', 'info'],
  progress: ['In progress', 'info'],
  you: ['Waiting on you', 'warning'],
  resolved: ['Resolved', 'success'],
};

export function StatusBadge({ c }: { c: SupportCase }) {
  const [label, tone] =
    c.res.state === 'solved'
      ? (['Solved · confirm', 'success'] as [string, BadgeTone])
      : c.callback?.state === 'booked' && c.status !== 'resolved'
        ? ([`Callback booked · ${c.callback.slot}`, 'info'] as [string, BadgeTone])
        : STATUS[c.status];
  return <Badge tone={tone}>{label}</Badge>;
}

export function ChannelTag({ c }: { c: SupportCase }) {
  if (c.channel === 'chat' || c.channel === 'callback')
    return (
      <span className={cx('label-sm', s.tag)}>
        <Icon name={c.channel === 'chat' ? 'user' : 'phone'} size={12} />
        {c.channel === 'chat' ? 'Live chat' : 'Callback'}
      </span>
    );
  return c.channel === 'kai' ? (
    <span className={cx('label-sm', s.tag)}>
      <Icon name="message" size={12} />
      KAI chat
    </span>
  ) : (
    <span className={cx('label-sm', s.tag)}>
      <Icon name={MailIcon} size={12} />
      Email
    </span>
  );
}

export function ResTag({ c }: { c: SupportCase }) {
  const r = c.res;
  const t = 'team' in r && r.team ? TEAMS[r.team].name : '';
  switch (r.state) {
    case 'raised':
      return (
        <span className={cx('label-sm', s.tag, s.tagAi)}>
          <Icon name={ArrowUpIcon} size={12} />
          KAI raised to {t}
        </span>
      );
    case 'waiting':
      return (
        <span className={cx('label-sm', s.tag)}>
          <Icon name="clock" size={12} />
          Waiting on {t}
        </span>
      );
    case 'replied':
      return (
        <span className={cx('label-sm', s.tag, s.tagWarn)}>
          <Icon name="user" size={12} />
          {t} replied · your reply needed
        </span>
      );
    case 'solved':
      return (
        <span className={cx('label-sm', s.tag, s.tagWarn)}>
          <Icon name="check" size={12} />
          {t} says it’s fixed · confirm
        </span>
      );
    case 'kai':
      return (
        <span className={cx('label-sm', s.tag, s.tagAi)}>
          <Icon name="sparkles" size={12} />
          Closed by KAI
        </span>
      );
    case 'staff':
      return (
        <span className={cx('label-sm', s.tag)}>
          <Icon name="check" size={12} />
          Closed by {t}
        </span>
      );
    case 'user':
      return (
        <span className={cx('label-sm', s.tag)}>
          <Icon name="check" size={12} />
          Closed by you
        </span>
      );
  }
}

export function KaiMark({ size = 'sm' }: { size?: 'sm' | 'md' }) {
  return (
    <span className={cx(s.kaiMark, size === 'md' && s.kaiMarkMd)} aria-hidden="true">
      <Icon name="sparkles" size={size === 'md' ? 16 : 14} />
    </span>
  );
}

export function Sources({ list }: { list?: string[] }) {
  if (!list?.length) return null;
  return (
    <div className={s.sources}>
      {list.map((x) => (
        <Badge key={x}>{x}</Badge>
      ))}
    </div>
  );
}

function Files({ files, onOpen }: { files?: string[]; onOpen: () => void }) {
  if (!files?.length) return null;
  return (
    <div className={s.files}>
      {files.map((f) => (
        <button key={f} type="button" className={cx('label-sm', s.file)} onClick={onOpen}>
          <Icon name="file" size={14} />
          {f}
        </button>
      ))}
    </div>
  );
}

/** Conversation thread for one request: day dividers, event pills, you / KAI / team messages. */
export function Thread({ c, onFile }: { c: SupportCase; onFile: () => void }) {
  let day = '';
  return (
    <div className={s.thread} aria-live="polite">
      {c.thread.map((x: ThreadItem, i) => {
        const divider = x.day !== day ? ((day = x.day), <p className={cx('label-sm', s.day)}>{dayLabel(x.day)}</p>) : null;
        let body;
        if (x.k === 'ev') {
          body = (
            <p className={cx('body-xs', s.ev)}>
              <Icon name={x.icon === 'ok' ? 'check' : x.icon === 'up' ? ArrowUpIcon : 'clock'} size={14} />
              <span>
                {x.lead}
                <b>{x.strong}</b> · {x.time}
              </span>
            </p>
          );
        } else if (x.k === 'chat' || x.k === 'callback') {
          body = <HandoverThreadItem x={x} />;
        } else if (x.k === 'me') {
          body = (
            <div className={cx(s.msg, s.msgMe)}>
              <div className={s.msgBody}>
                <div className={cx('body-sm', s.bubble)}>{x.text}</div>
                <Files files={x.files} onOpen={onFile} />
                <span className="body-xs text-tertiary">
                  {x.kaiDraft ? 'Drafted with KAI, reviewed by you · ' : ''}You · {x.time}
                  {c.channel === 'email' && i === 0 ? ' · by email' : ''}
                </span>
              </div>
            </div>
          );
        } else if (x.k === 'kai') {
          body = (
            <div className={s.msg}>
              <KaiMark />
              <div className={s.msgBody}>
                <p className={cx('label-sm text-primary', s.msgWho)}>
                  KAI <Badge tone="ai">AI assistant</Badge>
                </p>
                <div className={cx('body-sm text-primary', s.bubble)}>
                  {x.text}
                  <Sources list={x.sources} />
                </div>
                <span className="body-xs text-tertiary">{x.time}</span>
              </div>
            </div>
          );
        } else {
          const tm = TEAMS[x.team];
          body = (
            <div className={cx(s.msg, s.msgStaff)}>
              <Avatar initials={tm.initials} size="sm" className={s.staffAvatar} />
              <div className={s.msgBody}>
                <p className={cx('label-sm text-primary', s.msgWho)}>
                  {tm.person} <Badge tone="info">{tm.name}</Badge>
                </p>
                <div className={cx('body-sm text-primary', s.bubble)}>{x.text}</div>
                <Files files={x.files} onOpen={onFile} />
                <span className="body-xs text-tertiary">{x.time}</span>
              </div>
            </div>
          );
        }
        return (
          <div key={i} className={s.threadItem}>
            {divider}
            {body}
          </div>
        );
      })}
    </div>
  );
}
