/**
 * SAMPLE DATA · Professional growth (faculty). The CAS self-appraisal for Dr. Mallika K (Asst. Professor, Psychology),
 * auto-filled from what Vedhra already holds: teaching hours, results, mentoring, papers, conferences and FDPs.
 * Points use a UGC-style API scale for the prototype; not an official calculation. Today: Tue 24 Nov 2026.
 */
export type GrowthRow = { id: string; area: string; from: string; points: number; max: number; status: 'ready' | 'check' | 'missing'; note?: string };

export const CAS = { cycle: 'CAS 2026–27', stage: 'Assistant Professor · stage 1 → 2', needed: 120, due: 'Thu 31 Dec 2026', to: 'IQAC, via your HoD' };

export const growthRows: GrowthRow[] = [
  { id: 'teach', area: 'Teaching and learning', from: '312 contact hours · 96% of classes held · student feedback 4.3 of 5', points: 48, max: 50, status: 'ready' },
  { id: 'results', area: 'Results and mentoring', from: 'PSY-301 pass rate 94% · 7 mentees · 4 PhD scholars', points: 22, max: 25, status: 'ready' },
  { id: 'papers', area: 'Research papers', from: '3 papers in 2026 · 1 in a Scopus Q2 journal', points: 18, max: 30, status: 'check', note: 'Paper 3 needs its DOI' },
  { id: 'talks', area: 'Conferences and invited talks', from: '2 papers presented (ICP Delhi, NAOP Pune)', points: 6, max: 10, status: 'ready' },
  { id: 'fdp', area: 'FDPs and courses', from: '1 FDP completed (Oct 2026) · 2 needed for stage 2', points: 2, max: 5, status: 'missing', note: 'One more FDP before June' },
];

export type MissingItem = { id: string; title: string; why: string; action: string };
export const missingItems: MissingItem[] = [
  { id: 'cert', title: 'FDP certificate (Oct 2026) not uploaded', why: 'The FDP counts only with the certificate', action: 'Upload' },
  { id: 'doi', title: 'DOI for “Attention load in bilingual readers”', why: 'Paper 3 can’t be verified without it', action: 'Add DOI' },
  { id: 'orcid', title: 'ORCID profile not linked', why: 'IQAC checks papers against ORCID', action: 'Link ORCID' },
  { id: 'hod', title: 'HoD countersign pending', why: 'Needed before IQAC accepts the form', action: 'Ask HoD' },
];
