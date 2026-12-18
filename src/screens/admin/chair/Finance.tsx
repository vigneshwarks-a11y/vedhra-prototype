import { useState, type ComponentType, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Card } from '@/components/composites';
import { Button } from '@/components/Button';
import { PageHeader, Tabs } from '@/components/controls';
import { KpiCards, type Kpi } from '@/components/KpiCards';
import t from '@/components/table.module.css';
import s from './cockpit.module.css';

/**
 * Financial Intelligence, compact (Garima, 17 Dec 2026: too much scroll, KPIs not blue, layout not proper). Rubina's
 * figures, laid out as the app's blue KPI cards and two tabbed cards side by side: tables on the left, charts on the right.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
type Parts = Record<string, any>;

type Row = ReactNode[];
function Table({ label, cols, rows, total }: { label: string; cols: string[]; rows: Row[]; total?: Row }) {
  return (
    <table className={`${t.table} ${t.dense}`} aria-label={label}>
      <thead>
        <tr>
          {cols.map((c, i) => (
            <th key={c || i} className={i ? t.num : undefined}>
              {c}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {[...rows, ...(total ? [total] : [])].map((r, i) => (
          <tr key={i} className={total && i === rows.length ? s.totalRow : undefined}>
            {r.map((c, j) => (
              <td key={j} className={j ? t.num : undefined}>
                {c}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function Finance({ parts: P }: { parts: Parts }) {
  const navigate = useNavigate();
  const go = P.useGo();
  const [left, setLeft] = useState<'pl' | 'income' | 'fees'>('pl');
  const [right, setRight] = useState<'surplus' | 'cash' | 'heads'>('surplus');
  const { fmt, INST, BUDGET_HEADS } = P;
  const f = P.finance('group');
  const g = P.agg('group');
  const onl = P.agg('onl');
  const onlF = P.finance('onl');
  const Bars = P.Bars as ComponentType<any>;

  const vs = (d: number) => `${fmt.crs(d)} vs budget`;
  const kpis: Kpi[] = [
    { label: 'Revenue (forecast)', icon: 'wallet', value: fmt.cr(f.revForecast), meta: vs(f.revForecast - f.revBudget), metaTone: f.revForecast >= f.revBudget ? 'success' : 'danger' },
    { label: 'Operating cost (forecast)', icon: 'chart', value: fmt.cr(f.opexForecast), meta: vs(f.opexBudget - f.opexForecast), metaTone: f.opexForecast <= f.opexBudget ? 'success' : 'danger' },
    { label: 'Operating surplus (forecast)', icon: 'bank', value: fmt.cr(f.surplusForecast), meta: `${fmt.pct(f.marginForecast)} margin · ${vs(f.surplusVar)}`, metaTone: f.surplusVar >= 0 ? 'success' : 'danger' },
    { label: 'Capital spending (forecast)', icon: 'building', value: fmt.cr(f.capexForecast), meta: vs(f.capexBudget - f.capexForecast), metaTone: f.capexForecast <= f.capexBudget ? 'success' : 'danger' },
  ];

  // Cash to 31 March: projected fee collections in, ledger run-rate out (her model)
  let cash = 38.6;
  const cf = ['Dec', 'Jan', 'Feb', 'Mar'].map((m, i) => {
    const out = (f.opexForecast + f.shared + f.finance) / 12 + (f.capexForecast - 13.9) / 4;
    cash += [11.2, 13.1, 9.3, 6.3][i] - out;
    return { label: `${m} closing`, v: cash, tone: 'brand' };
  });
  const caps = BUDGET_HEADS.filter((x: any) => x.kind === 'Capital');
  const capPct = (caps.reduce((a: number, x: any) => a + x.forecast, 0) / caps.reduce((a: number, x: any) => a + x.budget, 0)) * 100;

  return (
    <div className={`chx ${s.inner}`}>
      <div className={s.page}>
        <PageHeader
          title="Financial Intelligence"
          subtitle="Group financial position against budget, by institution — kept separate from student-fee collections. Finance ledger: Tally (illustrative records) · FY 2026-27 forecast as of 16 Dec · Forecasts are not actuals."
          actions={
            <>
              <Button variant="secondary" onClick={() => navigate('/admin/budget')}>
                Budget 2026-27 workspace
              </Button>
              <Button variant="ai" onClick={() => P.createTask('Create the budget for FY 2027–28. Assume student intake grows by 15%, faculty salaries increase by 7%, and we introduce two new programmes.', go)}>
                Create FY 2027–28 budget with KAI
              </Button>
            </>
          }
        />

        <KpiCards items={kpis} label="Group finance" className={s.kpis} />

        <div className={s.finCols}>
          <Card className={s.flush}>
            <div className={s.tabsHead}>
              <Tabs
                label="Statements"
                value={left}
                onChange={setLeft}
                items={[
                  { id: 'pl', label: 'Institution P&L' },
                  { id: 'income', label: 'Income statement' },
                  { id: 'fees', label: 'Student-fee collections' },
                ]}
              />
            </div>
            {left === 'pl' && (
              <Table
                label="Institution P&L, forecast FY 2026-27, ₹ Cr"
                cols={['Institution', 'Revenue', 'vs budget', 'Operating cost', 'Below the line', 'Surplus', 'Margin', 'Capital']}
                rows={INST.map((i: any) => {
                  const x = P.finance(i.id);
                  return [i.short, x.revForecast.toFixed(2), fmt.sgn(x.revForecast - x.revBudget, 2), x.opexForecast.toFixed(2), x.below.toFixed(2), x.surplusForecast.toFixed(2), fmt.pct(x.marginForecast), x.capexForecast.toFixed(2)];
                })}
                total={['Ken42 Group', f.revForecast.toFixed(2), fmt.sgn(f.revForecast - f.revBudget, 2), f.opexForecast.toFixed(2), f.below.toFixed(2), f.surplusForecast.toFixed(2), fmt.pct(f.marginForecast), f.capexForecast.toFixed(2)]}
              />
            )}
            {left === 'income' && (
              <Table
                label="Income statement FY 2026-27, ₹ Cr"
                cols={['', 'Budget', 'Forecast', 'Variance']}
                rows={[
                  ['Revenue', f.revBudget.toFixed(2), f.revForecast.toFixed(2), fmt.sgn(f.revForecast - f.revBudget, 2)],
                  ['Operating cost (excl. capital)', f.opexBudget.toFixed(2), f.opexForecast.toFixed(2), fmt.sgn(f.opexBudget - f.opexForecast, 2)],
                  ['Shared services and group levy', f.shared.toFixed(2), f.shared.toFixed(2), '0.00'],
                  ['Depreciation', f.depreciation.toFixed(2), f.depreciation.toFixed(2), '0.00'],
                  ['Finance cost', f.finance.toFixed(2), f.finance.toFixed(2), '0.00'],
                ]}
                total={['Operating surplus', f.surplusBudget.toFixed(2), f.surplusForecast.toFixed(2), fmt.sgn(f.surplusVar, 2)]}
              />
            )}
            {left === 'fees' && (
              <Table
                label="Student-fee collections from the Ken42 fee module"
                cols={['Institution', 'Collectible', 'Collected', 'Overdue', 'Not yet due', 'Collected / due']}
                rows={INST.map((i: any) => {
                  const a = P.agg(i.id);
                  return [i.short, fmt.cr(a.net), fmt.cr(a.collected), fmt.cr(a.overdue), fmt.cr(a.notDue), fmt.pct(a.collRate)];
                })}
                total={['Ken42 Group', fmt.cr(g.net), fmt.cr(g.collected), fmt.cr(g.overdue), fmt.cr(g.notDue), fmt.pct(g.collRate)]}
              />
            )}
            <p className={`body-xs text-tertiary ${s.cardFoot}`}>
              {left === 'fees' ? (
                <>
                  Billing and collection data from the Ken42 fee module, kept separate from accounting revenue ·{' '}
                  <Link to="/admin/intel/fees" className={s.link}>
                    Fee intelligence
                  </Link>
                </>
              ) : (
                'Finance ledger: Tally (illustrative records) · forecast FY 2026-27 · ₹ Cr · demonstration data.'
              )}
            </p>
          </Card>

          <Card className={s.flush}>
            <div className={s.tabsHead}>
              <Tabs
                label="Charts"
                value={right}
                onChange={setRight}
                items={[
                  { id: 'surplus', label: 'Surplus' },
                  { id: 'cash', label: 'Cash to 31 Mar' },
                  { id: 'heads', label: 'Budget heads' },
                ]}
              />
            </div>
            <div className={s.panel}>
              <div>
                <h3 className="label-md">{{ surplus: 'Surplus against budget by institution', cash: 'Cash outlook to 31 March', heads: 'Budget heads · 2026-27' }[right]}</h3>
                <p className="body-xs text-tertiary">
                  {{ surplus: 'Forecast variance · ₹ Cr', cash: 'Forecast · fee collections projected by the fee module; outflows from the ledger run-rate', heads: 'From the Budget workspace · forecast against budget' }[right]}
                </p>
              </div>
              {right === 'surplus' && (
                <>
                  <Bars data={INST.map((i: any) => ({ label: i.short, v: P.finance(i.id).surplusVar, tone: P.finance(i.id).surplusVar >= 0 ? 'success' : 'danger' }))} signed dec={2} unit=" Cr" />
                  <p className="body-sm text-secondary">{`Ken42 Online revenue is ${fmt.cr(onlF.revBudget - onlF.revForecast)} below budget: intake ${onl.intake} of ${onl.intakeTarget} and collections at ${fmt.pct(onl.collRate)} of amounts due.`}</p>
                </>
              )}
              {right === 'cash' && (
                <>
                  <Bars data={cf} dec={1} unit=" Cr" />
                  <p className="body-xs text-tertiary">Opening cash ₹38.60 Cr (illustrative). Inflows: fee collections projected by the fee module; outflows: ledger run-rate.</p>
                </>
              )}
              {right === 'heads' && (
                <>
                  <Bars data={BUDGET_HEADS.map((x: any) => ({ label: x.head, v: (x.forecast / x.budget) * 100, tone: x.forecast > x.budget ? 'danger' : 'success' }))} max={125} refLine={100} unit="%" dec={1} />
                  <p className="body-xs text-tertiary">{`Forecast as % of budget. Capital heads at ${fmt.pct(capPct, 0)} of budget. The ₹2.40 Cr reallocation awaits your decision.`}{' '}
                    <Link to="/admin/budget" className={s.link}>
                      Open Budgeting
                    </Link></p>
                </>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
