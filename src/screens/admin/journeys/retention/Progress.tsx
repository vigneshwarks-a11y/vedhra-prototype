import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/Button';
import { EmptyState, Tabs, Toast } from '@/components/controls';
import { KpiCards, type Kpi } from '@/components/KpiCards';
import { Badge, Progress, type BadgeTone } from '@/components/primitives';
import tb from '@/components/table.module.css';
import { useAdminRole } from '@/screens/admin/adminRole';
import { assign, childrenOf, dueLabel, metricProgress, setProgress, shortName, taskCompletion, timeAgoShort, useAssignments, type Assignment } from '@/screens/admin/assign/assignStore';
import { COHORT, MENTOR, RETENTION_NOW, RETENTION_TARGET, effectivenessByCause, hodAction, menteeTask, outcomeOf, recordWeek, retentionActions, syncRetention, retentionObjective, retentionPlan, useJourney } from '@/data/shared/retentionJourney';
import { useRiskRows } from '@/store/atRisk';
import s from './retention.module.css';

const DAY = 86400000;
const pct = (a: Assignment) => Math.round((metricProgress(a) ?? 0) * 100);
const lastProgress = (a: Assignment, by?: string) => [...a.steps].reverse().find((x) => x.what === 'Progress' && (!by || x.by === by));

/** KAI's flags on open work in the chain: overdue, or due within 2 days with no progress */
export function flagsOf(items: Assignment[], now = Date.now()) {
  return items
    .filter((a) => a.status === 'open' && a.kind !== 'approval')
    .map((a) => {
      if (a.due < now)
        return {
          a,
          tone: 'danger' as BadgeTone,
          label: `Overdue since ${dueLabel(a.due)}`,
          escalate: true,
        };
      if (a.due - now < 2 * DAY && (metricProgress(a) ?? 0) === 0)
        return {
          a,
          tone: 'warning' as BadgeTone,
          label: `Due ${dueLabel(a.due)}, no progress yet`,
          escalate: false,
        };
      return null;
    })
    .filter((x): x is NonNullable<typeof x> => !!x);
}
/** Who a holder answers to, for an escalation */
const aboveOf = (holder: string) => (holder === 'dean' || holder === 'finance' || holder.startsWith('ext:') ? 'vc' : holder === 'vc' ? 'super' : 'dean');

export function KaiFlags({ items, by }: { items: Assignment[]; by: string }) {
  const st = useAssignments();
  const [toast, setToast] = useState<string | null>(null);
  const flags = flagsOf(items);
  const followed = (a: Assignment) => childrenOf(a.id, st).some((k) => k.itemId.startsWith('follow-'));
  if (!flags.length) return <EmptyState icon="check" title="Nothing overdue" body="KAI checks every due date each morning." />;
  return (
    <>
      <div className={s.tableWrap}>
        <table className={`${tb.table} ${tb.dense}`}>
          <thead>
            <tr>
              <th>Item</th>
              <th>With</th>
              <th>KAI flag</th>
              <th aria-label="Action" />
            </tr>
          </thead>
          <tbody>
            {flags.map(({ a, label, tone, escalate }) => (
              <tr key={a.id}>
                <td>
                  <Link to={`/admin/assigned/${a.id}`} className={`label-sm ${s.clamp}`} title={a.title}>
                    {a.title}
                  </Link>
                </td>
                <td className="body-xs">{shortName(a.holder)}</td>
                <td className={s.nowrap}>
                  <Badge tone={tone}>{label}</Badge>
                </td>
                <td className={s.num}>
                  {followed(a) ? (
                    <Badge tone="info">Followed up</Badge>
                  ) : (
                    <Button
                      size="sm"
                      variant={escalate ? 'primary' : 'secondary'}
                      onClick={() => {
                        const to = escalate ? aboveOf(a.holder) : a.holder;
                        assign(
                          {
                            itemId: `follow-${a.id}`,
                            kind: 'task',
                            topic: a.topic,
                            parentId: a.id,
                            title: `${escalate ? 'Escalated' : 'Follow-up'}: ${a.title}`,
                            area: a.area,
                            happened: `KAI flagged: ${label}.`,
                            recommend: escalate ? `Get it back on track with ${shortName(a.holder)} and report here.` : 'Report progress on this action.',
                            link: `/admin/assigned/${a.id}`,
                          },
                          by,
                          to,
                        );
                        setToast(`${escalate ? 'Escalated' : 'Follow-up sent'} to ${shortName(to)}.`);
                      }}
                    >
                      {escalate ? `Escalate to ${shortName(aboveOf(a.holder))}` : 'Follow up'}
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {toast && <Toast message={toast} tone="success" onClose={() => setToast(null)} />}
    </>
  );
}

/** Each student's change since KAI flagged them, from the faculty session logs and the student's plan */
export function StudentRecovery() {
  const st = useJourney();
  const ast = useAssignments();
  const risk = useRiskRows();
  const out = outcomeOf(st);
  return (
    <div className={s.tableWrap}>
      <table className={`${tb.table} ${tb.dense}`}>
        <thead>
          <tr>
            <th>Student</th>
            <th>Mentor</th>
            <th className={s.num}>Mentoring</th>
            <th className={s.num}>Remedial</th>
            <th>Plan</th>
            <th className={s.num}>Attendance (measured)</th>
            <th>Status</th>
            <th>Intervention</th>
          </tr>
        </thead>
        <tbody>
          {out.rows.map((r) => {
            const iv = risk.find((x) => x.id === r.id);
            const ses = st.sessions[r.id] ?? [];
            const t = menteeTask(r.id, ast);
            const rec = r.resolved;
            return (
              <tr key={r.id}>
                <td>
                  <span className="label-sm">{r.name}</span>
                  <span className={`body-xs text-secondary ${s.clamp}`} title={r.reason}>
                    {r.reason}
                  </span>
                </td>
                <td className={`body-xs ${s.nowrap}`}>{t ? MENTOR : 'Not assigned'}</td>
                <td className={s.num}>{ses.filter((x) => x.kind === 'Mentoring').length}</td>
                <td className={s.num}>{ses.filter((x) => x.kind === 'Remedial').length}</td>
                <td className={`body-xs ${s.nowrap}`}>{r.planSent ? `Sent · ${r.stepsDone} of ${COHORT.find((m) => m.id === r.id)!.plan.length} steps` : 'Not sent'}</td>
                <td className={`${s.num} ${s.nowrap}`}>
                  {r.attendance}% → <b>{r.now}%</b> <span className={`body-xs ${s.predicted}`}>(predicted {r.predicted}%)</span>
                </td>
                <td>
                  <Badge tone={rec ? 'success' : r.supported ? 'info' : t ? 'warning' : 'neutral'}>{rec ? 'Resolved (measured)' : r.now > r.attendance ? 'Improving (measured)' : r.supported ? 'Supported · not yet measured' : t ? 'Waiting for a session' : 'Not assigned'}</Badge>
                </td>
                <td>{iv ? <Badge tone={iv.status === 'Resolved' ? 'success' : iv.status === 'Unassigned' ? 'neutral' : 'info'}>{iv.status}</Badge> : '—'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** Which interventions worked: remedial and mentoring attendance against recovery, by cause group */
export function Effectiveness() {
  const st = useJourney();
  const rows = effectivenessByCause(st);
  return (
    <div className={s.tableWrap}>
      <table className={`${tb.table} ${tb.dense}`}>
        <thead>
          <tr>
            <th>Cohort (cause)</th>
            <th className={s.num}>Group-wide</th>
            <th className={s.num}>Cohort shown</th>
            <th className={s.num}>Remedial attended</th>
            <th className={s.num}>Mentoring held</th>
            <th className={s.num}>Attendance change (achieved)</th>
            <th className={s.num}>Predicted</th>
            <th className={s.num}>Resolved</th>
            <th>Working?</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((g) => (
            <tr key={g.cause}>
              <td className="label-sm">{g.cause}</td>
              <td className={s.num}>{g.students}</td>
              <td className={s.num}>{g.cohort}</td>
              <td className={s.num}>{g.remedial}</td>
              <td className={s.num}>{g.mentoring}</td>
              <td className={s.num}>{g.gain > 0 ? `+${g.gain}` : g.gain} pts</td>
              <td className={`${s.num} ${s.predicted}`}>{g.predictedGain > 0 ? `+${g.predictedGain}` : g.predictedGain} pts</td>
              <td className={s.num}>
                {g.recovered} of {g.cohort}
              </td>
              <td>
                <Badge tone={g.working === 'Working' ? 'success' : g.working === 'Early signs' ? 'info' : g.working === 'Predicted only' ? 'warning' : 'neutral'}>{g.working}</Badge>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function MetricFacts({ a, report }: { a: Assignment; report?: { who: string; at: number; note?: string } }) {
  const out = outcomeOf();
  const m = a.metric!;
  const tc = taskCompletion(a.id);
  const items: Kpi[] = [
    {
      label: `${m.label} (achieved)`,
      icon: 'target',
      value: `${m.current}${m.unit ?? ''}`,
      meta: `Target ${m.target}${m.unit ?? ''} · from ${m.baseline}${m.unit ?? ''} · ${pct(a)}% of the way · KAI predicts ${out.predictedRetention}%`,
      ring: pct(a),
    },
    {
      label: 'Students resolved',
      icon: 'trend-up',
      value: `${out.resolved} of ${COHORT.length}`,
      meta: `${out.recovered} back above 75% · attendance +${out.gainSupported} pts measured`,
    },
    {
      label: 'Task completion',
      icon: 'check',
      value: `${tc.done} of ${tc.total}`,
      meta: `${out.supported} of ${COHORT.length} students supported · ${out.sessions} sessions · does not move retention`,
    },
  ];
  if (report)
    items.push({
      label: `Latest report · ${report.who}`,
      icon: 'send',
      value: timeAgoShort(report.at),
      meta: report.note,
    });
  return <KpiCards items={items} label="Retention outcome" className={items.length > 3 ? s.kpis : s.kpis3} />;
}

/**
 * Predicted (KAI's estimate from sessions and plan steps, dashed) against achieved (measured weeks, solid), with the
 * simulated weekly record that moves the achieved figures. Used by the VC, Dean, HOD and the Chairman's cockpit.
 */
export function PredictedVsAchieved({ canRecord = true }: { canRecord?: boolean }) {
  const role = useAdminRole();
  const j = useJourney();
  const [toast, setToast] = useState<string | null>(null);
  const out = outcomeOf(j);
  const span = (lo: number, hi: number, v: number) => Math.max(0, Math.min(100, ((v - lo) / (hi - lo)) * 100));
  const lines = [
    { label: 'First-year retention', lo: 93, hi: 97, base: RETENTION_NOW, achieved: out.retention, predicted: out.predictedRetention, target: RETENTION_TARGET, unit: '%' },
    { label: 'Flagged students back above 75%', lo: 0, hi: COHORT.filter((c) => c.attendance < 75).length, base: 0, achieved: out.recovered, predicted: out.predictedRecovered, target: COHORT.filter((c) => c.attendance < 75).length, unit: '' },
    { label: 'Attendance gain, supported students', lo: 0, hi: 12, base: 0, achieved: out.gainSupported, predicted: out.predictedGain, target: 5, unit: ' pts' },
  ];
  return (
    <section className={s.card} aria-label="Predicted and achieved improvement">
      <div className={s.head}>
        <span className="heading-sm">Predicted and achieved improvement</span>
        <span className={`body-xs text-tertiary ${s.grow}`}>
          {out.measuredAt ? `Achieved = measured attendance, week recorded ${timeAgoShort(out.measuredAt)} (simulated for the prototype) · ${out.weeks} ${out.weeks === 1 ? 'week' : 'weeks'} recorded` : 'Nothing measured yet: sessions and plan steps change only KAI’s prediction'}
        </span>
        {canRecord && (
          <Button
            size="sm"
            variant="secondary"
            icon="refresh"
            data-testid="record-week"
            onClick={() => {
              recordWeek(role.key);
              setToast('This week’s attendance recorded (simulated). Retention, the targets and the cockpit now show the achieved figures.');
            }}
          >
            Record this week’s outcome (simulated)
          </Button>
        )}
      </div>
      <div className={s.legend}>
        <span className="body-xs">
          <span className={s.swSolid} />
          Achieved (measured)
        </span>
        <span className="body-xs">
          <span className={s.swDashed} />
          Predicted (KAI estimate)
        </span>
        <span className="body-xs text-tertiary">| target</span>
      </div>
      <div className={s.pva}>
        {lines.map((l) => (
          <div key={l.label} className={s.pvaRow} data-testid={`pva-${l.label}`}>
            <span className="label-sm">{l.label}</span>
            <span className={s.pvaTrack} aria-hidden>
              <span className={s.pvaPredicted} style={{ width: `${span(l.lo, l.hi, l.predicted)}%` }} />
              <span className={s.pvaAchieved} style={{ width: `${span(l.lo, l.hi, l.achieved)}%` }} />
              <span className={s.pvaTarget} style={{ left: `${span(l.lo, l.hi, l.target)}%` }} />
            </span>
            <span className={`body-xs ${s.nowrap}`}>
              <b data-testid="achieved">
                {l.achieved}
                {l.unit}
              </b>{' '}
              achieved · <span className={s.predicted}>{l.predicted}{l.unit} predicted</span> · target {l.target}
              {l.unit}
            </span>
          </div>
        ))}
      </div>
      {toast && <Toast message={toast} tone="success" onClose={() => setToast(null)} />}
    </section>
  );
}

function ByDepartment({ actions }: { actions: Assignment[] }) {
  const st = useAssignments();
  if (!actions.length) return <EmptyState icon="users" title="No department actions yet" body="They appear once the plan is assigned." />;
  return (
    <div className={s.tableWrap}>
      <table className={`${tb.table} ${tb.dense}`}>
        <thead>
          <tr>
            <th>School or office</th>
            <th>Owner</th>
            <th>Outcome</th>
            <th>Due</th>
            <th>Last report</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {actions.map((a) => {
            const lp = lastProgress(a);
            const kids = childrenOf(a.id, st).filter((k) => k.metric);
            const flag = flagsOf([a])[0];
            return (
              <tr key={a.id}>
                <td>
                  <Link to={`/admin/assigned/${a.id}`} className="label-sm">
                    {String((a.data as { school?: string })?.school ?? a.title)}
                  </Link>
                  <span className={`body-xs text-secondary ${s.clamp}`} title={a.title}>
                    {a.title.split(': ').slice(1).join(': ') || a.title}
                  </span>
                </td>
                <td className="body-xs">{shortName(a.holder)}</td>
                <td style={{ minWidth: 140 }}>
                  <Progress value={pct(a)} tone={pct(a) >= 50 ? 'success' : pct(a) > 0 ? 'neutral' : 'warning'} label={`${a.title} progress`} />
                  <span className="body-xs">
                    {a.metric?.label} {a.metric?.current}
                    {a.metric?.unit}
                    {kids.length ? ` · ${kids.length} students` : ''}
                  </span>
                </td>
                <td className={`body-xs ${s.nowrap}`}>{dueLabel(a.due)}</td>
                <td className="body-xs">
                  {lp ? (
                    <span className={s.clamp} title={lp.note}>
                      {timeAgoShort(lp.at)} · {lp.note}
                    </span>
                  ) : (
                    <span className="text-tertiary">None yet</span>
                  )}
                </td>
                <td>
                  <Badge tone={a.status === 'done' ? 'success' : flag ? flag.tone : pct(a) > 0 ? 'info' : 'neutral'}>{a.status === 'done' ? 'Done' : flag ? flag.label : pct(a) > 0 ? 'Moving' : 'Started'}</Badge>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

const NoPlan = ({ role }: { role: string }) => {
  const obj = retentionObjective();
  if (!obj) return <EmptyState icon="target" title="No retention objective yet" body={`Starts when the Chairman approves retention to ${RETENTION_TARGET}% in Strategic Goals.`} />;
  return (
    <EmptyState
      icon="target"
      title="The plan is not assigned yet"
      body={`With ${shortName(obj.holder)}. Progress shows once the plan is assigned.`}
      action={
        role === 'vc' ? (
          <Button variant="ai" to={`/admin/plan/${obj.id}`}>
            Plan with KAI
          </Button>
        ) : undefined
      }
    />
  );
};

/** One card, detail behind tabs (cockpit pattern) */
function TabCard<T extends string>({ label, items, children }: { label: string; items: { id: T; label: string; count?: number }[]; children: (tab: T) => React.ReactNode }) {
  const [tab, setTab] = useState<T>(items[0].id);
  return (
    <section className={`${s.card} ${s.flush}`} aria-label={label}>
      <div className={s.tabsHead}>
        <Tabs label={label} value={tab} onChange={setTab} items={items} />
      </div>
      <div className={s.pad}>{children(tab)}</div>
    </section>
  );
}

/** Send a progress note up the chain: the note in one line, one button */
function SendUp({ to, note, sent, can, onSend, waiting }: { to: string; note: string; sent?: number; can: boolean; onSend: () => void; waiting?: string }) {
  return (
    <section className={`${s.card} ${s.flush}`} aria-label={`Send up to the ${to}`}>
      <div className={s.foot} style={{ borderTop: 0 }}>
        <span className={s.footText}>
          <span className="heading-sm">Report to the {to}</span>
          <span className={`body-xs text-secondary ${s.clamp}`} style={{ maxWidth: 'none' }} title={note}>
            {waiting ?? note}
          </span>
        </span>
        {sent && <span className="body-xs text-tertiary">Last sent {timeAgoShort(sent)}</span>}
        {can && (
          <Button variant="primary" icon="send" onClick={onSend}>
            Review and send up
          </Button>
        )}
      </div>
    </section>
  );
}

/** VC (and Chairman): outcome against the Chairman's target, by school; which actions work; KAI flags missed dates */
export function GoalProgress() {
  const role = useAdminRole();
  const st = useAssignments();
  useJourney();
  const obj = retentionObjective(st);
  const plan = retentionPlan(st);
  if (!obj || !plan) return <NoPlan role={role.key} />;
  const actions = retentionActions(st);
  const deanNote = lastProgress(plan, 'dean');
  const chain = [plan, ...actions, ...actions.flatMap((a) => childrenOf(a.id, st))];
  return (
    <div className={s.page}>
      <MetricFacts a={obj} report={deanNote ? { who: 'Dean', at: deanNote.at, note: deanNote.note } : undefined} />
      <PredictedVsAchieved />
      <TabCard
        label="Goal progress"
        items={[
          { id: 'school', label: 'By school', count: actions.length },
          { id: 'working', label: 'What is working' },
          { id: 'flags', label: 'KAI flags', count: flagsOf(chain).length },
        ]}
      >
        {(t) => (t === 'school' ? <ByDepartment actions={actions} /> : t === 'working' ? <Effectiveness /> : <KaiFlags items={chain} by={role.key} />)}
      </TabCard>
    </div>
  );
}

/** Dean: cohort recovery against target by department, rolled up automatically; reviews and sends up to the VC */
export function ProgressReport() {
  const role = useAdminRole();
  const st = useAssignments();
  useJourney();
  const [toast, setToast] = useState<string | null>(null);
  const plan = retentionPlan(st);
  if (!plan) return <NoPlan role={role.key} />;
  const actions = retentionActions(st);
  const out = outcomeOf();
  const sent = lastProgress(plan, 'dean');
  const note = `${actions.filter((a) => pct(a) > 0).length} of ${actions.length} departments moving; ${out.supported} of ${COHORT.length} Computing students supported, ${out.recovered} back above 75% (measured); retention ${plan.metric?.current}% achieved against ${RETENTION_TARGET}% (KAI predicts ${out.predictedRetention}%).`;
  return (
    <div className={s.page}>
      <MetricFacts a={plan} />
      <PredictedVsAchieved />
      <TabCard
        label="Progress report"
        items={[
          { id: 'dept', label: 'By department', count: actions.length },
          { id: 'working', label: 'What is working' },
        ]}
      >
        {(t) => (t === 'dept' ? <ByDepartment actions={actions} /> : <Effectiveness />)}
      </TabCard>
      <SendUp
        to="Vice-Chancellor"
        note={note}
        sent={sent?.at}
        can={role.key === 'dean' && plan.status === 'open'}
        onSend={() => {
          setProgress(plan.id, plan.metric!.current, 'dean', note);
          setToast('Sent to the Vice-Chancellor. It shows on his Goal progress.');
        }}
      />
      {toast && <Toast message={toast} tone="success" onClose={() => setToast(null)} />}
    </div>
  );
}

/** HOD: faculty session logs and each student's change; reviews and sends up to the Dean */
export function RecoveryProgress() {
  const role = useAdminRole();
  const st = useAssignments();
  const j = useJourney();
  const [toast, setToast] = useState<string | null>(null);
  const act = hodAction(st);
  const out = outcomeOf(j);
  const logs = Object.entries(j.sessions)
    .flatMap(([id, ses]) =>
      ses.map((x) => ({
        ...x,
        id,
        name: COHORT.find((m) => m.id === id)?.name ?? id,
      })),
    )
    .sort((a, b) => b.at - a.at);
  const sent = act && lastProgress(act, 'dept');
  const note = `${out.sessions} sessions held; ${out.supported} of ${COHORT.length} students supported; ${out.resolved} resolved and ${out.recovered} back above 75% (measured); attendance +${out.gainSupported} pts measured, +${out.predictedGain} pts predicted.`;
  return (
    <div className={s.page}>
      <PredictedVsAchieved />
      <TabCard
        label="Recovery progress"
        items={[
          {
            id: 'students',
            label: act ? `Students · ${act.metric?.current}% recovered` : 'Students',
            count: COHORT.length,
          },
          { id: 'log', label: 'Session log', count: logs.length },
        ]}
      >
        {(t) =>
          t === 'students' ? (
            <StudentRecovery />
          ) : logs.length === 0 ? (
            <EmptyState icon="calendar" title="No sessions logged yet" body={`${MENTOR}’s sessions appear here.`} />
          ) : (
            <div className={s.tableWrap}>
              <table className={`${tb.table} ${tb.dense}`}>
                <thead>
                  <tr>
                    <th>When</th>
                    <th>Session</th>
                    <th>Student</th>
                    <th>By</th>
                    <th>Note</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.slice(0, 12).map((x, i) => (
                    <tr key={i}>
                      <td className={`body-xs ${s.nowrap}`}>{timeAgoShort(x.at)}</td>
                      <td>
                        <Badge tone={x.kind === 'Mentoring' ? 'info' : 'neutral'}>{x.kind}</Badge>
                      </td>
                      <td className="label-sm">{x.name}</td>
                      <td className="body-xs">{MENTOR}</td>
                      <td className="body-xs text-secondary">
                        <span className={s.clamp} title={x.note}>
                          {x.note ? `“${x.note}”` : '—'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        }
      </TabCard>
      <SendUp
        to="Dean"
        note={note}
        sent={sent ? sent.at : undefined}
        can={role.key === 'dept' && !!act && act.status === 'open'}
        waiting={act ? undefined : 'Starts once the VC’s plan gives your department its action.'}
        onSend={() => {
          setProgress(act!.id, act!.metric!.current, 'dept', note);
          // The plan and objective stay on measured retention (never an average of the departments' work)
          syncRetention();
          setToast('Sent to the Dean. It shows in her Progress report.');
        }}
      />
      {toast && <Toast message={toast} tone="success" onClose={() => setToast(null)} />}
    </div>
  );
}

/** Chairman's cockpit: the programme's outcome and which interventions work, measured on students not tasks */
export function ProgrammeOutcome() {
  const st = useAssignments();
  useJourney();
  const obj = retentionObjective(st);
  if (!obj?.metric) return null;
  return (
    <div className={s.card}>
      <div className={s.head}>
        {/* Detail of the retention row above (one row per programme): which interventions work, not a second row */}
        <Link to="/admin/retention?tab=goal" className="label-md">
          Which retention interventions are working
        </Link>
        <span className="body-xs text-tertiary">By cohort, measured on the students · owner {shortName(obj.holder)}, executed by the Dean</span>
      </div>
      <PredictedVsAchieved canRecord={false} />
      <Effectiveness />
    </div>
  );
}
