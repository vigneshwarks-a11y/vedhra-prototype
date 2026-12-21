import { useState } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Card } from '@/components/composites';
import { InfoTip, PageHeader, Toast } from '@/components/controls';
import { Badge } from '@/components/primitives';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { ConnectedAccounts } from '@/screens/shared/connectors/ConnectedAccounts';
import { CONNECTED_COUNTS, turnOffWorkspace, useConnectors, type PortalKey } from '@/store/connectors';
import s from '@/screens/shared/connectors/connectors.module.css';

const AUD: { key: 'faculty' | 'students' | 'admin'; portal: PortalKey; label: string }[] = [
  { key: 'faculty', portal: 'faculty', label: 'Faculty' },
  { key: 'students', portal: 'student', label: 'Students' },
  { key: 'admin', portal: 'admin', label: 'Admin staff' },
];
const PERMS = [
  { key: 'readInbox', label: 'Read inbox' },
  { key: 'draftReplies', label: 'Draft replies' },
  { key: 'sendMail', label: 'Send mail' },
] as const;

/** Admin > Settings > Connectors: the institution-wide Google email setup, plus the admin's own mailbox. */
export function Connectors() {
  usePageBreadcrumb('Settings / Connectors');
  const st = useConnectors();
  const w = st.workspace;
  const on = w.status === 'on';
  const [confirm, setConfirm] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  return (
    <div className={s.page}>
      <PageHeader title="Connectors" subtitle="Accounts connected for the whole college" icon="link" />
      <Card>
        <div className={s.row}>
          <span className={on ? s.tile : `${s.tile} ${s.tileMuted}`}>
            <Icon name="mail" size={20} />
          </span>
          <span className={s.text}>
            <span className="heading-sm text-primary">Google email</span>
            <span className="body-sm text-secondary">{on ? w.domain : 'Not set up'}</span>
          </span>
          <Badge tone={on ? 'success' : 'neutral'}>{on ? 'On' : 'Off'}</Badge>
          {!on && (
            <Button variant="primary" icon="plus" to="/admin/settings/connectors/google">
              Set up Google email
            </Button>
          )}
        </div>
        {on && (
          <>
            <table className={s.table} style={{ marginTop: 'var(--space-16)' }}>
              <thead>
                <tr>
                  <th className="label-sm text-tertiary">Who can connect</th>
                  <th className="label-sm text-tertiary">Connected</th>
                </tr>
              </thead>
              <tbody>
                {AUD.map((a) => {
                  const c = CONNECTED_COUNTS[a.portal];
                  const allowed = w.audiences[a.key];
                  return (
                    <tr key={a.key}>
                      <td className="label-md text-primary">{a.label}</td>
                      <td className="body-md text-secondary">{allowed ? `${c.done.toLocaleString()} of ${c.total.toLocaleString()} ${c.label}` : 'Not allowed'}</td>
                    </tr>
                  );
                })}
                {(() => {
                  // Total across the allowed audiences: the CIO's Today "Mailboxes connected" figure
                  const c = AUD.filter((a) => w.audiences[a.key]).map((a) => CONNECTED_COUNTS[a.portal]);
                  const done = c.reduce((x, k) => x + k.done, 0);
                  const total = c.reduce((x, k) => x + k.total, 0);
                  return total ? (
                    <tr>
                      <td className="label-md text-primary">All allowed</td>
                      <td className="body-md text-secondary">{`${done.toLocaleString()} of ${total.toLocaleString()} · ${((done / total) * 100).toFixed(0)}%`}</td>
                    </tr>
                  ) : null;
                })()}
              </tbody>
            </table>
            <div className={s.row} style={{ marginTop: 'var(--space-16)' }}>
              <span className={s.text}>
                <span className={`label-md text-primary ${s.tip}`} style={{ paddingLeft: 'var(--space-12)' }}>
                  Permissions
                  <InfoTip>
                    Set by {w.setupBy} on {w.setupAt}
                  </InfoTip>
                </span>
              </span>
              {PERMS.map((p) => (
                <Badge key={p.key} tone={w.permissions[p.key] ? 'success' : 'neutral'}>
                  {p.label}
                </Badge>
              ))}
            </div>
            <div className={s.actionsEnd} style={{ marginTop: 'var(--space-16)' }}>
              {confirm ? (
                <div className={s.confirm}>
                  <span className="label-md text-primary">Turn off Google email for everyone?</span>
                  <Button onClick={() => setConfirm(false)}>Keep on</Button>
                  <Button
                    variant="danger"
                    onClick={() => {
                      turnOffWorkspace();
                      setConfirm(false);
                      setToast('Google email turned off');
                    }}
                  >
                    Turn off
                  </Button>
                </div>
              ) : (
                <>
                  <Button icon="edit" to="/admin/settings/connectors/google">
                    Edit
                  </Button>
                  <Button icon="close" onClick={() => setConfirm(true)}>
                    Turn off
                  </Button>
                </>
              )}
            </div>
          </>
        )}
      </Card>
      <ConnectedAccounts portal="admin" embedded />
      {toast && <Toast message={toast} tone="success" onClose={() => setToast(null)} />}
    </div>
  );
}
