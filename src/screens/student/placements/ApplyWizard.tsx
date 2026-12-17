import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { KaiNote } from '@/components/composites';
import { BackLink, EmptyState, InfoTip } from '@/components/controls';
import { Card } from '@/components/composites';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { profile, resumes, type ResumeVersion } from '@/data/student/placements.sample';
import { driveById, lpa, placementStore } from './store';
import { CheckRow, ResumePreview, SuccessBlock, cx } from './parts';
import s from './placements.module.css';

const DECLARATIONS = [
  'My profile and résumé are accurate.',
  'I’ll attend every round I’m shortlisted for.',
  'I understand the tier policy.',
];

/**
 * Apply to a drive: Step 1 choose a résumé (with preview) → Step 2 review (eligibility and profile snapshots,
 * what gets frozen, 3 declarations) → Submit → success. Nothing is sent before Submit. KAI never applies for you.
 */
export function ApplyWizard() {
  const navigate = useNavigate();
  const { driveId = '' } = useParams();
  const onClose = () => navigate(`/student/placements/drives/${driveId}`);
  const onTailor = (id: string) => navigate(`/student/placements/drives/${id}?kai=tailor`);
  const drive = driveId ? driveById(driveId) : undefined;
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [pick, setPick] = useState<ResumeVersion>(resumes[0]);
  const [decl, setDecl] = useState([false, false, false]);
  const [appId, setAppId] = useState('');

  usePageBreadcrumb(drive ? `Apply · ${drive.company}` : 'Apply');
  useEffect(() => {
    if (!driveId) return;
    setStep(1);
    setPick(driveById(driveId)?.domain === 'Analytics' || driveById(driveId)?.domain === 'Consulting' ? resumes[2] : resumes[0]);
    setDecl([false, false, false]);
  }, [driveId]);

  if (!drive)
    return (
      <div className={s.page}>
        <BackLink to="/student/placements?tab=opportunities">Opportunities</BackLink>
        <EmptyState icon="search" title="Drive not found" action={<Button to="/student/placements?tab=opportunities">Back to opportunities</Button>} />
      </div>
    );
  const have = drive.skills.filter((k) => k.have).length;
  const title = step === 3 ? `Application submitted to ${drive.company}` : `Apply to ${drive.company}`;
  const sub = `${drive.role} · ${drive.location} · ${lpa(drive.ctc)} · ${drive.deadline}`;

  const footer =
    step === 1 ? (
      <>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="primary" icon="arrow-right" onClick={() => setStep(2)}>
          Next: review
        </Button>
      </>
    ) : step === 2 ? (
      <>
        <Button onClick={() => setStep(1)}>Back</Button>
        <Button
          variant="primary"
          icon="send"
          disabled={!decl.every(Boolean)}
          onClick={() => {
            setAppId(placementStore.apply(drive.id, pick));
            setStep(3);
          }}
        >
          Submit application
        </Button>
      </>
    ) : (
      <>
        <Button to="/student/placements?tab=opportunities">Back to opportunities</Button>
        <Button
          variant="primary"
          to={`/student/placements/applications/${appId}`}
        >
          View application
        </Button>
      </>
    );

  return (
    <div className={s.page}>
      <BackLink to={`/student/placements/drives/${drive.id}`}>{drive.role}</BackLink>
      <Card>
        <div className={s.stack4}>
          {step < 3 && <span className="caption-overline text-brand">Step {step} of 2 · {step === 1 ? 'Choose a résumé' : 'Review application'}</span>}
          <h1 className="heading-lg text-primary">{title}</h1>
          <p className="body-sm text-secondary">{sub}</p>
        </div>
      {step === 1 && (
        <div className={s.wizardBody}>
          <div className={s.stack}>
            <div className={s.rowBetween}>
              <p className="label-md text-primary">Which version should {drive.company} receive?</p>
              <Button size="sm" to={`/student/career?view=resume&r=${pick.id}`} icon="edit">
                Edit résumé
              </Button>
            </div>
            <div className={s.options} role="radiogroup" aria-label="Résumé version">
              {resumes.map((r) => (
                <button key={r.id} type="button" role="radio" aria-checked={pick.id === r.id} className={cx(s.option, pick.id === r.id && s.optionOn)} onClick={() => setPick(r)}>
                  <span className={s.radio} aria-hidden="true" />
                  <span className={s.stack4}>
                    <span className="label-md text-primary">{r.title}</span>
                    <span className="body-xs text-tertiary">
                      Revision {r.revision} · {r.updated}
                    </span>
                  </span>
                </button>
              ))}
            </div>
            <KaiNote
              source="KAI · from the job description and your verified record"
              footer={
                <button type="button" className={cx('label-sm', s.textBtn)} onClick={() => onTailor(drive.id)}>
                  Tailor résumé for this drive
                </button>
              }
            >
              {have} of {drive.skills.length} skills on your record
            </KaiNote>
          </div>
          <div className={s.stack}>
            <p className="label-md text-primary">
              <Icon name="eye" size={16} /> Preview
            </p>
            <ResumePreview resume={pick} />
          </div>
        </div>
      )}

      {step === 2 && (
        <div className={s.wizardBody}>
          <div className={s.stack}>
            <dl className={s.kvGrid}>
              <div className={cx(s.kvBox, s.kvWide)}>
                <dt className="caption-overline text-tertiary">Eligibility snapshot</dt>
                <dd className="body-sm text-primary">
                  <Badge tone="success">Eligible</Badge> CGPA {profile.cgpa.toFixed(2)}, no backlogs
                </dd>
              </div>
              <div className={cx(s.kvBox, s.kvWide)}>
                <dt className="caption-overline text-tertiary">Profile snapshot</dt>
                <dd className="body-sm text-primary">
                  {profile.programme} · Semester {profile.semester} · attendance {profile.attendance}%
                </dd>
              </div>
              <div className={cx(s.kvBox, s.kvWide, s.kvAi)}>
                <dt className="caption-overline text-brand">Résumé attached</dt>
                <dd className="label-md text-primary">
                  {pick.title} · revision {pick.revision}
                </dd>
              </div>
              <div className={cx(s.kvBox, s.kvWide, s.kvWarn)}>
                <dt className="label-md text-warning">
                  After you submit <InfoTip>A frozen copy of this application and résumé revision {pick.revision} is recorded. Later edits won’t change what {drive.company} receives. Withdrawing needs the placement office’s approval.</InfoTip>
                </dt>
              </div>
            </dl>
            <fieldset className={s.stack} style={{ border: 0, padding: 0, margin: 0 }}>
              <legend className="label-md text-primary" style={{ marginBottom: 8 }}>
                Declarations (all required)
              </legend>
              {DECLARATIONS.map((d, i) => (
                <CheckRow key={d} label={d} checked={decl[i]} onChange={(v) => setDecl((x) => x.map((y, j) => (j === i ? v : y)))}>
                  {d}
                </CheckRow>
              ))}
            </fieldset>
          </div>
          <div className={s.stack}>
            <p className="caption-overline text-tertiary">Selected résumé</p>
            <ResumePreview resume={pick} />
          </div>
        </div>
      )}

      {step === 3 && (
        <SuccessBlock title={`${drive.role} · ${drive.company}`}>
          <ul className={cx('body-sm text-secondary', s.bullets)}>
            <li>Recorded at 10:40 · “Submitted · awaiting shortlist”.</li>
            <li>Next round: {drive.process[2] ?? drive.process[1]}.</li>
          </ul>
        </SuccessBlock>
      )}
        <div className={s.rowBetween} style={{ justifyContent: 'flex-end', gap: 8 }}>{footer}</div>
      </Card>
    </div>
  );
}
