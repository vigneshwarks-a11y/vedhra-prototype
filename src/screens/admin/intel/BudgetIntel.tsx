import { useState } from 'react';
import { Dialog, InfoTip, PageHeader, Toast } from '@/components/controls';
import { Button } from '@/components/Button';
import { Card, CardHeader } from '@/components/composites';
import { Badge } from '@/components/primitives';
import { KpiCards, type Kpi } from '@/components/KpiCards';
import { HBar, KaiBrief, N, ScopeChips, TCard, Table, useScale, cr, pc, type BriefItem } from './IntelKit';
import s from './intel.module.css';

/**
 * Admin · Budget (P0 “Institutional budget planning”, Vedhra use-case list, 17 Dec 2026). Where the 2026-27 budget
 * stands, which heads will overrun at today's pace, and KAI's reallocation plan to approve. SAMPLE figures (₹ Cr).
 * Every button acts: the plan opens for approval, or the decision goes to Decisions.
 */
type Head = { head: string; budget: number; spent: number; committed: number; forecast: number; kind: 'Capital' | 'Operating' };
const HEADS: Head[] = [
  { head: 'Salaries and benefits', budget: 46.0, spent: 30.4, committed: 15.2, forecast: 45.6, kind: 'Operating' },
  { head: 'Labs and equipment', budget: 9.5, spent: 7.6, committed: 2.9, forecast: 11.1, kind: 'Capital' },
  { head: 'Buildings and maintenance', budget: 8.2, spent: 5.4, committed: 1.9, forecast: 7.9, kind: 'Capital' },
  { head: 'IT and software', budget: 4.6, spent: 3.9, committed: 1.2, forecast: 5.3, kind: 'Operating' },
  { head: 'Scholarships', budget: 3.0, spent: 1.84, committed: 0.6, forecast: 2.6, kind: 'Operating' },
  { head: 'Research grants (matching)', budget: 2.4, spent: 0.9, committed: 0.4, forecast: 1.5, kind: 'Operating' },
  { head: 'Events, admissions and outreach', budget: 2.1, spent: 1.6, committed: 0.3, forecast: 2.2, kind: 'Operating' },
];
const MONTHS_LEFT = 4;

const PLAN = [
  { text: 'Move ₹0.9 Cr from Research grants (matching) to Labs and equipment: 3 grant decisions moved to next year.', from: 'Research grants (matching)', amount: 0.9 },
  { text: 'Move ₹0.4 Cr from Scholarships (under-used this term) to IT and software, for the LMS licence renewal in February.', from: 'Scholarships', amount: 0.4 },
  { text: 'Hold new Labs and equipment orders above ₹5 lakh until 1 April, except safety items.', from: null, amount: 0 },
  { text: 'KAI re-checks the forecast every Monday and tells you if any head goes over again.', from: null, amount: 0 },
];

export function BudgetIntel() {
  const { role, k } = useScale();
  const C = (v: number) => v * k;
  const [planOpen, setPlanOpen] = useState(false);
  const [approved, setApproved] = useState(false);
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

  const kpis: Kpi[] = [
    { label: 'Budget 2026-27', icon: 'wallet', value: cr(C(total)), meta: `${MONTHS_LEFT} months left` },
    { label: 'Spent', icon: 'check', value: cr(C(spent)), meta: `${pc((spent / total) * 100)} of budget`, ring: (spent / total) * 100 },
    { label: 'Committed', icon: 'file', value: cr(C(committed)), meta: 'orders placed, not yet paid' },
    { label: 'Forecast at 31 Mar', icon: 'trend-up', value: cr(C(forecast)), meta: forecast > total ? `${cr(C(forecast - total))} over` : 'within budget', metaTone: forecast > total ? 'danger' : 'success', tone: forecast > total ? 'warning' : undefined },
  ];
  const brief: BriefItem[] = [
    {
      title: `${over.length} budget heads will overrun by ${cr(C(overBy))} at today’s pace`,
      line: `${over.map((h) => h.head).join(', ')}. KAI found room in under-used heads, so the total stays within budget.`,
      tone: 'danger',
      cta: { label: approved ? 'Plan approved' : 'Review KAI’s reallocation', onClick: () => !approved && setPlanOpen(true) },
    },
    {
      title: `Capital spend is at ${pc(capUsed * 100)} with ${MONTHS_LEFT} months left`,
      line: 'Labs and equipment orders are running ahead of plan. Decide whether to hold large orders until April.',
      tone: 'warning',
      cta: { label: 'Decide on the hold', to: '/admin/decisions' },
    },
    {
      title: 'Research matching funds are 38% used',
      line: 'Three grant decisions slipped to next year. This money can move without hurting any approved project.',
      cta: { label: 'See it in the plan', onClick: () => setPlanOpen(true) },
    },
  ];

  return (
    <div className={s.page}>
      <PageHeader title="Budget" subtitle="2026-27 budget, spend to date and KAI’s forecast to year end" kaiLine={false} />
      <ScopeChips extra={<Badge tone="neutral">Sample figures</Badge>} />
      <KpiCards items={kpis} label="Budget key figures" className={`${s.kpis} ${s.kpiHi}`} />
      <KaiBrief items={brief} title="KAI brief" note="From the finance ledger, purchase orders and last year’s spending pattern" />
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
                setApproved(true);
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
          {PLAN.map((p) => (
            <li key={p.text} className="body-md">
              {p.text}
            </li>
          ))}
        </ol>
      </Dialog>
      {toast && <Toast message={toast} tone="success" onClose={() => setToast(null)} />}
    </div>
  );
}
