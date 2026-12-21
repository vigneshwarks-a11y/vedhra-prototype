/* eslint-disable @typescript-eslint/no-explicit-any */
import { useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { COACH_BELOW, FINAL_YEAR, PROGRAMMES, READY, WEIGHTS, campusRows, gapOf, kaiPicks, placementNow, programmeItem, readinessOf, studentsNow, totals, type FYStudent } from '@/data/shared/placement';
import type { AdminRole } from '@/screens/admin/adminRole';
import { ForYouWork } from '@/screens/admin/assign/ForYouWork';
import { assignmentsNow, decisionOf, dueLabel, heldBy, levelOf, originChip } from '@/screens/admin/assign/assignStore';
import { InsightTable } from '@/screens/admin/proactive/InsightTable';
import { homeInsights } from '@/screens/admin/proactive/RoleInsights';
import { coachInsight, TrackLine, usePlacementInsightRows } from '@/screens/admin/roles/placement/PlacementHome';
import { ReportDialog, useToast } from '@/screens/admin/roles/placement/parts';
import type { AskRule, BriefCard, BriefItem, Dimension, KpiDef, MetricDef, ReportDef, Scope, TodayConfig } from '@/screens/shared/today/types';
import { adminHooks, alertsReport, followedItems, savedViewsTab } from './common';
import { agg, light, n, pct, placementGoalNow, UPDATED } from '../vcData';

/**
 * Placement Head's Today (Rubina's VC command centre, adapted to the role: readiness only). Everything the old
 * Placement Home showed is here: Final-year placed, Still needed and Readiness tiles (KPIs), the "Tracked with VC and
 * Chairman" line (KPI + report), KAI insights (report and brief), Assigned to you (report) and the Report up and Pick
 * students to coach actions (header). Drives, applications and offers pages were removed on purpose (not in Rubina's
 * brief); drill-downs open Readiness. One source: data/shared/placement.ts (59.4% placed at Ken42 University) and the
 * group data for the median package. The goal is placementGoalNow() (vcData): the assigned placement objective, else
 * the Strategic Goal "g-place" (existing target configuration, 90%).
 */

const R = {
  readiness: '/admin/placement/readiness',
  coach: '/admin/placement/readiness?coach=1',
  band: (b: string) => `/admin/placement/readiness?band=${b}`,
  tasks: '/admin/assigned?tab=mine',
  alerts: '/admin/assigned?tab=alerts',
  report: '/admin?report=1',
};
const SOURCE = 'Placement cell · readiness records (Ken42 University)';

export const PLACEMENT_SCOPES: Scope[] = [
  { id: 'ku', label: 'Ken42 University', words: ['ken42 university', 'the university', 'overall', 'all campuses'] },
  { id: 'ku-blr', label: 'Ken42 University · Bengaluru', words: ['bengaluru', 'bangalore', 'blr'] },
  { id: 'ku-pune', label: 'Ken42 University · Pune', words: ['pune'] },
];
const scopeLabel = (s: string) => PLACEMENT_SCOPES.find((x) => x.id === s)?.label ?? s;
const CAMPUS_NAME: Record<string, string> = { 'ku-blr': 'Bengaluru', 'ku-pune': 'Pune' };
const campusNote = (s: string) => (s === 'ku' ? undefined : 'Ken42 University figure (not split by campus)');

/** The goal: the placement objective assigned to the Placement Head (its target), else the 90% goal */
export function placementGoal() {
  const obj = programmeItem(placementNow());
  const g = placementGoalNow();
  return { target: g.target, title: g.title, obj };
}

/** Final-year students in a scope, from the one placement roster */
const studentsIn = (s: string): FYStudent[] => {
  const all = studentsNow(placementNow());
  return CAMPUS_NAME[s] ? all.filter((x) => x.campus === CAMPUS_NAME[s]) : all;
};
function stats(s: string, xs = studentsIn(s)) {
  const st = placementNow();
  const finalYear = s === 'ku' ? FINAL_YEAR : xs.length;
  const placed = xs.filter((x) => x.placed).length;
  const p = finalYear ? Math.round((placed / finalYear) * 1000) / 10 : 0;
  const un = xs.filter((x) => !x.placed);
  const scores = un.map(readinessOf);
  const { target } = placementGoal();
  return {
    finalYear,
    placed,
    pct: p,
    need: Math.max(0, Math.ceil(finalYear * (target / 100)) - placed),
    unplaced: un.length,
    ready: scores.filter((r) => r >= READY).length,
    nearly: scores.filter((r) => r >= COACH_BELOW && r < READY).length,
    coach: scores.filter((r) => r < COACH_BELOW).length,
    avg: xs.length ? Math.round(xs.map(readinessOf).reduce((a, b) => a + b, 0) / xs.length) : 0,
    coached: xs.filter((x) => st.coached[x.id]).length,
    sessions: xs.reduce((a, x) => a + (st.coached[x.id]?.sessions ?? 0), 0),
  };
}
const progRows = (s: string) =>
  PROGRAMMES.map((p) => {
    const xs = studentsIn(s).filter((x) => x.programme === p.id);
    return { p, ...stats('_', xs), finalYear: xs.length, pct: xs.length ? Math.round((xs.filter((x) => x.placed).length / xs.length) * 1000) / 10 : 0 };
  }).filter((r) => r.finalYear > 0);

function lastReport() {
  const st = placementNow();
  const last = st.reports[0];
  if (!last) return null;
  const dec = decisionOf('placement-report');
  const where = dec?.decision === 'approved' ? `Noted by ${levelOf(last.to)}` : dec?.decision === 'returned' ? `Sent back by ${levelOf(last.to)}` : `Sent to ${levelOf(last.to)}`;
  return { ...last, where, tone: dec?.decision === 'approved' ? ('success' as const) : dec?.decision === 'returned' ? ('danger' as const) : ('warning' as const), day: new Date(last.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) };
}

/* ── KPI cards (Placement Pulse): the old Home's three tiles first ── */
const KPIS: KpiDef[] = [
  {
    id: 'placed',
    label: 'Final-year placed',
    icon: 'target',
    pillar: 'Placement goal',
    subtitle: 'Placed against the goal, and the same week last year',
    get: (s) => {
      const x = stats(s);
      const { target } = placementGoal();
      const prev = agg(s).placementPrev as number;
      return { value: pct(x.pct), change: `${x.pct >= prev ? '+' : '−'}${Math.abs(x.pct - prev).toFixed(1)} pts vs same week`, changeTone: x.pct >= prev ? 'success' : 'danger', target: `${n(x.placed)} of ${n(x.finalYear)} · goal ${target}%`, progress: (x.pct / target) * 100, light: light(x.pct, target * 0.85, target * 0.6), source: SOURCE, updated: UPDATED, to: R.band('placed') };
    },
  },
  {
    id: 'still-needed',
    label: 'Still needed',
    icon: 'briefcase',
    pillar: 'Placement goal',
    subtitle: 'Final-year students still to place to reach the goal',
    get: (s) => {
      const x = stats(s);
      const { target } = placementGoal();
      return { value: n(x.need), change: `for ${target}%`, changeTone: x.need ? 'warning' : 'success', target: `final-year students to place · ${n(x.unplaced)} not yet placed`, progress: x.finalYear ? (x.placed / Math.ceil(x.finalYear * (target / 100))) * 100 : 0, light: x.need === 0 ? 'green' : 'amber', source: SOURCE, updated: UPDATED, to: R.band('unplaced') };
    },
  },
  {
    id: 'readiness',
    label: 'Readiness',
    icon: 'users',
    pillar: 'Readiness',
    subtitle: 'Average readiness out of 100, and the bands of students not yet placed',
    get: (s) => {
      const x = stats(s);
      return { value: `${x.avg} of 100`, change: `${x.ready} ready`, changeTone: 'success', target: `${x.ready} ready · ${x.nearly} nearly · ${x.coach} need coaching · ${x.coached} coached`, progress: x.avg, light: light(x.avg, READY, COACH_BELOW), source: 'Readiness: aptitude, CGPA, résumé, mock interviews, internships', updated: UPDATED, to: R.readiness };
    },
  },
  {
    id: 'need-coaching',
    label: 'Need coaching',
    icon: 'alert',
    pillar: 'Readiness',
    subtitle: `Unplaced students below readiness ${COACH_BELOW}, and KAI's picks`,
    get: (s) => {
      const x = stats(s);
      const picks = kaiPicks(placementNow()).filter((p) => !CAMPUS_NAME[s] || p.campus === CAMPUS_NAME[s]).length;
      return { value: n(x.coach), change: `${picks} KAI picks`, changeTone: picks ? 'danger' : 'success', target: `below readiness ${COACH_BELOW} · ${x.coached} being coached · ${x.sessions} sessions logged`, progress: x.unplaced ? 100 - (x.coach / x.unplaced) * 100 : 100, light: x.coach > 40 ? 'red' : x.coach > 15 ? 'amber' : 'green', source: 'Readiness · KAI picks', updated: UPDATED, to: R.coach };
    },
  },
  {
    id: 'offers',
    label: 'Offers made',
    icon: 'check',
    pillar: 'Outcomes',
    subtitle: 'Job offers to final-year students this season',
    get: (s) => {
      const t = totals(placementNow());
      return { value: n(t.offers), change: `${(t.offers / Math.max(1, t.placed)).toFixed(2)} per placed student`, changeTone: 'info', target: `to ${n(t.placed)} placed students`, progress: (t.placed / FINAL_YEAR) * 100, light: 'green', source: SOURCE, updated: UPDATED, to: R.band('placed'), scopeNote: campusNote(s) };
    },
  },
  {
    id: 'median-ctc',
    label: 'Median package',
    icon: 'wallet',
    pillar: 'Outcomes',
    subtitle: 'Median CTC of placed students (LPA)',
    get: (s) => {
      const a = agg(s);
      return { value: `₹${(a.ctc as number).toFixed(1)} LPA`, change: 'This season', changeTone: 'neutral', target: `median for ${scopeLabel(s)}`, progress: Math.min(100, ((a.ctc as number) / 12) * 100), light: 'green', source: 'Placement cell · Ken42 placements', updated: UPDATED, to: R.band('placed') };
    },
  },
  {
    id: 'reported',
    label: 'Tracked with VC and Chairman',
    icon: 'send',
    pillar: 'Reporting',
    subtitle: 'The placement figure last reported up, and where it is',
    get: () => {
      const r = lastReport();
      const t = totals(placementNow());
      return r
        ? { value: `${r.pct}%`, change: r.where, changeTone: r.tone, target: `reported on ${r.day} · ${t.pct}% today`, progress: 100, light: r.tone === 'danger' ? 'red' : 'green', source: 'Decisions · placement reports', updated: r.day, to: R.report }
        : { value: 'Not reported', change: 'Not reported yet', changeTone: 'neutral', target: `${t.pct}% today · report up to the Vice-Chancellor or the Chairman`, progress: 0, light: 'amber', source: 'Decisions · placement reports', updated: UPDATED, to: R.report };
    },
  },
];

/* ── Reports ── */
function InsightsWidget() {
  const { rows, toast } = usePlacementInsightRows(4);
  return (
    <>
      <InsightTable rows={rows} label="KAI insights" />
      {toast}
    </>
  );
}
function insightList(role: AdminRole) {
  const c = coachInsight(role.name);
  const alerts = homeInsights('placement').slice(0, 4);
  return [
    ...(c ? [{ title: c.title, sub: c.evidence, owner: c.responsible.split(',')[0], esc: c.escShort ?? '', to: R.coach }] : []),
    ...alerts.map((v) => ({ title: v.alert.title, sub: v.alert.fact, owner: v.alert.ladder[0].name.split(',')[0], esc: '', to: `${R.alerts}&alert=${v.alert.id}` })),
  ];
}

const BAND_COLOR = { ready: '#10B981', nearly: '#F59E0B', coach: '#F43F5E', placed: '#173B9B' };

function reports(role: AdminRole): ReportDef[] {
  return [
    {
      id: 'insights',
      title: 'KAI insights',
      pillar: 'Readiness',
      subtitle: 'From today’s figures: evidence, impact, who acts and when it escalates',
      defaultSpan: 4,
      defaultHeight: 'tall',
      get: () => {
        const list = insightList(role);
        return {
          sub: `${list.length} from today’s figures`,
          pill: list.length ? { text: String(list.length), tone: 'warning' } : undefined,
          summary: list.length ? `${list.length} KAI insights; the first: ${list[0].title}.` : 'Nothing needs you right now.',
          table: { columns: ['Insight', 'Responsible', 'Escalation'], rows: list.map((i) => [i.title, i.owner, i.esc || '—']), rowTo: list.map((i) => i.to) },
          visual: { kind: 'custom', render: () => <InsightsWidget /> },
          more: { label: 'All KAI alerts', to: R.alerts },
          source: 'Readiness · KAI alerts',
          updated: 'Today 08:00',
        };
      },
    },
    {
      id: 'by-programme',
      title: 'Placement by programme',
      pillar: 'Placement goal',
      subtitle: 'Placed % against the goal, and students needing coaching, by programme',
      defaultSpan: 2,
      get: (s) => {
        const rows = progRows(s);
        const { target } = placementGoal();
        const worst = [...rows].sort((a, b) => a.pct - b.pct)[0];
        return {
          sub: `Goal ${target}% · ${scopeLabel(s)}`,
          summary: worst ? `${worst.p.short} is furthest behind at ${pct(worst.pct)} placed, with ${worst.coach} students needing coaching.` : 'No final-year students in this scope.',
          table: { columns: ['Programme', 'Final year', 'Placed', 'Placed %', 'Avg readiness', 'Need coaching'], rows: rows.map((r) => [r.p.short, r.finalYear, r.placed, pct(r.pct), r.avg, r.coach]), rowTo: rows.map(() => R.band('coach')) },
          visual: { kind: 'progress', items: rows.map((r) => ({ label: r.p.short, display: `${pct(r.pct)} · ${r.coach} need coaching`, pct: Math.min(100, (r.pct / target) * 100), light: light(r.pct, target * 0.85, target * 0.6), note: `${r.placed} of ${r.finalYear} placed · readiness ${r.avg}`, to: R.band('coach') })) },
          to: R.readiness,
          source: SOURCE,
          updated: UPDATED,
        };
      },
    },
    {
      id: 'bands',
      title: 'Readiness bands',
      pillar: 'Readiness',
      subtitle: `Not yet placed: ready (${READY}+), nearly ready and needs coaching (below ${COACH_BELOW})`,
      defaultSpan: 1,
      get: (s) => {
        const x = stats(s);
        const items = [
          { label: 'Ready', value: x.ready, tone: 'success' as const, to: R.band('ready') },
          { label: 'Nearly ready', value: x.nearly, tone: 'warning' as const, to: R.band('nearly') },
          { label: 'Needs coaching', value: x.coach, tone: 'danger' as const, to: R.band('coach') },
          { label: 'Being coached', value: x.coached, tone: 'info' as const, to: R.band('coached') },
        ];
        return {
          sub: `${n(x.unplaced)} not yet placed`,
          summary: `Of ${n(x.unplaced)} not yet placed: ${x.ready} ready, ${x.nearly} nearly ready, ${x.coach} need coaching; ${x.coached} are being coached.`,
          table: { columns: ['Band', 'Students'], rows: items.map((i) => [i.label, i.value]), rowTo: items.map((i) => i.to) },
          visual: { kind: 'hbars', items: items.map((i) => ({ label: i.label, value: i.value, display: n(i.value), tone: i.tone, to: i.to })) },
          to: R.readiness,
          source: 'Readiness: aptitude, CGPA, résumé, mock interviews, internships',
          updated: UPDATED,
        };
      },
    },
    {
      id: 'coach-picks',
      title: 'Students to coach first',
      pillar: 'Readiness',
      subtitle: 'KAI’s picks: below readiness 55, or an interview soon with a weak mock score',
      defaultSpan: 1,
      get: (s) => {
        const picks = kaiPicks(placementNow()).filter((p) => !CAMPUS_NAME[s] || p.campus === CAMPUS_NAME[s]);
        const prog = (id: string) => PROGRAMMES.find((p) => p.id === id)?.short ?? id;
        return {
          pill: picks.length ? { text: String(picks.length), tone: 'danger' } : { text: 'None', tone: 'success' },
          summary: picks.length ? `${picks.length} students to coach; ${picks.filter((p) => p.interviewSoon).length} have an interview soon.` : 'Every student KAI picked is being coached.',
          table: { columns: ['Student', 'Programme', 'Readiness', 'Weakest part'], rows: picks.map((p) => [`${p.name} (${p.id})`, prog(p.programme), readinessOf(p), gapOf(p)]), rowTo: picks.map(() => R.coach) },
          visual: { kind: 'list', items: picks.slice(0, 4).map((p) => ({ title: p.name, sub: `${prog(p.programme)} · ${p.interviewSoon ? `interview: ${p.interviewSoon}` : gapOf(p)}`, metric: String(readinessOf(p)), tone: readinessOf(p) < COACH_BELOW ? 'danger' : 'warning', to: R.coach })) },
          more: { label: picks.length ? `Pick students to coach (${picks.length})` : 'Open Readiness', to: R.coach },
          to: R.coach,
          source: 'Readiness · KAI picks',
          updated: UPDATED,
        };
      },
    },
    {
      id: 'by-campus',
      title: 'Placement by campus',
      pillar: 'Placement goal',
      subtitle: 'Bengaluru and Pune: placed % and average readiness',
      defaultSpan: 2,
      get: () => {
        const rows = campusRows(placementNow()).map((c) => {
          const id = c.name === 'Pune' ? 'ku-pune' : 'ku-blr';
          const x = stats(id);
          return { ...c, id, pct: x.pct, avg: x.avg, coach: x.coach };
        });
        return {
          summary: rows.map((r) => `${r.name} ${pct(r.pct)} placed (readiness ${r.avg})`).join('; ') + '.',
          table: { columns: ['Campus', 'Final year', 'Placed', 'Placed %', 'Avg readiness', 'Need coaching'], rows: rows.map((r) => [r.name, r.finalYear, r.placed, pct(r.pct), r.avg, r.coach]), rowTo: rows.map(() => R.readiness) },
          visual: { kind: 'bars', categories: rows.map((r) => r.name), unit: '%', max: 100, series: [{ label: 'Placed %', values: rows.map((r) => r.pct), color: BAND_COLOR.placed }, { label: 'Avg readiness', values: rows.map((r) => r.avg), color: '#0EA5E9' }] },
          to: R.readiness,
          source: SOURCE,
          updated: UPDATED,
        };
      },
    },
    {
      id: 'readiness-parts',
      title: 'What holds readiness back',
      pillar: 'Readiness',
      subtitle: 'Average of each readiness part for students not yet placed',
      defaultSpan: 2,
      get: (s) => {
        const un = studentsIn(s).filter((x) => !x.placed);
        const avg = (f: (x: FYStudent) => number) => (un.length ? un.reduce((a, x) => a + f(x), 0) / un.length : 0);
        const parts = [
          { label: `Aptitude (${WEIGHTS.aptitude * 100}%)`, v: avg((x) => x.aptitude) },
          { label: `CGPA (${WEIGHTS.cgpa * 100}%)`, v: avg((x) => x.cgpa * 10) },
          { label: `Résumé (${WEIGHTS.resume * 100}%)`, v: avg((x) => x.resume) },
          { label: `Mock interviews (${WEIGHTS.mock * 100}%)`, v: avg((x) => x.mock) },
          { label: `Internship (${WEIGHTS.internship * 100}%)`, v: (un.filter((x) => x.internship).length / Math.max(1, un.length)) * 100 },
        ];
        const low = [...parts].sort((a, b) => a.v - b.v)[0];
        return {
          summary: `${low.label.split(' (')[0]} is the weakest part on average (${low.v.toFixed(0)} of 100) for the ${un.length} students not yet placed.`,
          table: { columns: ['Part (weight)', 'Average of 100'], rows: parts.map((p) => [p.label, p.v.toFixed(0)]), rowTo: parts.map(() => R.readiness) },
          visual: { kind: 'progress', items: parts.map((p) => ({ label: p.label, display: p.v.toFixed(0), pct: p.v, light: light(p.v, READY, COACH_BELOW), to: R.readiness })) },
          to: R.readiness,
          source: 'Readiness: aptitude, CGPA, résumé, mock interviews, internships',
          updated: UPDATED,
        };
      },
    },
    {
      id: 'assigned',
      title: 'Assigned to you',
      pillar: 'Reporting',
      subtitle: 'Work from the Vice-Chancellor and the Chairman, with where it came from',
      defaultSpan: 1,
      get: () => {
        const list = heldBy('placement', assignmentsNow());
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
    {
      id: 'tracked',
      title: 'Tracked with VC and Chairman',
      pillar: 'Reporting',
      subtitle: 'Placement figures reported up and where each one is',
      defaultSpan: 1,
      get: () => {
        const st = placementNow();
        const last = lastReport();
        return {
          summary: last ? `${last.pct}% reported on ${last.day}: ${last.where.toLowerCase()}.` : 'Not reported yet.',
          table: { columns: ['Reported', 'Figure', 'To'], rows: st.reports.map((r) => [new Date(r.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), `${r.pct}%`, levelOf(r.to)]) },
          visual: { kind: 'custom', render: () => <TrackedWidget /> },
          to: R.report,
          source: 'Decisions · placement reports',
          updated: last?.day ?? UPDATED,
        };
      },
    },
  ];
}

function TrackedWidget() {
  const [, setParams] = useSearchParams();
  const st = placementNow();
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <TrackLine />
      {st.reports.length > 1 && <p className="body-sm text-secondary">{`${st.reports.length} reports sent this season`}</p>}
      <div>
        <Button size="sm" variant="secondary" icon="send" onClick={() => setParams((x) => (x.set('report', '1'), x))}>
          Report up
        </Button>
      </div>
    </div>
  );
}

/** "Report up" (VC or Chairman) from anywhere on Home: opens with ?report=1, as the old Placement Home did */
export function PlacementReportFromParam() {
  const [params, setParams] = useSearchParams();
  const [toast, show] = useToast();
  const close = () => setParams((x) => (x.delete('report'), x));
  return (
    <>
      <ReportDialog
        open={params.get('report') === '1'}
        onClose={close}
        onDone={(m) => {
          close();
          show(m);
        }}
      />
      {toast}
    </>
  );
}
function HeaderActions() {
  const [, setParams] = useSearchParams();
  return (
    <>
      <Button variant="secondary" icon="send" onClick={() => setParams((x) => (x.set('report', '1'), x))}>
        Report up
      </Button>
      <Button variant="primary" icon="users" to={R.coach}>
        Pick students to coach
      </Button>
    </>
  );
}

/* ── Metrics for AI reports and Ask (recomputed from the roster) ── */
const DIMENSIONS: Dimension[] = [
  { id: 'programme', label: 'Programme', words: ['programme', 'programmes', 'program', 'programs', 'course', 'branch', 'department', 'school'] },
  { id: 'campus', label: 'Campus', words: ['campus', 'campuses', 'location'] },
  { id: 'band', label: 'Readiness band', words: ['band', 'bands', 'readiness band'] },
];
const CUR = ['2026-27 season'];
const rowsBy = (s: string, dim: string, f: (xs: FYStudent[]) => { value: number; display: string; pct?: number; light?: 'green' | 'amber' | 'red'; note?: string }) => {
  if (dim === 'campus') return (['ku-blr', 'ku-pune'] as const).filter((c) => s === 'ku' || s === c).map((c) => ({ label: CAMPUS_NAME[c], ...f(studentsIn(c)), to: R.readiness }));
  return PROGRAMMES.map((p) => ({ p, xs: studentsIn(s).filter((x) => x.programme === p.id) }))
    .filter((r) => r.xs.length)
    .map((r) => ({ label: r.p.short, ...f(r.xs), to: R.band('coach') }));
};
const METRICS: MetricDef[] = [
  {
    id: 'placed',
    label: 'Final-year placed',
    pillar: 'Placement goal',
    words: ['placement', 'placements', 'placed', 'placement rate', 'goal'],
    dimensions: ['programme', 'campus'],
    defaultDimension: 'programme',
    periods: CUR,
    defaultVisual: 'progress',
    compute: ({ scope, dimension }) => {
      const x = stats(scope);
      const { target } = placementGoal();
      return {
        headline: pct(x.pct),
        headlineSub: `${n(x.placed)} of ${n(x.finalYear)} placed · goal ${target}% · ${x.need} still needed`,
        rows: rowsBy(scope, dimension, (xs) => {
          const p = xs.length ? (xs.filter((y) => y.placed).length / xs.length) * 100 : 0;
          return { value: p, pct: Math.min(100, (p / target) * 100), display: `${pct(p)} · ${xs.filter((y) => y.placed).length} of ${xs.length}`, light: light(p, target * 0.85, target * 0.6) };
        }),
        columns: [DIMENSIONS.find((d) => d.id === dimension)!.label, 'Placed'],
        to: R.readiness,
        source: SOURCE,
        updated: UPDATED,
      };
    },
  },
  {
    id: 'readiness',
    label: 'Readiness',
    pillar: 'Readiness',
    words: ['readiness', 'ready', 'prepared', 'employability'],
    dimensions: ['programme', 'campus', 'band'],
    defaultDimension: 'programme',
    periods: CUR,
    defaultVisual: 'progress',
    compute: ({ scope, dimension }) => {
      const x = stats(scope);
      const rows =
        dimension === 'band'
          ? [
              { label: 'Ready', value: x.ready, display: n(x.ready), to: R.band('ready') },
              { label: 'Nearly ready', value: x.nearly, display: n(x.nearly), to: R.band('nearly') },
              { label: 'Needs coaching', value: x.coach, display: n(x.coach), to: R.band('coach') },
            ]
          : rowsBy(scope, dimension, (xs) => {
              const a = xs.length ? xs.map(readinessOf).reduce((p, q) => p + q, 0) / xs.length : 0;
              return { value: a, pct: a, display: `${a.toFixed(0)} of 100`, light: light(a, READY, COACH_BELOW) };
            });
      return { headline: `${x.avg} of 100`, headlineSub: `${x.ready} ready · ${x.nearly} nearly · ${x.coach} need coaching`, rows, to: R.readiness, source: 'Readiness: aptitude, CGPA, résumé, mock interviews, internships', updated: UPDATED };
    },
  },
  {
    id: 'coaching',
    label: 'Students needing coaching',
    pillar: 'Readiness',
    words: ['coaching', 'coach', 'need coaching', 'weak', 'at risk', 'struggling'],
    dimensions: ['programme', 'campus'],
    defaultDimension: 'programme',
    periods: CUR,
    defaultVisual: 'bar',
    compute: ({ scope, dimension }) => {
      const x = stats(scope);
      return {
        headline: `${x.coach} students`,
        headlineSub: `below readiness ${COACH_BELOW} · ${x.coached} being coached`,
        rows: rowsBy(scope, dimension, (xs) => {
          const c = xs.filter((y) => !y.placed && readinessOf(y) < COACH_BELOW).length;
          return { value: c, display: String(c) };
        }),
        to: R.coach,
        source: 'Readiness · KAI picks',
        updated: UPDATED,
      };
    },
  },
];

const ASK_RULES: AskRule[] = [
  {
    id: 'behind',
    match: /(furthest|most|which).*(behind|programme|program)|behind.*goal/i,
    answer: ({ scope, scopeLabel: sl }) => {
      const rows = progRows(scope).sort((a, b) => a.pct - b.pct);
      const { target } = placementGoal();
      return {
        headline: `${rows[0].p.short} is furthest from the ${target}% goal in ${sl} (${pct(rows[0].pct)} placed)`,
        body: `${rows
          .slice(0, 3)
          .map((r) => `${r.p.short}: ${pct(r.pct)} placed, ${r.coach} need coaching, readiness ${r.avg}`)
          .join('. ')}. Coaching students below ${COACH_BELOW} before the January drives moves the most placements.`,
        table: { title: 'Placement by programme', columns: ['Programme', 'Placed %', 'Need coaching', 'Avg readiness'], rows: rows.map((r) => [r.p.short, pct(r.pct), r.coach, r.avg]), rowTo: rows.map(() => R.band('coach')) },
        sources: [SOURCE, 'Readiness: aptitude, CGPA, résumé, mock interviews, internships'],
        period: '2026-27 placement season to date',
        followUps: ['Who needs coaching before the January drives?', 'Readiness by campus', 'What holds readiness back?'],
        investigate: { label: 'Open Readiness', to: R.readiness },
        pin: { prompt: 'Final-year placed by programme', title: 'Final-year placed by programme', metric: 'placed', dimension: 'programme', period: CUR[0], scope: 'selected', visual: 'progress' },
        context: { metric: 'placed', dimension: 'programme' },
      };
    },
  },
  {
    id: 'coach',
    match: /who.*(coach|help)|coach.*(first|before)|january drives/i,
    answer: ({ scope, scopeLabel: sl }) => {
      const picks = kaiPicks(placementNow()).filter((p) => !CAMPUS_NAME[scope] || p.campus === CAMPUS_NAME[scope]);
      return {
        headline: `${picks.length} students in ${sl} should be coached first`,
        body: `KAI picks students below readiness ${COACH_BELOW}, and anyone with an interview soon and a weak mock score. ${picks.filter((p) => p.interviewSoon).length} have an interview soon. Each goes to their own programme’s mentor.`,
        table: { title: 'Students to coach first', columns: ['Student', 'Readiness', 'Weakest part'], rows: picks.slice(0, 12).map((p) => [`${p.name} (${p.id})`, readinessOf(p), gapOf(p)]), rowTo: picks.slice(0, 12).map(() => R.coach) },
        sources: ['Readiness · KAI picks'],
        period: 'Today 08:00',
        followUps: ['Which programmes are furthest from the goal?', 'Students needing coaching by programme'],
        investigate: { label: 'Pick students to coach', to: R.coach },
        pin: { prompt: 'Students needing coaching by programme', title: 'Students needing coaching by programme', metric: 'coaching', dimension: 'programme', period: CUR[0], scope: 'selected', visual: 'bar' },
        context: { metric: 'coaching', dimension: 'programme' },
      };
    },
  },
];

/* ── Brief ── */
function brief(role: AdminRole): (scope: string) => BriefCard[] {
  return (scope) => {
    const x = stats(scope);
    const g = placementGoal();
    const c = coachInsight(role.name);
    const priorities: BriefItem[] = [
      { id: 'p-goal', title: g.title, pill: `Goal ${g.target}%`, sub: `Now ${pct(x.pct)} · ${x.need} still needed${g.obj ? ` · ${originChip(g.obj)}` : ''}`, tone: x.pct >= g.target ? 'success' : 'warning', to: g.obj ? `/admin/assigned/${g.obj.id}` : R.readiness, action: { label: 'Open', to: g.obj ? `/admin/assigned/${g.obj.id}` : R.readiness } },
      ...(c ? [{ id: 'p-coach', title: c.title, sub: `${c.escShort} · ${c.status}`, tone: c.statusTone === 'danger' ? ('danger' as const) : ('warning' as const), to: R.coach, action: { label: 'Pick students to coach', to: R.coach } }] : []),
      { id: 'p-nearly', title: `${x.nearly} students are nearly ready`, sub: 'A mock interview or résumé review moves them to ready', tone: 'info', to: R.band('nearly'), action: { label: 'See them', to: R.band('nearly') } },
    ];
    const last = lastReport();
    const alerts = homeInsights('placement');
    const work = heldBy('placement', assignmentsNow());
    return [
      { id: 'priorities', title: 'Your priorities', link: { label: 'View all', to: R.tasks }, tabs: [{ id: 'p', label: 'Placement goal', items: priorities }] },
      {
        id: 'following',
        title: 'Following',
        link: { label: 'Readiness', to: R.readiness },
        tabs: [
          {
            id: 'f',
            label: 'Following',
            items: [
              ...followedItems(role),
              { id: 'f-goal', title: `Placement to ${g.target}%`, tag: 'Journey', sub: `${x.placed} of ${x.finalYear} placed in ${scopeLabel(scope)} (${pct(x.pct)})`, to: R.readiness },
              { id: 'f-ready', title: 'Readiness', tag: 'Readiness', sub: `${x.avg} of 100 · ${x.ready} ready · ${x.coach} need coaching`, to: R.readiness },
              { id: 'f-track', title: 'Tracked with VC and Chairman', tag: 'Reporting', sub: last ? `${last.pct}% reported on ${last.day} · ${last.where}` : 'Not reported yet', tone: last ? last.tone : 'neutral', to: R.report, action: { label: 'Report up', to: R.report } },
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
            items: [
              ...(c ? [{ id: 'i-coach', title: c.title, sub: c.impact, tag: c.origin, isNew: true, tone: 'warning' as const, to: R.coach, action: { label: 'Pick students to coach', to: R.coach } }] : []),
              ...alerts.map((v) => ({ id: `i-${v.alert.id}`, title: v.alert.title, sub: v.alert.fact, tag: v.alert.kindLabel, tone: v.status === 'open' ? ('danger' as const) : ('info' as const), to: `${R.alerts}&alert=${v.alert.id}`, action: { label: v.alert.linkLabel, to: v.alert.link } })),
            ],
            empty: 'Nothing needs you right now.',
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
              ...(c ? [{ id: 'u-esc', title: 'Coaching must start, or KAI raises it with the Vice-Chancellor', sub: 'Students below readiness 55', tag: 'Wed 23 Dec', to: R.coach }] : []),
              ...studentsIn(scope)
                .filter((s) => !s.placed && s.interviewSoon)
                .slice(0, 4)
                .map((s) => ({ id: `u-${s.id}`, title: `${s.name}: interview soon`, sub: `${s.interviewSoon} · readiness ${readinessOf(s)}`, tag: 'Interview', to: R.band('unplaced') })),
            ],
            empty: 'Nothing coming up.',
          },
        ],
      },
    ];
  };
}

export function placementToday(role: AdminRole, extra: Partial<TodayConfig> = {}): TodayConfig {
  const d = new Date();
  return {
    userId: role.key,
    firstName: role.name.replace(/^(Dr|Prof|Mr|Ms|Mrs)\.\s*/, '').split(' ')[0],
    dateLine: `${d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })} · ${role.title}`,
    scopes: PLACEMENT_SCOPES,
    defaultScope: 'ku',
    kpis: KPIS,
    defaultKpis: ['placed', 'still-needed', 'readiness', 'need-coaching', 'offers', 'median-ctc', 'reported'],
    reports: [...reports(role), alertsReport(role, 'Reporting')],
    defaultReports: ['insights', 'by-programme', 'bands', 'coach-picks', 'by-campus', 'tracked', 'assigned'],
    pillars: ['Placement goal', 'Readiness', 'Outcomes', 'Reporting'],
    metrics: METRICS,
    dimensions: DIMENSIONS,
    vague: [{ words: ['performance', 'how are we doing', 'kpi', 'overview', 'health', 'progress'], question: 'Which measure should the report show?', metrics: ['placed', 'readiness', 'coaching'] }],
    unavailable: [
      { words: ['alumni', 'donation', 'donations'], label: 'alumni giving' },
      { words: ['hostel', 'canteen', 'transport'], label: 'campus services' },
      { words: ['salary negotiation', 'competitor', 'other universities'], label: 'other institutions’ placements' },
    ],
    chips: [
      { kind: 'add', label: 'Readiness by campus', prompt: 'Readiness by campus' },
      { kind: 'add', label: 'Coaching need by programme', prompt: 'Students needing coaching by programme' },
      { kind: 'ask', label: 'Which programmes are furthest from the goal?', prompt: 'Which programmes are furthest behind the goal?' },
    ],
    brief: brief(role),
    askRules: ASK_RULES,
    askSuggestions: ['Which programmes are furthest behind the goal?', 'Who needs coaching before the January drives?', 'Readiness by campus'],
    search: () => [],
    ...adminHooks(role),
    labels: { pulse: 'Placement Pulse', brief: 'Your brief', reports: 'Placement reports', scope: 'Campus', board: 'Today' },
    ...extra,
    headerExtra: (
      <>
        <HeaderActions />
        {extra.headerExtra}
      </>
    ),
  };
}
