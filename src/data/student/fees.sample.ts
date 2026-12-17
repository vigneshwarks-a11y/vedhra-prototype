/** S19 Fee Payment sample data (DESIGN §13: Autumn 2026, today Wed 2 Dec 2026). */
export const inr = (n: number) => '₹' + n.toLocaleString('en-IN');

export const feeItems = [
  { name: 'Tuition fee', meta: 'B.Tech CS · Semester 6', amount: 48000, paid: 24000 },
  { name: 'Hostel and utilities', meta: 'Block C · Autumn term', amount: 18000, paid: 0 },
  { name: 'Library and student services', meta: 'Campus access and services', amount: 4200, paid: 0 },
];

export const FEES = {
  term: 'Autumn 2026',
  total: 70200,
  aid: 12000,
  net: 58200,
  paid: 24000,
  due: 34200,
  dueDate: '15 Dec 2026',
  daysLeft: 20,
  instalment: 17100,
  secondDue: '15 Jan 2027',
  email: 'arjun.r@ken.edu',
};

export const paymentHistory = [
  { title: 'Autumn 2026 · instalment 1', meta: '18 Aug 2026 · 11:42 · UPI · ₹24,000' },
  { title: 'Spring 2026 fees', meta: '12 Feb 2026 · net banking · ₹70,200' },
];

export type PayMethod = 'upi' | 'netbanking' | 'card';
export const methodLabel: Record<PayMethod, string> = { upi: 'UPI', netbanking: 'Net banking', card: 'Debit or credit card' };

/** S19.4 Payment history (205:19381): every payment since joining, newest first. */
export type FeePaymentRow = { date: string; time: string; term: string; title: string; sub?: string; method: 'UPI' | 'Net banking' | 'Card'; amount: number; status: 'Paid' | 'Failed'; receipt?: string };
export const allPayments: FeePaymentRow[] = [
  { date: '18 Aug 2026', time: '11:42', term: 'Autumn 2026', title: 'Autumn 2026 · instalment 1', sub: 'Tuition fee, part payment', method: 'UPI', amount: 24000, status: 'Paid', receipt: 'RC-2026-08814' },
  { date: '12 Feb 2026', time: '16:05', term: 'Spring 2026', title: 'Spring 2026 fees', sub: 'Tuition, hostel, library', method: 'Net banking', amount: 70200, status: 'Paid', receipt: 'RC-2026-02311' },
  { date: '12 Feb 2026', time: '15:58', term: 'Spring 2026', title: 'Spring 2026 fees', sub: 'Bank declined · no money was taken', method: 'Card', amount: 70200, status: 'Failed' },
  { date: '10 Dec 2025', time: '09:20', term: 'Autumn 2025', title: 'Autumn 2025 · instalment 2', sub: 'After ₹12,000 aid', method: 'UPI', amount: 34000, status: 'Paid', receipt: 'RC-2025-12077' },
  { date: '18 Aug 2025', time: '18:31', term: 'Autumn 2025', title: 'Autumn 2025 · instalment 1', method: 'UPI', amount: 34000, status: 'Paid', receipt: 'RC-2025-08402' },
  { date: '14 Feb 2025', time: '12:10', term: 'Spring 2025', title: 'Spring 2025 fees', sub: 'After ₹12,000 aid', method: 'Net banking', amount: 66800, status: 'Paid', receipt: 'RC-2025-02156' },
  { date: '20 Aug 2024', time: '10:02', term: 'Autumn 2024', title: 'Autumn 2024 fees', sub: 'After ₹12,000 aid', method: 'Net banking', amount: 66800, status: 'Paid', receipt: 'RC-2024-08229' },
];
export const byAcademicYear = [
  { year: '2026–27', amount: '₹24,000 so far' },
  { year: '2025–26', amount: '₹1,38,200' },
  { year: '2024–25', amount: '₹1,33,600' },
];
export const feeDocuments = [
  { title: 'Fee statement · Autumn 2026', meta: 'Updated today' },
  { title: 'Fee certificate · 2025–26', meta: 'Signed by Finance office · 4 Jan 2026' },
  { title: 'Tuition fee receipt for tax (80C) · 2025–26', meta: 'For your parents’ tax filing' },
];
