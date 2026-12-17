import { KaiTaskButton } from '@/screens/shared/kaiTask/KaiTaskButton';
import { useCallback, useMemo, useState } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { Alert, Card, KaiInsight, KaiNote, StatStrip } from '@/components/composites';
import { Dialog, Input, KaiPromptBar, PageHeader, SegmentedControl, SelectField, Toast } from '@/components/controls';
import { useKai, useKaiLauncher } from '@/layout/KaiContext';
import {
  claimCategories,
  declarations,
  documents,
  employee,
  payExplainers,
  payrollPrompts,
  payslips,
  regimeNote,
  reimbursements as initialClaims,
  taxOutlook,
  taxRegime,
  type PayLine,
  type Payslip,
  type PayDocument,
  type Reimbursement,
} from '@/data/payroll.sample';
import { SAMPLE_BANNER, downloadFile, rupees } from './PayrollFiles';
import { PayrollProofDialog } from './PayrollProofDialog';
import s from './Payroll.module.css';

const sum = (lines: PayLine[]) => lines.reduce((a, l) => a + l.amount, 0);
const gross = (p: Payslip) => sum(p.earnings);
const deducted = (p: Payslip) => sum(p.deductions);
const net = (p: Payslip) => gross(p) - deducted(p);
const tds = (p: Payslip) => p.deductions.find((d) => d.label.startsWith('Income tax'))?.amount ?? 0;

const FY_MONTHS = ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar'];
/** Chart baseline: bars start at ₹1,00,000, 8px per ₹1,000 above it (Figma 88:6802). */
const BAR_BASE = 100000;
const PX_PER_THOUSAND = 8;

const LAUNCHER = { context: 'About Payroll', suggestions: [payrollPrompts[0], payrollPrompts[1]] as [string, string] };

type ToastState = { message: string; tone?: 'success' | 'neutral'; undo?: () => void };

function payslipText(p: Payslip) {
  const rows = (lines: PayLine[]) => lines.map((l) => `  ${l.label.padEnd(26)}${rupees(l.amount).padStart(12)}`).join('\n');
  return [
    SAMPLE_BANNER,
    '',
    `Payslip · ${p.label}`,
    `${employee.name} · ${employee.id} · ${employee.role} · ${employee.department}`,
    '',
    'EARNINGS',
    rows(p.earnings),
    `  ${'Gross earnings'.padEnd(26)}${rupees(gross(p)).padStart(12)}`,
    '',
    'DEDUCTIONS',
    rows(p.deductions),
    `  ${'Total deductions'.padEnd(26)}${rupees(deducted(p)).padStart(12)}`,
    '',
    `NET PAY ${rupees(net(p))} · ${p.credited}`,
    '',
  ].join('\n');
}

/** F10 Payroll (Figma 88:6512). Stats, payslip with month switcher, 6-month chart, tax, reimbursements, documents. */
export function Payroll() {
  const { ask } = useKai();
  useKaiLauncher(LAUNCHER);

  const [monthIdx, setMonthIdx] = useState(payslips.length - 1);
  const slip = payslips[monthIdx];
  const prev = payslips[monthIdx - 1];
  const isLatest = monthIdx === payslips.length - 1;

  const [proof, setProof] = useState<string | null>(null);
  const [claims, setClaims] = useState<Reimbursement[]>(initialClaims);
  const [declOpen, setDeclOpen] = useState(false);
  const [claimOpen, setClaimOpen] = useState(false);
  const [generating, setGenerating] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const closeToast = useCallback(() => setToast(null), []);
  const [proofOpen, setProofOpen] = useState(false);

  /* ── Tax ── */
  const paidThrough = (i: number) => payslips.slice(0, i + 1).reduce((a, p) => a + tds(p), 0);
  const paidLatest = paidThrough(payslips.length - 1);
  const remainingLatest = proof
    ? taxOutlook.monthlyWithProof * taxOutlook.monthsLeftAfterNov - taxOutlook.refundWithProof
    : taxOutlook.monthlyNow * taxOutlook.monthsLeftAfterNov;
  const estimate = paidLatest + remainingLatest;
  const paid = paidThrough(monthIdx);
  const remaining = estimate - paid;
  const nextMonth = FY_MONTHS[(monthIdx + 1) % 12];

  /* ── Chart: a period ending at the selected month (3 / 6 months, or the financial year so far) ── */
  const [range, setRange] = useState<'m3' | 'm6' | 'fy'>('m6');
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const chart = useMemo(() => {
    const from = range === 'fy' ? 0 : Math.max(0, monthIdx - (range === 'm3' ? 2 : 5));
    return payslips.slice(from, monthIdx + 1).map((p) => ({ p, idx: payslips.indexOf(p) }));
  }, [monthIdx, range]);

  const explainer = payExplainers[slip.id];

  const pickMonth = (i: number) => setMonthIdx(Math.max(0, Math.min(payslips.length - 1, i)));

  const downloadPayslip = () => {
    downloadFile(`payslip-${slip.id}-SAMPLE.txt`, payslipText(slip));
    setToast({ message: `Sample payslip for ${slip.label} downloaded`, tone: 'success' });
  };

  const downloadDoc = (d: PayDocument) => {
    if (d.id === 'certificate') {
      setGenerating(d.id);
      setTimeout(() => {
        setGenerating(null);
        downloadFile(
          'salary-certificate-SAMPLE.txt',
          `${SAMPLE_BANNER}\n\nSALARY CERTIFICATE\n\nThis is to certify that ${employee.name} (${employee.id}), ${employee.role}, Department of ${employee.department}, draws a gross monthly salary of ${rupees(gross(payslips[payslips.length - 1]))}.\n\nIssued on request · 24 Nov 2026\n`,
        );
        setToast({ message: 'Sample salary certificate generated and downloaded', tone: 'success' });
      }, 1200);
      return;
    }
    if (d.id === 'form16') {
      downloadFile(
        'form16-FY2025-26-SAMPLE.txt',
        `${SAMPLE_BANNER}\n\nFORM 16 · FY 2025-26 · Part A and Part B (summary)\n${employee.name} · ${employee.id}\n\nGross salary          ₹16,20,000\nTax deducted at source ₹1,58,400\nRegime                New\n`,
      );
    } else {
      downloadFile('payslips-Apr-Nov-2026-SAMPLE.txt', payslips.map(payslipText).join('\n----------------------------------------\n\n'));
    }
    setToast({ message: `Sample ${d.title} downloaded`, tone: 'success' });
  };

  const onProofSubmitted = (fileName: string) => {
    setProof(fileName);
    setProofOpen(false);
    setToast({
      message: `Proof uploaded: ${fileName}. HR will verify it`,
      tone: 'success',
      undo: () => {
        setProof(null);
        setToast({ message: 'Upload removed' });
      },
    });
  };

  const addClaim = (c: Reimbursement) => {
    setClaims((cs) => [c, ...cs]);
    setClaimOpen(false);
    setToast({
      message: `Claim for ${rupees(c.amount)} submitted for review (local)`,
      tone: 'success',
      undo: () => {
        setClaims((cs) => cs.filter((x) => x.id !== c.id));
        setToast({ message: 'Claim withdrawn' });
      },
    });
  };

  return (
    <>
      <PageHeader
        title="Payroll"
        subtitle="Payslips, tax, reimbursements"
        actions={<>
<>
            <SelectField
              id="payroll-month"
              label="Payslip month"
              value={slip.id}
              onChange={(id) => pickMonth(payslips.findIndex((p) => p.id === id))}
              options={[...payslips].reverse().map((p) => ({ value: p.id, label: p.label }))}
            />
            <Button variant="primary" icon="download" onClick={downloadPayslip}>
              Download payslip
            </Button>
          </>
<KaiTaskButton task="pay" /></>}
      />

      <KaiPromptBar prompts={payrollPrompts} onAsk={ask} topic="Payroll" />

      <StatStrip
        variant="compact"
        metaInline
        label={`Pay summary for ${slip.label}`}
        stats={[
          { label: 'Net pay', value: rupees(net(slip)), meta: slip.credited },
          { label: 'Gross earnings', value: rupees(gross(slip)), meta: isLatest ? 'this month' : slip.monthName },
          { label: 'Deductions', value: rupees(deducted(slip)), meta: `incl. ${rupees(tds(slip))} tax` },
          { label: 'Tax regime', value: taxRegime.value, meta: taxRegime.meta },
        ]}
      />

      {explainer &&
        (explainer.needsProof && proof ? (
          <KaiInsight
            headingLevel={2}
            title="Proof received · December’s tax should come down"
            body={`${proof} is with HR for verification. Once accepted, December’s tax drops to ${rupees(taxOutlook.monthlyWithProof)} and the ${rupees(taxOutlook.refundWithProof)} deducted extra in November is refunded.`}
            source="from your tax declarations · updated just now"
            action={{ label: 'Explain my tax', onClick: () => ask(`Explain my tax for ${slip.label}`) }}
          />
        ) : (
          <KaiInsight
            headingLevel={2}
            title={explainer.title}
            body={explainer.body}
            source={explainer.source}
            action={{ label: 'Explain my tax', onClick: () => ask(`Explain my tax for ${slip.label}`) }}
            secondaryAction={explainer.needsProof ? { label: 'Upload proof', onClick: () => setProofOpen(true) } : undefined}
          />
        ))}
      <div className={s.columns}>
        <div className={s.col}>
          {/* Payslip */}
          <Card aria-labelledby="payslip-title">
            <div className={s.head}>
              <div className={s.headText}>
                <h2 id="payslip-title" className="heading-sm text-primary">
                  Payslip · {slip.label}
                </h2>
                <p className="body-xs text-secondary">
                  {employee.name} · {employee.id} · {employee.role} · {employee.department}
                </p>
              </div>
              <button
                type="button"
                className={`label-sm ${s.textButton}`}
                onClick={() => {
                  const sel = document.getElementById('payroll-month') as HTMLSelectElement | null;
                  sel?.focus();
                  try {
                    sel?.showPicker?.();
                  } catch {
                    /* showPicker needs a user gesture in some browsers; focus is enough */
                  }
                }}
              >
                Previous months
              </button>
            </div>
            <div className={s.slipGrid}>
              <SlipBox title="Earnings" lines={slip.earnings} totalLabel="Gross earnings" total={gross(slip)} />
              <SlipBox title="Deductions" lines={slip.deductions} totalLabel="Total deductions" total={deducted(slip)} />
            </div>
            <div className={s.netPay}>
              <span className="heading-sm text-primary">Net pay</span>
              <span className="numeric-md text-primary">{rupees(net(slip))}</span>
            </div>
          </Card>

          {/* Net pay trend */}
          <Card aria-labelledby="trend-title">
            <div className={s.head}>
              <div className={s.headText}>
                <h2 id="trend-title" className="heading-sm text-primary">
                  Net pay · {range === 'fy' ? `Apr to ${slip.short} 2026` : `last ${chart.length === 1 ? 'month' : `${chart.length} months`}`}
                </h2>
                <p className="body-xs text-secondary">₹ thousands · select a month for its payslip</p>
              </div>
              <SegmentedControl
                label="Chart period"
                value={range}
                onChange={setRange}
                items={[
                  { id: 'm3', label: '3 months' },
                  { id: 'm6', label: '6 months' },
                  { id: 'fy', label: 'This year' },
                ]}
              />
            </div>
            <ol className={s.bars} aria-label="Net pay by month">
              {chart.map(({ p, idx }) => {
                const v = net(p);
                const before = payslips[idx - 1];
                const down = before ? v < net(before) : false;
                const selected = idx === monthIdx;
                const diff = before ? v - net(before) : null;
                const tipId = `pay-tip-${p.id}`;
                return (
                  <li key={p.id} className={s.barItem} onMouseEnter={() => setHoverIdx(idx)} onMouseLeave={() => setHoverIdx(null)}>
                    {hoverIdx === idx && (
                      <div id={tipId} role="tooltip" className={s.tip}>
                        <p className="label-md text-primary">{p.label}</p>
                        <dl className={s.tipRows}>
                          <dt className="body-xs text-secondary">Net pay</dt>
                          <dd className="label-sm tabular text-primary">{rupees(v)}</dd>
                          <dt className="body-xs text-secondary">Gross</dt>
                          <dd className="body-xs tabular">{rupees(gross(p))}</dd>
                          <dt className="body-xs text-secondary">Deductions</dt>
                          <dd className="body-xs tabular">{rupees(deducted(p))}</dd>
                          <dt className="body-xs text-secondary">of which tax</dt>
                          <dd className="body-xs tabular">{rupees(tds(p))}</dd>
                        </dl>
                        {diff !== null && (
                          <p className={`body-xs ${diff < 0 ? 'text-warning' : diff > 0 ? 'text-success' : 'text-secondary'}`}>
                            {diff === 0 ? 'Same as' : `${diff > 0 ? 'Up' : 'Down'} ${rupees(Math.abs(diff))} from`} {before!.short}
                          </p>
                        )}
                        <p className="body-xs text-tertiary">{p.credited[0].toUpperCase() + p.credited.slice(1)}</p>
                      </div>
                    )}
                    <button
                      type="button"
                      className={`${s.bar} ${selected ? s.barSelected : ''}`}
                      aria-pressed={selected}
                      aria-label={`${p.label}: net pay ${rupees(v)}${down ? ', lower than the month before' : ''}`}
                      aria-describedby={hoverIdx === idx ? tipId : undefined}
                      onFocus={() => setHoverIdx(idx)}
                      onBlur={() => setHoverIdx(null)}
                      onClick={() => pickMonth(idx)}
                    >
                      <span className="label-sm tabular">{(v / 1000).toFixed(1)}</span>
                      <span
                        className={`${s.barFill} ${down && selected ? s.barDown : ''}`}
                        style={{ height: Math.max(4, ((v - BAR_BASE) / 1000) * PX_PER_THOUSAND) }}
                      />
                      <span className={`body-xs ${s.barMonth}`}>{p.short}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
            <p className="body-xs text-secondary">
              September includes ₹2,600 DA arrears. Bars start at ₹1,00,000.
              {prev && net(slip) < net(prev) ? ` ${slip.short} is lower than ${prev.short}.` : ''}
            </p>
          </Card>
        </div>

        <div className={s.col}>
          {/* Tax */}
          <Card aria-labelledby="tax-title" className={s.tax}>
            <div className={s.head}>
              <h2 id="tax-title" className={`heading-sm text-primary ${s.grow}`}>
                Tax this year
              </h2>
              <button type="button" className={`label-sm ${s.textButton}`} onClick={() => setDeclOpen(true)}>
                Declarations
              </button>
            </div>
            <dl className={s.kv}>
              <dt className="body-sm text-secondary">{isLatest ? 'Tax paid so far' : `Tax paid to end of ${slip.short}`}</dt>
              <dd className="label-md text-primary tabular">{rupees(paid)}</dd>
            </dl>
            <dl className={s.kv}>
              <dt className="body-sm text-secondary">Remaining ({nextMonth} to Mar)</dt>
              <dd className="label-md text-primary tabular">
                {proof && <span className="body-xs text-tertiary">if proof accepted</span>}
                {rupees(remaining)}
              </dd>
            </dl>
            <TaxBar paid={paid} total={estimate} />
            <KaiNote source={regimeNote.source}>{regimeNote.text}</KaiNote>
          </Card>

          {/* Reimbursements */}
          <Card aria-labelledby="claims-title" className={s.flatCard}>
            <div className={s.head}>
              <h2 id="claims-title" className={`heading-sm text-primary ${s.grow}`}>
                Reimbursements
              </h2>
              <button type="button" className={`label-sm ${s.textButton}`} onClick={() => setClaimOpen(true)}>
                New claim
              </button>
            </div>
            <ul className={s.list}>
              {claims.map((c) => (
                <li key={c.id} className={s.row}>
                  <div className={s.rowText}>
                    <p className="label-md text-primary">{c.title}</p>
                    <p className="body-xs text-secondary">
                      {rupees(c.amount)} · {c.when}
                    </p>
                  </div>
                  <Badge tone={c.status === 'paid' ? 'success' : 'warning'}>{c.status === 'paid' ? 'Paid' : 'In review'}</Badge>
                </li>
              ))}
            </ul>
          </Card>

          {/* Documents */}
          <Card aria-labelledby="docs-title" className={s.flatCard}>
            <h2 id="docs-title" className="heading-sm text-primary">
              Documents
            </h2>
            <ul className={s.list}>
              {documents.map((d) => {
                const busy = generating === d.id;
                return (
                  <li key={d.id} className={s.row}>
                    <span className={s.tile}>
                      <Icon name="file" size={16} />
                    </span>
                    <div className={s.rowText}>
                      <p className="label-md text-primary">{d.title}</p>
                      <p className="body-xs text-secondary" aria-live="polite">
                        {busy ? 'Generating sample certificate…' : d.meta}
                      </p>
                    </div>
                    <button
                      type="button"
                      className={s.iconAction}
                      aria-label={`Download ${d.title} (sample file)`}
                      title="Download sample file"
                      disabled={busy}
                      onClick={() => downloadDoc(d)}
                    >
                      {busy ? <span className={s.spinner} aria-hidden="true" /> : <Icon name="download" size={16} />}
                    </button>
                  </li>
                );
              })}
            </ul>
          </Card>
        </div>
      </div>

      <DeclarationsDialog
        open={declOpen}
        onClose={() => setDeclOpen(false)}
        proof={proof}
        onUpload={() => {
          setDeclOpen(false);
          setProofOpen(true);
        }}
      />
      <PayrollProofDialog open={proofOpen} onClose={() => setProofOpen(false)} onSubmit={onProofSubmitted} />
      <ClaimDialog open={claimOpen} onClose={() => setClaimOpen(false)} onSubmit={addClaim} />

      {toast && (
        <Toast
          message={toast.message}
          tone={toast.tone}
          onClose={closeToast}
          action={toast.undo ? { label: 'Undo', onClick: toast.undo } : undefined}
        />
      )}
    </>
  );
}

function SlipBox({ title, lines, totalLabel, total }: { title: string; lines: PayLine[]; totalLabel: string; total: number }) {
  return (
    <dl className={s.slipBox} aria-label={title}>
      <p className="caption-overline text-tertiary">{title}</p>
      {lines.map((l) => (
        <div key={l.label} className={s.line}>
          <dt className="body-sm text-secondary">{l.label}</dt>
          <dd className="body-sm text-primary tabular">{rupees(l.amount)}</dd>
        </div>
      ))}
      <div className={`${s.line} ${s.lineTotal}`}>
        <dt className="body-sm text-secondary">{totalLabel}</dt>
        <dd className="label-md text-primary tabular">{rupees(total)}</dd>
      </div>
    </dl>
  );
}

/** Tax paid vs. estimated for the year. status/info fill on bg/muted (Figma 88:6842); the numbers sit above it. */
function TaxBar({ paid, total }: { paid: number; total: number }) {
  const pct = Math.round((paid / total) * 100);
  return (
    <div
      role="progressbar"
      aria-label={`Tax paid: ${pct}% of the estimated ${rupees(total)} for the year`}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      className={s.taxTrack}
    >
      <div className={s.taxFill} style={{ width: `${pct}%` }} />
    </div>
  );
}

function DeclarationsDialog({ open, onClose, proof, onUpload }: { open: boolean; onClose: () => void; proof: string | null; onUpload: () => void }) {
  const missing = declarations.some((d) => d.status === 'missing') && !proof;
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Tax declarations · FY 2026-27"
      description="Proofs submitted to HR for this year’s TDS. Sample data."
      width={520}
      footer={
        <>
          <Button onClick={onClose}>Close</Button>
          {missing && (
            <Button variant="primary" icon="upload" onClick={onUpload}>
              Upload home-loan proof
            </Button>
          )}
        </>
      }
    >
      <ul className={s.list}>
        {declarations.map((d) => {
          const status =
            d.status === 'accepted'
              ? { label: 'Accepted', tone: 'success' as const }
              : proof
                ? { label: 'HR verifying', tone: 'info' as const }
                : { label: 'Proof missing', tone: 'danger' as const };
          return (
            <li key={d.id} className={s.declRow}>
              <div className={s.rowText}>
                <p className="label-md text-primary">{d.label}</p>
                <p className="body-xs text-secondary">
                  Declared {rupees(d.amount)}
                  {d.status === 'missing' && proof ? ` · ${proof}` : ''}
                  {d.status === 'missing' && !proof ? ' · proof was due 15 Nov' : ''}
                </p>
              </div>
              <Badge tone={status.tone}>{status.label}</Badge>
            </li>
          );
        })}
      </ul>
    </Dialog>
  );
}

function ClaimDialog({ open, onClose, onSubmit }: { open: boolean; onClose: () => void; onSubmit: (c: Reimbursement) => void }) {
  const [category, setCategory] = useState<string>(claimCategories[0]);
  const [detail, setDetail] = useState('');
  const [amount, setAmount] = useState('');
  const [tried, setTried] = useState(false);
  const value = Number(amount.replace(/[^\d]/g, ''));
  const errors = { detail: !detail.trim(), amount: !value };
  const invalid = errors.detail || errors.amount;

  const reset = () => {
    setCategory(claimCategories[0]);
    setDetail('');
    setAmount('');
    setTried(false);
  };
  const close = () => {
    reset();
    onClose();
  };
  const submit = () => {
    setTried(true);
    if (invalid) return;
    onSubmit({ id: `r${Date.now()}`, title: `${category} · ${detail.trim()}`, amount: value, when: 'submitted 24 Nov', status: 'review' });
    reset();
  };

  return (
    <Dialog
      open={open}
      onClose={close}
      title="New reimbursement claim"
      description="Claims go to the accounts office for review."
      width={480}
      footer={
        <>
          <Button onClick={close}>Cancel</Button>
          <Button variant="primary" onClick={submit}>
            Submit claim
          </Button>
        </>
      }
    >
      <form
        className={s.form}
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        {tried && invalid && (
          <Alert tone="danger" title="Add the missing details">
            Fill in {[errors.detail && 'what the claim is for', errors.amount && 'the amount'].filter(Boolean).join(' and ')}.
          </Alert>
        )}
        <div className={s.field}>
          <span className="label-md text-primary">
            Category
          </span>
          <SelectField label="Category" value={category} onChange={setCategory} options={claimCategories.map((c) => ({ value: c, label: c }))} />
        </div>
        <div className={s.field}>
          <span className="label-md text-primary">What is it for?</span>
          <Input
            aria-label="What is it for?"
            placeholder="For example, IIT Bombay train fare"
            value={detail}
            onChange={(e) => setDetail(e.target.value)}
            className={tried && errors.detail ? s.invalid : undefined}
          />
        </div>
        <div className={s.field}>
          <span className="label-md text-primary">Amount (₹)</span>
          <Input
            aria-label="Amount in rupees"
            inputMode="numeric"
            placeholder="0"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className={tried && errors.amount ? s.invalid : undefined}
          />
          {value > 0 && <span className="body-xs text-tertiary">{rupees(value)}</span>}
        </div>
      </form>
    </Dialog>
  );
}
