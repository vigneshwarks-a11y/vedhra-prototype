/* eslint-disable @typescript-eslint/no-explicit-any */
import { INSTX, SCHOOLS } from '@/data/admin/group.sample';
import { CAPITAL_PROJECTS, FACULTY_POSTS } from '@/data/admin/institutionOps.sample';
import { GROUP_AT_RISK, RETENTION_NOW } from '@/data/shared/retentionJourney';

/**
 * Institutional history before this year's cockpit decisions (Rubina's History page, R-4.9): the decisions the group
 * took since Feb 2024, the assumptions stated at the time, the minutes and documents behind them, and the outcome since.
 * Outcomes are worked out from today's figures (group data, institution operations, retention journey), so they always
 * agree with the modules. The Chairman's approved decisions from Aug 2026 come from the cockpit (PAST_DECISIONS) and
 * anything approved in the app is appended by the history store. SAMPLE data.
 */
export type HistoryCategory = 'Accreditation' | 'Rankings' | 'Student Success' | 'Infrastructure' | 'Governance' | 'Admissions & Capacity' | 'Faculty & Finance';
export const HISTORY_CATEGORIES: HistoryCategory[] = ['Accreditation', 'Rankings', 'Student Success', 'Infrastructure', 'Governance', 'Admissions & Capacity', 'Faculty & Finance'];
export type HistoryDoc = { title: string; docType: string; excerpt: string; dateLabel: string };
export type HistorySeed = {
  id: string;
  eventDate: string;
  title: string;
  category: HistoryCategory;
  summary: string;
  decisionMakers: string;
  assumptions: string[];
  outcome: () => string | undefined;
  relatedRoute?: string;
  documents: HistoryDoc[];
};

const ku = (INSTX as any).ku;
const comp = (SCHOOLS as any[]).find((s) => s.id === 'comp');
const ratio = () => (comp.students / comp.faculty).toFixed(1);
const proj = (id: string) => CAPITAL_PROJECTS.find((p) => p.id === id)!;

export const HISTORY_SEED: HistorySeed[] = [
  {
    id: 'hs-cs-intake',
    eventDate: '2024-02-20',
    title: 'Additional B.Tech Computer Science intake proposed at Ken42 University',
    category: 'Admissions & Capacity',
    summary: 'The Admissions committee proposed growing Computer Science intake over two admission cycles to meet rising applicant demand.',
    decisionMakers: 'Admissions committee · Head of Admissions · Vice-Chancellor',
    assumptions: ['Eligible PhD faculty could be recruited within 12 months, before the 2025-26 semester', 'Applicant quality holds as seats grow', 'Lab capacity at Bengaluru absorbs the extra sections'],
    outcome: () => `School of Computing now teaches ${comp.students.toLocaleString('en-IN')} students with ${comp.faculty} faculty (${ratio()}:1); hiring trailed enrolment growth.`,
    relatedRoute: '/admin/intel/admissions',
    documents: [
      { title: 'Admissions committee minutes, AC-2024/02', docType: 'Minutes', excerpt: 'Proposal to expand B.Tech CS intake over two cycles, contingent on a parallel faculty hiring plan.', dateLabel: '20 Feb 2024' },
      { title: 'CS demand and applicant quality note', docType: 'Supporting analysis', excerpt: 'Applications to CS grew faster than any other programme; median entrance percentile held steady.', dateLabel: '12 Feb 2024' },
    ],
  },
  {
    id: 'hs-cs-posts',
    eventDate: '2024-04-16',
    title: 'Faculty posts for the School of Computing sanctioned',
    category: 'Faculty & Finance',
    summary: `The Board of Management and Finance committee sanctioned ${FACULTY_POSTS.comp.sanctioned} regular faculty posts for the School of Computing.`,
    decisionMakers: 'Board of Management · Finance Head · Dean of Academics',
    assumptions: ['Assistant Professor posts fill in 5–6 months', 'Attrition stays below 6% a year'],
    outcome: () => `${comp.faculty} of ${FACULTY_POSTS.comp.sanctioned} posts filled, ${FACULTY_POSTS.comp.offers} offers out; attrition ${FACULTY_POSTS.comp.attritionPct}% a year, above the 6% assumed.`,
    relatedRoute: '/admin/rankings/capacity',
    documents: [{ title: 'Board resolution BoM-2024/07', docType: 'Resolution', excerpt: 'Sanctions regular faculty posts for the School of Computing, with salaries provided in the FY 2024-25 budget.', dateLabel: '16 Apr 2024' }],
  },
  {
    id: 'hs-capex-2025',
    eventDate: '2025-03-18',
    title: 'AI and robotics lab and Pune academic block extension approved',
    category: 'Infrastructure',
    summary: `The Board approved ₹${proj('cp-ai-lab').budget} Cr for the AI and robotics lab at Bengaluru and ₹${proj('cp-pune-block').budget} Cr for the Pune academic block extension.`,
    decisionMakers: 'Board of Management · Finance Head · Chief Estates Officer',
    assumptions: ['Civil works finish before the monsoon', 'Equipment prices stay within the capex cap'],
    outcome: () => {
      const a = proj('cp-ai-lab');
      const b = proj('cp-pune-block');
      return `${a.name} ${a.pct}% complete (${a.status.toLowerCase()}); ${b.name} ${b.pct}% complete, ${b.note.toLowerCase()}.`;
    },
    relatedRoute: '/admin/budget',
    documents: [{ title: 'Capital plan FY 2025-26', docType: 'Board paper', excerpt: 'Two capital projects within the institution’s capex budget, phased over FY 2025-26 and FY 2026-27.', dateLabel: '18 Mar 2025' }],
  },
  {
    id: 'hs-early-warning',
    eventDate: '2025-08-11',
    title: 'KAI early warning rolled out across all three institutions',
    category: 'Student Success',
    summary: 'Attendance, assessment, LMS activity and fee-stress signals scored for every student so mentors reach first-year students before end-semester exams.',
    decisionMakers: 'Vice-Chancellor · Dean of Academics · CIO / CDO',
    assumptions: ['Mentor outreach within 7 days of a red flag halves first-year dropout', 'One 75% attendance rule applies across programmes'],
    outcome: () => `${GROUP_AT_RISK} students flagged this term and assigned to mentors; first-year retention at ${RETENTION_NOW}% against the 96% target.`,
    relatedRoute: '/admin/intel/academic?tab=risk',
    documents: [{ title: 'Academic Council resolution AC-2025/19', docType: 'Policy resolution', excerpt: 'Every institution assigns a faculty mentor within 7 working days to a student crossing a red-flag threshold.', dateLabel: '11 Aug 2025' }],
  },
  {
    id: 'hs-nirf-2025',
    eventDate: '2025-09-04',
    title: `NIRF 2025 results: Ken42 University at rank ${ku.nirf.prevRank}`,
    category: 'Rankings',
    summary: `Ken42 University placed ${ku.nirf.prevRank} in ${ku.nirf.framework} with a score of ${ku.nirf.last}; Research and Professional Practice was the largest gap.`,
    decisionMakers: 'Rankings committee · Vice-Chancellor · Dean of Research',
    assumptions: ['Linking every paper to Scopus IDs and closing faculty gaps can reach the top 10 by NIRF 2027'],
    outcome: () => `Score estimate now ${ku.nirf.today} (rank ${ku.nirf.predicted}); ${ku.research.pubs - ku.research.linked} papers still to link to Scopus IDs.`,
    relatedRoute: '/admin/rankings',
    documents: [{ title: 'NIRF 2025 post-release diagnostic', docType: 'Supporting analysis', excerpt: 'Graduation outcomes improved; research and professional practice is the highest-leverage parameter.', dateLabel: '4 Sep 2025' }],
  },
  {
    id: 'hs-target-route',
    eventDate: '2026-01-14',
    title: 'Group targets set by their owners, reviewed by the VC and approved by the Chairman',
    category: 'Governance',
    summary: 'Each target is proposed by the role that owns it (Admissions intake, Finance collections, Dean retention and pass rate, VC NIRF score), reviewed by the Vice-Chancellor and approved by the Chairman.',
    decisionMakers: 'Chairman · Vice-Chancellor',
    assumptions: ['Owners propose realistic targets when they carry them'],
    outcome: () => 'Every target on the cockpit now moves owner → Vice-Chancellor → Chairman, with its history kept on the target.',
    relatedRoute: '/admin/chair/goals',
    documents: [{ title: 'Governance note: target setting', docType: 'Policy note', excerpt: 'Targets are proposed by owners and approved by the Chairman after the Vice-Chancellor’s review.', dateLabel: '14 Jan 2026' }],
  },
  {
    id: 'hs-naac-ssr',
    eventDate: '2026-06-22',
    title: 'NAAC SSR preparation started for Ken42 University',
    category: 'Accreditation',
    summary: `IQAC began the Self Study Report for the next NAAC cycle (last grade ${ku.naac.last}).`,
    decisionMakers: 'IQAC · Dean of Academics · Vice-Chancellor',
    assumptions: ['Departments upload evidence for every metric by December', 'Research metrics improve with the publication drive'],
    outcome: () => `CGPA estimate ${ku.naac.today} against ${ku.naac.goal}; ${ku.naac.cycle}.`,
    relatedRoute: '/admin/rankings',
    documents: [{ title: 'IQAC meeting minutes, June 2026', docType: 'Minutes', excerpt: 'Criterion owners named; evidence calendar agreed with every department.', dateLabel: '22 Jun 2026' }],
  },
];

/** Personas who see a category besides the Chairman and the Vice-Chancellor (requirements §C: own area, read-only) */
export const CATEGORY_ROLES: Record<HistoryCategory, string[]> = {
  Accreditation: ['dean', 'dept', 'research'],
  Rankings: ['dean', 'research'],
  'Student Success': ['dean', 'dept', 'exams', 'placement'],
  Infrastructure: ['finance', 'cio'],
  Governance: ['dean', 'dept', 'finance', 'exams', 'admissions', 'placement', 'research', 'cio'],
  'Admissions & Capacity': ['admissions', 'dean', 'finance'],
  'Faculty & Finance': ['finance', 'dean', 'dept'],
};

/** "Ask institutional memory" questions */
export const MEMORY_PROMPTS = ['Why did we expand CS intake in 2024?', 'What assumptions missed on faculty hiring?'];
