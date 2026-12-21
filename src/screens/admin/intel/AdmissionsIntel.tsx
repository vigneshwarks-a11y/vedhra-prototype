import { useState } from 'react';
import { TargetStrip } from '@/screens/admin/targets/TargetStrip';
import { PageHeader, Toast } from '@/components/controls';
import { Button } from '@/components/Button';
import { Card, CardHeader } from '@/components/composites';
import { Badge } from '@/components/primitives';
import { KpiCards, type Kpi } from '@/components/KpiCards';
import { HBar, IntelTabs, KaiBrief, N, ScopeChips, TCard, Table, nf, pc, useTab, useScale, type BriefItem } from './IntelKit';
import s from './intel.module.css';
import { useNavigate } from 'react-router-dom';
import { EnrolmentPlan, IntakeTarget, SeatFill } from '@/screens/admin/journeys/admissions/AdmissionsJourney';
import { isBehind, progByName } from '@/screens/admin/journeys/admissions/intakeModel';
import { admissionsRows, admissionsTotals, groupIntakeTarget, useAdmissionsJourney } from '@/screens/admin/journeys/admissions/admissionsStore';
import { useAssignments } from '@/screens/admin/assign/assignStore';
import { useTargets } from '@/screens/admin/targets/targetStore';
import { ADM_FUNNEL } from '@/data/admin/group.sample';

/**
 * Admin · Admissions (Admissions Head persona, Rubina's persona map, 17 Dec 2026). Kept light: where the 2027 intake
 * stands, which programmes are behind, and who to call today. SAMPLE figures. Every button acts (toast in the prototype).
 */
/* Programmes are the live admissions records (admissionsStore: CRM rows plus offers sent and weekly confirmations) */
const progRows = () => admissionsRows().map((r) => ({ prog: r.prog, seats: r.target, applied: r.applied, offered: r.offered, accepted: r.accepted, feePaid: r.feePaid, lastYear: r.last / 100 }));
/** The funnel reads the same live records: offers made, offers accepted and fee paid move with the weekly report */
export const FUNNEL: { label: string; readonly value: number }[] = [
  { label: 'Enquiries', get value() { return ADM_FUNNEL.enquiries as number; } },
  { label: 'Applications', get value() { return ADM_FUNNEL.applications as number; } },
  { label: 'Offers made', get value() { return ADM_FUNNEL.offers as number; } },
  { label: 'Offers accepted', get value() { return ADM_FUNNEL.accepted as number; } },
  { label: 'Fee paid (seat confirmed)', get value() { return ADM_FUNNEL.feePaid as number; } },
];
export const SOURCES = [
  { label: 'Website and search', value: 41 },
  { label: 'School visits and fairs', value: 22 },
  { label: 'Referrals from students', value: 17 },
  { label: 'Education portals', value: 14 },
  { label: 'Social media', value: 6 },
];
export const CALLS = [
  { who: 'Ananya Rao', prog: 'MBA', why: 'Offer made 9 days ago, opened twice, not accepted', score: 'High' },
  { who: 'Karthik Menon', prog: 'B.Des', why: 'Asked about scholarships; no reply in 3 days', score: 'High' },
  { who: 'Sara Thomas', prog: 'M.Sc Data Science', why: 'Applied to a rival too; portfolio review pending', score: 'Medium' },
  { who: 'Rohit Jain', prog: 'MBA', why: 'Paid application fee, documents incomplete', score: 'Medium' },
];

/* Leads and applications, shaped like the Ken42 admissions admin (Pulse, leads, document checks, interviews, call now). */
export const LEADS = [
  { name: 'Ishaan Verma', prog: 'B.Tech Computer Science', source: 'School fair · Pune', stage: 'New', age: '3h', due: 'First contact overdue', owner: 'Not assigned' },
  { name: 'Meher Kapoor', prog: 'B.Des', source: 'Website', stage: 'New', age: '5h', due: 'First contact overdue', owner: 'Not assigned' },
  { name: 'Aditya Nair', prog: 'MBA', source: 'Education portal', stage: 'Contacted', age: '1d', due: 'Follow up today', owner: 'Farah K' },
  { name: 'Zoya Sheikh', prog: 'BBA', source: 'Referral', stage: 'Application started', age: '4d', due: 'Nudge to submit', owner: 'Farah K' },
  { name: 'Rahul Menon', prog: 'B.Tech Electronics', source: 'Instagram', stage: 'Contacted', age: '2d', due: 'Follow up today', owner: 'Arjun S' },
  { name: 'Ira Joshi', prog: 'M.Sc Data Science', source: 'Website', stage: 'Possible duplicate', age: '1d', due: 'Check identity', owner: 'Identity review' },
];
export const APPS = [
  { stage: 'Document check', n: 64, late: 18, what: '6 documents pending on one application' },
  { stage: 'Evaluation', n: 212, late: 120, what: 'Average 31 days in this stage' },
  { stage: 'Interview', n: 58, late: 9, what: '14 interviews not yet scheduled' },
  { stage: 'Offer approval', n: 78, late: 3, what: '3 offers waiting on you' },
];
const TABS = [
  { id: 'overview' as const, label: 'Overview' },
  { id: 'leads' as const, label: 'Leads' },
  { id: 'applications' as const, label: 'Applications' },
  { id: 'programmes' as const, label: 'Seats by programme' },
  { id: 'enquiries' as const, label: 'Call now' },
  // Admissions Head row of the overall user flow: the enrolment planning agent, the intake target and seat fill
  { id: 'plan' as const, label: 'Enrolment planning' },
  { id: 'target' as const, label: 'Intake target' },
  { id: 'seats' as const, label: 'Seat fill' },
];
type Tab = (typeof TABS)[number]['id'];

export function AdmissionsIntel() {
  const { k } = useScale();
  const [tab, setTab] = useTab<Tab>(TABS.map((t) => t.id), 'overview');
  const [toast, setToast] = useState<string | null>(null);
  const [called, setCalled] = useState<string[]>([]);
  const go = useNavigate();
  const st = useAdmissionsJourney();
  useAssignments();
  const tst = useTargets();
  const PROGS = progRows();
  const tot = admissionsTotals(st);
  const grp = groupIntakeTarget(tst.intake);
  /** Pick a programme that is behind → the enrolment planning agent opens on it */
  const openAgent = (prog: string) => go(`/admin/intel/admissions?tab=plan&prog=${encodeURIComponent(prog)}`);
  const seats = PROGS.reduce((n, p) => n + p.seats, 0);
  const filled = PROGS.reduce((n, p) => n + p.accepted, 0);
  const behind = PROGS.filter((p) => p.accepted / p.seats < p.lastYear * 0.75);

  const kpis: Kpi[] = [
    { label: 'Seats for 2027', icon: 'student', value: nf(seats * k), meta: `${PROGS.length} programmes · of the ${grp.label} group target (${grp.state})` },
    { label: 'Seats filled', icon: 'check', value: nf(filled * k), meta: `${pc((filled / seats) * 100)} of seats · ${nf(tot.feePaid * k)} fee paid`, ring: (filled / seats) * 100 },
    { label: 'Applications waiting', icon: 'file', value: nf(412 * k), meta: '138 over 7 days', metaTone: 'danger', tone: 'warning' },
    { label: 'Offer acceptance', icon: 'target', value: pc((filled / tot.offered) * 100), meta: `${nf(filled * k)} of ${nf(tot.offered * k)} offers · last year ${pc(ADM_FUNNEL.offerAcceptancePrev)}`, metaTone: 'danger' },
  ];
  const brief: BriefItem[] = [
    {
      title: `${behind.length} programmes are behind last year’s seat fill`,
      line: `${behind.map((p) => p.prog).join(', ')}. KAI suggests a scholarship webinar and counsellor calls to offer holders.`,
      tone: 'danger',
      cta: { label: 'Plan with KAI', onClick: () => setTab('plan') },
      more: { label: 'See the programmes', onClick: () => setTab('programmes') },
    },
    {
      title: '138 applications have waited over 7 days for a decision',
      line: 'Applicants who wait more than a week accept 31% less often. KAI has sorted them by fit; 96 can be offered today.',
      tone: 'warning',
      cta: { label: 'Send 96 offers for approval', onClick: () => setToast('96 offers sent to the Vice-Chancellor for approval. You will see them in Decisions.') },
    },
    {
      title: '310 enquiries not contacted within 48 hours',
      line: 'Mostly from school fairs. KAI drafted a first message and split them across 6 counsellors.',
      cta: { label: 'Open the leads', onClick: () => setTab('leads') },
    },
  ];

  return (
    <div className={s.page}>
      <PageHeader title="Admissions" subtitle="2027 intake: enquiries, applications, offers and seats" kaiLine={false} actions={<Button to="/admin/explore/domain/admissions">Compare institutions</Button>} />
      <ScopeChips scaled extra={<Badge tone="neutral">Sample figures</Badge>} />
      <IntelTabs items={TABS} value={tab} onChange={setTab} label="Admissions sections" />

      {tab === 'overview' && (
        <>
          <KpiCards items={kpis} label="Admissions key figures" className={`${s.kpis} ${s.kpiHi}`} />
          <TargetStrip ids={['intake']} />
          {tot.weeks > 0 && (
            <p className="body-sm text-secondary">
              <Badge tone="neutral">Simulated</Badge>{` ${tot.weeks} weekly report${tot.weeks > 1 ? 's' : ''} added ${nf(tot.simulated * k)} confirmed admissions (offer accepted, fee paid). Seat fill: ${nf(filled * k)} of ${nf(seats * k)} (${pc(tot.enrolPct)}).`}{' '}
              <Button size="sm" variant="secondary" onClick={() => setTab('seats')}>See seat fill</Button>
            </p>
          )}
          <KaiBrief items={brief} note="From the admissions CRM, application forms and last year’s intake" />
          <div className={s.mini}>
            <Card>
              <CardHeader title="From enquiry to confirmed seat" />
              <HBar max={FUNNEL[0].value} rows={FUNNEL.map((f, i) => ({ label: f.label, value: f.value, text: nf(f.value * k), tone: i === FUNNEL.length - 1 ? 'brand' : 'light' }))} />
            </Card>
            <Card>
              <CardHeader title="Where enquiries come from" />
              <HBar max={50} unit="%" rows={SOURCES.map((x) => ({ label: x.label, value: x.value, text: `${x.value}%`, tone: 'brand' }))} />
            </Card>
          </div>
        </>
      )}

      {tab === 'programmes' && (
        <TCard title="Seats by programme">
          <Table head={['Programme', 'Seats', 'Applied', 'Offered', 'Accepted', 'Fee paid', 'Filled', 'Last year', '']} numFrom={1} label="Seats by programme">
            {PROGS.map((p) => {
              const fill = p.accepted / p.seats;
              const late = fill < p.lastYear * 0.75;
              return (
                <tr key={p.prog}>
                  <td>{p.prog}</td>
                  <N>{nf(p.seats * k)}</N>
                  <N>{nf(p.applied * k)}</N>
                  <N>{nf(p.offered * k)}</N>
                  <N>{nf(p.accepted * k)}</N>
                  <N>{nf(p.feePaid * k)}</N>
                  <N>
                    <span className={late ? 'text-danger' : undefined}>{pc(fill * 100)}</span>
                  </N>
                  <N>{pc(p.lastYear * 100)}</N>
                  <td>
                    {(late || (progByName(p.prog) && isBehind(progByName(p.prog)!))) && (
                      <Button size="sm" variant={late ? 'ai' : 'secondary'} onClick={() => openAgent(p.prog)}>
                        Plan a push with KAI
                      </Button>
                    )}
                  </td>
                </tr>
              );
            })}
            <tr>
              <td>
                <b>{`All ${PROGS.length} programmes`}</b>
              </td>
              <N>{nf(seats * k)}</N>
              <N>{nf(tot.applied * k)}</N>
              <N>{nf(tot.offered * k)}</N>
              <N>{nf(filled * k)}</N>
              <N>{nf(tot.feePaid * k)}</N>
              <N>{pc(tot.enrolPct)}</N>
              <N>{`of ${grp.label} group`}</N>
              <td />
            </tr>
          </Table>
        </TCard>
      )}

      {tab === 'leads' && (
        <TCard title={`Leads · ${nf(18640 * k)} this cycle`} info="Every enquiry from the website, fairs, portals and referrals. KAI flags leads past their first-contact time (2 hours) and possible duplicates.">
          <Table head={['Lead', 'Programme', 'Source', 'Stage', 'Next step', 'Owner', '']} label="Leads">
            {LEADS.map((l) => (
              <tr key={l.name}>
                <td>
                  {l.name} <span className="body-xs text-tertiary">· {l.age}</span>
                </td>
                <td className="body-sm">{l.prog}</td>
                <td className="body-sm">{l.source}</td>
                <td>
                  <Badge tone={l.stage === 'New' ? 'info' : l.stage === 'Possible duplicate' ? 'warning' : 'neutral'}>{l.stage}</Badge>
                </td>
                <td className={l.due.includes('overdue') ? 'body-sm text-danger' : 'body-sm'}>{l.due}</td>
                <td className="body-sm">{l.owner}</td>
                <td>
                  <Button size="sm" variant={called.includes(l.name) ? 'secondary' : 'primary'} disabled={called.includes(l.name)} onClick={() => { setCalled((x) => [...x, l.name]); setToast(l.owner === 'Not assigned' ? `${l.name} assigned to Farah K with KAI’s first message drafted.` : `Follow-up for ${l.name} sent to ${l.owner}.`); }}>
                    {called.includes(l.name) ? 'Done' : l.owner === 'Not assigned' ? 'Assign' : 'Follow up'}
                  </Button>
                </td>
              </tr>
            ))}
          </Table>
        </TCard>
      )}

      {tab === 'applications' && (
        <TCard title={`Applications in review · ${nf(412 * k)}`} info="Where submitted applications are waiting. Late means longer than the cycle allows for that stage.">
          <Table head={['Stage', 'Waiting', 'Late', 'What KAI sees', '']} numFrom={1} label="Applications by stage">
            {APPS.map((a) => (
              <tr key={a.stage}>
                <td>{a.stage}</td>
                <N>{nf(a.n * k)}</N>
                <N>
                  <span className={a.late > 10 ? 'text-danger' : undefined}>{nf(a.late * k)}</span>
                </N>
                <td className="body-sm">{a.what}</td>
                <td>
                  <Button size="sm" onClick={() => setToast(`KAI is clearing ${a.stage.toLowerCase()}: reminders sent and the oldest assigned first.`)}>
                    Clear with KAI
                  </Button>
                </td>
              </tr>
            ))}
          </Table>
        </TCard>
      )}

      {tab === 'enquiries' && (
        <TCard title="Who to call today" info="KAI ranks offer holders and applicants by how likely they are to join if someone calls now.">
          <Table head={['Applicant', 'Programme', 'Why now', 'Chance it helps', '']} label="Calls for today">
            {CALLS.map((c) => (
              <tr key={c.who}>
                <td>{c.who}</td>
                <td>{c.prog}</td>
                <td className="body-sm">{c.why}</td>
                <td>
                  <Badge tone={c.score === 'High' ? 'success' : 'neutral'}>{c.score}</Badge>
                </td>
                <td>
                  <Button size="sm" variant={called.includes(c.who) ? 'secondary' : 'primary'} disabled={called.includes(c.who)} onClick={() => { setCalled((x) => [...x, c.who]); setToast(`Assigned to a counsellor with KAI’s call notes for ${c.who}.`); }}>
                    {called.includes(c.who) ? 'Assigned' : 'Assign a call'}
                  </Button>
                </td>
              </tr>
            ))}
          </Table>
        </TCard>
      )}
      {tab === 'plan' && <EnrolmentPlan />}
      {tab === 'target' && <IntakeTarget />}
      {tab === 'seats' && <SeatFill />}
      {toast && <Toast tone="success" message={toast} onClose={() => setToast(null)} />}
    </div>
  );
}
