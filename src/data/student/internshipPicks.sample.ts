/**
 * SAMPLE DATA · “Internships picked for you” on Internships. KAI picks from open listings using Arjun's skills,
 * his alumni connections and seniors' outcomes, and says why in one line. Today: Wed 2 Dec 2026. Matches
 * openings in internships.sample.ts and the Alumni Network sample (Vivek Nair, CSE 2022).
 */
export type InternPickKind = 'skills' | 'alumni' | 'ppo';
export type InternPick = { id: string; kind: InternPickKind; role: string; company: string; meta: string; why: string; applyBy: string; stipend: string; view: 'match' | 'alumni' | 'browse' };

export const INTERN_PICK_LABEL: Record<InternPickKind, string> = { skills: 'Fits your skills', alumni: 'Alumni there', ppo: 'PPO track' };

export const internshipPicks: InternPick[] = [
  { id: 'flipkart', kind: 'skills', role: 'Backend Intern', company: 'Flipkart', meta: 'Bengaluru · Summer 2027 · 10 weeks', why: 'Java, SQL and your campus payments app cover 6 of its 7 skills', applyBy: 'Apply by 15 Dec', stipend: '₹75,000 a month', view: 'match' },
  { id: 'atlassian', kind: 'alumni', role: 'Platform Intern', company: 'Atlassian', meta: 'Bengaluru · Summer 2027 · 12 weeks', why: 'Vivek Nair (CSE 2022), your alumni connection, works there and can refer you', applyBy: 'Apply by 18 Dec', stipend: '₹1,00,000 a month', view: 'alumni' },
  { id: 'phonepe', kind: 'ppo', role: 'Payments Backend Intern', company: 'PhonePe', meta: 'Pune · Summer 2027 · 10 weeks', why: '3 CSE seniors interned here last summer; 2 got pre-placement offers', applyBy: 'Apply by 22 Dec', stipend: '₹80,000 a month', view: 'browse' },
];
