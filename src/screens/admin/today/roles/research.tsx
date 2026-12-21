import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import type { AdminRole } from '@/screens/admin/adminRole';
import { ForYouWork } from '@/screens/admin/assign/ForYouWork';
import { assignmentsNow, dueLabel, heldBy, metricProgress, originChip, shortName, whereLabel } from '@/screens/admin/assign/assignStore';
import { researchMeasures } from '@/screens/admin/journeys/ranking/rankingJourney';
import { CITES, FACULTY, PUB_TARGET, RESEARCH, RESEARCH_DEPTS, RESEARCH_FACULTY, RESEARCH_RPC, RPC_PARTS, deptName, deptTarget, type RDept } from '@/screens/admin/journeys/ranking/researchData';
import { InsightTable } from '@/screens/admin/proactive/InsightTable';
import { daysUntil, nirfKu } from '@/screens/admin/proactive/metrics';
import { homeInsights } from '@/screens/admin/proactive/RoleInsights';
import { startAgent, useResearchInsightRows } from '@/screens/admin/roles/ResearchPages';
import type { AskRule, BriefCard, BriefItem, Dimension, KpiDef, MetricDef, ReportDef, Scope, TodayConfig } from '@/screens/shared/today/types';
import { adminHooks, alertsReport, followedItems, savedViewsTab } from './common';
import { light, n, UPDATED } from '../vcData';

/**
 * Dean of Research's Today (Rubina's VC command centre, adapted to the role). Everything the old Research Home showed
 * is here: Publications this year, Grants, Citations and NIRF research (RPC) tiles (KPIs), KAI insights (report and
 * brief) and Assigned to you (report). Owner: Prof. Farhan Qureshi. One source: researchData.ts (Ken42 University: 212
 * publications, the group data's research figures) and the research plan's metric when the Research Productivity
 * Agent's plan is approved. Drill-downs open the Research dashboard, NIRF research gaps, Assign and Progress pages.
 */

const R = {
  dashboard: '/admin/research/dashboard',
  gaps: '/admin/research/gaps',
  assign: '/admin/research/assign',
  fixLinks: '/admin/research/assign?fix=PU',
  progress: '/admin/research/progress',
  rankings: '/admin/rankings',
  tasks: '/admin/assigned?tab=mine',
  alerts: '/admin/assigned?tab=alerts',
};
const SOURCE = 'Scopus sync · research office (Ken42 University)';
const SCOPES: Scope[] = [{ id: 'ku', label: 'Ken42 University', words: ['ken42 university', 'the university', 'overall'] }];

/** Publication output (published papers; tasks never add to it), evidence readiness (papers linked) and task completion: one source, researchMeasures */
function now() {
  const m = researchMeasures(assignmentsNow());
  return { pubs: m.pubs, target: m.target, linked: m.linked, unlinked: m.unlinked, plan: m.plan, act: m.act, tasks: m.tasks, delivered: m.tasksDone };
}
const perFac = (d: RDept) => d.pubs / d.faculty;
const statusOf = (d: RDept) => (perFac(d) < 0.8 ? 'Gap' : d.pubs < deptTarget(d) ? 'Behind share' : 'On track');

/* ── KPI cards (Research Pulse): the old Home's four tiles first ── */
const KPIS: KpiDef[] = [
  {
    id: 'pubs',
    label: 'Publication output',
    icon: 'book',
    pillar: 'Publications',
    subtitle: 'Scopus-indexed papers against the target, and last year',
    get: () => {
      const x = now();
      return { value: n(x.pubs), change: `${x.pubs >= RESEARCH.pubsPrev ? '+' : '−'}${Math.abs(((x.pubs - RESEARCH.pubsPrev) / RESEARCH.pubsPrev) * 100).toFixed(0)}% YoY`, changeTone: x.pubs >= RESEARCH.pubsPrev ? 'success' : 'danger', target: `target ${x.target} · ${RESEARCH.pubsPrev} last year`, progress: (x.pubs / x.target) * 100, light: light((x.pubs / x.target) * 100, 90, 70), source: SOURCE, updated: UPDATED, to: R.progress };
    },
  },
  {
    id: 'grants',
    label: 'Grants',
    icon: 'wallet',
    pillar: 'Grants & funding',
    subtitle: 'Funded research grants (₹ Cr) against last year',
    get: () => ({ value: `₹${RESEARCH.grants} Cr`, change: `${RESEARCH.grants >= RESEARCH.grantsPrev ? '+' : '−'}${Math.abs(((RESEARCH.grants - RESEARCH.grantsPrev) / RESEARCH.grantsPrev) * 100).toFixed(0)}% YoY`, changeTone: RESEARCH.grants >= RESEARCH.grantsPrev ? 'success' : 'danger', target: `₹${RESEARCH.grantsPrev} Cr last year`, progress: Math.min(100, (RESEARCH.grants / 6) * 100), light: RESEARCH.grants >= RESEARCH.grantsPrev ? 'green' : 'amber', source: 'Research office · grants register', updated: UPDATED, to: R.dashboard }),
  },
  {
    id: 'citations',
    label: 'Citations (Scopus)',
    icon: 'chart',
    pillar: 'Quality & impact',
    subtitle: 'Scopus citations and patents',
    get: () => ({ value: n(CITES), change: `${(CITES / RESEARCH.pubs).toFixed(1)} per paper`, changeTone: 'info', target: `${RESEARCH.patents} patents`, progress: Math.min(100, (CITES / RESEARCH.pubs / 12) * 100), light: 'amber', source: SOURCE, updated: UPDATED, to: R.dashboard }),
  },
  {
    id: 'rpc',
    label: 'NIRF research (RPC)',
    icon: 'trophy',
    pillar: 'NIRF research',
    subtitle: 'Research and professional practice score out of 30, against KAI’s target',
    get: () => ({ value: `${RESEARCH_RPC.today} of 30`, change: `gap ${(RESEARCH_RPC.target - RESEARCH_RPC.today).toFixed(1)}`, changeTone: 'warning', target: `KAI target ${RESEARCH_RPC.target} · top-10 average ${RESEARCH_RPC.peer}`, progress: (RESEARCH_RPC.today / RESEARCH_RPC.target) * 100, light: 'amber', source: 'Rankings · KAI estimate (not an official score)', updated: UPDATED, to: R.gaps }),
  },
  {
    id: 'unlinked',
    label: 'Evidence readiness: not linked',
    icon: 'file',
    pillar: 'NIRF research',
    subtitle: 'Papers to link to Scopus author IDs before the NIRF data window closes',
    get: () => {
      const x = now();
      return { value: n(x.unlinked), change: `NIRF data in ${daysUntil(nirfKu().due)}d`, changeTone: x.unlinked ? 'danger' : 'success', target: `${n(x.linked)} of ${n(RESEARCH.pubs)} papers linked`, progress: (x.linked / RESEARCH.pubs) * 100, light: x.unlinked > 20 ? 'red' : x.unlinked ? 'amber' : 'green', source: 'Publications · Scopus export, 14 Dec', updated: UPDATED, to: R.dashboard };
    },
  },
  {
    id: 'per-faculty',
    label: 'Papers per faculty',
    icon: 'user',
    pillar: 'Publications',
    subtitle: 'Publications per faculty member, and departments under 0.8',
    get: () => {
      const x = now();
      const per = x.pubs / FACULTY;
      const gaps = RESEARCH_DEPTS.filter((d) => perFac(d) < 0.8).length;
      return { value: per.toFixed(2), change: `${gaps} depts under 0.8`, changeTone: gaps ? 'warning' : 'success', target: `${n(FACULTY)} faculty · target ${(x.target / FACULTY).toFixed(2)}`, progress: (per / (x.target / FACULTY)) * 100, light: light(per, x.target / FACULTY, 0.8), source: 'Research dashboard · Scopus and faculty records', updated: UPDATED, to: R.dashboard };
    },
  },
  {
    id: 'tasks',
    label: 'Task completion',
    icon: 'check',
    pillar: 'Plan & tasks',
    subtitle: 'Tasks with faculty and departments, delivered against assigned',
    get: () => {
      const x = now();
      return x.tasks.length
        ? { value: `${x.delivered} of ${x.tasks.length}`, change: x.plan ? 'Plan approved' : 'No plan yet', changeTone: x.plan ? 'success' : 'warning', target: 'tasks with faculty and departments', progress: (x.delivered / x.tasks.length) * 100, light: light((x.delivered / x.tasks.length) * 100, 80, 40), source: 'Tasks · research plan', updated: 'Live', to: R.progress }
        : { value: '0 assigned', change: x.plan ? 'Plan approved' : 'No plan yet', changeTone: 'warning', target: 'Plan with KAI, then assign tasks to faculty and departments', progress: 0, light: 'amber', source: 'Tasks · research plan', updated: 'Live', to: R.assign };
    },
  },
];

/* ── Reports ── */
function InsightsWidget() {
  const { rows, toast } = useResearchInsightRows(4);
  return (
    <>
      <InsightTable rows={rows} label="KAI insights" />
      {toast}
    </>
  );
}
const byGap = () => [...RESEARCH_DEPTS].sort((a, b) => perFac(a) - perFac(b));

function reports(): ReportDef[] {
  return [
    {
      id: 'insights',
      title: 'KAI insights',
      pillar: 'NIRF research',
      subtitle: 'From today’s figures: evidence, impact, who acts and when it escalates',
      defaultSpan: 4,
      defaultHeight: 'tall',
      get: () => {
        const x = now();
        const alerts = homeInsights('research').slice(0, 4);
        const rows: [string, string, string][] = [...alerts.map((v) => [v.alert.title, v.alert.ladder[0].name.split(',')[0], v.alert.kindLabel] as [string, string, string]), [`${x.unlinked} papers are not linked to Scopus author IDs`, 'Prof. Farhan Qureshi', '→ VC, 8 Jan'], [x.plan ? `Research plan approved: track the ${x.target}-paper target` : `Output is ${x.pubs} papers against the ${x.target} target`, 'Prof. Farhan Qureshi', x.plan ? 'VC, monthly report' : '→ VC, Jan review']];
        return {
          sub: `${rows.length} from today’s figures`,
          pill: { text: String(rows.length), tone: 'warning' },
          summary: `${rows.length} KAI insights; the first: ${rows[0][0]}.`,
          table: { columns: ['Insight', 'Responsible', 'Escalation'], rows, rowTo: [...alerts.map((v) => `${R.alerts}&alert=${v.alert.id}`), R.fixLinks, x.plan ? R.progress : R.dashboard] },
          visual: { kind: 'custom', render: () => <InsightsWidget /> },
          more: { label: 'All KAI alerts', to: R.alerts },
          source: 'Research dashboard · KAI alerts',
          updated: 'Today 08:00',
        };
      },
    },
    {
      id: 'pubs-vs-target',
      title: 'Publications vs target by department',
      pillar: 'Publications',
      subtitle: 'Each department’s papers against its share of the target, furthest behind first',
      defaultSpan: 2,
      get: () => {
        const rows = byGap();
        return {
          sub: `Share of ${PUB_TARGET} in proportion to faculty`,
          summary: `${rows.filter((d) => statusOf(d) !== 'On track').length} of ${rows.length} departments are behind their share; ${rows[0].name} has the lowest output per faculty (${perFac(rows[0]).toFixed(2)}).`,
          table: { columns: ['Department', 'Faculty', 'Publications', 'Per faculty', 'Share of 300', 'Status'], rows: rows.map((d) => [d.name, d.faculty, d.pubs, perFac(d).toFixed(2), deptTarget(d), statusOf(d)]), rowTo: rows.map(() => R.dashboard) },
          visual: { kind: 'progress', items: rows.map((d) => ({ label: d.name, pill: statusOf(d), display: `${d.pubs} of ${deptTarget(d)}`, pct: Math.min(100, (d.pubs / deptTarget(d)) * 100), light: statusOf(d) === 'Gap' ? 'red' : statusOf(d) === 'Behind share' ? 'amber' : 'green', note: `${perFac(d).toFixed(2)} per faculty · ${d.unlinked} not linked`, to: R.dashboard })) },
          to: R.dashboard,
          source: 'Research dashboard · Scopus and faculty records',
          updated: UPDATED,
        };
      },
    },
    {
      id: 'rpc-parts',
      title: 'NIRF research gaps',
      pillar: 'NIRF research',
      subtitle: 'Research and professional practice sub-parameters: today against KAI’s target',
      defaultSpan: 2,
      get: () => ({
        pill: { text: `${RESEARCH_RPC.today} of 30`, tone: 'warning' },
        sub: `KAI target ${RESEARCH_RPC.target} · top-10 average ${RESEARCH_RPC.peer}`,
        summary: `NIRF research is ${RESEARCH_RPC.today} of 30 against KAI’s target of ${RESEARCH_RPC.target}; the largest gap is ${[...RPC_PARTS].sort((a, b) => b.target - b.today - (a.target - a.today))[0].name.toLowerCase()}.`,
        table: { columns: ['Sub-parameter', 'Share', 'Today', 'Target', 'Cause', 'Fix'], rows: RPC_PARTS.map((p) => [p.name, p.share, p.today, p.target, p.cause, p.fix]), rowTo: RPC_PARTS.map((p) => `${R.assign}?fix=${p.id}`) },
        visual: { kind: 'progress', items: RPC_PARTS.map((p) => ({ label: p.name, display: `${p.today} / ${p.target}`, pct: (p.today / p.target) * 100, light: p.today / p.target >= 0.95 ? 'green' : 'amber', note: p.cause, to: `${R.assign}?fix=${p.id}` })) },
        to: R.gaps,
        source: 'Rankings · KAI estimate (not an official score)',
        updated: UPDATED,
      }),
    },
    {
      id: 'grants-by-dept',
      title: 'Grants by department',
      pillar: 'Grants & funding',
      subtitle: 'Funded grants (₹ Cr) by department',
      defaultSpan: 1,
      get: () => {
        const rows = [...RESEARCH_DEPTS].sort((a, b) => b.grants - a.grants);
        return {
          summary: `₹${RESEARCH.grants} Cr in grants (₹${RESEARCH.grantsPrev} Cr last year); ${rows[0].name} holds the most (₹${rows[0].grants.toFixed(2)} Cr).`,
          table: { columns: ['Department', 'Grants (₹ Cr)'], rows: rows.map((d) => [d.name, d.grants.toFixed(2)]), rowTo: rows.map(() => R.dashboard) },
          visual: { kind: 'hbars', items: rows.slice(0, 6).map((d) => ({ label: d.name, value: d.grants, display: `₹${d.grants.toFixed(2)} Cr`, to: R.dashboard })) },
          more: { label: `View all ${rows.length}`, to: R.dashboard },
          to: R.dashboard,
          source: 'Research office · grants register',
          updated: UPDATED,
        };
      },
    },
    {
      id: 'citations-by-dept',
      title: 'Citations by department',
      pillar: 'Quality & impact',
      subtitle: 'Scopus citations and citations per paper',
      defaultSpan: 1,
      get: () => {
        const rows = [...RESEARCH_DEPTS].sort((a, b) => b.cites - a.cites);
        return {
          summary: `${n(CITES)} citations, ${(CITES / RESEARCH.pubs).toFixed(1)} per paper; ${rows[0].name} leads with ${rows[0].cites}.`,
          table: { columns: ['Department', 'Citations', 'Per paper'], rows: rows.map((d) => [d.name, d.cites, (d.cites / Math.max(1, d.pubs)).toFixed(1)]), rowTo: rows.map(() => R.dashboard) },
          visual: { kind: 'hbars', items: rows.slice(0, 6).map((d) => ({ label: d.name, value: d.cites, display: n(d.cites), to: R.dashboard })) },
          more: { label: `View all ${rows.length}`, to: R.dashboard },
          to: R.dashboard,
          source: SOURCE,
          updated: UPDATED,
        };
      },
    },
    {
      id: 'faculty-focus',
      title: 'Faculty KAI points to',
      pillar: 'Publications',
      subtitle: 'Most output, and no or unlinked output',
      defaultSpan: 1,
      get: () => {
        const flagged = RESEARCH_FACULTY.filter((f) => f.note);
        return {
          pill: { text: `${flagged.length} to act on`, tone: 'warning' },
          summary: `${flagged.length} faculty need action (no output in 3 years or unlinked papers); ${RESEARCH_FACULTY.filter((f) => !f.note).length} lead on output.`,
          table: { columns: ['Faculty', 'Department', 'Papers', 'Citations', 'h-index', 'Note'], rows: RESEARCH_FACULTY.map((f) => [f.name, deptName(f.dept), f.pubs, f.cites, f.h, f.note ?? 'Leading output']), rowTo: RESEARCH_FACULTY.map(() => R.assign) },
          visual: { kind: 'list', items: flagged.slice(0, 4).map((f) => ({ title: f.name, sub: `${deptName(f.dept)} · ${f.note}`, metric: `${f.pubs} paper${f.pubs === 1 ? '' : 's'}`, tone: f.pubs === 0 ? 'danger' : 'warning', to: R.assign, action: { label: 'Assign', to: R.assign } })) },
          more: { label: 'Assign to faculty', to: R.assign },
          to: R.dashboard,
          source: 'Research dashboard · Scopus and faculty records',
          updated: UPDATED,
        };
      },
    },
    {
      id: 'research-tasks',
      title: 'Research plan and tasks',
      pillar: 'Plan & tasks',
      subtitle: 'Tasks with faculty and departments, and progress to the target',
      defaultSpan: 2,
      get: () => {
        const x = now();
        const st = assignmentsNow();
        return {
          pill: x.tasks.length ? { text: `${x.delivered} of ${x.tasks.length} delivered`, tone: 'info' } : { text: 'No plan yet', tone: 'warning' },
          sub: x.plan ? `${x.plan.title} · ${originChip(x.plan, st)}` : 'Plan with KAI: the Research Productivity Agent drafts the plan and first tasks',
          summary: x.tasks.length ? `${x.delivered} of ${x.tasks.length} research tasks delivered; ${x.pubs} of ${x.target} papers this year.` : `No research tasks yet; ${x.pubs} of ${x.target} papers this year.`,
          table: { columns: ['Task', 'With', 'Due', 'Status'], rows: x.tasks.map((t) => [t.title, shortName(t.holder), dueLabel(t.due), t.status === 'done' ? 'Done' : whereLabel(t, st)]), rowTo: x.tasks.map((t) => `/admin/assigned/${t.id}`) },
          visual: x.tasks.length
            ? { kind: 'progress', items: x.tasks.slice(0, 5).map((t) => ({ label: t.title, display: `${Math.round((metricProgress(t) ?? 0) * 100)}%`, pct: (metricProgress(t) ?? 0) * 100, light: (metricProgress(t) ?? 0) >= 1 ? 'green' : 'amber', note: `${shortName(t.holder)} · due ${dueLabel(t.due)}`, to: `/admin/assigned/${t.id}` })) }
            : { kind: 'list', items: [{ title: 'No plan yet', sub: `${x.pubs} papers against ${x.target}; at this pace the target is missed by about 60`, tone: 'warning', to: R.dashboard, action: { label: 'Plan with KAI', to: R.dashboard } }] },
          more: { label: 'Open progress', to: R.progress },
          to: R.progress,
          source: 'Tasks · research plan',
          updated: 'Live',
        };
      },
    },
    {
      id: 'assigned',
      title: 'Assigned to you',
      pillar: 'Plan & tasks',
      subtitle: 'Work from the Vice-Chancellor and the Chairman, with where it came from',
      defaultSpan: 1,
      get: () => {
        const list = heldBy('research', assignmentsNow());
        return {
          pill: list.length ? { text: String(list.length), tone: 'info' } : undefined,
          summary: list.length ? `${list.length} items are with you; the next is due ${dueLabel(Math.min(...list.map((a) => a.due)))}.` : 'Nothing is assigned to you right now.',
          table: { columns: ['Item', 'From', 'Due'], rows: list.map((a) => [a.title, originChip(a), dueLabel(a.due)]), rowTo: list.map((a) => `/admin/assigned/${a.id}`) },
          visual: { kind: 'custom', render: () => <ForYouWork bare /> },
          more: { label: 'All tasks', to: R.tasks },
          to: R.tasks,
          source: 'Tasks · shared work model',
          updated: 'Live',
        };
      },
    },
  ];
}

/* ── Metrics for AI reports and Ask ── */
const DIMENSIONS: Dimension[] = [
  { id: 'department', label: 'Department', words: ['department', 'departments', 'dept', 'depts'] },
  { id: 'school', label: 'School', words: ['school', 'schools'] },
];
const CUR = ['AY 2026-27'];
const group = (dim: string, f: (d: RDept) => number) => {
  if (dim === 'school') {
    const m = new Map<string, number>();
    RESEARCH_DEPTS.forEach((d) => m.set(d.school, (m.get(d.school) ?? 0) + f(d)));
    return [...m.entries()].map(([label, value]) => ({ label, value }));
  }
  return RESEARCH_DEPTS.map((d) => ({ label: d.name, value: f(d) }));
};
const metric = (id: string, label: string, pillar: string, words: string[], f: (d: RDept) => number, fmt: (v: number) => string, headline: () => [string, string], source = SOURCE): MetricDef => ({
  id,
  label,
  pillar,
  words,
  dimensions: ['department', 'school'],
  defaultDimension: 'department',
  periods: CUR,
  defaultVisual: 'bar',
  compute: ({ dimension }) => {
    const [h, sub] = headline();
    return { headline: h, headlineSub: sub, rows: group(dimension, f).map((r) => ({ ...r, display: fmt(r.value), to: R.dashboard })), columns: [dimension === 'school' ? 'School' : 'Department', label], to: R.dashboard, source, updated: UPDATED };
  },
});
const METRICS: MetricDef[] = [
  metric('pubs', 'Publications', 'Publications', ['publication', 'publications', 'papers', 'paper', 'output', 'scopus'], (d) => d.pubs, (v) => n(v), () => [`${n(now().pubs)} papers`, `target ${now().target} · ${RESEARCH.pubsPrev} last year`]),
  metric('citations', 'Citations', 'Quality & impact', ['citation', 'citations', 'cited', 'impact'], (d) => d.cites, (v) => n(v), () => [`${n(CITES)} citations`, `${(CITES / RESEARCH.pubs).toFixed(1)} per paper`]),
  metric('grants', 'Grants (₹ Cr)', 'Grants & funding', ['grant', 'grants', 'funding', 'funded'], (d) => d.grants, (v) => `₹${v.toFixed(2)} Cr`, () => [`₹${RESEARCH.grants} Cr`, `₹${RESEARCH.grantsPrev} Cr last year`], 'Research office · grants register'),
  metric('unlinked', 'Papers not linked to author IDs', 'NIRF research', ['unlinked', 'not linked', 'author id', 'author ids', 'linking'], (d) => d.unlinked, (v) => n(v), () => [`${now().unlinked} papers`, `${now().linked} of ${RESEARCH.pubs} linked`], 'Publications · Scopus export, 14 Dec'),
  metric('phd', 'Faculty with a PhD', 'Quality & impact', ['phd', 'doctorate', 'qualified'], (d) => d.phd, (v) => n(v), () => [`${n(RESEARCH_DEPTS.reduce((a, d) => a + d.phd, 0))} of ${n(FACULTY)}`, 'faculty with a PhD'], 'HR records · faculty qualifications'),
];

const ASK_RULES: AskRule[] = [
  {
    id: 'behind',
    match: /(which|what).*(department|dept).*(behind|gap|lowest|weak)|behind.*(target|share)/i,
    answer: () => {
      const rows = byGap();
      return {
        headline: `${rows.filter((d) => statusOf(d) !== 'On track').length} departments are behind their share of the ${PUB_TARGET}-paper target`,
        body: `${rows
          .slice(0, 3)
          .map((d) => `${d.name}: ${d.pubs} papers against ${deptTarget(d)} (${perFac(d).toFixed(2)} per faculty, ${d.unlinked} not linked)`)
          .join('. ')}.`,
        table: { title: 'Departments, furthest behind first', columns: ['Department', 'Papers', 'Share', 'Per faculty', 'Not linked'], rows: rows.map((d) => [d.name, d.pubs, deptTarget(d), perFac(d).toFixed(2), d.unlinked]), rowTo: rows.map(() => R.dashboard) },
        sources: ['Research dashboard · Scopus and faculty records'],
        period: 'AY 2026-27 to date',
        followUps: ['Where is our NIRF research gap?', 'Grants by department', 'Papers not linked to author IDs by department'],
        investigate: { label: 'Open the research dashboard', to: R.dashboard },
        pin: { prompt: 'Publications by department', title: 'Publications by department', metric: 'pubs', dimension: 'department', period: CUR[0], scope: 'selected', visual: 'bar' },
        context: { metric: 'pubs', dimension: 'department' },
      };
    },
  },
  {
    id: 'nirf',
    match: /nirf|rpc|ranking|research gap/i,
    answer: () => ({
      headline: `NIRF research is ${RESEARCH_RPC.today} of 30 against KAI’s target of ${RESEARCH_RPC.target}`,
      body: `${RPC_PARTS.map((p) => `${p.name}: ${p.today} of ${p.target} (${p.cause})`).join('. ')}. Linking the ${now().unlinked} papers is the quickest gain (about +0.9) before the data window closes on ${nirfKu().dueLabel}.`,
      metrics: [
        { label: 'Today', value: `${RESEARCH_RPC.today} / 30` },
        { label: 'KAI target', value: String(RESEARCH_RPC.target) },
        { label: 'Top-10 average', value: String(RESEARCH_RPC.peer) },
        { label: 'Not linked', value: String(now().unlinked) },
      ],
      sources: ['Rankings · KAI estimate (not an official score)', 'Publications · Scopus export, 14 Dec'],
      period: 'NIRF 2026 cycle',
      followUps: ['Which departments are behind their share?', 'Papers not linked to author IDs by department'],
      investigate: { label: 'Open NIRF research gaps', to: R.gaps },
      context: { topic: 'nirf' },
    }),
  },
];

/* ── Brief ── */
function brief(role: AdminRole): (scope: string) => BriefCard[] {
  return () => {
    const x = now();
    const st = assignmentsNow();
    const due = nirfKu();
    const priorities: BriefItem[] = [
      { id: 'p-pubs', title: `${x.target} Scopus-indexed publications a year`, pill: `Target ${x.target}`, sub: `Now ${x.pubs} · ${x.plan ? originChip(x.plan, st) : 'no plan yet'} · ${role.name}`, tone: x.pubs >= x.target ? 'success' : 'warning', to: R.progress, action: x.plan ? { label: 'Open progress', to: R.progress } : { label: 'Plan with KAI', to: R.dashboard } },
      { id: 'p-link', title: `Link the ${x.unlinked} papers to author IDs`, pill: `+0.9 NIRF`, sub: `Before the data window closes on ${due.dueLabel} · goes to the VC on 8 Jan if not assigned`, tone: x.unlinked ? 'danger' : 'success', to: R.fixLinks, action: { label: 'Assign to faculty', to: R.fixLinks } },
      { id: 'p-rpc', title: `NIRF research to ${RESEARCH_RPC.target}`, pill: `${RESEARCH_RPC.today} of 30`, sub: 'Research and professional practice · the gap plan', tone: 'warning', to: R.gaps, action: { label: 'See gaps', to: R.gaps } },
    ];
    const alerts = homeInsights('research');
    const work = heldBy('research', st);
    return [
      { id: 'priorities', title: 'Your priorities', link: { label: 'View all', to: R.tasks }, tabs: [{ id: 'p', label: 'Research targets', items: priorities }] },
      {
        id: 'following',
        title: 'Following',
        link: { label: 'Research dashboard', to: R.dashboard },
        tabs: [
          {
            id: 'f',
            label: 'Following',
            items: [
              ...followedItems(role),
              { id: 'f-nirf', title: 'NIRF score · Ken42 University', tag: 'Rankings', sub: `Score ${due.score}, predicted ${due.rank}; top 10 needs ${due.goal}`, to: R.rankings },
              { id: 'f-pubs', title: `Research to ${x.target} papers`, tag: 'Journey', sub: `${x.pubs} this year (${RESEARCH.pubsPrev} last year)`, to: R.progress },
              { id: 'f-grants', title: 'Grants', tag: 'Funding', sub: `₹${RESEARCH.grants} Cr (₹${RESEARCH.grantsPrev} Cr last year) · 14 matching grant calls`, to: R.dashboard },
            ],
          },
          savedViewsTab(role),
        ],
      },
      {
        id: 'updates',
        title: 'Insights & updates',
        link: { label: 'All KAI alerts', to: R.alerts },
        tabs: [
          {
            id: 'insights',
            label: 'KAI insights',
            items: alerts.map((v) => ({ id: `i-${v.alert.id}`, title: v.alert.title, sub: v.alert.fact, tag: v.alert.kindLabel, tone: v.status === 'open' ? ('danger' as const) : ('info' as const), to: `${R.alerts}&alert=${v.alert.id}`, action: { label: v.alert.linkLabel, to: v.alert.link } })),
            empty: 'No KAI alerts for you right now.',
          },
          {
            id: 'work',
            label: 'Waiting for you',
            items: work.map((a) => ({ id: `w-${a.id}`, title: a.title, sub: originChip(a), tag: `Due ${dueLabel(a.due)}`, to: `/admin/assigned/${a.id}`, action: { label: 'Open', to: `/admin/assigned/${a.id}` } })),
            empty: 'Nothing assigned to you.',
          },
          {
            id: 'upcoming',
            label: 'Upcoming',
            items: [
              { id: 'u-vc', title: 'Unlinked papers go to the Vice-Chancellor if not assigned', sub: `${x.unlinked} papers`, tag: '8 Jan', to: R.fixLinks },
              { id: 'u-nirf', title: 'NIRF data window closes', sub: 'Research and professional practice figures', tag: `In ${daysUntil(due.due)} days`, to: R.gaps },
              { id: 'u-review', title: 'Research review with the Vice-Chancellor', sub: 'Report progress from Research progress', tag: '15 Jan', to: R.progress, action: { label: 'Report up', to: R.progress } },
            ],
          },
        ],
      },
    ];
  };
}

function HeaderActions() {
  const go = useNavigate();
  return (
    <>
      <Button variant="secondary" icon="send" to={R.progress}>
        Report up
      </Button>
      <Button variant="ai" onClick={() => startAgent(go)}>
        Plan with KAI
      </Button>
    </>
  );
}

export function researchToday(role: AdminRole, extra: Partial<TodayConfig> = {}): TodayConfig {
  const d = new Date();
  return {
    userId: role.key,
    firstName: role.name.replace(/^(Dr|Prof|Mr|Ms|Mrs)\.\s*/, '').split(' ')[0],
    dateLine: `${d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })} · ${role.title}`,
    scopes: SCOPES,
    defaultScope: 'ku',
    kpis: KPIS,
    defaultKpis: ['pubs', 'grants', 'citations', 'rpc', 'unlinked', 'per-faculty', 'tasks'],
    reports: [...reports(), alertsReport(role, 'Plan & tasks')],
    defaultReports: ['insights', 'pubs-vs-target', 'rpc-parts', 'research-tasks', 'faculty-focus', 'grants-by-dept', 'citations-by-dept', 'assigned'],
    pillars: ['Publications', 'Quality & impact', 'Grants & funding', 'NIRF research', 'Plan & tasks'],
    metrics: METRICS,
    dimensions: DIMENSIONS,
    vague: [{ words: ['performance', 'how are we doing', 'kpi', 'overview', 'health', 'progress', 'productivity'], question: 'Which measure should the report show?', metrics: ['pubs', 'citations', 'grants'] }],
    unavailable: [
      { words: ['impact factor'], label: 'journal impact factor' },
      { words: ['consultancy income', 'consultancy'], label: 'consultancy income (not recorded yet)' },
      { words: ['alumni', 'donation', 'donations'], label: 'alumni giving' },
    ],
    chips: [
      { kind: 'add', label: 'Papers not linked by department', prompt: 'Papers not linked to author IDs by department' },
      { kind: 'add', label: 'Grants by school', prompt: 'Grants by school' },
      { kind: 'ask', label: 'Which departments are behind their share?', prompt: 'Which departments are behind their share of the target?' },
    ],
    brief: brief(role),
    askRules: ASK_RULES,
    askSuggestions: ['Which departments are behind their share of the target?', 'Where is our NIRF research gap?', 'Citations by department'],
    search: () => [],
    ...adminHooks(role),
    labels: { pulse: 'Research Pulse', brief: 'Your brief', reports: 'Research reports', board: 'Today' },
    ...extra,
    headerExtra: (
      <>
        <HeaderActions />
        {extra.headerExtra}
      </>
    ),
  };
}
