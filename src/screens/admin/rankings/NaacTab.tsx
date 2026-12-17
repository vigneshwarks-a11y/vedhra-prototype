import { Fragment, useCallback, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Card, CardHeader } from '@/components/composites';
import { DotStatus, InfoTip, Toast } from '@/components/controls';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { NAAC_CRITERIA, NAAC_CURRENT, NAAC_GOALS, NAAC_STEPS, NAAC_STEP_META, PEER_WEAK, naacGrade, type Gap, type NaacGoalId, type WeakStatus } from '@/data/admin/rankings.sample';
import type { AdminRole } from '@/screens/admin/adminRole';
import { NAAC_METRICS, NAAC_PREV, NAAC_RANGE, metricById } from '@/data/admin/naacPlan.sample';
import { NaacFlow, type FlowStep } from './NaacGoal';
import { NaacMetricPage } from './NaacMetric';
import { goalLabelOf, planNumbers } from './naacCalc';
import { useNaac } from './naacStore';
import { GapBar, f2 } from './parts';
import s from './rankings.module.css';
import nc from './naac.module.css';

const total = (k: 'last' | 'today') => NAAC_CRITERIA.reduce((a, c) => a + c[k], 0);
const cgpa = (marks: number) => (marks / 1000) * 4;
const WEAK_TONE: Record<WeakStatus, { tone: 'danger' | 'warning' | 'success'; label: string }> = {
  open: { tone: 'danger', label: 'Still open' },
  partly: { tone: 'warning', label: 'Partly addressed' },
  addressed: { tone: 'success', label: 'Addressed' },
};

export function NaacTab(props: { role: AdminRole; goal: NaacGoalId; setGoal: (g: NaacGoalId) => void; gaps: Gap[] }) {
  const [params] = useSearchParams();
  const [toast, setToast] = useState<string | null>(null);
  const closeToast = useCallback(() => setToast(null), []);
  const metric = params.get('metric');
  const step = params.get('step') as FlowStep | null;
  const notify = (m: string) => setToast(m);
  return (
    <>
      {metric ? (
        <NaacMetricPage id={metric} notify={notify} />
      ) : step && ['goal', 'plan', 'assign'].includes(step) ? (
        <NaacFlow step={step} role={props.role} setGoal={props.setGoal} notify={notify} />
      ) : (
        <NaacOverview {...props} />
      )}
      {toast && <Toast message={toast} tone="success" onClose={closeToast} />}
    </>
  );
}

function NaacOverview({ role, goal, setGoal, gaps }: { role: AdminRole; goal: NaacGoalId; setGoal: (g: NaacGoalId) => void; gaps: Gap[] }) {
  const isDept = role.id === 'dept';
  const nst = useNaac();
  const [how, setHow] = useState(false);
  const [openCrit, setOpenCrit] = useState<number | null>(null);
  const todayMarks = total('today');
  const todayCgpa = cgpa(todayMarks);
  const goalCgpa = nst.goalSet ? NAAC_GOALS.find((g) => g.id === goal)!.cgpa : null;
  void setGoal;
  const num = planNumbers(nst, isDept);
  const goalMarks = goalCgpa === null ? null : (goalCgpa / 4) * 1000;
  const headroom = NAAC_CRITERIA.reduce((a, c) => a + (c.weight - c.today), 0);
  const critGoal = (c: (typeof NAAC_CRITERIA)[number]) => (goalMarks === null ? null : c.today + ((goalMarks - todayMarks) * (c.weight - c.today)) / headroom);
  const crits = NAAC_CRITERIA.filter((c) => !isDept || c.dept);
  const weak = PEER_WEAK.filter((w) => !isDept || w.dept);

  return (
    <div className={s.stack}>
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
                    <th>Last result</th>
                    <th className={s.num}>Estimate today</th>
                    <th>Goal</th>
                    <th>Cycle</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="label-md">Ken42 University</td>
                    <td>B++ · 2.84 · 2021</td>
                    <td className={s.num}>
                      {f2(todayCgpa)} · {naacGrade(todayCgpa)}
                    </td>
                    <td>{goalCgpa === null ? <Badge>Not set</Badge> : `${goalLabelOf(goal)} · ${f2(goalCgpa)}`}</td>
                    <td>
                      <DotStatus tone="info">SSR in progress</DotStatus>
                    </td>
                  </tr>
                  <tr>
                    <td className="label-md">Ken42 School of Design</td>
                    <td>A · 3.12 · 2022</td>
                    <td className={s.num}>3.18 · A</td>
                    <td>A+ · 3.26</td>
                    <td>
                      <DotStatus tone="neutral">Due 2027</DotStatus>
                    </td>
                  </tr>
                  <tr>
                    <td className="label-md">Ken42 Online</td>
                    <td className={s.muted}>Not accredited</td>
                    <td className={s.num}>—</td>
                    <td>
                      <Badge>Not set</Badge>
                    </td>
                    <td>
                      <DotStatus tone="neutral">Not started</DotStatus>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </Card>
      )}

      <div className={s.journey}>
        <div className={s.jCell}>
          <span className={`label-sm ${s.jLabel}`}>Previous grade</span>
          <span className={s.jValue}>
            <span className="numeric-lg">{NAAC_PREV.grade}</span>
            <Badge>{NAAC_PREV.year}</Badge>
          </span>
          <span className={`body-sm ${s.jMeta}`}>CGPA {f2(NAAC_PREV.cgpa)}</span>
        </div>
        <span className={s.jArrow}>
          <Icon name="arrow-right" size={20} />
        </span>
        <div className={s.jCell}>
          <span className={`label-sm ${s.jLabel}`}>
            <Icon name="sparkles" size={14} /> Estimate today
            <InfoTip label="About the estimate">KAI estimate from evidence in the portal. Not an official score.</InfoTip>
          </span>
          <span className={nc.est}>
            <span className="numeric-lg">{f2(todayCgpa)}</span>
            <Badge tone="ai">{naacGrade(todayCgpa)}</Badge>
            <span className={`body-sm ${nc.range}`}>
              likely {f2(todayCgpa - NAAC_RANGE)} to {f2(todayCgpa + NAAC_RANGE)}
            </span>
          </span>
          <span className={`body-sm ${s.jMeta}`}>{Math.round(todayMarks)} of 1,000</span>
          <button type="button" className={nc.linkBtn} aria-expanded={how} onClick={() => setHow((v) => !v)}>
            How is this estimated? <Icon name={how ? 'chevron-up' : 'chevron-down'} size={16} />
          </button>
        </div>
        <span className={s.jArrow}>
          <Icon name="arrow-right" size={20} />
        </span>
        <div className={`${s.jCell} ${s.jCellGoal}`}>
          <span className={`label-sm ${s.jLabel}`}>
            <Icon name="target" size={14} /> Goal
            {isDept && <InfoTip label="Who sets the goal">Set by the Vice-Chancellor for the university. You can see it, not change it.</InfoTip>}
          </span>
          {nst.goalSet ? (
            <>
              <span className={nc.goalRow}>
                <span className="numeric-lg">{goalLabelOf(goal)}</span>
                <Badge>CGPA {f2(goalCgpa!)}</Badge>
                {!isDept && (
                  <Button size="sm" icon="edit" aria-label="Change goal" to="?tab=naac&step=goal">
                    Change
                  </Button>
                )}
              </span>
              <span className={`body-sm ${s.jMeta}`}>
                {nst.by} · needs +{num.need} marks
              </span>
            </>
          ) : (
            <>
              <span className="label-md">No goal set</span>
              <span className={`body-sm ${s.jMeta}`}>A needs 3.01, A+ needs 3.26</span>
            </>
          )}
        </div>
      </div>

      <p className={`body-sm ${s.note}`}>
        <Icon name="file" size={14} /> Revised Accreditation Framework (RAF)
        <InfoTip label="About the framework">NAAC announced Binary accreditation in February 2025. Confirm with NAAC which cycle you fall under; the weights below follow the RAF.</InfoTip>
      </p>

      {how && (
        <Card aria-label="How the estimate is made">
          <CardHeader title="How is this estimated?" />
          <div className={s.cardBody}>
            <div className={s.tableWrap}>
              <table className={s.table}>
                <thead>
                  <tr>
                    <th>Criterion</th>
                    <th className={s.num}>Weight (of 1,000)</th>
                    <th className={s.num}>Score now</th>
                    <th className={s.num}>CGPA contribution</th>
                  </tr>
                </thead>
                <tbody>
                  {NAAC_CRITERIA.map((c) => (
                    <tr key={c.n}>
                      <td className="label-md">
                        {c.n} · {c.name}
                      </td>
                      <td className={s.num}>{c.weight}</td>
                      <td className={s.num}>{c.today}</td>
                      <td className={s.num}>{f2(cgpa(c.today))}</td>
                    </tr>
                  ))}
                  <tr>
                    <td className="label-md">Total</td>
                    <td className={s.num}>1,000</td>
                    <td className={s.num}>{Math.round(todayMarks)}</td>
                    <td className={s.num}>{f2(todayCgpa)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className={`body-sm ${nc.howNote}`}>
              <Icon name="info" size={16} /> Only approved answers with accepted evidence count. Quantitative metrics are scored on numbers, qualitative ones on what the assessor can verify. Range is plus or minus{' '}
              {NAAC_RANGE}.
            </p>
          </div>
        </Card>
      )}

      <Card aria-label="Goal plan">
        <CardHeader title="Goal plan" />
        {!nst.goalSet ? (
          <div className={nc.empty}>
            <span className={`${nc.tile} ${nc.tileAi}`}>
              <Icon name="target" size={16} />
            </span>
            <h3 className={`heading-sm ${nc.emptyTitle}`}>No goal set for this cycle yet</h3>
            {isDept ? (
              <span className="body-sm text-secondary">The Vice-Chancellor has not set one.</span>
            ) : (
              <Button variant="primary" to="?tab=naac&step=goal">
                Set up the goal
              </Button>
            )}
          </div>
        ) : (
          <div className={nc.pad} style={{ paddingBottom: 0 }}>
            {nst.running ? (
              <div className={nc.running} role="status">
                <Icon name="check" size={16} />
                <span className="label-md">This plan is running</span>
                <span className="body-sm">
                  {num.picked} actions · reaches {f2(cgpa(num.landed))} · {naacGrade(cgpa(num.landed))}
                </span>
                <span style={{ marginLeft: 'auto' }}>
                  <Link to="?tab=naac&step=assign" replace className={`label-md ${nc.link}`}>
                    View assignments
                  </Link>
                </span>
              </div>
            ) : (
              <div className={nc.goalStrip}>
                <span className="label-md">
                  Goal {goalLabelOf(goal)} · {nst.by}
                </span>
                <span className="grow" />
                <Button variant="primary" to="?tab=naac&step=plan">
                  Review the plan
                </Button>
              </div>
            )}
          </div>
        )}
        {nst.goalSet && <div style={{ height: 'var(--space-16)' }} />}
      </Card>

      <Card aria-label="Criteria">
        <CardHeader title={isDept ? 'Criteria your school feeds' : 'Criteria'} />
        <div className={s.cardBody}>
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead>
                <tr>
                  <th>Criterion</th>
                  <th className={s.num}>Weight (of 1,000)</th>
                  <th className={s.num}>Last cycle</th>
                  <th className={s.num}>Today</th>
                  <th>Gap to goal</th>
                  <th className={s.num}>Evidence gaps</th>
                  <th aria-label="Row actions" />
                </tr>
              </thead>
              <tbody>
                {crits.map((c) => {
                  const n = gaps.filter((g) => g.criterion === c.n && g.status !== 'done' && (!isDept || g.dept)).length;
                  const ms = NAAC_METRICS.filter((m) => m.criterion === c.n);
                  const isOpen = openCrit === c.n;
                  return (
                    <Fragment key={c.n}>
                      <tr>
                        <td>
                          <span className={s.nameCell}>
                            <span className="label-md">{c.name}</span>
                            <span className="body-xs text-tertiary">Criterion {c.n}</span>
                          </span>
                        </td>
                        <td className={s.num}>{c.weight}</td>
                        <td className={s.num}>{c.last}</td>
                        <td className={s.num}>{c.today}</td>
                        <td>
                          <GapBar today={c.today} goal={critGoal(c)} digits={0} label={`Criterion ${c.n} gap to goal`} className={s.gapCell} numClass={s.gapNum} />
                        </td>
                        <td className={s.num}>{n ? <Badge tone="warning">{n}</Badge> : <span className="text-tertiary">0</span>}</td>
                        <td>
                          {ms.length > 0 && (
                            <span className={nc.acts}>
                              <button type="button" className={nc.iconBtn} aria-label={`${isOpen ? 'Hide' : 'Show'} metrics for criterion ${c.n}`} aria-expanded={isOpen} onClick={() => setOpenCrit(isOpen ? null : c.n)}>
                                <Icon name="eye" size={16} />
                              </button>
                            </span>
                          )}
                        </td>
                      </tr>
                      {isOpen &&
                        ms.map((m) => (
                          <tr key={m.id} className={nc.expand}>
                            <td colSpan={2}>
                              <Link to={`?tab=naac&metric=${m.id}`} replace className={`label-md ${nc.link}`}>
                                {m.id} · {m.name}
                              </Link>
                            </td>
                            <td className={s.num} colSpan={2}>
                              {m.current}
                            </td>
                            <td colSpan={3}>
                              <span className="body-sm text-secondary">
                                {m.steps.length} KAI steps · +{m.gain} marks
                              </span>
                            </td>
                          </tr>
                        ))}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </Card>

      <Card aria-label="2021 peer team weak areas">
        <CardHeader
          title={
            <>
              2021 peer team weak areas <InfoTip label="About weak areas">Points the 2021 peer team flagged. The next team will look for what changed.</InfoTip>
            </>
          }
        />
        <div className={s.cardBody}>
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead>
                <tr>
                  <th>Weak area</th>
                  <th>Metrics</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {weak.map((w) => (
                  <tr key={w.area}>
                    <td className="label-md">{w.area}</td>
                    <td className="text-secondary">
                      {w.metrics.split(', ').map((id, i) => (
                        <Fragment key={id}>
                          {i > 0 && ', '}
                          {metricById(id) ? (
                            <Link to={`?tab=naac&metric=${id}`} replace className={nc.link}>
                              {id}
                            </Link>
                          ) : (
                            id
                          )}
                        </Fragment>
                      ))}
                    </td>
                    <td>
                      <Badge tone={WEAK_TONE[w.status].tone}>{WEAK_TONE[w.status].label}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Card>

      <Card aria-label="Milestones">
        <CardHeader title="Milestones" />
        <div className={s.cardBody}>
          <div className={s.milestones}>
            {NAAC_STEPS.map((st, i) => (
              <div key={st} className={s.ms}>
                <div className={s.msTop}>
                  <span className={`${s.msDot} ${i < NAAC_CURRENT ? s.msDotDone : i === NAAC_CURRENT ? s.msDotNow : ''}`}>
                    {i < NAAC_CURRENT ? <Icon name="check" size={14} /> : <span className="label-sm">{i + 1}</span>}
                  </span>
                  {i < NAAC_STEPS.length - 1 && <span className={`${s.msLine} ${i < NAAC_CURRENT ? s.msLineDone : ''}`} />}
                </div>
                <span className="label-md">{st}</span>
                <span className="body-xs text-tertiary">
                  {i === NAAC_CURRENT ? 'In progress · ' : ''}
                  {NAAC_STEP_META[i]}
                </span>
              </div>
            ))}
          </div>
        </div>
      </Card>
    </div>
  );
}
