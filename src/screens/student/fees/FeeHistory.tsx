import { useMemo, useState } from 'react';
import { raiseBus } from '@/layout/raiseBus';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { Card, CardHeader, StatStrip } from '@/components/composites';
import { InfoTip, SelectField } from '@/components/controls';
import { allPayments, byAcademicYear, feeDocuments, inr, type FeePaymentRow } from '@/data/student/fees.sample';
import s from './feeHistory.module.css';

/**
 * S19.4 Fee Payment · Payment history (Figma 205:19381). Totals, all payments with term / method / status
 * filters and receipts, by academic year, documents, "Something looks wrong?", and a KAI fee-certificate offer.
 * `paidNow` adds today's payment (made in this session) to the top.
 */
export function FeeHistory({
  paidNow,
  onToast,
  onAsk,
}: {
  paidNow?: { amount: number; method: string } | null;
  onToast: (msg: string) => void;
  onAsk: (q: string) => void;
}) {
  const [term, setTerm] = useState('all');
  const [method, setMethod] = useState('all');
  const [status, setStatus] = useState('all');

  const rows: FeePaymentRow[] = useMemo(
    () => [
      ...(paidNow
        ? [{ date: '2 Dec 2026', time: '10:52', term: 'Autumn 2026', title: 'Autumn 2026 · balance', sub: 'Paid today', method: paidNow.method as FeePaymentRow['method'], amount: paidNow.amount, status: 'Paid' as const, receipt: 'KEN-FEE-88213' }]
        : []),
      ...allPayments,
    ],
    [paidNow],
  );
  const terms = [...new Set(rows.map((r) => r.term))];
  const shown = rows.filter((r) => (term === 'all' || r.term === term) && (method === 'all' || r.method === method) && (status === 'all' || r.status === status));
  const paid = rows.filter((r) => r.status === 'Paid');
  const total = paid.reduce((n, r) => n + r.amount, 0);

  const exportCsv = () => {
    const csv = ['Date,Time,Term,Item,Method,Amount,Status,Receipt', ...shown.map((r) => [r.date, r.time, r.term, r.title, r.method, r.amount, r.status, r.receipt ?? ''].join(','))].join('\n');
    try {
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'vedhra-fee-payments.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      /* preview sandboxes may block downloads */
    }
    onToast(`Exported ${shown.length} payments as CSV`);
  };

  return (
    <>
      <StatStrip
        label="Payment history"
        variant="compact"
        stats={[
          { label: 'Total paid', value: inr(total), meta: 'since joining · 5 terms' },
          { label: 'Payments', value: paid.length, meta: 'plus 1 failed attempt, no money taken' },
          { label: 'Financial aid', value: '₹48,000', meta: 'received over 4 terms', tone: 'success' },
          { label: 'Receipts', value: `${paid.length} ready`, meta: 'download any time' },
        ]}
      />
      <div className={s.columns}>
        <div className={s.left}>
          <Card aria-labelledby="fh-all">
            <CardHeader id="fh-all" title="All payments" />
            <div className={s.filters}>
              <SelectField label="Term" size="sm" value={term} onChange={setTerm} options={[{ value: 'all', label: 'All terms' }, ...terms.map((t) => ({ value: t, label: t }))]} active={term !== 'all'} />
              <SelectField
                label="Method"
                size="sm"
                value={method}
                onChange={setMethod}
                options={[{ value: 'all', label: 'All methods' }, { value: 'UPI', label: 'UPI' }, { value: 'Net banking', label: 'Net banking' }, { value: 'Card', label: 'Card' }]}
                active={method !== 'all'}
              />
              <SelectField
                label="Status"
                size="sm"
                value={status}
                onChange={setStatus}
                options={[{ value: 'all', label: 'All statuses' }, { value: 'Paid', label: 'Paid' }, { value: 'Failed', label: 'Failed' }]}
                active={status !== 'all'}
              />
              <span className={s.grow} />
              <Button size="sm" icon="download" onClick={exportCsv}>
                Export CSV
              </Button>
            </div>
            <table className={s.table}>
              <thead>
                <tr className="caption-overline text-tertiary">
                  <th>Date</th>
                  <th>Term and item</th>
                  <th>Method</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>
                    <span className="visually-hidden">Receipt</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {shown.map((r) => (
                  <tr key={r.date + r.time}>
                    <td>
                      <span className="body-sm text-primary">{r.date}</span>
                      <span className="body-xs text-tertiary">{r.time}</span>
                    </td>
                    <td>
                      <span className="label-md text-primary">{r.title}</span>
                      {r.sub && <span className="body-xs text-tertiary">{r.sub}</span>}
                    </td>
                    <td className="body-sm text-primary">{r.method}</td>
                    <td className="body-sm text-primary tabular">{inr(r.amount)}</td>
                    <td>
                      <Badge tone={r.status === 'Paid' ? 'success' : 'danger'}>{r.status}</Badge>
                    </td>
                    <td>
                      {r.receipt && (
                        <button type="button" className={`label-sm text-link ${s.link}`} onClick={() => onToast(`Receipt ${r.receipt} downloaded`)}>
                          <Icon name="download" size={14} />
                          Receipt
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {shown.length === 0 && (
                  <tr>
                    <td colSpan={6} className="body-sm text-secondary">
                      No payments match these filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </Card>
          <div className={s.kaiNote}>
            <Icon name="sparkles" size={14} />
            <p className="body-sm text-primary">
              Need a fee certificate? <InfoTip>For a scholarship, loan or visa. KAI prepares it from these receipts for the Finance office to sign.</InfoTip>
            </p>
            <button type="button" className={`label-sm text-link ${s.link}`} onClick={() => onAsk('Prepare a fee certificate from my receipts for the Finance office to sign')}>
              Prepare certificate
            </button>
          </div>
        </div>

        <div className={s.right}>
          <Card aria-labelledby="fh-year">
            <CardHeader id="fh-year" title="By academic year" />
            {byAcademicYear.map((y) => (
              <div key={y.year} className={s.yearRow}>
                <span className="body-sm text-secondary">{y.year}</span>
                <span className="label-md text-primary tabular">{y.amount}</span>
              </div>
            ))}
          </Card>
          <Card aria-labelledby="fh-docs">
            <CardHeader id="fh-docs" title="Documents" />
            {feeDocuments.map((d) => (
              <div key={d.title} className={s.docRow}>
                <Icon name="file" size={16} />
                <span className={s.grow}>
                  <span className="label-md text-primary">{d.title}</span>
                  <span className="body-xs text-tertiary">{d.meta}</span>
                </span>
                <button type="button" className={s.iconBtn} aria-label={`Download ${d.title}`} onClick={() => onToast(`${d.title} downloaded`)}>
                  <Icon name="download" size={16} />
                </button>
              </div>
            ))}
          </Card>
          <Card aria-labelledby="fh-wrong">
            <CardHeader id="fh-wrong" title={<>Something looks wrong? <InfoTip>If a payment left your bank but isn’t here, it usually appears within 2 working days. After that, raise it with KAI and attach the bank reference.</InfoTip></>} />
            <Button size="sm" icon="alert" onClick={() => raiseBus.open('fees')} className={s.start}>
              Report a missing payment
            </Button>
          </Card>
        </div>
      </div>
    </>
  );
}
