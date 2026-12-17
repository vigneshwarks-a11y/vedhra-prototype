import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Card, CardHeader } from '@/components/composites';
import { BackLink, Chip, Input, InfoTip, KaiWorking, SelectField } from '@/components/controls';
import { Icon } from '@/components/Icon';
import { KpiCards } from '@/components/KpiCards';
import { Badge } from '@/components/primitives';
import { LIMIT_OPTIONS, WHEN_OPTIONS, ownerOptions } from '@/data/admin/naacPlan.sample';
import { NAAC_CRITERIA, NAAC_GOALS, naacGrade, type NaacGoalId } from '@/data/admin/rankings.sample';
import type { AdminRole } from '@/screens/admin/adminRole';
import { goalCgpaOf, goalLabelOf, planNumbers, toCgpa, todayMarks } from './naacCalc';
import { naacActions, useNaac } from './naacStore';
import { f2 } from './parts';
import n from './naac.module.css';
import { DateField } from '@/components/DateField';

export type FlowStep = 'goal' | 'plan' | 'assign';
const STEPS: { id: FlowStep; label: string }[] = [
  { id: 'goal', label: 'Set goal' },
  { id: 'plan', label: 'Recommended plan' },
  { id: 'assign', label: 'Confirm and assign' },
];

export function useNaacNav() {
  const [, setParams] = useSearchParams();
  return {
    overview: () => setParams({ tab: 'naac' }, { replace: true }),
    step: (s: FlowStep) => setParams({ tab: 'naac', step: s }, { replace: true }),
  };
}

function Strip({ step }: { step: FlowStep }) {
  const st = useNaac();
  const cur = STEPS.findIndex((x) => x.id === step);
  const reach = st.goalSet ? 2 : 0;
  return (
    <div className={n.flow} role="navigation" aria-label="Goal steps">
      {STEPS.map((x, i) => {
        const on = i === cur;
        const enabled = i <= reach;
        const cls = `${n.flowStep} ${on ? n.flowOn : ''} ${i < cur ? n.flowDone : ''}`;
        const inner = (
          <>
            <span className={n.flowNo}>{i < cur ? <Icon name="check" size={12} /> : i + 1}</span>
            {x.label}
          </>
        );
        return (
          <span key={x.id} style={{ display: 'contents' }}>
            {enabled ? (
              <Link to={`?tab=naac&step=${x.id}`} replace className={cls} aria-current={on ? 'step' : undefined}>
                {inner}
              </Link>
            ) : (
              <span className={cls} style={{ opacity: 0.55 }}>
                {inner}
              </span>
            )}
            {i < STEPS.length - 1 && <span className={n.flowLine} />}
          </span>
        );
      })}
    </div>
  );
}

export function NaacFlow({ step, role, setGoal, notify }: { step: FlowStep; role: AdminRole; setGoal: (g: NaacGoalId) => void; notify: (m: string) => void }) {
  const nav = useNaacNav();
  const st = useNaac();
  const dept = role.id === 'dept';
  // Without a goal, only the first step makes sense.
  const view: FlowStep = !st.goalSet ? 'goal' : step;
  return (
    <div className={n.mPage}>
      <BackLink to="?tab=naac">NAAC accreditation</BackLink>
      <Card aria-label="NAAC goal">
        <CardHeader title="Goal for this cycle" />
        <Strip step={view} />
        {view === 'goal' && <GoalChat setGoal={setGoal} onDone={() => nav.step('plan')} readOnly={dept} />}
        {view === 'plan' && <PlanStep dept={dept} onBack={() => nav.step('goal')} onNext={() => nav.step('assign')} />}
        {view === 'assign' && (
          <AssignStep
            dept={dept}
            onBack={() => nav.step('plan')}
            onDone={() => {
              notify('Plan confirmed. Owners have been notified.');
              nav.overview();
            }}
          />
        )}
      </Card>
    </div>
  );
}

/* ───────── step 1: KAI conversation ───────── */
function GoalChat({ setGoal, onDone, readOnly }: { setGoal: (g: NaacGoalId) => void; onDone: () => void; readOnly: boolean }) {
  const st = useNaac();
  const [grade, setGrade] = useState<NaacGoalId | null>(st.goalSet ? st.grade : null);
  const [by, setBy] = useState<string | null>(st.goalSet ? st.by : null);
  const [limits, setLimits] = useState<string[]>(st.limits);
  const [limitsDone, setLimitsDone] = useState(st.goalSet);
  const [typed, setTyped] = useState('');
  const [work, setWork] = useState<number | null>(null);

  useEffect(() => {
    if (work === null) return;
    if (work >= 3) {
      naacActions.setGoal(grade!, by!, limits);
      setGoal(grade!);
      onDone();
      return;
    }
    const t = setTimeout(() => setWork(work + 1), 700);
    return () => clearTimeout(t);
  }, [work]); // eslint-disable-line react-hooks/exhaustive-deps

  if (readOnly)
    return (
      <div className={n.pad}>
        <p className="body-sm text-secondary">The Vice-Chancellor sets the goal for the university. You can see the plan, not change it.</p>
      </div>
    );

  const today = toCgpa(todayMarks);
  const gradeChips = NAAC_GOALS.filter((g) => g.cgpa !== null).map((g) => ({ id: g.id as NaacGoalId, label: g.label, tag: g.cgpa! <= today + 0.15 ? 'Within reach' : 'Stretch' }));
  const pickTyped = (v: string, kind: 'grade' | 'by') => {
    const t = v.trim();
    if (!t) return;
    if (kind === 'grade') setGrade(/\+/.test(t) ? 'aplus' : 'a');
    else setBy(t);
    setTyped('');
  };
  const goalName = grade ? goalLabelOf(grade) : '';
  const ownInput = (kind: 'grade' | 'by') => (
    <div className={n.own}>
      <Input aria-label="Type your own answer" placeholder="Type your own" value={typed} onChange={(e) => setTyped(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && pickTyped(typed, kind)} />
      <Button size="sm" icon="send" aria-label="Send answer" onClick={() => pickTyped(typed, kind)}>
        Send
      </Button>
    </div>
  );
  const Q = ({ children }: { children: string }) => (
    <div className={n.msg}>
      <span className={`${n.tile} ${n.tileAi}`}>
        <Icon name="sparkles" size={16} />
      </span>
      <div className={n.qBody}>
        <p className={`body-md ${n.q}`}>{children}</p>
      </div>
    </div>
  );
  const A = ({ children }: { children: string }) => (
    <div className={`${n.msg} ${n.msgUser}`}>
      <span className={n.bubbleUser}>{children}</span>
    </div>
  );

  return (
    <div className={n.pad}>
      <div className={n.chat}>
        <div className={n.msg}>
          <span className={`${n.tile} ${n.tileAi}`}>
            <Icon name="sparkles" size={16} />
          </span>
          <div className={n.qBody}>
            <p className={`body-md ${n.q}`}>Which grade are you aiming for?</p>
            <span className="body-sm text-secondary">
              Today's estimate is {f2(today)} ({naacGrade(today)}).
              <InfoTip label="About the grades">A needs CGPA 3.01 and A+ needs 3.26. Pick the one the governing body has agreed.</InfoTip>
            </span>
            {!grade && (
              <>
                <div className={n.chips}>
                  {gradeChips.map((c) => (
                    <Chip key={c.id} onClick={() => setGrade(c.id)}>
                      {c.label}
                      <span className={`body-xs ${n.chipSub}`}>{c.tag}</span>
                    </Chip>
                  ))}
                </div>
                {ownInput('grade')}
              </>
            )}
          </div>
        </div>
        {grade && <A>{`${goalName} · CGPA ${f2(goalCgpaOf(grade)!)}`}</A>}

        {grade && (
          <>
            <Q>By when do you need it?</Q>
            {!by && (
              <div className={n.qBody} style={{ paddingLeft: 44 }}>
                <div className={n.chips}>
                  {WHEN_OPTIONS.map((w) => (
                    <Chip key={w.label} onClick={() => setBy(w.label)}>
                      {w.label}
                    </Chip>
                  ))}
                </div>
                {ownInput('by')}
              </div>
            )}
            {by && <A>{by}</A>}
          </>
        )}

        {by && (
          <>
            <Q>What are the limits? Pick any that apply.</Q>
            {!limitsDone ? (
              <div className={n.qBody} style={{ paddingLeft: 44 }}>
                <div className={n.chips}>
                  {LIMIT_OPTIONS.map((l) => (
                    <Chip key={l} selected={limits.includes(l)} onClick={() => setLimits((p) => (p.includes(l) ? p.filter((x) => x !== l) : [...p, l]))}>
                      {l}
                    </Chip>
                  ))}
                </div>
                <div>
                  <Button size="sm" onClick={() => setLimitsDone(true)}>
                    {limits.length ? `Done · ${limits.length} selected` : 'No limits'}
                  </Button>
                </div>
              </div>
            ) : (
              <A>{limits.length ? limits.join(', ') : 'No limits'}</A>
            )}
          </>
        )}

        {limitsDone && grade && by && (
          <>
            <div className={n.sum}>
              <div className={n.sumCell}>
                <span className="label-sm text-secondary">Goal</span>
                <span className="numeric-md">
                  {goalName} · {f2(goalCgpaOf(grade)!)}
                </span>
              </div>
              <div className={n.sumCell}>
                <span className="label-sm text-secondary">By</span>
                <span className="label-md">{by}</span>
              </div>
              <div className={n.sumCell}>
                <span className="label-sm text-secondary">Limits</span>
                <span className="label-md">{limits.length ? limits.length : 'None'}</span>
              </div>
            </div>
            {work === null ? (
              <div>
                <Button variant="ai" onClick={() => setWork(0)}>
                  Generate recommended plan
                </Button>
              </div>
            ) : (
              <KaiWorking
                className={n.working}
                title="KAI is building the plan"
                steps={['Reading the 8 weakest metrics', 'Pricing each action', 'Matching owners']}
                current={work}
                source="Estimates from the evidence in the portal"
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}

/* ───────── step 2: recommended plan ───────── */
const tagCls = (k: 'quantitative' | 'qualitative') => (k === 'quantitative' ? n.tagEv : n.tagJudge);

function PlanStep({ dept, onBack, onNext }: { dept: boolean; onBack: () => void; onNext: () => void }) {
  const st = useNaac();
  const [open, setOpen] = useState<Record<number, boolean>>({ 3: true, 2: true });
  const num = planNumbers(st, dept);
  const goal = goalCgpaOf(st.grade)!;
  const short = num.land < num.need;
  const crits = NAAC_CRITERIA.filter((c) => (!dept || c.dept) && num.metrics.some((m) => m.criterion === c.n));
  return (
    <>
      <div className={n.pad}>
        <KpiCards
          className={n.kpi4}
          label="Plan summary"
          items={[
            { label: 'Score today', icon: 'chart', value: `${Math.round(todayMarks)}`, meta: `CGPA ${f2(toCgpa(todayMarks))} · ${naacGrade(toCgpa(todayMarks))}` },
            { label: 'The goal needs', icon: 'target', value: `+${num.need}`, meta: `${goalLabelOf(st.grade)} · CGPA ${f2(goal)}` },
            {
              label: 'Score if selected actions land',
              icon: 'trend-up',
              value: `${Math.round(num.landed)}`,
              meta: `CGPA ${f2(toCgpa(num.landed))} · ${naacGrade(toCgpa(num.landed))}`,
              tone: short ? 'warning' : 'success',
              metaTone: short ? 'warning' : 'success',
            },
            { label: 'Actions selected', icon: 'task', value: `${num.picked} of ${num.total}`, meta: st.limits.length ? `${st.limits.length} limits applied` : 'No limits' },
          ]}
        />
        {short && (
          <p className="body-sm text-secondary">
            Short by {num.need - num.land} marks.
            <InfoTip label="Why short">Move actions from next cycle to this cycle, or switch more of them on. Estimates are KAI's, within a range of 0.08 CGPA.</InfoTip>
          </p>
        )}
      </div>
      {crits.map((c) => {
        const ms = num.metrics.filter((m) => m.criterion === c.n);
        const gain = ms.filter((m) => st.plan[m.id].include && st.plan[m.id].cycle === 'this').reduce((a, m) => a + m.gain, 0);
        const isOpen = !!open[c.n];
        return (
          <div key={c.n} className={n.crit}>
            <button type="button" className={n.critHead} aria-expanded={isOpen} onClick={() => setOpen((o) => ({ ...o, [c.n]: !o[c.n] }))}>
              <span className={`${n.tile}`}>
                <span className="label-md">{c.n}</span>
              </span>
              <span className={`label-md ${n.critTitle}`}>{c.name}</span>
              <Badge tone="success">+{gain} marks</Badge>
              <span className="body-sm text-secondary">
                {ms.length} {ms.length === 1 ? 'action' : 'actions'}
              </span>
              <span className={`${n.chev} ${isOpen ? n.chevOpen : ''}`}>
                <Icon name="chevron-down" size={16} />
              </span>
            </button>
            {isOpen && (
              <div style={{ overflowX: 'auto' }}>
                <table className={n.t}>
                  <thead>
                    <tr>
                      <th>Include</th>
                      <th>Action</th>
                      <th>Type</th>
                      <th className={n.n}>Marks</th>
                      <th>When</th>
                      <th>Owner</th>
                      <th>Due</th>
                      <th>How</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ms.map((m) => {
                      const a = st.plan[m.id];
                      return (
                        <tr key={m.id} className={a.include ? '' : n.off}>
                          <td className="keep">
                            <input type="checkbox" checked={a.include} aria-label={`Include ${m.id}`} onChange={(e) => naacActions.patchAction(m.id, { include: e.target.checked })} />
                          </td>
                          <td className={n.actCol}>
                            <span className={n.cellCol}>
                              <span className="label-md">{m.action}</span>
                              <span className="body-xs text-tertiary">
                                {m.id} · {m.name}
                              </span>
                            </span>
                          </td>
                          <td>
                            <span className={`${n.tag} ${tagCls(m.kind)}`}>{m.kind === 'quantitative' ? 'Evidence' : 'Assessor judgment'}</span>
                          </td>
                          <td className={n.n}>+{m.gain}</td>
                          <td className="keep">
                            <span className={n.cycle} role="group" aria-label="Cycle">
                              {(['this', 'next'] as const).map((c2) => (
                                <button key={c2} type="button" className={`${n.cycleBtn} ${a.cycle === c2 ? n.cycleOn : ''}`} onClick={() => naacActions.patchAction(m.id, { cycle: c2 })}>
                                  {c2 === 'this' ? 'This cycle' : 'Next cycle'}
                                </button>
                              ))}
                            </span>
                          </td>
                          <td className="keep">
                            <SelectField className={n.sel} size="sm" label={`Owner for ${m.id}`} value={a.owner} onChange={(v) => naacActions.patchAction(m.id, { owner: v })} options={ownerOptions} />
                          </td>
                          <td className="keep">
                            <DateField label={`Due date for ${m.id}`} value={a.due} onChange={(due) => naacActions.patchAction(m.id, { due })} />
                          </td>
                          <td className="keep">
                            <Link to={`?tab=naac&metric=${m.id}`} replace className={`body-sm ${n.link}`}>
                              {m.steps.length} steps
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        );
      })}
      <div className={n.footer}>
        <Button onClick={onBack}>Back</Button>
        <span className={n.footerR}>
          <Button variant="primary" onClick={onNext} disabled={num.picked === 0}>
            Continue to confirm
          </Button>
        </span>
      </div>
    </>
  );
}

/* ───────── step 3: confirm and assign ───────── */
function AssignStep({ dept, onBack, onDone }: { dept: boolean; onBack: () => void; onDone: () => void }) {
  const st = useNaac();
  const num = planNumbers(st, dept);
  const rows = num.metrics.filter((m) => st.plan[m.id].include);
  const fmt = (d: string) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  return (
    <>
      {st.running && (
        <div className={n.pad} style={{ paddingBottom: 0 }}>
          <div className={n.running} role="status">
            <Icon name="check" size={16} />
            <span className="label-md">This plan is running</span>
            <InfoTip label="About the running plan">Each owner now sees their action. Progress they report lands on the metric pages for you to accept.</InfoTip>
          </div>
        </div>
      )}
      <div style={{ overflowX: 'auto' }}>
        <table className={n.t}>
          <thead>
            <tr>
              <th>Criterion</th>
              <th>Action</th>
              <th>Owner</th>
              <th>Due date</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((m) => {
              const a = st.plan[m.id];
              const suggested = a.owner === m.owner;
              return (
                <tr key={m.id}>
                  <td className={n.critCol}>
                    <span className={n.cellCol}>
                      <span className="label-md">{NAAC_CRITERIA.find((c) => c.n === m.criterion)!.name}</span>
                      <span className="body-xs text-tertiary">Criterion {m.criterion}</span>
                    </span>
                  </td>
                  <td className={n.assignAct}>
                    <span className={n.cellCol}>
                      <Link to={`?tab=naac&metric=${m.id}`} replace className={`label-md ${n.link}`}>
                        {m.action}
                      </Link>
                      <span className="body-xs text-tertiary">
                        {m.id} · {a.cycle === 'this' ? 'This cycle' : 'Next cycle'}
                      </span>
                    </span>
                  </td>
                  <td>
                    <span className={n.cellCol}>
                      <SelectField className={n.sel} size="sm" label={`Owner for ${m.id}`} value={a.owner} onChange={(v) => naacActions.patchAction(m.id, { owner: v })} options={ownerOptions} />
                      {suggested && (
                        <span className={`body-xs ${n.suggest}`}>
                          <Icon name="sparkles" size={12} /> KAI suggestion
                        </span>
                      )}
                    </span>
                  </td>
                  <td>
                    <DateField label={`Due date for ${m.id}`} value={a.due} onChange={(due) => naacActions.patchAction(m.id, { due })} />
                    <span className="visually-hidden">{fmt(a.due)}</span>
                  </td>
                  <td className={n.nw}>{st.running ? <Badge tone="success">Assigned</Badge> : <Badge>Not started</Badge>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className={n.footer}>
        <Button onClick={onBack}>Back</Button>
        <span className={n.footerR}>
          {!st.running && (
            <Button
              variant="primary"
              onClick={() => {
                naacActions.start();
                onDone();
              }}
              disabled={rows.length === 0}
            >
              Confirm & start
            </Button>
          )}
        </span>
      </div>
    </>
  );
}
