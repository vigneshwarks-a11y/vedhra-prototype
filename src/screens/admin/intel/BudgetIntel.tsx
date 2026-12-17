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
import { scopeDepts, scopeLabel } from './budget/budgetKit';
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
  const C = (v: number) => v * k;
  const [planOpen, setPlanOpen] = useState(false);
  const [approved, setApproved] = useState<false | 'approved' | 'sent'>(false);
  const [toast, setToast] = useState<string | null>(null);

  const total = HEADS.reduce((n, h) => n + h.budget, 0);
  const spent = HEADS.reduce((n, h) => n + h.spent, 0);
  const committed = HEADS.reduce((n, h) => n + h.committed, 0);
  const forecast = HEADS.reduce((n, h) => n + h.forecast, 0);
  const capital = HEADS.filter((h) => h.kind === 'Capital');
  const capUsed = capital.reduce((n, h) => n + h.spent + h.committed, 0) / capital.reduce((n, h) => n + h.budget, 0);
  const over = HEADS.filter((h) => h.forecast > h.budget);
  const overBy = over.reduce((n, h) => n + h.forecast - h.budget, 0);
  const canApprove = role.approveLimitLakh === Infinity || role.approveLimitLakh >= 130;
  const room = HEADS.filter((h) => h.forecast < h.budget).reduce((n, h) => n + h.budget - h.forecast, 0);
  const A = (key: ActionKey) => makeAction(key, { S: (v: number) => Math.round(v * k), k, role });
  const drawer = useActionDrawer();
  const bst = useBudget();
  const pipeline = STATUS_ORDER.map((st) => ({ st, n: scopeDepts(role.key).filter((d) => statusOf(bst, d.id) === st).length }));
  const waiting = scopeDepts(role.key).filter((d) => canAct(actorFor(role.key), statusOf(bst, d.id)));

  const kpis: Kpi[] = [
    { label: 'Budget 2026-27', icon: 'wallet', value: cr(C(total)), meta: `${MONTHS_LEFT} months left` },
    { label: 'Spent', icon: 'check', value: cr(C(spent)), meta: `${pc((spent / total) * 100)} of budget`, ring: (spent / total) * 100 },
    { label: 'Committed', icon: 'file', value: cr(C(committed)), meta: 'orders placed, not yet paid' },
    { label: 'Forecast at 31 Mar', icon: 'trend-up', value: cr(C(forecast)), meta: forecast > total ? `${cr(C(forecast - total))} over` : 'within budget', metaTone: forecast > total ? 'danger' : 'success', tone: forecast > total ? 'warning' : undefined },
  ];
  const brief: BriefItem[] = [
    {
      title: `${over.length} budget heads will overrun by ${cr(C(overBy))} at today’s pace`,
      line: `${over.map((h) => h.head).join(', ')}. KAI found ${cr(C(room))} in under-used heads; holding large lab orders until April covers the rest, so the year ends within budget.`,
      tone: 'danger',
      cta: { label: 'See by head', to: '/admin/intel/budget?tab=bva&level=line' },
    },
    {
      title: `Capital heads are ${pc(capUsed * 100)} spent or ordered, with ${MONTHS_LEFT} months left`,
      line: 'Labs and equipment orders are running ahead of plan. Holding orders above ₹5 lakh until April keeps the year within budget.',
      tone: 'warning',
      cta: { label: tabItems.some((x) => x.id === 'actuals') ? 'See lab spend' : 'See by entity', to: tabItems.some((x) => x.id === 'actuals') ? '/admin/intel/budget?tab=actuals&line=Lab%20equipment' : '/admin/intel/budget?tab=bva' },
    },
    {
      title: `Research matching funds are ${pc((HEADS[5].spent / HEADS[5].budget) * 100)} used`,
      line: 'Three grant decisions slipped to next year. This money can move without hurting any approved project.',
      cta: { label: 'See it in the plan', onClick: () => setPlanOpen(true) },
    },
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
        <CardHeader title="2027-28 budget planning at a glance" link={{ label: 'Open Budget Planning', to: '/admin/intel/budget?tab=planning' }} />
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
        basis={`Forecast ${cr(C(forecast))} against ${cr(C(total))}: these steps bring 2026-27 back within budget and keep 2027-28 on time.`}
        steps={[
          { title: 'Approve KAI’s reallocation for the 3 overrunning heads', detail: `Moves ${cr(C(1.7))} from under-used heads to Labs, IT and Events. Nothing moves until it is approved.`, owner: canApprove ? 'You' : role.approvesFor ?? 'Vice-Chancellor', due: '24 Dec', impact: `Covers ${cr(C(1.7))} of the ${cr(C(overBy))} overrun`, cta: approved === 'approved' ? 'Plan approved' : approved === 'sent' ? 'Sent for approval' : 'Review the plan', onClick: () => !approved && setPlanOpen(true) },
          { title: 'Hold lab and equipment orders above ₹5 lakh until April', detail: 'One message to every HOD with a lab budget and to the purchase office. Safety items are exempt.', owner: 'Finance Head', due: '20 Dec', impact: `About ${cr(C(0.7))} moves to 2027-28`, cta: 'Send the hold', action: A('bdHold') },
          { title: 'Chase 2027-28 proposals that are not submitted', detail: 'Reminder to HODs whose proposal is a draft or was sent back. KAI can fill their lines from this year’s budget.', owner: 'Finance Head', due: '15 Jan', cta: 'Send reminder', action: A('bdChase') },
          { title: 'Close the 2027-28 gap to expected income', detail: 'Proposals are above the fee and grant estimate. Set Finance’s figures with KAI’s suggested cuts, salaries untouched.', owner: 'Finance Head', due: '5 Feb', cta: 'Open Budget Planning', to: '/admin/intel/budget?tab=planning' },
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
            rows={[...HEADS]
              .sort((a, b) => b.forecast / b.budget - a.forecast / a.budget)
              .map((h) => {
                const v = (h.forecast / h.budget) * 100;
                return { label: h.head, value: v, text: pc(v), tone: v > 100 ? 'danger' : v > 95 ? 'warning' : 'brand' };
              })}
          />
        </Card>
        <TCard title="Budget heads (₹ Cr)">
          <Table head={['Head', 'Budget', 'Spent', 'Forecast']} numFrom={1} label="Budget by head">
            {HEADS.map((h) => (
              <tr key={h.head}>
                <td>
                  {h.head} <span className="body-xs text-tertiary">· {h.kind}</span>
                </td>
                <N>{C(h.budget).toFixed(2)}</N>
                <N>{C(h.spent).toFixed(2)}</N>
                <N>
                  <span className={h.forecast > h.budget ? 'text-danger' : undefined}>{C(h.forecast).toFixed(2)}</span>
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
        description={`Keeps 2026-27 within ${cr(C(total))}. Nothing moves until ${canApprove ? 'you approve' : role.approvesFor ?? 'the approver'} approves.`}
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
