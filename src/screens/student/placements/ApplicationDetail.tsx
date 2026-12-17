import { useCallback, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { Alert, Card, CardHeader, KaiNote } from '@/components/composites';
import { BackLink, Dialog, EmptyState, InfoTip, KaiPromptBar, PageHeader, SelectField, TextArea, Toast } from '@/components/controls';
import { useKai, useKaiLauncher } from '@/layout/KaiContext';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { raiseBus } from '@/layout/raiseBus';
import { PAST_ROUNDS_SOURCE, pastRounds, resumes, stageGuide } from '@/data/student/placements.sample';
import career from '../career/career.module.css';
import { appDrive, lpa, placementStore, stageShort, usePlacements } from './store';
import { CheckRow, Logo, ResumePreview, SuccessBlock, TierBadge, cx } from './parts';
import s from './placements.module.css';

const WITHDRAW_REASONS = ['Accepted another offer', 'No longer interested in the role', 'Clash with academics', 'Location doesn’t work for me', 'Something else'];
const LAUNCHER = { context: 'About this application', suggestions: ['How do I prepare for my next round?', 'What happens if I miss a round?'] as [string, string] };

/** Application detail (`/student/placements/applications/:appId`): stage timeline, frozen snapshot, next steps, withdraw. */
export function ApplicationDetail() {
  const { appId = '' } = useParams();
  const st = usePlacements();
  const { ask } = useKai();
  const a = st.apps.find((x) => x.id === appId);
  const d = a ? appDrive(a) : undefined;
  usePageBreadcrumb(d ? `${d.company} application` : 'Application');
  useKaiLauncher(LAUNCHER);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [ack, setAck] = useState(false);
  const [withdrawDone, setWithdrawDone] = useState(false);
  const [frozenOpen, setFrozenOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const closeToast = useCallback(() => setToast(null), []);

  if (!a || !d)
    return (
      <div className={s.page}>
        <BackLink to="/student/placements?tab=applications">My applications</BackLink>
        <EmptyState icon="briefcase" title="Application not found" body="It may have been removed, or the link is out of date." action={<Button to="/student/placements?tab=applications">Back to My applications</Button>} />
      </div>
    );

  const failed = a.state === 'closed';
  const resume = resumes.find((r) => r.id === a.resumeId)!;
  const tipsStage = d.process.slice(a.at).find((p) => pastRounds[d.id]?.[p]) ?? d.process[a.at];
  const tips = pastRounds[d.id]?.[tipsStage];
  /** The round worth practising: the current one, or the first assessment while still at Apply/shortlist. */
  const practice = a.at <= 1 ? d.process.find((p) => /assessment|test|qualifier/i.test(p)) ?? d.process[Math.min(a.at + 1, d.process.length - 1)] : d.process[a.at];
  const offer = st.offers.find((o) => o.appId === a.id);

  return (
    <div className={s.page}>
      <BackLink to="/student/placements?tab=applications">My applications</BackLink>
      <PageHeader
        overline={`Applied ${a.submittedOn} · ${d.type}`}
        title={`${d.company} application`}
        subtitle={`${d.role} · ${d.location} · ${lpa(d.ctc)}`}
        actions={
          <>
            <Badge tone={a.withdraw ? 'warning' : a.tone}>{a.withdraw ? 'Withdrawal pending' : a.status}</Badge>
            {a.state === 'process' && (
              <Button icon="close" disabled={!!a.withdraw} onClick={() => setWithdrawOpen(true)}>
                {a.withdraw ? 'Withdrawal requested' : 'Withdraw'}
              </Button>
            )}
            {(a.state === 'offer' || a.state === 'accepted') && (
              <Button variant="primary" to="/student/placements?tab=offers">
                Go to offers
              </Button>
            )}
          </>
        }
      />
      <KaiPromptBar topic={`this ${d.company} application`} onAsk={ask} prompts={[`What’s next in my ${d.company} process?`, `What do seniors say about ${d.company}’s ${stageShort(practice)}?`, { label: `Make me a practice set for ${d.company}’s ${stageShort(practice)}`, kind: 'draft' }]} />
      {a.withdraw && (
        <Alert tone="warning" title="Withdrawal requested">
          Sent {a.withdraw.on} · “{a.withdraw.reason}”. The placement office reviews it within 2 working days. Until they approve it, keep attending scheduled rounds.
        </Alert>
      )}
      {failed && a.closedReason && (
        <Alert tone="info" title="This application is closed">
          {a.closedReason}
        </Alert>
      )}

      <div className={s.columns}>
        <div className={s.left}>
          <Card aria-labelledby="ap-stages">
            <div className={s.rowBetween}>
              <div className={s.row}>
                <Logo text={d.logo} />
                <div className={s.stack4}>
                  <h2 id="ap-stages" className="heading-sm text-primary">
                    Application stages
                  </h2>
                  <p className="body-xs text-tertiary">
                    {stageShort(d.process[a.at])} · stage {a.at + 1} of {d.process.length}
                  </p>
                </div>
              </div>
              <TierBadge tier={d.tier} />
            </div>
            <ol className={s.timeline}>
              {d.process.map((stage, i) => {
                const done = i < a.at || (a.state === 'accepted' && i === a.at);
                const now = i === a.at && a.state !== 'accepted';
                const stateLabel = done ? 'Completed' : now ? (failed ? 'Ended here' : a.state === 'offer' ? 'Awaiting your response' : 'Current') : failed ? 'Not reached' : 'Upcoming';
                return (
                  <li key={stage} className={cx(s.tlItem, done && s.tlDone, now && s.tlNow)} aria-current={now ? 'step' : undefined}>
                    <span className={cx('label-sm', s.tlDot)}>{done ? <Icon name="check" size={12} /> : i + 1}</span>
                    <div className={s.tlBody}>
                      <p className={cx('label-md', now ? 'text-brand' : done ? 'text-primary' : 'text-secondary')}>{stage}</p>
                      <p className="caption-overline text-tertiary">{stateLabel}</p>
                      <p className="body-sm text-secondary">{stageGuide(stage)}</p>
                      {now && !failed && (
                        <div className={s.stageBox}>
                          <p className="label-md text-primary">
                            <Icon name="info" size={14} /> {a.stageNote ?? 'The recruiter will share details for this stage.'}
                          </p>
                          {a.id === 'app-goldman' && st.interviews.find((x) => x.appId === a.id && x.needsSlot) && (
                            <Button size="sm" icon="calendar" to="/student/placements?tab=interviews">
                              Book a slot
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          </Card>

          {!failed && tips && (
            <KaiNote source={`KAI · ${PAST_ROUNDS_SOURCE} · suggestions only`}>
              <span className="label-sm">Prep for {stageShort(tipsStage)}, from {d.company}’s past rounds: </span>
              {tips.join(' · ')}
            </KaiNote>
          )}
        </div>

        <div className={s.right}>
          <Card aria-labelledby="ap-snap">
            <CardHeader id="ap-snap" title={<>Submitted snapshot <InfoTip>Frozen when you applied. Later edits to your profile or résumé don’t change it.</InfoTip></>} />
            <dl className={s.kvList}>
              <div className={s.kv}>
                <dt className="body-sm text-secondary">Submitted</dt>
                <dd className="body-sm text-primary">{a.submittedOn}</dd>
              </div>
              {a.approvedBy && (
                <div className={s.kv}>
                  <dt className="body-sm text-secondary">Routed by</dt>
                  <dd className="body-sm text-primary">{a.approvedBy}</dd>
                </div>
              )}
              <div className={s.kv}>
                <dt className="body-sm text-secondary">Résumé</dt>
                <dd className="body-sm text-primary">
                  {resume.title} · revision {a.resumeRevision}
                </dd>
              </div>
            </dl>
            <ul className={career.rows}>
              <li className={career.row}>
                <span className={career.tile}>
                  <Icon name="file" size={16} />
                </span>
                <span className={s.grow}>
                  <span className="label-md text-primary" style={{ display: 'block' }}>
                    {resume.title} résumé
                  </span>
                  <span className="body-xs text-tertiary">Résumé · revision {a.resumeRevision} as submitted</span>
                </span>
                <Button size="sm" icon="eye" onClick={() => setFrozenOpen(true)}>
                  View
                </Button>
              </li>
              {a.attachments.map((f) => (
                <li key={f.name} className={career.row}>
                  <span className={career.tile}>
                    <Icon name="attach" size={16} />
                  </span>
                  <span className={s.grow}>
                    <span className="label-md text-primary" style={{ display: 'block' }}>
                      {f.name}
                    </span>
                    <span className="body-xs text-tertiary">
                      {f.kind}
                      {f.note ? ` · ${f.note}` : ''}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </Card>

          <Card aria-labelledby="ap-next">
            <CardHeader id="ap-next" title="Next steps and support" />
            <ul className={career.rows}>
              <li>
                <Button size="sm" icon="users" to="/student/career" className={s.grow}>
                  Talk to your mentor (Career Prep)
                </Button>
              </li>
              <li style={{ marginTop: 8 }}>
                <Button size="sm" variant="ai" onClick={() => ask(`Make me a practice set for ${d.company}’s ${stageShort(practice)} round, from the placement archive.`)}>
                  Practice material for the next round
                </Button>
              </li>
              <li style={{ marginTop: 8 }}>
                <Button size="sm" icon="message" onClick={() => raiseBus.open('placements')}>
                  Ask the placement office
                </Button>
              </li>
            </ul>
            {offer && (
              <p className="body-xs text-secondary">
                Offer: {offer.role} · {lpa(offer.ctc)} · {offer.state === 'pending' ? `respond by ${offer.respondBy}` : offer.state}
              </p>
            )}
          </Card>
        </div>
      </div>

      <Dialog open={frozenOpen} onClose={() => setFrozenOpen(false)} width={720} title={`${resume.title} résumé · as submitted`} description={`Frozen ${a.submittedOn}. This is exactly what ${d.company} received.`}>
        <ResumePreview resume={{ ...resume, revision: a.resumeRevision }} frozen={`Frozen copy · revision ${a.resumeRevision}`} />
      </Dialog>

      <Dialog
        open={withdrawOpen}
        onClose={() => {
          setWithdrawOpen(false);
          setWithdrawDone(false);
        }}
        width={520}
        title={withdrawDone ? 'Withdrawal requested' : `Withdraw from ${d.company}?`}
        description={withdrawDone ? undefined : 'Needs the placement office’s approval.'}
        footer={
          withdrawDone ? (
            <Button variant="primary" onClick={() => { setWithdrawOpen(false); setWithdrawDone(false); }}>
              Done
            </Button>
          ) : (
            <>
              <Button onClick={() => setWithdrawOpen(false)}>Cancel</Button>
              <Button
                variant="danger"
                disabled={!reason || !ack || (reason === 'Something else' && !note.trim())}
                onClick={() => {
                  placementStore.requestWithdraw(a.id, note.trim() ? `${reason}: ${note.trim()}` : reason);
                  setWithdrawDone(true);
                  setToast(`Withdrawal request sent for ${d.company}`);
                }}
              >
                Request withdrawal
              </Button>
            </>
          )
        }
      >
        {withdrawDone ? (
          <SuccessBlock title="Sent to the placement office">
            <ul className={cx('body-sm text-secondary', s.bullets)}>
              <li>Reviewed within 2 working days. Stays active until then.</li>
            </ul>
          </SuccessBlock>
        ) : (
          <>
            <label className={s.field}>
              <span className="label-md text-primary">Reason (required)</span>
              <SelectField label="Reason for withdrawing" value={reason} onChange={setReason}>
                <option value="" disabled>
                  Choose a reason
                </option>
                {WITHDRAW_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </SelectField>
            </label>
            <label className={s.field}>
              <span className="label-md text-primary">Details {reason === 'Something else' ? '(required)' : '(optional)'}</span>
              <TextArea aria-label="Withdrawal details" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
            </label>
            <CheckRow label="I understand withdrawal needs approval." checked={ack} onChange={setAck}>
              I understand the withdrawal needs the placement office’s approval and isn’t final until then.
            </CheckRow>
          </>
        )}
      </Dialog>
      {toast && <Toast tone="success" message={toast} onClose={closeToast} />}
    </div>
  );
}
