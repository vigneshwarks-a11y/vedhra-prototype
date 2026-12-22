/* eslint-disable @typescript-eslint/no-explicit-any */
import type { IconName } from '@/components/Icon';
import type { Kpi } from '@/components/KpiCards';
import { ADMISSIONS, ADM_FUNNEL, CAMPUS, HISTORY, INST, INSTX, NIRF_PARAMS, SCHOOLS } from '@/data/admin/group.sample';
import { CAMPUS_IDS, CAPITAL_PROJECTS, FACULTY_POSTS, HOSTELS, type CampusId } from '@/data/admin/institutionOps.sample';
import { PROGRAMMES } from '@/data/admin/intel.sample';
import { BRAND_EXTERNAL, PASS_BY_PROGRAMME } from '@/data/admin/domains.sample';
import { CAMPUS_NAME, campusFacts, facultyFacts, seedGoals } from '@/screens/admin/priorities/priorityData';
import { countsByTier } from '@/store/atRisk';
import { retainedExtra } from '@/data/shared/retentionJourney';

/**
 * Explore's institutional domains (Rubina's /explore and /explore/domain/:slug, 21 Dec 2026), as a hub over the
 * Intelligence pages we already have: each domain reads the same sources those pages read and links to them for the
 * working detail. Budget and Rankings open their own modules (no copy). Who sees which domain follows requirements §C.
 */
export type Slug = 'admissions' | 'faculty-quality' | 'budget' | 'infrastructure' | 'brand-perception' | 'graduate-outcomes' | 'academic-performance' | 'student-experience' | 'rankings';
export type Tone = 'success' | 'warning' | 'danger' | 'info';
export type DomainCard = { slug: Slug; title: string; desc: string; icon: IconName; metric: string; note: string; noteTone: Tone; roles: string[]; to: string };

const C = CAMPUS as any[];
const sum = <T,>(xs: T[], f: (x: T) => number) => xs.reduce((a, x) => a + f(x), 0);
const r1 = (x: number) => Math.round(x * 10) / 10;
const pc = (x: number, d = 1) => `${x.toFixed(d)}%`;
const nf = (x: number) => Math.round(x).toLocaleString('en-IN');
const campus = (id: CampusId) => C.find((c) => c.id === id);
/** Students at risk now (one source: store/atRisk.ts) */
const atRisk = (id: CampusId) => countsByTier(id).total;
const INST_NAME: Record<string, string> = Object.fromEntries((INST as any[]).map((i) => [i.id, i.short]));

/** Requirements §C: SU, VC all; FI budget; AD admissions; EX academic; DN and HD academic, faculty, experience, rankings, budget; PL outcomes; RS faculty and research, rankings; CI none */
export const DOMAIN_ROLES: Record<Slug, string[]> = {
  admissions: ['super', 'vc', 'admissions'],
  'faculty-quality': ['super', 'vc', 'dean', 'dept', 'research'],
  budget: ['super', 'vc', 'finance', 'dean', 'dept'],
  infrastructure: ['super', 'vc', 'finance'],
  'brand-perception': ['super', 'vc'],
  'graduate-outcomes': ['super', 'vc', 'placement'],
  'academic-performance': ['super', 'vc', 'exams', 'dean', 'dept'],
  'student-experience': ['super', 'vc', 'dean', 'dept'],
  rankings: ['super', 'vc', 'dean', 'dept', 'research'],
};

export function domainCards(): DomainCard[] {
  const g = { intake: sum(C, (c) => c.intake), sanctioned: sum(C, (c) => c.sanctioned), budget: sum(C, (c) => c.budget.budget), spent: sum(C, (c) => c.budget.spent), placed: sum(C, (c) => c.placed), finalYear: sum(C, (c) => c.finalYear), students: sum(C, (c) => c.students) };
  const pass = sum(C, (c) => c.students * c.pass) / g.students;
  const att = sum(C, (c) => c.students * c.attendance) / g.students;
  const ret = (sum(C, (c) => c.retained + retainedExtra(c.id)) / sum(C, (c) => c.cohort)) * 100;
  const ctc = sum(C, (c) => c.placed * c.ctc) / g.placed;
  const ff = facultyFacts();
  const cf = campusFacts();
  const behind = (ADMISSIONS as any[]).filter((p) => p.fill < 75).length;
  const overCapex = CAPITAL_PROJECTS.filter((p) => p.spent > p.budget).length;
  const worstPass = [...C].sort((a, b) => a.pass - b.pass)[0];
  const pr = (NIRF_PARAMS as any[]).find((p) => p.id === 'PR');
  const ku = (INSTX as any).ku;
  const fb = sum(PROGRAMMES, (p) => p.fb * p.learners) / sum(PROGRAMMES, (p) => p.learners);
  const cards: Omit<DomainCard, 'roles'>[] = [
    { slug: 'admissions', title: 'Admissions & Student Quality', desc: 'Seat fill, offer acceptance, applications per seat and programmes behind, across all three institutions.', icon: 'user', metric: `${pc((g.intake / g.sanctioned) * 100)} seat use · ${ADM_FUNNEL.offerAcceptance}% acceptance`, note: `${behind} programmes below 75% fill`, noteTone: behind ? 'warning' : 'success', to: '/admin/explore/domain/admissions' },
    { slug: 'faculty-quality', title: 'Faculty Quality & Research', desc: 'PhD-qualified faculty, attrition hotspots, open posts, Scopus publications and research grants.', icon: 'book', metric: `${pc(ff.phdPct)} PhD · ${pc(ff.attrition)} attrition`, note: `${ff.open} open posts`, noteTone: ff.open > 20 ? 'warning' : 'success', to: '/admin/explore/domain/faculty-quality' },
    { slug: 'budget', title: 'Budget & Financial Utilization', desc: '2026-27 approved vs spent budgets, operating and capital burn, and school-level variance flags.', icon: 'wallet', metric: `₹${g.spent.toFixed(2)} / ₹${g.budget.toFixed(2)} Cr (${pc((g.spent / g.budget) * 100)})`, note: overCapex ? `${overCapex} capital overrun` : 'No capital overrun', noteTone: overCapex ? 'danger' : 'success', to: '/admin/budget' },
    { slug: 'infrastructure', title: 'Campus Facilities & Hostels', desc: 'Hostel occupancy and waitlists, weekday lab and classroom use, and capital project delivery.', icon: 'building', metric: `${pc(cf.occPct)} hostels · ${pc(cf.labUtil)} lab use`, note: `${cf.waitlist} on hostel waitlists`, noteTone: cf.waitlist ? 'warning' : 'success', to: '/admin/explore/domain/infrastructure' },
    { slug: 'brand-perception', title: 'External Brand & Perception', desc: 'NIRF perception, employer recall, media sentiment and the international student footprint.', icon: 'globe', metric: `Perception ${pr.today}/${pr.weight} · ${pr.peer}% of peers`, note: 'External estimates', noteTone: 'info', to: '/admin/explore/domain/brand-perception' },
    { slug: 'graduate-outcomes', title: 'Graduate Outcomes & Placements', desc: 'Final-year placement rates, median CTC, offers and recruiters, by campus and programme.', icon: 'briefcase', metric: `${pc((g.placed / g.finalYear) * 100)} placed · ₹${ctc.toFixed(1)} LPA median`, note: `${nf(g.finalYear - g.placed)} still to place`, noteTone: 'warning', to: '/admin/explore/domain/graduate-outcomes' },
    { slug: 'academic-performance', title: 'Academic Performance & Progression', desc: 'Pass rates, the attendance–pass link, progression and the programmes with the most shortage.', icon: 'chart', metric: `${pc(pass)} pass · ${pc(att)} attendance`, note: `${worstPass.full.replace('Ken42 University · ', '')} at ${worstPass.pass}%`, noteTone: worstPass.pass < 80 ? 'warning' : 'success', to: '/admin/explore/domain/academic-performance' },
    { slug: 'student-experience', title: 'Student Experience & Retention', desc: 'Course feedback, first-year retention, students at risk and service requests within SLA.', icon: 'heart', metric: `${fb.toFixed(2)} / 5 feedback · ${pc(ret)} retention`, note: `${countsByTier('group').total} students at risk`, noteTone: 'warning', to: '/admin/explore/domain/student-experience' },
    { slug: 'rankings', title: 'Rankings & Accreditation', desc: 'NIRF, NAAC, NBA readiness, peer benchmarking and framework configuration.', icon: 'trophy', metric: `NIRF ${ku.nirf.predicted} (est.) · NAAC ${ku.naac.grade}`, note: ku.naac.cycle, noteTone: 'info', to: '/admin/rankings' },
  ];
  return cards.map((c) => ({ ...c, roles: DOMAIN_ROLES[c.slug] }));
}

/* ── Domain pages ── */
export type Row = { name: string; sub?: string; cells: string[]; tone: Tone; note: string };
export type Rec = { action: string; owner: string; impact: string; to?: string };
export type Records = { title: string; cols: string[]; rows: string[][]; numFrom: number; to?: { label: string; to: string } };
export type Domain = {
  slug: Slug;
  eyebrow: string;
  title: string;
  period: string;
  kpis: Kpi[];
  findings: string[];
  recs: Rec[];
  trend?: { title: string; points: number[]; labels: string[]; target?: number; unit?: string };
  compare: { title: string; a: string; b: string; rows: { name: string; a: number; b: number }[]; unit?: string };
  table: { cols: string[]; rows: Row[] };
  records: Records[];
  modules: { label: string; to: string }[];
  source: string;
  external?: boolean;
  attendancePass?: boolean;
};
export type Live = {
  /** Ken42 University final-year placement (the Placement Head's live figure) */
  placement: { pct: number; placed: number; offers: number; ready: number; coach: number };
  placementRows: { name: string; finalYear: number; placed: number; pct: number; avg: number; need: number }[];
  /** Service requests within SLA (service desk, scoped to the role) */
  sla: { within: number; total: number };
  /** A goal's history in the chair state (one source) */
  goalHistory: (id: string) => number[] | undefined;
  role: string;
};

const quarters = (n: number) => (HISTORY.quarters as string[]).slice(-n).map((q) => q.replace(' (to date)', ''));
const tone = (ok: boolean, warn = false): Tone => (ok ? 'success' : warn ? 'warning' : 'danger');

export function buildDomain(slug: Slug, L: Live): Domain | null {
  const students = sum(C, (c) => c.students);
  switch (slug) {
    case 'admissions': {
      const A = ADMISSIONS as any[];
      const intake = sum(C, (c) => c.intake);
      const target = sum(C, (c) => c.intakeTarget);
      const sanctioned = sum(C, (c) => c.sanctioned);
      const prev = sum(C, (c) => c.intakePrev);
      const behind = A.filter((p) => p.fill < 75).sort((a, b) => a.fill - b.fill);
      return {
        slug,
        eyebrow: 'Admissions & Student Quality · AY 2026–27',
        title: 'Admissions quality & seat fill',
        period: '2026–27 intake cycle',
        kpis: [
          { label: 'Overall seat use', icon: 'chart', value: pc((intake / sanctioned) * 100), meta: `${nf(intake)} enrolled of ${nf(sanctioned)} seats` },
          { label: 'Intake against target', icon: 'target', value: pc((intake / target) * 100), meta: `${intake >= prev ? '+' : '−'}${nf(Math.abs(intake - prev))} on last year`, metaTone: intake >= prev ? 'success' : 'danger' },
          { label: 'Offer acceptance', icon: 'check', value: `${ADM_FUNNEL.offerAcceptance}%`, meta: `${nf(ADM_FUNNEL.offers)} offers · ${ADM_FUNNEL.offerAcceptancePrev}% last year`, metaTone: 'danger' },
          { label: 'Programmes behind', icon: 'alert', value: String(behind.length), meta: behind.map((p) => p.prog).join(', ') || 'None', tone: behind.length ? 'warning' : undefined },
        ],
        findings: [
          `Group seat use is **${pc((intake / sanctioned) * 100)}** (${nf(intake)} of ${nf(sanctioned)}), ${intake >= prev ? 'up' : 'down'} **${nf(Math.abs(intake - prev))}** students on last year.`,
          `Offer acceptance fell to **${ADM_FUNNEL.offerAcceptance}%** from **${ADM_FUNNEL.offerAcceptancePrev}%**: ${nf(ADM_FUNNEL.offers - ADM_FUNNEL.accepted)} offers are still open.`,
          `**${behind.map((p) => `${p.prog} (${p.fill}%)`).join('** and **')}** hold most of the empty 2027 seats; Pune took ${campus('ku-pune').intake} of a ${campus('ku-pune').intakeTarget} target.`,
        ],
        recs: [
          { action: 'Call back every offer not yet accepted within 48 hours, scholarship question first', owner: 'Head of Admissions', impact: `Acceptance toward ${ADM_FUNNEL.offerAcceptancePrev}%`, to: '/admin/intel/admissions' },
          { action: `Move merit scholarship weight to ${behind.slice(0, 2).map((p) => p.prog).join(' and ')} and Pune`, owner: 'Head of Admissions & Finance Head', impact: '+60 to +80 seats (est.)' },
          { action: 'Model next year’s CS intake against faculty capacity before approving seats', owner: 'Academic Council', impact: 'Protects the ratio', to: '/admin/rankings/capacity' },
        ],
        trend: { title: 'Active students by quarter', points: HISTORY.students as number[], labels: quarters((HISTORY.students as number[]).length), unit: '' },
        compare: { title: 'Seat use (%) vs intake against target (%) by campus', a: 'Seat use (%)', b: 'Intake vs target (%)', rows: C.map((c) => ({ name: CAMPUS_NAME[c.id as CampusId], a: r1((c.intake / c.sanctioned) * 100), b: r1((c.intake / c.intakeTarget) * 100) })), unit: '%' },
        table: {
          cols: ['Campus', 'Intake', 'Target', 'Seat use', 'Status & note'],
          rows: C.map((c) => {
            const use = (c.intake / c.sanctioned) * 100;
            return { name: CAMPUS_NAME[c.id as CampusId], sub: c.full, cells: [nf(c.intake), nf(c.intakeTarget), pc(use)], tone: tone(use >= 90, use >= 75), note: c.intake >= c.intakeTarget ? `Above target (+${c.intake - c.intakeTarget})` : `${c.intakeTarget - c.intake} short of target` };
          }),
        },
        records: [{ title: 'Programmes · 2027 admissions', cols: ['Programme', 'Seats', 'Applied', 'Offered', 'Accepted', 'Fill', 'Last year'], numFrom: 1, rows: A.map((p) => [p.prog, nf(p.seats), nf(p.applied), nf(p.offered), nf(p.accepted), `${p.fill}%`, `${p.last}%`]), to: { label: 'Open Admissions', to: '/admin/intel/admissions' } }],
        modules: [{ label: 'Admissions', to: '/admin/intel/admissions' }],
        source: 'Admissions module and the group’s campus figures (sample)',
      };
    }
    case 'faculty-quality': {
      const ff = facultyFacts();
      const S = SCHOOLS as any[];
      const X = INSTX as any;
      const pubs = sum(Object.values(X), (x: any) => x.research.pubs);
      const pubsPrev = sum(Object.values(X), (x: any) => x.research.pubsPrev);
      const grants = sum(Object.values(X), (x: any) => x.research.grants);
      const worst = [...ff.bySchool].sort((a, b) => b.attrition - a.attrition)[0];
      const seed = seedGoals().find((s) => s.id === 'p-faculty')!;
      const instRows = (INST as any[]).map((i) => {
        const ss = S.filter((s) => s.inst === i.id);
        const fac = sum(ss, (s) => s.faculty);
        const phd = sum(ss, (s) => s.phd);
        const posts = sum(ss, (s) => FACULTY_POSTS[s.id]?.sanctioned ?? s.faculty);
        const attr = sum(ss, (s) => s.faculty * (FACULTY_POSTS[s.id]?.attritionPct ?? 0)) / fac;
        return { i, fac, phd, posts, attr };
      });
      return {
        slug,
        eyebrow: 'Faculty Quality & Research · AY 2026–27',
        title: 'Faculty quality, attrition & research',
        period: 'As of December 2026',
        kpis: [
          { label: 'PhD-qualified faculty', icon: 'student', value: pc(ff.phdPct), meta: `${ff.phd} of ${ff.filled} faculty` },
          { label: 'Open posts', icon: 'users', value: String(ff.open), meta: `of ${ff.sanctioned} sanctioned`, tone: ff.open > 20 ? 'warning' : undefined },
          { label: 'Annual attrition', icon: 'trend-down', value: pc(ff.attrition), meta: `Highest: ${worst.name} ${worst.attrition}%`, metaTone: 'danger' },
          { label: 'Scopus publications', icon: 'book', value: nf(pubs), meta: `+${pubs - pubsPrev} on last year · ₹${grants.toFixed(1)} Cr grants`, metaTone: 'success' },
        ],
        findings: [
          `**${pc(ff.phdPct)}** of faculty hold a PhD; School of Computing leads at **${pc(ff.bySchool.find((b) => b.id === 'comp')!.phdPct)}** and Ken42 University’s NIRF TLR depends on it.`,
          `Attrition is **${pc(ff.attrition)}** a year, highest at **${worst.name} (${worst.attrition}%)**, with **${ff.open}** sanctioned posts open.`,
          `Publications rose to **${nf(pubs)}** (from ${nf(pubsPrev)}); **${X.ku.research.pubs - X.ku.research.linked}** Ken42 University papers are not yet linked to Scopus author IDs.`,
        ],
        recs: [
          { action: 'Fill open posts with PhD holders first, with a 60-day hiring target', owner: 'Dean of Academics', impact: '+4 to +5 pts PhD share (est.)' },
          { action: `Retention interviews and load review at ${worst.name}`, owner: 'Dean of Academics', impact: 'Attrition below 6%' },
          { action: 'Link every unlinked paper to Scopus author IDs before the NIRF window', owner: 'Dean of Research', impact: `+${X.ku.research.pubs - X.ku.research.linked} counted papers`, to: '/admin/research/dashboard' },
        ],
        trend: { title: 'PhD-qualified faculty (%) by quarter', points: seed.history, labels: quarters(seed.history.length), target: seed.target, unit: '%' },
        compare: { title: 'PhD faculty (%) and student–faculty ratio by school', a: 'PhD faculty (%)', b: 'Students per faculty', rows: ff.bySchool.map((s) => ({ name: s.name.replace('School of ', '').replace('Ken42 Online faculty pool', 'Online'), a: r1(s.phdPct), b: r1(s.ratio) })) },
        table: {
          cols: ['Institution', 'Faculty', 'PhD %', 'Open posts', 'Status & note'],
          rows: instRows.map(({ i, fac, phd, posts, attr }) => ({ name: i.abbr, sub: i.name, cells: [nf(fac), pc((phd / fac) * 100), String(posts - fac)], tone: tone(attr < 6, attr < 9), note: `Attrition ${pc(attr)}` })),
        },
        records: [{ title: 'Schools', cols: ['School', 'Faculty', 'PhD', 'Sanctioned', 'Attrition', 'Publications', 'Grants'], numFrom: 1, rows: S.map((s) => [s.name, nf(s.faculty), nf(s.phd), nf(FACULTY_POSTS[s.id]?.sanctioned ?? s.faculty), `${FACULTY_POSTS[s.id]?.attritionPct ?? 0}%`, nf(s.pubs), `₹${s.grants.toFixed(2)} Cr`]), to: { label: 'Open Faculty', to: '/admin/people/faculty' } }],
        modules: [
          { label: 'Faculty', to: '/admin/people/faculty' },
          { label: 'Research', to: '/admin/research/dashboard' },
        ],
        source: 'HR faculty records, research office and the group’s figures (sample)',
      };
    }
    case 'infrastructure': {
      const cf = campusFacts();
      const seed = seedGoals().find((s) => s.id === 'p-campus')!;
      const atRiskP = CAPITAL_PROJECTS.filter((p) => p.status !== 'On track');
      return {
        slug,
        eyebrow: 'Campus Facilities & Hostels · AY 2026–27',
        title: 'Campus facility use & hostels',
        period: 'Weekday averages, odd semester',
        kpis: [
          { label: 'Hostel occupancy', icon: 'home', value: pc(cf.occPct), meta: `${nf(cf.occupied)} of ${nf(cf.beds)} beds · ${cf.waitlist} waitlist`, tone: cf.waitlist ? 'warning' : undefined },
          { label: 'Weekday lab use', icon: 'flash', value: pc(cf.labUtil), meta: `Target 85% across ${cf.labs} labs` },
          { label: 'Classroom use', icon: 'building', value: pc(cf.roomUtil), meta: `${cf.classrooms} classrooms` },
          { label: 'Capital projects', icon: 'alert', value: `${atRiskP.length} need attention`, meta: atRiskP.map((p) => p.name).join(' · ') || 'All on track', tone: atRiskP.length ? 'warning' : undefined },
        ],
        findings: [
          `Hostels are **${pc(cf.occPct)}** full with **${cf.waitlist}** students waiting (${HOSTELS.filter((h) => h.waitlist).map((h) => `${CAMPUS_NAME[h.campus]} ${h.waitlist}`).join(', ')}).`,
          `Labs average **${pc(cf.labUtil)}** of weekday hours; **Pune (${campus('ku-pune').rooms.labUtil}%)** has the most spare afternoon capacity, while School of Design runs at ${campus('sod').rooms.labUtil}%.`,
          ...atRiskP.map((p) => `**${p.name}**: ${p.note.toLowerCase()} (₹${p.spent.toFixed(1)} of ₹${p.budget.toFixed(1)} Cr, due ${p.due}).`),
        ],
        recs: [
          { action: 'Re-timetable afternoon and Friday lab blocks into Pune’s spare labs', owner: 'Dean of Academics', impact: 'Lab use toward 85%', to: '/admin/academics/timetable' },
          { action: 'Weekly contractor milestone reviews on the Pune academic block', owner: 'Finance Head', impact: 'Protects the Jul 2027 handover' },
          { action: 'Review the capital overrun in Budgeting before the next purchase order', owner: 'Finance Head & CIO', impact: 'Contains capital drift', to: '/admin/budget' },
        ],
        trend: { title: 'Weekday lab use (%) by quarter', points: seed.history, labels: quarters(seed.history.length), target: seed.target, unit: '%' },
        compare: { title: 'Lab use (%) vs classroom use (%) by campus', a: 'Lab use (%)', b: 'Classroom use (%)', rows: C.filter((c) => c.rooms).map((c) => ({ name: CAMPUS_NAME[c.id as CampusId], a: c.rooms.labUtil, b: c.rooms.util })), unit: '%' },
        table: {
          cols: ['Campus', 'Lab use', 'Classroom use', 'Hostel fill', 'Status & note'],
          rows: C.map((c) => {
            const h = HOSTELS.find((x) => x.campus === c.id);
            return { name: CAMPUS_NAME[c.id as CampusId], sub: c.full, cells: [c.rooms ? `${c.rooms.labUtil}%` : '—', c.rooms ? `${c.rooms.util}%` : '—', h ? pc((h.occupied / h.beds) * 100) : '—'], tone: !c.rooms ? 'info' : tone(c.rooms.labUtil >= 75 && (!h || h.waitlist === 0), true), note: !c.rooms ? 'Online: no campus facilities' : h?.waitlist ? `${h.waitlist} on hostel waitlist` : c.rooms.labUtil < 70 ? 'Spare lab capacity' : 'On plan' };
          }),
        },
        records: [
          { title: 'Capital projects', cols: ['Project', 'Campus', 'Budget', 'Spent', 'Done', 'Due', 'Status'], numFrom: 2, rows: CAPITAL_PROJECTS.map((p) => [p.name, CAMPUS_NAME[p.campus], `₹${p.budget.toFixed(1)} Cr`, `₹${p.spent.toFixed(1)} Cr`, `${p.pct}%`, p.due, p.status]), to: { label: 'Open Budgeting', to: '/admin/budget' } },
          { title: 'Hostels', cols: ['Campus', 'Blocks', 'Beds', 'Occupied', 'Waitlist', 'Last year'], numFrom: 2, rows: HOSTELS.map((h) => [CAMPUS_NAME[h.campus], h.blocks, nf(h.beds), nf(h.occupied), nf(h.waitlist), `${h.prevPct}%`]) },
        ],
        modules: [{ label: 'Budgeting', to: '/admin/budget' }],
        source: 'Estates and timetable records, hostel office and Budgeting (sample)',
      };
    }
    case 'brand-perception': {
      const B = BRAND_EXTERNAL;
      const nirf = NIRF_PARAMS as any[];
      const pr = nirf.find((p) => p.id === 'PR');
      const seed = seedGoals().find((s) => s.id === 'p-brand')!;
      const mous = sum(Object.values(INSTX as any), (x: any) => x.research.mous);
      return {
        slug,
        eyebrow: 'External Brand & Perception · AY 2026–27',
        title: 'External brand & perception',
        period: 'Latest external estimates',
        external: true,
        kpis: [
          { label: 'NIRF Perception', icon: 'star', value: `${pr.today} / ${pr.weight}`, meta: `${pr.peer}% of the peer median`, metaTone: 'danger' },
          { label: 'Employer recall (est.)', icon: 'briefcase', value: String(B.employerRecall.score), meta: `Peer median ${B.employerRecall.peerMedian} · was ${B.employerRecall.prev}` },
          { label: 'Positive media (est.)', icon: 'globe', value: `${B.media.positivePct}%`, meta: `${nf(B.media.mentions)} mentions · was ${B.media.prevPositivePct}%`, metaTone: 'success' },
          { label: 'International students', icon: 'users', value: String(B.international.students), meta: `${B.international.countries} countries · ${nf(mous)} MoUs` },
        ],
        findings: [
          `Perception is **${pr.today} of ${pr.weight}** in NIRF, **${pr.peer}%** of the peer median: the weakest parameter against peers.`,
          `Employer recall is **${B.employerRecall.score}** against a peer median of **${B.employerRecall.peerMedian}** (external survey estimate); Ken42 Online trails at ${B.byInstitution.find((x) => x.inst === 'onl')!.recall}.`,
          `Positive media coverage rose to **${B.media.positivePct}%** of ${nf(B.media.mentions)} mentions; School of Design leads.`,
        ],
        recs: [
          { action: 'Run the alumni and employer perception survey before the NIRF data window', owner: 'Head of Placements', impact: '+0.3 Perception (est.)', to: '/admin/rankings' },
          { action: 'Form a recruiter advisory board that co-designs two electives', owner: 'Vice-Chancellor', impact: 'Employer recall' },
          { action: 'Fix Online support response times behind the negative mentions', owner: 'CIO / CDO', impact: 'Media sentiment', to: '/admin/requests' },
        ],
        trend: { title: 'NIRF Perception score by quarter (estimate)', points: seed.history, labels: quarters(seed.history.length), target: seed.target },
        compare: { title: 'NIRF parameters as % of the peer median (Ken42 University)', a: 'Ken42 University (%)', b: 'Peer median (%)', rows: nirf.map((p) => ({ name: p.id, a: p.peer, b: 100 })), unit: '%' },
        table: {
          cols: ['Institution', 'Employer recall', 'Positive media', 'NIRF list', 'Status & note'],
          rows: B.byInstitution.map((x) => ({ name: INST_NAME[x.inst], cells: [String(x.recall), `${x.positivePct}%`, (INSTX as any)[x.inst].nirf.framework], tone: tone(x.recall >= B.employerRecall.peerMedian, x.recall >= 35), note: x.note })),
        },
        records: [{ title: 'NIRF parameters · Ken42 University', cols: ['Parameter', 'Weight', 'Score', 'KAI target', '% of peers'], numFrom: 1, rows: nirf.map((p) => [p.name, `${p.weight}`, `${p.today}`, `${p.kaiTarget}`, `${p.peer}%`]), to: { label: 'Open Rankings', to: '/admin/rankings' } }],
        modules: [{ label: 'Rankings', to: '/admin/rankings' }],
        source: `${B.employerRecall.source}; ${B.media.source}; NIRF data`,
      };
    }
    case 'graduate-outcomes': {
      const placed = sum(C, (c) => c.placed);
      const fy = sum(C, (c) => c.finalYear);
      const ctc = sum(C, (c) => c.placed * c.ctc) / placed;
      const ctcPrev = sum(C, (c) => c.placed * c.ctcPrev) / placed;
      return {
        slug,
        eyebrow: 'Graduate Outcomes & Placements · AY 2026–27',
        title: 'Graduate outcomes & placements',
        period: 'Placement season to date',
        kpis: [
          { label: 'Group final-year placed', icon: 'briefcase', value: pc((placed / fy) * 100), meta: `${nf(placed)} of ${nf(fy)} students` },
          { label: 'Ken42 University placed', icon: 'target', value: `${L.placement.pct}%`, meta: `${L.placement.placed} placed · goal 90%`, metaTone: L.placement.pct >= 90 ? 'success' : 'danger', to: '/admin/placement/readiness' },
          { label: 'Median CTC', icon: 'wallet', value: `₹${ctc.toFixed(1)} LPA`, meta: `₹${ctcPrev.toFixed(1)} LPA last year`, metaTone: ctc >= ctcPrev ? 'success' : 'danger' },
          { label: 'Offers made', icon: 'check', value: nf(L.placement.offers), meta: `${L.placement.ready} ready · ${L.placement.coach} need coaching` },
        ],
        findings: [
          `**${pc((placed / fy) * 100)}** of the group’s final-year students are placed; Ken42 University is at **${L.placement.pct}%** against the **90%** goal.`,
          `Median CTC is **₹${ctc.toFixed(1)} LPA** (from ₹${ctcPrev.toFixed(1)}); Online fell to **₹${campus('onl').ctc} LPA**.`,
          `**${L.placement.coach}** unplaced students are below the readiness line and need coaching before the January drives.`,
        ],
        recs: [
          { action: 'Coach every unplaced student below the readiness line before the January drives', owner: 'Head of Placements', impact: '+6 to +8 pts placed (est.)', to: '/admin/placement/readiness' },
          { action: 'Bring twelve new recruiters for Pune and Online', owner: 'Head of Placements', impact: '+4 pts at Pune and Online (est.)' },
          { action: 'Capture higher studies and start-ups in the exit survey', owner: 'Head of Placements', impact: 'Makes progression measurable' },
        ],
        trend: { title: 'Placement rate by quarter (season resets in Q1)', points: HISTORY.placementRate as number[], labels: quarters((HISTORY.placementRate as number[]).length), target: 90, unit: '%' },
        compare: { title: 'Placed (%) vs last year (%) by campus', a: 'Placed (%)', b: 'Last year (%)', rows: C.map((c) => ({ name: CAMPUS_NAME[c.id as CampusId], a: r1((c.placed / c.finalYear) * 100), b: c.placedPrevPct })), unit: '%' },
        table: {
          cols: ['Campus', 'Final year', 'Placed', 'Median CTC', 'Status & note'],
          rows: C.map((c) => {
            const p = (c.placed / c.finalYear) * 100;
            return { name: CAMPUS_NAME[c.id as CampusId], sub: c.full, cells: [nf(c.finalYear), `${nf(c.placed)} (${pc(p)})`, `₹${c.ctc} LPA`], tone: tone(p >= c.placedPrevPct, p >= c.placedPrevPct - 5), note: `${p >= c.placedPrevPct ? '+' : '−'}${Math.abs(p - c.placedPrevPct).toFixed(1)} pts on last year` };
          }),
        },
        records: [{ title: 'Ken42 University programmes · readiness', cols: ['Programme', 'Final year', 'Placed', 'Placed %', 'Avg readiness', 'To reach 90%'], numFrom: 1, rows: L.placementRows.map((r) => [r.name, nf(r.finalYear), nf(r.placed), `${r.pct}%`, String(r.avg), String(r.need)]), to: { label: 'Open Placement readiness', to: '/admin/placement/readiness' } }],
        modules: [{ label: 'Placement readiness', to: '/admin/placement/readiness' }],
        source: 'Placement cell records and the group’s campus figures (sample)',
      };
    }
    case 'academic-performance': {
      const pass = sum(C, (c) => c.students * c.pass) / students;
      const passPrev = sum(C, (c) => c.studentsPrev * c.passPrev) / sum(C, (c) => c.studentsPrev);
      const att = sum(C, (c) => c.students * c.attendance) / students;
      const prog = sum(C, (c) => c.students * c.progression) / students;
      const rows = L.role === 'dept' ? PROGRAMMES.filter((p) => p.school === 'Computing') : PROGRAMMES;
      const below = sum(rows, (p) => p.belowMin);
      const hist = L.goalHistory('g-pass');
      const worst = [...C].sort((a, b) => a.pass - b.pass)[0];
      return {
        slug,
        eyebrow: 'Academic Performance & Progression · AY 2026–27',
        title: 'Academic performance & progression',
        period: 'Odd semester 2026-27',
        attendancePass: true,
        kpis: [
          { label: 'Pass rate', icon: 'exam', value: pc(pass), meta: `${pass >= passPrev ? '+' : '−'}${Math.abs(pass - passPrev).toFixed(1)} pts on last year`, metaTone: pass >= passPrev ? 'success' : 'danger' },
          { label: 'Average attendance', icon: 'attendance', value: pc(att), meta: 'Minimum 75%' },
          { label: 'Progression', icon: 'trend-up', value: pc(prog), meta: 'On time to next year' },
          { label: 'Below 75% attendance', icon: 'alert', value: nf(below), meta: L.role === 'dept' ? 'School of Computing' : `${rows.length} programmes`, tone: 'warning', to: '/admin/academics/attendance' },
        ],
        findings: [
          `The group pass rate is **${pc(pass)}** (${pass >= passPrev ? 'up' : 'down'} from ${pc(passPrev)}); **${worst.full}** is lowest at **${worst.pass}%**.`,
          `Pass rate follows attendance: see the analysis below. **${[...PROGRAMMES].sort((a, b) => a.attendance - b.attendance)[0].name}** has the lowest attendance (${[...PROGRAMMES].sort((a, b) => a.attendance - b.attendance)[0].attendance}%) and pass rate (${PASS_BY_PROGRAMME[[...PROGRAMMES].sort((a, b) => a.attendance - b.attendance)[0].id]}%).`,
          `**${nf(below)}** students are below 75% attendance with four weeks of classes left.`,
        ],
        recs: [
          { action: 'Send every student below 75% a personal recovery target, mentor copied', owner: 'Dean of Academics', impact: '+1 to +1.5 pts pass rate (est.)', to: '/admin/academics/attendance' },
          { action: 'Remedial slots in the ten courses with the most failures', owner: 'Controller of Examinations', impact: '+0.8 pts pass rate (est.)', to: '/admin/intel/exams' },
          { action: 'Review students at risk by driver and assign mentors', owner: 'Dean of Academics & HODs', impact: 'Fewer backlogs', to: '/admin/intel/academic?tab=risk' },
        ],
        trend: hist ? { title: 'Pass rate by quarter (%)', points: hist.map((v) => r1(v)), labels: quarters(hist.length), target: 88, unit: '%' } : undefined,
        compare: { title: 'Attendance (%) vs pass rate (%) by campus', a: 'Attendance (%)', b: 'Pass rate (%)', rows: C.map((c) => ({ name: CAMPUS_NAME[c.id as CampusId], a: c.attendance, b: c.pass })), unit: '%' },
        table: {
          cols: ['Campus', 'Pass rate', 'Attendance', 'Progression', 'Status & note'],
          rows: C.map((c) => ({ name: CAMPUS_NAME[c.id as CampusId], sub: c.full, cells: [`${c.pass}%`, `${c.attendance}%`, `${c.progression}%`], tone: tone(c.pass >= c.passPrev, c.pass >= 80), note: `${c.pass >= c.passPrev ? '+' : '−'}${Math.abs(c.pass - c.passPrev).toFixed(1)} pts pass on last year` })),
        },
        records: [{ title: L.role === 'dept' ? 'Programmes · School of Computing' : 'Programmes', cols: ['Programme', 'School', 'Learners', 'Attendance', 'Below 75%', 'Pass rate', 'CO attainment'], numFrom: 2, rows: rows.map((p) => [p.name, p.school, nf(p.learners), `${p.attendance}%`, nf(p.belowMin), PASS_BY_PROGRAMME[p.id] != null ? `${PASS_BY_PROGRAMME[p.id]}%` : '—', `${p.co}%`]), to: { label: 'Open Academic', to: '/admin/intel/academic' } }],
        modules: [
          { label: 'Academic', to: '/admin/intel/academic' },
          { label: 'Examinations', to: '/admin/intel/exams' },
        ],
        source: 'Attendance register, examination results and the group’s campus figures (sample)',
      };
    }
    case 'student-experience': {
      const ret = (sum(C, (c) => c.retained + retainedExtra(c.id)) / sum(C, (c) => c.cohort)) * 100;
      const fb = sum(PROGRAMMES, (p) => p.fb * p.learners) / sum(PROGRAMMES, (p) => p.learners);
      const lowFb = [...PROGRAMMES].sort((a, b) => a.fb - b.fb)[0];
      const hist = L.goalHistory('g-ret');
      const slaPct = L.sla.total ? (L.sla.within / L.sla.total) * 100 : null;
      return {
        slug,
        eyebrow: 'Student Experience & Retention · AY 2026–27',
        title: 'Student experience & retention',
        period: 'Odd semester 2026-27',
        kpis: [
          { label: 'Course feedback', icon: 'star', value: `${fb.toFixed(2)} / 5`, meta: `Lowest: ${lowFb.name} ${lowFb.fb}` },
          { label: 'First-year retention', icon: 'refresh', value: pc(ret), meta: 'Target 96%', metaTone: ret >= 96 ? 'success' : 'danger', to: '/admin/retention' },
          { label: 'Students at risk', icon: 'alert', value: nf(countsByTier('group').total), meta: `${pc((countsByTier('group').total / students) * 100)} of students`, tone: 'warning', to: '/admin/intel/academic?tab=risk' },
          { label: 'Requests within SLA', icon: 'support', value: slaPct == null ? '—' : pc(slaPct, 0), meta: L.sla.total ? `${L.sla.within} of ${L.sla.total} open or closed requests` : 'No requests in your scope', to: '/admin/requests' },
        ],
        findings: [
          `Course feedback averages **${fb.toFixed(2)} / 5**; **${lowFb.name}** is lowest at **${lowFb.fb}**.`,
          `First-year retention is **${pc(ret)}** against **96%**; Online holds **${atRisk('onl')}** of the **${countsByTier('group').total}** students at risk.`,
          slaPct == null ? 'No service requests in your scope yet.' : `**${pc(slaPct, 0)}** of service requests are within SLA (live from the service desk).`,
        ],
        recs: [
          { action: 'Mentor every flagged student within a week through the retention journey', owner: 'Dean of Academics', impact: 'Retention toward 96%', to: '/admin/retention' },
          { action: `Course review with the faculty of ${lowFb.name}`, owner: 'Dean of Academics & HOD', impact: 'Feedback above 4.0' },
          { action: 'Clear requests past SLA and fix the recurring topics', owner: 'Service desk leads', impact: 'SLA above 90%', to: '/admin/requests' },
        ],
        trend: hist ? { title: 'First-year retention by quarter (%)', points: hist.map((v) => r1(v)), labels: quarters(hist.length), target: 96, unit: '%' } : undefined,
        compare: { title: 'First-year retention (%) vs last year (%) by campus', a: 'Retention (%)', b: 'Last year (%)', rows: C.map((c) => ({ name: CAMPUS_NAME[c.id as CampusId], a: r1(((c.retained + retainedExtra(c.id)) / c.cohort) * 100), b: c.retentionPrev })), unit: '%' },
        table: {
          cols: ['Campus', 'Retention', 'At risk', 'Attendance', 'Status & note'],
          rows: CAMPUS_IDS.map((id) => {
            const c = campus(id);
            const r = ((c.retained + retainedExtra(c.id)) / c.cohort) * 100;
            return { name: CAMPUS_NAME[id], sub: c.full, cells: [pc(r), nf(atRisk(id)), `${c.attendance}%`], tone: tone(r >= 95, r >= 92), note: `${r >= c.retentionPrev ? '+' : '−'}${Math.abs(r - c.retentionPrev).toFixed(1)} pts on last year` };
          }),
        },
        records: [{ title: 'Course feedback by programme', cols: ['Programme', 'School', 'Learners', 'Feedback', 'Attendance'], numFrom: 2, rows: (L.role === 'dept' ? PROGRAMMES.filter((p) => p.school === 'Computing') : PROGRAMMES).map((p) => [p.name, p.school, nf(p.learners), p.fb.toFixed(1), `${p.attendance}%`]), to: { label: 'Open Retention', to: '/admin/retention' } }],
        modules: [
          { label: 'Retention', to: '/admin/retention' },
          { label: 'Support & Requests', to: '/admin/requests' },
        ],
        source: 'Course feedback, retention journey and the service desk (sample)',
      };
    }
    default:
      return null;
  }
}
