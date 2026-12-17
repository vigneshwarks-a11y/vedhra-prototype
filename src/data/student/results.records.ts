import { useSyncExternalStore } from 'react';
import { cgpa } from './results.sample';

/** SAMPLE DATA · Student Results: grade cards, revaluation papers and requests (Ken42 parity). */

export type GradeRow = { code: string; title: string; credits: number; internal: number; external: number; grade: string; points: number };
export type GradeCard = { id: string; label: string; term: string; sgpa: number; credits: number; resultDate: string; status: 'Published'; rows: GradeRow[] };

const row = (code: string, title: string, credits: number, internal: number, external: number, grade: string, points: number): GradeRow => ({ code, title, credits, internal, external, grade, points });

export const gradeCards: GradeCard[] = [
  {
    id: 's5',
    label: 'Semester 5',
    term: 'Aug – Dec 2025',
    sgpa: 9.25,
    credits: 20,
    resultDate: '14 Jan 2026',
    status: 'Published',
    rows: [
      row('CS-501', 'Design and Analysis of Algorithms', 4, 38, 57, 'O', 10),
      row('CS-502', 'Operating Systems', 4, 33, 52, 'A+', 9),
      row('CS-503', 'Database Systems', 4, 34, 51, 'A+', 9),
      row('CS-504', 'Computer Networks', 3, 32, 49, 'A+', 9),
      row('CS-505', 'Software Engineering', 3, 37, 56, 'O', 10),
      row('HS-501', 'Professional Communication', 2, 30, 46, 'A', 8),
    ],
  },
  {
    id: 's4',
    label: 'Semester 4',
    term: 'Jan – May 2025',
    sgpa: 8.76,
    credits: 16,
    resultDate: '12 Jun 2025',
    status: 'Published',
    rows: [
      row('CS-401', 'Theory of Computation', 4, 31, 50, 'A+', 9),
      row('CS-402', 'Computer Organisation', 4, 30, 47, 'A', 8),
      row('CS-403', 'Object Oriented Design', 4, 36, 55, 'O', 10),
      row('MA-401', 'Probability and Statistics', 4, 29, 46, 'A', 8),
    ],
  },
  {
    id: 's3',
    label: 'Semester 3',
    term: 'Aug – Dec 2024',
    sgpa: 8.94,
    credits: 16,
    resultDate: '15 Jan 2025',
    status: 'Published',
    rows: [
      row('CS-301', 'Data Structures', 4, 37, 55, 'O', 10),
      row('CS-302', 'Digital Logic', 4, 32, 50, 'A+', 9),
      row('CS-303', 'Discrete Mathematics', 4, 34, 52, 'A+', 9),
      row('MA-301', 'Linear Algebra', 4, 30, 46, 'A', 8),
    ],
  },
  {
    id: 's2',
    label: 'Semester 2',
    term: 'Jan – May 2024',
    sgpa: 8.65,
    credits: 16,
    resultDate: '10 Jun 2024',
    status: 'Published',
    rows: [
      row('CS-201', 'Programming in C', 4, 36, 54, 'O', 10),
      row('PH-201', 'Engineering Physics', 4, 28, 44, 'A', 8),
      row('MA-201', 'Calculus', 4, 31, 49, 'A+', 9),
      row('EE-201', 'Basic Electronics', 4, 29, 45, 'A', 8),
    ],
  },
  {
    id: 's1',
    label: 'Semester 1',
    term: 'Aug – Dec 2023',
    sgpa: 8.41,
    credits: 16,
    resultDate: '16 Jan 2024',
    status: 'Published',
    rows: [
      row('CS-101', 'Introduction to Computing', 4, 33, 50, 'A+', 9),
      row('MA-101', 'Engineering Mathematics', 4, 27, 43, 'A', 8),
      row('CH-101', 'Engineering Chemistry', 4, 28, 44, 'A', 8),
      row('HS-101', 'English for Engineers', 4, 30, 47, 'A+', 9),
    ],
  },
];

/** Running CGPA after a semester (credit-weighted). Semester 5 matches the headline 8.80. */
export function cgpaAfter(id: string) {
  if (id === 's5') return cgpa;
  const order = [...gradeCards].reverse();
  const upto = order.slice(0, order.findIndex((g) => g.id === id) + 1);
  return upto.reduce((a, g) => a + g.sgpa * g.credits, 0) / upto.reduce((a, g) => a + g.credits, 0);
}

/* ───────────── Revaluation ───────────── */

export type RevalKind = 'photocopy' | 'revaluation' | 'retotalling';
export const REVAL_KINDS: { id: RevalKind; label: string; fee: number }[] = [
  { id: 'photocopy', label: 'Photocopy', fee: 500 },
  { id: 'revaluation', label: 'Revaluation', fee: 1000 },
  { id: 'retotalling', label: 'Retotalling', fee: 300 },
];
export const kindLabel = (k: RevalKind) => REVAL_KINDS.find((x) => x.id === k)!.label;
export const kindFee = (k: RevalKind) => REVAL_KINDS.find((x) => x.id === k)!.fee;

export type EligiblePaper = { id: string; code: string; title: string; exam: string; marks: number; of: number; lastDate: string };
export const eligiblePapers: EligiblePaper[] = [
  { id: 'cs-502', code: 'CS-502', title: 'Operating Systems', exam: 'End-semester · Dec 2025', marks: 85, of: 100, lastDate: '24 Jan 2026' },
  { id: 'cs-501', code: 'CS-501', title: 'Design and Analysis of Algorithms', exam: 'End-semester · Dec 2025', marks: 95, of: 100, lastDate: '24 Jan 2026' },
  { id: 'cs-503', code: 'CS-503', title: 'Database Systems', exam: 'End-semester · Dec 2025', marks: 85, of: 100, lastDate: '24 Jan 2026' },
  { id: 'cs-504', code: 'CS-504', title: 'Computer Networks', exam: 'End-semester · Dec 2025', marks: 81, of: 100, lastDate: '24 Jan 2026' },
  { id: 'cs-505', code: 'CS-505', title: 'Software Engineering', exam: 'End-semester · Dec 2025', marks: 93, of: 100, lastDate: '24 Jan 2026' },
];
export const feeRange = `₹${Math.min(...REVAL_KINDS.map((k) => k.fee)).toLocaleString('en-IN')} to ₹${Math.max(...REVAL_KINDS.map((k) => k.fee)).toLocaleString('en-IN')}`;

export const TIMELINE_STEPS = ['Submitted', 'Fee received', 'With examiner', 'Outcome'] as const;
export type RevalItem = { paperId: string; kinds: RevalKind[] };
export type RevalRequest = { id: string; items: RevalItem[]; fee: number; submitted: string; /** 1 to 4: steps reached */ step: number; outcome?: string };

const itemFee = (i: RevalItem) => i.kinds.reduce((a, k) => a + kindFee(k), 0);
export const requestFee = (items: RevalItem[]) => items.reduce((a, i) => a + itemFee(i), 0);
export const paperById = (id: string) => eligiblePapers.find((p) => p.id === id)!;

let requests: RevalRequest[] = [{ id: 'RV-1031', items: [{ paperId: 'cs-504', kinds: ['photocopy'] }], fee: 500, submitted: '8 Jun 2025', step: 4, outcome: 'Answer sheet copy sent to your email' }];
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
export function submitReval(items: RevalItem[]): RevalRequest {
  const r: RevalRequest = { id: `RV-${1032 + requests.length}`, items, fee: requestFee(items), submitted: '16 Jan 2026', step: 1 };
  requests = [r, ...requests];
  emit();
  return r;
}
export function useRevalRequests() {
  return useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => requests,
  );
}
