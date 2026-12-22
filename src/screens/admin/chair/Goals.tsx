import { useCallback, useEffect, useState, type ComponentType } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Card } from '@/components/composites';
import { Button } from '@/components/Button';
import { Dialog, PageHeader, Tabs, Toast } from '@/components/controls';
import { Icon } from '@/components/Icon';
import { KpiCards, type Kpi } from '@/components/KpiCards';
import { Badge, Progress, type BadgeTone } from '@/components/primitives';
import t from '@/components/table.module.css';
import { RETENTION_NOW, markObjective, useJourney } from '@/data/shared/retentionJourney';
import { PLACEMENT_GOAL } from '@/data/shared/placement';
import { assign, shortName, useAssignments } from '@/screens/admin/assign/assignStore';
import { STATUS as PSTATUS, findEquivalent, liveGoalValues, pillarOf, useObjectives } from '@/screens/admin/priorities/priorityStore';
import { categoryOfGoal } from '@/screens/admin/priorities/priorityData';
import Priorities from '@/screens/admin/priorities/Priorities';
import s from './cockpit.module.css';

/**
 * Strategic Goals, compact (Garima, 17 Dec 2026: gap on the right, too much scroll). Rubina's goals and logic, laid out
 * as KPI cards and one table with a tab per pillar. New objective with KAI opens a pop-up; a goal's detail
 * opens in her drawer.
 * Priorities (Rubina, 21 Dec 2026) is the same list as cards with options and lenses: the objectives it adds (faculty,
 * campus, brand and hand-added priorities) show here too, and every goal opens its analysis there.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
type Parts = Record<string, any>;

const STATUS_ICON = { 'On track': 'check', 'At risk': 'alert', 'Off track': 'trend-down', Achieved: 'trophy' } as const;
const TONE: Record<string, BadgeTone> = { success: 'success', warning: 'warning', danger: 'danger', info: 'info' };
/** Her stakeholder names to the people who log in here (as the cockpit's sendOut does) */
const PERSONA: [RegExp, string][] = [
  [/Vice-Chancellor/, 'vc'],
  [/Finance Head/, 'finance'],
  [/Dean of Academics/, 'dean'],
  [/Head of Admissions|Admissions Head/, 'admissions'],
  [/Controller of Exam/, 'exams'],
  [/Dean, Research|Dean of Research/, 'research'],
  [/Placement/, 'placement'],
  [/Suresh Rao|Head of Computing/, 'dept'],
];
const keyOf = (who: string) => PERSONA.find(([re]) => re.test(who))?.[1];
const EXAMPLES = ['Make improving our NIRF ranking from 18 to 10 a strategic institutional objective.', 'Collect 97% of fees due every year.', `Place ${PLACEMENT_GOAL}% of graduating students.`];

export function Goals({ parts: P }: { parts: Parts }) {
  const st = P.useST();
  const go = P.useGo();
  const [pillar, setPillar] = useState('all');
  const [sel, setSel] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [text, setText] = useState('');
  const [prop, setProp] = useState<any>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [params, setParams] = useSearchParams();
  const view = params.get('view') === 'priorities' ? 'priorities' : 'goals';
  const setView = (v: string, add = false) => {
    const next = new URLSearchParams(params);
    if (v === 'priorities') next.set('view', 'priorities');
    else next.delete('view');
    if (add) next.set('add', '1');
    setParams(next, { replace: true });
  };
  // Priorities' "Prepare with KAI instead" opens the KAI pop-up here
  useEffect(() => {
    if (params.get('kai') === '1') {
      setAdding(true);
      params.delete('kai');
      setParams(params, { replace: true });
    }
  }, [params, setParams]);
  // The objectives Priorities adds (worked out from the group's figures, or added by hand)
  const extra = useObjectives().filter((o) => o.origin !== 'goal' && o.stage === 'active');

  // An approved objective's outcome metric moves as the work under it delivers (shared work model): show it live
  const ast = useAssignments();
  useJourney();
  const live = liveGoalValues(ast);
  const goals: any[] = st.goals.filter((g: any) => g.status !== 'proposed').map((g: any) => (live[g.id] != null ? { ...g, current: live[g.id] } : g));
  const summary = [...goals.map(P.goalStatus), ...extra.filter((o) => o.goal).map((o) => P.goalStatus(o.goal))].reduce((a: Record<string, number>, x: any) => ((a[x.label] = (a[x.label] || 0) + 1), a), {});
  const pillars: [string, string][] = P.PILLARS;
  const pillarName = Object.fromEntries(pillars) as Record<string, string>;
  const shown = pillar === 'all' ? goals : goals.filter((g) => g.pillar === pillar);
  const shownExtra = pillar === 'all' ? extra : extra.filter((o) => pillarOf(o) === pillar);
  const all = goals.length + extra.length;
  const goal = st.goals.find((g: any) => g.id === sel);

  const kpis: Kpi[] = (['On track', 'At risk', 'Off track', 'Achieved'] as const).map((l) => ({
    label: l,
    icon: STATUS_ICON[l],
    value: String(summary[l] || 0),
    meta: `of ${all} objectives`,
    metaTone: summary[l] && l === 'Off track' ? 'danger' : summary[l] && l === 'At risk' ? 'warning' : undefined,
  }));

  const [fresh, setFresh] = useState<string | null>(null);
  // Stable: the dialog re-runs its focus handling whenever onClose changes, which would pull focus out of the text box
  const close = useCallback(() => {
    setAdding(false);
    setProp(null);
    setText('');
  }, []);
  const prepare = (x: string) => {
    setText(x);
    if (x.trim()) setProp({ text: x, p: P.proposeObjective(x) });
  };
  const approve = () => {
    const p = prop.p;
    // The same duplicate check as "Add priority" (subject + institutional scope): an equivalent objective that is
    // already approved and with its owner, or a priority already on the list, is opened instead of created again
    const eq = findEquivalent(p.title, 'group');
    const delegated = eq && Object.values(ast).some((a) => a.kind === 'objective' && (a.data as { goalId?: string } | undefined)?.goalId === eq.id);
    if (eq && (delegated || !eq.goal)) {
      close();
      setToast(`Already an objective · opened “${eq.title}”`);
      if (eq.goal) {
        setView('goals');
        setPillar('all');
        setFresh(eq.id);
        setSel(eq.id);
      } else go(`/admin/priorities/${eq.id}`);
      return;
    }
    // One objective per measure: a new retention, placement or collections objective updates the goal already there
    const same = P.matchGoal(p) as string | null;
    const old = same ? st.goals.find((g: any) => g.id === same) : null;
    const ng = old ? P.mergeGoal(old, p) : { id: 'g-' + Date.now(), status: 'active', category: categoryOfGoal(p), ...p, history: [p.baseline, p.current], elapsed: 0.02, initiatives: ['Plan prepared by KAI'], risks: p.note ? [p.note] : [] };
    P.setST((x: any) => ({ goals: old ? x.goals.map((g: any) => (g.id === ng.id ? ng : g)) : [...x.goals, ng] }));
    P.logAct(`Approved strategic objective: ${p.title}`, '/admin/chair/goals');
    P.setST((x: any) => ({
      initiatives: [{ id: 'in-' + ng.id, title: p.title, owner: p.owner, from: 'Approved today', due: p.deadline, progress: 0, status: 'Assigned', tone: 'info', metric: `Baseline ${p.baseline} → target ${p.target} ${p.unit}`, sub: p.stakeholders.map(([w, y]: [string, string]) => [w, y, 'Assigned']) }, ...x.initiatives],
    }));
    close();
    // Show it where it landed: all objectives, the new one highlighted
    setPillar('all');
    setFresh(ng.id);
    // The retention journey starts here (review 18 Dec, section 7)
    if (/retention/i.test(p.title)) markObjective();
    // Shared work model (overall flow, section A): the accountable owner gets an `objective` with its outcome metric,
    // in Tasks → With me and on Home; they open it and Plan with KAI. Stakeholders get a copy under it.
    const ownerKey = keyOf(p.owner);
    if (ownerKey && ownerKey !== 'super') {
      const ret = /retention/i.test(p.title);
      const topic = ret ? `Retention to ${p.target}%` : /\bplace/i.test(p.title) ? `Placement to ${p.target}%` : p.title.length > 42 ? `${p.title.slice(0, 40)}…` : p.title;
      const metric = ret
        ? { label: 'First-year retention', unit: '%', baseline: RETENTION_NOW, target: +p.target, current: RETENTION_NOW }
        : { label: p.measures?.[0] ?? p.title, unit: p.unit === '%' ? '%' : '', baseline: +p.baseline, target: +p.target, current: Math.round(+p.current * 10) / 10 };
      const milestones = (p.milestones ?? []).map(([w, x]: [string, string]) => `${w}: ${x}`).join('; ');
      const objId = assign(
        {
          itemId: `obj-${ng.id}-${ownerKey}`,
          kind: 'objective',
          topic,
          title: p.title,
          area: 'Strategic objective',
          approved: true,
          happened: `Approved by the Chairman. Deadline ${p.deadline}; review ${String(p.review).toLowerCase()}.`,
          recommend: `Open Plan with KAI: a plan by school with actions, owners, cost and predicted impact.${milestones ? ` Milestones: ${milestones}.` : ''}`,
          impact: (p.measures ?? []).join('; ') || undefined,
          link: ret ? '/admin/retention?tab=goal' : '/admin/assigned',
          metric,
          data: { journey: ret ? 'retention-objective' : 'objective', goalId: ng.id },
        },
        'super',
        ownerKey,
        `Accountable: ${p.title}`,
      );
      const reached = [shortName(ownerKey)];
      for (const [who, what] of p.stakeholders as [string, string][]) {
        const k = keyOf(who);
        if (!k || k === ownerKey || k === 'super') continue;
        assign({ itemId: `obj-${ng.id}-${k}`, kind: 'task', parentId: objId, topic, title: p.title, area: 'Strategic objective', approved: true, recommend: what, link: ret ? '/admin/retention' : '/admin/assigned' }, 'super', k, what);
        reached.push(shortName(k));
      }
      setToast(`Objective approved and sent to ${reached.join(', ')}: it is in their Tasks and on their Home.`);
      return;
    }
    // Each accountable person with a login gets it in Tasks, with a notification
    const sent: string[] = P.sendOut(`obj-${ng.id}`, p.title, 'Strategic objective', '/admin/assigned', [[p.owner, `Accountable: ${p.title}`], ...p.stakeholders]);
    setToast(sent.length ? `Objective approved and sent to ${sent.join(', ')}: it is in their Tasks.` : `Objective approved: ${p.title}.`);
  };

  const ObjectiveProposal = P.ObjectiveProposal as ComponentType<any>;
  const Drawer = P.Drawer as ComponentType<any>;
  const GoalDetail = P.GoalDetail as ComponentType<any>;

  return (
    <div className={`chx ${s.inner}`}>
      <div className={s.page}>
        <PageHeader
          title="Strategic Goals"
          subtitle="The objectives you have set for the group, their trajectory and who is accountable."
          actions={
            <>
              <Button variant="ai" onClick={() => setAdding(true)}>
                New objective with KAI
              </Button>
              <Button variant="primary" icon="plus" onClick={() => setView('priorities', true)} data-testid="goals-add-priority">
                Add priority
              </Button>
            </>
          }
        />

        {/* Priorities is a view of Strategic Goals for the Chairman (one module, one list of objective records) */}
        <Tabs
          label="Strategic Goals view"
          value={view}
          onChange={(v) => setView(v)}
          items={[
            { id: 'goals', label: 'Strategic Goals' },
            { id: 'priorities', label: 'Priorities' },
          ]}
        />
        {view === 'priorities' ? (
          <Priorities embedded />
        ) : (
        <>
        <KpiCards items={kpis} label="Objectives by status" className={s.kpis} />

        <Card className={s.flush}>
          <div className={s.tabsHead}>
            <Tabs
              label="Pillar"
              value={pillar}
              onChange={setPillar}
              items={[{ id: 'all', label: `All (${all})` }, ...pillars.filter(([id]) => goals.some((g) => g.pillar === id) || extra.some((o) => pillarOf(o) === id)).map(([id, l]) => ({ id, label: `${l} (${goals.filter((g) => g.pillar === id).length + extra.filter((o) => pillarOf(o) === id).length})` }))]}
            />
          </div>
          <table className={`${t.table} ${t.dense}`} aria-label="Strategic objectives">
            <thead>
              <tr>
                <th>Objective</th>
                <th>Progress</th>
                <th>Status</th>
                <th>Accountable</th>
                <th>Review</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((g) => {
                const x = P.goalStatus(g);
                return (
                  <tr key={g.id} className={`${t.clickable} ${g.id === fresh ? t.selected : ''}`} onClick={() => setSel(g.id)}>
                    <td>
                      <button type="button" className={s.goalBtn} onClick={() => setSel(g.id)}>
                        <span className="label-md">{g.title}</span>
                        {pillar === 'all' && <span className="body-xs text-tertiary">{pillarName[g.pillar]}</span>}
                      </button>
                    </td>
                    <td className={s.goalProg}>
                      <span className="body-sm tabular">
                        <b>{P.fmtGoal(g, g.current)}</b> <span className="text-tertiary">{`of ${P.fmtGoal(g, g.target)}${g.estimate ? ' · est.' : ''}`}</span>
                      </span>
                      <Progress value={Math.max(0, Math.min(100, x.pct))} tone={x.tone === 'danger' ? 'danger' : x.tone === 'warning' ? 'warning' : 'success'} label={`${g.title} progress`} />
                    </td>
                    <td>
                      <Badge tone={TONE[x.tone] ?? 'neutral'}>{x.label}</Badge>
                    </td>
                    <td className="body-sm">{String(g.owner).split(',')[0]}</td>
                    <td className="body-sm text-secondary">{g.review}</td>
                  </tr>
                );
              })}
              {shownExtra.map((o) => {
                const x = o.goal ? P.goalStatus(o.goal) : null;
                const k = PSTATUS[o.statusKind];
                return (
                  <tr key={o.id} className={t.clickable} onClick={() => go(`/admin/priorities/${o.id}`)}>
                    <td>
                      <button type="button" className={s.goalBtn} onClick={() => go(`/admin/priorities/${o.id}`)}>
                        <span className="label-md">{o.title}</span>
                        {pillar === 'all' && <span className="body-xs text-tertiary">{`${pillarName[pillarOf(o)]} · ${o.category}`}</span>}
                      </button>
                    </td>
                    <td className={s.goalProg}>
                      <span className="body-sm tabular">
                        {o.goal ? (
                          <>
                            <b>{P.fmtGoal(o.goal, o.goal.current)}</b> <span className="text-tertiary">{`of ${P.fmtGoal(o.goal, o.goal.target)}${o.goal.estimate ? ' · est.' : ''}`}</span>
                          </>
                        ) : (
                          <b>{o.currentText || 'Not recorded yet'}</b>
                        )}
                      </span>
                      <Progress value={o.progress} tone={(x?.tone ?? k.tone) === 'danger' ? 'danger' : (x?.tone ?? k.tone) === 'warning' ? 'warning' : 'success'} label={`${o.title} progress`} />
                    </td>
                    <td>
                      <Badge tone={x ? TONE[x.tone] ?? 'neutral' : k.tone === 'danger' ? 'danger' : k.tone === 'warning' ? 'warning' : k.tone === 'success' ? 'success' : 'info'}>{x ? x.label : k.label}</Badge>
                    </td>
                    <td className="body-sm">{o.owner.split(',')[0]}</td>
                    <td className="body-sm text-secondary">{o.review ?? o.deadline ?? '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
        </>
        )}
      </div>
      {/* Her "New objective with KAI", as a pop-up: describe it, KAI proposes, the Chairman approves */}
      <Dialog
        open={adding}
        onClose={close}
        width={prop ? 860 : 640}
        title="Set a new strategic objective"
        description="Describe it in your words. KAI prepares the objective, milestones, accountable stakeholders and measures for your approval."
      >
        <div className={`chx ${s.inner} ${s.dialogBody}`}>
          <form
            className="chx-askbar flat"
            onSubmit={(e) => {
              e.preventDefault();
              prepare(text);
            }}
          >
            <Icon name="target" size={16} />
            <input autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. Make improving our NIRF ranking from 18 to 10 a strategic institutional objective." aria-label="New objective" />
            <Button variant="ai" size="sm" type="submit" disabled={!text.trim()}>
              Prepare with KAI
            </Button>
          </form>
          {!prop && (
            <div className={s.chips}>
              {EXAMPLES.map((x) => (
                <button key={x} type="button" className="chx-chip" onClick={() => prepare(x)}>
                  {x}
                </button>
              ))}
            </div>
          )}
          {prop && (
            <ObjectiveProposal
              prop={prop}
              onApprove={approve}
              onDelegate={() => P.createTask(`Prepare a measurable improvement plan: ${prop.p.title}`, go, prop.p.pillar === 'research' ? { kind: 'ranking', params: { targetRank: +(prop.text.match(/top\s*(\d+)/i) || [0, 100])[1] } } : { kind: 'analysis' })}
              onClose={() => setProp(null)}
            />
          )}
        </div>
      </Dialog>
      <Drawer open={!!goal} onClose={() => setSel(null)} title={goal ? goal.title : ''} sub={goal ? `${pillarName[goal.pillar]} · accountable: ${goal.owner}` : ''}>
        {goal && <GoalDetail g={goal} go={go} />}
        {/* WP-2 interim: Analyze options (the same hook is offered to chairFactory GoalDetail) */}
        {goal && (
          <div className="chx-row chx-mt16 wrap">
            <Button variant="secondary" icon="arrow-right" to={`/admin/priorities/${goal.id}`}>
              Analyze options in Priorities
            </Button>
          </div>
        )}
      </Drawer>
      {toast && <Toast message={toast} tone="success" onClose={() => setToast(null)} />}
    </div>
  );
}
