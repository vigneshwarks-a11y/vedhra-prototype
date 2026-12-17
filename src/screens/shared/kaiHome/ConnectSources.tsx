import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon, type IconName } from '@/components/Icon';
import { InfoTip } from '@/components/InfoTip';
import { Badge } from '@/components/primitives';
import s from './kaiHome.module.css';

/**
 * Connect email, calendar and sheets so KAI can read them into the brief (meeting, 17 Dec 2026: "I want to build that
 * email connector for sure"). Prototype only: connecting is simulated and remembered on this device.
 */
type SourceId = 'gmail' | 'outlook' | 'sheets';
const SOURCES: { id: SourceId; label: string; icon: IconName; line: string }[] = [
  { id: 'gmail', label: 'Gmail', icon: 'mail', line: 'Read mail that needs a reply' },
  { id: 'outlook', label: 'Outlook', icon: 'calendar', line: 'Mail and calendar' },
  { id: 'sheets', label: 'Google Sheets', icon: 'grid', line: 'Marks and attendance sheets' },
];

/** What KAI found once a mail source is connected (sample data). */
const FOUND = [
  { from: 'Exam cell', subject: 'Question paper for PSY-301 due Friday', to: '/exams' },
  { from: 'Ananya R. (PSY-512)', subject: 'Can I submit Assignment 2 late?', to: '/courses' },
  { from: 'HOD office', subject: 'Faculty meeting moved to Thursday 3 pm', to: '/timetable' },
];

const key = (portal: string) => `vedhra.kaiHome.sources.v1.${portal}`;
function load(portal: string): SourceId[] {
  try {
    return JSON.parse(window.localStorage.getItem(key(portal)) ?? '[]') as SourceId[];
  } catch {
    return [];
  }
}

export function ConnectSources({ portal }: { portal: string }) {
  const [on, setOn] = useState<SourceId[]>(() => load(portal));
  const [busy, setBusy] = useState<SourceId | null>(null);
  const [open, setOpen] = useState(false);

  const store = (next: SourceId[]) => {
    setOn(next);
    try {
      window.localStorage.setItem(key(portal), JSON.stringify(next));
    } catch {
      /* storage unavailable: lasts for this visit only */
    }
  };
  const connect = (id: SourceId) => {
    setBusy(id);
    window.setTimeout(() => {
      store([...on.filter((x) => x !== id), id]);
      setBusy(null);
    }, 900);
  };
  const mail = on.includes('gmail') || on.includes('outlook');
  const names = SOURCES.filter((x) => on.includes(x.id)).map((x) => x.label);

  return (
    <section className={s.brief} aria-label="Connected sources">
      <div className={s.briefHead}>
        <span className={s.tile} data-tone="info" aria-hidden="true">
          <Icon name="mail" size={20} />
        </span>
        <div className={s.briefTitle}>
          <h2 className="heading-sm text-primary">{on.length ? `${names.join(', ')} connected` : 'Connect your email'}</h2>
          <p className="body-sm text-secondary">{mail ? `KAI found ${FOUND.length} emails that need you` : 'KAI adds mail that needs you to your day'}</p>
        </div>
        <InfoTip label="About connected sources">KAI only reads. It never sends, deletes or replies without you. You can disconnect any time.</InfoTip>
        <Button variant="secondary" icon={null} onClick={() => setOpen((v) => !v)}>
          {open ? 'Close' : on.length ? 'Manage' : 'Connect'}
        </Button>
      </div>

      {open && (
        <div className={s.setup}>
          {SOURCES.map((src) => {
            const connected = on.includes(src.id);
            return (
              <div key={src.id} className={s.sourceRow}>
                <Icon name={src.icon} size={20} />
                <span className={s.sourceText}>
                  <span className="label-md">{src.label}</span>
                  <span className="body-sm text-secondary">{src.line}</span>
                </span>
                {connected ? (
                  <>
                    <Badge tone="success">Connected</Badge>
                    <Button variant="secondary" size="sm" icon={null} onClick={() => store(on.filter((x) => x !== src.id))}>
                      Disconnect
                    </Button>
                  </>
                ) : (
                  <Button variant="secondary" size="sm" icon={null} disabled={busy !== null} onClick={() => connect(src.id)}>
                    {busy === src.id ? 'Connecting…' : 'Connect'}
                  </Button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {mail && !open && (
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
