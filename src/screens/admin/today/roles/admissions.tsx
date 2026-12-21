/* eslint-disable @typescript-eslint/no-explicit-any */
import { ADM_FUNNEL, ADMISSIONS } from '@/data/admin/group.sample';
import type { AdminRole } from '@/screens/admin/adminRole';
import { APPS, CALLS, FUNNEL, LEADS, SOURCES } from '@/screens/admin/intel/AdmissionsIntel';
import { filledOf } from '@/screens/admin/journeys/admissions/admissionsStore';
import { isBehind, progByName } from '@/screens/admin/journeys/admissions/intakeModel';
import { seatFill } from '@/screens/admin/proactive/metrics';
import { fmtTarget, targetDef, targetsNow } from '@/screens/admin/targets/targetStore';
import type { AskRule, Dimension, KpiDef, MetricDef, ReportDef, Scope, TodayConfig } from '@/screens/shared/today/types';
import { agg, campusesOf, campusName, light, n, pct, UPDATED } from '../vcData';
import { adminHooks, briefOf, commonReports, dateLineOf, firstNameOf, type RoleTask } from './common';

/**
 * Admissions Head's Today (Mr. Ravi Kumar). Only Admissions (his access): enquiries, leads, applications, offers, seat
 * fill against last year and the 2027-28 intake target he proposes. Programmes are the group's ADMISSIONS rows (the
 * Admissions module's own), seats filled read the admissions journey (weekly reports), and the all-programme seat fill
 * is the shared seatFill() the cockpit and KAI home read. Old Overview kept: "What matters today" (leads waiting for a
 * first call, programmes behind last year, documents to check) and the Admissions tile (Seats filled for 2027, Leads
 * with first contact overdue).
 */

const R = { adm: '/admin/intel/admissions', leads: '/admin/intel/admissions?tab=leads', apps: '/admin/intel/admissions?tab=applications', progs: '/admin/intel/admissions?tab=programmes', calls: '/admin/intel/admissions?tab=enquiries', plan: '/admin/intel/admissions?tab=plan', target: '/admin/intel/admissions?tab=target', seats: '/admin/intel/admissions?tab=seats' };
const planFor = (prog: string) => `${R.plan}&prog=${encodeURIComponent(prog)}`;
const P = { seats: 'Seats & Intake', pipeline: 'Leads & Applications', outreach: 'Enquiries & Outreach', service: 'Work & Alerts' };

const SCOPES: Scope[] = [
  { id: 'all', label: 'All programmes', words: ['all programmes', 'all programs', 'overall', 'everything'] },
  { id: 'ku', label: 'Ken42 University', words: ['ken42 university', 'the university'] },
  { id: 'ku-blr', label: 'Ken42 University · Bengaluru', words: ['bengaluru', 'bangalore', 'blr'] },
  { id: 'ku-pune', label: 'Ken42 University · Pune', words: ['pune'] },
];
const scopeLabel = (s: string) => SCOPES.find((x) => x.id === s)?.label ?? s;
const allOnly = (s: string) => (s === 'all' ? undefined : 'All programmes (not split by campus)');

/** Programmes in a scope, with seats filled from the admissions journey */
function progs(s: string) {
  return (ADMISSIONS as any[])
    .filter((p) => s === 'all' || (s === 'ku' ? p.inst === 'ku' : p.campus === s))
    .map((p) => {
      const filled = filledOf(p.prog);
      return { prog: p.prog as string, campus: p.campus as string, seats: p.seats as number, applied: p.applied as number, offered: p.offered as number, filled, fill: (filled / p.seats) * 100, last: p.last as number, behind: !!progByName(p.prog) && isBehind(progByName(p.prog)!) };
    });
}
function fillOf(s: string) {
  if (s === 'all') {
    const f = seatFill();
    return { pct: f.pct, filled: f.accepted, seats: f.seats };
  }
  const ps = progs(s);
  const seats = ps.reduce((x, p) => x + p.seats, 0);
  const filled = ps.reduce((x, p) => x + p.filled, 0);
  return { pct: seats ? (filled / seats) * 100 : 0, filled, seats };
}
const newLeads = () => LEADS.filter((l) => l.due === 'First contact overdue');

function kpis(): KpiDef[] {
  return [
    {
      id: 'seat-fill',
      label: 'Seats Filled for 2027',
      icon: 'student',
      pillar: P.seats,
      subtitle: 'Accepted offers against seats, all programmes or one campus',
      get: (s) => {
        const f = fillOf(s);
        const ps = progs(s);
        const last = ps.length ? ps.reduce((x, p) => x + p.last * p.seats, 0) / ps.reduce((x, p) => x + p.seats, 0) : 0;
        return { value: `${Math.round(f.pct)}%`, change: `${n(f.filled)} of ${n(f.seats)} seats`, changeTone: f.pct >= last ? 'success' : 'warning', target: `Last year ${pct(last, 0)} at this point · ${ps.filter((p) => p.behind).length} programmes behind`, progress: f.pct, light: light(f.pct, last, last - 10), source: 'Admissions CRM · weekly seat reports', updated: UPDATED, to: R.seats };
      },
    },
    {
      id: 'leads-overdue',
      label: 'Leads Waiting for a First Call',
      icon: 'phone',
      pillar: P.pipeline,
      subtitle: 'New leads past their 2-hour first-contact time',
      get: (s) => {
        const late = newLeads();
        const today = LEADS.filter((l) => l.due === 'Follow up today').length;
        return { value: String(late.length), change: `${today} follow-ups today`, changeTone: late.length ? 'danger' : 'success', target: `${late.filter((l) => l.owner === 'Not assigned').length} not assigned · ${LEADS.filter((l) => l.stage === 'Possible duplicate').length} possible duplicate`, progress: ((LEADS.length - late.length) / LEADS.length) * 100, light: late.length ? 'red' : 'green', source: 'Admissions CRM · leads', updated: UPDATED, to: R.leads, scopeNote: allOnly(s) };
      },
    },
    {
      id: 'intake',
      label: 'New-student Intake',
      icon: 'users',
      pillar: P.seats,
      subtitle: 'Admitted this year against plan (the intake target you propose)',
      get: (s) => {
        if (s === 'all') {
          const now = targetDef('intake').now();
          const t = targetsNow().intake;
          return { value: n(now), change: t.status === 'approved' ? 'Target approved' : t.status === 'proposed' ? 'Your change is with the VC' : t.status === 'withChairman' ? 'With the Chairman' : 'Returned to you', changeTone: t.status === 'returned' ? 'danger' : 'info', target: `Target ${fmtTarget('intake', t.value)} · all institutions`, progress: (now / t.value) * 100, light: light((now / t.value) * 100, 100, 95), source: 'Ken42 SIS · targets', updated: UPDATED, to: R.adm };
        }
        const a = agg(s);
        return { value: n(a.intake), change: `${a.intake >= a.intakePrev ? '+' : '−'}${Math.abs(a.intake - a.intakePrev)} vs last year`, changeTone: a.intake >= a.intakePrev ? 'success' : 'danger', target: `${n(a.intake)} of ${n(a.intakeTarget)} planned · ${a.seatUtil.toFixed(0)}% of sanctioned seats`, progress: (a.intake / a.intakeTarget) * 100, light: light((a.intake / a.intakeTarget) * 100, 100, 95), source: 'Ken42 SIS · admissions', updated: UPDATED, to: R.target };
      },
    },
    {
      id: 'applications',
      label: 'Applications Waiting',
      icon: 'file',
      pillar: P.pipeline,
      subtitle: 'Applications in document check, evaluation, interview and offer approval',
      get: (s) => {
        const open = APPS.reduce((x, a) => x + a.n, 0);
        const late = APPS.reduce((x, a) => x + a.late, 0);
        return { value: n(open), change: `${late} past their time`, changeTone: 'danger', target: `${APPS[0].n} in document check · ${APPS[3].n} at offer approval`, progress: 100 - (late / open) * 100, light: light(100 - (late / open) * 100, 85, 70), source: 'Admissions CRM · applications', updated: UPDATED, to: R.apps, scopeNote: allOnly(s) };
      },
    },
    {
      id: 'offer-acceptance',
      label: 'Offer Acceptance',
      icon: 'target',
      pillar: P.seats,
      subtitle: 'Offers accepted against offers made',
      get: (s) => {
        const f = ADM_FUNNEL as any;
        if (s === 'all') return { value: pct(f.offerAcceptance), change: `last year ${pct(f.offerAcceptancePrev)}`, changeTone: f.offerAcceptance >= f.offerAcceptancePrev ? 'success' : 'danger', target: `${n(f.accepted)} of ${n(f.offers)} offers accepted`, progress: (f.offerAcceptance / f.offerAcceptancePrev) * 100, light: f.offerAcceptance >= f.offerAcceptancePrev ? 'green' : 'amber', source: 'Admissions CRM', updated: UPDATED, to: R.adm };
        const ps = progs(s);
        const off = ps.reduce((x, p) => x + p.offered, 0);
        const acc = ps.reduce((x, p) => x + p.filled, 0);
        return { value: pct((acc / off) * 100), change: `${n(acc)} of ${n(off)} offers`, changeTone: 'info', target: `Group last year ${pct(f.offerAcceptancePrev)}`, progress: (acc / off / (f.offerAcceptancePrev / 100)) * 100, light: (acc / off) * 100 >= f.offerAcceptancePrev ? 'green' : 'amber', source: 'Admissions CRM', updated: UPDATED, to: R.progs };
      },
    },
    {
      id: 'enquiries',
      label: 'Enquiries This Cycle',
      icon: 'message',
      pillar: P.outreach,
      subtitle: 'Enquiries, applications and confirmed seats',
      get: (s) => {
        const f = ADM_FUNNEL as any;
        const paid = FUNNEL[FUNNEL.length - 1].value;
        return { value: n(f.enquiries), change: `${pct((f.applications / f.enquiries) * 100, 0)} applied`, changeTone: 'info', target: `${n(f.applications)} applications · ${n(paid)} seats confirmed with fee paid`, progress: (f.applications / f.enquiries) * 100, light: 'green', source: 'Admissions CRM', updated: UPDATED, to: R.adm, scopeNote: allOnly(s) };
      },
    },
    {
      id: 'behind',
      label: 'Programmes Behind',
      icon: 'trend-down',
      pillar: P.seats,
      subtitle: 'Programmes behind last year’s seat fill (KAI plans a push)',
      get: (s) => {
        const ps = progs(s);
        const b = ps.filter((p) => p.behind);
        return { value: `${b.length} of ${ps.length}`, change: b[0] ? b[0].prog : 'None behind', changeTone: b.length ? 'warning' : 'success', target: b.length ? `${b.map((p) => p.prog).join(', ')}` : 'Every programme is level with last year', progress: ps.length ? ((ps.length - b.length) / ps.length) * 100 : 100, light: b.length > 1 ? 'amber' : 'green', source: 'Admissions CRM · last year’s intake', updated: UPDATED, to: R.plan };
      },
    },
  ];
}

function reports(role: AdminRole): ReportDef[] {
  const tasks = (): RoleTask[] => {
    const behind = progs('all').filter((p) => p.behind).sort((a, b) => a.fill - a.last - (b.fill - b.last));
    return [
      ...(newLeads().length ? [{ title: `${newLeads().length} new leads are waiting for their first call`, sub: newLeads().map((l) => l.name).join(', '), to: R.leads, label: 'Open leads' }] : []),
      ...(behind[0] ? [{ title: `${behind[0].prog} is behind last year on seats filled`, sub: `${pct(behind[0].fill, 0)} filled against ${behind[0].last}% last year`, to: planFor(behind[0].prog), label: 'Plan a push with KAI' }] : []),
      { title: 'Applications waiting for documents to be checked', sub: `${APPS[0].n} in document check · ${APPS[0].late} late`, to: R.apps, label: 'Clear with KAI' },
    ];
  };
  return [
    ...commonReports(role, P.service, tasks),
    {
      id: 'funnel',
      title: 'Admissions funnel',
      pillar: P.pipeline,
      subtitle: 'Enquiries → applications → offers → accepted → fee paid',
      defaultSpan: 2,
      get: (s) => ({
        sub: s === 'all' ? `${n((ADM_FUNNEL as any).accepted)} of ${n((ADM_FUNNEL as any).seats)} seats accepted for 2027` : 'All programmes (the funnel is not split by campus)',
        summary: `${n(FUNNEL[0].value)} enquiries became ${n(FUNNEL[1].value)} applications, ${n(FUNNEL[2].value)} offers and ${n(FUNNEL[3].value)} acceptances; ${n(FUNNEL[4].value)} have paid the fee.`,
        table: { columns: ['Stage', 'Count', 'Conversion'], rows: FUNNEL.map((f, i) => [f.label, f.value, i ? pct((f.value / FUNNEL[i - 1].value) * 100, 0) : '—']) },
        visual: { kind: 'funnel', items: FUNNEL.map((f, i) => ({ label: f.label, value: f.value, display: n(f.value), conv: i ? pct((f.value / FUNNEL[i - 1].value) * 100, 0) : undefined })) },
        to: R.adm,
        source: 'Admissions CRM',
        updated: UPDATED,
      }),
    },
    {
      id: 'seats-by-programme',
      title: 'Seats by programme',
      pillar: P.seats,
      subtitle: 'Seats filled against last year, with a KAI push for programmes behind',
      defaultSpan: 2,
      get: (s) => {
        const ps = progs(s);
        if (!ps.length) return null;
        return {
          pill: { text: `${ps.filter((p) => p.behind).length} behind`, tone: ps.some((p) => p.behind) ? 'warning' : 'success' },
          summary: `${ps.filter((p) => p.behind).length} of ${ps.length} programmes in ${scopeLabel(s)} are behind last year’s seat fill.`,
          table: { columns: ['Programme', 'Seats', 'Applied', 'Offered', 'Filled', 'Fill %', 'Last year'], rows: ps.map((p) => [p.prog, p.seats, p.applied, p.offered, p.filled, pct(p.fill), `${p.last}%`]), rowTo: ps.map((p) => (p.behind ? planFor(p.prog) : R.progs)) },
          visual: { kind: 'progress', items: ps.map((p) => ({ label: p.prog, pill: p.behind ? 'Behind' : undefined, display: `${p.filled} / ${p.seats}`, pct: p.fill, light: p.fill >= p.last ? 'green' : p.behind ? 'red' : 'amber', note: `Last year ${p.last}%`, to: p.behind ? planFor(p.prog) : R.progs })) },
          to: R.progs,
          source: 'Admissions CRM · weekly seat reports',
          updated: UPDATED,
        };
      },
    },
    {
      id: 'leads',
      title: 'Leads needing action',
      pillar: P.pipeline,
      subtitle: 'First contact overdue, follow-ups due and possible duplicates',
      defaultSpan: 2,
      get: () => ({
        pill: { text: `${newLeads().length} overdue`, tone: newLeads().length ? 'danger' : 'success' },
        summary: `${newLeads().length} leads are past their first-contact time and ${LEADS.filter((l) => l.due === 'Follow up today').length} need a follow-up today.`,
        table: { columns: ['Lead', 'Programme', 'Source', 'Stage', 'Next step', 'Owner'], rows: LEADS.map((l) => [l.name, l.prog, l.source, l.stage, l.due, l.owner]), rowTo: LEADS.map(() => R.leads) },
        visual: { kind: 'list', items: LEADS.slice(0, 4).map((l) => ({ title: `${l.name} · ${l.prog}`, sub: `${l.source} · ${l.owner} · ${l.age} ago`, metric: l.due, tone: l.due === 'First contact overdue' ? 'danger' : l.stage === 'Possible duplicate' ? 'warning' : 'info', to: R.leads })) },
        more: { label: `View all ${LEADS.length}`, to: R.leads },
        to: R.leads,
        source: 'Admissions CRM · leads',
        updated: UPDATED,
      }),
    },
    {
      id: 'applications',
      title: 'Applications in progress',
      pillar: P.pipeline,
      subtitle: 'Applications by stage and how many are past their time',
      defaultSpan: 2,
      get: () => ({
        summary: `${n(APPS.reduce((x, a) => x + a.n, 0))} applications are in progress; ${APPS.reduce((x, a) => x + a.late, 0)} are past their time.`,
        table: { columns: ['Stage', 'Applications', 'Late', 'Note'], rows: APPS.map((a) => [a.stage, a.n, a.late, a.what]), rowTo: APPS.map(() => R.apps) },
        visual: { kind: 'bars', categories: APPS.map((a) => a.stage), categoryTo: APPS.map(() => R.apps), stacked: true, series: [{ label: 'On time', values: APPS.map((a) => a.n - a.late), color: '#173B9B' }, { label: 'Late', values: APPS.map((a) => a.late), color: '#F43F5E' }] },
        to: R.apps,
        source: 'Admissions CRM · applications',
        updated: UPDATED,
      }),
    },
    {
      id: 'call-now',
      title: 'Call now',
      pillar: P.outreach,
      subtitle: 'Offer holders and applicants KAI thinks will decide this week',
      defaultSpan: 1,
      get: () => ({
        summary: `${CALLS.filter((c) => c.score === 'High').length} high-priority calls today.`,
        table: { columns: ['Who', 'Programme', 'Why', 'Priority'], rows: CALLS.map((c) => [c.who, c.prog, c.why, c.score]), rowTo: CALLS.map(() => R.calls) },
        visual: { kind: 'list', items: CALLS.map((c) => ({ title: `${c.who} · ${c.prog}`, sub: c.why, metric: c.score, tone: c.score === 'High' ? 'danger' : 'warning', to: R.calls })) },
        to: R.calls,
        source: 'Admissions CRM · KAI propensity',
        updated: UPDATED,
      }),
    },
    {
      id: 'sources',
      title: 'Where enquiries come from',
      pillar: P.outreach,
      subtitle: 'Share of enquiries by channel',
      defaultSpan: 1,
      get: () => ({
        summary: `${SOURCES[0].label} brings the most enquiries (${SOURCES[0].value}%).`,
        table: { columns: ['Channel', 'Share %'], rows: SOURCES.map((x) => [x.label, x.value]) },
        visual: { kind: 'hbars', unit: '%', items: SOURCES.map((x) => ({ label: x.label, value: x.value, display: `${x.value}%`, to: R.adm })) },
        to: R.adm,
        source: 'Admissions CRM',
        updated: UPDATED,
      }),
    },
    {
      id: 'intake-by-campus',
      title: 'Intake by campus',
      pillar: P.seats,
      subtitle: 'Admitted this year against plan and last year',
      defaultSpan: 2,
      get: (s) => {
        const cs = campusesOf(s === 'all' ? 'ku' : s);
        return {
          summary: `${cs.map((c) => `${campusName(c)} ${agg(c).intake} of ${agg(c).intakeTarget}`).join('; ')} admitted against plan.`,
          table: { columns: ['Campus', 'Admitted', 'Plan', 'Last year'], rows: cs.map((c) => [campusName(c), agg(c).intake, agg(c).intakeTarget, agg(c).intakePrev]), rowTo: cs.map(() => R.target) },
          visual: { kind: 'bars', categories: cs.map(campusName), series: [{ label: 'Admitted', values: cs.map((c) => agg(c).intake), color: '#173B9B' }, { label: 'Plan', values: cs.map((c) => agg(c).intakeTarget), color: '#CBD5E1' }, { label: 'Last year', values: cs.map((c) => agg(c).intakePrev), color: '#0EA5E9' }] },
          to: R.target,
          source: 'Ken42 SIS · admissions',
          updated: UPDATED,
        };
      },
    },
  ];
}

const DIMENSIONS: Dimension[] = [
  { id: 'programme', label: 'Programme', words: ['programme', 'programmes', 'program', 'programs', 'course'] },
  { id: 'campus', label: 'Campus', words: ['campus', 'campuses', 'location'] },
  { id: 'stage', label: 'Stage', words: ['stage', 'stages', 'step'] },
  { id: 'channel', label: 'Channel', words: ['channel', 'source', 'sources'] },
];
const CUR = ['2027 intake'];
const METRICS: MetricDef[] = [
  {
    id: 'seat-fill',
    label: 'Seat fill',
    pillar: P.seats,
    words: ['seat fill', 'seats filled', 'seats', 'seat', 'fill', 'filled'],
    dimensions: ['programme', 'campus'],
    defaultDimension: 'programme',
    periods: CUR,
    defaultVisual: 'progress',
    compute: ({ scope, dimension }) => {
      const ps = progs(scope);
      if (!ps.length) return null;
      const f = fillOf(scope);
      const rows =
        dimension === 'campus'
          ? [...new Set(ps.map((p) => p.campus))].map((c) => {
              const xs = ps.filter((p) => p.campus === c);
              const st = xs.reduce((a, p) => a + p.seats, 0);
              const fl = xs.reduce((a, p) => a + p.filled, 0);
              return { label: campusName(c), value: (fl / st) * 100, pct: (fl / st) * 100, display: `${fl} of ${st} seats`, light: light((fl / st) * 100, 80, 65), to: R.seats };
            })
          : ps.map((p) => ({ label: p.prog, value: p.fill, pct: p.fill, display: `${p.filled} of ${p.seats} · last year ${p.last}%`, light: p.fill >= p.last ? ('green' as const) : p.behind ? ('red' as const) : ('amber' as const), to: p.behind ? planFor(p.prog) : R.progs }));
      return { headline: `${Math.round(f.pct)}% filled`, headlineSub: `${n(f.filled)} of ${n(f.seats)} seats · ${scopeLabel(scope)}`, rows, columns: [dimension === 'campus' ? 'Campus' : 'Programme', 'Seats filled'], to: R.seats, source: 'Admissions CRM · weekly seat reports', updated: UPDATED };
    },
  },
  {
    id: 'applications',
    label: 'Applications',
    pillar: P.pipeline,
    words: ['applications', 'application', 'applied', 'applicants', 'offers', 'offer'],
    dimensions: ['programme', 'stage'],
    defaultDimension: 'programme',
    periods: CUR,
    defaultVisual: 'bar',
    compute: ({ scope, dimension }) => {
      if (dimension === 'stage') return { headline: `${n(APPS.reduce((x, a) => x + a.n, 0))} in progress`, headlineSub: `${APPS.reduce((x, a) => x + a.late, 0)} past their time · all programmes`, rows: APPS.map((a) => ({ label: a.stage, value: a.n, display: `${a.n} · ${a.late} late`, to: R.apps })), columns: ['Stage', 'Applications · late'], to: R.apps, source: 'Admissions CRM · applications', updated: UPDATED };
      const ps = progs(scope);
      if (!ps.length) return null;
      return { headline: `${n(ps.reduce((x, p) => x + p.applied, 0))} applications`, headlineSub: `${n(ps.reduce((x, p) => x + p.offered, 0))} offers made · ${scopeLabel(scope)}`, rows: ps.map((p) => ({ label: p.prog, value: p.applied, display: `${n(p.applied)} applied · ${p.offered} offers`, to: R.progs })), columns: ['Programme', 'Applied · offers'], to: R.progs, source: 'Admissions CRM', updated: UPDATED };
    },
  },
  {
    id: 'enquiries',
    label: 'Enquiries',
    pillar: P.outreach,
    words: ['enquiries', 'enquiry', 'inquiries', 'leads', 'lead', 'channel', 'marketing'],
    dimensions: ['channel'],
    defaultDimension: 'channel',
    periods: CUR,
    defaultVisual: 'bar',
    compute: () => {
      const f = ADM_FUNNEL as any;
      return { headline: `${n(f.enquiries)} enquiries`, headlineSub: `${n(f.applications)} became applications · all programmes`, rows: SOURCES.map((x) => ({ label: x.label, value: x.value, display: `${x.value}% · about ${n((f.enquiries * x.value) / 100)}`, to: R.adm })), columns: ['Channel', 'Share of enquiries'], to: R.adm, source: 'Admissions CRM', updated: UPDATED };
    },
  },
  {
    id: 'intake',
    label: 'Intake against plan',
    pillar: P.seats,
    words: ['intake', 'admitted', 'enrolment', 'enrollment', 'new students'],
    dimensions: ['campus'],
    defaultDimension: 'campus',
    periods: ['AY 2026-27'],
    defaultVisual: 'progress',
    compute: ({ scope }) => {
      const cs = campusesOf(scope === 'all' ? 'ku' : scope);
      const a = agg(scope === 'all' ? 'ku' : scope);
      return { headline: `${n(a.intake)} admitted`, headlineSub: `${n(a.intakeTarget)} planned · Ken42 University`, rows: cs.map((c) => ({ label: campusName(c), value: agg(c).intake, pct: (agg(c).intake / agg(c).intakeTarget) * 100, display: `${agg(c).intake} of ${agg(c).intakeTarget}`, light: light((agg(c).intake / agg(c).intakeTarget) * 100, 100, 95), note: `Last year ${agg(c).intakePrev}`, to: R.target })), columns: ['Campus', 'Admitted of plan'], to: R.target, source: 'Ken42 SIS · admissions', updated: UPDATED };
    },
  },
];

const ASK_RULES: AskRule[] = [
  {
    id: 'behind',
    match: /(which|what).*(behind|lagging|slow)|behind last year/i,
    answer: ({ scope, scopeLabel: sl }) => {
      const ps = progs(scope).sort((a, b) => a.fill - a.last - (b.fill - b.last));
      const b = ps.filter((p) => p.behind);
      return {
        headline: b.length ? `${b.length} programmes in ${sl} are behind last year; ${b[0].prog} is furthest behind` : `No programme in ${sl} is behind last year`,
        body: b.length ? `${b.map((p) => `${p.prog} is at ${pct(p.fill, 0)} against ${p.last}% last year`).join('; ')}. KAI can plan a push: offers to waitlisted applicants, counsellor calls and a scholarship webinar.` : 'Every programme is level with or ahead of last year.',
        table: { title: 'Seat fill by programme', columns: ['Programme', 'Filled', 'Seats', 'Fill %', 'Last year'], rows: ps.map((p) => [p.prog, p.filled, p.seats, pct(p.fill), `${p.last}%`]), rowTo: ps.map((p) => (p.behind ? planFor(p.prog) : R.progs)) },
        sources: ['Admissions CRM · weekly seat reports'],
        period: '2027 intake to date',
        followUps: ['Applications by stage', 'Enquiries by channel', 'Intake against plan by campus'],
        investigate: b[0] ? { label: 'Plan a push with KAI', to: planFor(b[0].prog) } : { label: 'Investigate', to: R.progs },
        pin: { prompt: 'Seat fill by programme', title: 'Seat fill by programme', metric: 'seat-fill', dimension: 'programme', period: CUR[0], scope: 'selected', visual: 'progress' },
        context: { metric: 'seat-fill', dimension: 'programme' },
      };
    },
  },
];

export function admissionsToday(role: AdminRole, extra: Partial<TodayConfig> = {}): TodayConfig {
  return {
    userId: role.key,
    firstName: firstNameOf(role),
    dateLine: dateLineOf(role),
    scopes: SCOPES,
    defaultScope: 'all',
    kpis: kpis(),
    defaultKpis: ['seat-fill', 'leads-overdue', 'intake', 'applications', 'offer-acceptance', 'enquiries', 'behind'],
    reports: reports(role),
    defaultReports: ['decisions', 'seats-by-programme', 'funnel', 'leads', 'applications', 'call-now', 'sources', 'intake-by-campus', 'kai-alerts'],
    pillars: [P.seats, P.pipeline, P.outreach, P.service],
    metrics: METRICS,
    dimensions: DIMENSIONS,
    vague: [{ words: ['performance', 'how are we doing', 'kpi', 'overview', 'health', 'conversion', 'numbers'], question: 'Which measure should the report show?', metrics: ['seat-fill', 'applications', 'enquiries', 'intake'] }],
    unavailable: [
      { words: ['competitor', 'rival', 'market share'], label: 'competitor intake' },
      { words: ['ad spend', 'cost per lead', 'campaign roi', 'google ads'], label: 'marketing spend' },
      { words: ['alumni', 'donation'], label: 'alumni' },
      { words: ['placement', 'salary', 'ctc'], label: 'placement (not part of Admissions)' },
    ],
    chips: [
      { kind: 'add', label: 'Seat fill by programme', prompt: 'Seat fill by programme' },
      { kind: 'add', label: 'Applications by stage', prompt: 'Applications by stage' },
      { kind: 'add', label: 'Enquiries by channel', prompt: 'Enquiries by channel' },
      { kind: 'ask', label: 'Which programmes are behind last year?', prompt: 'Which programmes are behind last year?' },
    ],
    brief: briefOf(role, {
      priorities: () => {
        const f = fillOf('all');
        return [{ id: 'ap-fill', title: 'Fill 2027 seats', pill: `${Math.round(f.pct)}% filled`, sub: `${n(f.filled)} of ${n(f.seats)} seats · ${progs('all').filter((p) => p.behind).length} programmes behind`, tone: 'warning', to: R.seats, action: { label: 'Open seat fill', to: R.seats } }];
      },
      upcoming: () => [
        { id: 'u-offers', title: 'Offer round 2 closes', sub: `${APPS[3].n} offers at approval`, due: '2027-01-10', to: R.apps },
        { id: 'u-target', title: '2027-28 intake target to the Vice-Chancellor', sub: 'Intake target', due: '2027-01-20', to: R.target },
      ],
      waiting: () => newLeads().map((l) => ({ id: `ld-${l.name}`, title: `${l.name} · ${l.prog}`, sub: `${l.source} · ${l.age} ago · first contact overdue`, to: R.leads, action: { label: 'Call', to: R.leads } })),
    }),
    askRules: ASK_RULES,
    askSuggestions: ['Which programmes are behind last year?', 'Applications by stage', 'Seat fill by campus'],
    // The role's own wording (not the Vice-Chancellor's "University Pulse" / "leadership brief")
    labels: { pulse: 'Admissions pulse', brief: 'Your brief', reports: 'Admissions reports', board: 'Today' },
    search: () => [],
    ...adminHooks(role),
    ...extra,
  };
}
