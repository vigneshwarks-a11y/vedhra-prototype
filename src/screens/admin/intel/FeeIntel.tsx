import { allowedTabs } from '@/screens/admin/roleAccess';
import { TargetStrip } from '@/screens/admin/targets/TargetStrip';
import { useState } from 'react';
import { PageHeader, InfoTip, SegmentedControl } from '@/components/controls';
import { Card, CardHeader, StatStrip } from '@/components/composites';
import { Badge } from '@/components/primitives';
import { Icon } from '@/components/Icon';
import { KpiCards, type Kpi } from '@/components/KpiCards';
import { useActionDrawer } from '@/screens/admin/kit/ActionDrawer';
import { AGEING, FEE, OVER90_CR, FEE_CATEGORIES, FEE_PROGRAMMES, MONTHS, RECON, REFUNDS, RISK_RULES, SCHEMES } from '@/data/admin/intel.sample';
import { ActionPlan, HBar, KaiBrief, N, ScopeChips, IntelTabs, StackBar, TCard, Table, VBars, useScale, useTab, cr, nf, pc, type BriefItem } from './IntelKit';
import { makeAction, type ActionKey } from './actions';
import { FeeRiskSlice } from './riskSlices';
import s from './intel.module.css';

const TABS = ['command', 'forecast', 'collections', 'risk', 'schemes', 'recon', 'voice'] as const;
type Tab = (typeof TABS)[number];
const TAB_ITEMS = [
  { id: 'command' as Tab, label: 'Overview' },
  { id: 'forecast' as Tab, label: 'Forecast and scenarios' },
  { id: 'collections' as Tab, label: 'Collections' },
  { id: 'risk' as Tab, label: 'Payment risk' },
  { id: 'schemes' as Tab, label: 'Scholarships and refunds' },
  { id: 'recon' as Tab, label: 'Reconciliation' },
  { id: 'voice' as Tab, label: 'Voice of student' },
];

/* SAMPLE scenarios: share of today's outstanding collected by 31 Mar, and the effect on overdue and hall-ticket holds */
type ScenarioId = 'none' | 'remind' | 'full';
const SCENARIOS: { id: ScenarioId; label: string; what: string; recover: number; overdueLeft: number; holds: number }[] = [
  { id: 'none', label: 'Do nothing new', what: 'Only the usual due-date emails go out.', recover: 0.55, overdueLeft: 0.92, holds: 816 },
  { id: 'remind', label: 'Reminders and instalment plans', what: 'Reminders 2 days before each due date, and a 3-part plan offered to every high-risk student.', recover: 0.68, overdueLeft: 0.61, holds: 342 },
  { id: 'full', label: 'Plus 90-day follow-up', what: 'All of the above, plus personal follow-up on everything over 90 days and matching paid-but-unreconciled payments.', recover: 0.76, overdueLeft: 0.38, holds: 151 },
];
/* SAMPLE fee questions raised in Support & Request in the last 30 days */
const VOICE = [
  { type: 'Deadline extension', n: 412, kai: 0.31, quote: 'Can I pay the second instalment after my scholarship comes in?' },
  { type: 'Fee clarification', n: 356, kai: 0.82, quote: 'Why is there a development fee on my invoice this term?' },
  { type: 'Payment failed or not reflected', n: 287, kai: 0.44, quote: 'Money left my account on 2 Dec but the portal still shows due.' },
  { type: 'Refund status', n: 143, kai: 0.58, quote: 'I withdrew from hostel in October; where is my deposit refund?' },
  { type: 'Scholarship not applied', n: 98, kai: 0.27, quote: 'My merit scholarship letter came but the fee is not reduced.' },
];

export function FeeIntel() {
  const { role, k, S } = useScale();
  const tabItems = allowedTabs(role.key, 'fees', TAB_ITEMS);
  const [tab, setTab] = useTab<Tab>(tabItems.map((t) => t.id), 'command');
  const C = (v: number) => v * k;
  const outstanding = C(FEE.gross - FEE.adj - FEE.collected);
  const ctx = { S, k, role };
  const A = (key: ActionKey) => makeAction(key, ctx);
  const drawer = useActionDrawer();

  const kpis: Kpi[] = [
    { label: 'Gross fee demand', icon: 'wallet', value: cr(C(FEE.gross)), meta: 'before adjustments' },
    { label: 'Scholarships and adjustments', icon: 'star', value: cr(C(FEE.adj)), meta: 'waived or adjusted' },
    { label: 'Net collectible', icon: 'bank', value: cr(C(FEE.gross - FEE.adj)), meta: 'demand less adjustments' },
    { label: 'Collected', icon: 'check', value: cr(C(FEE.collected)), meta: '57.0% of net', ring: 57 },
    { label: 'Due-to-date efficiency', icon: 'target', value: '89.0%', meta: `${cr(C(74.62))} fallen due`, ring: 89 },
    { label: 'Overdue', icon: 'alert', value: cr(C(FEE.overdue)), meta: `${cr(C(OVER90_CR))} over 90 days`, metaTone: 'danger', tone: 'danger' },
    { label: 'Projected by 31 Mar', icon: 'trend-up', value: cr(C(39.94)), meta: 'still to collect' },
    { label: 'Unreconciled payments', icon: 'refresh', value: cr(C(3.27)), meta: `${nf(S(361))} transactions`, tone: 'warning' },
  ];
  const top = (
    <Card>
      <CardHeader
        title={
          <span className={s.row}>
            Gross demand to outstanding
            <InfoTip label="The rule">Outstanding and overdue are always separate. A future instalment is not a delinquent payment.</InfoTip>
          </span>
        }
      />
      <StackBar
        label="Fee demand split"
        total={C(FEE.gross)}
        segs={[
          { label: 'Collected', value: C(FEE.collected), text: cr(C(FEE.collected)), tone: 'brand' },
          { label: 'Scholarships', value: C(FEE.adj), text: cr(C(FEE.adj)), tone: 'light' },
          { label: 'Outstanding, not yet due', value: C(FEE.notDue), text: cr(C(FEE.notDue)), tone: 'neutral' },
          { label: 'Overdue', value: C(FEE.overdue), text: cr(C(FEE.overdue)), tone: 'danger' },
        ]}
      />
      <p className="body-sm text-secondary tabular">
        {C(FEE.gross).toFixed(2)} − {C(FEE.adj).toFixed(2)} − {C(FEE.collected).toFixed(2)} = <strong className="text-primary">{outstanding.toFixed(2)} outstanding</strong> ({C(FEE.notDue).toFixed(2)} not yet due +{' '}
        {C(FEE.overdue).toFixed(2)} overdue)
      </p>
    </Card>
  );
  const brief: BriefItem[] = [
    {
      title: `${cr(C(OVER90_CR))} is overdue by more than 90 days`,
      line: `Most of the ${cr(outstanding)} outstanding is simply not due yet. Chase only this group: student and parent get the amount and a pay link.`,
      tone: 'danger',
      cta: { label: 'Send follow-up', action: A('fee90') },
    },
    {
      title: `${cr(C(3.27))} of successful payments are not reconciled`,
      line: `${nf(S(361))} transactions. Paid students are getting overdue reminders. Pause them and tell each their payment arrived.`,
      tone: 'warning',
      cta: { label: 'Pause and notify', action: A('feeRecon') },
    },
    {
      title: `${nf(S(816))} students are high on payment risk`,
      line: 'Two or more instalments overdue. An instalment plan now prevents hall-ticket holds in January.',
      tone: 'warning',
      cta: { label: 'Offer instalment plans', action: A('feeRisk') },
      more: { label: 'Payment risk', onClick: () => setTab('risk') },
    },
    {
      title: `Acting now could collect ${cr(C((FEE.gross - FEE.adj - FEE.collected) * (0.76 - 0.55)))} more by 31 March`,
      line: 'KAI compared three plans. Reminders, instalment plans and 90-day follow-up together cut hall-ticket holds by more than 80%.',
      tone: 'info',
      cta: { label: 'Compare scenarios', onClick: () => setTab('forecast') },
    },
    {
      title: `${nf(S(412))} students asked to extend a fee deadline this month`,
      line: 'The top fee question in Support & Request; KAI could answer only 31% of them. A clear extension rule would settle most.',
      tone: 'warning',
      cta: { label: 'Decide the rule', to: '/admin/decisions' },
      more: { label: 'Voice of student', onClick: () => setTab('voice') },
    },
    {
      title: 'BCA, BA Psychology and B.Tech CSE (AI&ML) are below the 89% average',
      line: 'Remind students with an instalment due this week. Students who already paid are skipped.',
      cta: { label: 'Send reminders', action: A('feeWeek') },
    },
  ];

  return (
    <div className={s.page}>
      <PageHeader title="Fees and Collections" subtitle="Demand, collections, risk and reconciliation" kaiLine={false} />
      <ScopeChips scaled extra={<Badge tone="neutral">Outstanding and overdue are separate</Badge>} />
      <IntelTabs items={tabItems} value={tab} onChange={setTab} label="Fees and Collections sections" />

      {tab === 'command' && (
        <>
          <KpiCards items={kpis.filter((x) => ['Net collectible', 'Collected', 'Overdue', 'Projected by 31 Mar'].includes(x.label))} label="Fee key figures" className={`${s.kpis} ${s.kpiHi}`} />
          <TargetStrip ids={['collection']} />
          <KaiBrief items={brief} drawer={drawer} note="From fee demand, gateway settlements and payment history" />
          {top}
        </>
      )}

      {tab === 'collections' && (
        <>
          <StatStrip
            label="Collections summary"
            stats={[
              { label: 'Collected', value: cr(C(FEE.collected)), meta: '57.0%' },
              { label: 'Due-to-date efficiency', value: '89.0%' },
              { label: 'Fallen due', value: cr(C(74.62)) },
              { label: 'Projected by 31 Mar', value: cr(C(39.94)) },
            ]}
          />
          <ActionPlan
            drawer={drawer}
            basis={`${cr(outstanding)} outstanding. Most is not yet due; ${cr(C(13.58))} is over 90 days.`}
            steps={[
              { title: 'Follow up on everything over 90 days', detail: 'Personal note to the student and parent with the amount and a pay link; the accounts head calls the top 50.', owner: 'Accounts head', due: '31 Dec', impact: `Up to ${cr(C(13.58))} recovered`, cta: 'Send follow-up', action: A('fee90') },
              { title: 'Remind students with an instalment due this week', detail: 'One reminder 2 days before the due date. Students who already paid are skipped.', owner: 'Finance officer', due: 'This week', cta: 'Send reminders', action: A('feeWeek') },
              { title: 'Programme-level push for BCA, BA Psychology and B.Tech CSE (AI&ML)', detail: 'These three sit below the 89% average. KAI drafts a note for each programme head.', owner: 'Programme heads', cta: 'See payment risk', to: '/admin/intel/fees?tab=risk' },
            ]}
          />
          <div className={s.cols}>
            <TCard title="By fee category">
              <Table head={['Category', 'Demand', 'Collected', 'Outstanding']} numFrom={1} label="Fees by category">
                {FEE_CATEGORIES.map((c) => (
                  <tr key={c.name}>
                    <td>{c.name}</td>
                    <N>{cr(C(c.demand))}</N>
                    <N>{cr(C(c.collected))}</N>
                    <N>{cr(C(c.demand - c.collected))}</N>
                  </tr>
                ))}
              </Table>
            </TCard>
            <Card>
              <CardHeader title="Collected by month (₹ Cr)" />
              <VBars label="Collections by month" cols={MONTHS.map((m) => ({ label: m.m, value: m.v, text: (m.v * k).toFixed(1), proj: m.proj }))} />
              <p className="body-xs text-tertiary">Lighter bars are projected.</p>
            </Card>
          </div>
          <Card>
            <CardHeader title="Due-to-date efficiency by programme" />
            <HBar
              max={100}
              unit="%"
              rows={[...(role.id === 'dept' ? FEE_PROGRAMMES.filter((p) => ['B.Tech CSE', 'B.Tech CSE (AI&ML)', 'BCA'].includes(p.name)) : FEE_PROGRAMMES)]
                .sort((a, b) => a.eff - b.eff)
                .map((p) => ({ label: p.name, value: p.eff, text: pc(p.eff), tone: p.eff < 89 ? 'warning' : 'brand' }))}
              mark={89}
            />
          </Card>
        </>
      )}

      {tab === 'risk' && (
        <>
          <StatStrip
            label="Payment risk summary"
            stats={[
              { label: 'Overdue this year', value: cr(C(FEE.overdue)), tone: 'danger' },
              { label: 'Over 90 days', value: cr(C(OVER90_CR)), tone: 'danger' },
              { label: 'High payment risk', value: nf(S(816)), meta: 'students' },
            ]}
          />
          <ActionPlan
            drawer={drawer}
            basis="Risk rules below decide who is High. Early contact prevents exam hall-ticket holds."
            steps={[
              { title: 'Offer instalment plans to high-risk students', detail: 'KAI offers a 3-part plan to each, with the next date and amount. No penalty if they accept this month.', owner: 'Finance officer', due: '5 Jan', impact: 'Fewer hall-ticket holds', cta: 'Offer instalment plans', action: A('feeRisk') },
              { title: 'Check scholarship eligibility before chasing', detail: 'Some high-risk students qualify for a need-based scholarship. KAI matches them to open schemes.', owner: 'Scholarships desk', cta: 'Open scholarships', to: '/admin/intel/fees?tab=schemes' },
              { title: 'Decide on hall-ticket holds', detail: 'Hold, waive or defer, with KAI’s recommendation for each group.', cta: 'Open decisions', to: '/admin/decisions' },
            ]}
          />
          {/* Fee-driven slice of KAI's early warning (no Students at risk access needed) */}
          <FeeRiskSlice scope="group" />
          <div className={s.cols}>
            <Card>
              <CardHeader
                title={
                  <span className={s.row}>
                    Ageing of dues <InfoTip label="About ageing">Not yet due is shown in grey: it is not delinquent. Bands cover all years; this year&rsquo;s overdue is ₹8.21 Cr (group).</InfoTip>
                  </span>
                }
              />
              <HBar max={45 * k} rows={AGEING.map((a) => ({ label: a.band, value: a.amount * k, text: cr(a.amount * k), tone: a.tone }))} />
            </Card>
            <TCard title="Payment-risk rules">
              <Table head={['Rule', 'Students']} numFrom={1} label="Payment risk rules">
                {RISK_RULES.map((r) => (
                  <tr key={r.rule}>
                    <td>{r.rule}</td>
                    <N>{nf(S(r.students))}</N>
                  </tr>
                ))}
              </Table>
            </TCard>
          </div>
          <TCard title="Ageing detail">
            <Table head={['Band', 'Amount', 'Students']} numFrom={1} label="Ageing detail">
              {AGEING.map((a) => (
                <tr key={a.band}>
                  <td>
                    {a.band}
                    {a.tone === 'neutral' && (
                      <>
                        {' '}
                        <Badge tone="neutral">Not delinquent</Badge>
                      </>
                    )}
                  </td>
                  <N>{cr(a.amount * k)}</N>
                  <N>{nf(S(a.students))}</N>
                </tr>
              ))}
            </Table>
          </TCard>
        </>
      )}

      {tab === 'schemes' && (
        <>
          <StatStrip
            label="Scholarships and refunds summary"
            stats={[
              { label: 'Scholarships and adjustments', value: cr(C(FEE.adj)) },
              { label: 'Applications', value: nf(S(923)) },
              // Every refund not yet paid (requested, pending approval, approved to pay out): the Finance Head's Today figure
              { label: 'Refunds pending', value: nf(S(REFUNDS.filter((x) => x.status !== 'Paid this term').reduce((a, x) => a + x.count, 0))), meta: `${cr(C(REFUNDS.filter((x) => x.status !== 'Paid this term').reduce((a, x) => a + x.amount, 0)))} · ${nf(S(REFUNDS[1].count))} awaiting approval`, tone: 'warning' },
              { label: 'Refunds paid', value: nf(S(REFUNDS[3].count)), meta: cr(C(REFUNDS[3].amount)) },
            ]}
          />
          <ActionPlan
            drawer={drawer}
            basis="Refunds waiting for approval and scholarships still to be applied to fee accounts."
            steps={[
              { title: 'Approve the pending refund batch', detail: 'KAI checked each refund against the policy; exceptions are listed separately.', owner: 'Registrar', due: '24 Dec', cta: 'Approve batch', action: A('feeRefund') },
              { title: 'Match high-risk students to open schemes', detail: 'Students who qualify but have not applied get a short note with the form.', owner: 'Scholarships desk', cta: 'See high-risk students', to: '/admin/intel/fees?tab=risk' },
            ]}
          />
          <div className={s.cols}>
            <TCard title="Scholarships and adjustments">
              <Table head={['Scheme', 'Applied', 'Approved', 'Amount']} numFrom={1} label="Scholarship schemes">
                {SCHEMES.map((x) => (
                  <tr key={x.name}>
                    <td>{x.name}</td>
                    <N>{nf(S(x.applied))}</N>
                    <N>{nf(S(x.approved))}</N>
                    <N>{cr(C(x.amount))}</N>
                  </tr>
                ))}
              </Table>
            </TCard>
            <TCard title="Refunds">
              <Table head={['Status', 'Requests', 'Amount']} numFrom={1} label="Refunds by status">
                {REFUNDS.map((x) => (
                  <tr key={x.status}>
                    <td>{x.status}</td>
                    <N>{nf(S(x.count))}</N>
                    <N>{cr(C(x.amount))}</N>
                  </tr>
                ))}
              </Table>
            </TCard>
          </div>
        </>
      )}

      {tab === 'forecast' && <Forecast outstanding={outstanding} C={C} S={S} drawer={drawer} A={A} />}

      {tab === 'voice' && <Voice S={S} drawer={drawer} A={A} />}

      {tab === 'recon' && (
        <>
          <StatStrip
            label="Reconciliation summary"
            stats={[
              { label: 'Not reconciled', value: cr(C(3.27)), tone: 'warning' },
              { label: 'Transactions', value: nf(S(361)) },
              { label: 'Older than 7 days', value: nf(S(341)), tone: 'danger' },
              { label: 'Paid students reminded', value: nf(S(287)), meta: 'in 4 weeks' },
            ]}
          />
          <ActionPlan
            drawer={drawer}
            basis={`${cr(C(3.27))} of successful payments are not matched, so paid students still get overdue reminders.`}
            steps={[
              { title: 'Pause reminders for paid-but-unmatched students', detail: 'Stops wrong reminders today and tells each student their payment is received.', owner: 'Finance officer', due: 'Today', impact: 'Fewer fee questions to KAI', cta: 'Pause and notify', action: A('feeRecon') },
              { title: 'Match gateway settlements', detail: 'KAI matches settlements to student accounts by reference and amount and lists the ones it could not match.', owner: 'Accounts head', due: '22 Dec', cta: 'See payment risk', to: '/admin/intel/fees?tab=risk' },
            ]}
          />
          <TCard title="Unreconciled successful payments" info="These payments succeeded at the gateway but are not matched to a student invoice, so reminders still go out.">
            <Table head={['Source', 'Transactions', 'Older than 7 days', 'Amount']} numFrom={1} label="Unreconciled payments by source">
              {RECON.map((r) => (
                <tr key={r.source}>
                  <td>{r.source}</td>
                  <N>{nf(S(r.txns))}</N>
                  <N>{nf(S(r.older))}</N>
                  <N>{cr(C(r.amount))}</N>
                </tr>
              ))}
            </Table>
          </TCard>
          <Card>
            <span className={s.row}>
              <span className={`${s.tile} ${s.warnTile}`}>
                <Icon name="alert" size={14} />
              </span>
              <span className="body-sm text-secondary">Reminders to paid students pause once their payment is matched.</span>
            </span>
          </Card>
        </>
      )}
      {drawer.node}
    </div>
  );
}

/* ── Forecast and scenarios: before / after for each plan, so the admin picks one and acts on it ── */
type Helpers = { S: (v: number) => number; drawer: ReturnType<typeof useActionDrawer>; A: (key: ActionKey) => ReturnType<typeof makeAction> };
function Forecast({ outstanding, C, S, drawer, A }: Helpers & { outstanding: number; C: (v: number) => number }) {
  const [pick, setPick] = useState<ScenarioId>('full');
  const base = SCENARIOS[0];
  const sc = SCENARIOS.find((x) => x.id === pick)!;
  const collectedBy = (x: (typeof SCENARIOS)[number]) => C(FEE.collected) + outstanding * x.recover;
  const net = C(FEE.gross - FEE.adj);
  return (
    <>
      <Card>
        <CardHeader
          title={
            <span className={s.row}>
              Collected by 31 March, by plan
              <InfoTip label="How KAI forecasts">From each student&rsquo;s payment history, due dates still ahead, and how students responded to reminders and instalment offers last year. Sample figures.</InfoTip>
            </span>
          }
        />
        <VBars label="Collected by 31 March under each plan" cols={SCENARIOS.map((x) => ({ label: x.label, value: collectedBy(x), text: cr(collectedBy(x)), proj: x.id !== pick }))} />
        <SegmentedControl<ScenarioId> label="Plan to compare" value={pick} onChange={setPick} items={SCENARIOS.map((x) => ({ id: x.id, label: x.label }))} />
        <p className="body-sm text-secondary">{sc.what}</p>
      </Card>
      <StatStrip
        label="Before and after"
        stats={[
          { label: 'Collected by 31 Mar', value: cr(collectedBy(sc)), meta: pick === 'none' ? `${pc((collectedBy(sc) / net) * 100)} of net` : `+${cr(collectedBy(sc) - collectedBy(base))} vs doing nothing` },
          { label: 'Overdue left on 31 Mar', value: cr(C(FEE.overdue) * sc.overdueLeft), meta: pick === 'none' ? 'about the same as today' : `was ${cr(C(FEE.overdue) * base.overdueLeft)}`, tone: sc.overdueLeft > 0.8 ? 'danger' : undefined },
          { label: 'Hall-ticket holds in January', value: nf(S(sc.holds)), meta: pick === 'none' ? 'students' : `was ${nf(S(base.holds))}`, tone: sc.holds > 500 ? 'danger' : undefined },
        ]}
      />
      {pick !== 'none' && (
        <ActionPlan
          drawer={drawer}
          title={`Start “${sc.label}”`}
          basis="Each step sends only after you check KAI's draft."
          steps={[
            { title: 'Remind students with an instalment due this week', detail: 'One reminder 2 days before the due date. Students who already paid are skipped.', owner: 'Finance officer', due: 'This week', cta: 'Send reminders', action: A('feeWeek') },
            { title: 'Offer instalment plans to high-risk students', detail: 'A 3-part plan with the next date and amount; no penalty if accepted this month.', owner: 'Finance officer', due: '5 Jan', cta: 'Offer plans', action: A('feeRisk') },
            ...(pick === 'full'
              ? [
                  { title: 'Follow up on everything over 90 days', detail: 'Personal note to student and parent with a pay link; the accounts head calls the top 50.', owner: 'Accounts head', due: '31 Dec', cta: 'Send follow-up', action: A('fee90') },
                  { title: 'Pause reminders for paid-but-unmatched students', detail: 'Stops wrong reminders and tells each student their payment arrived.', owner: 'Finance officer', due: 'Today', cta: 'Pause and notify', action: A('feeRecon') },
                ]
              : []),
          ]}
        />
      )}
    </>
  );
}

/* ── Voice of student: what students raise about fees in Support & Request, and what to do about it ── */
function Voice({ S, drawer, A }: Helpers) {
  const total = VOICE.reduce((n, v) => n + v.n, 0);
  const kaiDone = VOICE.reduce((n, v) => n + v.n * v.kai, 0);
  return (
    <>
      <StatStrip
        label="Fee questions summary"
        stats={[
          { label: 'Fee questions, last 30 days', value: nf(S(total)), meta: 'from Support & Request' },
          { label: 'Answered by KAI', value: pc((kaiDone / total) * 100), meta: 'no person needed' },
          { label: 'Top question', value: VOICE[0].type, meta: `${nf(S(VOICE[0].n))} asked` },
        ]}
      />
      <ActionPlan
        drawer={drawer}
        basis="Fix the cause, not each question: these three would settle most fee questions."
        steps={[
          { title: 'Publish a clear deadline-extension rule', detail: 'Who can extend, by how long, and when a scholarship is pending. KAI then answers these itself.', owner: 'Registrar', cta: 'Decide the rule', to: '/admin/decisions' },
          { title: 'Tell paid students their payment arrived', detail: 'Most “payment not reflected” questions are payments waiting to be matched.', owner: 'Finance officer', due: 'Today', cta: 'Pause and notify', action: A('feeRecon') },
          { title: 'Apply approved scholarships to fee accounts', detail: 'Approved scholarships not yet on the invoice; KAI lists them for the scholarships desk.', owner: 'Scholarships desk', due: '24 Dec', cta: 'Approve batch', action: A('feeRefund') },
        ]}
      />
      <div className={s.cols}>
        <Card>
          <CardHeader title="What students ask about fees" link={{ label: 'Support & Request', to: '/admin/requests' }} />
          <HBar max={Math.max(...VOICE.map((v) => v.n))} rows={VOICE.map((v) => ({ label: v.type, value: v.n, text: nf(S(v.n)), tone: v.kai < 0.4 ? 'warning' : 'brand' }))} />
          <p className="body-xs text-tertiary">Amber: KAI answers fewer than 40%, so most reach your team.</p>
        </Card>
        <TCard title="In their words">
          <Table head={['Question', 'Example', 'KAI answered']} numFrom={2} label="Example fee questions">
            {VOICE.map((v) => (
              <tr key={v.type}>
                <td>{v.type}</td>
                <td className="body-sm text-secondary">“{v.quote}”</td>
                <N>{pc(v.kai * 100)}</N>
              </tr>
            ))}
          </Table>
        </TCard>
      </div>
    </>
  );
}
