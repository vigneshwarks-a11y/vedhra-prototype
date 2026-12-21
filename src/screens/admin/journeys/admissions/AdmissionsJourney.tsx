import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { EmptyState, InfoTip, Input, SelectField, TextArea, Toast } from '@/components/controls';
import { Badge, Progress } from '@/components/primitives';
import { useAdminRole } from '@/screens/admin/adminRole';
import { decisionOf, dueLabel, forItem, useAssignments } from '@/screens/admin/assign/assignStore';
import { fmtTarget, proposeTarget, timeOf, useTargets } from '@/screens/admin/targets/targetStore';
import { N, TCard, Table, nf } from '@/screens/admin/intel/IntelKit';
import { COUNSELLORS, feePaidOf, filledOf, filledTotal, logCalls, offeredOf, reportWeek, sendPlan, useAdmissionsJourney } from './admissionsStore';
import { INTAKE_CHAIR_ITEM, INTAKE_VC_ITEM, PROGRAMMES, SEATFILL_ITEM, SEATS_NOW, defaultProposal, forecastOf, groupTargetFor, isBehind, progByName, type TargetLine } from './intakeModel';
import j from './journey.module.css';

/**
 * Admissions Head row of the overall user flow, as three tabs of Admissions intelligence:
 * Enrolment planning (the agent: flags programmes behind → asks a few questions → forecast and recommended offers,
 * counsellor calls and a campaign → the Admissions Head approves and sends or assigns → seat fill tracks the effect),
 * Intake target (per programme with forecast and capacity → Send for approval → VC → Chairman, via the targets flow
 * and the shared work model), and Seat fill (seats filled against the approved target → Report weekly → cockpit).
 */

const CAMPAIGN: Record<string, string> = {
  MBA: 'Alumni referral drive and two employer-sponsored seats',
  'B.Des': 'Portfolio days in 4 cities and earlier offers for strong portfolios',
  'B.Tech Electronics': 'Lab-tour campaign at Pune for applicants who visited',
  'M.Sc Data Science': 'Scholarship webinar for applicants with a data portfolio',
  BBA: 'School visits in Pune with parents’ evenings',
  'B.Tech Computer Science': 'Waiting-list offers in merit order',
};

/* ───────── Enrolment planning agent ───────── */
export function EnrolmentPlan() {
  const role = useAdminRole();
  const can = role.key === 'admissions';
  const [qs, setQs] = useSearchParams();
  const st = useAdmissionsJourney();
  const behind = PROGRAMMES.filter(isBehind);
  const prog = qs.get('prog') && progByName(qs.get('prog')!) ? qs.get('prog')! : null;
  const p = prog ? progByName(prog)! : null;
  const fc = p ? forecastOf(p) : 0;
  const gap = p ? Math.max(0, p.seats - fc) : 0;
  const waiting = p ? p.applied - p.offered : 0;
  const openOffers = p ? p.offered - p.accepted : 0;
  const [offers, setOffers] = useState('');
  const [scholar, setScholar] = useState('10');
  const [campaign, setCampaign] = useState<'Yes' | 'No'>('Yes');
  const [stage, setStage] = useState<'ask' | 'result'>('ask');
  const [pick, setPick] = useState({ offers: true, calls: true, campaign: true });
  const [toast, setToast] = useState<string | null>(null);

  const recOffers = Math.min(waiting, Math.round(gap / 0.4) || 10);
  const nOffers = offers === '' ? recOffers : Math.max(0, Math.min(waiting, Number(offers) || 0));
  const nCalls = Math.min(openOffers, Math.max(12, Math.round(openOffers * 0.5)));
  const nSch = Math.max(0, Number(scholar) || 0);
  const gain = (pick.offers ? Math.round(nOffers * 0.4) : 0) + (pick.calls ? Math.round(nCalls * 0.3) : 0) + (pick.campaign && campaign === 'Yes' ? 4 + Math.round(nSch * 0.8) : 0);
  const choose = (x: string | null) => {
    const n = new URLSearchParams(qs);
    if (x) n.set('prog', x);
    else n.delete('prog');
    setQs(n, { replace: true });
    setStage('ask');
    setOffers('');
  };
  const approve = () => {
    if (!p) return;
    const out = sendPlan(p.prog, { offers: pick.offers ? nOffers : 0, calls: pick.calls ? nCalls : 0, campaign: pick.campaign && campaign === 'Yes' ? CAMPAIGN[p.prog] : undefined, scholarships: nSch });
    setToast(`${out.length} actions sent for ${p.prog}. Calls are assigned to ${COUNSELLORS.join(', ')}; the effect shows in Seat fill.`);
    choose(null);
  };
  const log = st.sent;

  return (
    <div className={j.stack}>
      {!p && (
        <TCard title="Programmes behind" info="Filling more than 5 points slower than last year. KAI forecasts each programme’s intake on the current pace from the admissions CRM.">
          {behind.length ? (
            <Table head={['Programme', 'Seats', 'Accepted', 'KAI forecast', 'Short by', 'Plan']} numFrom={1} label="Programmes behind">
              {behind.map((x) => (
                <tr key={x.prog}>
                  <td>{x.prog}</td>
                  <N>{nf(x.seats)}</N>
                  <N>{nf(filledOf(x.prog, st))}</N>
                  <N>{nf(forecastOf(x))}</N>
                  <N>
                    <span className="text-danger">{nf(Math.max(0, x.seats - forecastOf(x)))}</span>
                  </N>
                  <td>
                    <Button size="sm" variant="ai" onClick={() => choose(x.prog)}>
                      Plan with KAI
                    </Button>
                  </td>
                </tr>
              ))}
            </Table>
          ) : (
            <EmptyState title="No programme is behind" body="KAI checks the funnel every morning." />
          )}
        </TCard>
      )}

      {p && stage === 'ask' && (
        <section className={j.card} aria-label="KAI questions">
          <div className={j.spread}>
            <div>
              <h2 className="heading-sm">{`Enrolment plan · ${p.prog}`}</h2>
              <p className="body-sm text-secondary">{`${nf(p.accepted)} of ${nf(p.seats)} accepted · forecast ${nf(fc)} (${nf(gap)} short)`}</p>
              <p className="body-xs text-tertiary">{`${nf(openOffers)} offers open · ${nf(waiting)} waiting`}</p>
            </div>
            <Button size="sm" onClick={() => choose(null)}>
              Back to the list
            </Button>
          </div>
          <div className={j.qs}>
            <label className={j.field}>
              <span className="label-sm">Extra offers from the waiting list</span>
              <Input type="number" aria-label="Offers" value={offers} placeholder={String(recOffers)} onChange={(e) => setOffers(e.target.value)} />
              <span className="body-xs text-tertiary">{`KAI suggests ${recOffers} · 4 in 10 become seats`}</span>
            </label>
            <label className={j.field}>
              <span className="label-sm">Scholarship seats</span>
              <Input type="number" aria-label="Scholarship seats" value={scholar} onChange={(e) => setScholar(e.target.value)} />
            </label>
            <label className={j.field}>
              <span className="label-sm">Run a campaign this week?</span>
              <SelectField label="Campaign" value={campaign} onChange={setCampaign} options={[{ value: 'Yes', label: 'Yes' }, { value: 'No', label: 'No' }]} />
              <span className="body-xs text-tertiary">{CAMPAIGN[p.prog]}</span>
            </label>
          </div>
          <div className={j.row}>
            <Button variant="ai" onClick={() => setStage('result')}>
              Confirm and plan
            </Button>
          </div>
        </section>
      )}

      {p && stage === 'result' && (
        <section className={j.card} aria-label="KAI plan for review">
          <div className={j.spread}>
            <div>
              <h2 className="heading-sm">{`KAI’s plan for ${p.prog}`}</h2>
              <p className={`body-sm text-secondary ${j.row}`}>
                {`Forecast ${nf(fc)} → ${nf(Math.min(p.seats, fc + gain))} of ${nf(p.seats)} seats`}
                <InfoTip label="About the forecast">Forecasts assume last year’s offer-to-join rate by programme. Counsellors have no login in this demo, so their calls are recorded under the Admissions Head.</InfoTip>
              </p>
            </div>
            <Badge tone="info">For your review</Badge>
          </div>
          <Table head={['', 'Action', 'Type', 'Who', 'Est. seats']} numFrom={4} label="KAI plan">
            <tr>
              <td className={j.tick}>
                <Checkbox aria-label="Send offers" checked={pick.offers} onChange={(e) => setPick({ ...pick, offers: e.target.checked })} />
              </td>
              <td>{`Send ${nOffers} offers to waiting applicants, ranked by fit`}</td>
              <td>
                <Badge tone="neutral">Offers</Badge>
              </td>
              <td className="text-secondary">Admissions office</td>
              <N>{Math.round(nOffers * 0.4)}</N>
            </tr>
            <tr>
              <td className={j.tick}>
                <Checkbox aria-label="Assign counsellor calls" checked={pick.calls} onChange={(e) => setPick({ ...pick, calls: e.target.checked })} />
              </td>
              <td>{`Call ${nCalls} offer holders who have not accepted`}</td>
              <td>
                <Badge tone="neutral">Counsellor calls</Badge>
              </td>
              <td className="text-secondary">{COUNSELLORS.join(', ')}</td>
              <N>{Math.round(nCalls * 0.3)}</N>
            </tr>
            <tr>
              <td className={j.tick}>
                <Checkbox aria-label="Run the campaign" checked={pick.campaign && campaign === 'Yes'} disabled={campaign === 'No'} onChange={(e) => setPick({ ...pick, campaign: e.target.checked })} />
              </td>
              <td>{campaign === 'No' ? `${CAMPAIGN[p.prog]} (no campaign this week)` : `${CAMPAIGN[p.prog]} · ${nSch} scholarship seats`}</td>
              <td>
                <Badge tone="neutral">Campaign</Badge>
              </td>
              <td className="text-secondary">Admissions office</td>
              <N>{campaign === 'No' ? '–' : 4 + Math.round(nSch * 0.8)}</N>
            </tr>
          </Table>
          <div className={j.row}>
            <Button variant="primary" icon="send" disabled={!can || !(pick.offers || pick.calls || (pick.campaign && campaign === 'Yes'))} onClick={approve}>
              Approve, send and assign
            </Button>
            <Button onClick={() => setStage('ask')}>Change the answers</Button>
            {!can && <span className="body-xs text-secondary">Admissions Head sends</span>}
          </div>
        </section>
      )}

      <TCard title="Sent and assigned" info="Offers and campaigns sent, and calls assigned to counsellors. Log a counsellor’s result when the calls are done; the weekly report counts it in seat fill.">
        {log.length ? (
          <Table head={['Programme', 'What', 'To', 'Sent', 'Status', 'Result']} label="Sent and assigned">
            {log.map((x) => (
              <tr key={x.id}>
                <td>{x.prog}</td>
                <td className="body-sm">{x.label}</td>
                <td className="body-sm">{x.kind === 'calls' ? `${x.to} (counsellor)` : x.to}</td>
                <td className="body-sm">{timeOf(x.at)}</td>
                <td>
                  <Badge tone={x.status === 'done' ? 'success' : x.status === 'assigned' ? 'info' : 'neutral'}>{x.status === 'done' ? `Done${x.result != null ? ` · ${x.result} accepted` : ''}` : x.status === 'assigned' ? 'Assigned' : 'Sent'}</Badge>
                  {x.counted ? <span className="body-xs text-tertiary">{` · counted in week ${x.counted}`}</span> : null}
                </td>
                <td>
                  {x.kind === 'calls' && x.status !== 'done' && can ? (
                    <Button size="sm" onClick={() => (logCalls(x.id, Math.round(x.count * 0.3)), setToast(`${x.to}: ${Math.round(x.count * 0.3)} of ${x.count} offer holders accepted after the call.`))}>
                      Log result
                    </Button>
                  ) : null}
                </td>
              </tr>
            ))}
          </Table>
        ) : (
          <p className={`body-sm text-tertiary ${j.pad}`}>Nothing sent yet.</p>
        )}
      </TCard>
      {toast && <Toast tone="success" message={toast} onClose={() => setToast(null)} />}
    </div>
  );
}

/* ───────── Intake target ───────── */
const STEP_TONE = { done: 'success', now: 'warning', next: 'neutral', back: 'danger' } as const;

export function IntakeTarget() {
  const role = useAdminRole();
  const tst = useTargets();
  const ast = useAssignments();
  const e = tst.intake;
  const vcI = decisionOf(INTAKE_VC_ITEM, ast);
  const chI = decisionOf(INTAKE_CHAIR_ITEM, ast);
  const sentLines = (vcI?.data?.lines as TargetLine[] | undefined) ?? null;
  const [lines, setLines] = useState<TargetLine[]>(() => sentLines ?? defaultProposal());
  const [reason, setReason] = useState('60 more B.Tech Computer Science seats at Pune: 3,120 applications for 240 seats this year, and KAI forecasts demand above capacity. Other programmes stay at this year’s seats.');
  const [toast, setToast] = useState<string | null>(null);
  const group = groupTargetFor(lines, e.value);
  const waitingOnOthers = e.status === 'proposed' || (e.status === 'withChairman' && !!chI && chI.status === 'open');
  const canSend = role.key === 'admissions' && !waitingOnOthers;
  const who = `${role.name}, Head of Admissions`;
  const send = () => {
    proposeTarget('intake', who, group, reason.trim(), { lines });
    setToast(`Sent to the Vice-Chancellor: ${fmtTarget('intake', group)} for 2027-28. After the VC approves, it goes to the Chairman.`);
  };
  const setLine = (prog: string, v: string) => setLines((ls) => ls.map((l) => (l.prog === prog ? { ...l, proposed: Math.max(0, Number(v) || 0) } : l)));

  const vcState = e.status === 'proposed' ? 'now' : e.status === 'returned' && vcI?.decision === 'returned' && !chI ? 'back' : e.status === 'withChairman' || e.status === 'approved' ? 'done' : 'next';
  const chState = e.status === 'withChairman' ? 'now' : e.status === 'approved' && e.next != null ? 'done' : e.status === 'returned' && chI?.decision === 'returned' ? 'back' : 'next';
  const label = { done: 'Approved', now: 'Deciding', next: 'Next', back: 'Sent back' };

  return (
    <div className={j.stack}>
      <section className={j.card} aria-label="Where the target is">
        <div className={j.spread}>
          <div>
            <h2 className="heading-sm">{`Intake target 2027-28 · ${fmtTarget('intake', e.proposed ?? e.next ?? e.value)} new students`}</h2>
            <p className="body-sm text-secondary">{`This year ${fmtTarget('intake', e.value)} · approved ${timeOf(e.approvedAt)}`}</p>
          </div>
          {e.next != null && e.status === 'approved' ? <Badge tone="success">{`${fmtTarget('intake', e.next)} approved for 2027-28`}</Badge> : e.status === 'returned' ? <Badge tone="danger">Sent back</Badge> : <Badge tone="warning">{e.status === 'withChairman' ? 'With the Chairman' : 'With the Vice-Chancellor'}</Badge>}
        </div>
        <ol className={j.chain} aria-label="Approval chain">
          <li>
            <Badge tone="success">Proposed</Badge>
            <span className="body-sm">Admissions Head</span>
          </li>
          <li aria-hidden="true">→</li>
          <li>
            <Badge tone={STEP_TONE[vcState]}>{label[vcState]}</Badge>
            <span className="body-sm">Vice-Chancellor</span>
          </li>
          <li aria-hidden="true">→</li>
          <li>
            <Badge tone={STEP_TONE[chState]}>{label[chState]}</Badge>
            <span className="body-sm">Chairman</span>
          </li>
        </ol>
        {e.status === 'returned' && e.note && <p className="body-sm text-danger">{`Sent back: ${e.note}`}</p>}
        {e.history.length > 0 && (
          <details className={j.details}>
            <summary className="body-sm">{`History · ${timeOf(e.history[e.history.length - 1].at)}: ${e.history[e.history.length - 1].what}`}</summary>
            <ul className={j.log}>
              {e.history
                .slice()
                .reverse()
                .slice(0, 4)
                .map((h, i) => (
                  <li key={i} className="body-xs text-tertiary">{`${timeOf(h.at)} · ${h.who.split(',')[0]}: ${h.what}`}</li>
                ))}
            </ul>
          </details>
        )}
        {(role.key === 'vc' && vcI?.status === 'open') || (role.key === 'super' && chI?.status === 'open') ? (
          <div className={j.row}>
            <Button variant="primary" to={`/admin/assigned/${(role.key === 'vc' ? vcI : chI)!.id}`}>
              Review and decide
            </Button>
          </div>
        ) : null}
      </section>

      <TCard title="Proposed target by programme" info="KAI forecast: intake on the current pace from offers and applications. Capacity: seats the rooms, labs and faculty can take next year. Other institutions’ intake is unchanged, so the group target moves by the difference.">
        <Table head={['Programme', 'Seats 2026', 'KAI forecast', 'Capacity', 'Proposed 2027-28', 'Change']} numFrom={1} label="Proposed target by programme">
          {lines.map((l) => (
            <tr key={l.prog}>
              <td>{l.prog}</td>
              <N>{nf(l.seats)}</N>
              <N>
                <span className={l.forecast < l.proposed ? 'text-danger' : undefined}>{nf(l.forecast)}</span>
              </N>
              <N>{nf(l.capacity)}</N>
              <N>{canSend ? <Input className={j.numIn} type="number" aria-label={`Proposed ${l.prog}`} value={String(l.proposed)} onChange={(ev) => setLine(l.prog, ev.target.value)} /> : nf(l.proposed)}</N>
              <N>
                <span className={l.proposed > l.capacity ? 'text-danger' : undefined}>{l.proposed === l.seats ? '–' : `${l.proposed > l.seats ? '+' : ''}${l.proposed - l.seats}`}</span>
              </N>
            </tr>
          ))}
          <tr>
            <td>
              <b>{`These ${lines.length} programmes`}</b>
            </td>
            <N>{nf(SEATS_NOW)}</N>
            <N>{nf(lines.reduce((n, l) => n + l.forecast, 0))}</N>
            <N>{nf(lines.reduce((n, l) => n + l.capacity, 0))}</N>
            <N>
              <b>{nf(lines.reduce((n, l) => n + l.proposed, 0))}</b>
            </N>
            <N>{`of ${fmtTarget('intake', group)} in the group target`}</N>
          </tr>
        </Table>
      </TCard>

      {role.key === 'admissions' && (
        <section className={j.card} aria-label="Send for approval">
          {waitingOnOthers ? (
            <p className="body-sm text-secondary">{`Sent · with ${e.status === 'proposed' ? 'the Vice-Chancellor' : 'the Chairman'}`}</p>
          ) : (
            <>
              {lines.some((l) => l.proposed > l.capacity) && <p className="body-sm text-danger">A programme is above capacity: lower it or say how it will be taught.</p>}
              <label className={j.field}>
                <span className="label-sm">Why (for the VC and Chairman)</span>
                <TextArea rows={2} aria-label="Why" value={reason} onChange={(ev) => setReason(ev.target.value)} />
              </label>
              <div className={j.row}>
                <Button variant="primary" icon="send" disabled={!reason.trim()} onClick={send}>
                  {`Send ${fmtTarget('intake', group)} for approval`}
                </Button>
                <span className="body-xs text-secondary">{e.status === 'withChairman' && !chI ? `Replaces the ${fmtTarget('intake', e.proposed ?? e.value)} with the Chairman · VC first` : 'VC, then Chairman'}</span>
              </div>
            </>
          )}
        </section>
      )}
      {toast && <Toast tone="success" message={toast} onClose={() => setToast(null)} />}
    </div>
  );
}

/* ───────── Seat fill ───────── */
export function SeatFill() {
  const role = useAdminRole();
  const ast = useAssignments();
  const st = useAdmissionsJourney();
  const tst = useTargets();
  const obj = forItem(SEATFILL_ITEM, ast);
  const lines: TargetLine[] = useMemo(() => (obj?.data?.lines as TargetLine[] | undefined) ?? defaultProposal().map((l) => ({ ...l, proposed: l.seats })), [obj]);
  const [toast, setToast] = useState<string | null>(null);
  const total = lines.reduce((n, l) => n + l.proposed, 0);
  const filled = filledTotal(st);
  const last = st.weeks[st.weeks.length - 1];
  const report = () => {
    const g = reportWeek(lines);
    const plus = Object.values(g).reduce((a, b) => a + b, 0);
    setToast(obj ? `Week ${st.weeks.length + 1} (simulated): +${plus} confirmed admissions, reported to the Chairman. Offers accepted, fee paid and seats filled moved on every dashboard.` : `Week ${st.weeks.length + 1} (simulated): +${plus} confirmed admissions against this year’s seats. Offers accepted, fee paid and seats filled moved on every dashboard.`);
  };

  return (
    <div className={j.stack}>
      <section className={j.card} aria-label="Seat fill">
        <div className={j.spread}>
          <div>
            <h2 className="heading-sm">{`Seats filled · ${nf(filled)} of ${nf(total)} (${Math.round((filled / total) * 100)}%)`}</h2>
            <p className="body-sm text-secondary">
              {obj
                ? `Ken42 University and School of Design programmes, approved seats for 2027-28. Group intake target ${fmtTarget('intake', tst.intake.next ?? tst.intake.value)} across all institutions · due ${dueLabel(obj.due)}`
                : 'Ken42 University and School of Design programmes, against this year’s seats until the 2027-28 target is approved'}
            </p>
          </div>
          {obj ? <Badge tone="info">{`${nf(Math.max(0, total - filled))} seats to fill`}</Badge> : <Badge tone="neutral">Target not yet approved</Badge>}
        </div>
        <Progress value={Math.min(100, (filled / total) * 100)} tone={filled / total >= 0.9 ? 'success' : 'warning'} label="Seats filled against target" />
        {role.key === 'admissions' && (
          <div className={j.row}>
            <Button variant="primary" icon="send" onClick={report}>
              Report weekly
            </Button>
            <Badge tone="neutral">Simulated confirmations</Badge>
            <span className="body-xs text-secondary">{last ? `Last reported ${timeOf(last.at)} (week ${last.n})` : obj ? 'KAI simulates the week’s confirmations from offers, calls and campaigns' : 'Against this year’s seats until the 2027-28 target is approved'}</span>
          </div>
        )}
      </section>
      <TCard title="By programme">
        <Table head={['Programme', obj ? 'Approved target' : 'Seats', 'Offers made', 'Filled (accepted)', 'Fee paid', 'Filled %', 'This week', 'Status']} numFrom={1} label="Seat fill by programme">
          {lines.map((l) => {
            const f = filledOf(l.prog, st);
            const pc = (f / l.proposed) * 100;
            return (
              <tr key={l.prog}>
                <td>{l.prog}</td>
                <N>{nf(l.proposed)}</N>
                <N>{nf(offeredOf(l.prog, st))}</N>
                <N>{nf(f)}</N>
                <N>{nf(feePaidOf(l.prog, st))}</N>
                <N>{`${pc.toFixed(1)}%`}</N>
                <N>{last ? `+${last.gains[l.prog] ?? 0}` : '–'}</N>
                <td>
                  <Badge tone={pc >= 90 ? 'success' : pc >= 70 ? 'warning' : 'danger'}>{pc >= 90 ? 'On track' : pc >= 70 ? 'Behind' : 'At risk'}</Badge>
                </td>
              </tr>
            );
          })}
        </Table>
      </TCard>
      <TCard title="Weekly reports">
        {st.weeks.length ? (
          <ul className={`${j.log} ${j.logPad}`}>
            {st.weeks
              .slice()
              .reverse()
              .map((w) => (
                <li key={w.n} className="body-sm">{`Week ${w.n} · ${timeOf(w.at)} · ${nf(w.total)} seats filled (+${Object.values(w.gains).reduce((a, b) => a + b, 0)} simulated confirmations)`}</li>
              ))}
          </ul>
        ) : (
          <p className={`body-sm text-tertiary ${j.pad}`}>No weekly report yet.</p>
        )}
      </TCard>
      {toast && <Toast tone="success" message={toast} onClose={() => setToast(null)} />}
    </div>
  );
}
