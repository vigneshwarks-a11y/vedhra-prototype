import { useState } from 'react';
import { Dialog, PageHeader, Toast } from '@/components/controls';
import { Button } from '@/components/Button';
import { Badge } from '@/components/primitives';
import { ActionPlan, IntelTabs, ScopeChips, useScale, useTab, cr } from './IntelKit';
import { allowedTabs } from '@/screens/admin/roleAccess';
import { HEADS } from '@/data/admin/budget.sample';
import { PlanningTab } from './budget/PlanningTab';
import { ForecastTab } from './budget/ForecastTab';
import { IncomeCard } from './budget/IncomeCard';
import { ActualsTab, BvaTab } from './budget/SpendTabs';
import { scopedHeads, scopeDepts, scopeLabel, scopeLines } from './budget/budgetKit';
import { actorFor, canAct, statusOf, useBudget } from './budget/budgetStore';
import { makeAction, type ActionKey } from './actions';
import { useActionDrawer } from '@/screens/admin/kit/ActionDrawer';
import { ConsolidateTab, Fy28Tab } from '@/screens/admin/journeys/budget/Fy28Views';

import s from './intel.module.css';

/**
 * Admin · Budgeting (P0 “Institutional budget planning”, Vedhra use-case list, 17 Dec 2026). Opens on KAI Forecast:
 * where 2026-27 spend will land, what changes it, and the action plan for this role. Then Budget Planning (2027-28,
 * with KAI's review of each proposal), Actuals (with KAI's spend alerts) and Budget vs Actuals. SAMPLE figures (₹ Cr).
 */

/** KAI's reallocation: covers the three overrunning heads from under-used ones, and the order hold covers the rest. */
const PLAN = (C: (v: number) => number) => [
  `Move ${cr(C(0.9))} from Research grants (matching) to Labs and equipment: 3 grant decisions moved to next year.`,
  `Hold new Labs and equipment orders above ₹5 lakh until 1 April, except safety items. This moves about ${cr(C(0.7))} of orders into 2027-28.`,
  `Move ${cr(C(0.4))} from Scholarships (under-used this term) and ${cr(C(0.3))} from Buildings and maintenance (repainting moved to summer) to IT and software, for the LMS licence renewal in February.`,
  `Cover the ${cr(C(0.1))} Events overrun from salary savings on 4 vacant posts.`,
  'KAI re-checks the forecast every Monday and tells you if any head goes over again.',
];

type Tab = 'forecast' | 'planning' | 'actuals' | 'bva' | 'fy28' | 'consolidate';
const TAB_ITEMS: { id: Tab; label: string }[] = [
  { id: 'forecast', label: 'KAI Forecast' },
  { id: 'planning', label: 'Budget Planning' },
  { id: 'actuals', label: 'Actuals' },
  { id: 'bva', label: 'Budget vs Actuals' },
];
/** FY 2027-28 budget journey (overall user flow, section C): Chairman → Finance Head → HODs → Finance Head → Chairman */
const fy28Tabs = (roleKey: string): { id: Tab; label: string }[] =>
  roleKey === 'finance'
    ? [
        { id: 'fy28', label: 'FY 2027-28 budget' },
        { id: 'consolidate', label: 'Consolidate' },
      ]
    : roleKey === 'dept'
      ? [{ id: 'fy28', label: 'Department budget' }]
      : roleKey === 'super' || roleKey === 'vc'
        ? [{ id: 'fy28', label: 'FY 2027-28 budget' }]
        : [];

export function BudgetIntel() {
  const { role, k } = useScale();
  const tabItems = allowedTabs(role.key, 'budget', [...TAB_ITEMS, ...fy28Tabs(role.key)]);
  const [tab, setTab] = useTab<Tab>(tabItems.map((x) => x.id), tabItems[0].id);
  // Every figure comes from this role's own departments: the Chairman the group, VC and Finance the university,
  // the Dean the academic schools, the HOD the School of Computing. Heads keep the group's committed and forecast pace.
  const lines = scopeLines(role.key);
  const H = scopedHeads(role.key);
  const f = H.reduce((n, h) => n + h.budget, 0) / HEADS.reduce((n, h) => n + h.budget, 0);
  const C = (v: number) => v * f;
  const actor = actorFor(role.key);
  const [planOpen, setPlanOpen] = useState(false);
  const [approved, setApproved] = useState<false | 'approved' | 'sent'>(false);
  const [toast, setToast] = useState<string | null>(null);

  const total = H.reduce((n, h) => n + h.budget, 0);
  const forecast = H.reduce((n, h) => n + h.forecast, 0);
  const over = H.filter((h) => h.forecast > h.budget);
  const overBy = over.reduce((n, h) => n + h.forecast - h.budget, 0);
  const canApprove = role.approveLimitLakh === Infinity || role.approveLimitLakh >= 130;
  const A = (key: ActionKey) => makeAction(key, { S: (v: number) => Math.round(v * k), k, role });
  const drawer = useActionDrawer();
  const bst = useBudget();
  const waiting = scopeDepts(role.key).filter((d) => canAct(actor, statusOf(bst, d.id)));
  const notSent = scopeDepts(role.key).filter((d) => ['Draft', 'Returned'].includes(statusOf(bst, d.id)));
  // Counted like the Actuals tab: a line item summed across the role's departments
  const overNames = [...new Set(lines.map((l) => l.name))].filter((nm) => {
    const ls = lines.filter((l) => l.name === nm);
    return ls.reduce((n, l) => n + l.actual26, 0) > ls.reduce((n, l) => n + l.approved26, 0);
  });
  const overLines = overNames.length;
  const overText = (who: string) => (overLines ? `${overLines} ${overLines === 1 ? 'line item' : 'line items'} ${who} ${overLines === 1 ? 'is' : 'are'} already over budget` : `No line item ${who} is over budget yet`);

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
      <PageHeader title="Budgeting" subtitle={`${scopeLabel(role.key)} · this year’s spend, next year’s plan and KAI’s forecast`} kaiLine={false} />
      <ScopeChips extra={<Badge tone="neutral">Sample figures</Badge>} />
      {tabItems.length > 1 && <IntelTabs items={tabItems} value={tab} onChange={setTab} label="Budget sections" />}
      {tab === 'planning' && <PlanningTab />}
      {tab === 'actuals' && <ActualsTab />}
      {tab === 'bva' && <BvaTab />}
      {tab === 'fy28' && <Fy28Tab />}
      {tab === 'consolidate' && <ConsolidateTab />}
      {tab === 'forecast' && (
        <>
      <ForecastTab />
      {['super', 'vc', 'finance'].includes(role.key) && <IncomeCard />}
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
