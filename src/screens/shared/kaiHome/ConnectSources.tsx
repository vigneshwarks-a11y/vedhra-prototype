import { Link } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { InfoTip } from '@/components/InfoTip';
import { allowedFor, useConnectors, type PortalKey } from '@/store/connectors';
import s from './kaiHome.module.css';

/**
 * Mail that needs you, on the KAI home (meeting, 17 Dec 2026: "I want to build that email connector for sure").
 * Uses the one Google email connector: the admin turns it on in Settings > Connectors, each person connects their
 * mailbox in Connected accounts. Prototype only: connecting is simulated.
 */
/** What KAI found once a mail source is connected (sample data). */
const FOUND = [
  { from: 'Exam cell', subject: 'Question paper for PSY-301 due Friday', to: '/exams' },
  { from: 'Ananya R. (PSY-512)', subject: 'Can I submit Assignment 2 late?', to: '/courses' },
  { from: 'HOD office', subject: 'Faculty meeting moved to Thursday 3 pm', to: '/timetable' },
];

const MANAGE: Record<PortalKey, string> = { faculty: '/settings/connectors', student: '/student/settings/connectors', admin: '/admin/settings/connectors' };

export function ConnectSources({ portal }: { portal: PortalKey }) {
  const st = useConnectors();
  if (!allowedFor(st, portal)) return null;
  const me = st.personal[portal];
  const showMail = me.connected && me.kaiUse.inboxInBrief;
  const title = me.connected ? 'Google email connected' : 'Connect your email';
  const line = !me.connected ? 'KAI adds mail that needs you to your day' : showMail ? `KAI found ${FOUND.length} emails that need you` : 'Inbox summary is off';

  return (
    <section className={s.brief} aria-label="Connected email">
      <div className={s.briefHead}>
        <span className={s.tile} data-tone="info" aria-hidden="true">
          <Icon name="mail" size={20} />
        </span>
        <div className={s.briefTitle}>
          <h2 className="heading-sm text-primary">{title}</h2>
          <p className="body-sm text-secondary">{line}</p>
        </div>
        <InfoTip label="About connected email">KAI never sends, deletes or replies without you. Disconnect any time in Connected accounts.</InfoTip>
        <Button variant="secondary" icon={null} to={me.connected ? MANAGE[portal] : `${MANAGE[portal]}/${portal === 'admin' ? 'mailbox' : 'google'}`}>
          {me.connected ? 'Manage' : 'Connect'}
        </Button>
      </div>

      {showMail && (
        <ul className={s.mailList}>
          {FOUND.map((m) => (
            <li key={m.subject}>
              <Link to={m.to} className={s.mailRow}>
                <span className="label-md">{m.subject}</span>
                <span className="body-sm text-secondary">{m.from}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
