import { useCallback, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { Badge, Progress } from '@/components/primitives';
import { Card, KaiNote, StatStrip } from '@/components/composites';
import { EmptyState, Input, PageHeader, Tabs, TextArea, Toast } from '@/components/controls';
import t from '@/components/table.module.css';
import { useKai } from '@/layout/KaiContext';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { outcomeOf, toggleStep, useJourney } from '@/data/shared/retentionJourney';
import { MENTOR, STUDENT_ID, draftPlan, me, planOf } from '@/data/shared/learning/learnerData';
import { addGoal, toggleGoal, useLearning, type Target } from '@/data/shared/learning/learningStore';
import { PLANREQ_ITEM, askForPlan, replyOf, trackPlan } from '@/data/shared/learning/actions';
import { NUDGES } from '@/data/shared/learning/nudgeData';
import { copiesOf, useAssignments } from '@/screens/admin/assign/assignStore';
import { fmtDate } from '@/screens/shared/journey/PublishedWeek';
import s from '@/screens/shared/journey/journey.module.css';
import w from '@/screens/shared/journey/work.module.css';
import { splitNote } from '@/screens/faculty/students/mentoringParts';
import { NudgeTable, useNudgeDialogs } from './nudges';
import { DRIVER_HINT } from '@/data/shared/atRiskCohort.sample';
import { useRiskRows } from '@/store/atRisk';

type Tab = 'plan' | 'targets' | 'sessions' | 'goals' | 'nudges';
const TABS: Tab[] = ['plan', 'targets', 'sessions', 'goals', 'nudges'];

/**
 * Student · My plan (one screen; retention journey, step 5). The personal learning plan KAI drafted and his mentor,
 * Dr. Mallika K, adjusted and sent from the faculty portal: steps he ticks, targets and marks needed, the sessions she
 * logged, his own goals, and KAI's nudges. Ticking a step shows on her Mentoring page, moves the HOD's recovery
 * progress and feeds the Chairman's cockpit. /student/support-plan (?tab=nudges)
 */
export function SupportPlan() {
  usePageBreadcrumb('My plan');
  const journey = useJourney();
  const learning = useLearning();
  const st = useAssignments();
  const { ask } = useKai();
  const [params, setParams] = useSearchParams();
  const raw = params.get('tab') as Tab | null;
  const tab: Tab = raw && TABS.includes(raw) ? raw : 'plan';
  const setTab = (v: Tab) => setParams(v === 'plan' ? {} : { tab: v });
  const [goal, setGoal] = useState('');
  const [reqNote, setReqNote] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const closeToast = useCallback(() => setToast(null), []);
  const { open, dialogs } = useNudgeDialogs();
  const sent = journey.planSent[STUDENT_ID];
  const req = copiesOf(PLANREQ_ITEM, st)[0];
  const openNudges = NUDGES.filter((n) => !learning.nudges[n.id]).length;
  const nudges = <NudgeTable onOpen={open} />;

  if (!sent) {
    const preview = draftPlan(me);
    return (
      <div className={w.page}>
        <PageHeader title="My plan" subtitle="Your personal learning plan, from your mentor and KAI" />
        <SupportStatus />
        <Tabs<Tab>
          label="My plan"
          value={tab === 'nudges' ? 'nudges' : 'plan'}
          onChange={setTab}
          items={[
            { id: 'plan', label: 'Plan' },
            { id: 'nudges', label: 'Nudges', count: openNudges || undefined },
          ]}
        />
        {tab === 'nudges' ? (
          nudges
        ) : (
          <>
            {req ? (
              <KaiNote>
                You asked {MENTOR} for a plan on {fmtDate(req.steps[0].at)}. {replyOf(req)?.note ? `Her reply: “${replyOf(req)!.note}”` : 'She has KAI’s draft and will send it.'}
              </KaiNote>
            ) : (
              <KaiNote
                actions={
                  <Button
                    size="sm"
                    variant="primary"
                    icon="send"
                    onClick={() => {
                      askForPlan(reqNote);
                      setToast(`Sent to ${MENTOR}. Her reply shows here.`);
                    }}
                  >
                    Ask {MENTOR}
                  </Button>
                }
                footer={<TextArea aria-label="Note to your mentor" className={w.textarea} value={reqNote} onChange={(e) => setReqNote(e.target.value)} placeholder="Anything your mentor should know (optional)" />}
              >
                KAI drafted a plan from your marks and attendance. Ask {MENTOR} to review it and send it to you.
              </KaiNote>
            )}
            <TargetsTable targets={preview.targets} />
          </>
        )}
        {dialogs}
        {toast && <Toast tone="success" message={toast} onClose={closeToast} />}
      </div>
    );
  }

  const plan = planOf(STUDENT_ID, learning.plans);
  const done = (journey.steps[STUDENT_ID] ?? []).filter((i) => i < plan.steps.length);
  const row = outcomeOf(journey).rows.find((r) => r.id === STUDENT_ID)!;
  const sessions = journey.sessions[STUDENT_ID] ?? [];
  const goals = learning.goals[STUDENT_ID] ?? [];
  const pct = Math.round((done.length / plan.steps.length) * 100);

  return (
    <div className={w.page}>
      <PageHeader
        title="My plan"
        subtitle={`From your mentor, ${MENTOR} · ${fmtDate(sent)}`}
        actions={
          <Button variant="ai" onClick={() => ask('Help me with my personal plan: what should I do first this week?')}>
            Ask KAI what to do first
          </Button>
        }
      />
      <SupportStatus />
      <StatStrip
        variant="compact"
        label="My plan"
        stats={[
          { label: 'Steps done', value: `${done.length} of ${plan.steps.length}`, tone: pct === 100 ? 'success' : undefined },
          { label: 'Attendance now', value: `${row.now}%`, meta: `${row.now >= 75 ? 'Above the 75% you need' : `${Math.round((75 - row.now) * 10) / 10} points to 75%`}${row.predicted > row.now ? ` · ${row.predicted}% expected if you keep going` : ''}`, tone: row.now >= 75 ? 'success' : 'warning' },
          { label: 'Mentor sessions', value: String(sessions.length), meta: sessions.length ? `Last ${fmtDate(sessions[sessions.length - 1].at)}` : 'None yet' },
        ]}
      />
      <Tabs<Tab>
        label="My plan"
        value={tab}
        onChange={setTab}
        items={[
          { id: 'plan', label: 'Plan' },
          { id: 'targets', label: 'Targets' },
          { id: 'sessions', label: 'Sessions', count: sessions.length || undefined },
          { id: 'goals', label: 'My goals', count: goals.length || undefined },
          { id: 'nudges', label: 'Nudges', count: openNudges || undefined },
        ]}
      />

      {tab === 'plan' && (
        <Card aria-label="Plan steps" className={s.stack}>
          {plan.note && <p className={`body-sm text-secondary ${w.reply}`}>{`${MENTOR}: “${plan.note}”`}</p>}
          <Progress value={pct} tone={pct === 100 ? 'success' : 'neutral'} label={`${done.length} of ${plan.steps.length} steps done`} />
          <ul className={s.plainList}>
            {plan.steps.map((step, i) => {
              const on = done.includes(i);
              return (
                <li key={i}>
                  <label className={`${s.check} ${on ? s.checkDone : ''}`}>
                    <Checkbox
                      aria-label={step}
                      checked={on}
                      onChange={() => {
                        toggleStep(STUDENT_ID, i);
                        trackPlan();
                      }}
                    />
                    <span className={`body-md ${s.checkText}`}>{step}</span>
                  </label>
                </li>
              );
            })}
          </ul>
          {pct === 100 && <p className="body-sm text-success">Every step done. Keep it going.</p>}
        </Card>
      )}

      {tab === 'targets' && (
        <>
          <TargetsTable targets={plan.targets} />
          <p className="body-sm text-secondary">Practice: {plan.practice.join(' · ')}</p>
        </>
      )}

      {tab === 'sessions' && (
        <ul className={w.rows}>
          {sessions.map((x, i) => {
            const n = splitNote(x.note);
            return (
              <li key={i} className={w.row}>
                <Badge tone={x.kind === 'Remedial' ? 'ai' : 'info'}>{x.kind}</Badge>
                <span className={w.rowText}>
                  <span className="body-sm text-primary">{n.notes || `With ${MENTOR}`}</span>
                  {n.next && <span className="body-xs text-secondary">Next: {n.next}</span>}
                </span>
                <span className="body-xs text-tertiary tabular">{fmtDate(x.at)}</span>
              </li>
            );
          })}
          {plan.sessions.map((x) => (
            <li key={x} className={w.row}>
              <Badge tone="neutral">Booked</Badge>
              <span className={w.rowText}>
                <span className="body-sm text-primary">{x}</span>
              </span>
            </li>
          ))}
        </ul>
      )}

      {tab === 'goals' && (
        <Card aria-label="My goals" className={s.stack}>
          {goals.length === 0 ? (
            <p className="body-sm text-tertiary">Set a goal of your own. Your mentor sees it.</p>
          ) : (
            <ul className={s.plainList}>
              {goals.map((g, i) => (
                <li key={i}>
                  <label className={`${s.check} ${g.done ? s.checkDone : ''}`}>
                    <Checkbox aria-label={g.text} checked={!!g.done} onChange={() => toggleGoal(STUDENT_ID, i)} />
                    <span className={`body-sm ${s.checkText}`}>{g.text}</span>
                  </label>
                </li>
              ))}
            </ul>
          )}
          <form
            className={w.stepRow}
            onSubmit={(e) => {
              e.preventDefault();
              if (!goal.trim()) return;
              addGoal(STUDENT_ID, goal);
              setGoal('');
              setToast(`Goal saved. ${MENTOR} sees it.`);
            }}
          >
            <Input aria-label="New goal" value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="For example: 8 of 10 in the next DS quiz" />
            <Button type="submit" size="sm" icon="plus" disabled={!goal.trim()}>
              Add
            </Button>
          </form>
        </Card>
      )}

      {tab === 'nudges' && nudges}
      {dialogs}
      {toast && <Toast tone="success" message={toast} onClose={closeToast} />}
    </div>
  );
}

function TargetsTable({ targets }: { targets: Target[] }) {
  if (!targets.length) return <EmptyState icon="target" title="No targets yet" />;
  return (
    <div className={t.wrap}>
      <table className={t.table}>
        <thead>
          <tr>
            <th scope="col">Target</th>
            <th scope="col">Now</th>
            <th scope="col">Needed</th>
            <th scope="col">By</th>
          </tr>
        </thead>
        <tbody>
          {targets.map((x) => (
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
  );
}

const STATUS_LINE: Record<string, string> = {
  Unassigned: 'Your department is assigning you an advisor.',
  Assigned: 'Your advisor will meet you this week.',
  'In progress': 'You and your advisor are working on it.',
  Resolved: 'Your advisor closed this: you are back on track.',
};
/**
 * Your own support status (Students at risk, R-4.3.39): why KAI flagged you, your advisor and where the support is.
 * Read from the shared store the admin page and your mentor update, so a change there shows here at once.
 */
export function SupportStatus() {
  const rows = useRiskRows();
  const r = rows.find((x) => x.id === STUDENT_ID);
  if (!r) return null;
  const last = r.history[r.history.length - 1];
  return (
    <Card>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 'var(--space-12)', flexWrap: 'wrap', alignItems: 'baseline' }}>
        <h2 className="heading-sm">Your support status</h2>
        <Badge tone={r.status === 'Resolved' ? 'success' : r.status === 'Unassigned' ? 'warning' : 'info'}>{r.status === 'Unassigned' ? 'Advisor being assigned' : r.status}</Badge>
      </div>
      <p className="body-sm text-secondary">{STATUS_LINE[r.status]}</p>
      <dl className="body-sm" style={{ display: 'grid', gridTemplateColumns: 'max-content 1fr', gap: '4px 16px', margin: 0 }}>
        <dt className="text-tertiary">Why KAI flagged you</dt>
        <dd style={{ margin: 0 }}>{r.drivers.map((d) => DRIVER_HINT[d]).join(' · ')}</dd>
        <dt className="text-tertiary">Your advisor</dt>
        <dd style={{ margin: 0 }}>{r.owner || r.advisor}</dd>
        <dt className="text-tertiary">Last update</dt>
        <dd style={{ margin: 0 }}>
          {fmtDate(last.at)} · {last.what === 'Flagged' ? 'KAI early warning' : `${last.what} by ${last.by}`}
        </dd>
      </dl>
    </Card>
  );
}
