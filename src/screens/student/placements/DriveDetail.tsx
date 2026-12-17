import { useCallback, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { Alert, Card, CardHeader, KaiNote } from '@/components/composites';
import { BackLink, EmptyState, KaiPromptBar, PageHeader, Toast } from '@/components/controls';
import { useKai, useKaiLauncher } from '@/layout/KaiContext';
import { useKaiParam } from '@/layout/kaiActions';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { raiseBus } from '@/layout/raiseBus';
import { profile } from '@/data/student/placements.sample';
import { ResumeTailor } from '@/screens/student/career/ResumeTailor';
import { driveById, driveJob, driveStatus, lpa, usePlacements } from './store';
import { EligLine, Logo, TierBadge, cx } from './parts';
import s from './placements.module.css';

/** Drive detail (`/student/placements/drives/:driveId`): role, eligibility, process, pay, KAI skills match, apply. */
export function DriveDetail() {
  const { driveId = '' } = useParams();
  const d = driveById(driveId);
  const st = usePlacements();
  const navigate = useNavigate();
  const { ask } = useKai();
  usePageBreadcrumb(d ? `${d.company} · ${d.role}` : 'Drive');
  useKaiLauncher(LAUNCHER);
  const [tailor, setTailor] = useState(false);
  useKaiParam('tailor', () => setTailor(true));
  const [toast, setToast] = useState<string | null>(null);
  const closeToast = useCallback(() => setToast(null), []);

  if (!d)
    return (
      <div className={s.page}>
        <BackLink to="/student/placements?tab=opportunities">Opportunities</BackLink>
        <EmptyState icon="search" title="Drive not found" body="It may have been removed by the placement office." action={<Button to="/student/placements?tab=opportunities">Back to opportunities</Button>} />
      </div>
    );

  const ds = driveStatus(st, d);
  const have = d.skills.filter((k) => k.have);
  const blocked = ds.kind === 'ineligible' || ds.kind === 'frozen' || ds.kind === 'notRegistered' || ds.kind === 'closed';
  const rules = [
    { label: `CGPA ${d.rule.cgpa.toFixed(1)} or above`, you: profile.cgpa.toFixed(2), ok: profile.cgpa >= d.rule.cgpa },
    { label: d.rule.branches ? `Branch: ${d.rule.branches.join(', ')}` : 'All branches', you: profile.branch, ok: !d.rule.branches || d.rule.branches.includes(profile.branch) },
    { label: 'No active backlogs', you: 'None', ok: true },
    { label: 'Overall attendance 75% or above', you: `${profile.attendance}%`, ok: true },
  ];

  const primary =
    ds.kind === 'eligible' ? (
      <Button variant="primary" icon="send" to={`/student/placements/drives/${d.id}/apply`}>
        Apply
      </Button>
    ) : ds.kind === 'applied' ? (
      <Button variant="primary" to={`/student/placements/applications/${ds.app.id}`}>
        View application
      </Button>
    ) : ds.kind === 'notRegistered' ? (
      <Button variant="primary" to="/student/placements">
        Opt in to apply
      </Button>
    ) : (
      <Button disabled>{ds.kind === 'closed' ? 'Applications closed' : ds.kind === 'frozen' ? 'Frozen by tier rule' : 'Not eligible'}</Button>
    );

  return (
    <div className={s.page}>
      <BackLink to="/student/placements?tab=opportunities">Opportunities</BackLink>
      <PageHeader
        overline={`${d.type} · ${d.cycle === 'main' ? '2026–27 Campus placements' : 'Early & pre-placement drives'}`}
        title={d.role}
        subtitle={`${d.company} · ${d.location} · ${d.workMode}`}
        actions={
          <>
            <Button variant="ai" onClick={() => setTailor(true)}>
              Tailor résumé for this drive
            </Button>
            {primary}
          </>
        }
      />
      <KaiPromptBar topic={`${d.company}`} onAsk={ask} prompts={[`What does ${d.company} ask in interviews?`, `Am I a good fit for ${d.company}?`, { label: `Draft questions to ask ${d.company}`, kind: 'draft' }]} />

      <Card aria-labelledby="dr-sum">
        <div className={s.offerTop}>
          <Logo text={d.logo} size="lg" />
          <div className={cx(s.grow, s.stack4)}>
            <div className={s.row}>
              <h2 id="dr-sum" className="heading-md text-primary">
                {d.company}
              </h2>
              <TierBadge tier={d.tier} />
              <Badge tone="neutral">{d.type}</Badge>
            </div>
            <p className="body-sm text-secondary">
              {d.industry} · {d.alumni} Ken University alumni work here
            </p>
            <EligLine st={ds} />
          </div>
          <div className={s.stack4} style={{ alignItems: 'flex-end' }}>
            <span className="heading-lg text-primary tabular">{lpa(d.ctc)}</span>
            <span className={`body-xs ${d.daysLeft >= 0 && d.daysLeft <= 5 ? 'text-warning' : 'text-tertiary'}`}>{d.deadline}</span>
          </div>
        </div>
        {blocked && 'reason' in ds && (
          <Alert
            tone={ds.kind === 'ineligible' ? 'danger' : 'warning'}
            title={ds.kind === 'ineligible' ? 'You’re not eligible for this drive' : ds.kind === 'frozen' ? 'Frozen by the tier rule' : ds.kind === 'closed' ? 'Applications are closed' : 'Opt in to apply'}
          >
            <p>{ds.reason}</p>
            {ds.kind === 'ineligible' && (
              <div className={s.row} style={{ marginTop: 8 }}>
                <Button size="sm" icon="message" onClick={() => raiseBus.open('placements')}>
                  Raise a query
                </Button>
              </div>
            )}
          </Alert>
        )}
        {ds.kind === 'ineligible' && (
          <KaiNote
            source={
              /CGPA/.test(ds.short)
                ? `${d.company} needs CGPA ${d.rule.cgpa.toFixed(1)}; yours is ${profile.cgpa.toFixed(2)} over 84 credits. Semester 6 results come out in January, after this drive closes (${d.deadline.replace('Apply by ', '')}), so they can’t change this one. Drives with an 8.5 or lower cutoff stay open to you. From the drive’s criteria and your verified record.`
                : `This drive hires for analog and digital chip design, taught in ECE and EEE. Computer Science students aren’t in its eligible list. Similar Super-Dream roles open to you: Amazon and PhonePe.`
            }
          >
            {/CGPA/.test(ds.short) ? `Needs CGPA ${d.rule.cgpa.toFixed(1)}; yours is ${profile.cgpa.toFixed(2)}` : 'Not open to Computer Science'}
          </KaiNote>
        )}
      </Card>

      <div className={s.columns}>
        <div className={s.left}>
          <Card aria-labelledby="dr-about">
            <CardHeader id="dr-about" title="About the role" />
            <p className="body-sm text-primary">{d.about}</p>
            <ul className={cx('body-sm text-secondary', s.bullets)}>
              {d.responsibilities.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </Card>
          <Card aria-labelledby="dr-elig">
            <CardHeader id="dr-elig" title="Eligibility criteria" />
            <p className="body-xs text-tertiary">{d.criteria}</p>
            <ul className={s.list} style={{ gap: 8 }}>
              {rules.map((r) => (
                <li key={r.label} className={s.ruleRow}>
                  <span className={r.ok ? s.ruleOk : s.ruleNo}>
                    <Icon name={r.ok ? 'check' : 'close'} size={16} label={r.ok ? 'Meets' : 'Doesn’t meet'} />
                  </span>
                  <span className={cx('body-sm text-primary', s.grow)}>{r.label}</span>
                  <span className={cx('body-sm tabular', r.ok ? 'text-primary' : 'text-danger')}>You: {r.you}</span>
                </li>
              ))}
            </ul>
          </Card>
          <Card aria-labelledby="dr-proc">
            <CardHeader id="dr-proc" title="Selection process" />
            <ol className={s.process}>
              {d.process.map((p, i) => (
                <li key={p}>
                  <span className={cx('label-sm text-primary', s.processStep)}>
                    <span className={cx('label-sm', s.processNum)}>{i + 1}</span>
                    {p}
                  </span>
                  {i < d.process.length - 1 && (
                    <span className={s.chev}>
                      <Icon name="chevron-right" size={14} />
                    </span>
                  )}
                </li>
              ))}
            </ol>
          </Card>
          <Card aria-labelledby="dr-pay">
            <CardHeader id="dr-pay" title="Compensation" />
            <dl className={s.kvList}>
              {d.pay.map((p) => (
                <div key={p.label} className={s.kv}>
                  <dt className="body-sm text-secondary">{p.label}</dt>
                  <dd className="body-sm text-primary tabular">{p.value}</dd>
                </div>
              ))}
              <div className={s.kv}>
                <dt className="label-md text-primary">Total CTC (year 1)</dt>
                <dd className="label-md text-primary tabular">{lpa(d.ctc)}</dd>
              </div>
            </dl>
          </Card>
        </div>

        <div className={s.right}>
          <Card aria-labelledby="dr-skills">
            <CardHeader id="dr-skills" title="Skills match" />
            <p className={s.meter}>
              <span className="numeric-md text-primary">
                {have.length}/{d.skills.length}
              </span>
              <span className="body-sm text-secondary">skills match your Software Engineer résumé</span>
            </p>
            <ul className={s.list}>
              {d.skills.map((k) => (
                <li key={k.name} className={s.skill}>
                  <span className={k.have ? s.skillHave : s.skillGap}>
                    <Icon name={k.have ? 'check' : 'alert'} size={14} label={k.have ? 'On your record' : 'Gap'} />
                  </span>
                  <div>
                    <p className="label-md text-primary">{k.name}</p>
                    <p className="body-xs text-secondary">{k.evidence}</p>
                  </div>
                </li>
              ))}
            </ul>
            <KaiNote
              source="KAI · from the job description and your verified courses, projects and internship"
              footer={
                <button type="button" className={cx('label-sm', s.textBtn)} onClick={() => setTailor(true)}>
                  Tailor résumé for this drive
                </button>
              }
            >
              Only skills your record backs up
            </KaiNote>
          </Card>
          <Card aria-labelledby="dr-co">
            <CardHeader id="dr-co" title="Company details" />
            <dl className={s.kvList}>
              <div className={s.kv}>
                <dt className="body-sm text-secondary">Industry</dt>
                <dd className="body-sm text-primary">{d.industry}</dd>
              </div>
              <div className={s.kv}>
                <dt className="body-sm text-secondary">Location</dt>
                <dd className="body-sm text-primary">
                  {d.location} · {d.workMode}
                </dd>
              </div>
              <div className={s.kv}>
                <dt className="body-sm text-secondary">Alumni working here</dt>
                <dd className="body-sm text-primary">{d.alumni}</dd>
              </div>
            </dl>
            <Button size="sm" icon="users" onClick={() => navigate('/student/career')}>
              Ask an alum through Career Prep
            </Button>
          </Card>
        </div>
      </div>

      <ResumeTailor key={d.id} open={tailor} jobId={`pl-${d.id}`} extraJob={driveJob(d)} onClose={() => setTailor(false)} onSaved={(m) => setToast(m)} />
      {toast && <Toast tone="success" message={toast} onClose={closeToast} />}
    </div>
  );
}

const LAUNCHER = { context: 'About this drive', suggestions: ['Why am I (not) eligible for this drive?', 'What do seniors say about this company’s rounds?'] as [string, string] };
