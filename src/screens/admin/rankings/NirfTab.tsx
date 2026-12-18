import type React from 'react';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Card, CardHeader } from '@/components/composites';
import { BackLink, EmptyState, InfoTip, Stepper } from '@/components/controls';
import { ACTIONS, PEERS, PEER_AVG, PREV_RANK, rankBand, type Goal } from '@/data/admin/rankingsPlan.sample';
import { AssignStep, FLOW_STEPS, GoalChat, PathStep } from './NirfGoalFlow';
import { BASE_SCORE, type NirfPlan } from './nirfPlanState';
import n from './nirf.module.css';
import { Checkbox } from '@/components/Checkbox';
import { Icon } from '@/components/Icon';
import { Badge, Progress } from '@/components/primitives';
import { INSTITUTIONS, NIRF_PARAMS, PLANS } from '@/data/admin/rankings.sample';
import type { AdminRole } from '@/screens/admin/adminRole';
import { EvidenceDot, GapBar, f1 } from './parts';
import s from './rankings.module.css';

export type Ticks = Record<string, boolean[]>;
const BASE_TODAY = BASE_SCORE;
const gainOf = (planId: string, ticks: Ticks) => {
  const p = PLANS.find((x) => x.id === planId)!;
  return (p.gain * ticks[planId].filter(Boolean).length) / p.steps.length;
};

export function NirfTab({
  subTabs,
  role,
  plan,
  ticks,
  setTicks,
  openPlan,
  setOpenPlan,
  notify,
}: {
  /** The Score and goal / Data and actions switch, shown under the KPI cards. */
  subTabs?: React.ReactNode;
  role: AdminRole;
  plan: NirfPlan;
  ticks: Ticks;
  setTicks: (t: Ticks) => void;
  openPlan: string | null;
  setOpenPlan: (id: string | null) => void;
  notify: (message: string, action?: { label: string; onClick: () => void }) => void;
}) {
  const isDept = role.id === 'dept';
  const canSet = !isDept;
  const [sp, setSp] = useSearchParams();
  const flowRaw = sp.get('flow');
  const flow = canSet && (flowRaw === 'goal' || flowRaw === 'path' || flowRaw === 'assign') ? (flowRaw === 'goal' ? 0 : flowRaw === 'path' ? 1 : 2) : null;
  const setFlow = (f: 'goal' | 'path' | 'assign' | null) => setSp(f ? { tab: 'nirf', flow: f } : { tab: 'nirf' }, { replace: true });
  const [how, setHow] = useState(false);
  const goal: Goal | null = plan.goal;
  const goalScore = goal ? goal.score : null;
  const gained = PLANS.reduce((a, p) => a + gainOf(p.id, ticks), 0);
  const today = BASE_TODAY + gained;
  const params = NIRF_PARAMS.filter((p) => !isDept || p.dept);
  const plans = PLANS.filter((p) => !isDept || p.dept).sort((a, b) => b.gain - a.gain);
  const paramToday = (key: string) => {
    const base = NIRF_PARAMS.find((p) => p.key === key)!.today;
    return base + PLANS.filter((p) => p.param === key).reduce((a, p) => a + gainOf(p.id, ticks), 0);
  };
  const planGain = (key: string) => (goal ? ACTIONS.filter((a) => a.param === key && plan.included[a.id]).reduce((t, a) => t + a.gain, 0) : 0);
  const paramGoal = (key: string) => (goal && planGain(key) > 0 ? paramToday(key) + planGain(key) : null);
  const band = rankBand(today, goal?.peerGain ?? 0.5);
  const nActs = ACTIONS.filter((a) => plan.included[a.id]).length;

  useEffect(() => {
    if (openPlan) document.getElementById(`plan-${openPlan}`)?.scrollIntoView({ block: 'center' });
  }, [openPlan]);

  const toggle = (id: string, i: number) => setTicks({ ...ticks, [id]: ticks[id].map((v, k) => (k === i ? !v : v)) });

  if (flow !== null) {
    const step = flow > 0 && !goal ? 0 : flow;
    return (
      <div className={n.stack}>
        <div className={n.flowTop}>
          <BackLink to="/admin/rankings?tab=nirf">Back to NIRF ranking</BackLink>
          <Stepper steps={FLOW_STEPS} current={step} />
        </div>
        <div className={step === 0 ? n.col : undefined}>
          {step === 0 && (
            <GoalChat
              today={today}
              onGenerate={(g) => {
                plan.setGoal(g);
                setFlow('path');
              }}
            />
          )}
          {step === 1 && <PathStep plan={plan} today={today} paramToday={paramToday} next={() => setFlow('assign')} />}
          {step === 2 && (
            <AssignStep
              plan={plan}
              approve={() => {
                const c = nActs;
                plan.approve();
                setFlow(null);
                notify(`${c} actions approved and added to Data and actions`, { label: 'Open', onClick: () => setSp({ tab: 'data' }) });
              }}
            />
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={s.stack}>
      <div className={n.head}>
        <div className={n.cell}>
          <span className={`label-sm ${n.cellLabel}`}>Previous rank</span>
          <span className={n.cellValue}>
            <span className="numeric-lg">#{PREV_RANK.rank}</span>
            <Badge>University</Badge>
          </span>
          <span className={`body-sm ${n.cellMeta}`}>
            Band {PREV_RANK.band} · {PREV_RANK.year}
          </span>
        </div>
        <div className={n.cell}>
          <span className={`label-sm ${n.cellLabel}`}>Previous score</span>
          <span className={n.cellValue}>
            <span className="numeric-lg">{f1(PREV_RANK.score)}</span>
          </span>
          <span className={`body-sm ${n.cellMeta}`}>Out of 100</span>
        </div>
        <div className={`${n.cell} ${n.cellAi}`}>
          <span className={`label-sm ${n.cellLabel}`}>
            <Icon name="sparkles" size={14} /> Predicted rank
          </span>
          <span className={n.cellValue}>
            <span className="numeric-lg">{band.label}</span>
            {gained > 0 && <Badge tone="success">+{f1(gained)}</Badge>}
          </span>
          <span className={`body-sm ${n.cellMeta}`}>
            Score {f1(today)}
            <button type="button" className={`label-sm ${n.link}`} aria-expanded={how} onClick={() => setHow((x) => !x)}>
              How is this predicted?
            </button>
          </span>
        </div>
        <div className={n.cell}>
          <span className={`label-sm ${n.cellLabel}`}>
            <Icon name="target" size={14} /> Goal
            {isDept && <InfoTip label="Who sets the goal">Set by the Vice-Chancellor for the university. You can see it, not change it.</InfoTip>}
          </span>
          {goal ? (
            <>
              <span className={n.cellValue}>
                <span className="numeric-lg">{goal.label}</span>
                <Badge tone={plan.approved ? 'success' : 'neutral'}>{plan.approved ? 'Approved' : 'Draft'}</Badge>
              </span>
              <span className={`body-sm ${n.cellMeta}`}>
                Needs {f1(goal.score)} · {goal.score > today ? `${f1(goal.score - today)} to go` : 'reached'} · {goal.by}
              </span>
            </>
          ) : (
            <>
              <span className={n.cellValue}>
                <span className="numeric-lg text-tertiary">Not set</span>
              </span>
              <span className={`body-sm ${n.cellMeta}`}>{isDept ? 'Set by the Vice-Chancellor' : 'Set one to get a path'}</span>
            </>
          )}
        </div>
      </div>
      {subTabs}
      {role.id === 'super' && (
        <Card aria-label="Institutions">
          <CardHeader
            title={
              <>
                Institutions <InfoTip label="About this table">The detail below is for Ken42 University.</InfoTip>
              </>
            }
          />
          <div className={s.cardBody}>
            <div className={s.tableWrap}>
              <table className={s.table}>
                <thead>
                  <tr>
                    <th>Institution</th>
                    <th>Category</th>
                    <th className={s.num}>Last year band</th>
                    <th className={s.num}>Last year</th>
                    <th className={s.num}>Estimate today</th>
                    <th>Goal</th>
                    <th>Gap to goal</th>
                  </tr>
                </thead>
                <tbody>
                  {INSTITUTIONS.map((i) => (
                    <tr key={i.name}>
                      <td className="label-md">{i.name}</td>
                      <td>{i.category}</td>
                      <td className={s.num}>{i.band}</td>
                      <td className={s.num}>{i.last ? f1(i.last) : '—'}</td>
                      <td className={s.num}>{f1(i.name === 'Ken42 University' ? today : i.today)}</td>
                      <td>{i.goal ? `${i.goalLabel} · ${f1(i.name === 'Ken42 University' && goalScore !== null ? goalScore : i.goal)}` : <Badge>Not set</Badge>}</td>
                      <td>
                        <GapBar
                          today={i.name === 'Ken42 University' ? today : i.today}
                          goal={i.name === 'Ken42 University' ? goalScore : i.goal}
                          label={`${i.name} gap to goal`}
                          className={s.gapCell}
                          numClass={s.gapNum}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </Card>
      )}


      {how && (
        <Card aria-labelledby="how-pred">
          <CardHeader title={<span id="how-pred">How the rank is predicted</span>} />
          <div className={n.cardBody}>
            <div className={n.how}>
              {[
                ['Our current data', 'Faculty, papers, placements and spend from the college records'],
                ['Parameter scores', params.map((p) => `${p.short} ${f1(paramToday(p.key))}`).join(' · ')],
                ['Weighted total', `${f1(today)} out of 100`],
                ['Peers and their gain', `Peers' NIRF 2025 scores, plus an assumed +${(goal?.peerGain ?? 0.5).toFixed(1)} each`],
                ['Predicted rank', `${band.label}, likely #${band.lo}–${band.hi} because peer scores are estimates`],
              ].map(([h, b], i) => (
                <div key={h} className={n.howStep}>
                  <span className={`label-sm ${n.howNo}`}>{i + 1}</span>
                  <span className="label-md">{h}</span>
                  <span className="body-sm text-secondary">{b}</span>
                </div>
              ))}
            </div>
            <div className={n.howPeers}>
              <div className={n.tableWrap}>
                <table className={n.table}>
                  <thead>
                    <tr>
                      <th>Peer</th>
                      <th className={n.num}>NIRF 2025 rank</th>
                      <th className={n.num}>NIRF 2025 score</th>
                      <th className={n.num}>Assumed 2026 score</th>
                    </tr>
                  </thead>
                  <tbody>
                    {PEERS.map((p) => (
                      <tr key={p.name}>
                        <td>{p.name}</td>
                        <td className={n.num}>#{p.rank25}</td>
                        <td className={n.num}>{f1(p.score25)}</td>
                        <td className={n.num}>{f1(p.score25 + (goal?.peerGain ?? 0.5))}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </Card>
      )}

      {!goal && canSet && (
        <div className={n.emptyWrap}>
          <EmptyState
            icon="target"
            title="No ranking goal yet"
            action={
              <Button variant="primary" onClick={() => setFlow('goal')}>
                Set up the goal
              </Button>
            }
          />
        </div>
      )}
      {goal && canSet && (
        <div className={n.goalRow}>
          <span className={`${n.tile} ${plan.approved ? n.tileOk : ''}`}>
            <Icon name={plan.approved ? 'check' : 'target'} size={16} />
          </span>
          <span className={n.goalText}>
            <span className="label-md">{plan.approved ? `${nActs} actions approved` : 'Path ready to confirm'}</span>
            <span className="body-sm text-secondary">
              {goal.label} · {goal.by}
            </span>
          </span>
          <span className={n.goalLinks}>
            {plan.approved ? (
              <Link to="/admin/rankings?tab=data" className={`label-md ${n.link}`}>
                Open Data and actions
              </Link>
            ) : (
              <Button variant="primary" onClick={() => setFlow('path')}>
                Review the path
              </Button>
            )}
            <button type="button" className={`label-md ${n.link}`} onClick={() => setFlow('goal')}>
              Change goal
            </button>
          </span>
        </div>
      )}

      <p className={`body-xs ${s.note}`}>
        <Icon name="calendar" size={14} /> Data window · last 3 completed academic years (2022–23 to 2024–25)
        <InfoTip label="About the data window">NIRF counts the last 3 completed academic years. Older evidence does not count, so upload proof for these years.</InfoTip>
      </p>

      <Card aria-label="Parameters">
        <CardHeader title={isDept ? 'Parameters your school feeds' : 'Parameters'} />
        <div className={s.cardBody}>
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead>
                <tr>
                  <th>Parameter</th>
                  <th className={s.num}>Weight</th>
                  <th className={s.num}>Last year</th>
                  <th className={s.num}>Today</th>
                  <th className={s.num}>Target</th>
                  <th>Progress to goal</th>
                  <th className={s.num}>Vs peer average</th>
                  <th>Evidence</th>
                  <th>KAI suggests</th>
                </tr>
              </thead>
              <tbody>
                {params.map((p) => (
                  <tr key={p.key}>
                    <td>
                      <span className={s.nameCell}>
                        <span className="label-md" style={{ minWidth: 180, display: 'block' }}>{p.name}</span>
                        <span className="body-xs text-tertiary">{p.short}</span>
                      </span>
                    </td>
                    <td className={s.num}>{p.weight}</td>
                    <td className={s.num}>{f1(p.last)}</td>
                    <td className={s.num}>{f1(paramToday(p.key))}</td>
                    {(() => {
                      const set = paramGoal(p.key);
                      const tg = set ?? Math.min(p.weight, Math.round((p.last + p.weight * 0.1) * 10) / 10);
                      const cur = paramToday(p.key);
                      const prog = tg <= p.last ? 100 : Math.max(0, Math.min(100, ((cur - p.last) / (tg - p.last)) * 100));
                      const vs = Math.round((cur / PEER_AVG[p.key]) * 100);
                      return (
                        <>
                          <td className={s.num} title={set === null ? 'No goal set yet; KAI suggests last year plus 10% of the weight' : undefined}>
                            {f1(tg)}
                            {set === null && <span className="body-xs text-tertiary"> KAI</span>}
                          </td>
                          <td>
                            <span className={s.gapCell}>
                              <Progress value={prog} tone={prog >= 100 ? 'success' : prog < 40 ? 'warning' : 'neutral'} label={`${p.short} progress to goal`} />
                              <span className={`body-sm ${s.gapNum}`}>{Math.round(prog)}%</span>
                            </span>
                          </td>
                          <td className={`${s.num} ${vs >= 100 ? n.good : vs < 80 ? n.bad : ''}`}>{vs}%</td>
                        </>
                      );
                    })()}
                    <td>
                      <EvidenceDot e={p.evidence} />
                    </td>
                    <td>
                      <span className={s.kai}>
                        <span className={s.kaiIcon}>
                          <Icon name="sparkles" size={14} />
                        </span>
                        <span className="body-sm">{p.suggest}</span>
                        <button type="button" className={`label-sm ${s.link}`} onClick={() => setOpenPlan(p.plan)}>
                          Open plan
                        </button>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Card>

      <Card aria-label="Evidence plans">
        <CardHeader title="Evidence plans" />
        <div className={s.cardBody}>
          <div className={s.rank}>
            {plans.map((p, idx) => {
              const done = ticks[p.id].filter(Boolean).length;
              const open = openPlan === p.id;
              return (
                <div key={p.id} id={`plan-${p.id}`} className={s.planRow}>
                  <button type="button" className={s.planHead} aria-expanded={open} onClick={() => setOpenPlan(open ? null : p.id)}>
                    <span className={`label-sm ${s.rankNo}`}>{idx + 1}</span>
                    <span className={`label-md ${s.planTitle}`}>{p.title}</span>
                    <span className={s.planMeta}>
                      <Badge>{p.param}</Badge>
                      <span className={s.planProg}>
                        <Progress value={(done / p.steps.length) * 100} tone={done === p.steps.length ? 'success' : 'neutral'} label={`${p.title} steps done`} />
                      </span>
                      <span className="body-xs text-tertiary" style={{ minWidth: 28 }}>
                        {done}/{p.steps.length}
                      </span>
                      <Badge tone="ai">+{f1(p.gain)}</Badge>
                      <span className={`${s.chev} ${open ? s.chevOpen : ''}`}>
                        <Icon name="chevron-down" size={16} />
                      </span>
                    </span>
                  </button>
                  {open && (
                    <div className={s.panel}>
                      <div className={s.col}>
                        <span className={`label-sm ${s.colTitle}`}>What you have</span>
                        <ul className={s.list}>
                          {p.have.map((h) => (
                            <li key={h} className={`body-sm ${s.li}`}>
                              <span className={s.dotOk} />
                              {h}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div className={s.col}>
                        <span className={`label-sm ${s.colTitle}`}>What's missing</span>
                        <ul className={s.list}>
                          {p.missing.map((h) => (
                            <li key={h} className={`body-sm ${s.li}`}>
                              <span className={s.dotMiss} />
                              {h}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div className={s.col}>
                        <span className={`label-sm ${s.colTitle}`}>Five steps</span>
                        <div className={s.list}>
                          {p.steps.map((st, i) => (
                            <label key={st} className={`body-sm ${s.step} ${ticks[p.id][i] ? s.stepDone : ''}`}>
                              <Checkbox aria-label={st} checked={ticks[p.id][i]} onChange={() => toggle(p.id, i)} />
                              <span>{st}</span>
                            </label>
                          ))}
                        </div>
                        <span className={`body-xs ${s.owner}`}>
                          <Icon name="user" size={14} /> {p.owner}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </Card>
      <p className="body-xs text-tertiary">
        <Link to="/admin/rankings?tab=gaps" className={s.link}>
          See every evidence gap
        </Link>
      </p>
    </div>
  );
}
