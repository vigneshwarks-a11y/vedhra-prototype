import { PageHeader, InfoTip } from '@/components/controls';
import { Card, CardHeader, StatStrip } from '@/components/composites';
import { Badge } from '@/components/primitives';
import { Icon } from '@/components/Icon';
import type { Kpi } from '@/components/KpiCards';
import { AGEING, FEE, FEE_CATEGORIES, FEE_PROGRAMMES, MONTHS, RECON, REFUNDS, RISK_RULES, SCHEMES } from '@/data/admin/intel.sample';
import { CommandCentre, HBar, N, ScopeChips, IntelTabs, StackBar, TCard, Table, VBars, useActionQueue, useScale, useTab, cr, nf, pc, type Change, type Finding } from './IntelKit';
import { DecisionsPanel } from '@/screens/admin/brief/Decisions';
import { makeAction, type ActionItem, type ActionKey } from './actions';
import s from './intel.module.css';

const TABS = ['command', 'collections', 'risk', 'schemes', 'recon', 'decisions'] as const;
type Tab = (typeof TABS)[number];
const TAB_ITEMS = [
  { id: 'command' as Tab, label: 'Command centre' },
  { id: 'collections' as Tab, label: 'Collections' },
  { id: 'risk' as Tab, label: 'Payment risk' },
  { id: 'schemes' as Tab, label: 'Scholarships and refunds' },
  { id: 'recon' as Tab, label: 'Reconciliation' },
  { id: 'decisions' as Tab, label: 'Decisions' },
];

export function FeeIntel() {
  const { role, k, S } = useScale();
  const [tab, setTab] = useTab<Tab>([...TABS], 'command');
  const C = (v: number) => v * k;
  const outstanding = C(FEE.gross - FEE.adj - FEE.collected);
  const ctx = { S, k, role };
  const A = (key: ActionKey) => makeAction(key, ctx);
  const queue = useActionQueue((['fee90', 'feeRecon', 'feeRefund'] as ActionKey[]).map(A).filter((x): x is ActionItem => !!x));

  const kpis: Kpi[] = [
    { label: 'Gross fee demand', icon: 'wallet', value: cr(C(FEE.gross)), meta: 'before adjustments' },
    { label: 'Scholarships and adjustments', icon: 'star', value: cr(C(FEE.adj)), meta: 'waived or adjusted' },
    { label: 'Net collectible', icon: 'bank', value: cr(C(FEE.gross - FEE.adj)), meta: 'demand less adjustments' },
    { label: 'Collected', icon: 'check', value: cr(C(FEE.collected)), meta: '57.0% of net', ring: 57 },
    { label: 'Due-to-date efficiency', icon: 'target', value: '89.0%', meta: `${cr(C(74.62))} fallen due`, ring: 89 },
    { label: 'Overdue', icon: 'alert', value: cr(C(FEE.overdue)), meta: `all years ${cr(C(19.89))}`, metaTone: 'danger', tone: 'danger' },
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
  const findings: Finding<Tab>[] = [
    {
      title: 'Most outstanding is simply not yet due',
      observed: `${cr(C(FEE.notDue))} of ${cr(outstanding)} falls due later; ${cr(C(16.98))} is over 90 days.`,
      why: 'Chasing future instalments wastes effort and upsets parents.',
      rec: 'Focus calls on the over-90-day group only.',
      tab: 'risk',
      action: A('fee90'),
    },
    {
      title: role.id === 'super' ? 'Ken42 University holds 82% of outstanding' : `${role.scopeShort} efficiency is weakest in three programmes`,
      observed: `${role.id === 'super' ? '₹50.54 Cr outstanding. ' : ''}Weakest due-to-date efficiency: BCA 86%, BA Psychology 86%, B.Tech CSE (AI&ML) 88%.`,
      why: 'Three programmes sit below the 89.0% average.',
      rec: 'Review instalment plans and send programme-level reminders.',
      tab: 'collections',
      action: A('feeWeek'),
    },
    {
      title: `${cr(C(3.27))} of successful payments are not reconciled`,
      observed: `${nf(S(361))} transactions; ${nf(S(341))} older than 7 days.`,
      why: 'Paid students get overdue reminders and ask KAI.',
      rec: 'Reconcile gateway settlements and pause reminders for them.',
      tab: 'recon',
      action: A('feeRecon'),
    },
    {
      title: `${nf(S(816))} students are high on payment-risk rules`,
      observed: 'Mostly two or more instalments overdue, or overdue beyond 90 days.',
      why: 'Early contact prevents exam hall-ticket holds.',
      rec: 'Offer instalment plans before January registration.',
      tab: 'risk',
      action: A('feeRisk'),
    },
  ];
  const changes: Change[] = [
    { metric: 'Collected', prev: 61.2, now: 66.41, kind: 'cr', goodWhen: 'up' },
    { metric: 'Due-to-date efficiency', prev: 87.6, now: 89.0, kind: 'pct', goodWhen: 'up' },
    { metric: 'Overdue', prev: 7.1, now: 8.21, kind: 'cr', goodWhen: 'down' },
    { metric: 'Students high on payment risk', prev: 702, now: 816, kind: 'num', goodWhen: 'down' },
    { metric: 'Unreconciled transactions', prev: 244, now: 361, kind: 'num', goodWhen: 'down' },
  ].map((c) => (c.kind === 'cr' ? { ...c, prev: c.prev * k, now: c.now * k } : c)) as Change[];

  return (
    <div className={s.page}>
      <PageHeader title="Fees and collections" subtitle="Demand, collections, risk and reconciliation" kaiLine={false} />
      <ScopeChips extra={<Badge tone="neutral">Outstanding and overdue are separate</Badge>} />
      <IntelTabs items={TAB_ITEMS} value={tab} onChange={setTab} todo={queue.todo} label="Fees and collections sections" />
      {tab === 'decisions' && <DecisionsPanel areas={['Fees', 'Fees and support']} from={{ to: '/admin/intel/fees?tab=decisions', label: 'Fees and collections' }} />}

      {tab === 'command' && (
        <CommandCentre
          kpis={kpis}
          top={top}
          kpiLabel="Fee key figures"
          findings={findings}
          changes={changes}
          queue={queue}
          onInvestigate={setTab}
          scaleCount={S}
          changesNote="Last 4 weeks against the 4 weeks before. Amounts in ₹ crore."
          queueSubject="finance office"
        />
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
              { label: 'Overdue all years', value: cr(C(19.89)), tone: 'danger' },
              { label: 'Over 90 days', value: cr(C(16.98)) },
              { label: 'High payment risk', value: nf(S(816)), meta: 'students' },
            ]}
          />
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
              { label: 'Refunds pending', value: nf(S(31)), meta: cr(C(0.38)), tone: 'warning' },
              { label: 'Refunds paid', value: nf(S(112)), meta: cr(C(0.71)) },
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
    </div>
  );
}
