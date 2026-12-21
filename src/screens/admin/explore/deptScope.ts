/* eslint-disable @typescript-eslint/no-explicit-any */
import { CAMPUS, SCHOOLS } from '@/data/admin/group.sample';
import { FACULTY_POSTS } from '@/data/admin/institutionOps.sample';
import { PROGRAMMES } from '@/data/admin/intel.sample';
import { PASS_BY_PROGRAMME } from '@/data/admin/domains.sample';
import { countsByTier, isOpen, riskRowsNow } from '@/store/atRisk';
import type { Domain, DomainCard } from './domains';

/**
 * The Head of Department's Explore (Garima, final gaps (b)): cards, domain analysis, evidence and recommended actions in
 * the HOD's department scope, School of Computing (CS) at Ken42 University. Department figures are labelled apart from
 * the institution's benchmark ("CS: 85.4% · University: 84.0%"). Every figure is read from the same sample sources the
 * group view uses (group.sample, intel.sample, domains.sample, the at-risk store): one source per number.
 */
export const DEPT = { role: 'dept', inst: 'ku', id: 'comp', school: 'Computing', name: 'School of Computing', short: 'CS', instName: 'Ken42 University', scope: 'ku/comp' } as const;
export const isDeptScoped = (roleKey: string) => roleKey === DEPT.role;

const sum = <T,>(xs: T[], f: (x: T) => number) => xs.reduce((a, x) => a + f(x), 0);
const pc = (x: number, d = 1) => `${x.toFixed(d)}%`;
const nf = (x: number) => Math.round(x).toLocaleString('en-IN');
/** "CS: 85.4% · University: 84.0%" */
export const vs = (dept: string, uni: string) => `${DEPT.short}: ${dept} · University: ${uni}`;

/** The department's figures and Ken42 University's, side by side */
export function deptFacts() {
  const S = SCHOOLS as any[];
  const me = S.find((s) => s.id === DEPT.id);
  const ku = S.filter((s) => s.inst === DEPT.inst);
  const posts = FACULTY_POSTS[DEPT.id as keyof typeof FACULTY_POSTS] as any;
  const kuFac = sum(ku, (s) => s.faculty);
  const kuPosts = sum(ku, (s) => (FACULTY_POSTS as any)[s.id]?.sanctioned ?? s.faculty);
  const progs = PROGRAMMES.filter((p) => p.school === DEPT.school);
  const learners = sum(progs, (p) => p.learners);
  const withPass = progs.filter((p) => PASS_BY_PROGRAMME[p.id] != null);
  const kuCampus = (CAMPUS as any[]).filter((c) => c.inst === DEPT.inst);
  const kuStudents = sum(kuCampus, (c) => c.students);
  const rows = riskRowsNow().filter(isOpen);
  return {
    faculty: me.faculty as number,
    phdPct: (me.phd / me.faculty) * 100,
    kuPhdPct: (sum(ku, (s) => s.phd) / kuFac) * 100,
    open: (posts?.sanctioned ?? me.faculty) - me.faculty,
    kuOpen: kuPosts - kuFac,
    sanctioned: posts?.sanctioned ?? me.faculty,
    attrition: (posts?.attritionPct ?? 0) as number,
    kuAttrition: sum(ku, (s) => s.faculty * ((FACULTY_POSTS as any)[s.id]?.attritionPct ?? 0)) / kuFac,
    pubs: me.pubs as number,
    grants: me.grants as number,
    kuPubs: sum(ku, (s) => s.pubs),
    ratio: me.students / me.faculty,
    kuRatio: sum(ku, (s) => s.students) / kuFac,
    programmes: progs,
    learners,
    attendance: sum(progs, (p) => p.attendance * p.learners) / learners,
    kuAttendance: sum(kuCampus, (c) => c.attendance * c.students) / kuStudents,
    belowMin: sum(progs, (p) => p.belowMin),
    pass: withPass.length ? sum(withPass, (p) => PASS_BY_PROGRAMME[p.id] * p.learners) / sum(withPass, (p) => p.learners) : null,
    kuPass: sum(kuCampus, (c) => c.pass * c.students) / kuStudents,
    fb: sum(progs, (p) => p.fb * p.learners) / learners,
    atRisk: rows.filter((r: any) => r.dept === DEPT.id).length,
    kuAtRisk: countsByTier(DEPT.inst).total,
  };
}

/** Explore cards for the HOD: the headline figure in the department, with the University beside it */
export function scopeCard(c: DomainCard): DomainCard {
  const f = deptFacts();
  switch (c.slug) {
    case 'faculty-quality':
      return { ...c, desc: `${DEPT.name}: PhD-qualified faculty, attrition, open posts and publications, against Ken42 University.`, metric: vs(`${pc(f.phdPct)} PhD`, pc(f.kuPhdPct)), note: `${f.open} open posts in ${DEPT.short}`, noteTone: f.open > 5 ? 'warning' : 'success' };
    case 'academic-performance':
      return { ...c, desc: `${DEPT.name}: pass rate, attendance and the programmes with the most shortage, against Ken42 University.`, metric: vs(`${f.pass == null ? '—' : pc(f.pass)} pass`, pc(f.kuPass)), note: `${nf(f.belowMin)} ${DEPT.short} students below 75%`, noteTone: f.belowMin ? 'warning' : 'success' };
    case 'student-experience':
      return { ...c, desc: `${DEPT.name}: course feedback and students at risk, against Ken42 University.`, metric: vs(`${f.fb.toFixed(2)} / 5 feedback`, `${f.kuAtRisk} at risk`), note: `${f.atRisk} ${DEPT.short} students at risk`, noteTone: f.atRisk ? 'warning' : 'success' };
    default:
      return c;
  }
}

/**
 * A domain page in the department's scope: KPIs, analysis, recommended actions and records for CS, with Ken42
 * University as the labelled benchmark. Charts by campus or school stay as the benchmark and say so.
 */
export function scopeDomain(d: Domain): Domain {
  const f = deptFacts();
  const progRows = f.programmes;
  const base = { ...d, eyebrow: `${DEPT.name} · ${d.eyebrow}`, compare: { ...d.compare, title: `Benchmark · ${d.compare.title}` }, trend: d.trend ? { ...d.trend, title: `Benchmark (group) · ${d.trend.title}` } : undefined, table: { ...d.table, rows: d.table.rows.map((r) => ({ ...r, note: `Benchmark · ${r.note}` })) } };
  switch (d.slug) {
    case 'faculty-quality':
      return {
        ...base,
        kpis: [
          { label: 'PhD-qualified faculty', icon: 'student', value: pc(f.phdPct), meta: `University: ${pc(f.kuPhdPct)}` },
          { label: 'Open posts', icon: 'users', value: String(f.open), meta: `of ${f.sanctioned} sanctioned · University: ${f.kuOpen}`, tone: f.open > 5 ? 'warning' : undefined },
          { label: 'Annual attrition', icon: 'trend-down', value: pc(f.attrition), meta: `University: ${pc(f.kuAttrition)}`, metaTone: f.attrition > f.kuAttrition ? 'danger' : 'success' },
          { label: 'Scopus publications', icon: 'book', value: nf(f.pubs), meta: `₹${f.grants.toFixed(2)} Cr grants · University: ${nf(f.kuPubs)}` },
        ],
        findings: [
          `${DEPT.short} PhD-qualified faculty: **${pc(f.phdPct)}** (University: ${pc(f.kuPhdPct)}).`,
          `${DEPT.short} has **${f.open}** of ${f.sanctioned} sanctioned posts open and attrition of **${pc(f.attrition)}** (University: ${pc(f.kuAttrition)}).`,
          `${DEPT.short} carries **${f.ratio.toFixed(1)}** students per faculty member (University: ${f.kuRatio.toFixed(1)}).`,
        ],
        recs: [
          { action: `Fill the ${f.open} open ${DEPT.short} posts with PhD holders first`, owner: 'Head of Computing', impact: `${DEPT.short} PhD share up (est.)`, to: '/admin/rankings/capacity?school=comp' },
          { action: `Load review for ${DEPT.short} faculty above the norm`, owner: 'Head of Computing', impact: `${DEPT.short} attrition toward the University's`, to: '/admin/people/faculty' },
        ],
        records: d.records.map((r) => ({ ...r, title: `${r.title} · ${DEPT.name}`, rows: r.rows.filter((row) => row[0] === DEPT.name) })),
      };
    case 'academic-performance':
      return {
        ...base,
        kpis: [
          { label: 'Pass rate', icon: 'exam', value: f.pass == null ? '—' : pc(f.pass), meta: `University: ${pc(f.kuPass)}` },
          { label: 'Average attendance', icon: 'attendance', value: pc(f.attendance), meta: `University: ${pc(f.kuAttendance)} · minimum 75%` },
          { label: 'Programmes', icon: 'book', value: String(progRows.length), meta: `${nf(f.learners)} learners in ${DEPT.short}` },
          { label: 'Below 75% attendance', icon: 'alert', value: nf(f.belowMin), meta: DEPT.name, tone: 'warning', to: '/admin/academics/attendance' },
        ],
        findings: [
          `${DEPT.short} pass rate: **${f.pass == null ? 'not recorded' : pc(f.pass)}** (University: ${pc(f.kuPass)}).`,
          `${DEPT.short} attendance averages **${pc(f.attendance)}** (University: ${pc(f.kuAttendance)}); **${nf(f.belowMin)}** ${DEPT.short} students are below 75%.`,
          `Lowest ${DEPT.short} attendance: **${[...progRows].sort((a, b) => a.attendance - b.attendance)[0]?.name}** (${[...progRows].sort((a, b) => a.attendance - b.attendance)[0]?.attendance}%).`,
        ],
        recs: [
          { action: `Send every ${DEPT.short} student below 75% a personal recovery target, mentor copied`, owner: 'Head of Computing', impact: `${DEPT.short} pass rate up (est.)`, to: '/admin/academics/attendance' },
          { action: `Review ${DEPT.short} students at risk by driver and assign mentors`, owner: 'Head of Computing', impact: 'Fewer backlogs', to: '/admin/intel/academic?tab=risk' },
        ],
      };
    case 'student-experience':
      return {
        ...base,
        kpis: [
          { label: 'Course feedback', icon: 'star', value: `${f.fb.toFixed(2)} / 5`, meta: `${DEPT.short} programmes` },
          { label: 'Students at risk', icon: 'alert', value: nf(f.atRisk), meta: `University: ${nf(f.kuAtRisk)}`, tone: 'warning', to: '/admin/intel/academic?tab=risk' },
          ...d.kpis.filter((k) => k.label === 'First-year retention').map((k) => ({ ...k, label: 'First-year retention (University)', meta: 'No department figure in the data; University benchmark' })),
          ...d.kpis.filter((k) => k.label === 'Requests within SLA'),
        ],
        findings: [
          `${DEPT.short} course feedback averages **${f.fb.toFixed(2)} / 5** across ${progRows.length} programmes.`,
          `**${f.atRisk}** ${DEPT.short} students are flagged at risk (University: ${f.kuAtRisk}).`,
          'First-year retention is recorded by campus, not by department: the University figure is shown as the benchmark.',
        ],
        recs: [
          { action: `Mentor every flagged ${DEPT.short} student within a week`, owner: 'Head of Computing', impact: `${DEPT.short} students at risk down`, to: '/admin/intel/academic?tab=risk' },
          { action: `Course review with the ${DEPT.short} faculty of the lowest-rated programme`, owner: 'Head of Computing', impact: 'Feedback above 4.0' },
        ],
      };
    default:
      return d;
  }
}
