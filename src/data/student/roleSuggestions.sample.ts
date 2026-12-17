/**
 * SAMPLE DATA · "Roles picked for you" on Placements › Overview. Mixes campus drives with real-world style
 * off-campus openings (company careers pages and alumni referrals). KAI ranks them by how much of each role's
 * skill list is on Arjun's verified record (courses, projects, Razorpay internship) and says why, plus the one gap.
 * Persona Arjun R · B.Tech CSE · CGPA 8.80 · today Wed 2 Dec 2026. Company names are illustrative sample data.
 */
export type RoleSource = 'campus' | 'offcampus' | 'referral';
export type RoleSuggestion = {
  id: string;
  company: string;
  logo: string;
  role: string;
  location: string;
  workMode: string;
  pay: string;
  source: RoleSource;
  /** e.g. "New · 2 days ago" */
  posted: string;
  isNew?: boolean;
  closes: string;
  match: number;
  matched: string[];
  gap?: string;
  /** Where "View role" goes: a campus drive page, or the company's careers page (opens in a new tab) */
  to: string;
  external?: boolean;
};

export const SOURCE_LABEL: Record<RoleSource, string> = { campus: 'Campus drive', offcampus: 'Off-campus · careers page', referral: 'Alumni referral' };

export const roleSuggestions: RoleSuggestion[] = [
  { id: 'rs-phonepe', company: 'PhonePe', logo: 'Ph', role: 'Software Engineer', location: 'Bengaluru', workMode: 'Hybrid', pay: '₹21 LPA', source: 'campus', posted: 'New · today', isNew: true, closes: 'Apply by Fri 11 Dec', match: 86, matched: ['Java', 'SQL', 'your campus payments app'], gap: 'Kafka', to: '/student/placements/drives/phonepe' },
  { id: 'rs-atlassian', company: 'Atlassian', logo: 'At', role: 'Graduate Software Engineer · Backend', location: 'Bengaluru', workMode: 'Hybrid', pay: '₹28 to 32 LPA', source: 'referral', posted: 'New · 2 days ago', isNew: true, closes: 'Referral window closes Tue 15 Dec', match: 82, matched: ['Java', 'REST APIs', 'Razorpay internship'], gap: 'distributed systems', to: 'https://www.atlassian.com/company/careers', external: true },
  { id: 'rs-amazon', company: 'Amazon', logo: 'Am', role: 'Software Development Engineer I', location: 'Hyderabad', workMode: 'On-site', pay: '₹32 LPA', source: 'campus', posted: 'Posted 1 week ago', closes: 'Apply by Mon 14 Dec', match: 78, matched: ['data structures', 'Java', 'CGPA 8.80 clears 7.5'], gap: 'system design basics', to: '/student/placements/drives/amazon' },
  { id: 'rs-swiggy', company: 'Swiggy', logo: 'Sw', role: 'SDE 1 · Payments', location: 'Bengaluru', workMode: 'Hybrid', pay: '₹24 to 28 LPA', source: 'offcampus', posted: 'New · 3 days ago', isNew: true, closes: 'Rolling · apply this week', match: 80, matched: ['payments domain', 'PostgreSQL', 'Java'], gap: 'Go', to: 'https://careers.swiggy.com', external: true },
  { id: 'rs-morgan', company: 'Morgan Stanley', logo: 'MS', role: 'Technology Analyst', location: 'Mumbai', workMode: 'On-site', pay: '₹28 LPA', source: 'campus', posted: 'Posted 5 days ago', closes: 'Apply by Wed 9 Dec', match: 74, matched: ['Java', 'SQL', 'DBMS 8/10 quiz'], gap: 'multithreading', to: '/student/placements/drives/morgan' },
  { id: 'rs-zerodha', company: 'Zerodha', logo: 'Ze', role: 'Backend Developer (Go)', location: 'Bengaluru', workMode: 'On-site', pay: '₹18 to 22 LPA', source: 'offcampus', posted: 'New · 1 day ago', isNew: true, closes: 'Rolling', match: 68, matched: ['PostgreSQL', 'payments domain'], gap: 'Go', to: 'https://zerodha.com/careers', external: true },
];

/**
 * Match for every campus drive. It weighs the skills on Arjun's record and his stated focus (backend engineering),
 * so a role whose short skill list he covers but that isn't his field (e.g. Business Analyst) doesn't outrank a
 * backend role. Picks in the banner use the same numbers.
 */
const DRIVE_MATCH: Record<string, { pct: number; gap?: string }> = {
  phonepe: { pct: 86 }, razorpay: { pct: 84 }, sprinklr: { pct: 80 }, amazon: { pct: 78 }, cred: { pct: 76 }, goldman: { pct: 75 }, morgan: { pct: 74 },
  thoughtworks: { pct: 72 }, zoho: { pct: 70 }, infosys: { pct: 66, gap: 'service role, less backend depth' }, tcs: { pct: 62, gap: 'service role, less backend depth' },
  flipkart: { pct: 58, gap: 'analyst role, outside your backend focus' }, bain: { pct: 45, gap: 'consulting, outside your focus' }, deloitte: { pct: 42, gap: 'audit, outside your focus' }, ti: { pct: 38, gap: 'hardware design' },
};
export function driveMatch(d: { id: string; skills: { name: string; have: boolean }[] }) {
  const pick = roleSuggestions.find((x) => x.to === `/student/placements/drives/${d.id}`);
  const fixed = DRIVE_MATCH[d.id];
  const have = d.skills.filter((k) => k.have).map((k) => k.name);
  const pct = pick?.match ?? fixed?.pct ?? (d.skills.length ? Math.round((have.length / d.skills.length) * 100) : 0);
  return { pct, have: pick ? pick.matched : have, gap: pick?.gap ?? fixed?.gap ?? d.skills.find((k) => !k.have)?.name };
}
