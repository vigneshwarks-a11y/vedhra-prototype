import { useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Card } from '@/components/composites';
import { BackLink, Input, PageHeader, SelectField, Stepper, TextArea } from '@/components/controls';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { useKaiLauncher } from '@/layout/KaiContext';
import { orgTypes } from '@/data/student/placements.sample';
import { placementStore, usePlacements } from './store';
import { CheckRow, SuccessBlock, cx } from './parts';
import s from './placements.module.css';
import { DateField } from '@/components/DateField';

const STEPS = ['Requirement', 'Details', 'Company', 'Upload', 'Review and submit'];
const LAUNCHER = { context: 'Internship proof', suggestions: ['Which documents count as proof?', 'Does my Razorpay internship count for Semester 6?'] as [string, string] };

const fmt = (iso: string) => (iso ? new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
const weeks = (a: string, b: string) => (a && b ? Math.max(0, Math.round((+new Date(b) - +new Date(a)) / (7 * 864e5))) : 0);

/** Submit internship proof (`/student/placements/proofs/new?req=`): 5 steps → under review. */
export function ProofWizard() {
  usePageBreadcrumb('Submit internship proof');
  useKaiLauncher(LAUNCHER);
  const st = usePlacements();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const open = st.requirements.filter((r) => r.status === 'none');
  const [step, setStep] = useState(0);
  const [req, setReq] = useState(params.get('req') && open.some((r) => r.id === params.get('req')) ? params.get('req')! : (open[0]?.id ?? ''));
  const [role, setRole] = useState('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [supervisor, setSupervisor] = useState('');
  const [org, setOrg] = useState('');
  const [orgType, setOrgType] = useState(orgTypes[0]);
  const [location, setLocation] = useState('');
  const [desc, setDesc] = useState('');
  const [file, setFile] = useState('');
  const [sure, setSure] = useState(false);
  const [done, setDone] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const requirement = st.requirements.find((r) => r.id === req);
  const w = weeks(start, end);
  const need = Number(requirement?.duration.split(' ')[0] ?? 0);

  const valid = [!!req, !!role.trim() && !!start && !!end && end > start, !!org.trim() && !!location.trim(), !!file, sure][step];

  if (done && requirement)
    return (
      <div className={s.page}>
        <BackLink to="/student/placements?tab=requirements">Requirements and proofs</BackLink>
        <Card>
          <SuccessBlock title="Proof submitted · under review">
            <p className="body-sm text-secondary">
              {requirement.title}: {role} at {org} ({fmt(start)} to {fmt(end)}).
            </p>
            <ul className={cx('body-sm text-secondary', s.bullets)}>
              <li>Reviewed within 3 working days, by Mon 7 Dec.</li>
            </ul>
            <Button variant="primary" onClick={() => navigate('/student/placements?tab=requirements')}>
              Back to requirements
            </Button>
          </SuccessBlock>
        </Card>
      </div>
    );

  return (
    <div className={s.page}>
      <BackLink to="/student/placements?tab=requirements">Requirements and proofs</BackLink>
      <PageHeader overline={`Step ${step + 1} of 5 · ${STEPS[step]}`} title="Submit internship proof" />
      <div className={s.stepperWrap}>
        <Stepper steps={STEPS} current={step} />
      </div>
      <Card aria-label={STEPS[step]}>
        {step === 0 &&
          (open.length === 0 ? (
            <p className="body-sm text-secondary">Every requirement has a proof.</p>
          ) : (
            <div className={s.options} role="radiogroup" aria-label="Requirement">
              {open.map((r) => (
                <button key={r.id} type="button" role="radio" aria-checked={req === r.id} className={cx(s.option, req === r.id && s.optionOn)} onClick={() => setReq(r.id)}>
                  <span className={s.radio} aria-hidden="true" />
                  <span className={s.stack4}>
                    <span className="label-md text-primary">{r.title}</span>
                    <span className="body-xs text-secondary">
                      {r.duration} · due {r.deadline} · {r.allowed}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          ))}

        {step === 1 && (
          <div className={s.fields}>
            <label className={cx(s.field, s.fieldWide)}>
              <span className="label-md text-primary">Role or designation</span>
              <Input aria-label="Role or designation" value={role} onChange={(e) => setRole(e.target.value)} placeholder="e.g. Backend Engineering Intern" />
            </label>
            <div className={s.field}>
              <DateField label="Start date" value={start} onChange={setStart} />
            </div>
            <div className={s.field}>
              <DateField label="End date" value={end} min={start || undefined} onChange={setEnd} />
            </div>
            <p className={cx('body-sm', s.fieldWide, w && w < need ? 'text-warning' : 'text-secondary')}>
              {start && end
                ? end > start
                  ? `Duration: ${w} weeks${w < need ? ` · this requirement needs ${need} weeks` : ' · meets the requirement'}`
                  : 'End date must be after the start date'
                : `This requirement needs ${requirement?.duration ?? ''}.`}
            </p>
            <label className={cx(s.field, s.fieldWide)}>
              <span className="label-md text-primary">Supervisor name and email (optional)</span>
              <Input aria-label="Supervisor details" value={supervisor} onChange={(e) => setSupervisor(e.target.value)} placeholder="e.g. Karthik V · karthik@company.com" />
            </label>
          </div>
        )}

        {step === 2 && (
          <div className={s.fields}>
            <label className={s.field}>
              <span className="label-md text-primary">Organisation name</span>
              <Input aria-label="Organisation name" value={org} onChange={(e) => setOrg(e.target.value)} placeholder="e.g. Freshworks" />
            </label>
            <label className={s.field}>
              <span className="label-md text-primary">Organisation type</span>
              <SelectField label="Organisation type" value={orgType} onChange={setOrgType} options={orgTypes.map((o) => ({ value: o, label: o }))} />
            </label>
            <label className={cx(s.field, s.fieldWide)}>
              <span className="label-md text-primary">Location</span>
              <Input aria-label="Location" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. Chennai or Remote" />
            </label>
            <label className={cx(s.field, s.fieldWide)}>
              <span className="label-md text-primary">Brief description (optional)</span>
              <TextArea aria-label="Brief description" rows={3} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="What you worked on, in your own words" />
            </label>
            <p className="body-xs text-tertiary">Allowed for this requirement: {requirement?.allowed}</p>
          </div>
        )}

        {step === 3 &&
          (file ? (
            <div className={s.fileRow}>
              <Icon name="file" size={16} />
              <span className="body-sm">{file} attached</span>
              <button type="button" className={cx('label-sm', s.textBtn)} onClick={() => setFile('')}>
                Remove
              </button>
            </div>
          ) : (
            <div className={s.drop}>
              <Icon name="upload" size={24} />
              <p className="label-md text-primary">Offer letter or completion certificate</p>
              <p className="body-sm text-secondary">PDF, PNG or JPG up to 5 MB</p>
              <input ref={fileRef} type="file" accept="application/pdf,image/png,image/jpeg" className="visually-hidden" aria-label="Choose proof document" onChange={(e) => setFile(e.target.files?.[0]?.name ?? '')} />
              <div className={s.row}>
                <Button size="sm" onClick={() => fileRef.current?.click()}>
                  Choose file
                </Button>
                <Button size="sm" onClick={() => setFile(`${(org.trim() || 'internship').replace(/\s+/g, '_')}_completion_certificate.pdf`)}>
                  Use a sample file
                </Button>
              </div>
            </div>
          ))}

        {step === 4 && (
          <div className={s.stack}>
            <dl className={s.kvGrid}>
              {[
                ['Requirement', requirement?.title],
                ['Role', role],
                ['Dates', `${fmt(start)} to ${fmt(end)} · ${w} weeks`],
                ['Organisation', `${org} · ${orgType}`],
                ['Location', location],
                ['Document', file],
                ...(supervisor ? [['Supervisor', supervisor]] : []),
              ].map(([k, v]) => (
                <div key={k} className={s.kvBox}>
                  <dt className="caption-overline text-tertiary">{k}</dt>
                  <dd className="body-sm text-primary">{v}</dd>
                </div>
              ))}
            </dl>
            <CheckRow label="I confirm the information is accurate." checked={sure} onChange={setSure}>
              I confirm the information above is accurate. The placement office may contact the organisation to verify it.
            </CheckRow>
          </div>
        )}

        <div className={s.wizardFoot}>
          <Button onClick={() => (step === 0 ? navigate('/student/placements?tab=requirements') : setStep(step - 1))}>{step === 0 ? 'Cancel' : 'Back'}</Button>
          {step < 4 ? (
            <Button variant="primary" icon="arrow-right" disabled={!valid} onClick={() => setStep(step + 1)}>
              Continue
            </Button>
          ) : (
            <Button
              variant="primary"
              icon="send"
              disabled={!valid}
              onClick={() => {
                placementStore.submitProof(req, { org: org.trim(), role: role.trim(), dates: `${fmt(start)} to ${fmt(end)}`, file, on: 'Submitted Wed 2 Dec 2026 · under review' });
                setDone(true);
              }}
            >
              Submit proof
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}
