import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { BackLink, EmptyState, KaiWorking, PageHeader, Toast } from '@/components/controls';
import { Badge, IconButton } from '@/components/primitives';
import tb from '@/components/table.module.css';
import { KpiCards } from '@/components/KpiCards';
import { useAdminRole, ADMIN_ROLES } from '@/screens/admin/adminRole';
import { chainOf, decisionOf, DEPARTMENTS, dueLabel, holderIsMe, levelOf, personName, shortName, useAssignments, type Assignment } from '@/screens/admin/assign/assignStore';
import { approveDraft, assignDraft, draftFor, dueOf, isRetention, predicted, sendDraftUp, setRows, statusOf, totalCost, usePlans, type PlanRow } from './planStore';
import s from './retention.module.css';

/** Who an action can go to: Deans, HODs, Finance, Exams, Admissions and the new roles */
const OWNERS = [
  ...['dean', 'dept', 'finance', 'exams', 'admissions', 'placement', 'research'].map((k) => ({ key: k, label: personName(k) })),
  { key: 'ext:onl', label: personName('ext:onl') },
  ...DEPARTMENTS.filter((d) => !['dept:cse', 'dept:aiml', 'dept:bca'].includes(d.key)).map((d) => ({ key: d.key, label: personName(d.key) })),
];
const STEPS = ['KAI drafts the plan', 'You approve', 'Assign actions'];
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);

/**
 * Plan with KAI (VC, overall flow): KAI builds the plan by school for an objective the Chairman sent: actions, owners,
 * cost, predicted impact and milestones. The VC edits it, approves within her limit or sends it up, then assigns each
 * action (owner, due date, outcome metric). Works for any objective, retention included.
 */
export function PlanWithKai() {
  const { id = '' } = useParams();
  const st = useAssignments();
  const ps = usePlans();
  const role = useAdminRole();
  const a = st[id];
  const [ready, setReady] = useState(!!(a && ps[a.id]));
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (ready) return;
    const t = setTimeout(() => setReady(true), 900);
    return () => clearTimeout(t);
  }, [ready]);
  const draft = a ? draftFor(a, ps) : undefined;
  const [dues, setDues] = useState<Record<string, number>>({});
  const [owners, setOwners] = useState<Record<string, string>>({});
  const [showPlan, setShowPlan] = useState(false);
  const rows = useMemo(() => draft?.rows ?? [], [draft]);

  if (!a || a.kind !== 'objective')
    return (
      <div className={s.page}>
        <BackLink to="/admin/assigned">Tasks</BackLink>
        <EmptyState icon="target" title="No objective here" body="Plan with KAI opens from an objective in Tasks → With me." />
      </div>
    );
  const status = statusOf(a, st, ps);
  const mine = holderIsMe(a.holder, role.key);
  const limit = role.approveLimitLakh;
  const total = totalCost(rows);
  const over = total > limit;
  const up = ADMIN_ROLES.find((r) => r.name === role.approvesFor?.split(',')[0])?.key ?? 'super';
  const dec = decisionOf(`plan-${a.id}`, st);
  const editable = mine && (status === 'draft' || status === 'returned');
  const step = status === 'assigned' ? 3 : status === 'approved' ? 2 : 1;
  const unit = a.metric?.unit ?? '';
  const p = predicted(a, rows);
  const upd = (rid: string, patch: Partial<PlanRow>) => setRows(a, rows.map((r) => (r.id === rid ? { ...r, ...patch } : r)));
  const remove = (rid: string) => setRows(a, rows.filter((r) => r.id !== rid));
  const ownerOf = (r: PlanRow) => owners[r.id] ?? r.owner;
  const dueFor = (r: PlanRow) => dues[r.id] ?? dueOf(r);
  // Once approved, the assign table below carries the rows: the approved plan folds away
  const folded = step === 2 && mine;

  return (
    <div className={s.page}>
      <BackLink to={`/admin/assigned/${a.id}`}>{a.title}</BackLink>
      <PageHeader
        overline={`${[...chainOf(a, st), levelOf(a.holder)].join(' → ')} · Objective`}
        title="Plan with KAI"
        subtitle={a.title}
        kaiLine={false}
        actions={<Badge tone={status === 'assigned' ? 'success' : status === 'sent' ? 'warning' : status === 'returned' ? 'danger' : 'info'}>{{ draft: 'Draft for your review', approved: 'Approved', sent: `Sent to ${levelOf(up)}`, returned: 'Sent back', assigned: 'Assigned' }[status]}</Badge>}
      />
      <ol className={s.steps} aria-label="Steps">
        {STEPS.map((x, i) => (
          <li key={x} data-on={i + 1 === step || undefined} data-done={i + 1 < step || undefined} className="label-sm">
            {i + 1 < step ? '✓' : i + 1} {x}
          </li>
        ))}
      </ol>

      {!ready ? (
        <section className={s.card}>
          <KaiWorking title="KAI is building the plan by school" steps={['Reading the objective and its measure', isRetention(a) ? 'Scoring every student for risk and grouping by school' : 'Reading each school’s performance', 'Costing the actions', 'Predicting the impact and setting milestones']} current={2} />
        </section>
      ) : (
        <>
          <KpiCards
            label="The plan in figures"
            className={s.kpis3}
            items={[
              ...(a.metric ? [{ label: a.metric.label, icon: 'target' as const, value: `${a.metric.current}${unit} → ${a.metric.target}${unit}`, meta: `KAI predicts ${p}${unit} if every action delivers` }] : []),
              { label: 'Cost', icon: 'wallet', value: `₹${total} lakh`, meta: over ? `Above your ₹${limit} lakh limit: goes to ${shortName(up)}` : `Within your ₹${limit === Infinity ? '—' : limit} lakh limit`, metaTone: over ? 'danger' : undefined },
              { label: 'Actions', icon: 'task', value: String(rows.length), meta: `${new Set(rows.map((r) => r.school)).size} schools and offices` },
            ]}
          />

          {step < 3 && (
            <section className={`${s.card} ${s.flush}`} aria-label="The plan by school">
              <div className={s.head}>
                <h2 className="heading-sm">The plan by school</h2>
                <span className="body-xs text-tertiary">{editable ? 'Edit any cell; KAI recalculates.' : 'Approved as shown.'}</span>
                {folded && (
                  <>
                    <span className={s.grow} />
                    <Button size="sm" variant="secondary" icon={showPlan ? 'chevron-up' : 'chevron-down'} onClick={() => setShowPlan(!showPlan)}>
                      {showPlan ? 'Hide' : 'Show'} cost, impact and milestones
                    </Button>
                  </>
                )}
              </div>
              {(!folded || showPlan) && (
              <div className={s.tableWrap}>
                <table className={`${tb.table} ${tb.dense}`}>
                  <thead>
                    <tr>
                      <th>School or office</th>
                      <th>Action</th>
                      <th>Owner</th>
                      <th className={s.num}>Cost (₹ lakh)</th>
                      <th className={s.num}>Impact ({unit === '%' ? 'pts' : unit || 'units'})</th>
                      <th>Milestones</th>
                      {editable && <th aria-label="Remove" />}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.id}>
                        <td className="label-sm">
                          {r.school}
                          {r.lead && (
                            <>
                              {' '}
                              <Badge tone="info">Leads</Badge>
                            </>
                          )}
                        </td>
                        <td className={s.wide}>{editable ? <textarea className={s.cellInput} rows={2} aria-label={`Action for ${r.school}`} value={r.action} onChange={(e) => upd(r.id, { action: e.target.value })} /> : <span className="body-sm">{r.action}</span>}</td>
                        <td className="body-sm">{shortName(r.owner)}</td>
                        <td className={s.num}>{editable ? <input className={`${s.cellInput} ${s.short}`} type="number" step="0.1" min="0" aria-label={`Cost for ${r.school}`} defaultValue={r.cost} onChange={(e) => e.target.value !== '' && !isNaN(+e.target.value) && upd(r.id, { cost: +e.target.value })} /> : r.cost}</td>
                        <td className={s.num}>{editable ? <input className={`${s.cellInput} ${s.short}`} type="number" step="0.1" aria-label={`Impact for ${r.school}`} defaultValue={r.impact} onChange={(e) => e.target.value !== '' && !isNaN(+e.target.value) && upd(r.id, { impact: +e.target.value })} /> : `+${r.impact}`}</td>
                        <td className="body-xs text-secondary">
                          <span className={s.clamp} style={{ WebkitLineClamp: 2, maxWidth: 240 }} title={r.milestones}>
                            {r.milestones}
                          </span>
                        </td>
                        {editable && (
                          <td>
                            {!r.lead && (
                              <IconButton icon="delete" iconSize={16} aria-label={`Remove ${r.school}`} onClick={() => remove(r.id)} />
                            )}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              )}
              {mine && status === 'returned' && dec?.steps[dec.steps.length - 1]?.note && <p className="body-sm text-danger" style={{ padding: '0 var(--space-16)' }}>Sent back by {levelOf(up)}: “{dec.steps[dec.steps.length - 1].note}”. Edit the plan and send it again.</p>}
              {mine && editable && (
                <div className={s.foot}>
                  <span className="body-xs text-secondary">{over ? `Above your ₹${limit} lakh limit.` : 'Next: assign each action.'}</span>
                  {over ? (
                    <Button
                      variant="primary"
                      icon="send"
                      onClick={() => {
                        sendDraftUp(a, role.key, up, limit);
                        setToast(`Sent to ${shortName(up)} for approval. It is in his Decisions and on his Home; you assign the actions once he approves.`);
                      }}
                    >
                      Send to {levelOf(up)} for approval
                    </Button>
                  ) : (
                    <Button variant="primary" icon="check" onClick={() => approveDraft(a, role.key)}>
                      Approve plan · ₹{total} lakh
                    </Button>
                  )}
                </div>
              )}
              {status === 'sent' && <p className={`body-sm text-secondary ${s.foot}`}>Sent to {shortName(up)} · waiting for his decision</p>}
              {!mine && status !== 'assigned' && <p className={`body-sm text-secondary ${s.foot}`}>With {shortName(a.holder)}.</p>}
            </section>
          )}

          {step === 2 && mine && (
            <section className={`${s.card} ${s.flush}`} aria-label="Assign actions">
              <div className={s.head}>
                <h2 className="heading-sm">Assign actions</h2>
                <span className="body-xs text-tertiary">{dec?.decision === 'approved' ? `Approved by ${shortName(dec.steps[dec.steps.length - 1].by)} · ` : ''}each becomes a task with an owner, due date and metric</span>
              </div>
              <div className={s.tableWrap}>
                <table className={`${tb.table} ${tb.dense}`}>
                  <thead>
                    <tr>
                      <th>Action</th>
                      <th>Owner</th>
                      <th>Due</th>
                      <th>Outcome metric</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.id}>
                        <td className="body-sm">
                          <span className="label-sm">{r.school}</span>
                          <span className={`body-xs text-secondary ${s.clamp}`} title={r.action}>
                            {r.action}
                          </span>
                        </td>
                        <td>
                          <select className={s.cellInput} aria-label={`Owner for ${r.school}`} value={ownerOf(r)} onChange={(e) => setOwners({ ...owners, [r.id]: e.target.value })}>
                            {[...OWNERS.filter((o) => o.key === r.owner), ...OWNERS.filter((o) => o.key !== r.owner)].map((o) => (
                              <option key={o.key} value={o.key}>
                                {o.label}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <input className={s.cellInput} type="date" aria-label={`Due date for ${r.school}`} value={iso(dueFor(r))} onChange={(e) => e.target.value && setDues({ ...dues, [r.id]: new Date(e.target.value + 'T17:00').getTime() })} />
                        </td>
                        <td className="body-xs">{r.lead ? `${a.metric?.label ?? 'Progress'} ${a.metric?.current ?? 0}${unit} → ${a.metric?.target ?? 100}${unit}` : isRetention(a) ? 'Cohort recovered 0 → 100%' : `Contribution +${r.impact}${unit} to ${a.metric?.label ?? 'the objective'}`}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className={s.foot}>
                <span className="body-xs text-secondary">{isRetention(a) ? 'The lead row gets the plan; the others an action under it.' : 'The lead row gets the plan; every row gets an action that reports its contribution.'}</span>
                <Button
                  variant="primary"
                  icon="users"
                  onClick={() => {
                    const ids = assignDraft(
                      a,
                      role.key,
                      rows.map((r) => ({ ...r, owner: ownerOf(r), due: dueFor(r) })),
                    );
                    setToast(`Assigned ${ids.length} items. They are in each owner’s Tasks and on their Home.`);
                  }}
                >
                  Assign {rows.length} actions
                </Button>
              </div>
            </section>
          )}

          {step === 3 && (
            <section className={`${s.card} ${s.flush}`} aria-label="Assigned">
              <div className={s.head}>
                <h2 className="heading-sm">Assigned</h2>
                <span className="body-xs text-tertiary">Progress rolls up to your objective and the Chairman’s cockpit</span>
                <span className={s.grow} />
                {isRetention(a) && (
                  <Button size="sm" variant="primary" to="/admin/retention?tab=goal" icon="arrow-right">
                    Open goal progress
                  </Button>
                )}
              </div>
              <div className={s.tableWrap}>
                <table className={`${tb.table} ${tb.dense}`}>
                  <thead>
                    <tr>
                      <th>Item</th>
                      <th>Owner</th>
                      <th>Due</th>
                      <th>Outcome</th>
                      <th>Kind</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(draft?.assigned ?? []).map((x) => st[x]).filter(Boolean).map((x: Assignment) => (
                      <tr key={x.id}>
                        <td>
                          <Link to={`/admin/assigned/${x.id}`} className={`label-sm ${s.clamp}`} title={x.title}>
                            {x.title}
                          </Link>
                        </td>
                        <td className="body-xs">{shortName(x.holder)}</td>
                        <td className={`body-xs ${s.nowrap}`}>{dueLabel(x.due)}</td>
                        <td className={`body-xs ${s.nowrap}`}>{x.metric ? `${x.metric.label}: ${x.metric.current}${x.metric.unit ?? ''} of ${x.metric.target}${x.metric.unit ?? ''}` : '—'}</td>
                        <td>
                          <Badge tone={x.status === 'done' ? 'success' : 'info'}>{x.kind === 'plan' ? 'Plan' : 'Action'}</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}
      {toast && <Toast message={toast} tone="success" onClose={() => setToast(null)} />}
    </div>
  );
}
