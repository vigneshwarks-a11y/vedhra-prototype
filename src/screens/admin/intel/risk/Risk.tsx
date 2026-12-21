import { useMemo, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Dialog, Input, SegmentedControl, SelectField, Tabs, Toast, EmptyState } from '@/components/controls';
import { Card, CardHeader } from '@/components/composites';
import { Button } from '@/components/Button';
import { Badge, IconButton } from '@/components/primitives';
import { KpiCards, type Kpi } from '@/components/KpiCards';
import tb from '@/components/table.module.css';
import { DataSource } from '@/components/dataTrust';
import { useActionDrawer } from '@/screens/admin/kit/ActionDrawer';
import { follow, isFollowing, unfollow, useTodayStore, userOf } from '@/screens/shared/today/store';
import { DRIVER_HINT, RISK_SOURCE, RISK_UPDATED, campusOf, deptOf, progOf, type Driver } from '@/data/shared/atRiskCohort.sample';
import { RISK_CAMPUSES, RISK_DEPTS, RISK_DRIVER_LIST, RISK_PROGRAMMES, RETENTION_TARGET, assignDefaultAdvisors, enrolledIn, isOpen, riskTrend, startIntervention, summarise, useRiskRows, type RiskRow } from '@/store/atRisk';
import { HBar, nf, useScale } from '../IntelKit';
import { makeAction, type ActionKey } from '../actions';
import { AnalysisCard, FilterField, type RecAction } from './AnalysisCard';
import { GroupedBars, MiniBar, StackedBars, type Series } from './riskCharts';
import { StudentPanel } from './StudentPanel';
import s from './risk.module.css';

/* ── who sees what (requirements §C) ── */
type RoleScope = {
  inst?: string;
  dept?: string;
  driver?: Driver;
  canAct: boolean;
  note?: string;
  owner: string;
};
export function riskScopeFor(key: string): RoleScope {
  if (key === 'dept')
    return {
      inst: 'ku-blr',
      dept: 'comp',
      canAct: true,
      owner: 'HOD, School of Computing',
      note: 'Your department: School of Computing',
    };
  if (key === 'finance')
    return {
      driver: 'Fee dues',
      canAct: false,
      owner: 'Finance Head',
      note: 'Students with fee dues (your area); read-only',
    };
  if (key === 'exams')
    return {
      driver: 'Academic',
      canAct: false,
      owner: 'Controller of Examinations',
      note: 'Students with an academic driver; read-only',
    };
  if (key === 'super' || key === 'vc' || key === 'dean')
    return {
      canAct: true,
      owner: key === 'dean' ? 'Dean of Academics' : 'Dean, with HODs',
    };
  return { canAct: false, owner: 'Dean, with HODs', note: 'Read-only' };
}

type Tier = 'all' | 'red' | 'amber';
type DriverF = 'all' | Driver | 'Multiple';
type Level = 'campus' | 'dept' | 'prog';
const SERIES: Series[] = [
  {
    key: 'Attendance',
    label: 'Attendance',
    cls: s.c_att,
    color: 'var(--brand-600)',
  },
  { key: 'Academic', label: 'Academic', cls: s.c_aca, color: 'var(--red-500)' },
  {
    key: 'Fee dues',
    label: 'Fee dues',
    cls: s.c_fee,
    color: 'var(--amber-500)',
  },
  {
    key: 'Engagement',
    label: 'Engagement',
    cls: s.c_eng,
    color: 'var(--brand-200)',
  },
];
const TREND: Series[] = [
  { key: 'atRisk', label: 'At risk', cls: s.c_risk, color: 'var(--red-500)' },
  {
    key: 'resolved',
    label: 'Resolved',
    cls: s.c_ok,
    color: 'var(--green-500)',
  },
];
const campusLabel = (id: string) => (id === 'ku-blr' ? 'KU Bengaluru' : id === 'ku-pune' ? 'KU Pune' : id === 'sod' ? 'School of Design' : 'Ken42 Online');
const campusShort = (id: string) => (id === 'ku-blr' ? 'KU BLR' : id === 'ku-pune' ? 'KU Pune' : id === 'sod' ? 'SoD' : 'Online');
const instLabel = (id: string) => (id === 'ku' ? 'Ken42 University' : campusLabel(id));
const pctTone = (p: number): 'red' | 'amber' | 'green' => (p >= 4.5 ? 'red' : p >= 3 ? 'amber' : 'green');
const inInst = (r: { inst: string; campus: string }, inst: string) => inst === 'all' || r.inst === inst || r.campus === inst;
const statusTone = (x: string) => (x === 'Resolved' ? 'success' : x === 'In progress' ? 'info' : x === 'Assigned' ? 'neutral' : 'warning');

/** Enrolled students for a set of programmes (and a year: each year holds an equal share of the programme) */
function enrolledOf(progs: typeof RISK_PROGRAMMES, year: number | null) {
  return progs.reduce((n, p) => n + (year ? (year <= p.years ? p.enrolled / p.years : 0) : p.enrolled), 0);
}

/**
 * Students at risk (Rubina's "Students at risk", R-4.3): filters for institution, department, programme, year,
 * driver and tier; analysis and recommended actions; four counts; trend, by institution and by year/driver charts;
 * roll-ups by institution, department and programme; the student cohort with interventions that are assigned,
 * started and resolved here (shared store `src/store/atRisk.ts`, which the retention journey, the faculty mentor and
 * the student read). Filters live in the URL, so Today and Explore can deep-link (?driver=Attendance&inst=sod).
 */
export function Risk() {
  const { role, S, k } = useScale();
  const scope = riskScopeFor(role.key);
  const drawer = useActionDrawer();
  const A = (key: ActionKey) => makeAction(key, { S, k, role });
  const rows = useRiskRows();
  const [params, setParams] = useSearchParams();
  const today = useTodayStore();
  const [panel, setPanel] = useState<string | null>(() => params.get('student'));
  const [bulk, setBulk] = useState<string[] | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [level, setLevel] = useState<Level>('campus');
  const [rq, setRq] = useState('');
  const [sortAsc, setSortAsc] = useState(false);
  const [rollPage, setRollPage] = useState(0);
  const [page, setPage] = useState(0);

  /* filters (URL) */
  const inst = scope.inst ?? params.get('inst') ?? 'all';
  const dept = scope.dept ?? params.get('dept') ?? 'all';
  const prog = params.get('prog') ?? 'all';
  const yearP = params.get('year') ?? 'all';
  const year = yearP === 'all' ? null : Number(yearP);
  const driver = (params.get('driver') as DriverF | null) ?? 'all';
  const tier = (params.get('tier') as Tier | null) ?? 'all';
  const q = params.get('q') ?? '';
  const view = (['trends', 'rollup'].includes(params.get('view') ?? '') ? params.get('view') : 'students') as 'students' | 'trends' | 'rollup';
  const setF = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([key, v]) => (v === null || v === 'all' || v === '' ? next.delete(key) : next.set(key, v)));
    next.set('tab', 'risk');
    setParams(next, { replace: true });
    setPage(0);
    setRollPage(0);
  };
  const reset = () => {
    setParams({ tab: 'risk' }, { replace: true });
    setRq('');
    setPage(0);
    setRollPage(0);
  };

  /* what this role may see */
  const visible = useMemo(() => rows.filter((r) => (!scope.dept || r.dept === scope.dept) && (!scope.driver || r.drivers.includes(scope.driver))), [rows, scope.dept, scope.driver]);
  const progsAll = RISK_PROGRAMMES.filter((p) => (!scope.dept || p.dept === scope.dept) && inInst({ inst: campusOf(p.campus).inst, campus: p.campus }, inst));
  const deptOptions = RISK_DEPTS.filter((d) => (!scope.dept || d.id === scope.dept) && progsAll.some((p) => p.dept === d.id));
  const progOptions = progsAll.filter((p) => dept === 'all' || p.dept === dept);
  const progs = progOptions.filter((p) => prog === 'all' || p.id === prog);
  const maxYear = Math.max(1, ...progs.map((p) => p.years));

  const byPlace = (r: RiskRow) => inInst(r, inst) && (dept === 'all' || r.dept === dept) && (prog === 'all' || r.prog === prog) && (!year || r.year === year);
  const byDriver = (r: RiskRow) => driver === 'all' || (driver === 'Multiple' ? r.multiple : r.drivers[0] === driver);
  const byTier = (r: RiskRow) => tier === 'all' || (tier === 'red' ? r.tier === 'High' : r.tier === 'Medium');
  const placed = visible.filter(byPlace);
  const filtered = placed.filter((r) => byDriver(r) && byTier(r));
  const open = filtered.filter(isOpen);
  const enrolled = Math.round(enrolledOf(progs, year));
  const sum = summarise(filtered, 'group', enrolled);
  const filtersSet = (!scope.inst && inst !== 'all') || (!scope.dept && dept !== 'all') || prog !== 'all' || !!year || driver !== 'all' || tier !== 'all' || !!q;

  /* labels */
  const scopeName = prog !== 'all' ? progOf(prog).name : dept !== 'all' ? deptOf(dept).name : inst !== 'all' ? instLabel(inst) : scope.dept ? deptOf(scope.dept).name : 'Ken42 Group';
  const crumbs: { label: string; onClick?: () => void }[] = [
    { label: 'Students at risk', onClick: filtersSet ? reset : undefined },
    ...(inst !== 'all' && !scope.inst
      ? [
          {
            label: instLabel(inst),
            onClick: dept !== 'all' || prog !== 'all' ? () => setF({ dept: null, prog: null }) : undefined,
          },
        ]
      : []),
    ...(dept !== 'all' && !scope.dept
      ? [
          {
            label: deptOf(dept).name,
            onClick: prog !== 'all' ? () => setF({ prog: null }) : undefined,
          },
        ]
      : []),
    ...(prog !== 'all' ? [{ label: progOf(prog).name }] : []),
  ];

  /* roll-ups: campuses → departments → programmes */
  type Roll = {
    id: string;
    name: string;
    sub: string;
    enrolled: number;
    rows: RiskRow[];
  };
  const rolls: Record<Level, Roll[]> = {
    campus: RISK_CAMPUSES.filter((c) => progs.some((p) => p.campus === c.id)).map((c) => ({
      id: c.id,
      name: c.full,
      sub: `${new Set(progs.filter((p) => p.campus === c.id).map((p) => p.dept)).size} depts · ${progs.filter((p) => p.campus === c.id).length} progs`,
      enrolled: enrolledOf(
        progs.filter((p) => p.campus === c.id),
        year,
      ),
      rows: open.filter((r) => r.campus === c.id),
    })),
    dept: deptOptions
      .filter((d) => progs.some((p) => p.dept === d.id))
      .map((d) => ({
        id: d.id,
        name: d.name,
        sub: `${instLabel(d.inst)} · ${progs.filter((p) => p.dept === d.id).length} progs`,
        enrolled: enrolledOf(
          progs.filter((p) => p.dept === d.id),
          year,
        ),
        rows: open.filter((r) => r.dept === d.id),
      })),
    prog: progs.map((p) => ({
      id: p.id,
      name: p.name,
      sub: `${deptOf(p.dept).name} · ${campusLabel(p.campus)}`,
      enrolled: enrolledOf([p], year),
      rows: open.filter((r) => r.prog === p.id),
    })),
  };
  const rollList = rolls[level]
    .filter((x) => !rq || `${x.name} ${x.sub}`.toLowerCase().includes(rq.toLowerCase()))
    .map((x) => ({
      ...x,
      pct: x.enrolled ? (x.rows.length / x.enrolled) * 100 : 0,
    }))
    .sort((a, b) => (sortAsc ? a.pct - b.pct : b.pct - a.pct));
  const drill = (lv: Level, id: string) => (lv === 'campus' ? (setF({ inst: id, dept: null, prog: null }), setLevel('dept')) : lv === 'dept' ? (setF({ dept: id, prog: null }), setLevel('prog')) : setF({ prog: id }));

  /* chart "by institution": the next level down from the current filter */
  const chartLevel: Level = prog !== 'all' || dept !== 'all' ? 'prog' : inst !== 'all' ? 'dept' : 'campus';
  const chartBars = rolls[chartLevel].map((x) => ({
    id: x.id,
    label: chartLevel === 'campus' ? campusShort(x.id) : x.name.replace(/^School of /, ''),
    values: Object.fromEntries(RISK_DRIVER_LIST.map((d) => [d, x.rows.filter((r) => r.drivers[0] === d).length])),
  }));

  /* hotspots */
  const hot = rolls.dept
    .map((x) => ({
      ...x,
      pct: x.enrolled ? (x.rows.length / x.enrolled) * 100 : 0,
    }))
    .sort((a, b) => b.pct - a.pct)[0];
  const hotCampus = [...rolls.campus].sort((a, b) => b.rows.length - a.rows.length)[0];
  const topDriver = RISK_DRIVER_LIST.map((d) => ({
    d,
    n: sum.byDriver[d],
  })).sort((a, b) => b.n - a.n)[0];
  const unassignedHigh = open.filter((r) => r.status === 'Unassigned' && r.tier === 'High');

  const bullets: ReactNode[] = sum.total
    ? [
        <>
          <b>{nf(sum.total)}</b> students at risk in {scopeName} — <b>{sum.pct.toFixed(1)}%</b> of {nf(enrolled)}; <b>{nf(sum.high)}</b> high-risk.
        </>,
        ...(hot && hot.rows.length
          ? [
              <>
                Hotspot: <b>{hot.name}</b>
                {hot.sub.split(' · ')[0] !== hot.name ? ` (${hot.sub.split(' · ')[0]})` : ''} at <b>{hot.pct.toFixed(1)}%</b> risk
                {hotCampus && chartLevel === 'campus' ? (
                  <>
                    ; {hotCampus.name} carries the most (<b>{hotCampus.rows.length}</b>).
                  </>
                ) : (
                  '.'
                )}
              </>,
            ]
          : []),
        <>
          Top driver: <b>{topDriver.d}</b> ({DRIVER_HINT[topDriver.d].toLowerCase()}) — <b>{topDriver.n}</b> students (<b>{sum.total ? Math.round((topDriver.n / sum.total) * 100) : 0}%</b>
          ). {sum.multiple} have more than one driver.
        </>,
        <>
          Retention target: <b>{RETENTION_TARGET}%</b> first-year retention; {nf(sum.resolved)} resolved here so far.
        </>,
      ]
    : [];
  const actions: RecAction[] = [];
  if (scope.canAct)
    actions.push({
      text: (
        <>
          Assign advisors to <b>{unassignedHigh.length}</b> unassigned high-risk students on this page
        </>
      ),
      owner: scope.owner,
      impact: `${nf(sum.active)} already assigned`,
      label: 'Assign advisors',
      done: unassignedHigh.length === 0,
      onClick: () => setBulk(unassignedHigh.map((r) => r.id)),
    });
  if (hot && hot.rows.length && dept === 'all')
    actions.push({
      text: (
        <>
          Run a focused review in <b>{hot.name}</b>
        </>
      ),
      owner: hot.id === 'comp' ? 'HOD, School of Computing' : `Head, ${hot.name}`,
      impact: `${hot.rows.length} students`,
      label: 'Review',
      onClick: () => (setF({ dept: hot.id, prog: null }), setLevel('prog')),
    });
  if (role.key !== 'finance') {
    actions.push({
      text: <>Send attendance recovery targets to students below 75%</>,
      owner: 'Class mentors',
      impact: `${sum.byDriver.Attendance} at risk for attendance`,
      label: 'Send targets',
      onClick: () => drawer.open(A('acAtt')),
    });
    actions.push({
      text: <>Chase the missing internal marks (students without Internal 1 are scored on attendance alone)</>,
      owner: 'Course teachers',
      impact: `${sum.byDriver.Academic} academic-risk students`,
      label: 'Request marks',
      onClick: () => drawer.open(A('acCopo')),
    });
  }

  const kpis: Kpi[] = [
    {
      label: 'Total at risk',
      icon: 'alert',
      value: nf(sum.total),
      meta: `${sum.pct.toFixed(1)}% of ${nf(enrolled)}`,
      onClick: () => setF({ tier: null }),
    },
    {
      label: 'High risk',
      icon: 'flash',
      value: nf(sum.high),
      meta: 'Red tier',
      metaTone: 'danger',
      onClick: () => setF({ tier: 'red' }),
    },
    {
      label: 'Moderate risk',
      icon: 'clock',
      value: nf(sum.medium),
      meta: 'Amber tier',
      metaTone: 'warning',
      onClick: () => setF({ tier: 'amber' }),
    },
    {
      label: 'Interventions active',
      icon: 'users',
      value: nf(sum.active),
      meta: `${Math.round(sum.coverage)}% coverage`,
      metaTone: sum.coverage >= 60 ? 'success' : undefined,
    },
  ];

  /* cohort table */
  const cohort = filtered
    .filter((r) => !q || `${r.name} ${r.id} ${r.advisor} ${r.owner}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => Number(!isOpen(a)) - Number(!isOpen(b)) || Number(b.tier === 'High') - Number(a.tier === 'High') || b.score - a.score);
  const PAGE = 10;
  const pages = Math.max(1, Math.ceil(cohort.length / PAGE));
  const pg = Math.min(page, pages - 1);
  const shown = cohort.slice(pg * PAGE, pg * PAGE + PAGE);
  const ROLL = 8;
  const rollPages = Math.max(1, Math.ceil(rollList.length / ROLL));
  const rpg = Math.min(rollPage, rollPages - 1);

  const quick = (r: RiskRow) => {
    if (r.status === 'Unassigned') {
      assignDefaultAdvisors([r.id], role.name, role.key);
      setToast(`${r.name} assigned to ${r.advisor}. The advisor sees it in the faculty portal.`);
    } else if (r.status === 'Assigned') {
      startIntervention(r.id, role.name, 'Intervention started');
      setToast(`Intervention for ${r.name} is in progress.`);
    } else setPanel(r.id);
  };

  /* follow */
  const followTitle = `Students at risk · ${scopeName}`;
  const followed = isFollowing(today, role.key, followTitle);
  const toggleFollow = () => {
    if (followed) {
      const f = userOf(today, role.key).following.find((x) => x.title === followTitle);
      if (f) unfollow(role.key, f.id);
      setToast('Unfollowed.');
    } else {
      follow(role.key, {
        title: followTitle,
        to: `/admin/intel/academic?${params.toString() || 'tab=risk'}`,
      });
      setToast('Following. Changes show in Following and on Today.');
    }
  };

  const yearRows = Array.from({ length: maxYear }, (_, i) => i + 1).map((y) => {
    const n = open.filter((r) => r.year === y).length;
    const e = enrolledOf(progs, y);
    return {
      label: `Year ${y}`,
      value: n,
      text: `${n} · ${e ? ((n / e) * 100).toFixed(1) : '0.0'}%`,
    };
  });
  const driverRows = RISK_DRIVER_LIST.map((d) => ({
    label: d,
    value: sum.byDriver[d],
    text: `${sum.byDriver[d]} · ${sum.total ? Math.round((sum.byDriver[d] / sum.total) * 100) : 0}%`,
    tone: (d === 'Academic' ? 'danger' : d === 'Fee dues' ? 'warning' : d === 'Engagement' ? 'light' : 'brand') as 'danger' | 'warning' | 'light' | 'brand',
  }));
  const trend = riskTrend(visible.filter(byPlace), enrolled / enrolledIn('group'));

  return (
    <div className={s.page}>
      <header className={s.head}>
        <div className={s.headText}>
          {crumbs.length > 1 && (
            <nav aria-label="Drill path">
              <ol className={`body-sm ${s.crumbs}`}>
                {crumbs.map((c, i) => (
                  <li key={c.label}>
                    {i > 0 && <span className="text-tertiary">›</span>}
                    {c.onClick ? (
                      <button type="button" className={s.crumbBtn} onClick={c.onClick}>
                        {c.label}
                      </button>
                    ) : (
                      <span className="text-secondary">{c.label}</span>
                    )}
                  </li>
                ))}
              </ol>
            </nav>
          )}
          <p className="caption-overline text-brand">
            {scopeName} ({nf(enrolled)})
          </p>
          <h1 className="heading-xl text-primary">Students at risk</h1>
          {scope.note && <p className="body-xs text-tertiary">{scope.note}</p>}
        </div>
        <div className={s.headMeta}>
          <span className="body-xs text-tertiary">
            {new Set(progs.map((p) => campusOf(p.campus).inst)).size} Institutions · {new Set(progs.map((p) => p.dept)).size} Depts · {progs.length} Programmes
          </span>
          <DataSource source={RISK_SOURCE} updated={RISK_UPDATED} />
          <Button size="sm" variant="secondary" icon={followed ? 'check' : 'star'} onClick={toggleFollow}>
            {followed ? 'Following' : 'Follow'}
          </Button>
        </div>
      </header>

      <KpiCards items={kpis} label="Students at risk" className={s.kpis} />

      <Card>
        <div className={s.filters}>
          <FilterField label="Institution">
            <SelectField label="Institution" value={inst} active={inst !== 'all' && !scope.inst} disabled={!!scope.inst} onChange={(v) => setF({ inst: v, dept: null, prog: null })}>
              <option value="all">All institutions</option>
              <option value="ku">Ken42 University</option>
              <option value="ku-blr">Ken42 University · Bengaluru</option>
              <option value="ku-pune">Ken42 University · Pune</option>
              <option value="sod">Ken42 School of Design</option>
              <option value="onl">Ken42 Online</option>
            </SelectField>
          </FilterField>
          <FilterField label="Department">
            {scope.dept ? (
              <SelectField label="Department" value={dept} onChange={() => undefined} disabled>
                <option value={scope.dept}>{deptOf(scope.dept).name}</option>
              </SelectField>
            ) : (
              <SelectField label="Department" value={dept} active={dept !== 'all'} onChange={(v) => setF({ dept: v, prog: null })}>
                <option value="all">All departments ({deptOptions.length})</option>
                {deptOptions.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </SelectField>
            )}
          </FilterField>
          <FilterField label="Programme">
            <SelectField label="Programme" value={prog} active={prog !== 'all'} onChange={(v) => setF({ prog: v })}>
              <option value="all">All programmes ({progOptions.length})</option>
              {progOptions.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                  {inst === 'all' && p.campus.startsWith('ku') ? ` · ${campusLabel(p.campus).replace('KU ', '')}` : ''}
                </option>
              ))}
            </SelectField>
          </FilterField>
          <FilterField label="Year">
            <SelectField label="Year" value={yearP} active={!!year} onChange={(v) => setF({ year: v })}>
              <option value="all">All years</option>
              {[1, 2, 3, 4].map((y) => (
                <option key={y} value={String(y)}>
                  Year {y}
                </option>
              ))}
            </SelectField>
          </FilterField>
          <FilterField label="Risk driver">
            {scope.driver ? (
              <SelectField label="Risk driver" value={scope.driver} onChange={() => undefined} disabled>
                <option value={scope.driver}>{scope.driver}</option>
              </SelectField>
            ) : (
              <SelectField label="Risk driver" value={driver} active={driver !== 'all'} onChange={(v) => setF({ driver: v })}>
                <option value="all">All drivers</option>
                {RISK_DRIVER_LIST.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
                <option value="Multiple">Multiple</option>
              </SelectField>
            )}
          </FilterField>
          <FilterField label="Tier">
            <SegmentedControl
              label="Tier"
              value={tier}
              onChange={(v) => setF({ tier: v })}
              items={[
                { id: 'all', label: 'All' },
                {
                  id: 'red',
                  label: (
                    <span>
                      <span className={`${s.dot} ${s.d_red}`} />
                      Red
                    </span>
                  ),
                },
                {
                  id: 'amber',
                  label: (
                    <span>
                      <span className={`${s.dot} ${s.d_amber}`} />
                      Amber
                    </span>
                  ),
                },
              ]}
            />
          </FilterField>
          <Button variant="secondary" icon="refresh" onClick={reset} disabled={!filtersSet}>
            Reset
          </Button>
        </div>
      </Card>

      {filtered.length === 0 ? (
        <Card>
          <EmptyState icon="search" title="No students match" body="No flagged student fits these filters." action={<Button onClick={reset}>Reset filters</Button>} />
        </Card>
      ) : (
        <>
          <AnalysisCard bullets={bullets} actions={actions} />
          <div className={s.detailTabs}>
            <Tabs
              label="Students at risk detail"
              value={view}
              onChange={(v) => setF({ view: v === 'students' ? null : v })}
              items={[
                { id: 'students', label: 'Student cohort', count: cohort.length },
                { id: 'trends', label: 'Trends & drivers' },
                { id: 'rollup', label: 'Roll-ups', count: rolls[level].length },
              ]}
            />
            {view === 'trends' && (
              <div className={s.charts}>
                <Card>
                  <div className={s.chartHead}>
                    <h2 className="heading-sm">At risk vs resolved · 3 years</h2>
                  </div>
                  <GroupedBars
                    label="At risk vs resolved, three academic years"
                    series={TREND}
                    groups={trend.map((t) => ({
                      label: t.year,
                      values: { atRisk: t.atRisk, resolved: t.resolved },
                    }))}
                  />
                </Card>
                <Card>
                  <div className={s.chartHead}>
                    <h2 className="heading-sm">{chartLevel === 'campus' ? 'By institution' : chartLevel === 'dept' ? 'By department' : 'By programme'}</h2>
                    <span className="body-xs text-tertiary">Click to drill</span>
                  </div>
                  <StackedBars label="Students at risk by place, stacked by driver" series={SERIES} bars={chartBars} picked={chartLevel === 'prog' ? prog : undefined} onPick={(id) => drill(chartLevel, id)} />
                </Card>
                <Card>
                  <div className={s.chartHead}>
                    <h2 className="heading-sm">By year</h2>
                  </div>
                  <HBar max={Math.max(1, ...yearRows.map((r) => r.value))} rows={yearRows} />
                  <p className={`caption-overline text-tertiary ${s.subhead}`}>By driver</p>
                  <HBar max={Math.max(1, ...driverRows.map((r) => r.value))} rows={driverRows} />
                </Card>
              </div>
            )}
            {view === 'rollup' && (
              <Card className={s.tableCardFlush}>
                <div className={s.tableTop}>
                  <Tabs
                    label="Roll-up"
                    value={level}
                    onChange={(v) => (setLevel(v), setRollPage(0))}
                    items={[
                      {
                        id: 'campus',
                        label: 'Institutions',
                        count: rolls.campus.length,
                      },
                      {
                        id: 'dept',
                        label: 'Departments',
                        count: rolls.dept.length,
                      },
                      { id: 'prog', label: 'Programmes', count: rolls.prog.length },
                    ]}
                  />
                  <div className={s.tableTools}>
                    <Input
                      icon="search"
                      aria-label={`Search ${level === 'campus' ? 'institutions' : level === 'dept' ? 'departments' : 'programmes'}`}
                      placeholder={`Search ${level === 'campus' ? 'institutions' : level === 'dept' ? 'departments' : 'programmes'}`}
                      value={rq}
                      onChange={(e) => (setRq(e.target.value), setRollPage(0))}
                      width={220}
                    />
                    <Button size="sm" variant="secondary" icon="sort" onClick={() => setSortAsc((x) => !x)}>
                      Sort by risk % {sortAsc ? '↑' : '↓'}
                    </Button>
                  </div>
                </div>
                <div className={s.tableWrap}>
                  <table className={`${tb.table} ${tb.dense} ${s.tight}`}>
                    <thead>
                      <tr>
                        <th>{level === 'campus' ? 'Institution' : level === 'dept' ? 'Department' : 'Programme'}</th>
                        <th className={s.num}>Enrolled</th>
                        <th className={s.num}>At risk</th>
                        <th>Risk %</th>
                        {RISK_DRIVER_LIST.map((d) => (
                          <th key={d} className={s.num}>
                            {d}
                          </th>
                        ))}
                        <th aria-label="Open" />
                      </tr>
                    </thead>
                    <tbody>
                      {rollList.slice(rpg * ROLL, rpg * ROLL + ROLL).map((x) => (
                        <tr key={x.id} className={s.clickRow} onClick={() => drill(level, x.id)}>
                          <td>
                            <span className={`${s.dot} ${s[`d_${pctTone(x.pct)}`]}`} aria-label={`Risk ${pctTone(x.pct)}`} />
                            <span className="label-sm">{x.name}</span>
                            <span className={`body-xs text-tertiary ${s.sub}`} style={{ paddingLeft: 16 }}>
                              {x.sub}
                            </span>
                          </td>
                          <td className={s.num}>{nf(x.enrolled)}</td>
                          <td className={`${s.num} ${s.bold}`}>{x.rows.length}</td>
                          <td>
                            <MiniBar value={x.pct} max={10} tone={pctTone(x.pct)} text={`${x.pct.toFixed(1)}%`} />
                          </td>
                          {RISK_DRIVER_LIST.map((d) => (
                            <td key={d} className={s.num}>
                              {x.rows.filter((r) => r.drivers[0] === d).length}
                            </td>
                          ))}
                          <td>
                            <IconButton icon="chevron-right" iconSize={16} aria-label={`Drill into ${x.name}`} onClick={(e) => (e.stopPropagation(), drill(level, x.id))} />
                          </td>
                        </tr>
                      ))}
                      {rollList.length === 0 && (
                        <tr>
                          <td colSpan={9} className="body-sm text-tertiary">
                            Nothing matches “{rq}”.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
                <Foot
                  from={rpg * ROLL}
                  count={Math.min(ROLL, rollList.length - rpg * ROLL)}
                  total={rollList.length}
                  page={rpg}
                  pages={rollPages}
                  setPage={setRollPage}
                  noun={level === 'campus' ? 'institutions' : level === 'dept' ? 'departments' : 'programmes'}
                />
              </Card>
            )}
            {view === 'students' && (
              <Card className={s.tableCardFlush}>
                <div className={s.tableTop}>
                  <CardHeader title="Student cohort" />
                  <Input icon="search" aria-label="Search students" placeholder="Name, roll no, advisor" value={q} onChange={(e) => setF({ q: e.target.value })} width={260} />
                </div>
                <div className={s.tableWrap}>
                  <table className={`${tb.table} ${tb.dense} ${s.tight}`}>
                    <thead>
                      <tr>
                        <th>Student · roll no · inst.</th>
                        {dept === 'all' && <th>Department</th>}
                        <th>Programme</th>
                        <th>Year</th>
                        <th className={s.num}>Attend.</th>
                        <th className={s.num}>CGPA</th>
                        <th className={s.num}>Fee due</th>
                        <th>Driver</th>
                        <th>Risk</th>
                        <th>Advisor</th>
                        <th>Intervention</th>
                      </tr>
                    </thead>
                    <tbody>
                      {shown.map((r) => (
                        <tr key={r.id} className={s.clickRow} onClick={() => setPanel(r.id)}>
                          <td className={s.nowrap}>
                            <span className="label-sm">{r.name}</span>
                            <span className={`body-xs text-tertiary ${s.sub}`}>
                              {r.id} · {campusShort(r.campus)}
                            </span>
                          </td>
                          {dept === 'all' && <td className="body-xs">{deptOf(r.dept).name.replace(/^School of /, '')}</td>}
                          <td className="body-xs">{progOf(r.prog).name}</td>
                          <td className={`body-xs ${s.nowrap}`}>Y{r.year}</td>
                          <td className={`${s.num} ${r.attendance < 75 ? s.att_low : ''}`}>{r.attendance}%</td>
                          <td className={`${s.num} ${r.cgpa < 5.5 ? s.att_low : ''}`}>{r.cgpa.toFixed(1)}</td>
                          <td className={s.num}>{r.feeDue ? `₹${r.feeDue.toFixed(2)}L` : '—'}</td>
                          <td className={s.nowrap} title={r.drivers.join(', ')}>
                            <Badge tone={r.drivers[0] === 'Academic' ? 'danger' : r.drivers[0] === 'Fee dues' ? 'warning' : 'neutral'}>{r.drivers[0]}</Badge>
                            {r.multiple && <span className="body-xs text-tertiary"> +{r.drivers.length - 1}</span>}
                          </td>
                          <td className={s.nowrap}>
                            <Badge tone={r.tier === 'High' ? 'danger' : 'warning'}>{r.tier === 'High' ? 'High' : 'Moderate'}</Badge>
                          </td>
                          <td className="body-xs" style={{ minWidth: 120 }}>
                            {r.owner || r.advisor}
                          </td>
                          <td className={s.nowrap}>
                            <Badge tone={statusTone(r.status)}>{r.status}</Badge>
                            {scope.canAct && r.status !== 'Resolved' && (
                              <button type="button" className={`label-sm ${s.linkBtn}`} onClick={(e) => (e.stopPropagation(), quick(r))}>
                                {r.status === 'Unassigned' ? 'Assign →' : r.status === 'Assigned' ? 'Start →' : 'Resolve →'}
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                      {shown.length === 0 && (
                        <tr>
                          <td colSpan={12}>
                            <EmptyState icon="search" title="No students match" body={q ? `Nobody matches “${q}”.` : undefined} action={<Button onClick={reset}>Reset</Button>} />
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
                <Foot from={pg * PAGE} count={shown.length} total={cohort.length} page={pg} pages={pages} setPage={setPage} noun="matching students" showing />
              </Card>
            )}
          </div>
        </>
      )}

      <StudentPanel id={panel} onClose={() => (setPanel(null), params.get('student') && setF({ student: null }))} canAct={scope.canAct} onToast={setToast} />
      <Dialog
        open={!!bulk}
        onClose={() => setBulk(null)}
        title="Assign advisors"
        description={bulk ? `${bulk.length} unassigned high-risk students on this page go to their faculty advisor. Each advisor sees the student in the faculty portal; you can reassign any of them from the student’s panel.` : undefined}
        footer={
          <>
            <Button onClick={() => setBulk(null)}>Cancel</Button>
            <Button
              variant="primary"
              icon="users"
              onClick={() => {
                const n = assignDefaultAdvisors(bulk ?? [], role.name, role.key);
                setBulk(null);
                setToast(`${n} students assigned to their advisors. Counts updated.`);
              }}
            >
              Assign {bulk?.length ?? 0}
            </Button>
          </>
        }
      >
        {bulk && (
          <ul
            className="body-sm"
            style={{
              margin: 0,
              paddingLeft: 18,
              maxHeight: 240,
              overflow: 'auto',
            }}
          >
            {bulk.map((id) => {
              const r = rows.find((x) => x.id === id)!;
              return (
                <li key={id}>
                  {r.name} ({r.id}) → {r.advisor}
                </li>
              );
            })}
          </ul>
        )}
      </Dialog>
      {toast && <Toast message={toast} tone="success" onClose={() => setToast(null)} />}
      {drawer.node}
    </div>
  );
}

function Foot({ from, count, total, page, pages, setPage, noun, showing }: { from: number; count: number; total: number; page: number; pages: number; setPage: (n: number) => void; noun: string; showing?: boolean }) {
  return (
    <div className={s.foot}>
      <span className="body-xs text-secondary tabular">{total ? `${showing ? 'Showing ' : ''}${from + 1}–${from + count} of ${total} ${noun}` : `0 ${noun}`}</span>
      <span className={s.pager}>
        <Button size="sm" variant="secondary" icon="chevron-left" disabled={page === 0} onClick={() => setPage(page - 1)}>
          Prev
        </Button>
        <span className="body-xs text-secondary tabular" aria-live="polite">
          {page + 1} / {pages}
        </span>
        <Button size="sm" variant="secondary" disabled={page >= pages - 1} onClick={() => setPage(page + 1)}>
          Next ›
        </Button>
      </span>
    </div>
  );
}
