/* eslint-disable @typescript-eslint/no-explicit-any */
import { ctl, EXAM_FACTS as F } from '@/data/admin/examFacts';
import { CYCLES, FULL_CYCLE } from '@/data/admin/examSchedule.sample';
import { EVAL, EXAM_NOT_FIT, PAPERS, SEATING } from '@/data/admin/intel.sample';
import { publishedExamsNow } from '@/data/shared/publishedExams';
import type { AdminRole } from '@/screens/admin/adminRole';
import { targetsNow } from '@/screens/admin/targets/targetStore';
import { todayAskHandler } from '@/screens/shared/today/search';
import type { AskRule, Dimension, KpiDef, MetricDef, ReportDef, Scope, TodayConfig } from '@/screens/shared/today/types';
import { atRiskSummary, inScope, isOpen, riskRowsNow, type RiskScope } from '@/store/atRisk';
import { allPlacements, examScheduleSnapshot, partOf } from '@/store/examSchedule';
import { counts as resultCounts, resultsNeedsYou } from '@/store/results';
import { agg, campusesOf, campusName, light, n, pct, UPDATED } from '../vcData';
import { adminHooks, briefOf, commonReports, dateLineOf, firstNameOf, helpdeskKpi } from './common';

/**
 * Controller of Examinations' Today (Dr. Meera Kulkarni). Examination only (her access): the exam timetable she builds
 * and publishes with KAI, question papers, seating, eligibility and condonation, evaluation and results, and pass rates.
 * Figures read EXAM_FACTS at her scale (ctl, as the Examination overview), the scheduler store and the results store.
 * Students at risk show the academic driver read-only (§C). Old Overview kept: "What matters today" (papers late,
 * supplementary results, Pune seating), the Examination tile (Question papers approved, Seating shortfalls),
 * My indicators, since-last-brief and the help desk.
 */

const R = { perf: '/admin/explore/domain/academic-performance', exams: '/admin/intel/exams', cycles: '/admin/exams/cycles', kai: '/admin/kai/exam-schedule', elig: '/admin/exams/eligibility', results: '/admin/exams/results', internal: '/admin/exams/internal', reports: '/admin/exams/reports' };
const P = { schedule: 'Timetable & Seating', papers: 'Papers & Evaluation', elig: 'Eligibility & Results', service: 'Work & Service' };
const SCOPES: Scope[] = [
  { id: 'ku', label: 'Ken42 University', words: ['ken42 university', 'the university', 'overall'] },
  { id: 'ku-blr', label: 'Ken42 University · Bengaluru', words: ['bengaluru', 'bangalore', 'blr'] },
  { id: 'ku-pune', label: 'Ken42 University · Pune', words: ['pune'] },
];
const scopeLabel = (s: string) => SCOPES.find((x) => x.id === s)?.label ?? s;
const kuOnly = (s: string) => (s === 'ku' ? undefined : 'Ken42 University figure (not split by campus)');
const sum = <T,>(xs: T[], f: (x: T) => number) => xs.reduce((a, x) => a + f(x), 0);
const placedNow = () => Math.min(ctl(F.exams), Object.keys(allPlacements(FULL_CYCLE, examScheduleSnapshot())).length);
const seatingIn = (s: string) => SEATING.filter((x) => s === 'ku' || (s === 'ku-pune' ? x.campus === 'Pune' : x.campus === 'Bengaluru'));
const evalLate = () => EVAL.filter((e) => !e.ready);
const STATE_LABEL: Record<string, string> = { none: 'Not started', draft: 'Draft', published: 'Published' };

/**
 * Exam-eligibility risk: open at-risk students in scope seen through the exam rules, the same logic and rows as the
 * Examination page's read-only slice (riskSlices ExamRiskSlice). Below 75% attendance is a shortfall, 65–75% can sit on
 * condonation, below 65% is detention; fees overdue over 30 days hold the hall ticket. No Students at risk access.
 */
function eligRisk(s: string) {
  const open = riskRowsNow().filter((r) => isOpen(r) && inScope(r, s as RiskScope));
  const short = open.filter((r) => r.attendance < 75);
  const detained = short.filter((r) => r.attendance < 65);
  const holds = open.filter((r) => r.feeOverdueDays > 30);
  return { short, detained, band: short.length - detained.length, holds };
}

function kpis(role: AdminRole): KpiDef[] {
  return [
    {
      id: 'timetable',
      label: 'Exam Timetable',
      icon: 'calendar',
      pillar: P.schedule,
      subtitle: `${F.cycle} exams placed by the scheduler (you build and publish it with KAI)`,
      get: (s) => {
        const placed = placedNow();
        const pub = publishedExamsNow();
        return { value: `${n(placed)} / ${n(ctl(F.exams))}`, change: pub ? 'Published' : placed ? 'Draft' : 'Not scheduled yet', changeTone: pub ? 'success' : 'danger', target: `Exams from ${F.start} · hall tickets ${F.hallTickets}`, progress: (placed / ctl(F.exams)) * 100, light: pub ? 'green' : placed ? 'amber' : 'red', source: 'Examination scheduler', updated: UPDATED, to: placed ? R.cycles : R.kai, scopeNote: kuOnly(s) };
      },
    },
    {
      id: 'papers',
      label: 'Question Papers Approved',
      icon: 'file',
      pillar: P.papers,
      subtitle: `Papers approved for ${F.cycle}; printing needs them by ${F.printBy}`,
      get: (s) => ({ value: `${n(ctl(F.papersApproved))} of ${n(ctl(F.exams))}`, change: `${n(ctl(F.papersLate))} late by ${F.daysLate} days`, changeTone: 'danger', target: `Print by ${F.printBy} · exams from ${F.start}`, progress: (F.papersApproved / F.exams) * 100, light: 'red', source: 'Examination office', updated: UPDATED, to: R.exams, scopeNote: kuOnly(s) }),
    },
    {
      id: 'seating',
      label: 'Seating Shortfalls',
      icon: 'building',
      pillar: P.schedule,
      subtitle: 'Exam sessions with more candidates than seats',
      get: (s) => {
        const xs = seatingIn(s);
        const over = sum(xs, (x) => Math.max(0, x.seated - x.cap));
        return { value: String(xs.length), change: xs.length ? `${n(over)} seats short` : 'None', changeTone: xs.length ? 'danger' : 'success', target: xs.length ? xs.map((x) => `${x.session} ${x.campus}`).join(' · ') : 'Every session fits its halls', progress: xs.length ? 100 - (over / sum(xs, (x) => x.seated)) * 100 : 100, light: xs.length ? 'red' : 'green', source: 'Examination scheduler · rooms', updated: UPDATED, to: R.cycles };
      },
    },
    {
      id: 'eligibility',
      label: 'Eligible So Far',
      icon: 'check',
      pillar: P.elig,
      subtitle: 'Students eligible for the exams, and decisions still to make',
      get: (s) => ({ value: `${F.eligiblePct}%`, change: `${n(ctl(F.toDecide))} to decide`, changeTone: 'warning', target: `${n(ctl(F.condonationBand))} in the condonation band · hall tickets ${F.hallTickets}`, progress: F.eligiblePct, light: light(F.eligiblePct, 90, 75), source: 'Attendance register · eligibility rules', updated: UPDATED, to: R.exams, scopeNote: kuOnly(s) }),
    },
    {
      id: 'evaluation',
      label: 'Results Ready by 20 Dec',
      icon: 'exam',
      pillar: P.papers,
      subtitle: 'Programmes whose evaluation will finish in time',
      get: (s) => {
        const late = evalLate();
        return { value: `${EVAL.length - late.length} / ${EVAL.length}`, change: `${late.length} programmes will miss`, changeTone: late.length ? 'danger' : 'success', target: `${n(sum(late, (e) => e.scripts))} scripts left in ${late.map((e) => e.name).join(', ') || 'none'}`, progress: ((EVAL.length - late.length) / EVAL.length) * 100, light: late.length ? 'amber' : 'green', source: 'Evaluation tracker', updated: UPDATED, to: R.exams, scopeNote: kuOnly(s) };
      },
    },
    {
      id: 'pass-rate',
      label: 'Pass Rate',
      icon: 'trophy',
      pillar: P.elig,
      subtitle: 'End-semester pass rate against the target',
      // Ken42 University's figure: no module page shows it at this scope, so the card opens Ask on the same measure
      open: () => todayAskHandler()?.('Pass rate'),
      get: (s) => {
        const a = agg(s);
        const t = targetsNow().pass.value;
        return { value: pct(a.pass), change: `${a.pass >= a.passPrev ? '+' : '−'}${Math.abs(a.pass - a.passPrev).toFixed(1)} pts vs last year`, changeTone: a.pass >= a.passPrev ? 'success' : 'danger', target: `Target ${t}% · last year ${pct(a.passPrev)}`, progress: (a.pass / t) * 100, light: light(a.pass, t, t - 5), source: 'Examination results', updated: UPDATED, to: R.perf };
      },
    },
    {
      id: 'supp-results',
      label: 'Supplementary Results',
      icon: 'refresh',
      pillar: P.elig,
      subtitle: 'Results to check, grace marks and APAAR credits',
      get: () => {
        const c = resultCounts();
        return { value: n(c.students), change: `${c.candidates} grace candidates`, changeTone: c.candidates ? 'warning' : 'success', target: `${c.passed} passed · ${c.failed} failed · ${c.noApaar} without an APAAR ID`, progress: c.students ? (c.passed / c.students) * 100 : 0, light: c.failed ? 'amber' : 'green', source: 'Results store · exam cell', updated: UPDATED, to: R.results, scopeNote: 'Supplementary cycle' };
      },
    },
    {
      id: 'academic-risk',
      label: 'Academic Risk (read-only)',
      icon: 'alert',
      pillar: P.elig,
      subtitle: 'Students at risk whose main driver is failed or missed assessments',
      get: (s) => {
        const r = atRiskSummary(s);
        const a = r.byDriver.Academic ?? 0;
        return { value: n(a), change: `of ${n(r.total)} at risk`, changeTone: 'warning', target: 'Academic driver · the Dean and HODs act on these', progress: r.total ? 100 - (a / r.total) * 100 : 100, light: a > 40 ? 'amber' : 'green', source: 'KAI early warning', updated: UPDATED };
      },
    },
    {
      id: 'elig-risk',
      label: 'Exam-eligibility Risk',
      icon: 'alert',
      pillar: P.elig,
      subtitle: 'At-risk students short of attendance or with a fee hold on the hall ticket (read-only)',
      get: (s) => {
        const e = eligRisk(s);
        return { value: n(e.short.length), change: `${e.detained.length} detention risk`, changeTone: e.detained.length ? 'danger' : 'warning', target: `${e.band} in the condonation band · ${e.holds.length} hall tickets held on ${F.hallTickets} unless fees clear`, progress: e.short.length ? (e.band / e.short.length) * 100 : 100, light: e.detained.length ? 'red' : e.short.length ? 'amber' : 'green', source: 'KAI early warning · exam rules', updated: UPDATED, to: R.exams };
      },
    },
    ...[helpdeskKpi(role, P.service)].filter((k): k is KpiDef => !!k),
  ];
}

function reports(role: AdminRole): ReportDef[] {
  return [
    ...commonReports(role, P.service),
    {
      id: 'elig-risk',
      title: 'Exam-eligibility risk',
      pillar: P.elig,
      subtitle: `At-risk students seen through the exam rules before hall tickets on ${F.hallTickets} (read-only)`,
      defaultSpan: 1,
      get: (s) => {
        const e = eligRisk(s);
        return {
          sub: `${e.short.length} short of attendance · ${e.holds.length} fee holds`,
          summary: `${e.short.length} at-risk students in ${scopeLabel(s)} are below 75% attendance: ${e.band} can sit on condonation and ${e.detained.length} face detention; ${e.holds.length} have fees overdue over 30 days, so their hall tickets are held unless Finance clears them.`,
          table: { columns: ['Student', 'Attendance', 'Exam status'], rows: [...e.short].sort((a, b) => a.attendance - b.attendance).slice(0, 8).map((r) => [r.name, `${r.attendance}%`, r.attendance < 65 ? 'Detention' : 'Condonation']), rowTo: e.short.slice(0, 8).map(() => R.exams) },
          visual: { kind: 'progress', items: [{ label: 'Condonation band (65–75%)', display: String(e.band), pct: e.short.length ? (e.band / e.short.length) * 100 : 0, light: 'amber', to: R.exams }, { label: 'Detention risk (below 65%)', display: String(e.detained.length), pct: e.short.length ? (e.detained.length / e.short.length) * 100 : 0, light: e.detained.length ? 'red' : 'green', to: R.exams }, { label: 'Hall ticket held (fees over 30 days)', display: String(e.holds.length), pct: e.short.length + e.holds.length ? (e.holds.length / Math.max(1, riskRowsNow().filter((r) => isOpen(r) && inScope(r, s as RiskScope)).length)) * 100 : 0, light: e.holds.length ? 'amber' : 'green', to: R.exams }] },
          to: R.exams,
          source: 'KAI early warning · exam rules',
          updated: UPDATED,
        };
      },
    },
    {
      id: 'papers-by-programme',
      title: 'Question papers by programme',
      pillar: P.papers,
      subtitle: 'Approved, late and not yet submitted',
      defaultSpan: 2,
      get: () => {
        const rows = [...PAPERS].sort((a, b) => b.late - a.late);
        return {
          pill: { text: `${sum(PAPERS, (p) => p.late)} late`, tone: 'danger' },
          summary: `${rows[0].name} has the most late papers (${rows[0].late}); ${sum(PAPERS, (p) => p.notSubmitted)} papers are not submitted at all.`,
          table: { columns: ['Programme', 'Papers', 'Approved', 'Late', 'Not submitted'], rows: rows.map((p) => [p.name, p.total, p.approved, p.late, p.notSubmitted]), rowTo: rows.map(() => R.exams) },
          visual: { kind: 'bars', stacked: true, categories: rows.slice(0, 8).map((p) => p.name.replace('B.Tech ', '')), series: [{ label: 'Approved', values: rows.slice(0, 8).map((p) => p.approved), color: '#173B9B' }, { label: 'Late', values: rows.slice(0, 8).map((p) => p.late), color: '#F43F5E' }] },
          to: R.exams,
          source: 'Examination office',
          updated: UPDATED,
        };
      },
    },
    {
      id: 'cycles',
      title: 'Exam timetables',
      pillar: P.schedule,
      subtitle: 'Each cycle’s UG and PG timetable: not started, draft or published',
      defaultSpan: 2,
      get: () => {
        const st = examScheduleSnapshot();
        const rows = CYCLES.flatMap((c) => (['UG', 'PG'] as const).map((p) => ({ c, p, state: partOf(c.id, p, st)?.state ?? 'none' })));
        return {
          summary: `${rows.filter((r) => r.state === 'published').length} of ${rows.length} timetables are published; ${rows.filter((r) => r.state === 'none').length} are not started.`,
          table: { columns: ['Cycle', 'Part', 'Exams', 'Dates', 'State'], rows: rows.map((r) => [r.c.name, r.p, (r.c.counts as any)[r.p], r.c.dates, STATE_LABEL[r.state] ?? r.state]), rowTo: rows.map((r) => (r.state === 'none' ? R.kai : R.cycles)) },
          visual: { kind: 'list', items: rows.map((r) => ({ title: `${r.c.name.split(' – ')[0]} · ${r.p}`, sub: `${(r.c.counts as any)[r.p]} exams · ${r.c.dates}`, metric: STATE_LABEL[r.state] ?? r.state, tone: r.state === 'published' ? 'success' : r.state === 'draft' ? 'warning' : 'danger', to: r.state === 'none' ? R.kai : R.cycles, action: r.state === 'none' ? { label: 'Create with KAI', to: R.kai } : undefined })) },
          to: R.cycles,
          source: 'Examination scheduler',
          updated: UPDATED,
        };
      },
    },
    {
      id: 'seating',
      title: 'Seating and exams that won’t fit',
      pillar: P.schedule,
      subtitle: 'Sessions over capacity and exams KAI could not place, with its fix',
      defaultSpan: 2,
      get: (s) => {
        const xs = seatingIn(s);
        return {
          pill: { text: `${xs.length + EXAM_NOT_FIT.length} to fix`, tone: 'danger' },
          summary: `${xs.length} sessions in ${scopeLabel(s)} have more candidates than seats, and ${EXAM_NOT_FIT.length} exams do not fit the timetable yet.`,
          table: { columns: ['Item', 'Problem', 'KAI’s fix'], rows: [...xs.map((x) => [`${x.session} · ${x.campus}`, `${x.seated} candidates, ${x.cap} seats`, 'Add a hall or move a paper']), ...EXAM_NOT_FIT.map((e) => [e.exam, e.why, e.fix])], rowTo: [...xs.map(() => R.cycles), ...EXAM_NOT_FIT.map(() => R.cycles)] },
          visual: { kind: 'list', items: [...xs.map((x) => ({ title: `${x.session} · ${x.campus}`, sub: `${x.seated} candidates for ${x.cap} seats`, metric: `${x.seated - x.cap} short`, tone: 'danger' as const, to: R.cycles })), ...EXAM_NOT_FIT.map((e) => ({ title: e.exam, sub: e.fix, metric: 'Won’t fit', tone: 'warning' as const, to: R.cycles }))].slice(0, 5) },
          to: R.cycles,
          source: 'Examination scheduler · rooms',
          updated: UPDATED,
        };
      },
    },
    {
      id: 'evaluation',
      title: 'Evaluation against 20 Dec',
      pillar: P.papers,
      subtitle: 'Scripts left to evaluate by programme',
      defaultSpan: 2,
      get: () => {
        const rows = EVAL.filter((e) => e.scripts > 0);
        return {
          pill: { text: `${evalLate().length} will miss`, tone: evalLate().length ? 'danger' : 'success' },
          summary: `${sum(EVAL, (e) => e.scripts)} scripts are left; ${evalLate().map((e) => e.name).join(', ')} will miss 20 Dec.`,
          table: { columns: ['Programme', 'Scripts left', 'On time'], rows: EVAL.map((e) => [e.name, e.scripts, e.ready ? 'Yes' : 'No']), rowTo: EVAL.map(() => R.results) },
          visual: { kind: 'hbars', items: rows.map((e) => ({ label: e.name, value: e.scripts, display: String(e.scripts), tone: e.ready ? 'info' : 'danger', to: R.results })) },
          to: R.results,
          source: 'Evaluation tracker',
          updated: UPDATED,
        };
      },
    },
    {
      id: 'eligibility',
      title: 'Eligibility and condonation',
      pillar: P.elig,
      subtitle: `Eligible students, decisions still to make and the 65–75% band before hall tickets on ${F.hallTickets}`,
      defaultSpan: 1,
      get: () => ({
        summary: `${F.eligiblePct}% of students are eligible so far; ${n(ctl(F.toDecide))} need a decision, ${n(ctl(F.condonationBand))} of them in the condonation band.`,
        table: { columns: ['Measure', 'Students'], rows: [['Eligible so far', `${F.eligiblePct}%`], ['Still to decide', ctl(F.toDecide)], ['In the condonation band (65–75%)', ctl(F.condonationBand)]] },
        visual: { kind: 'progress', items: [{ label: 'Eligible so far', display: `${F.eligiblePct}%`, pct: F.eligiblePct, light: light(F.eligiblePct, 90, 75), to: R.elig }, { label: 'In the condonation band', display: `${n(ctl(F.condonationBand))} of ${n(ctl(F.toDecide))} to decide`, pct: (F.condonationBand / F.toDecide) * 100, light: 'amber', note: 'Need a valid reason and documents', to: R.elig }] },
        to: R.elig,
        source: 'Attendance register · eligibility rules',
        updated: UPDATED,
      }),
    },
    {
      id: 'pass-by-campus',
      title: 'Pass rate by campus',
      pillar: P.elig,
      subtitle: 'End-semester pass rate this year and last year',
      defaultSpan: 1,
      get: (s) => {
        const cs = campusesOf(s);
        return {
          summary: `Pass rate ${pct(agg(s).pass)} in ${scopeLabel(s)} against the ${targetsNow().pass.value}% target.`,
          table: { columns: ['Campus', 'Pass rate', 'Last year'], rows: cs.map((c) => [campusName(c), pct(agg(c).pass), pct(agg(c).passPrev)]), rowTo: cs.map(() => R.results) },
          visual: { kind: 'progress', items: cs.map((c) => ({ label: campusName(c), display: pct(agg(c).pass), pct: agg(c).pass, light: light(agg(c).pass, targetsNow().pass.value, 80), note: `Last year ${pct(agg(c).passPrev)}`, to: R.results })) },
          to: R.results,
          source: 'Examination results',
          updated: UPDATED,
        };
      },
    },
    {
      id: 'supp-results',
      title: 'Supplementary results',
      pillar: P.elig,
      subtitle: 'Check, grace marks, sign and send, and APAAR credits',
      defaultSpan: 1,
      get: () => {
        const c = resultCounts();
        const todo = resultsNeedsYou();
        return {
          summary: `${c.students} students in the supplementary results: ${c.passed} passed, ${c.failed} failed, ${c.absent} absent; ${c.candidates} can get grace marks.`,
          table: { columns: ['Measure', 'Students'], rows: [['Passed', c.passed], ['Failed', c.failed], ['Absent', c.absent], ['Grace candidates', c.candidates], ['Grace given', c.graced], ['No APAAR ID', c.noApaar]] },
          visual: { kind: 'list', items: (todo.length ? todo : [{ id: 'none', title: 'Nothing waiting on results', meta: `${c.passed} of ${c.students} passed`, to: R.results }]).map((t) => ({ title: t.title, sub: t.meta, tone: todo.length ? ('warning' as const) : ('success' as const), to: t.to })) },
          to: R.results,
          source: 'Results store · exam cell',
          updated: UPDATED,
        };
      },
    },
  ];
}

const DIMENSIONS: Dimension[] = [
  { id: 'programme', label: 'Programme', words: ['programme', 'programmes', 'program', 'programs', 'course'] },
  { id: 'campus', label: 'Campus', words: ['campus', 'campuses', 'location'] },
  { id: 'session', label: 'Session', words: ['session', 'sessions', 'slot'] },
];
const CUR = [`${F.cycle}`];
const METRICS: MetricDef[] = [
  {
    id: 'papers',
    label: 'Question papers',
    pillar: P.papers,
    words: ['question paper', 'question papers', 'papers', 'paper setters'],
    dimensions: ['programme'],
    defaultDimension: 'programme',
    periods: CUR,
    defaultVisual: 'progress',
    compute: () => ({ headline: `${n(ctl(F.papersApproved))} of ${n(ctl(F.exams))} approved`, headlineSub: `${n(ctl(F.papersLate))} late by ${F.daysLate} days · print by ${F.printBy}`, rows: PAPERS.map((p) => ({ label: p.name, value: p.total ? (p.approved / p.total) * 100 : 0, pct: p.total ? (p.approved / p.total) * 100 : 0, display: `${p.approved} of ${p.total} · ${p.late} late`, light: p.late > 5 ? ('red' as const) : p.late ? ('amber' as const) : ('green' as const), to: R.exams })), columns: ['Programme', 'Approved of papers'], to: R.exams, source: 'Examination office', updated: UPDATED }),
  },
  {
    id: 'evaluation',
    label: 'Evaluation backlog',
    pillar: P.papers,
    words: ['evaluation', 'scripts', 'answer scripts', 'marking', 'valuation'],
    dimensions: ['programme'],
    defaultDimension: 'programme',
    periods: CUR,
    defaultVisual: 'bar',
    compute: () => ({ headline: `${sum(EVAL, (e) => e.scripts)} scripts left`, headlineSub: `${evalLate().length} programmes will miss 20 Dec`, rows: EVAL.filter((e) => e.scripts).map((e) => ({ label: e.name, value: e.scripts, display: `${e.scripts} scripts${e.ready ? '' : ' · will miss'}`, to: R.results })), columns: ['Programme', 'Scripts left'], to: R.results, source: 'Evaluation tracker', updated: UPDATED }),
  },
  {
    id: 'pass',
    label: 'Pass rate',
    pillar: P.elig,
    words: ['pass rate', 'pass', 'results', 'exam results', 'failures'],
    dimensions: ['campus'],
    defaultDimension: 'campus',
    periods: ['AY 2026-27'],
    defaultVisual: 'progress',
    compute: ({ scope }) => ({ headline: pct(agg(scope).pass), headlineSub: `End-semester pass rate · target ${targetsNow().pass.value}%`, rows: campusesOf(scope).map((c) => ({ label: campusName(c), value: agg(c).pass, pct: agg(c).pass, display: `${pct(agg(c).pass)} (last year ${pct(agg(c).passPrev)})`, light: light(agg(c).pass, targetsNow().pass.value, 80), to: R.results })), to: R.results, source: 'Examination results', updated: UPDATED }),
  },
  {
    id: 'seating',
    label: 'Exam seating',
    pillar: P.schedule,
    words: ['seating', 'seats', 'hall', 'halls', 'capacity', 'rooms'],
    dimensions: ['session'],
    defaultDimension: 'session',
    periods: CUR,
    defaultVisual: 'bar',
    compute: ({ scope }) => {
      const xs = seatingIn(scope);
      if (!xs.length) return null;
      return { headline: `${xs.length} sessions short`, headlineSub: `${n(sum(xs, (x) => x.seated - x.cap))} seats short in ${scopeLabel(scope)}`, rows: xs.map((x) => ({ label: `${x.session} · ${x.campus}`, value: x.seated, pct: (x.cap / x.seated) * 100, display: `${x.seated} candidates · ${x.cap} seats`, light: 'red' as const, to: R.cycles })), columns: ['Session', 'Candidates · seats'], to: R.cycles, source: 'Examination scheduler · rooms', updated: UPDATED };
    },
  },
];

const ASK_RULES: AskRule[] = [
  {
    id: 'readiness',
    match: /ready|readiness|on track for|will we make|exams? (start|begin)/i,
    answer: () => {
      const placed = placedNow();
      return {
        headline: `${F.cycle}: ${n(placed)} of ${n(ctl(F.exams))} exams placed, ${n(ctl(F.papersLate))} papers late`,
        body: `Exams start ${F.start} and hall tickets go out ${F.hallTickets}. Printing needs every paper by ${F.printBy}; ${n(ctl(F.papersLate))} are ${F.daysLate} days late (Law, ECE and Mechanical most). ${SEATING.length} Pune sessions have more candidates than seats, ${EXAM_NOT_FIT.length} exams don’t fit yet, and ${n(ctl(F.toDecide))} eligibility decisions are open.`,
        metrics: [
          { label: 'Placed', value: `${n(placed)} / ${n(ctl(F.exams))}` },
          { label: 'Papers late', value: n(ctl(F.papersLate)) },
          { label: 'Seating short', value: String(SEATING.length) },
          { label: 'To decide', value: n(ctl(F.toDecide)) },
        ],
        sources: ['Examination scheduler', 'Examination office', 'Eligibility rules'],
        period: F.cycle,
        followUps: ['Question papers by programme', 'Exam seating by session', 'Evaluation backlog by programme'],
        investigate: { label: placed ? 'Open exam timetable' : 'Create exam timetable with KAI', to: placed ? R.cycles : R.kai },
        context: { metric: 'papers' },
      };
    },
  },
];

export function examsToday(role: AdminRole, extra: Partial<TodayConfig> = {}): TodayConfig {
  return {
    userId: role.key,
    firstName: firstNameOf(role),
    dateLine: dateLineOf(role),
    scopes: SCOPES,
    defaultScope: 'ku',
    kpis: kpis(role),
    defaultKpis: ['timetable', 'papers', 'seating', 'eligibility', 'evaluation', 'pass-rate', 'supp-results', 'elig-risk'],
    reports: reports(role),
    defaultReports: ['decisions', 'cycles', 'papers-by-programme', 'seating', 'evaluation', 'eligibility', 'elig-risk', 'supp-results', 'my-indicators', 'helpdesk'],
    pillars: [P.schedule, P.papers, P.elig, P.service],
    metrics: METRICS,
    dimensions: DIMENSIONS,
    vague: [{ words: ['performance', 'how are we doing', 'kpi', 'overview', 'health', 'progress', 'status'], question: 'Which measure should the report show?', metrics: ['papers', 'evaluation', 'pass', 'seating'] }],
    unavailable: [
      { words: ['proctoring', 'cctv', 'malpractice'], label: 'proctoring or malpractice' },
      { words: ['invigilator pay', 'remuneration'], label: 'invigilator remuneration' },
      { words: ['fee', 'fees', 'budget', 'salary'], label: 'finance (not part of Examination)' },
      { words: ['placement', 'admissions'], label: 'placement or admissions (not part of Examination)' },
    ],
    chips: [
      { kind: 'add', label: 'Question papers by programme', prompt: 'Question papers by programme' },
      { kind: 'add', label: 'Evaluation backlog by programme', prompt: 'Evaluation backlog by programme' },
      { kind: 'add', label: 'Pass rate by campus', prompt: 'Pass rate by campus' },
      { kind: 'ask', label: 'Are we ready for the January exams?', prompt: 'Are we ready for the January exams?' },
    ],
    brief: briefOf(role, {
      priorities: () => [
        { id: 'xp-tt', title: `Publish the ${F.cycle} timetable`, pill: publishedExamsNow() ? 'Published' : `${n(placedNow())} placed`, sub: `Before hall tickets on ${F.hallTickets}`, tone: publishedExamsNow() ? 'success' : 'warning', to: R.cycles, action: { label: placedNow() ? 'Open timetable' : 'Create with KAI', to: placedNow() ? R.cycles : R.kai } },
        { id: 'xp-papers', title: 'Approve the late question papers', pill: `${n(ctl(F.papersLate))} late`, sub: `Print by ${F.printBy}`, tone: 'danger', to: R.exams },
      ],
      upcoming: () => [
        { id: 'u-print', title: 'Question papers to print', sub: `${n(ctl(F.papersLate))} still to approve`, due: F.printByIso, to: R.exams },
        { id: 'u-hall', title: `Hall tickets for ${F.cycle}`, sub: `${n(ctl(F.toDecide))} eligibility decisions open`, due: F.hallTicketsIso, to: R.elig },
        { id: 'u-start', title: `${F.cycle} exams begin`, sub: `${n(ctl(F.exams))} exams`, due: F.startIso, to: R.cycles },
        { id: 'u-re', title: 'Re-examinations', sub: CYCLES[1].dates, due: '2027-01-11', to: R.cycles },
      ],
      waiting: () => resultsNeedsYou().map((t) => ({ id: t.id, title: t.title, sub: t.meta, to: t.to, action: { label: 'Open', to: t.to } })),
    }),
    askRules: ASK_RULES,
    askSuggestions: ['Are we ready for the January exams?', 'Question papers by programme', 'Exam seating by session'],
    // The role's own wording (not the Vice-Chancellor's "University Pulse" / "leadership brief")
    labels: { pulse: 'Examinations pulse', brief: 'Your brief', reports: 'Examination reports', board: 'Today' },
    search: () => [],
    ...adminHooks(role),
    ...extra,
  };
}
