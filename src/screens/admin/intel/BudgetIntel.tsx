import { useState } from 'react';
import { Dialog, InfoTip, PageHeader, Toast } from '@/components/controls';
import { Button } from '@/components/Button';
import { Card, CardHeader } from '@/components/composites';
import { Badge } from '@/components/primitives';
import { KpiCards, type Kpi } from '@/components/KpiCards';
import { ActionPlan, HBar, IntelTabs, KaiBrief, N, ScopeChips, TCard, Table, useScale, useTab, cr, pc, type BriefItem } from './IntelKit';
import { allowedTabs } from '@/screens/admin/roleAccess';
import { HEADS } from '@/data/admin/budget.sample';
import { PlanningTab } from './budget/PlanningTab';
import { ActualsTab, BvaTab } from './budget/SpendTabs';
import { scopeDepts, scopeLabel, scopeLines } from './budget/budgetKit';
import { actorFor, canAct, statusOf, useBudget } from './budget/budgetStore';
import { STATUS_ORDER, type PlanStatus } from '@/data/admin/budget.sample';
import { makeAction, type ActionKey } from './actions';
import { useActionDrawer } from '@/screens/admin/kit/ActionDrawer';
import b from './budget/budget.module.css';

const STAGE: Record<PlanStatus, string> = { Draft: 'Draft with HOD', Returned: 'Sent back', 'With Dean': 'With the Dean', 'With Finance': 'With Finance', 'With VC': 'With the VC', Approved: 'Approved' };
import s from './intel.module.css';

/**
 * Admin · Budget (P0 “Institutional budget planning”, Vedhra use-case list, 17 Dec 2026). Where the 2026-27 budget
 * stands, which heads will overrun at today's pace, and KAI's reallocation plan to approve. SAMPLE figures (₹ Cr).
 * Every button acts: the plan opens for approval, or the decision goes to Decisions.
 */
const MONTHS_LEFT = 4;

/** KAI's reallocation: covers the three overrunning heads from under-used ones, and the order hold covers the rest. */
const PLAN = (C: (v: number) => number) => [
  `Move ${cr(C(0.9))} from Research grants (matching) to Labs and equipment: 3 grant decisions moved to next year.`,
  `Hold new Labs and equipment orders above ₹5 lakh until 1 April, except safety items. This moves about ${cr(C(0.7))} of orders into 2027-28.`,
  `Move ${cr(C(0.4))} from Scholarships (under-used this term) and ${cr(C(0.3))} from Buildings and maintenance (repainting moved to summer) to IT and software, for the LMS licence renewal in February.`,
  `Cover the ${cr(C(0.1))} Events overrun from salary savings on 4 vacant posts.`,
  'KAI re-checks the forecast every Monday and tells you if any head goes over again.',
];

type Tab = 'overview' | 'planning' | 'actuals' | 'bva';
const TAB_ITEMS: { id: Tab; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'planning', label: 'Budget Planning' },
  { id: 'actuals', label: 'Actuals' },
  { id: 'bva', label: 'Budget vs Actuals' },
];

export function BudgetIntel() {
  const { role, k } = useScale();
  const tabItems = allowedTabs(role.key, 'budget', TAB_ITEMS);
  const [tab, setTab] = useTab<Tab>(tabItems.map((x) => x.id), tabItems[0].id);
  // Every figure comes from this role's own departments: the Chairman the group, VC and Finance the university,
  // the Dean the academic schools, the HOD the School of Computing. Heads keep the group's committed and forecast pace.
  const lines = scopeLines(role.key);
  const H = HEADS.map((h) => {
    const ls = lines.filter((l) => l.head === h.head);
    const budget = ls.reduce((n, l) => n + l.approved26, 0);
    const sp = ls.reduce((n, l) => n + l.actual26, 0);
    return { ...h, budget, spent: sp, committed: (sp * h.committed) / h.spent, forecast: (sp * h.forecast) / h.spent };
  });
  const f = H.reduce((n, h) => n + h.budget, 0) / HEADS.reduce((n, h) => n + h.budget, 0);
  const C = (v: number) => v * f;
  const actor = actorFor(role.key);
  const manages = actor === 'finance' || actor === 'approver';
  const [planOpen, setPlanOpen] = useState(false);
  const [approved, setApproved] = useState<false | 'approved' | 'sent'>(false);
  const [toast, setToast] = useState<string | null>(null);

  const total = H.reduce((n, h) => n + h.budget, 0);
  const spent = H.reduce((n, h) => n + h.spent, 0);
  const committed = H.reduce((n, h) => n + h.committed, 0);
  const forecast = H.reduce((n, h) => n + h.forecast, 0);
  const capital = H.filter((h) => h.kind === 'Capital');
  const capUsed = capital.reduce((n, h) => n + h.spent + h.committed, 0) / capital.reduce((n, h) => n + h.budget, 0);
  const over = H.filter((h) => h.forecast > h.budget);
  const overBy = over.reduce((n, h) => n + h.forecast - h.budget, 0);
  const canApprove = role.approveLimitLakh === Infinity || role.approveLimitLakh >= 130;
  const room = H.filter((h) => h.forecast < h.budget).reduce((n, h) => n + h.budget - h.forecast, 0);
  const A = (key: ActionKey) => makeAction(key, { S: (v: number) => Math.round(v * k), k, role });
  const drawer = useActionDrawer();
  const bst = useBudget();
  const pipeline = STATUS_ORDER.map((st) => ({ st, n: scopeDepts(role.key).filter((d) => statusOf(bst, d.id) === st).length }));
  const waiting = scopeDepts(role.key).filter((d) => canAct(actor, statusOf(bst, d.id)));
  const notSent = scopeDepts(role.key).filter((d) => ['Draft', 'Returned'].includes(statusOf(bst, d.id)));
  // Counted like the Actuals tab: a line item summed across the role's departments
  const overNames = [...new Set(lines.map((l) => l.name))].filter((nm) => {
    const ls = lines.filter((l) => l.name === nm);
    return ls.reduce((n, l) => n + l.actual26, 0) > ls.reduce((n, l) => n + l.approved26, 0);
  });
  const overLines = overNames.length;
  const overText = (who: string) => (overLines ? `${overLines} ${overLines === 1 ? 'line item' : 'line items'} ${who} ${overLines === 1 ? 'is' : 'are'} already over budget` : `No line item ${who} is over budget yet`);

  const kpis: Kpi[] = [
    { label: 'Budget 2026-27', icon: 'wallet', value: cr(total), meta: `${MONTHS_LEFT} months left` },
    { label: 'Spent', icon: 'check', value: cr(spent), meta: `${pc((spent / total) * 100)} of budget`, ring: (spent / total) * 100 },
    { label: 'Committed', icon: 'file', value: cr(committed), meta: 'orders placed, not yet paid' },
    { label: 'Forecast at 31 Mar', icon: 'trend-up', value: cr(forecast), meta: forecast > total ? `${cr(forecast - total)} over` : 'within budget', metaTone: forecast > total ? 'danger' : 'success', tone: forecast > total ? 'warning' : undefined },
  ];
  const brief: BriefItem[] = [
    {
      title: `${over.length} budget heads will overrun by ${cr(overBy)} at today’s pace`,
      line: `${over.map((h) => h.head).join(', ')}. ${room >= overBy ? `Under-used heads have ${cr(room)} to spare, which covers it.` : `KAI found ${cr(room)} in under-used heads; holding large lab orders until April covers the rest, so the year ends within budget.`}`,
      tone: 'danger',
      cta: { label: 'See by head', to: '/admin/budget?tab=bva&level=line' },
    },
    {
      title: `Capital heads are ${pc(capUsed * 100)} spent or ordered, with ${MONTHS_LEFT} months left`,
      line: 'Labs and equipment orders are running ahead of plan. Holding orders above ₹5 lakh until April keeps the year within budget.',
      tone: 'warning',
      cta: { label: 'See lab spend', to: '/admin/budget?tab=actuals&line=Lab%20equipment' },
    },
    {
      title: `Research matching funds are ${pc((H[5].spent / H[5].budget) * 100)} used`,
      line: 'Three grant decisions slipped to next year. This money can move without hurting any approved project.',
      cta: manages ? { label: 'See it in the plan', onClick: () => setPlanOpen(true) } : { label: 'See research lines', to: '/admin/budget?tab=actuals&line=Matching%20funds' },
    },
  ];

  const hodSteps = [
    { title: notSent.length ? `Submit your 2027-28 proposal · ${notSent.length} ${notSent.length === 1 ? 'department' : 'departments'} not sent` : 'Your 2027-28 proposals are submitted', detail: 'KAI can fill each line from this year’s budget. Change what is different next year, then submit to the Dean.', owner: 'You', due: '15 Jan', cta: notSent.length ? 'Open Budget Planning' : 'See where they are', to: '/admin/budget?tab=planning' },
    { title: overText('in your school'), detail: overLines ? `${overNames.join(', ')}. Check the orders behind them before placing new ones.` : 'Lab equipment and computers are closest to their limit. Check them before placing new orders.', owner: 'You', cta: 'See line items', to: overLines ? '/admin/budget?tab=actuals&status=over' : '/admin/budget?tab=actuals' },
    { title: 'Hold lab orders above ₹5 lakh until April', detail: 'Lab and equipment spend is running ahead of plan. Holding new orders, except safety items, keeps the year within budget.', owner: 'You and the lab in-charges', due: '1 Apr', impact: `About ${cr(C(0.7))} moves to 2027-28`, cta: 'See lab spend', to: '/admin/budget?tab=actuals&line=Lab%20equipment' },
  ];
  const deanSteps = [
    { title: waiting.length ? `Review ${waiting.length} department proposals from HODs` : 'No proposals waiting for your review', detail: 'Check growth against this year. Send each to Finance, or back to the HOD with a reason.', owner: 'You', due: '22 Jan', cta: 'Review proposals', to: '/admin/budget?tab=planning' },
    { title: `Chase ${notSent.length} departments that have not submitted`, detail: 'Reminder to the HODs whose proposal is a draft or was sent back.', owner: 'You', due: '15 Jan', cta: 'Send reminder', action: A('bdChase') },
    { title: overText('in your schools'), detail: overLines ? `${overNames.join(', ')}. Ask the HODs to hold new lab orders until April.` : 'Lab equipment and computers are closest to their limit. Ask the HODs to hold new lab orders until April.', owner: 'HODs', cta: 'See line items', to: overLines ? '/admin/budget?tab=actuals&status=over' : '/admin/budget?tab=actuals' },
  ];

  return (
    <div className={s.page}>
      <PageHeader title="Budget" subtitle={`${scopeLabel(role.key)} · this year’s spend, next year’s plan and KAI’s forecast`} kaiLine={false} />
      <ScopeChips extra={<Badge tone="neutral">Sample figures</Badge>} />
      {tabItems.length > 1 && <IntelTabs items={tabItems} value={tab} onChange={setTab} label="Budget sections" />}
      {tab === 'planning' && <PlanningTab />}
      {tab === 'actuals' && <ActualsTab />}
      {tab === 'bva' && <BvaTab />}
      {tab === 'overview' && (
        <>
      <KpiCards items={kpis} label="Budget key figures" className={`${s.kpis} ${s.kpiHi}`} />
      <KaiBrief items={brief} drawer={drawer} title="Summary" note="From the finance ledger, purchase orders and last year’s spending pattern" />
      <Card>
        <CardHeader title="2027-28 budget planning at a glance" link={{ label: 'Open Budget Planning', to: '/admin/budget?tab=planning' }} />
        <div className={b.pipe}>
          {pipeline.map((p) => (
            <div key={p.st} className={`${b.pipeStep} ${p.n ? '' : b.pipeEmpty}`}>
              <span className="numeric-md tabular">{p.n}</span>
              <span className="body-sm text-secondary">{STAGE[p.st]}</span>
            </div>
          ))}
        </div>
        <p className="body-sm text-secondary">
          HODs submit by 15 Jan · Deans review by 22 Jan · Finance closes 5 Feb · Vice-Chancellor signs off 28 Feb.{' '}
          {waiting.length ? <strong className="text-primary">{`${waiting.length} ${waiting.length === 1 ? 'department is' : 'departments are'} waiting for you.`}</strong> : null}
        </p>
      </Card>
      <ActionPlan
        drawer={drawer}
        basis={`Forecast ${cr(forecast)} against ${cr(total)}: ${forecast > total ? 'these steps bring 2026-27 back within budget' : 'these steps keep 2026-27 within budget'} and keep 2027-28 on time.`}
        steps={actor === 'hod' ? hodSteps : actor === 'dean' ? deanSteps : [
          { title: 'Approve KAI’s reallocation for the 3 overrunning heads', detail: `Moves ${cr(C(1.7))} from under-used heads to Labs, IT and Events. Nothing moves until it is approved.`, owner: canApprove ? 'You' : role.approvesFor ?? 'Vice-Chancellor', due: '24 Dec', impact: `Covers ${cr(C(1.7))} of the ${cr(overBy)} overrun`, cta: approved === 'approved' ? 'Plan approved' : approved === 'sent' ? 'Sent for approval' : 'Review the plan', onClick: () => !approved && setPlanOpen(true) },
          { title: 'Hold lab and equipment orders above ₹5 lakh until April', detail: 'One message to every HOD with a lab budget and to the purchase office. Safety items are exempt.', owner: 'Finance Head', due: '20 Dec', impact: `About ${cr(C(0.7))} moves to 2027-28`, cta: 'Send the hold', action: A('bdHold') },
          { title: 'Chase 2027-28 proposals that are not submitted', detail: 'Reminder to HODs whose proposal is a draft or was sent back. KAI can fill their lines from this year’s budget.', owner: 'Finance Head', due: '15 Jan', cta: 'Send reminder', action: A('bdChase') },
          { title: 'Close the 2027-28 gap to expected income', detail: 'Proposals are above the fee and grant estimate. Set Finance’s figures with KAI’s suggested cuts, salaries untouched.', owner: 'Finance Head', due: '5 Feb', cta: 'Open Budget Planning', to: '/admin/budget?tab=planning' },
        ]}
      />
      <div className={s.mini}>
        <Card>
          <CardHeader
            title={
              <span className={s.row}>
                Forecast against budget, by head
                <InfoTip label="About the forecast">Spent plus committed plus KAI’s projection of the remaining months, from this year’s pace and last year’s pattern. The marker is 100% of budget.</InfoTip>
              </span>
            }
          />
          <HBar
            max={120}
            unit="%"
            mark={100}
            rows={[...H]
              .sort((a, b) => b.forecast / b.budget - a.forecast / a.budget)
              .map((h) => {
                const v = (h.forecast / h.budget) * 100;
                return { label: h.head, value: v, text: pc(v), tone: v > 100 ? 'danger' : v > 95 ? 'warning' : 'brand' };
              })}
          />
        </Card>
        <TCard title="Budget heads (₹ Cr)">
          <Table head={['Head', 'Budget', 'Spent', 'Forecast']} numFrom={1} label="Budget by head">
            {H.map((h) => (
              <tr key={h.head}>
                <td>
                  {h.head} <span className="body-xs text-tertiary">· {h.kind}</span>
                </td>
                <N>{h.budget.toFixed(2)}</N>
                <N>{h.spent.toFixed(2)}</N>
                <N>
                  <span className={h.forecast > h.budget ? 'text-danger' : undefined}>{h.forecast.toFixed(2)}</span>
                </N>
              </tr>
            ))}
          </Table>
        </TCard>
      </div>

        </>
      )}

      <Dialog
        open={planOpen}
        onClose={() => setPlanOpen(false)}
        width={640}
        title="KAI’s reallocation plan"
        description={`Keeps 2026-27 within ${cr(total)}. Nothing moves until ${canApprove ? 'you approve it' : `${role.approvesFor ?? 'the approver'} approves`}.`}
        footer={
          <>
            <Button onClick={() => setPlanOpen(false)}>Cancel</Button>
            <Button
              variant="primary"
              icon={canApprove ? 'check' : 'send'}
              onClick={() => {
                setApproved(canApprove ? 'approved' : 'sent');
                setPlanOpen(false);
                setToast(canApprove ? 'Plan approved. Finance moves the funds and KAI watches the forecast every Monday.' : `Sent to ${role.approvesFor ?? 'the approver'} for approval. You’ll see it in Decisions.`);
              }}
            >
              {canApprove ? 'Approve plan' : 'Send for approval'}
            </Button>
          </>
        }
      >
        <ol className={s.planSteps}>
          {PLAN(C).map((p) => (
            <li key={p} className="body-md">
              {p}
            </li>
          ))}
        </ol>
      </Dialog>
      {toast && <Toast message={toast} tone="success" onClose={() => setToast(null)} />}
    </div>
  );
}
