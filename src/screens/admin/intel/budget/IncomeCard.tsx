import { useState } from 'react';
import { Card } from '@/components/composites';
import { Button } from '@/components/Button';
import { Input, Toast } from '@/components/controls';
import { financeOf, INSTITUTION_IDS, instName } from '@/data/admin/groupFinance';
import { useAdminRole } from '@/screens/admin/adminRole';
import { timeOf } from '@/screens/admin/targets/targetStore';
import { setIncome, useBudget } from './budgetStore';
import t from '@/components/table.module.css';
import s from '../intel.module.css';

const cr = (v: number) => `₹${v.toFixed(2)} Cr`;
const sgn = (v: number) => `${v >= 0 ? '+' : '−'}₹${Math.abs(v).toFixed(2)} Cr`;

/**
 * Income and operating surplus by institution (2026-27). The Finance Head keeps the income forecast here; the surplus is
 * income less Budgeting's operating spend and the ledger's shared services, depreciation and finance cost. This is the
 * figure the Chairman's cockpit shows as "Operating surplus against budget". Finance edits; VC and Chairman read.
 */
export function IncomeCard() {
  useBudget();
  const role = useAdminRole();
  const canEdit = role.key === 'finance';
  const [edit, setEdit] = useState<Record<string, string>>({});
  const [toast, setToast] = useState<string | null>(null);
  const rows = INSTITUTION_IDS.map((id) => ({ id, ...financeOf(id) }));
  const tot = (f: (r: (typeof rows)[number]) => number) => rows.reduce((a, r) => a + f(r), 0);
  const last = rows.map((r) => r.income).filter((i) => i.at).sort((a, b) => (b.at ?? 0) - (a.at ?? 0))[0];

  return (
    <Card>
      <div className={s.cardHead}>
        <div>
          <h2 className="heading-sm">Income and operating surplus · 2026-27</h2>
          <p className="body-sm text-secondary">
            {canEdit ? 'Keep the income forecast up to date: the surplus, and the Chairman’s cockpit, follow it.' : 'Income forecast from the Finance Head; surplus = income − operating spend (Budgeting) − shared services, depreciation and finance cost.'}
            {last?.who ? ` Last updated by ${last.who.split(',')[0]} ${timeOf(last.at!)}.` : ''}
          </p>
        </div>
      </div>
      <table className={`${t.table} ${t.dense}`} aria-label="Income and surplus by institution">
        <thead>
          <tr>
            <th>Institution</th>
            <th className={t.num}>Income budget</th>
            <th className={t.num}>Income forecast</th>
            <th className={t.num}>Operating spend forecast</th>
            <th className={t.num}>Surplus forecast</th>
            <th className={t.num}>vs budget</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td>{instName(r.id)}</td>
              <td className={t.num}>{cr(r.income.budget)}</td>
              <td className={t.num}>
                {canEdit ? (
                  <Input
                    type="number"
                    step="0.1"
                    width={96}
                    aria-label={`Income forecast, ${instName(r.id)}`}
                    value={edit[r.id] ?? r.income.forecast.toFixed(2)}
                    onChange={(e) => setEdit({ ...edit, [r.id]: e.target.value })}
                  />
                ) : (
                  cr(r.income.forecast)
                )}
              </td>
              <td className={t.num}>{cr(r.spendForecast)}</td>
              <td className={t.num}>{cr(r.surplusForecast)}</td>
              <td className={`${t.num} ${r.surplusVar >= 0 ? 'text-success' : 'text-danger'}`}>{sgn(r.surplusVar)}</td>
            </tr>
          ))}
          <tr>
            <td className="label-md">Ken42 Group</td>
            <td className={t.num}>{cr(tot((r) => r.income.budget))}</td>
            <td className={t.num}>{cr(tot((r) => r.income.forecast))}</td>
            <td className={t.num}>{cr(tot((r) => r.spendForecast))}</td>
            <td className={t.num}>{cr(tot((r) => r.surplusForecast))}</td>
            <td className={`${t.num} ${tot((r) => r.surplusVar) >= 0 ? 'text-success' : 'text-danger'}`}>{sgn(tot((r) => r.surplusVar))}</td>
          </tr>
        </tbody>
      </table>
      {canEdit && Object.keys(edit).length > 0 && (
        <div className={s.cardFootRow}>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              const who = `${role.name}, Finance Head`;
              Object.entries(edit).forEach(([id, v]) => Number(v) > 0 && setIncome(id, { value: Number(v), who, at: Date.now() }));
              setEdit({});
              setToast('Income forecast saved. The surplus and the Chairman’s cockpit now use it.');
            }}
          >
            Save income forecast
          </Button>
          <Button size="sm" onClick={() => setEdit({})}>
            Cancel
          </Button>
        </div>
      )}
      {toast && <Toast message={toast} tone="success" onClose={() => setToast(null)} />}
    </Card>
  );
}
