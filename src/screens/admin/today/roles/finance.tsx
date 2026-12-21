/* eslint-disable @typescript-eslint/no-explicit-any */
import { HEADS, SPEND_ALERTS } from '@/data/admin/budget.sample';
import { HISTORY } from '@/data/admin/group.sample';
import { financeOf, INSTITUTION_IDS } from '@/data/admin/groupFinance';
import { SCHOLARSHIP_SOURCE } from '@/data/admin/institutionOps.sample';
import { AGEING, OVER90_CR, OVER90_STUDENTS, RECON, REFUNDS, RISK_RULES } from '@/data/admin/intel.sample';
import type { AdminRole } from '@/screens/admin/adminRole';
import { budgetNow } from '@/screens/admin/intel/budget/budgetStore';
import { targetsNow } from '@/screens/admin/targets/targetStore';
import type { AskRule, Dimension, KpiDef, MetricDef, ReportDef, TodayConfig } from '@/screens/shared/today/types';
import { atRiskSummary, inScope, isOpen, riskRowsNow, type RiskScope } from '@/store/atRisk';
import { agg, campusesOf, campusName, cr, faculty, instName, instsOf, light, n, pct, scholarships, SCHOLARSHIP_PERIODS, UPDATED } from '../vcData';
import { adminHooks, briefOf, budgetDeptsOf, budgetPlan, budgetProposalsReport, commonReports, dateLineOf, firstNameOf, helpdeskKpi, type RoleTask } from './common';
import { VC_SCOPES } from './vc';

/**
 * Finance Head's Today (Ms. Priya Nair). Fees, collections, refunds, reconciliation, scholarships and the budget, plus
 * faculty pay (she sees Faculty). Her figures are the group's (the app's rule: one overdue figure everywhere, ₹8.21 Cr),
 * so she can pick any institution or campus. Old Overview kept: "What matters today" (unreconciled payments decision),
 * the Fees and Collections tile (Overdue, Collection due to date), My indicators, since-last-brief and the help desk.
 */

const R = { fees: '/admin/intel/fees', feeRisk: '/admin/intel/fees?tab=risk', schemes: '/admin/intel/fees?tab=schemes', recon: '/admin/intel/fees?tab=recon', forecast: '/admin/intel/fees?tab=forecast', budget: '/admin/budget', actuals: '/admin/budget?tab=actuals', planning: '/admin/budget?tab=planning', budgetForecast: '/admin/budget?tab=forecast', faculty: '/admin/people/faculty' };
const scopeLabel = (s: string) => VC_SCOPES.find((x) => x.id === s)?.label ?? s;
const groupOnly = (s: string) => (s === 'group' ? undefined : 'Group figure (not split by institution)');
const P = { fees: 'Fees & Collections', budget: 'Budget & Spend', aid: 'Scholarships & Refunds', people: 'Faculty & Payroll', service: 'Service & Alerts' };

/** Spend alerts KAI raised in the ERP that are still open (not cleared or held) */
const openSpendAlerts = () => {
  const st = budgetNow().alerts;
  return SPEND_ALERTS.filter((a) => !st[a.id] || st[a.id].state === 'asked' || st[a.id].state === 'replied');
};
const sum = <T,>(xs: T[], f: (x: T) => number) => xs.reduce((a, x) => a + f(x), 0);

function kpis(role: AdminRole): KpiDef[] {
  return [
  {
    id: 'fee-collection',
    label: 'Fee Collection',
    icon: 'wallet',
    pillar: P.fees,
    subtitle: 'Collected against amounts that have fallen due (your target)',
    get: (s) => {
      const a = agg(s);
      const t = targetsNow().collection.value;
      return { value: pct(a.collRate), change: `${cr(a.collected)} collected`, changeTone: a.collRate >= t ? 'success' : 'warning', target: `${cr(a.due)} fallen due · target ${t}% by 31 Mar`, progress: (a.collRate / t) * 100, light: light(a.collRate, t - 3, 88), source: 'Ken42 fee module', updated: UPDATED, to: R.fees };
    },
  },
  {
    id: 'overdue',
    label: 'Overdue Fees',
    icon: 'alert',
    pillar: P.fees,
    subtitle: 'Fallen due and not paid, and how much is over 90 days',
    get: (s) => {
      const a = agg(s);
      return { value: cr(a.overdue), change: s === 'group' ? `${cr(OVER90_CR)} over 90 days` : `${pct((a.overdue / a.due) * 100)} of dues`, changeTone: 'danger', target: s === 'group' ? `${n(OVER90_STUDENTS)} students over 90 days · ${pct((a.overdue / a.due) * 100)} of dues` : `${cr(a.due)} fallen due in ${scopeLabel(s)}`, progress: 100 - (a.overdue / a.due) * 100, light: light(100 - (a.overdue / a.due) * 100, 92, 88), source: 'Ken42 fee module · ageing', updated: UPDATED, to: R.feeRisk };
    },
  },
  {
    id: 'budget-use',
    label: 'Budget used',
    icon: 'bank',
    pillar: P.budget,
    subtitle: 'Spent and forecast against the approved 2026-27 budget',
    get: (s) => {
      const a = agg(s);
      return { value: pct(a.budgetUse, 0), change: a.forecast > a.budget ? `${cr(a.forecast - a.budget)} over forecast` : 'Within budget', changeTone: a.forecast > a.budget ? 'danger' : 'success', target: `${cr(a.spent)} spent of ${cr(a.budget)} · forecast ${cr(a.forecast)}`, progress: a.budgetUse, light: a.forecast > a.budget ? 'amber' : 'green', source: 'Budgeting · finance ledger', updated: UPDATED, to: R.actuals };
    },
  },
  {
    id: 'budget-proposals',
    label: 'Proposals with Finance',
    icon: 'file',
    pillar: P.budget,
    subtitle: '2027-28 department proposals waiting for your consolidation',
    get: () => {
      const p = budgetPlan(role, budgetDeptsOf(() => true));
      const done = p.rows.filter((r) => r.status === 'With VC' || r.status === 'Approved').length;
      return { value: String(p.needsMe.length), change: `${done} of ${p.rows.length} past Finance`, changeTone: p.needsMe.length ? 'warning' : 'success', target: `${cr(p.proposed)} proposed against ${cr(p.approved26)} this year`, progress: (done / p.rows.length) * 100, light: p.needsMe.length > 3 ? 'amber' : 'green', source: 'Budgeting · 2027-28 proposals', updated: UPDATED, to: R.planning, scopeNote: 'All departments' };
    },
  },
  {
    id: 'spend-alerts',
    label: 'KAI Spend Alerts',
    icon: 'flash',
    pillar: P.budget,
    subtitle: 'Payments in the ERP that look wrong (duplicates, split orders, price)',
    get: () => {
      const open = openSpendAlerts();
      return { value: String(open.length), change: `${cr(sum(open, (a) => a.atRisk))} at risk`, changeTone: open.length ? 'danger' : 'success', target: `${SPEND_ALERTS.length - open.length} of ${SPEND_ALERTS.length} cleared or held`, progress: ((SPEND_ALERTS.length - open.length) / SPEND_ALERTS.length) * 100, light: open.length ? 'amber' : 'green', source: 'KAI spend alerts · ERP payments', updated: UPDATED, to: R.actuals, scopeNote: 'All departments' };
    },
  },
  {
    id: 'unreconciled',
    label: 'Unreconciled Payments',
    icon: 'refresh',
    pillar: P.fees,
    subtitle: 'Successful payments not yet matched to a student',
    get: (s) => {
      const amt = sum(RECON, (r) => r.amount);
      const txns = sum(RECON, (r) => r.txns);
      const older = sum(RECON, (r) => r.older);
      return { value: cr(amt), change: `${n(txns)} payments`, changeTone: 'warning', target: `${n(older)} older than 7 days · shows as overdue until matched`, progress: 100 - (older / txns) * 100, light: 'amber', source: 'Payment gateways · bank statements', updated: UPDATED, to: R.recon, scopeNote: groupOnly(s) };
    },
  },
  {
    id: 'refunds',
    label: 'Refunds Pending',
    icon: 'card',
    pillar: P.aid,
    subtitle: 'Refund requests waiting for approval or pay-out',
    get: (s) => {
      const open = REFUNDS.filter((r) => r.status !== 'Paid this term');
      const paid = REFUNDS.find((r) => r.status === 'Paid this term')!;
      return { value: n(sum(open, (r) => r.count)), change: cr(sum(open, (r) => r.amount)), changeTone: 'warning', target: `${paid.count} paid this term (${cr(paid.amount)})`, progress: (paid.count / (paid.count + sum(open, (r) => r.count))) * 100, light: 'amber', source: 'Ken42 fee module · refunds', updated: UPDATED, to: R.schemes, scopeNote: groupOnly(s) };
    },
  },
  {
    id: 'scholarship',
    label: 'Scholarships Disbursed',
    icon: 'star',
    pillar: P.aid,
    subtitle: 'Disbursed against allocated, by scheme and campus',
    get: (s) => {
      const t = scholarships(s);
      if (!t.rows.length) return null;
      return { value: cr(t.disbursed), change: `${t.util.toFixed(0)}% used`, changeTone: t.util >= 75 ? 'success' : 'warning', target: `${cr(t.allocated)} allocated · ${n(t.recipients)} recipients`, progress: t.util, light: light(t.util, 75, 60), source: SCHOLARSHIP_SOURCE, updated: UPDATED, to: R.schemes };
    },
  },
  {
    id: 'surplus',
    label: 'Operating Surplus',
    icon: 'chart',
    pillar: P.budget,
    subtitle: 'Your income forecast less spending, by institution',
    get: (s) => {
      const ids = s === 'group' ? INSTITUTION_IDS : instsOf(s);
      const fs = ids.map(financeOf);
      const surplus = sum(fs, (f) => f.surplusForecast);
      const budget = sum(fs, (f) => f.surplusBudget);
      const income = sum(fs, (f) => f.income.forecast);
      return { value: cr(surplus), change: `${surplus >= budget ? '+' : '−'}${cr(Math.abs(surplus - budget))} vs budget`, changeTone: surplus >= budget ? 'success' : 'danger', target: `${pct((surplus / income) * 100)} margin on ${cr(income)} income forecast`, progress: Math.max(0, Math.min(100, (surplus / Math.max(budget, 0.01)) * 100)), light: surplus >= budget ? 'green' : surplus >= budget * 0.9 ? 'amber' : 'red', source: 'Budgeting income forecast · finance ledger', updated: UPDATED, to: R.budgetForecast, scopeNote: s === 'ku-blr' || s === 'ku-pune' ? 'Ken42 University figure (not split by campus)' : undefined };
    },
  },
  {
    id: 'fee-risk',
    label: 'Students with Fee Stress',
    icon: 'users',
    pillar: P.fees,
    subtitle: 'Students at risk whose main driver is fee dues (KAI early warning)',
    get: (s) => {
      const r = atRiskSummary(s);
      const f = r.byDriver['Fee dues'] ?? 0;
      return { value: n(f), change: `of ${n(r.total)} at risk`, changeTone: 'warning', target: `Fee overdue more than 30 days · ${RISK_RULES[1].students} students over 90 days`, progress: r.total ? 100 - (f / r.total) * 100 : 100, light: f > 30 ? 'amber' : 'green', source: 'KAI early warning · fee module', updated: UPDATED, to: R.feeRisk };
    },
  },
  {
    id: 'faculty-pay',
    label: 'Faculty on Payroll',
    icon: 'user',
    pillar: P.people,
    subtitle: 'Faculty filled against sanctioned posts (salary head)',
    get: (s) => {
      const f = faculty(s);
      const sal = HEADS.find((h) => h.head === 'Salaries and benefits')!;
      return { value: `${n(f.filled)} / ${n(f.sanctioned)}`, change: `${f.open} vacant`, changeTone: 'warning', target: `Salaries ₹${sal.spent} of ₹${sal.budget} Cr spent · ${f.offers} offers in flight`, progress: f.pct, light: light(f.pct, 95, 90), source: 'HR records · salary ledger', updated: UPDATED, to: R.faculty, scopeNote: s === 'ku-blr' || s === 'ku-pune' ? 'Ken42 University figure (not split by campus)' : undefined };
    },
  },
  ];
}


function reports(role: AdminRole): ReportDef[] {
  const tasks = (): RoleTask[] => [
    { title: `${cr(sum(RECON, (r) => r.amount))} of successful payments are not reconciled`, sub: `${n(sum(RECON, (r) => r.txns))} payments across ${RECON.length} sources`, to: R.recon, label: 'Match payments' },
    { title: `${openSpendAlerts().length} KAI spend alerts are open`, to: R.actuals, label: 'Check payments' },
  ];
  return [
    ...commonReports(role, P.service, tasks),
    {
      id: 'fee-collection',
      title: 'Fee collection',
      pillar: P.fees,
      subtitle: 'Collected against due and overdue by campus',
      defaultSpan: 1,
      get: (s) => {
        const cs = campusesOf(s);
        const a = agg(s);
        return {
          summary: `${pct(a.collRate)} of fees that have fallen due are collected in ${scopeLabel(s)}; ${cr(a.overdue)} is overdue.`,
          table: { columns: ['Campus', 'Collected %', 'Overdue'], rows: cs.map((c) => [campusName(c), pct(agg(c).collRate), cr(agg(c).overdue)]), rowTo: cs.map(() => R.fees) },
          visual: { kind: 'progress', items: cs.map((c) => ({ label: campusName(c), display: pct(agg(c).collRate, 0), pct: agg(c).collRate, light: light(agg(c).collRate, 90, 85), note: `Dues ${cr(agg(c).overdue)}`, to: R.fees })) },
          to: R.fees,
          source: 'Ken42 fee module',
          updated: UPDATED,
        };
      },
    },
    {
      id: 'ageing',
      title: 'Overdue by age',
      pillar: P.fees,
      subtitle: 'Outstanding fees by days past due, with students in each band',
      defaultSpan: 2,
      get: (s) => {
        const due = AGEING.filter((a) => a.band !== 'Not yet due');
        return {
          sub: s === 'group' ? `${cr(OVER90_CR)} is over 90 days (${n(OVER90_STUDENTS)} students)` : 'Group figure (not split by institution)',
          pill: { text: `${cr(sum(due, (a) => a.amount))} overdue`, tone: 'danger' },
          summary: `${cr(OVER90_CR)} of the overdue fees are more than 90 days late, owed by ${n(OVER90_STUDENTS)} students.`,
          table: { columns: ['Band', 'Amount (₹ Cr)', 'Students'], rows: AGEING.map((a) => [a.band, a.amount.toFixed(2), a.students]) },
          visual: { kind: 'hbars', items: due.map((a) => ({ label: a.band, value: a.amount, display: `₹${a.amount.toFixed(2)} Cr · ${a.students}`, tone: a.tone === 'danger' ? 'danger' : 'info', to: R.feeRisk })) },
          to: R.feeRisk,
          source: 'Ken42 fee module · ageing',
          updated: UPDATED,
        };
      },
    },
    {
      id: 'collections-trend',
      title: 'Collections trend',
      pillar: P.fees,
      subtitle: 'Collection rate over the last five quarters',
      defaultSpan: 2,
      get: () => {
        const h = HISTORY as any;
        return {
          summary: `Group collection rate moved from ${h.collectionRate[0]}% to ${h.collectionRate[h.collectionRate.length - 1]}% over five quarters.`,
          table: { columns: ['Quarter', 'Group %', 'Ken42 Online %'], rows: h.quarters.map((q: string, i: number) => [q, h.collectionRate[i], h.onlineCollectionRate[i]]) },
          visual: { kind: 'line', categories: h.quarters.map((q: string) => q.replace(' (to date)', '')), unit: '%', series: [{ label: 'Group', values: h.collectionRate, color: '#173B9B' }, { label: 'Ken42 Online', values: h.onlineCollectionRate, color: '#0EA5E9' }], threshold: { value: targetsNow().collection.value, label: 'Target' } },
          to: R.forecast,
          source: 'Ken42 fee module',
          updated: UPDATED,
        };
      },
    },
    {
      id: 'budget-utilization',
      title: 'Budget & utilization',
      pillar: P.budget,
      subtitle: 'Approved against spent and forecast, by campus',
      defaultSpan: 2,
      get: (s) => {
        const a = agg(s);
        const cs = campusesOf(s);
        return {
          pill: { text: `${a.budgetUse.toFixed(1)}% utilized`, tone: a.forecast > a.budget ? 'warning' : 'success' },
          sub: `${cr(a.spent)} spent of ${cr(a.budget)} approved · forecast ${cr(a.forecast)}`,
          summary: `${cr(a.spent)} spent of ${cr(a.budget)} approved (${a.budgetUse.toFixed(1)}% utilized) across ${scopeLabel(s)}.`,
          table: { columns: ['Campus', 'Approved (₹ Cr)', 'Spent (₹ Cr)', 'Forecast (₹ Cr)'], rows: cs.map((c) => [campusName(c), agg(c).budget.toFixed(2), agg(c).spent.toFixed(2), agg(c).forecast.toFixed(2)]), rowTo: cs.map(() => R.actuals) },
          visual: { kind: 'bars', categories: cs.map(campusName), categoryTo: cs.map(() => R.actuals), series: [{ label: 'Approved (₹ Cr)', values: cs.map((c) => agg(c).budget), color: '#CBD5E1' }, { label: 'Spent (₹ Cr)', values: cs.map((c) => agg(c).spent), color: '#173B9B' }, { label: 'Forecast (₹ Cr)', values: cs.map((c) => agg(c).forecast), color: '#0EA5E9' }] },
          to: R.actuals,
          source: 'Budgeting · finance ledger',
          updated: UPDATED,
        };
      },
    },
    {
      id: 'budget-heads',
      title: 'Budget heads',
      pillar: P.budget,
      subtitle: 'Spent and forecast against budget for each head',
      defaultSpan: 2,
      get: () => {
        const over = HEADS.filter((h) => h.forecast > h.budget);
        return {
          pill: over.length ? { text: `${over.length} heads over`, tone: 'warning' } : { text: 'Within budget', tone: 'success' },
          summary: `${over.length} of ${HEADS.length} heads are forecast above budget: ${over.map((h) => h.head).join(', ') || 'none'}.`,
          table: { columns: ['Head', 'Budget (₹ Cr)', 'Spent', 'Committed', 'Forecast'], rows: HEADS.map((h) => [h.head, h.budget, h.spent, h.committed, h.forecast]), rowTo: HEADS.map(() => R.actuals) },
          visual: { kind: 'progress', items: HEADS.map((h) => ({ label: h.head, pill: h.kind, display: `₹${h.spent} of ₹${h.budget} Cr`, pct: (h.spent / h.budget) * 100, light: h.forecast > h.budget ? 'amber' : 'green', note: `Forecast ₹${h.forecast} Cr`, to: R.actuals })) },
          to: R.actuals,
          source: 'Budgeting · finance ledger (group-wide heads)',
          updated: UPDATED,
        };
      },
    },
    budgetProposalsReport(role, P.budget, () => budgetDeptsOf(() => true), 'department'),
    {
      id: 'spend-alerts',
      title: 'KAI spend alerts',
      pillar: P.budget,
      subtitle: 'Payments that look wrong: duplicates, split orders, unusual prices, no purchase order',
      defaultSpan: 2,
      get: () => {
        const st = budgetNow().alerts;
        const open = openSpendAlerts();
        return {
          pill: { text: `${open.length} open`, tone: open.length ? 'danger' : 'success' },
          summary: `${open.length} spend alerts are open with ${cr(sum(open, (a) => a.atRisk))} that may be wrong.`,
          table: { columns: ['Alert', 'Kind', 'At risk', 'State'], rows: SPEND_ALERTS.map((a) => [a.title, a.kind, `₹${(a.atRisk * 100).toFixed(2)} lakh`, st[a.id]?.state ?? 'open']), rowTo: SPEND_ALERTS.map(() => R.actuals) },
          visual: { kind: 'list', items: SPEND_ALERTS.slice(0, 4).map((a) => ({ title: a.title, sub: a.kind, metric: `₹${(a.atRisk * 100).toFixed(2)} L`, tone: open.includes(a) ? 'danger' : 'success', to: R.actuals })) },
          more: SPEND_ALERTS.length > 4 ? { label: `View all ${SPEND_ALERTS.length}`, to: R.actuals } : undefined,
          to: R.actuals,
          source: 'KAI spend alerts · ERP payments',
          updated: UPDATED,
        };
      },
    },
    {
      id: 'scholarships',
      title: 'Scholarships by scheme',
      pillar: P.aid,
      subtitle: 'Disbursed against allocated for each scheme',
      defaultSpan: 2,
      get: (s) => {
        const t = scholarships(s);
        if (!t.rows.length) return null;
        const by = new Map<string, { a: number; d: number; r: number }>();
        t.rows.forEach((r) => {
          const g = by.get(r.scheme) ?? { a: 0, d: 0, r: 0 };
          by.set(r.scheme, { a: g.a + r.allocated, d: g.d + r.disbursed, r: g.r + r.recipients });
        });
        const rows = [...by.entries()];
        return {
          pill: { text: `${t.util.toFixed(0)}% used`, tone: t.util >= 75 ? 'success' : 'warning' },
          summary: `${cr(t.disbursed)} of ${cr(t.allocated)} disbursed to ${n(t.recipients)} students in ${scopeLabel(s)}.`,
          table: { columns: ['Scheme', 'Allocated (₹ Cr)', 'Disbursed (₹ Cr)', 'Recipients'], rows: rows.map(([k, g]) => [k, g.a.toFixed(2), g.d.toFixed(2), g.r]), rowTo: rows.map(() => R.schemes) },
          visual: { kind: 'progress', items: rows.map(([k, g]) => ({ label: k, display: `₹${g.d.toFixed(2)} of ₹${g.a.toFixed(2)} Cr`, pct: (g.d / g.a) * 100, light: light((g.d / g.a) * 100, 75, 60), note: `${g.r} recipients`, to: R.schemes })) },
          to: R.schemes,
          source: SCHOLARSHIP_SOURCE,
          updated: UPDATED,
        };
      },
    },
    {
      id: 'refunds-recon',
      title: 'Refunds and reconciliation',
      pillar: P.aid,
      subtitle: 'Refunds by stage and unmatched payments by source',
      defaultSpan: 2,
      get: (s) => ({
        sub: groupOnly(s),
        summary: `${n(sum(REFUNDS.filter((r) => r.status !== 'Paid this term'), (r) => r.count))} refunds are open; ${cr(sum(RECON, (r) => r.amount))} of payments are not matched to a student.`,
        table: { columns: ['Item', 'Count', '₹ Cr'], rows: [...REFUNDS.map((r) => [`Refund · ${r.status}`, r.count, r.amount.toFixed(2)]), ...RECON.map((r) => [`Unmatched · ${r.source}`, r.txns, r.amount.toFixed(2)])], rowTo: [...REFUNDS.map(() => R.schemes), ...RECON.map(() => R.recon)] },
        visual: { kind: 'bars', categories: RECON.map((r) => r.source), categoryTo: RECON.map(() => R.recon), series: [{ label: 'Unmatched payments', values: RECON.map((r) => r.txns), color: '#173B9B' }, { label: 'Older than 7 days', values: RECON.map((r) => r.older), color: '#F59E0B' }] },
        to: R.recon,
        source: 'Payment gateways · bank statements · refunds',
        updated: UPDATED,
      }),
    },
    {
      id: 'income-surplus',
      title: 'Income and surplus',
      pillar: P.budget,
      subtitle: 'Your income forecast, spending and operating surplus by institution',
      defaultSpan: 2,
      get: (s) => {
        const ids = s === 'group' ? INSTITUTION_IDS : instsOf(s);
        const fs = ids.map((i) => ({ i, f: financeOf(i) }));
        return {
          summary: `Operating surplus forecast ${cr(sum(fs, (x) => x.f.surplusForecast))} against ${cr(sum(fs, (x) => x.f.surplusBudget))} budgeted.`,
          table: { columns: ['Institution', 'Income forecast', 'Spending forecast', 'Surplus', 'Margin'], rows: fs.map(({ i, f }) => [instName(i), cr(f.income.forecast), cr(f.spendForecast), cr(f.surplusForecast), pct(f.margin)]), rowTo: fs.map(() => R.budgetForecast) },
          visual: { kind: 'bars', categories: fs.map(({ i }) => instName(i)), series: [{ label: 'Income forecast (₹ Cr)', values: fs.map(({ f }) => f.income.forecast), color: '#173B9B' }, { label: 'Spending forecast (₹ Cr)', values: fs.map(({ f }) => f.spendForecast), color: '#CBD5E1' }, { label: 'Surplus (₹ Cr)', values: fs.map(({ f }) => f.surplusForecast), color: '#10B981' }] },
          to: R.budgetForecast,
          source: 'Budgeting income forecast · finance ledger',
          updated: UPDATED,
        };
      },
    },
    {
      id: 'payment-risk',
      title: 'Payment risk',
      pillar: P.fees,
      subtitle: 'Students flagged by payment-risk rules and KAI’s fee-stress driver',
      defaultSpan: 1,
      get: (s) => {
        const r = atRiskSummary(s);
        return {
          summary: `${RISK_RULES[0].students} students have two or more instalments overdue; KAI flags ${r.byDriver['Fee dues'] ?? 0} at-risk students for fee stress in ${scopeLabel(s)}.`,
          table: { columns: ['Rule', 'Students'], rows: [...RISK_RULES.map((x) => [x.rule, x.students]), ['At risk with fee dues as main driver', r.byDriver['Fee dues'] ?? 0]] },
          visual: { kind: 'hbars', items: RISK_RULES.map((x, i) => ({ label: x.rule, value: x.students, display: String(x.students), tone: i === 1 ? 'danger' : 'warning', to: R.feeRisk })) },
          to: R.feeRisk,
          source: 'Ken42 fee module · KAI early warning',
          updated: UPDATED,
        };
      },
    },
    {
      // Same rows and logic as Fees and Collections · Payment risk (riskSlices FeeRiskSlice): no Students at risk access
      id: 'fee-dropout-risk',
      title: 'Fee-driven dropout risk',
      pillar: P.fees,
      subtitle: 'At-risk students who also owe fees, and those whose main reason is fee dues (read-only)',
      defaultSpan: 1,
      get: (s) => {
        const r = atRiskSummary(s);
        const dues = riskRowsNow()
          .filter((x) => isOpen(x) && inScope(x, s as RiskScope) && x.feeDue > 0)
          .sort((a, b) => b.feeDue - a.feeDue || b.feeOverdueDays - a.feeOverdueDays);
        const led = r.byDriver['Fee dues'] ?? 0;
        const over90 = dues.filter((x) => x.feeOverdueDays > 90).length;
        return {
          sub: `${dues.length} at-risk students with dues · ${led} fee-led`,
          summary: `${dues.length} students flagged at risk in ${scopeLabel(s)} also have fees overdue; for ${led} of them fee dues are the main reason, and ${over90} are over 90 days.`,
          table: { columns: ['Student', 'Overdue (₹)', 'Days', 'Risk'], rows: dues.slice(0, 8).map((x) => [x.name, n(x.feeDue), x.feeOverdueDays, x.tier]), rowTo: dues.slice(0, 8).map(() => R.feeRisk) },
          visual: { kind: 'hbars', items: [{ label: 'At-risk with dues', value: dues.length, display: String(dues.length), tone: 'warning', to: R.feeRisk }, { label: 'Fee-led risk', value: led, display: String(led), tone: 'danger', to: R.feeRisk }, { label: 'Over 90 days', value: over90, display: String(over90), tone: 'danger', to: R.feeRisk }] },
          to: R.feeRisk,
          source: 'KAI early warning · fee module',
          updated: UPDATED,
        };
      },
    },
  ];
}

/* ── Metrics for AI reports and Ask ── */
const DIMENSIONS: Dimension[] = [
  { id: 'campus', label: 'Campus', words: ['campus', 'campuses', 'location'] },
  { id: 'institution', label: 'Institution', words: ['institution', 'institutions'] },
  { id: 'scheme', label: 'Scheme', words: ['scheme', 'schemes', 'type of aid'] },
  { id: 'head', label: 'Budget head', words: ['budget head', 'heads', 'head'] },
  { id: 'band', label: 'Ageing band', words: ['band', 'bands', 'age', 'ageing', 'aging', 'days'] },
  { id: 'stage', label: 'Stage', words: ['stage', 'status'] },
  { id: 'source', label: 'Payment source', words: ['source', 'gateway', 'channel'] },
  { id: 'kind', label: 'Alert kind', words: ['kind', 'type'] },
];
const CUR = ['AY 2026-27'];
const dimLabel = (id: string) => DIMENSIONS.find((d) => d.id === id)!.label;
const byCampus = (s: string, f: (c: string) => any) => campusesOf(s).map((c) => ({ label: campusName(c), ...f(c) }));

const METRICS: MetricDef[] = [
  {
    id: 'fees',
    label: 'Fee collection',
    pillar: P.fees,
    words: ['fee collection', 'collections', 'collection', 'fees', 'fee', 'dues', 'overdue'],
    dimensions: ['campus', 'institution'],
    defaultDimension: 'campus',
    periods: CUR,
    defaultVisual: 'progress',
    compute: ({ scope, dimension }) => {
      const a = agg(scope);
      const f = (x: any) => ({ value: x.collRate, pct: x.collRate, display: `${pct(x.collRate)} · ${cr(x.overdue)} overdue`, light: light(x.collRate, 92, 88), to: R.fees });
      const rows = dimension === 'institution' ? instsOf(scope).map((i) => ({ label: instName(i), ...f(agg(i)) })) : byCampus(scope, (c) => f(agg(c)));
      return { headline: pct(a.collRate), headlineSub: `${cr(a.collected)} of ${cr(a.due)} fallen due · ${cr(a.overdue)} overdue`, rows, columns: [dimLabel(dimension), 'Collected · overdue'], to: R.fees, source: 'Ken42 fee module', updated: UPDATED };
    },
  },
  {
    id: 'ageing',
    label: 'Overdue fees by age',
    pillar: P.fees,
    words: ['ageing band', 'ageing', 'aging', 'overdue by age', 'over 90', '90 days'],
    dimensions: ['band'],
    defaultDimension: 'band',
    periods: CUR,
    defaultVisual: 'bar',
    compute: () => {
      const due = AGEING.filter((a) => a.band !== 'Not yet due');
      return { headline: cr(sum(due, (a) => a.amount)), headlineSub: `${cr(OVER90_CR)} over 90 days · ${n(OVER90_STUDENTS)} students · group figure`, rows: due.map((a) => ({ label: a.band, value: a.amount, display: `₹${a.amount.toFixed(2)} Cr · ${a.students} students`, to: R.feeRisk })), columns: ['Days past due', 'Amount · students'], to: R.feeRisk, source: 'Ken42 fee module · ageing', updated: UPDATED };
    },
  },
  {
    id: 'scholarship',
    label: 'Scholarship utilisation',
    pillar: P.aid,
    words: ['scholarship', 'financial aid', 'aid', 'bursar', 'concession', 'fee waiver'],
    dimensions: ['campus', 'scheme', 'institution'],
    defaultDimension: 'campus',
    periods: SCHOLARSHIP_PERIODS,
    defaultVisual: 'bar',
    compute: ({ scope, dimension, period }) => {
      const t = scholarships(scope, period);
      if (!t.rows.length) return null;
      const groups = new Map<string, { a: number; d: number; r: number }>();
      t.rows.forEach((r) => {
        const k = dimension === 'scheme' ? r.scheme : dimension === 'institution' ? instName(r.campus.startsWith('ku') ? 'ku' : r.campus) : campusName(r.campus);
        const g = groups.get(k) ?? { a: 0, d: 0, r: 0 };
        groups.set(k, { a: g.a + r.allocated, d: g.d + r.disbursed, r: g.r + r.recipients });
      });
      return {
        headline: `${cr(t.disbursed)} disbursed`,
        headlineSub: `${t.util.toFixed(0)}% of ${cr(t.allocated)} allocated · ${n(t.recipients)} recipients · ${period}`,
        rows: [...groups.entries()].map(([label, g]) => ({ label, value: (g.d / g.a) * 100, pct: (g.d / g.a) * 100, display: `${((g.d / g.a) * 100).toFixed(0)}% · ₹${g.d.toFixed(2)} of ₹${g.a.toFixed(2)} Cr`, light: light((g.d / g.a) * 100, 75, 60), note: `${g.r} recipients`, to: R.schemes })),
        columns: [dimLabel(dimension), 'Utilisation · disbursed of allocated'],
        to: R.schemes,
        source: SCHOLARSHIP_SOURCE,
        updated: UPDATED,
      };
    },
  },
  {
    id: 'budget',
    label: 'Budget utilisation',
    pillar: P.budget,
    words: ['budget', 'spend', 'spent', 'expenditure'],
    dimensions: ['campus', 'head'],
    defaultDimension: 'campus',
    periods: CUR,
    defaultVisual: 'progress',
    compute: ({ scope, dimension }) => {
      const a = agg(scope);
      const rows =
        dimension === 'head'
          ? HEADS.map((h) => ({ label: h.head, value: (h.spent / h.budget) * 100, pct: (h.spent / h.budget) * 100, display: `₹${h.spent} of ₹${h.budget} Cr`, light: h.forecast > h.budget ? ('amber' as const) : ('green' as const), note: `Forecast ₹${h.forecast} Cr`, to: R.actuals }))
          : byCampus(scope, (c) => ({ value: agg(c).budgetUse, pct: agg(c).budgetUse, display: `${cr(agg(c).spent)} of ${cr(agg(c).budget)}`, light: agg(c).forecast > agg(c).budget ? 'amber' : 'green', note: `Forecast ${cr(agg(c).forecast)}`, to: R.actuals }));
      return { headline: `${a.budgetUse.toFixed(0)}% used`, headlineSub: `${cr(a.spent)} of ${cr(a.budget)}${dimension === 'head' ? ' · heads are group-wide' : ''}`, rows, columns: [dimLabel(dimension), 'Spent of budget'], to: R.actuals, source: 'Budgeting · finance ledger', updated: UPDATED };
    },
  },
  {
    id: 'refunds',
    label: 'Refunds',
    pillar: P.aid,
    words: ['refund', 'refunds'],
    dimensions: ['stage'],
    defaultDimension: 'stage',
    periods: CUR,
    defaultVisual: 'bar',
    compute: () => ({ headline: `${n(sum(REFUNDS.filter((r) => r.status !== 'Paid this term'), (r) => r.count))} open`, headlineSub: `${cr(sum(REFUNDS.filter((r) => r.status !== 'Paid this term'), (r) => r.amount))} waiting · group figure`, rows: REFUNDS.map((r) => ({ label: r.status, value: r.count, display: `${r.count} · ₹${r.amount.toFixed(2)} Cr`, to: R.schemes })), columns: ['Stage', 'Refunds · amount'], to: R.schemes, source: 'Ken42 fee module · refunds', updated: UPDATED }),
  },
  {
    id: 'reconciliation',
    label: 'Unreconciled payments',
    pillar: P.fees,
    words: ['unreconciled', 'reconciliation', 'reconcile', 'unmatched', 'payment gateway'],
    dimensions: ['source'],
    defaultDimension: 'source',
    periods: CUR,
    defaultVisual: 'bar',
    compute: () => ({ headline: cr(sum(RECON, (r) => r.amount)), headlineSub: `${n(sum(RECON, (r) => r.txns))} payments not matched · group figure`, rows: RECON.map((r) => ({ label: r.source, value: r.amount, display: `${r.txns} payments · ₹${r.amount.toFixed(2)} Cr`, note: `${r.older} older than 7 days`, to: R.recon })), columns: ['Source', 'Payments · amount'], to: R.recon, source: 'Payment gateways · bank statements', updated: UPDATED }),
  },
  {
    id: 'spend-alerts',
    label: 'Spend alerts',
    pillar: P.budget,
    words: ['spend alert', 'spend alerts', 'duplicate payment', 'duplicates', 'split order'],
    dimensions: ['kind'],
    defaultDimension: 'kind',
    periods: CUR,
    defaultVisual: 'bar',
    compute: () => {
      const open = openSpendAlerts();
      const kinds = [...new Set(SPEND_ALERTS.map((a) => a.kind))];
      return { headline: `${open.length} open`, headlineSub: `${cr(sum(open, (a) => a.atRisk))} may be wrong`, rows: kinds.map((k) => ({ label: k, value: SPEND_ALERTS.filter((a) => a.kind === k).length, display: `${SPEND_ALERTS.filter((a) => a.kind === k).length} alerts · ${open.filter((a) => a.kind === k).length} open`, to: R.actuals })), columns: ['Kind', 'Alerts'], to: R.actuals, source: 'KAI spend alerts · ERP payments', updated: UPDATED };
    },
  },
];

function askRules(role: AdminRole): AskRule[] {
  return [
  {
    id: 'dues',
    match: /(where|which).*(dues|overdue)|fee dues|overdue.*(highest|most|worst)/i,
    answer: ({ scope, scopeLabel: sl }) => {
      const a = agg(scope);
      const cs = campusesOf(scope);
      const worst = [...cs].sort((x, y) => agg(x).collRate - agg(y).collRate)[0];
      return {
        headline: `${cr(a.overdue)} of fees are overdue in ${sl}; ${campusName(worst)} collects the least`,
        body: `${campusName(worst)} has collected ${pct(agg(worst).collRate)} of what has fallen due. Across the group ${cr(OVER90_CR)} is more than 90 days late, owed by ${n(OVER90_STUDENTS)} students, and ${cr(sum(RECON, (r) => r.amount))} of payments are not yet matched to a student, so they still show as overdue.`,
        table: { title: 'Fee dues by campus', columns: ['Campus', 'Collected %', 'Overdue', 'Fallen due'], rows: cs.map((c) => [campusName(c), pct(agg(c).collRate), cr(agg(c).overdue), cr(agg(c).due)]), rowTo: cs.map(() => R.fees) },
        sources: ['Ken42 fee module', 'Payment gateways · bank statements'],
        period: 'FY 2026-27 to date',
        followUps: ['Overdue fees by ageing band', 'Unreconciled payments by source', 'Scholarship utilisation by scheme'],
        investigate: { label: 'Investigate', to: R.feeRisk },
        pin: { prompt: 'Fee collection by campus', title: 'Fee collection by campus', metric: 'fees', dimension: 'campus', period: 'AY 2026-27', scope: 'selected', visual: 'progress' },
        context: { metric: 'fees', dimension: 'campus' },
      };
    },
  },
  {
    id: 'proposals',
    match: /proposal|consolidat|2027-28 budget|next year.?s budget/i,
    answer: () => {
      const p = budgetPlan(role, budgetDeptsOf(() => true));
      return {
        headline: `${p.needsMe.length} department proposals wait for Finance; ${cr(p.proposed)} proposed against ${cr(p.approved26)} this year`,
        body: `Proposals move HOD → Dean → Finance → Vice-Chancellor. ${p.rows.filter((r) => r.status === 'Approved').length} are approved and ${p.rows.filter((r) => r.status === 'With VC').length} are with the Vice-Chancellor. The largest growth is ${[...p.rows].sort((a, b) => b.growth - a.growth)[0].d.name} (+${[...p.rows].sort((a, b) => b.growth - a.growth)[0].growth.toFixed(1)}%).`,
        table: { title: 'Proposals by department', columns: ['Department', 'Status', 'Proposed', 'Growth'], rows: p.rows.map((r) => [r.d.name, r.status, cr(r.proposed), `${r.growth.toFixed(1)}%`]), rowTo: p.rows.map(() => R.planning) },
        sources: ['Budgeting · 2027-28 proposals'],
        period: 'FY 2027-28 planning',
        followUps: ['Budget utilisation by head', 'Spend alerts by kind', 'Fee collection by institution'],
        investigate: { label: 'Open Budget Planning', to: R.planning },
        context: { metric: 'budget' },
      };
    },
  },
  ];
}

export function financeToday(role: AdminRole, extra: Partial<TodayConfig> = {}): TodayConfig {
  return {
    userId: role.key,
    firstName: firstNameOf(role),
    dateLine: dateLineOf(role),
    scopes: VC_SCOPES,
    defaultScope: 'group',
    kpis: [...kpis(role), helpdeskKpi(role, P.service)].filter((k): k is KpiDef => !!k),
    defaultKpis: ['fee-collection', 'overdue', 'budget-use', 'budget-proposals', 'spend-alerts', 'unreconciled', 'refunds', 'scholarship', 'surplus', 'fee-risk'],
    reports: reports(role),
    defaultReports: ['decisions', 'fee-collection', 'ageing', 'budget-utilization', 'budget-proposals', 'spend-alerts', 'scholarships', 'refunds-recon', 'fee-dropout-risk', 'my-indicators', 'helpdesk'],
    pillars: [P.fees, P.budget, P.aid, P.people, P.service],
    metrics: METRICS,
    dimensions: DIMENSIONS,
    vague: [
      { words: ['utilisation', 'usage'], question: 'Which utilisation do you mean?', metrics: ['scholarship', 'budget'] },
      { words: ['performance', 'how are we doing', 'kpi', 'overview', 'health', 'money', 'cash', 'finance'], question: 'Which measure should the report show?', metrics: ['fees', 'ageing', 'budget', 'reconciliation'] },
    ],
    unavailable: [
      { words: ['alumni', 'donation', 'donations', 'endowment'], label: 'alumni giving' },
      { words: ['investment', 'treasury', 'bank balance', 'cash flow statement'], label: 'treasury or bank balance' },
      { words: ['tax', 'gst', 'tds'], label: 'tax filing' },
      { words: ['vendor rating', 'supplier rating'], label: 'vendor rating' },
      { words: ['canteen', 'mess', 'food'], label: 'canteen' },
    ],
    chips: [
      { kind: 'add', label: 'Overdue fees by age', prompt: 'Overdue fees by ageing band' },
      { kind: 'add', label: 'Scholarship utilisation by scheme', prompt: 'Scholarship utilisation by scheme' },
      { kind: 'add', label: 'Budget utilisation by head', prompt: 'Budget utilisation by head' },
      { kind: 'ask', label: 'Where are fee dues highest?', prompt: 'Where are fee dues highest?' },
    ],
    brief: briefOf(role, {
      priorities: () => {
        const p = budgetPlan(role, budgetDeptsOf(() => true));
        return [{ id: 'fp-budget', title: 'Consolidate 2027-28 proposals', pill: `${p.needsMe.length} with you`, sub: `${cr(p.proposed)} proposed across ${p.rows.length} departments`, tone: p.needsMe.length ? 'warning' : 'success', to: R.planning, action: { label: 'Open Budget Planning', to: R.planning } }];
      },
      upcoming: () => [
        { id: 'u-q4', title: 'Collection target date', sub: `${targetsNow().collection.value}% of dues by 31 March`, due: '2027-03-31', to: R.fees },
        { id: 'u-plan', title: '2027-28 proposals due from HODs', sub: 'Budget Planning', due: '2027-01-15', to: R.planning },
        { id: 'u-dean', title: 'Dean’s review of proposals', sub: 'Then to Finance', due: '2027-01-22', to: R.planning },
      ],
      waiting: () => openSpendAlerts().slice(0, 3).map((a) => ({ id: `sa-${a.id}`, title: a.title, sub: `${a.kind} · KAI spend alert`, to: R.actuals, action: { label: 'Check', to: R.actuals } })),
    }),
    askRules: askRules(role),
    askSuggestions: ['Where are fee dues highest?', 'Which department proposals wait for Finance?', 'Scholarship utilisation by scheme'],
    // The role's own wording (not the Vice-Chancellor's "University Pulse" / "leadership brief")
    labels: { pulse: 'Finance pulse', brief: 'Your brief', reports: 'Finance reports', board: 'Today' },
    search: () => [],
    ...adminHooks(role),
    ...extra,
  };
}
