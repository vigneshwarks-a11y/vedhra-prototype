import { useState, useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Chip, Tabs, Toast } from '@/components/controls';
import { Badge } from '@/components/primitives';
import tb from '@/components/table.module.css';
import { useAdminRole } from '@/screens/admin/adminRole';
import { assign, assignmentsNow, dueLabel, save, shortName, useAssignments } from '@/screens/admin/assign/assignStore';
import { CAUSE_GROUPS, CAUSE_OF, COHORT, DEFAULT_SLOT, GROUP_AT_RISK, MENTOR, RETENTION_TOPIC, SIGNALS, assignMentees, hodAction, menteeTask, riskOf, useJourney } from '@/data/shared/retentionJourney';
import { runCheck } from './workload';
import { StudentRecovery } from './Progress';
import { summarise, useRiskRows } from '@/store/atRisk';
import { DRIVER_OF_CAUSE } from '@/data/shared/atRiskCohort.sample';
import s from './retention.module.css';

/** Per role: the answers given and when the result was approved (this browser) */
type EW = Record<string, { scope: 'high' | 'all'; report: 'Weekly' | 'Fortnightly'; approvedAt?: number; sent?: string[] }>;
const KEY = 'vedhra.journey.ew.v1';
let ew: EW = (() => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}');
  } catch {
    return {};
  }
})();
const subs = new Set<() => void>();
const saveEw = (next: EW) => {
  ew = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* memory only */
  }
  subs.forEach((f) => f());
};
const useEw = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => ew);

type EwItem = Parameters<typeof assign>[0];
/** The two group tasks the Dean or VC sends when they approve the early warning result (HOD mentors, Finance instalments) */
export function ewItems(cohort = COHORT, report = 'Weekly'): { hod: EwItem; fin: EwItem; note: string } {
  const stamp = Date.now().toString(36);
  const fee = CAUSE_GROUPS.find((g) => g.cause === 'Fee stress')!.students;
  return {
    note: `Report recovery ${report.toLowerCase()}.`,
    hod: {
      itemId: `ew-hod-${stamp}`,
      kind: 'task',
      topic: RETENTION_TOPIC,
      parentId: hodAction()?.id,
      title: `Assign mentors and remedial slots for ${cohort.length} flagged students`,
      area: 'Academic',
      happened: `KAI’s early warning flagged ${cohort.length} students in your department (${[...new Set(cohort.map((m) => CAUSE_OF[m.id]))].join(', ')}).`,
      recommend: 'Assign a mentor and a remedial slot to each; KAI checks the workload straight after.',
      link: '/admin/retention?tab=attention',
      metric: { label: 'Flagged students with a mentor', baseline: 0, target: cohort.length, current: cohort.filter((m) => menteeTask(m.id)).length },
      data: { journey: 'ew-hod' },
    },
    fin: {
      itemId: `ew-fin-${stamp}`,
      kind: 'task',
      topic: RETENTION_TOPIC,
      title: `Instalment talks for ${fee} students in fee stress`,
      area: 'Fees',
      happened: 'KAI’s early warning groups these students under fee stress: fee overdue more than 30 days and attendance falling.',
      recommend: 'Offer an instalment plan within a week; tell the mentor.',
      link: '/admin/intel/fees',
      metric: { label: 'Students in fee stress on an instalment plan', baseline: 0, target: fee, current: 0 },
    },
  };
}

/**
 * Approving the early warning result, shared by the Early warning tab and the agent run from Agentic Tasks. HOD: one
 * mentor task per flagged student (attendance metric each) and a workload check. Dean, VC or Chairman: the HOD and
 * Finance tasks above. `reuse` upgrades tasks already sent (the agent's generic hand-off) instead of adding new ones.
 */
export function approveEarlyWarning(roleKey: string, scope: 'high' | 'all' = 'all', report: 'Weekly' | 'Fortnightly' = 'Weekly', reuse: { hod?: string; fin?: string } = {}) {
  const cohort = COHORT.filter((m) => scope === 'all' || m.risk === 'High');
  const me = ew[roleKey] ?? { scope, report };
  if (roleKey === 'dept') {
    assignMentees(
      cohort.map((m) => ({ id: m.id, slot: DEFAULT_SLOT[m.id] })),
      roleKey,
    );
    const r = runCheck('the early warning agent assigned mentees');
    saveEw({ ...ew, [roleKey]: { ...me, approvedAt: Date.now() } });
    return `Mentor tasks sent to ${MENTOR}. Workload check ${r.passed ? `passed for ${MENTOR}` : `found ${MENTOR} over the limit`}.${r.others.length ? ` Still over the limit: ${r.others.map((l) => `${l.name} by ${l.over} h`).join(', ')}.` : ''}`;
  }
  const it = ewItems(cohort, report);
  const put = (id: string | undefined, item: EwItem, to: string) => {
    const a = id ? assignmentsNow()[id] : undefined;
    if (!a) return assign(item, roleKey, to, it.note);
    save({ ...assignmentsNow(), [a.id]: { ...a, ...item, itemId: a.itemId } });
    return a.id;
  };
  const a = put(reuse.hod, it.hod, 'dept');
  const b = put(reuse.fin, it.fin, 'finance');
  saveEw({ ...ew, [roleKey]: { ...me, approvedAt: Date.now(), sent: [a, b] } });
  return 'Sent to the HOD and the Finance Head. You can follow both in Tasks → Assigned by me.';
}

const STEPS = ['KAI flags', 'Two questions', 'Result by cause', 'You approve', 'Mentors assigned', 'Recovery tracked'];
const SIGNAL_COLS: [keyof (typeof SIGNALS)[string], string, (v: number) => string][] = [
  ['attendance', 'Attendance', (v) => `${v}%`],
  ['marks', 'Marks', (v) => `${v}%`],
  ['feeOverdueDays', 'Fees overdue', (v) => (v ? `${v} days` : 'None')],
  ['lmsIdleDays', 'LMS idle', (v) => `${v} days`],
  ['logins14', 'Logins (14 days)', (v) => String(v)],
  ['lateSubs', 'Late submissions', (v) => String(v)],
];

/**
 * Student early warning and retention agent (VC, Dean, HOD): scores every student daily from attendance, marks, fees,
 * LMS activity, logins and submissions; groups the at-risk by cause; suggests interventions per group; on approval
 * assigns mentors through shared tasks (HOD) or sends the group interventions to the HOD and Finance (Dean, VC);
 * tracks each student's recovery, which rolls up to Journey 1.
 */
export function EarlyWarning() {
  const role = useAdminRole();
  const st = useAssignments();
  useJourney();
  const all = useEw();
  const me = all[role.key] ?? { scope: 'all', report: 'Weekly' };
  const risk = useRiskRows();
  const live = summarise(risk);
  const [toast, setToast] = useState<string | null>(null);
  const [view, setView] = useState<'cause' | 'score'>('cause');
  const set = (patch: Partial<EW[string]>) => saveEw({ ...all, [role.key]: { ...me, ...patch } });
  const cohort = COHORT.filter((m) => me.scope === 'all' || m.risk === 'High');
  const assigned = cohort.filter((m) => menteeTask(m.id, st)).length;
  const step = me.approvedAt ? (assigned ? 6 : 5) : 3;
  const hod = role.key === 'dept';

  const approve = () => setToast(approveEarlyWarning(role.key, me.scope, me.report));

  return (
    <div className={s.page}>
      <ol className={s.steps} aria-label="Agent steps">
        {STEPS.map((x, i) => (
          <li key={x} data-on={i + 1 === step || undefined} data-done={i + 1 < step || undefined} className="label-sm">
            {i + 1 < step ? '✓' : i + 1} {x}
          </li>
        ))}
      </ol>
      <section className={`${s.card} ${s.flush}`} aria-label="What KAI flagged">
        <div className={s.head}>
          <h2 className="heading-sm">Early warning agent</h2>
          <Badge tone="warning">{`${live.total} at risk`}</Badge>
          {live.total !== GROUP_AT_RISK && <span className="body-xs text-tertiary">{`${GROUP_AT_RISK} flagged · ${live.resolved} resolved`}</span>}
          <span className="body-xs text-tertiary" title="Scored from attendance, marks, fees, LMS activity, logins and submissions (Ken42 University 2,265)">
            3,905 students scored at 06:00 today · {COHORT.length} {hod ? 'in your department' : 'in the School of Computing cohort'}
          </span>
          <Link to="/admin/intel/academic?tab=risk" className="label-sm">
            Students at risk
          </Link>
        </div>
        <div className={s.pad}>
          <div className={s.qsInline}>
            <div className={s.qInline}>
              <span className="label-sm">Help first</span>
              <Chip selected={me.scope === 'all'} onClick={() => set({ scope: 'all' })}>
                High and medium risk
              </Chip>
              <Chip selected={me.scope === 'high'} onClick={() => set({ scope: 'high' })}>
                High risk only
              </Chip>
            </div>
            <div className={s.qInline}>
              <span className="label-sm">Report recovery</span>
              {(['Weekly', 'Fortnightly'] as const).map((x) => (
                <Chip key={x} selected={me.report === x} onClick={() => set({ report: x })}>
                  {x}
                </Chip>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className={`${s.card} ${s.flush}`} aria-label="At-risk students">
        <div className={s.tabsHead}>
          <Tabs
            label="At-risk students"
            value={view}
            onChange={setView}
            items={[
              { id: 'cause', label: 'By cause · group-wide', count: CAUSE_GROUPS.length },
              { id: 'score', label: 'Risk score per student', count: cohort.length },
            ]}
          />
        </div>
        <div className={s.tableWrap}>
          {view === 'cause' ? (
            <table className={`${tb.table} ${tb.dense}`}>
              <thead>
                <tr>
                  <th>Cause</th>
                  <th className={s.num}>Students</th>
                  <th>In the cohort</th>
                  <th>KAI suggests</th>
                  <th>Owner</th>
                </tr>
              </thead>
              <tbody>
                {CAUSE_GROUPS.map((g) => (
                  <tr key={g.cause}>
                    <td className="label-sm">{g.cause}</td>
                    <td className={s.num} title={`${g.students} flagged by KAI`}>
                      {live.byDriver[DRIVER_OF_CAUSE[g.cause]]}
                    </td>
                    <td className="body-xs">
                      {cohort
                        .filter((m) => CAUSE_OF[m.id] === g.cause)
                        .map((m) => `${m.name} (${riskOf(m.id).score})`)
                        .join(', ') || 'None'}
                    </td>
                    <td className="body-xs">{g.intervention}</td>
                    <td className="body-xs">{g.owner}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className={`${tb.table} ${tb.dense}`}>
              <thead>
                <tr>
                  <th>Student</th>
                  <th className={s.num}>Score</th>
                  <th>Intervention</th>
                  {SIGNAL_COLS.map(([, l]) => (
                    <th key={l} className={s.num}>
                      {l}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {cohort.map((m) => (
                  <tr key={m.id}>
                    <td className="label-sm">{m.name}</td>
                    <td className={s.num}>
                      <Badge tone={m.risk === 'High' ? 'danger' : 'warning'}>{String(riskOf(m.id).score)}</Badge>
                    </td>
                    <td className="body-xs">{risk.find((x) => x.id === m.id)?.status ?? '—'}</td>
                    {SIGNAL_COLS.map(([k, l, f]) => (
                      <td key={l} className={s.num}>
                        {f(SIGNALS[m.id][k])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div className={s.foot}>
          {!me.approvedAt ? (
            <>
              <span className="body-xs text-secondary">{hod ? 'One task per student to Dr. Mallika K, with KAI’s remedial slot.' : 'HOD assigns mentors; Finance runs the instalment talks.'}</span>
              <Button variant="primary" icon="check" onClick={approve}>
                {hod ? `Approve and assign mentors (${cohort.length})` : 'Approve and send to the HOD and Finance'}
              </Button>
            </>
          ) : (
            <span className="body-sm text-secondary">
              Approved {dueLabel(me.approvedAt)}.{' '}
              {hod ? (
                <Link to="/admin/retention?tab=attention">See the mentor and slots</Link>
              ) : (
                (me.sent ?? []).map((id) => st[id]).filter(Boolean).map((x) => `Sent to ${shortName(x!.holder)}: ${x!.status === 'done' ? 'done' : 'open'}`).join(' · ')
              )}
            </span>
          )}
        </div>
      </section>

      {me.approvedAt && (
        <section className={s.card} aria-label="Recovery">
          <h2 className="heading-sm">Each student’s recovery</h2>
          <StudentRecovery />
        </section>
      )}
      {toast && <Toast message={toast} tone="success" onClose={() => setToast(null)} />}
    </div>
  );
}
