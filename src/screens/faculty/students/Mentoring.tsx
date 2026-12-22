import { useCallback, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Avatar, Badge } from '@/components/primitives';
import { Card, CardHeader, KaiNote, StatStrip } from '@/components/composites';
import { BackLink, Dialog, EmptyState, PageHeader, Tabs, TextArea, Toast } from '@/components/controls';
import t from '@/components/table.module.css';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { COHORT, menteeTask, outcomeOf, useJourney, type MenteeData } from '@/data/shared/retentionJourney';
import { copiesOf, originChip, useAssignments } from '@/screens/admin/assign/assignStore';
import { STUDENT_ID, planOf, recordOf } from '@/data/shared/learning/learnerData';
import { useLearning } from '@/data/shared/learning/learningStore';
import { HELP_ITEM, PLANREQ_ITEM, hodTasks, replyOf, sendSummaryToHod } from '@/data/shared/learning/actions';
import { NUDGES } from '@/data/shared/learning/nudgeData';
import { TASKS_PATH } from '@/screens/shared/journey/PortalWork';
import { fmtDate } from '@/screens/shared/journey/PublishedWeek';
import s from '@/screens/shared/journey/journey.module.css';
import f from '@/screens/shared/journey/work.module.css';
import { InterventionDialog, LogSessionDialog, PlanAgentDialog, nextStep, splitNote, statusTone, type InterventionMode } from './mentoringParts';
import { menteesOf, useRiskRows, type RiskRow } from '@/store/atRisk';
import { MENTOR as MENTOR_NAME } from '@/data/shared/retentionJourney';

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

/**
 * Faculty · Mentoring (one screen; retention journey, step 4). The at-risk students the HOD assigned to Dr. Mallika K,
 * each with a remedial plan KAI drafted (personalised learning agent: questions → plan → edit → send), and the log of
 * sessions she ran. Every session and plan moves the HOD's recovery progress and the Chairman's cockpit.
 * /students/mentoring (?tab=sessions) and /students/mentoring/:id
 */
export function Mentoring() {
  const { id } = useParams();
  return id ? <MenteeDetail id={id} /> : <MenteeList />;
}

type ListTab = 'mentees' | 'sessions';

function MenteeList() {
  usePageBreadcrumb('My Students / Mentoring');
  const journey = useJourney();
  const learning = useLearning();
  const st = useAssignments();
  const go = useNavigate();
  const [params, setParams] = useSearchParams();
  const tab: ListTab = params.get('tab') === 'sessions' ? 'sessions' : 'mentees';
  const [planFor, setPlanFor] = useState<string | null>(null);
  const [logFor, setLogFor] = useState<string | null | undefined>(undefined);
  const [toast, setToast] = useState<string | null>(null);
  const closeToast = useCallback(() => setToast(null), []);
  const fromHod = hodTasks(st);
  const out = outcomeOf(journey);
  const risk = useRiskRows();
  const [iv, setIv] = useState<{ row: RiskRow; mode: InterventionMode } | null>(null);
  // At-risk students handed to me from Students at risk (beyond the HOD's retention cohort)
  const others = menteesOf(MENTOR_NAME, risk).filter((r) => !r.journey && r.status !== 'Unassigned');
  const ivOf = (id: string) => risk.find((r) => r.id === id);

  if (!journey.facultyAt && !fromHod.length && !others.length)
    return (
      <div className={f.page}>
        <BackLink to="/students">My Students</BackLink>
        <PageHeader title="Mentoring" />
        <EmptyState icon="users" title="No mentees yet" body="When your HOD assigns at-risk students to you, they show here with a plan KAI drafted for each." />
      </div>
    );

  const sent = Object.keys(journey.planSent).length;
  const below75 = COHORT.filter((m) => m.attendance < 75).length;
  const planReq = copiesOf(PLANREQ_ITEM, st).find((a) => a.status === 'open');
  const menteeOpen = COHORT.find((m) => m.id === planFor);
  const sessions = COHORT.reduce((n, m) => n + (journey.sessions[m.id] ?? []).length, 0);

  return (
    <div className={f.page}>
      <BackLink to="/students">My Students</BackLink>
      <PageHeader
        title="Mentoring"
        subtitle={`${COHORT.length} students from Dr. Suresh Rao, HOD${journey.facultyAt ? ` · ${fmtDate(journey.facultyAt)}` : ''}`}
        actions={
          <Button variant="primary" icon="edit" onClick={() => setLogFor(null)}>
            Log a session
          </Button>
        }
      />
      <StatStrip
        variant="compact"
        label="Mentoring"
        stats={[
          { label: 'Plans sent', value: `${sent} of ${COHORT.length}` },
          { label: 'Sessions held', value: String(out.sessions) },
          { label: 'Back above 75%', value: `${out.recovered} of ${below75}`, meta: `measured · KAI predicts ${out.predictedRecovered}`, tone: out.recovered ? 'success' : undefined },
        ]}
      />
      {planReq && !journey.planSent[STUDENT_ID] && (
        <KaiNote
          actions={
            <Button size="sm" variant="primary" onClick={() => setPlanFor(STUDENT_ID)}>
              Open his plan
            </Button>
          }
        >
          Arjun R asked you for a personal learning plan{planReq.steps[0].note ? `: “${planReq.steps[0].note}”` : '.'}
        </KaiNote>
      )}
      <Tabs<ListTab>
        label="Mentoring"
        value={tab}
        onChange={(v) => setParams(v === 'mentees' ? {} : { tab: v })}
        items={[
          { id: 'mentees', label: 'Mentees', count: COHORT.length },
          { id: 'sessions', label: 'Session log', count: sessions },
        ]}
      />
      {tab === 'mentees' ? (
        <div className={t.wrap}>
          <table className={t.table}>
            <thead>
              <tr>
                <th scope="col">Student</th>
                <th scope="col">Attendance</th>
                <th scope="col">Plan</th>
                <th scope="col">Intervention</th>
                <th scope="col">
                  <span className="visually-hidden">Action</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {COHORT.map((m) => {
                const row = out.rows.find((r) => r.id === m.id)!;
                const planSent = journey.planSent[m.id];
                const plan = planOf(m.id, learning.plans);
                const done = journey.steps[m.id]?.length ?? 0;
                const r = ivOf(m.id);
                const step = r && r.status !== 'Unassigned' ? nextStep(r) : null;
                return (
                  <tr key={m.id}>
                    <td>
                      <button type="button" className={f.rowBtn} onClick={() => go(`/students/mentoring/${m.id}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 'var(--space-8)' }}>
                        <Avatar initials={initials(m.name)} size="sm" />
                        <span className={f.rowText}>
                          <span className="label-md text-primary">{m.name}</span>
                          <span className="body-xs text-tertiary">
                            {m.id} · {m.risk} risk
                          </span>
                        </span>
                      </button>
                    </td>
                    <td className="tabular">
                      {m.attendance}%{row.now !== m.attendance && <span className={row.now >= 75 ? 'text-success' : 'text-secondary'}> → {row.now}%</span>}{row.supported && row.predicted !== row.now && <span className="text-tertiary" style={{ fontStyle: 'italic' }}> (predicted {row.predicted}%)</span>}
                    </td>
                    <td>
                      <Badge tone={planSent ? (done ? 'success' : 'info') : 'warning'}>{planSent ? (done ? `${done} of ${plan.steps.length} done` : 'Sent') : 'To review'}</Badge>
                    </td>
                    <td>{r ? <Badge tone={statusTone(r.status)}>{r.status}</Badge> : '—'}</td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      {step === 'resolve' && (
                        <Button size="sm" variant="secondary" icon="check" onClick={() => setIv({ row: r!, mode: 'resolve' })}>
                          Resolve
                        </Button>
                      )}{' '}
                      {r?.status === 'Resolved' ? null : planSent ? (
                        <Button size="sm" variant="secondary" icon="edit" onClick={() => setLogFor(m.id)}>
                          Log session
                        </Button>
                      ) : (
                        <Button size="sm" variant="primary" icon="sparkles" onClick={() => setPlanFor(m.id)}>
                          Review KAI plan
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <SessionLog onToast={setToast} />
      )}
      {tab === 'mentees' && others.length > 0 && (
        <Card>
          <CardHeader title="Other at-risk students assigned to you" />
          <p className="body-xs text-tertiary">From Students at risk (KAI early warning). Start, log and resolve here; your HOD and the Dean see each change.</p>
          <div className={t.wrap}>
            <table className={t.table}>
              <thead>
                <tr>
                  <th scope="col">Student</th>
                  <th scope="col">Why</th>
                  <th scope="col">Attendance</th>
                  <th scope="col">Intervention</th>
                  <th scope="col">
                    <span className="visually-hidden">Action</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {others.map((r) => {
                  const step = nextStep(r);
                  return (
                    <tr key={r.id}>
                      <td>
                        <span className="label-md text-primary">{r.name}</span>
                        <span className="body-xs text-tertiary" style={{ display: 'block' }}>
                          {r.id} · {r.tier === 'High' ? 'High' : 'Moderate'} risk
                        </span>
                      </td>
                      <td className="body-sm text-secondary">{r.reason}</td>
                      <td className="tabular">{r.attendance}%</td>
                      <td>
                        <Badge tone={statusTone(r.status)}>{r.status}</Badge>
                      </td>
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                        {r.status === 'In progress' && (
                          <Button size="sm" variant="secondary" onClick={() => setIv({ row: r, mode: 'log' })}>
                            Log
                          </Button>
                        )}{' '}
                        {step && (
                          <Button size="sm" variant={step === 'start' ? 'primary' : 'secondary'} icon={step === 'resolve' ? 'check' : undefined} onClick={() => setIv({ row: r, mode: step })}>
                            {step === 'start' ? 'Start' : 'Resolve'}
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
      {iv && <InterventionDialog row={iv.row} mode={iv.mode} onClose={() => setIv(null)} onDone={setToast} />}
      <PlanAgentDialog open={!!menteeOpen} mentee={menteeOpen ?? COHORT[0]} current={menteeOpen ? learning.plans[menteeOpen.id] : undefined} onClose={() => setPlanFor(null)} onSent={setToast} />
      <LogSessionDialog open={logFor !== undefined} preset={logFor ?? undefined} onClose={() => setLogFor(undefined)} onLogged={setToast} />
      {toast && <Toast tone="success" message={toast} onClose={closeToast} />}
    </div>
  );
}

/** Session log: every session run, who attended, notes and the next step; a summary goes to the HOD as a task */
function SessionLog({ onToast }: { onToast: (m: string) => void }) {
  const journey = useJourney();
  const learning = useLearning();
  const [sumOpen, setSumOpen] = useState(false);
  const out = outcomeOf(journey);
  const rows = COHORT.flatMap((m) => (journey.sessions[m.id] ?? []).map((x) => ({ ...x, m }))).sort((a, b) => b.at - a.at);
  // Sessions logged together (same kind, within a minute, same note) are one session with several attendees
  const groups: { at: number; kind: string; who: string[]; note?: string }[] = [];
  for (const r of rows) {
    const g = groups.find((x) => x.kind === r.kind && Math.abs(x.at - r.at) < 60000 && x.note === r.note);
    if (g) g.who.push(r.m.name);
    else groups.push({ at: r.at, kind: r.kind, who: [r.m.name], note: r.note });
  }
  const seen = COHORT.filter((m) => (journey.sessions[m.id] ?? []).length).length;
  const last = learning.summaries[learning.summaries.length - 1];
  const draft = `${groups.length} sessions with ${seen} of ${COHORT.length} mentees. Plans sent: ${Object.keys(journey.planSent).length}. Attendance +${out.gainSupported} points among supported students measured (KAI predicts +${out.predictedGain}); ${out.recovered} back above 75%.`;
  const [summary, setSummary] = useState(draft);

  return (
    <>
      <div className={f.toolbar}>
        <span className="body-sm text-secondary">{last ? `Last summary to your HOD: ${fmtDate(last.at)}` : 'Each session reaches your HOD’s recovery progress straight away.'}</span>
        <Button
          variant="secondary"
          icon="send"
          disabled={!groups.length}
          onClick={() => {
            setSummary(draft);
            setSumOpen(true);
          }}
        >
          Send summary to HOD
        </Button>
      </div>
      {groups.length === 0 ? (
        <EmptyState icon="edit" title="No sessions logged yet" body="Log your first session after you meet a mentee." />
      ) : (
        <div className={t.wrap}>
          <table className={t.table}>
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Session</th>
                <th scope="col">Who attended</th>
                <th scope="col">Notes</th>
                <th scope="col">Next step</th>
              </tr>
            </thead>
            <tbody>
              {groups.map((g, i) => {
                const n = splitNote(g.note);
                return (
                  <tr key={i}>
                    <td className="tabular">{fmtDate(g.at)}</td>
                    <td>
                      <Badge tone={g.kind === 'Remedial' ? 'ai' : 'info'}>{g.kind}</Badge>
                    </td>
                    <td>{g.who.join(', ')}</td>
                    <td className="body-sm">{n.notes || '—'}</td>
                    <td className="body-sm">{n.next || '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <Dialog
        open={sumOpen}
        onClose={() => setSumOpen(false)}
        title="Send a summary to your HOD"
        description="Goes to Dr. Suresh Rao, HOD, as a task"
        footer={
          <>
            <Button onClick={() => setSumOpen(false)}>Cancel</Button>
            <Button
              variant="primary"
              icon="send"
              onClick={() => {
                sendSummaryToHod(summary);
                setSumOpen(false);
                onToast('Summary sent to Dr. Suresh Rao, HOD');
              }}
            >
              Send
            </Button>
          </>
        }
      >
        <TextArea aria-label="Summary" className={f.textarea} value={summary} onChange={(e) => setSummary(e.target.value)} />
      </Dialog>
    </>
  );
}

type DetailTab = 'plan' | 'sessions' | 'student';

/** One mentee: KAI's plan and what the student has done, the sessions, and what the student set or asked for */
function MenteeDetail({ id }: { id: string }) {
  const journey = useJourney();
  const learning = useLearning();
  const st = useAssignments();
  const m = COHORT.find((x) => x.id === id);
  usePageBreadcrumb(`My Students / Mentoring / ${m?.name ?? id}`);
  const [tab, setTab] = useState<DetailTab>('plan');
  const [planOpen, setPlanOpen] = useState(false);
  const [logOpen, setLogOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const closeToast = useCallback(() => setToast(null), []);
  const risk = useRiskRows();
  const [ivMode, setIvMode] = useState<InterventionMode | null>(null);
  const iv = risk.find((x) => x.id === id);
  if (!m)
    return (
      <div className={f.page}>
        <BackLink to="/students/mentoring">Mentoring</BackLink>
        <EmptyState icon="users" title="Student not found" body="This student is not one of your mentees." />
      </div>
    );
  const r = recordOf(m.id);
  const plan = planOf(m.id, learning.plans);
  const sent = journey.planSent[m.id];
  const done = journey.steps[m.id] ?? [];
  const sessions = journey.sessions[m.id] ?? [];
  const row = outcomeOf(journey).rows.find((x) => x.id === m.id)!;
  const goals = learning.goals[m.id] ?? [];
  const mt = menteeTask(m.id, st);
  const slot = (mt?.data as MenteeData | undefined)?.slot;
  const helps = m.id === STUDENT_ID ? [...NUDGES.flatMap((n) => copiesOf(HELP_ITEM(n.id), st)), ...copiesOf(PLANREQ_ITEM, st)] : [];
  const openHelp = helps.filter((a) => a.status === 'open').length;

  return (
    <div className={f.page}>
      <BackLink to="/students/mentoring">Mentoring</BackLink>
      <PageHeader
        title={m.name}
        subtitle={`${m.programme} · ${m.id}${mt ? ` · ${originChip(mt, st)}` : ''}`}
        actions={
          <>
            <Button variant="secondary" icon="edit" onClick={() => setLogOpen(true)}>
              Log a session
            </Button>
            <Button variant="primary" icon="sparkles" onClick={() => setPlanOpen(true)}>
              {sent ? 'Adjust plan with KAI' : 'Review KAI plan'}
            </Button>
          </>
        }
      />
      <StatStrip
        variant="compact"
        label="Where the student is"
        stats={[
          { label: 'Attendance (measured)', value: `${row.now}%`, meta: row.supported ? `${m.attendance}% when flagged · KAI predicts ${row.predicted}%` : 'Needs 75%', tone: row.now >= 75 ? 'success' : 'danger' },
          { label: r.co, value: `${r.coNow}%`, meta: 'Target 60%', tone: 'warning' },
          { label: 'Plan', value: sent ? `${done.length} of ${plan.steps.length}` : 'Not sent', meta: sent ? `Sent ${fmtDate(sent)}` : 'KAI draft ready' },
          ...(iv ? [{ label: 'Intervention', value: iv.status, meta: iv.status === 'Unassigned' ? 'Waiting for the HOD' : `Owner ${iv.owner || MENTOR_NAME}`, tone: iv.status === 'Resolved' ? ('success' as const) : undefined }] : []),
        ]}
      />
      {iv && iv.status !== 'Unassigned' && iv.status !== 'Resolved' && (
        <div style={{ display: 'flex', gap: 'var(--space-8)', alignItems: 'center' }}>
          <span className="body-sm text-secondary">Students at risk:</span>
          {iv.status === 'Assigned' && (
            <Button size="sm" variant="primary" onClick={() => setIvMode('start')}>
              Start intervention
            </Button>
          )}
          {iv.status === 'In progress' && (
            <Button size="sm" variant="secondary" icon="check" onClick={() => setIvMode('resolve')}>
              Resolve
            </Button>
          )}
        </div>
      )}
      {iv && ivMode && <InterventionDialog row={iv} mode={ivMode} onClose={() => setIvMode(null)} onDone={setToast} />}
      <KaiNote source="Attendance, marks, course outcomes, LMS">{m.reason}</KaiNote>
      <Tabs<DetailTab>
        label={m.name}
        value={tab}
        onChange={setTab}
        items={[
          { id: 'plan', label: 'Plan' },
          { id: 'sessions', label: 'Sessions', count: sessions.length },
          { id: 'student', label: 'From the student', count: openHelp || undefined },
        ]}
      />
      {tab === 'plan' && (
        <Card className={s.stack} aria-labelledby="md-plan">
          <CardHeader id="md-plan" title={sent ? 'Plan sent to the student' : 'Plan drafted by KAI'} action={<Badge tone={sent ? 'success' : 'warning'}>{sent ? 'Sent' : 'To review'}</Badge>} />
          <ol className={s.steps}>
            {plan.steps.map((step, i) => {
              const ticked = !!sent && done.includes(i);
              return (
                <li key={i} className={s.step}>
                  <span className={`${s.stepMark} ${ticked ? s.stepDone : ''}`} aria-hidden="true">
                    {ticked ? '✓' : i + 1}
                  </span>
                  <span className={`body-sm ${ticked ? 'text-secondary' : 'text-primary'}`}>
                    {step}
                    {ticked && <span className="visually-hidden"> (done)</span>}
                  </span>
                </li>
              );
            })}
          </ol>
          <div className={t.wrap}>
            <table className={`${t.table} ${t.dense}`}>
              <thead>
                <tr>
                  <th scope="col">Target</th>
                  <th scope="col">Now</th>
                  <th scope="col">Needed</th>
                  <th scope="col">By</th>
                </tr>
              </thead>
              <tbody>
                {plan.targets.map((x) => (
                  <tr key={x.label}>
                    <td>{x.label}</td>
                    <td className="tabular">{x.now}</td>
                    <td>{x.target}</td>
                    <td>{x.by}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {slot && <p className="body-xs text-secondary">Remedial slot from your HOD: {`${slot.course}, ${slot.day} ${slot.time}, room ${slot.room}`}</p>}
        </Card>
      )}
      {tab === 'sessions' &&
        (sessions.length === 0 ? (
          <EmptyState icon="edit" title="No sessions yet" body="Log the first one after you meet." action={<Button onClick={() => setLogOpen(true)}>Log a session</Button>} />
        ) : (
          <ul className={f.rows}>
            {sessions.map((x, i) => {
              const n = splitNote(x.note);
              return (
                <li key={i} className={f.row}>
                  <Badge tone={x.kind === 'Remedial' ? 'ai' : 'info'}>{x.kind}</Badge>
                  <span className={f.rowText}>
                    <span className="body-sm text-primary">{n.notes || 'No notes'}</span>
                    {n.next && <span className="body-xs text-secondary">Next: {n.next}</span>}
                  </span>
                  <span className="body-xs text-tertiary tabular">{fmtDate(x.at)}</span>
                </li>
              );
            })}
          </ul>
        ))}
      {tab === 'student' &&
        (goals.length === 0 && helps.length === 0 ? (
          <EmptyState icon="target" title="Nothing from the student yet" body={sent ? 'Goals the student sets and help they ask for show here.' : 'The student sets goals once the plan is sent.'} />
        ) : (
          <ul className={f.rows}>
            {helps.map((a) => (
              <li key={a.id} className={f.row}>
                <Badge tone={a.status === 'done' ? 'success' : 'warning'}>{a.status === 'done' ? 'Replied' : 'Asked'}</Badge>
                <span className={f.rowText}>
                  <span className="body-sm text-primary">{a.title}</span>
                  {replyOf(a)?.note && <span className="body-xs text-secondary">You replied: {replyOf(a)!.note}</span>}
                </span>
                {a.status === 'open' && (
                  <Button size="sm" variant="primary" to={`${TASKS_PATH.faculty}?open=${encodeURIComponent(a.id)}`}>
                    Reply
                  </Button>
                )}
              </li>
            ))}
            {goals.map((g, i) => (
              <li key={`g${i}`} className={f.row}>
                <Badge tone={g.done ? 'success' : 'neutral'}>{g.done ? 'Goal met' : 'Goal'}</Badge>
                <span className={f.rowText}>
                  <span className="body-sm text-primary">{g.text}</span>
                </span>
                <span className="body-xs text-tertiary tabular">{fmtDate(g.at)}</span>
              </li>
            ))}
          </ul>
        ))}
      <PlanAgentDialog open={planOpen} mentee={m} current={learning.plans[m.id]} onClose={() => setPlanOpen(false)} onSent={setToast} />
      <LogSessionDialog open={logOpen} preset={m.id} onClose={() => setLogOpen(false)} onLogged={setToast} />
      {toast && <Toast tone="success" message={toast} onClose={closeToast} />}
    </div>
  );
}

