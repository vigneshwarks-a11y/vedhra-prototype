import { useState } from 'react';
import { Button } from '@/components/Button';
import { Card } from '@/components/composites';
import { Badge } from '@/components/primitives';
import tb from '@/components/table.module.css';
import { useAdminRole } from '@/screens/admin/adminRole';
import { holderIsMe, levelOf, metricProgress, recordOutcome, setProgress, shortName, taskCompletion, useAssignments, type Assignment } from '@/screens/admin/assign/assignStore';
import { JourneyTracker, isRetentionTask } from '@/screens/admin/agents/JourneyPanel';
import { draftFor, statusOf, usePlans } from '@/screens/admin/journeys/retention/planStore';
import s from '@/screens/admin/agents/agents.module.css';

type St = Record<string, Assignment>;
/** The objective a task belongs to: itself, or the first objective up its chain */
function objectiveOf(a: Assignment, st: St): Assignment | undefined {
  let x: Assignment | undefined = a;
  for (let i = 0; x && i < 6; i++) {
    if (x.kind === 'objective') return x;
    const oid: string | undefined = (x.data as { objectiveId?: string } | undefined)?.objectiveId;
    x = oid && st[oid] ? st[oid] : x.parentId ? st[x.parentId] : undefined;
  }
  return undefined;
}

/** Any objective the Chairman sets, other than retention (which has its own students-level journey) */
export const isObjectiveJourney = (a: Assignment) => {
  if (isRetentionTask(a) || /retention/i.test(a.title)) return false;
  return a.kind === 'objective' || ['plan', 'action'].includes((a.data as { journey?: string } | undefined)?.journey ?? '') || (a.kind === 'task' && a.area === 'Strategic objective');
};

/** Measures read from shared records, not recorded by hand */
const SOURCED: Record<string, string> = { 'Final-year placed': 'Measured from placement records (offers confirmed by the Placement Head); tasks and contributions do not move it.' };
const fmt = (v: number, unit?: string) => `${Math.round(v * 10) / 10}${unit ?? ''}`;

/**
 * The journey of one objective, built from its own plan, owners and measure (review 18 Dec, section 7, made general):
 * Chairman sets the measure → the accountable leader plans with KAI → each department or office delivers its action and
 * reports its contribution → the cockpit follows the measure, not the ticks.
 */
export function ObjectiveJourney({ a }: { a: Assignment }) {
  const st = useAssignments();
  const ps = usePlans();
  const role = useAdminRole();
  const obj = objectiveOf(a, st);
  const [val, setVal] = useState<Record<string, string>>({});
  const [outcome, setOutcome] = useState('');
  if (!obj?.metric) return null;
  const tc = taskCompletion(obj.id, st);
  // Who records the measured outcome: the accountable owner, the VC or the Chairman (simulated in this prototype)
  // A measure with a shared source (placement records) is never typed: it follows the source
  const sourced = SOURCED[obj.metric.label];
  const canRecord = !sourced && (holderIsMe(obj.holder, role.key) || role.key === 'vc' || role.key === 'super');
  const record = () => {
    const n = +outcome;
    if (!outcome.trim() || !Number.isFinite(n)) return;
    recordOutcome(obj.id, n, role.key, `${obj.metric!.label}: ${fmt(n, obj.metric!.unit)} measured this week (simulated)`);
    setOutcome('');
  };
  const m = obj.metric;
  const status = statusOf(obj, st, ps);
  const plan = Object.values(st).find((x) => x.parentId === obj.id && x.kind === 'plan');
  const actions = plan ? Object.values(st).filter((x) => x.parentId === plan.id && x.kind === 'action') : [];
  const rows = draftFor(obj, ps).rows;
  const reported = actions.filter((x) => (x.metric?.current ?? 0) > 0).length;
  const stages = [
    { who: 'Chairman', what: `Sets ${m.label.toLowerCase()} to ${fmt(m.target, m.unit)}`, done: true },
    { who: levelOf(obj.holder), what: 'Plans with KAI, approves and assigns', done: status === 'assigned' },
    { who: 'Departments and offices', what: plan ? `${actions.length} actions · ${reported} reporting progress` : `${rows.length} actions in KAI’s plan`, done: reported > 0 },
    { who: 'Chairman’s Cockpit', what: `Tracks ${m.label.toLowerCase()}: ${fmt(m.current, m.unit)} of ${fmt(m.target, m.unit)}`, done: m.current !== m.baseline },
  ];
  const report = (x: Assignment) => {
    const n = +(val[x.id] ?? '');
    if (!x.metric || !Number.isFinite(n) || n < 0) return;
    setProgress(x.id, Math.min(n, x.metric.target), role.key, `${x.metric.label}: ${fmt(Math.min(n, x.metric.target), x.metric.unit)} of ${fmt(x.metric.target, x.metric.unit)}`);
    setVal({ ...val, [x.id]: '' });
  };
  return (
    <Card>
      <div className={s.doc}>
        <div>
          <h2 className={`heading-sm ${s.catTitle}`}>Journey</h2>
          <p className="body-xs text-secondary">
            {obj.title} · {m.label} {fmt(m.current, m.unit)} against {fmt(m.target, m.unit)} (from {fmt(m.baseline, m.unit)})
          </p>
        </div>
        {/* Three measures kept apart (Gap 1): tasks done never move the KPI; only a recorded outcome does */}
        <dl className={s.measures}>
          {(
            [
              ['Task completion', `${tc.done} of ${tc.total} done`],
              ['Objective achievement', `${Math.round((metricProgress(obj) ?? 0) * 100)}% of the way`],
              [`${m.label} (measured)`, fmt(m.current, m.unit)],
            ] as const
          ).map(([l, v]) => (
            <div key={l}>
              <dt className="body-xs text-secondary">{l}</dt>
              <dd className="label-md tabular">{v}</dd>
            </div>
          ))}
        </dl>
        {sourced && <p className="body-xs text-secondary">{sourced}</p>}
        {canRecord && (
          <span className={s.row}>
            <input type="number" step="0.1" aria-label={`This week’s ${m.label}`} value={outcome} placeholder={String(m.current)} onChange={(e) => setOutcome(e.target.value)} style={{ width: 90 }} data-testid="outcome-input" />
            <Button size="sm" variant="secondary" onClick={record} disabled={!outcome.trim()} data-testid="record-outcome">
              Record this week’s outcome (simulated)
            </Button>
            <span className="body-xs text-tertiary">Moves the KPI on the objective, its plan, Strategic Goals, Priorities and the cockpit</span>
          </span>
        )}
        <ol className={s.stages}>
          {stages.map((x, i) => (
            <li key={x.who} data-done={x.done || undefined}>
              <span className={s.stageNum}>{x.done ? '✓' : i + 1}</span>
              <span className="label-sm">{x.who}</span>
              <span className={`body-xs text-secondary ${s.clamp2}`} title={x.what}>
                {x.what}
              </span>
            </li>
          ))}
        </ol>
        {actions.length > 0 ? (
          <div className={s.tableWrap}>
            <table className={`${tb.table} ${s.table}`}>
              <thead>
                <tr>
                  <th>Owner</th>
                  <th>Action</th>
                  <th className={s.num}>Contribution reported (does not move the KPI)</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {actions.map((x) => {
                  const p = metricProgress(x) ?? 0;
                  const mine = holderIsMe(x.holder, role.key);
                  return (
                    <tr key={x.id}>
                      <td className="label-sm">{shortName(x.holder)}</td>
                      <td className="body-xs">
                        <span className={s.clamp1} title={x.title}>
                          {x.title}
                        </span>
                      </td>
                      <td className={s.num}>
                        {fmt(x.metric!.current, x.metric!.unit)} of {fmt(x.metric!.target, x.metric!.unit)}
                      </td>
                      <td>
                        <Badge tone={p >= 1 ? 'success' : p > 0 ? 'info' : 'neutral'}>{p >= 1 ? 'Delivered' : p > 0 ? 'In progress' : 'Not started'}</Badge>
                      </td>
                      <td>
                        {mine && p < 1 && (
                          <span className={s.row}>
                            <input
                              type="number"
                              step="0.1"
                              min={0}
                              aria-label={`Contribution so far, ${x.metric!.unit ?? ''}`}
                              value={val[x.id] ?? ''}
                              placeholder={String(x.metric!.target)}
                              onChange={(e) => setVal({ ...val, [x.id]: e.target.value })}
                              style={{ width: 72 }}
                            />
                            <Button size="sm" variant="secondary" onClick={() => report(x)}>
                              Report progress
                            </Button>
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="body-xs text-secondary">{status === 'assigned' ? 'Actions assigned.' : `No actions yet: the ${levelOf(obj.holder)} plans with KAI and assigns them.`}</p>
        )}
      </div>
    </Card>
  );
}

/** One objective's journey for the cockpit: its stages, its measure and how many owners are delivering */
function ObjectiveTrackerRow({ obj, st, ps }: { obj: Assignment; st: St; ps: ReturnType<typeof usePlans> }) {
  const m = obj.metric!;
  const status = statusOf(obj, st, ps);
  const plan = Object.values(st).find((x) => x.parentId === obj.id && x.kind === 'plan');
  const actions = plan ? Object.values(st).filter((x) => x.parentId === plan.id && x.kind === 'action') : [];
  const reported = actions.filter((x) => (x.metric?.current ?? 0) > 0).length;
  const delivered = actions.filter((x) => (metricProgress(x) ?? 0) >= 1).length;
  const tc = taskCompletion(obj.id, st);
  const stages = [
    { who: 'Chairman', what: `Sets ${m.label.toLowerCase()} to ${fmt(m.target, m.unit)}`, done: true },
    { who: levelOf(obj.holder), what: 'Plans with KAI, approves and assigns', done: status === 'assigned' },
    { who: 'Departments and offices', what: `${actions.length || draftFor(obj, ps).rows.length} actions · ${reported} reporting`, done: reported > 0 },
    { who: 'Chairman’s Cockpit', what: `Tracks ${m.label.toLowerCase()}, not tasks marked done`, done: reported > 0 },
  ];
  return (
    <div className={s.doc}>
      <div>
        <h3 className={`heading-sm ${s.catTitle}`}>
          {m.label} {fmt(m.target, m.unit)}: from target to departments
        </h3>
        <p className="body-xs text-secondary">{obj.title} · measured on the outcome, not on tasks marked done</p>
      </div>
      <ol className={s.stages}>
        {stages.map((x, i) => (
          <li key={x.who} data-done={x.done || undefined}>
            <span className={s.stageNum}>{x.done ? '✓' : i + 1}</span>
            <span className="label-sm">{x.who}</span>
            <span className={`body-xs text-secondary ${s.clamp2}`} title={x.what}>
              {x.what}
            </span>
          </li>
        ))}
      </ol>
      <dl className={s.measures}>
        {(
          [
            [m.label, fmt(m.current, m.unit)],
            ['Target', fmt(m.target, m.unit)],
            ['Baseline', fmt(m.baseline, m.unit)],
            ['Objective achievement', `${Math.round((metricProgress(obj) ?? 0) * 100)}%`],
            ['Task completion', `${tc.done} of ${tc.total}`],
            ['Actions delivered', `${delivered} of ${actions.length}`],
          ] as const
        ).map(([l, v]) => (
          <div key={l}>
            <dt className="body-xs text-secondary">{l}</dt>
            <dd className="label-md tabular">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/**
 * Cockpit, Decision outcomes: every objective the Chairman approved, each with its own journey and measure. Retention
 * keeps its students-level measures; any other objective is followed through its plan, owners and measure.
 */
export function ObjectiveTrackers() {
  const st = useAssignments();
  const ps = usePlans();
  const seen = new Set<string>();
  const objs = Object.values(st)
    .filter((x) => x.kind === 'objective' && !x.parentId && x.metric)
    .sort((a, b) => (a.holder === 'vc' ? 0 : 1) - (b.holder === 'vc' ? 0 : 1))
    .filter((x) => (seen.has(x.metric!.label) ? false : (seen.add(x.metric!.label), true)));
  const ret = objs.some((x) => isRetentionTask(x) || /retention/i.test(x.title));
  return (
    <>
      {(ret || !objs.length) && <JourneyTracker />}
      {objs
        .filter((x) => !(isRetentionTask(x) || /retention/i.test(x.title)))
        .map((x) => (
          <ObjectiveTrackerRow key={x.id} obj={x} st={st} ps={ps} />
        ))}
    </>
  );
}
