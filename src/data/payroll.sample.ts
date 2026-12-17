/**
 * SAMPLE DATA for F10 Payroll (Figma 88:6512). Not real records.
 * Payroll is not in the faculty HTML prototype: designed from the system with sample data.
 * All amounts are whole rupees.
 */

export type PayLine = { label: string; amount: number };

export type Payslip = {
  /** yyyy-mm */
  id: string;
  /** "November 2026" */
  label: string;
  /** "Nov" */
  short: string;
  /** "November" */
  monthName: string;
  /** "credited 30 Nov" */
  credited: string;
  earnings: PayLine[];
  deductions: PayLine[];
};

export const employee = {
  name: 'Mallika K',
  id: 'EMP-PSY-0412',
  role: 'Asst. Professor',
  department: 'Psychology',
};

const BASE_EARNINGS: PayLine[] = [
  { label: 'Basic pay', amount: 72000 },
  { label: 'Dearness allowance', amount: 21600 },
  { label: 'House rent allowance', amount: 28800 },
  { label: 'Transport allowance', amount: 3600 },
  { label: 'Research allowance', amount: 12000 },
];

/** Income tax (TDS) is the only deduction that changes month to month. */
const deductions = (tds: number): PayLine[] => [
  { label: 'Provident fund', amount: 8640 },
  { label: 'Professional tax', amount: 200 },
  { label: 'Income tax (TDS)', amount: tds },
  { label: 'Group insurance', amount: 800 },
];

const slip = (id: string, monthName: string, credited: string, tds: number, extra: PayLine[] = []): Payslip => ({
  id,
  label: `${monthName} 2026`,
  short: monthName.slice(0, 3),
  monthName,
  credited: `credited ${credited}`,
  earnings: [...BASE_EARNINGS, ...extra],
  deductions: deductions(tds),
});

/** April to November 2026 (FY 2026-27 so far). Oldest first. */
export const payslips: Payslip[] = [
  slip('2026-04', 'April', '30 Apr', 11500),
  slip('2026-05', 'May', '29 May', 11500),
  slip('2026-06', 'June', '30 Jun', 14160),
  slip('2026-07', 'July', '31 Jul', 14160),
  slip('2026-08', 'August', '31 Aug', 14160),
  slip('2026-09', 'September', '30 Sep', 14160, [{ label: 'DA arrears', amount: 2600 }]),
  slip('2026-10', 'October', '30 Oct', 14160),
  slip('2026-11', 'November', '30 Nov', 15900),
];

export const taxRegime = { value: 'New', meta: 'FY 2026-27' };

/** TDS per month from December to March if nothing changes, and if the home-loan proof is accepted. */
export const taxOutlook = {
  monthlyNow: 15900,
  monthlyWithProof: 14160,
  /** Extra tax already deducted in November, refunded in December once the proof is accepted */
  refundWithProof: 1740,
  monthsLeftAfterNov: 4,
};

/** KAI pay-change explainers, keyed by payslip id. Every one names its source. */
export type PayExplainer = { title: string; body: string; source: string; needsProof?: boolean };

export const payExplainers: Record<string, PayExplainer> = {
  '2026-06': {
    title: 'Your June pay is ₹2,660 lower than May',
    body: 'Tax deducted rose from ₹11,500 to ₹14,160 once your investment declarations for the year were processed in June. Nothing else on the payslip changed.',
    source: 'from your payslips and tax declarations',
  },
  '2026-09': {
    title: 'Your September pay is ₹2,600 higher than August',
    body: 'September includes ₹2,600 of dearness allowance arrears for July and August, after the DA revision. It is a one-time payment.',
    source: 'from your payslips and the DA revision circular',
  },
  '2026-10': {
    title: 'Your October pay is ₹2,600 lower than September',
    body: 'September’s ₹2,600 DA arrears were a one-time payment. October is back to your regular pay.',
    source: 'from your payslips',
  },
  '2026-11': {
    title: 'Your November pay is ₹1,740 lower than October',
    body: 'Home-loan interest proof was missing on 15 Nov. Upload it by 15 Dec to get the difference back.',
    source: 'from your payslips and tax declarations',
    needsProof: true,
  },
};

export const regimeNote = {
  text: 'The old regime would save about ₹9,800 this year. You can switch when you file your return.',
  source: 'tax regime note · not financial advice',
};

export type Declaration = { id: string; label: string; amount: number; status: 'accepted' | 'missing' };

export const declarations: Declaration[] = [
  { id: '80c', label: 'Section 80C · PF, PPF and life insurance', amount: 150000, status: 'accepted' },
  { id: 'hra', label: 'House rent receipts', amount: 216000, status: 'accepted' },
  { id: 'homeloan', label: 'Home-loan interest · Section 24(b)', amount: 186000, status: 'missing' },
];

export type ClaimStatus = 'review' | 'paid';
export type Reimbursement = { id: string; title: string; amount: number; when: string; status: ClaimStatus };

export const reimbursements: Reimbursement[] = [
  { id: 'r1', title: 'Conference travel · IIT Bombay', amount: 18450, when: 'submitted 12 Nov', status: 'review' },
  { id: 'r2', title: 'Books and journals', amount: 3200, when: 'paid 31 Oct', status: 'paid' },
];

export const claimCategories = ['Conference travel', 'Books and journals', 'Research materials', 'Internet and phone'] as const;

export type PayDocument = { id: 'form16' | 'certificate' | 'payslips'; title: string; meta: string };

export const documents: PayDocument[] = [
  { id: 'form16', title: 'Form 16 · FY 2025-26', meta: 'PDF · issued 15 Jun' },
  { id: 'certificate', title: 'Salary certificate', meta: 'Generated on request' },
  { id: 'payslips', title: 'Payslips · April to November', meta: '8 PDFs' },
];

export const payrollPrompts = ['Why is my November pay lower?', 'Which tax regime suits me?', 'How much tax is left for this year?'];

/** F10.1 Upload proof dialog (Figma 101:14902): what KAI "reads" from the lender's certificate. Sample value. */
export const proofCertificate = {
  /** Home-loan interest for FY 2026-27 as printed on the sample certificate */
  interestRead: 186400,
  /** The cap for self-occupied property interest */
  cap: 200000,
};
