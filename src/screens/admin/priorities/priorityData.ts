/* eslint-disable @typescript-eslint/no-explicit-any */
import { ADMISSIONS, ADM_FUNNEL, CAMPUS, INSTX, NIRF_PARAMS, SCHOOLS } from '@/data/admin/group.sample';
import { FACULTY_POSTS, HOSTELS, SCHOLARSHIPS, CAMPUS_IDS, CAPITAL_PROJECTS, type CampusId } from '@/data/admin/institutionOps.sample';
import { CAUSE_GROUPS, retainedExtra } from '@/data/shared/retentionJourney';
import { WEIGHTS } from '@/data/shared/placement';
import { countsByTier } from '@/store/atRisk';

/**
 * Priorities (Rubina's /priorities, 21 Dec 2026) over the Strategic Goals the Chairman already tracks. This file holds
 * the parts the goals did not have: Rubina's five strategic topics and categories, three objectives the goals did not
 * cover (faculty, campus and brand, worked out from the group's own figures) and KAI's intelligence per objective:
 * what it found, the lenses that make a broad objective specific, the options with cost, impact and trade-off, the
 * levers, a chart and the evidence. Every figure is read from the shared sample sources (group, institution
 * operations, retention journey, placement); option impacts are KAI estimates and say so. SAMPLE data.
 */

/* ── Topics and categories ── */
export type TopicId = 'admissions' | 'faculty' | 'campus' | 'brand' | 'rankings';
export const TOPICS: { id: TopicId; title: string; domain: string }[] = [
  { id: 'admissions', title: 'Admissions & Student Success', domain: 'admissions' },
  { id: 'faculty', title: 'Faculty & Academic Quality', domain: 'faculty-quality' },
  { id: 'campus', title: 'Campus, Infrastructure & Budget', domain: 'infrastructure' },
  { id: 'brand', title: 'Brand & Graduate Outcomes', domain: 'graduate-outcomes' },
  { id: 'rankings', title: 'Rankings & Accreditation', domain: 'rankings' },
];
export const TOPIC_TITLE = Object.fromEntries(TOPICS.map((t) => [t.id, t.title])) as Record<TopicId, string>;

/** Category (the area pill) → topic */
export const CATEGORIES: { name: string; topic: TopicId }[] = [
  { name: 'Admissions', topic: 'admissions' },
  { name: 'Growth', topic: 'admissions' },
  { name: 'Student Success', topic: 'admissions' },
  { name: 'Faculty & Academics', topic: 'faculty' },
  { name: 'Research', topic: 'faculty' },
  { name: 'Infrastructure', topic: 'campus' },
  { name: 'Finance & Budget', topic: 'campus' },
  { name: 'Brand & Reputation', topic: 'brand' },
  { name: 'Placements', topic: 'brand' },
  { name: 'Rankings', topic: 'rankings' },
  { name: 'Accreditation', topic: 'rankings' },
];
export const topicOfCategory = (c: string): TopicId => CATEGORIES.find((x) => x.name === c)?.topic ?? 'admissions';

/** The Strategic Goals' categories (one goal, one category) */
export const GOAL_CATEGORY: Record<string, string> = {
  'g-enrol': 'Growth',
  'g-online': 'Growth',
  'g-seat': 'Admissions',
  'g-coll': 'Finance & Budget',
  'g-surplus': 'Finance & Budget',
  'g-budget': 'Finance & Budget',
  'g-ret': 'Student Success',
  'g-pass': 'Faculty & Academics',
  'g-nirf': 'Rankings',
  'g-naac': 'Accreditation',
  'g-pubs': 'Research',
  'g-place': 'Placements',
  'g-ctc': 'Placements',
};
/** A goal approved later with KAI: its category from the title, else its pillar */
export function categoryOfGoal(g: any): string {
  if (GOAL_CATEGORY[g.id]) return GOAL_CATEGORY[g.id];
  if (g.category) return g.category;
  const t = String(g.title || '').toLowerCase();
  if (/nirf|rank|qs\b/.test(t)) return 'Rankings';
  if (/naac|nba|accredit/.test(t)) return 'Accreditation';
  if (/retention|retain|at risk/.test(t)) return 'Student Success';
  if (/place|ctc|salary/.test(t)) return 'Placements';
  if (/collect|budget|surplus|spend/.test(t)) return 'Finance & Budget';
  return ({ growth: 'Growth', financial: 'Finance & Budget', academic: 'Faculty & Academics', research: 'Research', employability: 'Placements' } as Record<string, string>)[g.pillar] ?? 'Growth';
}
/** Topic → pillar of the Strategic Goals table (for a priority added here) */
export const PILLAR_OF_CATEGORY: Record<string, string> = {
  Admissions: 'growth',
  Growth: 'growth',
  'Student Success': 'academic',
  'Faculty & Academics': 'academic',
  Research: 'research',
  Infrastructure: 'financial',
  'Finance & Budget': 'financial',
  'Brand & Reputation': 'research',
  Placements: 'employability',
  Rankings: 'research',
  Accreditation: 'research',
};

/* ── The group's figures these need (one source: group.sample.js and institutionOps) ── */
const C = CAMPUS as any[];
const sum = <T,>(xs: T[], f: (x: T) => number) => xs.reduce((a, x) => a + f(x), 0);
const r1 = (x: number) => Math.round(x * 10) / 10;
export const CAMPUS_NAME: Record<CampusId, string> = { 'ku-blr': 'Bengaluru', 'ku-pune': 'Pune', sod: 'School of Design', onl: 'Online' };

export function facultyFacts() {
  const S = SCHOOLS as any[];
  const filled = sum(S, (s) => s.faculty);
  const phd = sum(S, (s) => s.phd);
  const sanctioned = sum(Object.values(FACULTY_POSTS), (p) => p.sanctioned);
  const attrition = sum(S, (s) => s.faculty * (FACULTY_POSTS[s.id]?.attritionPct ?? 0)) / filled;
  const bySchool = S.map((s) => ({ id: s.id, name: s.name, phdPct: (s.phd / s.faculty) * 100, attrition: FACULTY_POSTS[s.id]?.attritionPct ?? 0, open: (FACULTY_POSTS[s.id]?.sanctioned ?? s.faculty) - s.faculty, ratio: s.students / s.faculty }));
  return { filled, phd, phdPct: (phd / filled) * 100, sanctioned, open: sanctioned - filled, attrition, bySchool };
}
export function campusFacts() {
  const rooms = C.filter((c) => c.rooms);
  const labs = sum(rooms, (c) => c.rooms.labs);
  const classrooms = sum(rooms, (c) => c.rooms.classrooms);
  const labUtil = sum(rooms, (c) => c.rooms.labs * c.rooms.labUtil) / labs;
  const roomUtil = sum(rooms, (c) => c.rooms.classrooms * c.rooms.util) / classrooms;
  const beds = sum(HOSTELS, (h) => h.beds);
  const occupied = sum(HOSTELS, (h) => h.occupied);
  const waitlist = sum(HOSTELS, (h) => h.waitlist);
  return { labs, classrooms, labUtil, roomUtil, beds, occupied, occPct: (occupied / beds) * 100, waitlist, projects: CAPITAL_PROJECTS };
}
export function brandFacts() {
  const pr = (NIRF_PARAMS as any[]).find((p) => p.id === 'PR');
  return { pr, prPctPeer: pr.peer as number, mous: sum(Object.values(INSTX as Record<string, any>), (x) => x.research.mous) };
}
/** Students at risk now (one source: store/atRisk.ts) */
const atRiskOf = (c: CampusId) => countsByTier(c).total;

/** School-wise comparison under every priority (the cockpit scorecard's figures, by campus) */
export function campusComparison() {
  return CAMPUS_IDS.map((id) => {
    const c = C.find((x) => x.id === id);
    return {
      id,
      name: CAMPUS_NAME[id],
      students: c.students as number,
      budgetUsed: (c.budget.spent / c.budget.budget) * 100,
      atRiskPct: (atRiskOf(id) / c.students) * 100,
      atRisk: atRiskOf(id),
      placedPct: (c.placed / c.finalYear) * 100,
    };
  });
}

/* ── Three objectives the Strategic Goals did not cover (live from the figures above) ── */
export type SeedGoal = { id: string; category: string; title: string; owner: string; baseline: number; target: number; current: number; unit: string; dir: 'up'; elapsed: number; deadline: string; review: string; history: number[]; risks: string[]; initiatives: string[]; kind?: string; estimate?: boolean };
export function seedGoals(): SeedGoal[] {
  const f = facultyFacts();
  const cf = campusFacts();
  const b = brandFacts();
  const worstAttr = [...f.bySchool].sort((a, z) => z.attrition - a.attrition)[0];
  const lowLab = C.filter((c) => c.rooms).sort((a, z) => a.rooms.labUtil - z.rooms.labUtil)[0];
  return [
    {
      id: 'p-faculty',
      category: 'Faculty & Academics',
      title: 'Raise PhD-qualified faculty to 65% and fill every sanctioned post',
      owner: 'Prof. Lakshmi Rao, Dean of Academics',
      baseline: 54,
      target: 65,
      current: r1(f.phdPct),
      unit: '% PhD faculty',
      dir: 'up',
      elapsed: 0.45,
      deadline: 'Jul 2027',
      review: '15 Jan 2027',
      history: [54, 55.1, 56.2, 56.9, r1(f.phdPct)],
      risks: [`${worstAttr.name} attrition at ${worstAttr.attrition}%`, `${f.open} sanctioned posts open`],
      initiatives: ['Faculty hiring plan 2027-28'],
    },
    {
      id: 'p-campus',
      category: 'Infrastructure',
      title: 'Lift lab use to 85% and clear the hostel waitlist',
      owner: 'Ms. Priya Nair, Finance Head',
      baseline: 76,
      target: 85,
      current: r1(cf.labUtil),
      unit: '% lab use',
      dir: 'up',
      elapsed: 0.5,
      deadline: 'Jul 2027',
      review: '31 Jan 2027',
      history: [76, 77.2, 78.1, 78.8, r1(cf.labUtil)],
      risks: [`${lowLab.name} labs at ${lowLab.rooms.labUtil}%`, `${cf.waitlist} students on hostel waitlists`],
      initiatives: CAPITAL_PROJECTS.map((p) => p.name),
    },
    {
      id: 'p-brand',
      category: 'Brand & Reputation',
      title: 'Lift NIRF Perception to the peer median and grow employer recall',
      owner: 'Prof. Anil Deshpande, Vice-Chancellor',
      baseline: b.pr.last,
      target: b.pr.kaiTarget,
      current: b.pr.today,
      unit: 'score (estimate)',
      dir: 'up',
      elapsed: 0.6,
      deadline: 'NIRF 2027',
      review: '8 Jan 2027',
      history: [2.6, 2.7, 2.8, b.pr.last, b.pr.today],
      risks: [`Perception at ${b.prPctPeer}% of the peer median`],
      initiatives: ['Alumni and employer perception survey'],
      kind: 'external_estimate',
      estimate: true,
    },
  ];
}

/* ── KAI's intelligence per objective ── */
export type Lens = { id: string; label: string; description: string };
export type Option = { id: string; title: string; summary: string; cost: string; impact: string; tradeOff: string; owner: string; ownerKey: string; targetLabel: string; recommended?: boolean };
export type Lever = { lever: string; current: string; proposed: string; surfaces: string; cost: string };
export type Chart = { title: string; a: string; b: string; rows: { name: string; a: number; b: number }[]; unit?: string };
export type Read = { verdict: string; options: Option[]; chart?: Chart; levers?: Lever[] };
export type Intel = { kind: string; prompt?: string; lenses?: Lens[]; reads: Record<string, Read> };

const camp = (f: (c: any) => number, g: (c: any) => number, a: string, b: string, title: string): Chart => ({
  title,
  a,
  b,
  rows: C.map((c) => ({ name: CAMPUS_NAME[c.id as CampusId], a: r1(f(c)), b: r1(g(c)) })),
  unit: '%',
});

/** Which intelligence an objective uses */
export function kindOf(id: string, category: string, title: string): string {
  const k: Record<string, string> = { 'g-enrol': 'admissions', 'g-seat': 'admissions', 'g-online': 'online', 'g-ret': 'retention', 'g-pass': 'pass', 'g-coll': 'collections', 'g-budget': 'budget', 'g-surplus': 'budget', 'g-nirf': 'nirf', 'g-naac': 'naac', 'g-pubs': 'research', 'g-place': 'placement', 'g-ctc': 'placement', 'p-faculty': 'faculty', 'p-campus': 'campus', 'p-brand': 'brand' };
  if (k[id]) return k[id];
  const t = title.toLowerCase();
  if (/nirf|rank/.test(t)) return 'nirf';
  if (/retention|at risk/.test(t)) return 'retention';
  if (/place/.test(t)) return 'placement';
  if (/collect/.test(t)) return 'collections';
  return ({ Admissions: 'admissions', Growth: 'admissions', 'Student Success': 'retention', 'Faculty & Academics': 'faculty', Research: 'research', Infrastructure: 'campus', 'Finance & Budget': 'budget', 'Brand & Reputation': 'brand', Placements: 'placement', Rankings: 'nirf', Accreditation: 'naac' } as Record<string, string>)[category] ?? 'admissions';
}

/** Is the objective broad (no number or measure in it)? Then the detail asks which lens first. */
export const isBroad = (title: string, kind: string) => ['admissions', 'nirf', 'placement'].includes(kind) || !/\d/.test(title);

export function intelFor(kind: string): Intel {
  const g = {
    intake: sum(C, (c) => c.intake),
    sanctioned: sum(C, (c) => c.sanctioned),
    // Plus the students the retention journey kept (measured weeks): one figure with the cockpit and targets
    retained: sum(C, (c) => c.retained + retainedExtra(c.id)),
    cohort: sum(C, (c) => c.cohort),
    placed: sum(C, (c) => c.placed),
    finalYear: sum(C, (c) => c.finalYear),
    collected: sum(C, (c) => c.fee.collected),
    overdue: sum(C, (c) => c.fee.overdue),
    budget: sum(C, (c) => c.budget.budget),
    spent: sum(C, (c) => c.budget.spent),
    forecast: sum(C, (c) => c.budget.forecast),
  };
  const pune = C.find((c) => c.id === 'ku-pune');
  const onl = C.find((c) => c.id === 'onl');
  const A = ADMISSIONS as any[];
  const empty = A.map((p) => ({ ...p, empty: p.seats - p.accepted })).sort((a, z) => z.empty - a.empty);
  const emptyAll = sum(empty, (p) => p.empty);
  const top2 = empty.slice(0, 2);
  const schol = { allocated: sum(SCHOLARSHIPS, (s) => s.allocated), disbursed: sum(SCHOLARSHIPS, (s) => s.disbursed) };
  const cf = campusFacts();
  const ff = facultyFacts();
  const nirf = NIRF_PARAMS as any[];
  const rpc = nirf.find((p) => p.id === 'RPC');
  const tlr = nirf.find((p) => p.id === 'TLR');
  const pr = nirf.find((p) => p.id === 'PR');
  const ku = (INSTX as any).ku;
  const pct = (a: number, b: number) => `${r1((a / b) * 100)}%`;

  const generic = (verdict: string, owner: string, ownerKey: string, chart?: Chart): Read => ({
    verdict,
    chart,
    options: [
      { id: 'opt-a', title: 'Fix the weakest campus first', summary: 'Put this year’s effort and spend on the campus furthest from target, with a named owner and a monthly review.', cost: '₹0 extra (within this year’s budget)', impact: 'Closes most of the gap fastest (KAI estimate)', tradeOff: 'Other campuses stay on their current plans.', owner, ownerKey, targetLabel: 'Weakest campus to target first', recommended: true },
      { id: 'opt-b', title: 'Group-wide programme', summary: 'One programme across every campus, funded centrally.', cost: 'New budget needed', impact: 'Broad uplift across all campuses (KAI estimate)', tradeOff: 'Higher cost and slower than a targeted fix.', owner: 'Prof. Anil Deshpande, Vice-Chancellor', ownerKey: 'vc', targetLabel: 'Group-wide programme' },
    ],
  });

  switch (kind) {
    case 'admissions': {
      const lensFill: Read = {
        verdict: `Seat use is ${pct(g.intake, g.sanctioned)} (${g.intake.toLocaleString('en-IN')} of ${g.sanctioned.toLocaleString('en-IN')} sanctioned). ${top2.map((p) => `${p.prog} (${p.fill}% filled)`).join(' and ')} hold ${Math.round(((top2[0].empty + top2[1].empty) / emptyAll) * 100)}% of the empty 2027 seats; Pune is at ${pct(pune.intake, pune.sanctioned)}.`,
        chart: { title: '2027 seat fill vs last year by programme (%)', a: 'Seat fill (%)', b: 'Last year (%)', rows: A.map((p) => ({ name: p.prog.replace('B.Tech ', '').replace('Computer Science', 'CS'), a: p.fill, b: p.last })), unit: '%' },
        levers: CAMPUS_IDS.map((c) => {
          const rows = SCHOLARSHIPS.filter((s) => s.campus === c && s.scheme === 'Merit scholarship');
          const al = sum(rows, (s) => s.allocated);
          const cc = C.find((x) => x.id === c);
          const under = cc.intake / cc.sanctioned < 0.9;
          return { lever: `Merit scholarship · ${CAMPUS_NAME[c]}`, current: `₹${al.toFixed(2)} Cr`, proposed: under ? `₹${(al * 1.3).toFixed(2)} Cr` : `₹${(al * 0.85).toFixed(2)} Cr`, surfaces: under ? `Applicants for empty seats (${pct(cc.intake, cc.sanctioned)} used)` : `Seats ${pct(cc.intake, cc.sanctioned)} used: release some to the others`, cost: 'Reallocation, no new budget' };
        }),
        options: [
          { id: 'opt-a', title: 'Call back every offer not yet accepted within 48 hours', summary: `${(ADM_FUNNEL.offers - ADM_FUNNEL.accepted).toLocaleString('en-IN')} offers are open. Counsellors call each within 48 hours, scholarship question first.`, cost: '₹0 extra cost', impact: `Offer acceptance back toward last year’s ${ADM_FUNNEL.offerAcceptancePrev}% (now ${ADM_FUNNEL.offerAcceptance}%)`, tradeOff: 'Counsellors move off new enquiries for three weeks.', owner: 'Mr. Ravi Kumar, Head of Admissions', ownerKey: 'admissions', targetLabel: '48-hour call-back on every open offer' },
          { id: 'opt-b', title: `Move scholarship and outreach spend to ${top2.map((p) => p.prog).join(' and ')}`, summary: 'Shift merit scholarship weight and school outreach from full programmes (CS) to the under-filled ones and to Pune.', cost: '₹0 extra (reallocation within the Scholarships head)', impact: '+60 to +80 seats filled for 2027 (KAI estimate)', tradeOff: 'Less spend on CS, which is already oversubscribed.', owner: 'Head of Admissions with the Finance Head', ownerKey: 'admissions', targetLabel: 'Scholarship weight moved to under-filled programmes', recommended: true },
          { id: 'opt-c', title: 'Reduce sanctioned seats in under-filled programmes for 2027-28', summary: 'Ask the Academic Council to cut sanctioned MBA and B.Des seats to last year’s intake.', cost: '₹0; lowers fee income capacity', impact: 'Seat use above 90% on paper next year', tradeOff: 'Gives up growth; needs Academic Council approval.', owner: 'Prof. Anil Deshpande, Vice-Chancellor', ownerKey: 'vc', targetLabel: 'Sanctioned seats matched to demand' },
        ],
      };
      return {
        kind,
        prompt: '“Growing admissions” means different things. Pick what you want to optimise for: KAI adjusts the findings, spend and options below.',
        lenses: [
          { id: 'fill', label: 'Fill the seats we have', description: 'Pune, MBA and B.Des before any new capacity' },
          { id: 'quality', label: 'Stronger incoming students', description: 'Entrance scores, merit scholarships, feeder schools' },
          { id: 'online', label: 'Grow Ken42 Online', description: 'Online intake, re-engagement and completion' },
        ],
        reads: {
          default: lensFill,
          fill: lensFill,
          quality: {
            verdict: `Merit scholarships are ${pct(schol.disbursed, schol.allocated)} used (₹${schol.disbursed.toFixed(2)} of ₹${schol.allocated.toFixed(2)} Cr), while ${ADM_FUNNEL.offers.toLocaleString('en-IN')} offers convert at ${ADM_FUNNEL.offerAcceptance}%. Strong applicants are leaving before anyone calls them.`,
            chart: { title: 'Applications per seat vs offer acceptance by programme', a: 'Applications per seat (×10)', b: 'Acceptance (%)', rows: A.map((p) => ({ name: p.prog.replace('B.Tech ', '').replace('Computer Science', 'CS'), a: r1((p.applied / p.seats) * 10) > 100 ? 100 : r1((p.applied / p.seats) * 10), b: r1((p.accepted / p.offered) * 100) })) },
            options: [
              { id: 'opt-a', title: 'Call top entrance scorers within 4 hours', summary: 'Counsellors call the top 10% of applicants by entrance score first, before portal leads.', cost: '₹0 change', impact: '+3 to +4 pts acceptance among top scorers (KAI estimate)', tradeOff: 'Portal leads wait longer.', owner: 'Mr. Ravi Kumar, Head of Admissions', ownerKey: 'admissions', targetLabel: '4-hour call-back for top scorers' },
              { id: 'opt-b', title: 'Merit scholarship bands for applicants above the 80th percentile', summary: 'Use the unspent merit scholarship allocation as automatic bands announced with the offer.', cost: '₹0 extra (unspent allocation)', impact: 'Stronger entrance scores and +2 pts first-year retention (KAI estimate)', tradeOff: 'Net fee yield falls slightly in year one.', owner: 'Head of Admissions with the Finance Head', ownerKey: 'admissions', targetLabel: 'Merit bands announced with every offer', recommended: true },
              { id: 'opt-c', title: 'Feeder-school and Olympiad outreach', summary: 'Visit 60 CBSE/ICSE feeder schools and sponsor two Olympiads in Karnataka and Maharashtra.', cost: '+₹0.4 Cr outreach', impact: 'More high-scoring applicants from 2028 (KAI estimate)', tradeOff: 'Pays off a year later than the other options.', owner: 'Mr. Ravi Kumar, Head of Admissions', ownerKey: 'admissions', targetLabel: 'Feeder-school programme' },
            ],
          },
          online: {
            verdict: `Ken42 Online took ${onl.intake} of a ${onl.intakeTarget} intake target and retains ${pct(onl.retained, onl.cohort)} of its first-years, the lowest in the group.`,
            chart: camp((c) => (c.intake / c.intakeTarget) * 100, (c) => ((c.retained + retainedExtra(c.id)) / c.cohort) * 100, 'Intake vs target (%)', 'First-year retention (%)', 'Intake against target and retention by campus'),
            options: [
              { id: 'opt-a', title: 'Re-engage inactive Online learners', summary: 'KAI flags learners idle for 10+ days; the Online team calls them within a week.', cost: '₹0.05 Cr (calls and SMS)', impact: '+2 to +3 pts Online retention (KAI estimate)', tradeOff: 'Team time moves from new enquiries.', owner: 'Mr. Karthik Rao, Chief Executive, Ken42 Online', ownerKey: 'vc', targetLabel: 'Re-engagement within 7 days of inactivity', recommended: true },
              { id: 'opt-b', title: 'Employer-sponsored Online cohorts', summary: 'Sign two employers to sponsor MBA and MCA cohorts for their staff.', cost: '₹0 (employer-funded)', impact: '+80 to +120 learners a year (KAI estimate)', tradeOff: 'Six-month sales cycle before the first cohort.', owner: 'Mr. Karthik Rao, Chief Executive, Ken42 Online', ownerKey: 'vc', targetLabel: 'Two employer cohorts signed' },
            ],
          },
        },
      };
    }
    case 'online':
      return { kind, reads: { default: intelFor('admissions').reads.online } };
    case 'retention': {
      const top = [...CAUSE_GROUPS].sort((a, z) => z.students - a.students);
      return {
        kind,
        reads: {
          default: {
            verdict: `First-year retention is ${pct(g.retained, g.cohort)}. ${countsByTier('group').total} students are on KAI’s early warning; ${top[0].cause.toLowerCase()} drives ${top[0].students} of them and Online holds ${atRiskOf('onl')}.`,
            chart: camp((c) => ((c.retained + retainedExtra(c.id)) / c.cohort) * 100, (c) => c.retentionPrev, 'Retention (%)', 'Last year (%)', 'First-year retention vs last year by campus'),
            options: [
              { id: 'opt-a', title: 'Mentor every flagged student within a week', summary: `Each of the ${countsByTier('group').total} flagged students gets a named mentor and a weekly check-in through the retention journey.`, cost: '₹0 extra (faculty time)', impact: 'Closes about half of the gap to target in two terms (KAI estimate)', tradeOff: 'Mentor load rises for Computing faculty.', owner: 'Prof. Lakshmi Rao, Dean of Academics', ownerKey: 'dean', targetLabel: 'Every flagged student mentored within a week', recommended: true },
              { id: 'opt-b', title: 'Fee-stress relief through instalments', summary: `Offer instalments to the ${CAUSE_GROUPS.find((c) => c.cause === 'Fee stress')?.students ?? 0} students flagged for fee stress before the hall-ticket hold.`, cost: '₹0 (cash-flow timing only)', impact: 'Removes fee stress as a dropout cause (KAI estimate)', tradeOff: 'Collections move later in the year.', owner: 'Ms. Priya Nair, Finance Head', ownerKey: 'finance', targetLabel: 'Instalments for every fee-stress flag' },
              { id: 'opt-c', title: 'Remedial slots before end-semester exams', summary: 'Two remedial slots a week in the courses with the most failed assessments.', cost: '₹0.08 Cr (extra hours)', impact: '+1 pt retention through fewer backlogs (KAI estimate)', tradeOff: 'Timetable changes in the last four weeks.', owner: 'Prof. Lakshmi Rao, Dean of Academics', ownerKey: 'dean', targetLabel: 'Remedial slots in the ten weakest courses' },
            ],
          },
        },
      };
    }
    case 'pass':
      return {
        kind,
        reads: {
          default: {
            verdict: `Pass rate follows attendance: Ken42 Online (${onl.attendance}% attendance) passes ${onl.pass}%, School of Design (${C.find((c) => c.id === 'sod').attendance}%) passes ${C.find((c) => c.id === 'sod').pass}%. Pune and Online fell against last year.`,
            chart: camp((c) => c.attendance, (c) => c.pass, 'Attendance (%)', 'Pass rate (%)', 'Attendance vs pass rate by campus'),
            options: [
              { id: 'opt-a', title: 'Attendance recovery for students below 75%', summary: 'Send each student below 75% a personal recovery target with the mentor copied.', cost: '₹0 extra cost', impact: '+1 to +1.5 pts pass rate (KAI estimate)', tradeOff: 'Mentor time for four weeks.', owner: 'Prof. Lakshmi Rao, Dean of Academics', ownerKey: 'dean', targetLabel: 'Every student above 75% attendance', recommended: true },
              { id: 'opt-b', title: 'Remedial slots in high-failure courses', summary: 'Two remedial slots a week in the ten courses with the most failures.', cost: '₹0.08 Cr (extra hours)', impact: '+0.8 pts pass rate (KAI estimate)', tradeOff: 'Timetable changes before exams.', owner: 'Dr. Meera Kulkarni, Controller of Examinations', ownerKey: 'exams', targetLabel: 'Remedial slots in ten courses' },
            ],
          },
        },
      };
    case 'collections':
      return {
        kind,
        reads: {
          default: {
            verdict: `${pct(g.collected, g.collected + g.overdue)} of fees due are collected; ₹${g.overdue.toFixed(2)} Cr is overdue and Online collects ${pct(onl.fee.collected, onl.fee.collected + onl.fee.overdue)}.`,
            chart: camp((c) => (c.fee.collected / (c.fee.collected + c.fee.overdue)) * 100, (c) => c.fee.prevRate, 'Collected (%)', 'Last year (%)', 'Fees collected against due by campus'),
            options: [
              { id: 'opt-a', title: 'Named owners for overdue beyond 90 days', summary: 'Each overdue account beyond 90 days gets a named owner and an instalment offer.', cost: '≈ ₹0.12 Cr (calls and SMS)', impact: 'Group collections toward 95% by March (KAI estimate)', tradeOff: 'Parent complaints if paid students are contacted: reconcile first.', owner: 'Ms. Priya Nair, Finance Head', ownerKey: 'finance', targetLabel: 'Every 90-day account with a named owner', recommended: true },
              { id: 'opt-b', title: 'Hall-ticket hold for unpaid dues', summary: 'Apply the existing hold rule consistently across campuses.', cost: '₹0', impact: 'Fast recovery of the largest balances (KAI estimate)', tradeOff: 'Raises dropout risk for fee-stressed students.', owner: 'Ms. Priya Nair, Finance Head', ownerKey: 'finance', targetLabel: 'Consistent hall-ticket rule' },
            ],
          },
        },
      };
    case 'budget': {
      const over = CAPITAL_PROJECTS.filter((p) => p.spent > p.budget);
      return {
        kind,
        reads: {
          default: {
            verdict: `The group forecasts ₹${g.forecast.toFixed(2)} Cr against ₹${g.budget.toFixed(2)} Cr (${pct(g.forecast, g.budget)}). ${over.length ? `${over.map((p) => p.name).join(', ')} is over budget` : 'No capital project is over budget'}; ₹${(g.budget - g.spent).toFixed(2)} Cr is unspent with three months to go.`,
            chart: camp((c) => (c.budget.spent / c.budget.budget) * 100, (c) => (c.budget.forecast / c.budget.budget) * 100, 'Spent (%)', 'Forecast (%)', 'Budget spent and forecast by campus'),
            options: [
              { id: 'opt-a', title: 'Reallocate from under-spending heads before 31 March', summary: 'Move headroom from heads below 70% used to the ones that will overrun.', cost: '₹0 extra (within the approved budget)', impact: 'Ends the year within budget (KAI estimate)', tradeOff: 'Some planned purchases move to next year.', owner: 'Ms. Priya Nair, Finance Head', ownerKey: 'finance', targetLabel: 'Reallocation approved before 31 March', recommended: true },
              { id: 'opt-b', title: 'Hold new capital commitments until April', summary: 'No new capital orders until the 2027-28 budget is approved.', cost: '₹0', impact: 'Stops capital drift immediately', tradeOff: 'Delays lab and IT upgrades by a quarter.', owner: 'Prof. Anil Deshpande, Vice-Chancellor', ownerKey: 'vc', targetLabel: 'Capital hold until April' },
            ],
          },
        },
      };
    }
    case 'nirf': {
      const levers: Lever[] = nirf.map((p) => ({ lever: `${p.name} (${p.weight}% weight)`, current: `${p.today} of ${p.weight}`, proposed: `${p.kaiTarget} of ${p.weight}`, surfaces: { TLR: 'PhD faculty, student–faculty ratio, spend', RPC: 'Scopus-linked papers, grants, patents', GO: 'Placement, median salary, higher studies', OI: 'Diversity, accessibility, outreach', PR: 'Employer and academic perception' }[p.id as 'TLR'] ?? '', cost: { TLR: 'Add PhD data for 2 programmes', RPC: '₹0.02 Cr: link 38 papers', GO: 'Median salary from offer letters', OI: '₹0.03 Cr: evidence audit', PR: '₹0.05 Cr: perception survey' }[p.id as 'TLR'] ?? '' }));
      const chart: Chart = { title: 'NIRF parameters: today vs KAI target (% of weight)', a: 'Today (%)', b: 'KAI target (%)', rows: nirf.map((p) => ({ name: p.id, a: r1((p.today / p.weight) * 100), b: r1((p.kaiTarget / p.weight) * 100) })), unit: '%' };
      const base = `Ken42 University scores ${ku.nirf.today} (estimate) against ${ku.nirf.goal} for the top 10; the predicted rank is ${ku.nirf.predicted}.`;
      return {
        kind,
        prompt: '“Improving our ranking” can be done three ways. Pick the route you want to back: KAI adjusts the findings, options and levers below.',
        lenses: [
          { id: 'research', label: 'Research-led', description: 'Publications, grants and professional practice' },
          { id: 'teaching', label: 'Teaching and resources', description: 'PhD faculty, ratios and spend per student' },
          { id: 'perception', label: 'Perception and outreach', description: 'Employer, academic and peer perception' },
        ],
        reads: {
          default: {
            verdict: `${base} The largest measurable upside is ${r1(rpc.kaiTarget - rpc.today)} points in Research and professional practice.`,
            chart,
            levers,
            options: [
              { id: 'opt-a', title: 'Close the five evidence gaps first', summary: 'Link Scopus papers, add PhD data, median salary, sustainability evidence and the perception survey.', cost: '₹0.10 Cr (within this year’s budget)', impact: '+2.6 score (estimate) by NIRF 2027', tradeOff: 'Uses data-team time in January.', owner: 'Prof. Farhan Qureshi, Dean of Research', ownerKey: 'research', targetLabel: 'All five evidence gaps closed by Jan 2027', recommended: true },
              { id: 'opt-b', title: 'Research incentive scheme and 18 PhD hires', summary: 'Pay incentives for Scopus papers and hire 18 PhD faculty over two years.', cost: '+₹2.4 Cr over two years', impact: `Score ≥ ${ku.nirf.goal} by NIRF 2028 (estimate)`, tradeOff: 'Higher salary bill from 2027-28.', owner: 'Prof. Anil Deshpande, Vice-Chancellor', ownerKey: 'vc', targetLabel: 'Incentive scheme live; 18 PhD faculty hired' },
            ],
          },
          research: {
            verdict: `${base} Research and professional practice is ${rpc.today} of ${rpc.weight}; ${ku.research.pubs - ku.research.linked} of ${ku.research.pubs} papers are not linked to Scopus author IDs.`,
            chart,
            levers: levers.filter((l) => /Research|Graduation/.test(l.lever)),
            options: [
              { id: 'opt-a', title: 'Link every paper to Scopus author IDs', summary: `${ku.research.pubs - ku.research.linked} papers are not linked. The research office links them before the data window.`, cost: '₹0.02 Cr', impact: '+0.9 RPC (estimate)', tradeOff: 'Needs every faculty member’s author ID.', owner: 'Prof. Farhan Qureshi, Dean of Research', ownerKey: 'research', targetLabel: 'Every paper linked to Scopus', recommended: true },
              { id: 'opt-b', title: 'Research incentive scheme', summary: 'An incentive per Scopus-indexed paper and per funded grant.', cost: '+₹0.6 Cr a year', impact: '+1.4 RPC by NIRF 2028 (estimate)', tradeOff: 'Takes two cycles to show in the score.', owner: 'Prof. Anil Deshpande, Vice-Chancellor', ownerKey: 'vc', targetLabel: 'Incentive scheme live' },
            ],
          },
          teaching: {
            verdict: `${base} Teaching, learning and resources is ${tlr.today} of ${tlr.weight}; PhD faculty are ${r1(ff.phdPct)}% and ${ff.open} sanctioned posts are open.`,
            chart,
            levers: levers.filter((l) => /Teaching/.test(l.lever)),
            options: [
              { id: 'opt-a', title: 'Add PhD faculty data for two programmes', summary: 'PhD records for two programmes are missing from the NIRF data.', cost: '₹0', impact: '+0.6 TLR (estimate)', tradeOff: 'None beyond HR time.', owner: 'Prof. Lakshmi Rao, Dean of Academics', ownerKey: 'dean', targetLabel: 'PhD data complete', recommended: true },
              { id: 'opt-b', title: 'Fill open posts with PhD faculty', summary: `Fill the ${ff.open} open posts, PhD holders first.`, cost: '+₹1.6 Cr a year', impact: '+0.9 TLR by NIRF 2028 (estimate)', tradeOff: 'Salary bill rises.', owner: 'Prof. Lakshmi Rao, Dean of Academics', ownerKey: 'dean', targetLabel: `${ff.open} posts filled` },
            ],
          },
          perception: {
            verdict: `${base} Perception is ${pr.today} of ${pr.weight}, ${pr.peer}% of the peer median: the weakest parameter against peers.`,
            chart,
            levers: levers.filter((l) => /Perception|Outreach/.test(l.lever)),
            options: [
              { id: 'opt-a', title: 'Alumni and employer perception survey', summary: 'Survey 1,200 alumni and 300 recruiters before the NIRF window.', cost: '₹0.05 Cr', impact: '+0.3 PR (estimate)', tradeOff: 'Results are an external estimate until NIRF publishes.', owner: 'Ms. Nandini Shetty, Head of Placements', ownerKey: 'placement', targetLabel: 'Survey closed by Feb 2027', recommended: true },
              { id: 'opt-b', title: 'Academic peer outreach', summary: 'Joint seminars and visiting faculty with ten peer universities.', cost: '+₹0.3 Cr', impact: '+0.4 PR over two cycles (estimate)', tradeOff: 'Slow to show in the score.', owner: 'Prof. Anil Deshpande, Vice-Chancellor', ownerKey: 'vc', targetLabel: 'Ten peer partnerships' },
            ],
          },
        },
      };
    }
    case 'naac':
      return {
        kind,
        reads: {
          default: {
            verdict: `School of Design is at CGPA ${(INSTX as any).sod.naac.today} against 3.26 for A+; Criterion 3 research evidence is the gap. Ken42 University’s SSR is due ${ku.naac.cycle.replace('SSR due ', '')}.`,
            options: [
              { id: 'opt-a', title: 'Complete the SSR evidence by criterion', summary: 'Each criterion owner closes missing proofs in the NAAC workspace.', cost: '₹0 extra', impact: '+0.05 to +0.08 CGPA (estimate)', tradeOff: 'Faculty time in January.', owner: 'Prof. Lakshmi Rao, Dean of Academics', ownerKey: 'dean', targetLabel: 'Every metric with proof by January', recommended: true },
              { id: 'opt-b', title: 'Mock peer-team visit', summary: 'An external mock visit six weeks before the real one.', cost: '₹0.04 Cr', impact: 'Finds gaps the team cannot see (KAI estimate)', tradeOff: 'One week of preparation time.', owner: 'Prof. Anil Deshpande, Vice-Chancellor', ownerKey: 'vc', targetLabel: 'Mock visit done' },
            ],
          },
        },
      };
    case 'research':
      return {
        kind,
        reads: {
          default: {
            verdict: `Ken42 University has ${ku.research.pubs} Scopus-indexed papers this year (up from ${ku.research.pubsPrev}); ${ku.research.pubs - ku.research.linked} are not linked to author IDs and grants are ₹${ku.research.grants} Cr.`,
            chart: { title: 'Scopus-indexed publications this year vs last year by institution', a: 'This year', b: 'Last year', rows: Object.entries(INSTX as Record<string, any>).map(([id, x]) => ({ name: ({ ku: 'Ken42 University', sod: 'School of Design', onl: 'Ken42 Online' } as Record<string, string>)[id], a: x.research.pubs, b: x.research.pubsPrev })) },
            options: [
              { id: 'opt-a', title: 'Link every paper to Scopus author IDs', summary: 'The research office links unlinked papers this month.', cost: '₹0.02 Cr', impact: `+${ku.research.pubs - ku.research.linked} counted papers`, tradeOff: 'Needs author IDs from every faculty member.', owner: 'Prof. Farhan Qureshi, Dean of Research', ownerKey: 'research', targetLabel: 'Every paper linked', recommended: true },
              { id: 'opt-b', title: 'Seed grants for early-career faculty', summary: 'Twenty seed grants for faculty without a funded project.', cost: '+₹0.4 Cr', impact: '+30 papers a year from 2028 (KAI estimate)', tradeOff: 'Slow to show.', owner: 'Prof. Farhan Qureshi, Dean of Research', ownerKey: 'research', targetLabel: 'Twenty seed grants' },
            ],
          },
        },
      };
    case 'placement': {
      const w = WEIGHTS as Record<string, number>;
      const next: Record<string, number> = { aptitude: 0.2, cgpa: 0.15, resume: 0.15, mock: 0.25, internship: 0.25 };
      const label: Record<string, [string, string]> = { aptitude: ['Aptitude test', 'Test-taking readiness'], cgpa: ['CGPA', 'Academic record'], resume: ['Résumé quality', 'How the student presents'], mock: ['Mock interview', 'Interview performance'], internship: ['Internship', 'Work experience employers ask for'] };
      const levers: Lever[] = Object.keys(w).map((k) => ({ lever: label[k][0], current: `${Math.round(w[k] * 100)}%`, proposed: `${Math.round(next[k] * 100)}%`, surfaces: label[k][1], cost: k === 'internship' ? 'Employer tie-ups' : k === 'mock' ? '2 mock rounds per student' : 'Existing' }));
      const rate: Read = {
        verdict: `${pct(g.placed, g.finalYear)} of the group’s final-year students are placed; Ken42 University’s placement figure is the one the Placement Head tracks. Pune and Online trail Bengaluru by more than 10 points.`,
        chart: camp((c) => (c.placed / c.finalYear) * 100, (c) => c.placedPrevPct, 'Placed (%)', 'Last year (%)', 'Final-year placed vs last year by campus'),
        levers,
        options: [
          { id: 'opt-a', title: 'Coach every student below the readiness line', summary: 'Mock interviews and résumé reviews for every unplaced student below 55 readiness.', cost: '₹0 extra (placement cell)', impact: '+6 to +8 pts placed by June (KAI estimate)', tradeOff: 'Placement cell time moves from employer outreach.', owner: 'Ms. Nandini Shetty, Head of Placements', ownerKey: 'placement', targetLabel: 'Every student coached', recommended: true },
          { id: 'opt-b', title: 'Employer outreach for January drives', summary: 'Twelve new recruiters for Pune and Online before the January drives.', cost: '+₹0.06 Cr', impact: '+4 pts placed at Pune and Online (KAI estimate)', tradeOff: 'Offers land late in the season.', owner: 'Ms. Nandini Shetty, Head of Placements', ownerKey: 'placement', targetLabel: 'Twelve new recruiters' },
        ],
      };
      return {
        kind,
        prompt: '“Better graduate outcomes” can mean more students placed, better offers or more going on to higher studies. Pick one: KAI adjusts the options below.',
        lenses: [
          { id: 'rate', label: 'More students placed', description: 'Readiness, coaching and drive coverage' },
          { id: 'salary', label: 'Better offers', description: 'Median CTC, Dream and Super-Dream recruiters' },
          { id: 'higher', label: 'Higher studies and start-ups', description: 'Progression beyond placement' },
        ],
        reads: {
          default: rate,
          rate,
          salary: {
            verdict: `The group median CTC is ₹${r1(sum(C, (c) => c.placed * c.ctc) / g.placed)} LPA; Online fell to ₹${onl.ctc} LPA while Bengaluru rose to ₹${C[0].ctc} LPA.`,
            chart: { title: 'Median CTC vs last year by campus (₹ LPA)', a: 'This year', b: 'Last year', rows: C.map((c) => ({ name: CAMPUS_NAME[c.id as CampusId], a: c.ctc, b: c.ctcPrev })) },
            levers,
            options: [
              { id: 'opt-a', title: 'Dream-tier recruiter drive', summary: 'Invite eight recruiters offering ₹12 LPA and above for the January season.', cost: '+₹0.08 Cr', impact: '+₹0.4 LPA median (KAI estimate)', tradeOff: 'Fewer students eligible for each drive.', owner: 'Ms. Nandini Shetty, Head of Placements', ownerKey: 'placement', targetLabel: 'Eight Dream-tier recruiters', recommended: true },
              { id: 'opt-b', title: 'Certification sprint for CS and Data Science', summary: 'Cloud and data certifications before the drives.', cost: '+₹0.12 Cr', impact: 'Higher offers in CS roles (KAI estimate)', tradeOff: 'Student time in the exam month.', owner: 'Prof. Lakshmi Rao, Dean of Academics', ownerKey: 'dean', targetLabel: 'Certification sprint' },
            ],
          },
          higher: {
            verdict: 'Higher studies and start-ups are not tracked yet: the placement data records offers only. KAI cannot measure this lens until progression is captured.',
            options: [
              { id: 'opt-a', title: 'Capture progression in the final-year exit survey', summary: 'Add higher studies and start-up questions to the exit survey.', cost: '₹0', impact: 'Makes the outcome measurable from June 2027', tradeOff: 'One more survey step for students.', owner: 'Ms. Nandini Shetty, Head of Placements', ownerKey: 'placement', targetLabel: 'Progression captured', recommended: true },
            ],
          },
        },
      };
    }
    case 'faculty':
      return {
        kind,
        reads: {
          default: {
            verdict: `${r1(ff.phdPct)}% of ${ff.filled} faculty hold a PhD and ${ff.open} of ${ff.sanctioned} sanctioned posts are open. Attrition is ${r1(ff.attrition)}% a year, highest at ${[...ff.bySchool].sort((a, z) => z.attrition - a.attrition)[0].name}.`,
            chart: { title: 'PhD faculty (%) vs attrition (%) by school', a: 'PhD faculty (%)', b: 'Attrition (% ×5)', rows: ff.bySchool.map((s) => ({ name: s.name.replace('School of ', '').replace('Ken42 Online faculty pool', 'Online'), a: r1(s.phdPct), b: Math.min(100, r1(s.attrition * 5)) })) },
            options: [
              { id: 'opt-a', title: 'Fill open posts with PhD holders first', summary: `Advertise the ${ff.open} open posts with a PhD preference and a 60-day hiring target.`, cost: '+₹1.6 Cr a year (sanctioned posts)', impact: '+4 to +5 pts PhD share (KAI estimate)', tradeOff: 'Longer hiring cycles in Management and Online.', owner: 'Prof. Lakshmi Rao, Dean of Academics', ownerKey: 'dean', targetLabel: 'Open posts filled, PhD first', recommended: true },
              { id: 'opt-b', title: 'PhD sponsorship for serving faculty', summary: 'Sponsor 12 serving faculty for part-time PhDs with a service bond.', cost: '+₹0.36 Cr over three years', impact: '+4 pts PhD share by 2029 (KAI estimate)', tradeOff: 'Slow; teaching load during study.', owner: 'Prof. Farhan Qureshi, Dean of Research', ownerKey: 'research', targetLabel: 'Twelve faculty sponsored' },
            ],
          },
        },
      };
    case 'campus':
      return {
        kind,
        reads: {
          default: {
            verdict: `Labs are used ${r1(cf.labUtil)}% of weekday hours and classrooms ${r1(cf.roomUtil)}%; hostels are ${r1(cf.occPct)}% full with ${cf.waitlist} students waiting. ${CAPITAL_PROJECTS.filter((p) => p.status !== 'On track').map((p) => `${p.name}: ${p.note.toLowerCase()}`).join('; ')}.`,
            chart: { title: 'Lab use vs classroom use by campus (%)', a: 'Lab use (%)', b: 'Classroom use (%)', rows: C.filter((c) => c.rooms).map((c) => ({ name: CAMPUS_NAME[c.id as CampusId], a: c.rooms.labUtil, b: c.rooms.util })), unit: '%' },
            options: [
              { id: 'opt-a', title: 'Re-timetable afternoon and Friday lab blocks', summary: 'Move practical blocks into Pune’s under-used afternoon labs and share them across programmes.', cost: '₹0 extra cost', impact: 'Lab use toward 85% without a new build (KAI estimate)', tradeOff: 'Timetable changes for the even semester.', owner: 'Prof. Lakshmi Rao, Dean of Academics', ownerKey: 'dean', targetLabel: 'Lab blocks re-timetabled', recommended: true },
              { id: 'opt-b', title: 'Lease 80 beds near Bengaluru and Design', summary: 'Lease beds for the waitlisted students until new hostel capacity is approved.', cost: '+₹0.5 Cr a year', impact: 'Clears the waitlist this year', tradeOff: 'Recurring cost; off-campus supervision.', owner: 'Ms. Priya Nair, Finance Head', ownerKey: 'finance', targetLabel: 'Waitlist cleared' },
            ],
          },
        },
      };
    case 'brand':
      return {
        kind,
        reads: {
          default: {
            verdict: `Perception is ${pr.today} of ${pr.weight} in NIRF, ${pr.peer}% of the peer median. Employer recall and international footprint are not measured in our systems: these figures are external estimates.`,
            chart: { title: 'NIRF parameters as % of the peer median', a: 'Ken42 University (%)', b: 'Peer median (%)', rows: nirf.map((p) => ({ name: p.id, a: p.peer, b: 100 })), unit: '%' },
            options: [
              { id: 'opt-a', title: 'Alumni and employer perception survey', summary: 'Survey alumni and recruiters before the NIRF data window.', cost: '₹0.05 Cr', impact: '+0.3 PR (estimate)', tradeOff: 'An estimate until NIRF publishes.', owner: 'Ms. Nandini Shetty, Head of Placements', ownerKey: 'placement', targetLabel: 'Survey closed by Feb 2027', recommended: true },
              { id: 'opt-b', title: 'Recruiter advisory board', summary: 'Twelve recruiters meet twice a year and co-design two electives.', cost: '₹0.02 Cr', impact: 'Better employer recall over two cycles (KAI estimate)', tradeOff: 'Faculty time for curriculum changes.', owner: 'Prof. Anil Deshpande, Vice-Chancellor', ownerKey: 'vc', targetLabel: 'Advisory board formed' },
            ],
          },
        },
      };
    default:
      return { kind, reads: { default: generic('KAI has no measure for this objective yet. Add the current position and a target with a period and a benchmark, and KAI tracks it against the group’s figures.', 'Prof. Anil Deshpande, Vice-Chancellor', 'vc') } };
  }
}

/** A broad objective added by hand gets the lenses of its category's intelligence, or these */
export const GENERIC_LENSES: Lens[] = [
  { id: 'fast', label: 'Fastest visible result', description: 'What moves the number this term' },
  { id: 'lasting', label: 'Lasting change', description: 'What keeps it moving next year' },
  { id: 'cost', label: 'Lowest cost', description: 'Within this year’s budget' },
];
