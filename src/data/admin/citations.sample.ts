import { RESEARCH_DEPTS, RESEARCH_FACULTY } from '@/screens/admin/journeys/ranking/researchData';
import { QS_DISCIPLINE } from './rankings.sample';

/**
 * Citations by discipline (Ken42 University, SAMPLE). One source: the department figures in researchData
 * (212 papers, citations per department), grouped by discipline (school). International collaboration and
 * year-on-year growth come from QS_DISCIPLINE where the school has them. The supporting records are the papers
 * behind the counts that the Dean of Research reviews (top-cited papers and papers whose citations are not yet
 * counted); the full Scopus export needs the live Scopus feed (backend dependency).
 */
export const CITATIONS_SOURCE = 'Scopus export (Nov 2026) · faculty publication records';
export const CITATIONS_UPDATED = '30 Nov 2026';

const QS_KEY: Record<string, string> = { Computing: 'comp', Engineering: 'eng', Business: 'mgmt', Law: 'law' };

export type Discipline = { id: string; label: string; depts: string[]; faculty: number; pubs: number; cites: number; unlinked: number; perPaper: number; perFaculty: number; share: number; intl?: number; yoy?: number };

export function disciplines(): Discipline[] {
  const total = RESEARCH_DEPTS.reduce((n, d) => n + d.cites, 0);
  const names = [...new Set(RESEARCH_DEPTS.map((d) => d.school))];
  return names
    .map((name) => {
      const ds = RESEARCH_DEPTS.filter((d) => d.school === name);
      const pubs = ds.reduce((n, d) => n + d.pubs, 0);
      const cites = ds.reduce((n, d) => n + d.cites, 0);
      const faculty = ds.reduce((n, d) => n + d.faculty, 0);
      const q = QS_DISCIPLINE.find((x) => x.school === QS_KEY[name]);
      return { id: name.toLowerCase(), label: name, depts: ds.map((d) => d.id), faculty, pubs, cites, unlinked: ds.reduce((n, d) => n + d.unlinked, 0), perPaper: pubs ? cites / pubs : 0, perFaculty: faculty ? cites / faculty : 0, share: total ? (cites / total) * 100 : 0, intl: q?.intl, yoy: q?.yoy };
    })
    .sort((a, b) => b.cites - a.cites);
}

export type CitationStatus = 'Counted' | 'Not linked to author ID' | 'Self-citations to check';
export type CitationRecord = { id: string; title: string; author: string; dept: string; journal: string; quartile: 'Q1' | 'Q2' | 'Q3' | 'Q4' | 'Conf.'; year: number; cites: number; self: number; status: CitationStatus };

/** Top-cited papers per department plus the papers whose citations are not yet counted (authors from RESEARCH_FACULTY where named) */
export const CITATION_RECORDS: CitationRecord[] = [
  { id: 'cr-01', title: 'Federated learning for low-bandwidth campus networks', author: 'Dr. Arvind Menon', dept: 'cse', journal: 'IEEE Transactions on Mobile Computing', quartile: 'Q1', year: 2022, cites: 64, self: 3, status: 'Counted' },
  { id: 'cr-02', title: 'Graph neural networks for course-dropout prediction', author: 'Dr. Arvind Menon', dept: 'cse', journal: 'Expert Systems with Applications', quartile: 'Q1', year: 2023, cites: 41, self: 2, status: 'Counted' },
  { id: 'cr-03', title: 'Energy-aware scheduling on edge clusters', author: 'Dr. Vikram Rao', dept: 'cse', journal: 'Journal of Systems Architecture', quartile: 'Q2', year: 2021, cites: 4, self: 1, status: 'Counted' },
  { id: 'cr-04', title: 'Explainable transformers for Kannada text classification', author: 'Dr. Sneha Pillai', dept: 'aiml', journal: 'Neural Computing and Applications', quartile: 'Q1', year: 2022, cites: 52, self: 4, status: 'Counted' },
  { id: 'cr-05', title: 'Synthetic data for medical image segmentation', author: 'Dr. Sneha Pillai', dept: 'aiml', journal: 'Computers in Biology and Medicine', quartile: 'Q1', year: 2024, cites: 19, self: 6, status: 'Self-citations to check' },
  { id: 'cr-06', title: 'Low-code tooling adoption in Indian SMEs', author: 'Computer Applications faculty', dept: 'bca', journal: 'International Conference on Software Engineering Education', quartile: 'Conf.', year: 2023, cites: 7, self: 0, status: 'Not linked to author ID' },
  { id: 'cr-07', title: 'Reconfigurable antennas for 5G small cells', author: 'Dr. Rohit Sharma', dept: 'ece', journal: 'IEEE Antennas and Wireless Propagation Letters', quartile: 'Q1', year: 2021, cites: 38, self: 2, status: 'Counted' },
  { id: 'cr-08', title: 'Low-power SAR ADC in 28 nm CMOS', author: 'Dr. Rohit Sharma', dept: 'ece', journal: 'Microelectronics Journal', quartile: 'Q2', year: 2023, cites: 12, self: 1, status: 'Not linked to author ID' },
  { id: 'cr-09', title: 'Additive manufacturing of lattice heat sinks', author: 'Dr. Neha Joshi', dept: 'mech', journal: 'Applied Thermal Engineering', quartile: 'Q1', year: 2022, cites: 6, self: 0, status: 'Not linked to author ID' },
  { id: 'cr-10', title: 'Tool-wear prediction with acoustic emission', author: 'Mechanical Engineering faculty', dept: 'mech', journal: 'Journal of Manufacturing Processes', quartile: 'Q1', year: 2023, cites: 24, self: 2, status: 'Counted' },
  { id: 'cr-11', title: 'Recycled aggregate concrete under cyclic loading', author: 'Dr. Pooja Hegde', dept: 'civil', journal: 'Construction and Building Materials', quartile: 'Q1', year: 2021, cites: 2, self: 0, status: 'Counted' },
  { id: 'cr-12', title: 'Urban flood mapping from Sentinel-1 imagery', author: 'Civil Engineering faculty', dept: 'civil', journal: 'Journal of Hydrology', quartile: 'Q1', year: 2024, cites: 15, self: 1, status: 'Counted' },
  { id: 'cr-13', title: 'Digital payments and MSME credit access', author: 'Dr. Ananya Das', dept: 'mgmt', journal: 'Journal of Business Research', quartile: 'Q1', year: 2022, cites: 23, self: 1, status: 'Counted' },
  { id: 'cr-14', title: 'Gig-worker wellbeing in Indian platform firms', author: 'Management faculty', dept: 'mgmt', journal: 'Asia Pacific Journal of Management', quartile: 'Q2', year: 2023, cites: 11, self: 0, status: 'Not linked to author ID' },
  { id: 'cr-15', title: 'GST compliance costs for small traders', author: 'Commerce faculty', dept: 'com', journal: 'Journal of Accounting in Emerging Economies', quartile: 'Q3', year: 2022, cites: 6, self: 2, status: 'Self-citations to check' },
  { id: 'cr-16', title: 'Data protection and consent under the DPDP Act', author: 'Law faculty', dept: 'law', journal: 'Indian Law Review', quartile: 'Q2', year: 2024, cites: 9, self: 1, status: 'Counted' },
  { id: 'cr-17', title: 'Climate litigation in Indian high courts', author: 'Law faculty', dept: 'law', journal: 'Asian Journal of Comparative Law', quartile: 'Q2', year: 2023, cites: 8, self: 0, status: 'Not linked to author ID' },
  { id: 'cr-18', title: 'Mentoring and first-year belonging', author: 'Dr. Mallika K', dept: 'psy', journal: 'Journal of College Student Retention', quartile: 'Q2', year: 2023, cites: 9, self: 1, status: 'Not linked to author ID' },
];

export const deptLabel = (id: string) => RESEARCH_DEPTS.find((d) => d.id === id)?.name ?? id;
export const disciplineOfDept = (id: string) => RESEARCH_DEPTS.find((d) => d.id === id)?.school.toLowerCase() ?? '';
/** Faculty named on a record who are in the research faculty list (for the Assign hand-off) */
export const holderOf = (author: string) => RESEARCH_FACULTY.find((f) => f.name === author)?.holder;
