import { CAMPUS, INST, INSTX } from '@/data/admin/group.sample';
import { budgetNow } from '@/screens/admin/intel/budget/budgetStore';

/**
 * Income, spending and operating surplus by institution, from ONE place: income is the Finance Head's forecast
 * (Budgeting), spending is Budgeting's forecast, and the rest (capital, shared services, depreciation, finance cost) is the
 * finance ledger. The Chairman's cockpit reads the same figures. ₹ Cr, SAMPLE.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
const X = INSTX as any;
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

export const INSTITUTION_IDS: string[] = (INST as any[]).map((i) => i.id);
export const instName = (id: string): string => (INST as any[]).find((i) => i.id === id)?.name ?? id;

export function incomeOf(instId: string): { budget: number; forecast: number; who?: string; at?: number } {
  const e = budgetNow().income?.[instId];
  const f = X[instId].fin;
  return { budget: f.revBudget, forecast: e?.value ?? f.revForecast, who: e?.who, at: e?.at };
}

export function financeOf(instId: string) {
  const f = X[instId].fin;
  const cs = (CAMPUS as any[]).filter((c) => c.inst === instId);
  const spendBudget = sum(cs.map((c) => c.budget.budget));
  const spendForecast = sum(cs.map((c) => c.budget.forecast));
  const below = f.shared + f.depreciation + f.finance;
  const inc = incomeOf(instId);
  const surplusBudget = inc.budget - (spendBudget - f.capexBudget) - below;
  const surplusForecast = inc.forecast - (spendForecast - f.capexForecast) - below;
  return { income: inc, spendBudget, spendForecast, below, surplusBudget, surplusForecast, surplusVar: surplusForecast - surplusBudget, margin: (surplusForecast / inc.forecast) * 100 };
}
