import { useCallback, useState, type ComponentType } from 'react';
import { Card } from '@/components/composites';
import { Button } from '@/components/Button';
import { Dialog, PageHeader, Tabs, Toast } from '@/components/controls';
import { Icon } from '@/components/Icon';
import { KpiCards, type Kpi } from '@/components/KpiCards';
import { Badge, Progress, type BadgeTone } from '@/components/primitives';
import t from '@/components/table.module.css';
import s from './cockpit.module.css';

/**
 * Strategic Goals, compact (Garima, 17 Dec 2026: gap on the right, too much scroll). Rubina's goals and logic, laid out
 * as KPI cards and one table with a tab per pillar. New objective with KAI opens a pop-up; a goal's detail
 * opens in her drawer.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
type Parts = Record<string, any>;

const STATUS_ICON = { 'On track': 'check', 'At risk': 'alert', 'Off track': 'trend-down', Achieved: 'trophy' } as const;
const TONE: Record<string, BadgeTone> = { success: 'success', warning: 'warning', danger: 'danger', info: 'info' };
const EXAMPLES = ['Make improving our NIRF ranking from 18 to the top 10 a strategic institutional objective.', 'Collect 97% of fees due every year.', 'Place 92% of graduating students.'];

export function Goals({ parts: P }: { parts: Parts }) {
  const st = P.useST();
  const go = P.useGo();
  const [pillar, setPillar] = useState('all');
  const [sel, setSel] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [text, setText] = useState('');
  const [prop, setProp] = useState<any>(null);
  const [toast, setToast] = useState<string | null>(null);

  const goals: any[] = st.goals.filter((g: any) => g.status !== 'proposed');
  const summary = goals.map(P.goalStatus).reduce((a: Record<string, number>, x: any) => ((a[x.label] = (a[x.label] || 0) + 1), a), {});
  const pillars: [string, string][] = P.PILLARS;
  const pillarName = Object.fromEntries(pillars) as Record<string, string>;
  const shown = pillar === 'all' ? goals : goals.filter((g) => g.pillar === pillar);
  const goal = st.goals.find((g: any) => g.id === sel);

  const kpis: Kpi[] = (['On track', 'At risk', 'Off track', 'Achieved'] as const).map((l) => ({
    label: l,
    icon: STATUS_ICON[l],
    value: String(summary[l] || 0),
    meta: `of ${goals.length} objectives`,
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
    const ng = { id: 'g-' + Date.now(), status: 'active', ...p, history: [p.baseline, p.current], elapsed: 0.02, initiatives: ['Plan prepared by KAI'], risks: p.note ? [p.note] : [] };
    P.setST((x: any) => ({ goals: [...x.goals, ng] }));
    P.logAct(`Approved strategic objective: ${p.title}`, '/admin/chair/goals');
    P.setST((x: any) => ({
      initiatives: [{ id: 'in-' + ng.id, title: p.title, owner: p.owner, from: 'Approved today', due: p.deadline, progress: 0, status: 'Assigned', tone: 'info', metric: `Baseline ${p.baseline} → target ${p.target} ${p.unit}`, sub: p.stakeholders.map(([w, y]: [string, string]) => [w, y, 'Assigned']) }, ...x.initiatives],
    }));
    close();
    // Show it where it landed: all objectives, the new one highlighted
    setPillar('all');
    setFresh(ng.id);
    setToast(`Objective approved and assigned: ${p.title} (prototype: stakeholders are not notified).`);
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
            <Button variant="ai" onClick={() => setAdding(true)}>
              New objective with KAI
            </Button>
          }
        />

        <KpiCards items={kpis} label="Objectives by status" className={s.kpis} />

        <Card className={s.flush}>
          <div className={s.tabsHead}>
            <Tabs
              label="Pillar"
              value={pillar}
              onChange={setPillar}
              items={[{ id: 'all', label: `All (${goals.length})` }, ...pillars.filter(([id]) => goals.some((g) => g.pillar === id)).map(([id, l]) => ({ id, label: `${l} (${goals.filter((g) => g.pillar === id).length})` }))]}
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
            </tbody>
          </table>
        </Card>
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
            <input autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. Make improving our NIRF ranking from 18 to the top 10 a strategic institutional objective." aria-label="New objective" />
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
      </Drawer>
      {toast && <Toast message={toast} tone="success" onClose={() => setToast(null)} />}
    </div>
  );
}
