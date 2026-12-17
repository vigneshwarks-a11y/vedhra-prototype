import { Fragment, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { InfoTip } from '@/components/InfoTip';
import { KpiCards } from '@/components/KpiCards';
import { Card, CardHeader } from '@/components/composites';
import { BackLink, PageHeader, SegmentedControl } from '@/components/controls';
import { Avatar, Badge, Progress } from '@/components/primitives';
import { ACTIONS, BREAKDOWNS, FIELDS, PARAM_FULL, PLAN_TODAY, fieldById, fmtField, personName, PEOPLE, type ActState, type DataField, type PlanAction } from '@/data/admin/rankingsPlan.sample';
import type { AdminRole } from '@/screens/admin/adminRole';
import type { NirfPlan } from './nirfPlanState';
import { fmtDate, fmtMoney } from './NirfGoalFlow';
import s from './nirf.module.css';

type Param = DataField['param'];
const initials = (id: string) =>
  personName(id)
    .replace(/^(Dr\.|Prof\.|Mr\.|Ms\.)\s*/, '')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2);
const isOverdue = (a: ActState) => a.status !== 'done' && a.due < PLAN_TODAY;
const needsReview = (a: ActState) => !!a.update?.pending;

function ActStatus({ a }: { a: ActState }) {
  if (a.status === 'blocked') return <Badge tone="danger">Blocked</Badge>;
  if (isOverdue(a)) return <Badge tone="danger">Overdue</Badge>;
  if (needsReview(a)) return <Badge tone="info">Update to review</Badge>;
  if (a.status === 'done') return <Badge tone="success">Done</Badge>;
  if (a.status === 'todo') return <Badge>Not started</Badge>;
  return <Badge tone="success">On track</Badge>;
}

export function NirfDataTab({ role, plan, notify }: { role: AdminRole; plan: NirfPlan; notify: (m: string) => void }) {
  const [sp, setSp] = useSearchParams();
  const fieldId = sp.get('field');
  const field = fieldId ? fieldById(fieldId) : undefined;
  const dept = role.id === 'dept';
  const param = (['TLR', 'RP', 'GO', 'OI'].includes(sp.get('param') ?? '') ? sp.get('param') : 'TLR') as Param;
  const planned = Object.entries(plan.acts);
  const stats = {
    inPlan: planned.length,
    review: planned.filter(([, a]) => needsReview(a)).length,
    overdue: planned.filter(([, a]) => isOverdue(a)).length,
    blocked: planned.filter(([, a]) => a.status === 'blocked').length,
  };

  if (field) return <FieldPage field={field} plan={plan} dept={dept} notify={notify} back={`/admin/rankings?tab=data&param=${field.param}`} />;

  const rows = FIELDS.filter((f) => f.param === param);
  return (
    <div className={s.stack}>
      <KpiCards
        className={s.kpi4}
        label="Actions in the plan"
        items={[
          { label: 'Actions in plan', icon: 'task', value: String(stats.inPlan), meta: plan.approved ? 'Goal approved' : 'No approved goal yet' },
          { label: 'Updates to review', icon: 'message', value: String(stats.review), tone: stats.review ? 'warning' : undefined, meta: stats.review ? 'Owners are waiting' : 'All reviewed' },
          { label: 'Overdue', icon: 'clock', value: String(stats.overdue), tone: stats.overdue ? 'danger' : undefined, meta: stats.overdue ? 'Past the due date' : 'None' },
          { label: 'Blocked', icon: 'alert', value: String(stats.blocked), tone: stats.blocked ? 'warning' : undefined, meta: stats.blocked ? 'Needs a decision' : 'None' },
        ]}
      />
      <div className={s.pills}>
        <SegmentedControl<Param>
          label="NIRF parameter"
          value={param}
          onChange={(v) => setSp({ tab: 'data', param: v }, { replace: true })}
          items={(['TLR', 'RP', 'GO', 'OI'] as Param[]).map((p) => ({ id: p, label: p }))}
        />
        <span className="body-sm text-secondary">{PARAM_FULL[param]}</span>
        {dept && <Badge>{role.scopeShort} figures</Badge>}
      </div>
      <Card aria-label="NIRF data fields" className="">
        <CardHeader
          title={
            <>
              NIRF data fields <InfoTip label="About these fields">Each row is a figure NIRF asks for. Last submitted is what NIRF 2025 saw. Current comes from the college records today.</InfoTip>
            </>
          }
        />
        <div className={s.cardBody}>
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead>
                <tr>
                  <th>Field</th>
                  <th className={s.num}>Current</th>
                  <th className={s.num}>Last submitted</th>
                  <th>Responsible</th>
                  <th>Target and plan</th>
                  <th className={s.num}>Evidence</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((f) => {
                  const mine = ACTIONS.filter((a) => a.field === f.id && plan.acts[a.id]);
                  const bad = mine.filter((a) => isOverdue(plan.acts[a.id]) || plan.acts[a.id].status === 'blocked').length;
                  const prog = f.target === f.last ? 100 : Math.max(0, Math.min(100, ((f.now - f.last) / (f.target - f.last)) * 100));
                  return (
                    <tr key={f.id}>
                      <td>
                        <span className={s.nameCell}>
                          <Link to={`/admin/rankings?tab=data&field=${f.id}`} className={`label-md ${s.link}`}>
                            {f.name}
                          </Link>
                          <span className="body-xs text-tertiary">{f.nirf}</span>
                        </span>
                      </td>
                      <td className={s.num}>{fmtField(f, f.now, dept)}</td>
                      <td className={`${s.num} text-secondary`}>{fmtField(f, f.last, dept)}</td>
                      <td>{personName(f.owner)}</td>
                      <td>
                        <span className={s.planCell}>
                          <span className={s.planBar}>
                            <Progress value={prog} tone={prog >= 100 ? 'success' : 'neutral'} label={`${f.name} progress to target`} />
                            <span className="body-sm" style={{ whiteSpace: 'nowrap' }}>
                              {fmtField(f, f.target, dept)}
                            </span>
                          </span>
                          <span className={`body-xs ${bad ? s.bad : 'text-tertiary'}`}>{mine.length ? `${mine.length} in plan${bad ? ` · ${bad} need attention` : ''}` : 'No action in plan'}</span>
                        </span>
                      </td>
                      <td className={s.num}>
                        <span className={s.rowActs}>
                          <Link to={`/admin/rankings?tab=data&field=${f.id}`} className={s.iconBtn} aria-label={`Open ${f.name} and its evidence`} title="Open evidence">
                            <Icon name="eye" size={16} />
                          </Link>
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </Card>
    </div>
  );
}

function FieldPage({ field: f, plan, dept, notify, back }: { field: DataField; plan: NirfPlan; dept: boolean; notify: (m: string) => void; back: string }) {
  const [open, setOpen] = useState<string | null>(() => ACTIONS.find((a) => a.field === f.id && plan.acts[a.id]?.update?.pending)?.id ?? null);
  const acts = ACTIONS.filter((a) => a.field === f.id);
  const goalActs = acts.filter((a) => plan.approved && plan.included[a.id]);
  const goalGain = goalActs.reduce((t, a) => t + a.gain, 0);
  const bd = BREAKDOWNS[f.id];
  const bdRows = bd ? (dept ? bd.rows.filter((r) => r[0] === 'CSE') : bd.rows) : [];
  const sum = (i: number) => bdRows.reduce((t, r) => t + (typeof r[i] === 'number' ? (r[i] as number) : 0), 0);

  return (
    <div className={s.stack}>
      <BackLink to={back}>Back to data fields</BackLink>
      <PageHeader title={f.name} subtitle={`NIRF field: ${f.nirf} · ${PARAM_FULL[f.param]}`} kaiLine={false} />
      <div className={s.kpis}>
        {[
          ['Last submitted · NIRF 2025', fmtField(f, f.last, dept)],
          ['Current · college records', fmtField(f, f.now, dept)],
          ['Target', fmtField(f, f.target, dept)],
        ].map(([l, v]) => (
          <div key={l} className={`${s.strip}`} style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 8 }}>
            <span className="label-sm text-secondary">{l}</span>
            <span className="numeric-lg">{v}</span>
          </div>
        ))}
        <div className={s.strip} style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 8 }}>
          <span className="label-sm text-secondary">Responsible</span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Avatar initials={initials(f.owner)} />
            <span className={s.nameCell}>
              <span className="label-md">{personName(f.owner)}</span>
              <span className="body-xs text-tertiary">{PEOPLE.find((p) => p.id === f.owner)?.role}</span>
            </span>
          </span>
        </div>
      </div>

      {goalActs.length ? (
        <div className={s.strip}>
          <span className={`${s.tile} ${s.tileOk}`}>
            <Icon name="target" size={16} />
          </span>
          <span className="body-sm">
            <span className="label-md">Part of the goal {plan.goal!.label}</span> · adds +{goalGain.toFixed(1)} of the score needed · {goalActs.length} {goalActs.length === 1 ? 'action' : 'actions'}
          </span>
        </div>
      ) : (
        <div className={s.strip}>
          <span className={s.tile}>
            <Icon name="target" size={16} />
          </span>
          <span className="label-md" style={{ flex: 1 }}>
            No approved goal yet
          </span>
          <Link to="/admin/rankings?tab=nirf&flow=goal" className={`label-md ${s.link}`}>
            Set up the goal
          </Link>
        </div>
      )}

      <Card aria-label="What KAI sees">
        <CardHeader title="What KAI sees" />
        <div className={s.cardBody}>
          <div className={s.seeList}>
            <div>
              <span className="label-sm text-secondary">Data</span>
              <ul style={{ marginTop: 8 }}>
                {f.sees.map((x) => (
                  <li key={x} className="body-sm">
                    <span className={s.dot} />
                    {x}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <span className="label-sm text-secondary">Root cause</span>
              <p className="body-sm" style={{ marginTop: 8 }}>
                {f.cause}
              </p>
            </div>
          </div>
        </div>
      </Card>

      <Card aria-label="KAI action plan">
        <CardHeader title="KAI action plan" />
        <div className={s.cardBody}>
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead>
                <tr>
                  <th style={{ width: 40 }} />
                  <th>Action</th>
                  <th>Expected change</th>
                  <th className={s.num}>Cost</th>
                  <th>Timeline</th>
                  <th>Owner</th>
                  <th>Progress</th>
                </tr>
              </thead>
              <tbody>
                {acts.map((a) => (
                  <ActionRow key={a.id} a={a} st={plan.acts[a.id]} open={open === a.id} toggle={() => setOpen(open === a.id ? null : a.id)} plan={plan} notify={notify} />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Card>

      {bd && (
        <Card aria-label={bd.title}>
          <CardHeader title={bd.title} />
          <div className={s.cardBody}>
            <div className={s.tableWrap}>
              <table className={s.table}>
                <thead>
                  <tr>
                    {bd.cols.map((c, i) => (
                      <th key={c} className={i ? s.num : undefined}>
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {bdRows.map((r) => (
                    <tr key={r[0]}>
                      {r.map((c, i) => (
                        <td key={i} className={i ? s.num : undefined}>
                          {typeof c === 'number' ? c.toLocaleString('en-IN') : c}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
                {bd.total && !dept && (
                  <tfoot>
                    <tr>
                      {bd.cols.map((c, i) => (
                        <td key={c} className={i ? s.num : undefined}>
                          {i === 0 ? 'Total' : typeof bdRows[0][i] === 'number' ? sum(i).toLocaleString('en-IN') : ''}
                        </td>
                      ))}
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}

function ActionRow({ a, st, open, toggle, plan, notify }: { a: PlanAction; st?: ActState; open: boolean; toggle: () => void; plan: NirfPlan; notify: (m: string) => void }) {
  const u = st?.update;
  return (
    <Fragment>
      <tr>
        <td>
          <button type="button" className={s.iconBtn} aria-expanded={open} aria-label={`${open ? 'Hide' : 'Show'} details for ${a.title}`} onClick={toggle}>
            <Icon name={open ? 'chevron-up' : 'chevron-down'} size={16} />
          </button>
        </td>
        <td>
          <span className="label-md">{a.title}</span>
        </td>
        <td>{a.change}</td>
        <td className={s.num}>{a.cost ? fmtMoney(a.cost) : 'No cost'}</td>
        <td>{st ? `Due ${fmtDate(st.due)}` : a.timeline}</td>
        <td>{personName(st?.owner ?? a.owner)}</td>
        <td>
          {st ? (
            <span className={s.planCell}>
              <span className={s.planBar}>
                <Progress value={st.progress} tone={st.status === 'blocked' || isOverdue(st) ? 'danger' : st.progress >= 100 ? 'success' : 'neutral'} label={`${a.title} progress`} />
                <span className="body-sm">{st.progress}%</span>
              </span>
              <ActStatus a={st} />
            </span>
          ) : (
            <Button
              size="sm"
              onClick={() => {
                plan.addToPlan(a.id);
                notify('Added to the plan');
              }}
            >
              Add to plan
            </Button>
          )}
        </td>
      </tr>
      {open && (
        <tr className={s.expand}>
          <td colSpan={7}>
            <div className={s.exBody}>
              <div className={s.exCol}>
                <span className="label-sm text-secondary">Why</span>
                <p className="body-sm">{a.why}</p>
                <span className="body-sm text-secondary">
                  Cost: {a.costNote}
                  {a.fee ? ` · earns ${fmtMoney(a.fee)} a year in fees` : ''}
                </span>
                <span className="body-sm text-secondary">
                  Suggested owner: {personName(a.owner)} · {a.ownerWhy}
                </span>
              </div>
              <div className={s.exCol}>
                <span className="label-sm text-secondary">Latest update from the owner</span>
                {st?.status === 'blocked' && (
                  <div className={s.upd}>
                    <span className="label-md">Blocked</span>
                    <span className="body-sm">{st.blockedWhy}</span>
                  </div>
                )}
                {u ? (
                  <div className={s.upd}>
                    <span className={s.updHead}>
                      <Avatar initials={initials(u.by)} size="sm" />
                      <span className="label-md">{personName(u.by)}</span>
                      <span className="body-xs text-tertiary">{u.at}</span>
                      {u.pending && <Badge tone="info">Waiting for review</Badge>}
                      {u.asked && <Badge tone="warning">More evidence requested</Badge>}
                    </span>
                    <span className="body-sm">{u.text}</span>
                    <span className={`body-sm ${s.file}`}>
                      <Icon name="attach" size={14} /> {u.evidence}
                    </span>
                    {u.pending && (
                      <span className={s.btns}>
                        <Button
                          size="sm"
                          onClick={() => {
                            plan.acceptUpdate(a.id);
                            notify(`Update accepted · progress now ${u.progress}%`);
                          }}
                        >
                          Accept update
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => {
                            plan.askMore(a.id);
                            notify(`Asked ${personName(u.by)} for more evidence`);
                          }}
                        >
                          Ask for more
                        </Button>
                      </span>
                    )}
                  </div>
                ) : (
                  st?.status !== 'blocked' && <span className="body-sm text-tertiary">{st ? 'No update yet' : 'Not in the plan yet'}</span>
                )}
                {st && (
                  <span className={s.btns}>
                    <Button size="sm" icon="bell" onClick={() => notify(`Reminder sent to ${personName(st.owner)}`)}>
                      Remind
                    </Button>
                  </span>
                )}
              </div>
            </div>
          </td>
        </tr>
      )}
    </Fragment>
  );
}
