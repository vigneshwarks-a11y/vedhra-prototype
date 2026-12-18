/* eslint-disable @typescript-eslint/no-explicit-any */
import { INSTX, NIRF_PARAMS } from '@/data/admin/group.sample';
import { onRankingApproved, programmeOf, evidenceOf } from '@/screens/admin/journeys/ranking/rankingJourney';

/**
 * The Ranking and Accreditation Agent for every framework the review names ("NIRF, NAAC, NBA, QS and THE, with the
 * applicable methodology for each"). NIRF uses Rubina's full strategy; the others are planned here with the same
 * steps: methodology, parameter-wise performance, peer benchmark, missing evidence, impact of interventions, short- and
 * long-term initiatives, investment, owners and monitoring of evidence readiness. Ken42 University figures.
 */
export type Param = { id: string; name: string; weight: string; today: number; target: number; peer: number; max: number; evidence: string };
export type Init = { name: string; term: 'Short term' | 'Long term'; param: string; cost: number; gain: number; owner: string };
export type FwMetric = { label: string; unit?: string; baseline: number; target: number };
export type Framework = { id: string; full: string; scope: string; method: string; unit: string; today: string; goal: string; deadline: string; params: Param[]; inits: Init[]; readiness: [number, number]; metric: FwMetric; sample?: boolean };
/** Weighted overall from criteria scored out of 100 with % weights (QS, THE) */
const weighted = (ps: Param[], k: 'today' | 'target') => Math.round(ps.reduce((x, p) => x + (p[k] * parseFloat(p.weight)) / 100, 0) * 10) / 10;

const NAAC = INSTX.ku.naac;
export const FRAMEWORKS: Record<string, Framework> = {
  NIRF: {
    id: 'NIRF',
    full: 'NIRF University ranking',
    scope: 'Ken42 University',
    method: 'Five parameters, scored out of 100 and weighted; data submitted each year in the NIRF data window (January).',
    unit: 'score',
    today: `${INSTX.ku.nirf.today} (rank ${INSTX.ku.nirf.predicted})`,
    goal: `${INSTX.ku.nirf.goal} (${INSTX.ku.nirf.goalLabel.toLowerCase()})`,
    deadline: 'Data window closes in January',
    params: (NIRF_PARAMS as any[]).map((p) => ({ id: p.id, name: p.name, weight: `${p.weight}%`, today: p.today, target: p.kaiTarget, peer: Math.round((p.today / (p.peer / 100)) * 10) / 10, max: p.weight, evidence: '' })),
    // The same initiatives as the Chairman's ranking strategy (Agentic Tasks), with their owners
    inits: [
      { name: 'Link 38 Scopus-indexed papers to author IDs', term: 'Short term', param: 'RPC', cost: 0.02, gain: 0.9, owner: 'Prof. Farhan Qureshi, Dean of Research' },
      { name: 'Add PhD faculty data for 2 programmes', term: 'Short term', param: 'TLR', cost: 0, gain: 0.6, owner: 'Dr. Suresh Rao, Head of Computing' },
      { name: 'Median salary data from placement records', term: 'Short term', param: 'GO', cost: 0, gain: 0.5, owner: 'Ms. Nandini Shetty, Placement Head' },
      { name: 'Sustainability and accessibility evidence', term: 'Short term', param: 'OI', cost: 0.03, gain: 0.3, owner: 'IQAC (Prof. Lakshmi Rao, Dean of Academics)' },
      { name: 'Alumni and employer perception survey', term: 'Short term', param: 'PR', cost: 0.05, gain: 0.3, owner: 'Ms. Nandini Shetty, Placement Head' },
      { name: 'Research incentive and publication support scheme', term: 'Long term', param: 'RPC', cost: 0.85, gain: 1.4, owner: 'Prof. Farhan Qureshi, Dean of Research' },
      { name: 'Hire 18 PhD faculty in Computing and Engineering', term: 'Long term', param: 'TLR', cost: 3.2, gain: 1.2, owner: 'Prof. Lakshmi Rao, Dean of Academics' },
    ],
    readiness: [31, 40],
    metric: { label: 'NIRF score (predicted)', baseline: INSTX.ku.nirf.today, target: INSTX.ku.nirf.goal },
  },
  NAAC: {
    id: 'NAAC',
    full: 'NAAC accreditation',
    scope: 'Ken42 University',
    method: 'Seven criteria (1,000 points for universities) graded on a 4-point CGPA; about 70% from quantitative metrics checked by NAAC, 30% from the peer-team visit.',
    unit: 'CGPA',
    today: `${NAAC.today} (${NAAC.grade})`,
    goal: NAAC.goal,
    deadline: NAAC.cycle,
    params: [
      { id: 'C1', name: 'Curricular aspects', weight: '150', today: 3.1, target: 3.4, peer: 3.3, max: 4, evidence: 'Feedback action-taken reports for 2023-24' },
      { id: 'C2', name: 'Teaching-learning and evaluation', weight: '200', today: 2.9, target: 3.3, peer: 3.2, max: 4, evidence: 'Teacher qualifications (2.4.2): 58% PhD; needs 65%' },
      { id: 'C3', name: 'Research, innovations and extension', weight: '250', today: 2.6, target: 3.1, peer: 3.0, max: 4, evidence: '38 papers not linked to author IDs; extension activity reports' },
      { id: 'C4', name: 'Infrastructure and learning resources', weight: '100', today: 3.2, target: 3.4, peer: 3.3, max: 4, evidence: 'Library usage logs' },
      { id: 'C5', name: 'Student support and progression', weight: '100', today: 3.0, target: 3.3, peer: 3.2, max: 4, evidence: 'Placement and higher-studies proof for 2025 batch' },
      { id: 'C6', name: 'Governance, leadership and management', weight: '100', today: 3.1, target: 3.3, peer: 3.2, max: 4, evidence: 'IQAC minutes for 4 quarters' },
      { id: 'C7', name: 'Institutional values and best practices', weight: '100', today: 3.0, target: 3.2, peer: 3.1, max: 4, evidence: 'Green and gender audit reports' },
    ],
    inits: [
      { name: 'Link 38 Scopus papers and file extension reports', term: 'Short term', param: 'C3', cost: 0.05, gain: 0.08, owner: 'Prof. Farhan Qureshi, Dean of Research' },
      { name: 'Collect placement and higher-studies proof', term: 'Short term', param: 'C5', cost: 0.02, gain: 0.05, owner: 'Ms. Nandini Shetty, Placement Head' },
      { name: 'IQAC minutes and audits in the SSR format', term: 'Short term', param: 'C6', cost: 0.01, gain: 0.04, owner: 'IQAC (Prof. Lakshmi Rao, Dean of Academics)' },
      { name: 'Hire 18 PhD faculty (teacher qualifications)', term: 'Long term', param: 'C2', cost: 1.2, gain: 0.12, owner: 'Prof. Lakshmi Rao, Dean of Academics' },
      { name: 'Research incentive scheme', term: 'Long term', param: 'C3', cost: 0.6, gain: 0.1, owner: 'Prof. Farhan Qureshi, Dean of Research' },
    ],
    readiness: [146, 212],
    metric: { label: 'NAAC CGPA (predicted)', baseline: NAAC.today, target: 3.26 },
  },
  NBA: {
    id: 'NBA',
    full: 'NBA programme accreditation (B.Tech Computer Science, Tier I)',
    scope: 'B.Tech Computer Science, Ken42 University',
    method: 'Ten criteria, 1,000 points per programme; 750+ with no criterion below 60% gives 6 years, 600+ gives 3 years. Outcome-based: course and programme outcomes must be measured.',
    unit: 'points',
    today: '688 (self-assessed)',
    goal: '750+ (6 years)',
    deadline: 'SAR due 15 Mar 2027',
    params: [
      { id: '1', name: 'Vision, mission and programme objectives', weight: '50', today: 42, target: 45, peer: 44, max: 50, evidence: '' },
      { id: '2', name: 'Curriculum and teaching-learning', weight: '100', today: 78, target: 85, peer: 82, max: 100, evidence: 'Mapping of electives to outcomes' },
      { id: '3', name: 'Course and programme outcomes', weight: '175', today: 112, target: 140, peer: 135, max: 175, evidence: 'Attainment calculations for 2 batches' },
      { id: '4', name: 'Student performance', weight: '100', today: 71, target: 78, peer: 76, max: 100, evidence: '' },
      { id: '5', name: 'Faculty information and contributions', weight: '200', today: 138, target: 155, peer: 150, max: 200, evidence: 'Faculty cadre ratio proof' },
      { id: '6', name: 'Facilities and technical support', weight: '80', today: 66, target: 70, peer: 68, max: 80, evidence: '' },
      { id: '7', name: 'Continuous improvement', weight: '75', today: 44, target: 58, peer: 55, max: 75, evidence: 'Action taken on outcome gaps' },
      { id: '8', name: 'First-year academics', weight: '50', today: 38, target: 42, peer: 41, max: 50, evidence: '' },
      { id: '9', name: 'Student support systems', weight: '50', today: 40, target: 43, peer: 42, max: 50, evidence: 'Mentoring records' },
      { id: '10', name: 'Governance and financial resources', weight: '120', today: 59, target: 90, peer: 85, max: 120, evidence: 'Budget utilisation for the department' },
    ],
    inits: [
      { name: 'Outcome attainment for two batches (KAI computes from marks)', term: 'Short term', param: '3', cost: 0.02, gain: 28, owner: 'Dr. Suresh Rao, Head of Computing' },
      { name: 'Department budget and utilisation records', term: 'Short term', param: '10', cost: 0.01, gain: 24, owner: 'Ms. Priya Nair, Finance Head' },
      { name: 'Action-taken reports on outcome gaps', term: 'Short term', param: '7', cost: 0.01, gain: 14, owner: 'Dr. Suresh Rao, Head of Computing' },
      { name: 'Faculty cadre ratio: 2 professors, 3 associate professors', term: 'Long term', param: '5', cost: 0.9, gain: 17, owner: 'Prof. Lakshmi Rao, Dean of Academics' },
    ],
    readiness: [64, 92],
    metric: { label: 'NBA points (self-assessed)', baseline: 688, target: 750 },
    sample: true,
  },
  QS: {
    id: 'QS',
    full: 'QS World University Rankings',
    scope: 'Ken42 University',
    method: 'Nine indicators: academic reputation 30%, citations per faculty 20%, employer reputation 15%, faculty-student ratio 10%, and 5% each for international faculty, international students, international research network, employment outcomes and sustainability.',
    unit: 'score',
    today: 'Not ranked (estimated 1201–1400)',
    goal: 'Enter the 1001–1200 band by 2029',
    deadline: 'Data submission each February',
    params: [
      { id: 'AR', name: 'Academic reputation', weight: '30%', today: 4.1, target: 6.5, peer: 7.2, max: 100, evidence: 'Academic contacts list for the survey' },
      { id: 'CF', name: 'Citations per faculty', weight: '20%', today: 6.8, target: 11, peer: 12.5, max: 100, evidence: 'Author IDs for 38 papers' },
      { id: 'ER', name: 'Employer reputation', weight: '15%', today: 9.4, target: 14, peer: 15, max: 100, evidence: 'Employer contacts for the survey' },
      { id: 'FS', name: 'Faculty-student ratio', weight: '10%', today: 21, target: 24, peer: 23, max: 100, evidence: '' },
      { id: 'IF', name: 'International faculty', weight: '5%', today: 2.1, target: 5, peer: 6, max: 100, evidence: '' },
      { id: 'IS', name: 'International students', weight: '5%', today: 1.4, target: 3, peer: 4, max: 100, evidence: '' },
      { id: 'IRN', name: 'International research network', weight: '5%', today: 8.5, target: 14, peer: 15, max: 100, evidence: 'Co-authorship records' },
      { id: 'EO', name: 'Employment outcomes', weight: '5%', today: 22, target: 30, peer: 31, max: 100, evidence: 'Alumni outcomes' },
      { id: 'SU', name: 'Sustainability', weight: '5%', today: 12, target: 25, peer: 22, max: 100, evidence: 'Sustainability report' },
    ],
    inits: [
      { name: 'Submit academic and employer contacts for the surveys', term: 'Short term', param: 'AR', cost: 0.03, gain: 1.4, owner: 'Prof. Anil Deshpande, Vice-Chancellor' },
      { name: 'Link papers to author IDs; Scopus profile clean-up', term: 'Short term', param: 'CF', cost: 0.02, gain: 0.9, owner: 'Prof. Farhan Qureshi, Dean of Research' },
      { name: 'Publish a sustainability report', term: 'Short term', param: 'SU', cost: 0.05, gain: 0.6, owner: 'IQAC (Prof. Lakshmi Rao, Dean of Academics)' },
      { name: 'International faculty and research partnerships', term: 'Long term', param: 'IRN', cost: 1.6, gain: 1.8, owner: 'Prof. Anil Deshpande, Vice-Chancellor' },
    ],
    readiness: [5, 12],
    metric: { label: 'QS overall (KAI estimate)', baseline: 0, target: 0 },
    sample: true,
  },
  THE: {
    id: 'THE',
    full: 'Times Higher Education World University Rankings',
    scope: 'Ken42 University',
    method: 'Five pillars (methodology 3.0): teaching 29.5%, research environment 29%, research quality 30%, international outlook 7.5%, industry 4%. Needs 1,000+ research outputs over five years to be ranked.',
    unit: 'score',
    today: 'Not eligible yet (612 outputs in 5 years)',
    goal: 'Eligible and ranked by 2030',
    deadline: 'Data portal opens each January',
    params: [
      { id: 'TE', name: 'Teaching', weight: '29.5%', today: 18, target: 22, peer: 24, max: 100, evidence: 'Doctorates awarded, staff-student ratio' },
      { id: 'RE', name: 'Research environment', weight: '29%', today: 9, target: 13, peer: 14, max: 100, evidence: 'Research income records' },
      { id: 'RQ', name: 'Research quality', weight: '30%', today: 21, target: 30, peer: 33, max: 100, evidence: 'Outputs: 612 of 1,000 needed' },
      { id: 'IO', name: 'International outlook', weight: '7.5%', today: 15, target: 22, peer: 25, max: 100, evidence: '' },
      { id: 'IN', name: 'Industry', weight: '4%', today: 31, target: 38, peer: 36, max: 100, evidence: 'Industry income and patents (9)' },
    ],
    inits: [
      { name: 'Grow research output to 1,000 in 5 years (eligibility)', term: 'Long term', param: 'RQ', cost: 2.2, gain: 6, owner: 'Prof. Farhan Qureshi, Dean of Research' },
      { name: 'Record research and industry income properly', term: 'Short term', param: 'RE', cost: 0.02, gain: 1.5, owner: 'Ms. Priya Nair, Finance Head' },
      { name: 'International co-authorship programme', term: 'Long term', param: 'IO', cost: 0.8, gain: 2, owner: 'Prof. Anil Deshpande, Vice-Chancellor' },
    ],
    readiness: [3, 9],
    metric: { label: 'Research outputs in 5 years (THE needs 1,000)', baseline: 612, target: 1000 },
    sample: true,
  },
};
FRAMEWORKS.QS.metric = { label: 'QS overall (KAI estimate)', baseline: weighted(FRAMEWORKS.QS.params, 'today'), target: weighted(FRAMEWORKS.QS.params, 'target') };
export const fwOf = (p: any) => FRAMEWORKS[p.framework ?? 'NIRF'] ?? FRAMEWORKS.NIRF;
export const rankingFw = {
  plan: (p: any) => {
    const f = fwOf(p);
    return [`Load the ${f.id} methodology and our last result`, 'Score each criterion today', 'Compare with peer institutions', 'Find missing evidence', 'Estimate the effect of initiatives and the investment', 'Assign owners and set up monitoring'];
  },
  toolLines: (p: any) => {
    const f = fwOf(p);
    return [`${f.id}: ${f.params.length} criteria; today ${f.today}`, `Largest gap: ${[...f.params].sort((a, b) => (b.target - b.today) / b.max - (a.target - a.today) / a.max)[0].name}`, `${f.params.filter((x) => x.evidence).length} criteria have missing evidence`, `${f.inits.length} initiatives, ₹${f.inits.reduce((x, i) => x + i.cost, 0).toFixed(2)} Cr`, `Evidence ready ${f.readiness[0]} of ${f.readiness[1]}`];
  },
  title: (p: any) => `${fwOf(p).full} · strategy`,
  findings: (p: any) => {
    const f = fwOf(p);
    const gaps = [...f.params].sort((a, b) => (b.target - b.today) / b.max - (a.target - a.today) / a.max).slice(0, 2);
    return [`${f.full}: today ${f.today}; goal ${f.goal}.`, `Largest gaps: ${gaps.map((g) => g.name.toLowerCase()).join(' and ')}.`, `Evidence ready: ${f.readiness[0]} of ${f.readiness[1]} items. ${f.deadline}.`];
  },
  /** Chairman (or VC) approved the strategy: the VC's objective carries the score; the VC then requests evidence */
  onApprove: (p: any, t: any, plan?: { need: number; horizon: number; chosen: { name: string; param: string; gain: number; owner: string }[] }) => {
    const f = fwOf(p);
    const nirf = f.id === 'NIRF';
    onRankingApproved({
      taskId: t.id,
      framework: f.id,
      topic: nirf ? `NIRF to the top ${p.targetRank ?? 100}` : `${f.id}: ${f.goal}`,
      metric: nirf && plan ? { ...f.metric, target: plan.need } : f.metric,
      initiatives: (nirf && plan ? plan.chosen : f.inits).map((i) => ({ name: i.name, param: i.param, gain: i.gain, owner: i.owner })),
    });
  },
  /** Where the approved programme stands: predicted score and each evidence owner */
  progress: (p: any): string[] => {
    const f = fwOf(p);
    const prog = programmeOf(f.id);
    if (!prog?.metric) return ['Not approved yet. Once approved, the Vice-Chancellor is accountable and requests evidence from the owners; progress shows here.'];
    const ev = evidenceOf(prog.id);
    return [
      `${prog.metric.label}: ${prog.metric.current} against ${prog.metric.target} (from ${prog.metric.baseline}).`,
      ev.length ? `${ev.filter((e) => e.status === 'done').length} of ${ev.length} evidence owners have delivered; ${ev.filter((e) => e.status !== 'done').map((e) => e.title).slice(0, 3).join('; ')}${ev.length > 3 ? ' …' : ''}` : 'The Vice-Chancellor has not requested evidence yet.',
    ];
  },
  assign: (p: any): [string, string][] => {
    const f = fwOf(p);
    const by = new Map<string, string[]>();
    for (const i of f.inits) by.set(i.owner, [...(by.get(i.owner) ?? []), i.name]);
    return [['Prof. Anil Deshpande, Vice-Chancellor', `Accountable for the ${f.id} goal: ${f.goal}`], ...[...by.entries()].filter(([o]) => !/Vice-Chancellor/.test(o)).map(([o, xs]) => [o, xs.join('; ')] as [string, string])];
  },
};
