import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Card } from '@/components/composites';
import { BackLink, InfoTip, PageHeader, Switch, Toast } from '@/components/controls';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { Badge } from '@/components/primitives';
import { allowedFor, connectMailbox, disconnectMailbox, setKaiUse, useConnectors, type KaiUse, type PortalKey } from '@/store/connectors';
import s from './connectors.module.css';

export const connectorsBase = (p: PortalKey) => (p === 'faculty' ? '/settings/connectors' : p === 'student' ? '/student/settings/connectors' : '/admin/settings/connectors');
export const consentPath = (p: PortalKey) => (p === 'admin' ? `${connectorsBase(p)}/mailbox` : `${connectorsBase(p)}/google`);

const USES: { id: keyof KaiUse; label: string; needs: 'readInbox' | 'draftReplies' | 'sendMail' }[] = [
  { id: 'inboxInBrief', label: 'Inbox summary in my daily brief', needs: 'readInbox' },
  { id: 'draftReplies', label: 'Draft replies', needs: 'draftReplies' },
  { id: 'sendOnMyBehalf', label: 'Send on my behalf after I confirm', needs: 'sendMail' },
];
const PERM_LABEL = { readInbox: 'Read your inbox for KAI summaries', draftReplies: 'Draft replies for you to review', sendMail: 'Send from Vedhra after you confirm' } as const;

/** The quiet "not available" state, shared by the connected-accounts and consent pages */
function Unavailable() {
  return (
    <Card>
      <div className={s.quiet}>
        <span className={`${s.tile} ${s.tileMuted}`}>
          <Icon name="mail" size={20} />
        </span>
        <p className="label-md text-secondary">Google email isn’t turned on for your college yet</p>
      </div>
    </Card>
  );
}

/** Connected accounts: one Google email row, in three states (not available, not connected, connected). `embedded` drops the page header (used inside the admin page). */
export function ConnectedAccounts({ portal, embedded }: { portal: PortalKey; embedded?: boolean }) {
  usePageBreadcrumb(portal === 'admin' ? 'Connectors / Your mailbox' : 'Settings / Connected accounts');
  const st = useConnectors();
  const nav = useNavigate();
  const me = st.personal[portal];
  const allowed = allowedFor(st, portal);
  const [confirm, setConfirm] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const perms = st.workspace.permissions;

  const body = !allowed ? (
    <Unavailable />
  ) : !me.connected ? (
    <Card>
      <div className={s.row}>
        <span className={s.tile}>
          <Icon name="mail" size={20} />
        </span>
        <span className={s.text}>
          <span className="heading-sm text-primary">Google email</span>
          <span className="body-sm text-secondary">{me.email}</span>
        </span>
        <Button variant="primary" icon="link" onClick={() => nav(consentPath(portal))}>
          Connect Google email
        </Button>
      </div>
    </Card>
  ) : (
    <Card>
      <div className={s.row}>
        <span className={s.tile}>
          <Icon name="mail" size={20} />
        </span>
        <span className={s.text}>
          <span className="heading-sm text-primary">{me.email}</span>
          <span className="body-sm text-secondary">Connected {me.connectedAt}</span>
        </span>
        <Badge tone="success">Connected</Badge>
      </div>
      <ul className={s.list} style={{ marginTop: 'var(--space-16)' }}>
        {USES.map((u) => {
          const ok = perms[u.needs];
          return (
            <li key={u.id}>
              <span className={`${s.text} label-md text-primary`}>
                <span className={s.tip}>
                  {u.label}
                  {!ok && <InfoTip>Turned off by your college</InfoTip>}
                </span>
              </span>
              <Switch label={u.label} checked={ok && me.kaiUse[u.id]} disabled={!ok} onChange={(v) => setKaiUse(portal, { [u.id]: v })} />
            </li>
          );
        })}
      </ul>
      <div className={s.actionsEnd} style={{ marginTop: 'var(--space-16)' }}>
        {confirm ? (
          <div className={s.confirm}>
            <span className="label-md text-primary">Disconnect {me.email}?</span>
            <Button onClick={() => setConfirm(false)}>Keep connected</Button>
            <Button
              variant="danger"
              onClick={() => {
                disconnectMailbox(portal);
                setConfirm(false);
                setToast('Google email disconnected');
              }}
            >
              Disconnect
            </Button>
          </div>
        ) : (
          <Button icon="close" onClick={() => setConfirm(true)}>
            Disconnect
          </Button>
        )}
      </div>
    </Card>
  );

  return (
    <div className={s.page}>
      {embedded ? <h2 className="heading-sm text-primary">Your mailbox</h2> : <PageHeader title="Connected accounts" subtitle="Accounts KAI can work with" icon="link" />}
      {body}
      {toast && <Toast message={toast} tone="success" onClose={() => setToast(null)} />}
    </div>
  );
}

/** Simulated consent step: the college email, what the admin allowed, and what KAI will and will not do. Uses Vedhra styling, not a Google sign-in page. */
export function ConnectConsent({ portal }: { portal: PortalKey }) {
  usePageBreadcrumb(portal === 'admin' ? 'Connectors / Connect your mailbox' : 'Connected accounts / Connect Google email');
  const st = useConnectors();
  const nav = useNavigate();
  const back = connectorsBase(portal);
  const allowed = allowedFor(st, portal);
  const p = st.workspace.permissions;
  const WILL = (['readInbox', 'draftReplies', 'sendMail'] as const).filter((k) => p[k]);
  return (
    <div className={`${s.page} ${s.narrow}`}>
      <BackLink to={back}>Connected accounts</BackLink>
      <PageHeader title="Connect Google email" subtitle="Your college mailbox" icon="mail" />
      {!allowed ? (
        <Unavailable />
      ) : (
        <Card>
          <div className={s.row}>
            <span className={s.tile}>
              <Icon name="mail" size={20} />
            </span>
            <span className={s.text}>
              <span className="heading-sm text-primary">{st.personal[portal].email}</span>
              <span className="body-sm text-secondary">{st.workspace.domain} mailbox</span>
            </span>
            <InfoTip>Only mail on your college domain is used. Personal Gmail accounts are never read.</InfoTip>
          </div>
          <div className={s.cols} style={{ marginTop: 'var(--space-24)' }}>
            <div>
              <h3 className="label-md text-primary" style={{ margin: '0 0 var(--space-12)' }}>
                KAI will
              </h3>
              <ul className={s.yes}>
                {WILL.map((k) => (
                  <li key={k} className="body-sm text-primary">
                    <Icon name="check" size={16} />
                    {PERM_LABEL[k]}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="label-md text-primary" style={{ margin: '0 0 var(--space-12)' }}>
                KAI won’t
              </h3>
              <ul className={s.no}>
                <li className="body-sm text-primary">
                  <Icon name="close" size={16} />
                  Send anything without your confirmation
                </li>
                <li className="body-sm text-primary">
                  <Icon name="close" size={16} />
                  Read personal Gmail outside {st.workspace.domain}
                </li>
                {!p.sendMail && (
                  <li className="body-sm text-primary">
                    <Icon name="close" size={16} />
                    Send mail (turned off by your college)
                  </li>
                )}
              </ul>
            </div>
          </div>
          <div className={s.actionsEnd} style={{ marginTop: 'var(--space-24)' }}>
            <Button onClick={() => nav(back)}>Cancel</Button>
            <Button
              variant="primary"
              icon="check"
              onClick={() => {
                connectMailbox(portal);
                nav(back);
              }}
            >
              Allow
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
