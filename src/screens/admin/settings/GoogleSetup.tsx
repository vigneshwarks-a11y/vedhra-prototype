import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Card } from '@/components/composites';
import { BackLink, Input, InfoTip, PageHeader, Stepper, Switch } from '@/components/controls';
import { Badge } from '@/components/primitives';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { saveWorkspace, useConnectors, type Permissions } from '@/store/connectors';
import s from '@/screens/shared/connectors/connectors.module.css';

const STEPS = ['Domain', 'Permissions', 'Who can connect', 'Review'];
const PERMS: { key: keyof Permissions; label: string; tip: string }[] = [
  { key: 'readInbox', label: 'Read inbox for KAI summaries', tip: 'KAI reads recent mail to summarise it in the daily brief. Nothing is stored.' },
  { key: 'draftReplies', label: 'Draft replies', tip: 'KAI writes a reply for the person to review. Nothing leaves the mailbox.' },
  { key: 'sendMail', label: 'Send from Vedhra', tip: 'Mail goes out only after the person confirms each message.' },
];
const TITLES = ['Workspace domain', 'What KAI may do', 'Who can connect', 'Review and turn on'];
const HINTS = [
  'The Google Workspace domain your college mail uses. Only mailboxes on this domain can connect.',
  'Each person still confirms before anything is sent. Turn off what your college does not allow.',
  'Groups that can link their college mailbox to Vedhra. You can change this later.',
  'Check the setup. Nothing changes for anyone until you turn it on.',
];
const AUD = [
  { key: 'faculty', label: 'Faculty', icon: 'users' },
  { key: 'students', label: 'Students', icon: 'student' },
  { key: 'admin', label: 'Admin staff', icon: 'briefcase' },
] as const;

/** Full-page set-up flow for Google email (also used to edit). Simulated: nothing leaves the prototype. */
export function GoogleSetup() {
  usePageBreadcrumb('Connectors / Google email');
  const st = useConnectors();
  const nav = useNavigate();
  const editing = st.workspace.status === 'on';
  const [step, setStep] = useState(0);
  const [domain, setDomain] = useState(st.workspace.domain);
  const [perms, setPerms] = useState<Permissions>(st.workspace.permissions);
  const [aud, setAud] = useState(st.workspace.audiences);
  const valid = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(domain.trim());
  const last = step === STEPS.length - 1;
  return (
    <div className={s.page}>
      <BackLink to="/admin/settings/connectors">Connectors</BackLink>
      <PageHeader title={editing ? 'Edit Google email' : 'Set up Google email'} subtitle="One setup for the whole college" icon="mail" />
      <Card className={s.wizard}>
        <div className={s.wizHead}>
          <Stepper steps={STEPS} current={step} />
        </div>
        <div className={s.wizBody}>
          <div className={s.wizTitle}>
            <h2 className="heading-sm text-primary">
              <span className={s.tip}>
                {TITLES[step]}
                <InfoTip label={`About ${TITLES[step]}`}>{HINTS[step]}</InfoTip>
              </span>
            </h2>
          </div>
          {step === 0 && (
            <label className={s.wizField}>
              <span className="label-sm text-secondary">Domain</span>
              <Input aria-label="Workspace domain" icon="globe" value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="college.edu.in" />
              {!valid && domain.trim() && <span className="body-sm text-danger">Use a domain like college.edu.in</span>}
            </label>
          )}
          {step === 1 && (
            <ul className={s.list}>
              {PERMS.map((p) => (
                <li key={p.key}>
                  <span className={`${s.text} label-md text-primary`}>
                    <span className={s.tip}>
                      {p.label}
                      <InfoTip>{p.tip}</InfoTip>
                    </span>
                  </span>
                  <Switch label={p.label} checked={perms[p.key]} onChange={(v) => setPerms({ ...perms, [p.key]: v })} />
                </li>
              ))}
            </ul>
          )}
          {step === 2 && (
            <ul className={s.list}>
              {AUD.map((a) => (
                <li key={a.key}>
                  <span className={s.tile}>
                    <Icon name={a.icon} size={20} />
                  </span>
                  <span className={`${s.text} label-md text-primary`}>{a.label}</span>
                  <Switch label={a.label} checked={aud[a.key]} onChange={(v) => setAud({ ...aud, [a.key]: v })} />
                </li>
              ))}
            </ul>
          )}
          {step === 3 && (
            <ul className={s.list}>
              <li>
                <span className={`${s.text} label-md text-secondary`}>Domain</span>
                <span className="label-md text-primary">{domain.trim()}</span>
              </li>
              <li>
                <span className={`${s.text} label-md text-secondary`}>Permissions</span>
                <span className={s.actions}>
                  {PERMS.map((p) => (
                    <Badge key={p.key} tone={perms[p.key] ? 'success' : 'neutral'}>
                      {p.label.split(' ')[0]}
                    </Badge>
                  ))}
                </span>
              </li>
              <li>
                <span className={`${s.text} label-md text-secondary`}>Who can connect</span>
                <span className={s.actions}>
                  {AUD.filter((a) => aud[a.key]).map((a) => (
                    <Badge key={a.key}>{a.label}</Badge>
                  ))}
                  {!AUD.some((a) => aud[a.key]) && <Badge tone="warning">No one</Badge>}
                </span>
              </li>
            </ul>
          )}
        </div>
        <div className={s.wizFoot}>
          <Button icon={step === 0 ? undefined : 'chevron-left'} onClick={() => (step === 0 ? nav('/admin/settings/connectors') : setStep(step - 1))}>
            {step === 0 ? 'Cancel' : 'Back'}
          </Button>
          <Button
            variant="primary"
            disabled={step === 0 && !valid}
            icon={last ? 'check' : undefined}
            onClick={() => {
              if (!last) return setStep(step + 1);
              saveWorkspace({ domain: domain.trim(), permissions: perms, audiences: aud });
              nav('/admin/settings/connectors');
            }}
          >
            {last ? (editing ? 'Save' : 'Turn on') : 'Next'}
          </Button>
        </div>
      </Card>
    </div>
  );
}
