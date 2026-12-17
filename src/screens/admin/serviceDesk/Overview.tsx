import { seesTeacherConcerns, supportTeams, supportTypes } from '@/screens/admin/roleAccess';
import { ADMIN_TEAMS } from '@/data/admin/serviceDesk.sample';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { KpiCards, type Kpi } from '@/components/KpiCards';
import { Card, CardHeader } from '@/components/composites';
import { InfoTip } from '@/components/controls';
import { Badge } from '@/components/primitives';
import { Icon } from '@/components/Icon';
import { useAdminRole } from '@/screens/admin/adminRole';
import { makeRecipient, type Recipient } from '@/screens/admin/kit/actionCatalogue';
import { ActionPanel } from '@/screens/admin/kit/ActionPanel';
import { useActionHost } from '@/screens/admin/kit/useActionHost';
import { withEffects } from '@/screens/admin/academics/nextSteps';
import { applyDesk, assignPastSla } from './deskActions';
import { QUESTION_TYPES, SUPPORT, fmtN, scaleN } from '@/screens/admin/brief/briefStore';
import { ago, needsAttention, sla, suggestion, useDesk, whyYou } from './store';
import { isOpen as apOpen, mine as apMine, useApprovals, useAudit } from '@/screens/admin/approvals/store';
import { cx } from './parts';
import { TeacherConcernsCard } from './TeacherConcerns';
import t from '@/components/table.module.css';
import s from './serviceDesk.module.css';

/** Split `total` across `weights` so the parts add up exactly (largest remainder). */
function apportion(total: number, weights: number[]): number[] {
  const sum = weights.reduce((a, b) => a + b, 0) || 1;
  const raw = weights.map((w) => (w / sum) * total);
  const out = raw.map(Math.floor);
  let left = total - out.reduce((a, b) => a + b, 0);
  raw
    .map((r, i) => [r - Math.floor(r), i] as const)
    .sort((a, b) => b[0] - a[0])
    .forEach(([, i]) => left-- > 0 && out[i]++);
  return out;
}

/* Shape of each question type (shares are sample data): how much KAI answers, how much of the rest staff close, how much of what's open is late */
const TYPE_SHAPE: Record<string, { kai: number; open: number; late: number; days: number }> = {
  'Fees and payments': { kai: 0.9, open: 1, late: 1, days: 1.4 },
  'Exams and results': { kai: 0.8, open: 1.2, late: 1.4, days: 2.1 },
  Attendance: { kai: 0.74, open: 1.4, late: 1.2, days: 1.8 },
  'Certificates and documents': { kai: 0.78, open: 1.1, late: 1.6, days: 2.6 },
  'Hostel and transport': { kai: 0.76, open: 1.2, late: 0.8, days: 1.2 },
  Placements: { kai: 0.84, open: 0.7, late: 0.5, days: 1.6 },
  Other: { kai: 0.7, open: 1.6, late: 0.7, days: 2.3 },
};
const TEAMS: { name: string; open: number; late: number; first: string }[] = [
  { name: 'IT service desk', open: 22, late: 14, first: '1h 10m' },
  { name: 'Finance office', open: 24, late: 22, first: '5h 40m' },
  { name: 'Exam cell', open: 18, late: 24, first: '6h 15m' },
  { name: 'Academic office', open: 14, late: 12, first: '4h 05m' },
  { name: 'Hostel office', open: 12, late: 8, first: '2h 30m' },
  { name: 'Mess committee', open: 4, late: 2, first: '3h 20m' },
  { name: 'Counselling', open: 6, late: 3, first: '1h 55m' },
];
const INSTITUTIONS = [
  { name: 'Ken42 University', share: 0.58 },
  { name: 'Ken42 School of Design', share: 0.24 },
  { name: 'Ken42 Online', share: 0.18 },
];
/** Change vs the previous 30 days, in % (sample) */
const DELTA = { raised: 6, kai: 3, staff: -4, open: -9, late: -12, esc: 15 };

const dl = (v: number, goodWhen: 'up' | 'down') => ({ meta: `${v >= 0 ? '▲' : '▼'} ${Math.abs(v)}% vs prior`, metaTone: v >= 0 === (goodWhen === 'up') ? ('success' as const) : ('danger' as const) });

export function Overview({ onAll }: { onAll: () => void }) {
  const role = useAdminRole();
  const navigate = useNavigate();
  const { list } = useDesk();
  // Role-based: a functional head sees only their question types, and the totals shrink to match
  const only = supportTypes(role.key);
  const allQ = QUESTION_TYPES(role.id);
  const share = only ? allQ.filter((x) => only.includes(x.label)).reduce((a, x) => a + x.n, 0) / allQ.reduce((a, x) => a + x.n, 0) : 1;
  const sup0 = SUPPORT(role.id);
  const sup = only ? (Object.fromEntries(Object.entries(sup0).map(([k, v]) => [k, Math.max(1, Math.round(v * share))])) as typeof sup0) : sup0;
  const host = withEffects(useActionHost(), applyDesk);
  const [lateOpen, setLateOpen] = useState(false);
  const staffDone = sup.raised - sup.answered - sup.pending;
  const kaiPct = Math.round((sup.answered / sup.raised) * 100);

  const kpis: Kpi[] = [
    { label: 'Questions raised', icon: 'support', value: fmtN(sup.raised), ...dl(DELTA.raised, 'up'), metaTone: undefined },
    { label: 'Answered by KAI', icon: 'sparkles', value: fmtN(sup.answered), ring: kaiPct, ...dl(DELTA.kai, 'up') },
    { label: 'Resolved by staff', icon: 'check', value: fmtN(staffDone), ...dl(DELTA.staff, 'up'), metaTone: undefined },
    { label: 'Waiting for staff', icon: 'clock', value: fmtN(sup.pending), tone: 'warning', ...dl(DELTA.open, 'down') },
    { label: 'Late replies', icon: 'alert', value: fmtN(sup.pastSla), tone: 'danger', ...dl(DELTA.late, 'down') },
    { label: 'Escalated today', icon: 'flash', value: fmtN(sup.escalated), ...dl(DELTA.esc, 'down') },
  ];

  const types = useMemo(() => {
    const q = QUESTION_TYPES(role.id).filter((x) => !only || only.includes(x.label));
    const sh = q.map((x) => TYPE_SHAPE[x.label] ?? TYPE_SHAPE.Other);
    const kai = apportion(
      sup.answered,
      q.map((x, i) => x.n * sh[i].kai),
    );
    const open = apportion(
      sup.pending,
      q.map((x, i) => x.n * (1 - sh[i].kai) * sh[i].open * 0.7),
    );
    const late = apportion(
      sup.pastSla,
      open.map((o, i) => o * sh[i].late),
    );
    const raised = q.map((x) => x.n);
    const staff = raised.map((r, i) => r - kai[i] - open[i]);
    return q.map((x, i) => ({ label: x.label, raised: x.n, kai: kai[i], staff: staff[i], open: open[i], late: late[i], days: sh[i].days }));
  }, [role.id, role.key, sup.answered, sup.pending, sup.pastSla]);
  // keep the table's total equal to the headline figure
  const diff = sup.raised - types.reduce((a, r) => a + r.raised, 0);
  if (diff && types.length) {
    const last = types[types.length - 1];
    last.raised += diff;
    last.staff += diff;
  }

  const teams = useMemo(() => {
    const names = supportTeams(role.key)?.map((t) => ADMIN_TEAMS[t as keyof typeof ADMIN_TEAMS]?.name);
    const T = names ? TEAMS.filter((x) => names.includes(x.name)) : TEAMS;
    const open = apportion(
      sup.pending,
      T.map((x) => x.open),
    );
    const late = apportion(
      sup.pastSla,
      T.map((x) => x.late),
    );
    return T.map((x, i) => ({ ...x, open: open[i], late: late[i] }));
  }, [role.key, sup.pending, sup.pastSla]);

  const inst = useMemo(() => {
    const w = INSTITUTIONS.map((i) => i.share);
    const raised = apportion(sup.raised, w);
    const kai = apportion(sup.answered, w);
    const open = apportion(sup.pending, w);
    const late = apportion(sup.pastSla, w);
    return INSTITUTIONS.map((x, i) => ({ name: x.name, raised: raised[i], kai: kai[i], open: open[i], late: late[i] }));
  }, [sup]);

  const drafts = useMemo(() => {
    const due = (x: (typeof list)[number]) => x.due ?? 9e15;
    return list
      .filter((x) => x.open && (suggestion(x) || needsAttention(x)))
      .sort((a, b) => Number(!!suggestion(b)) - Number(!!suggestion(a)) || due(a) - due(b))
      .slice(0, 3);
  }, [list]);
  const escalated = list.filter((x) => x.open && (suggestion(x) || needsAttention(x))).length;

  /* Past SLA: the real requests in the queue first, then sample requesters up to the headline figure (the rest of the institution) */
  const lateItem = useMemo(() => {
    const real: Recipient[] = list
      .filter((x) => x.open && ['risk', 'overdue'].includes(sla(x).k))
      .slice(0, sup.pastSla)
      .map((x, i) => ({ id: i, name: x.req.name, prog: x.team.name, val: x.id, last: '—' }));
    const stub = assignPastSla([]);
    const pad = Array.from({ length: Math.max(0, sup.pastSla - real.length) }, (_, i) => {
      const r = makeRecipient({ ...stub, key: 'sd-late', kind: 'student', fmt: 'txt', txt: ['Open'] }, real.length + i, role.id === 'dept');
      return { ...r, prog: TEAMS[(real.length + i) % TEAMS.length].name, val: `SR-${3300 + i}` };
    });
    return assignPastSla([...real, ...pad]);
  }, [list, sup.pastSla, role.id]);

  const approvals = useApprovals();
  const waiting = approvals.filter((a) => apOpen(a) && apMine(a));
  const audit = useAudit().slice(0, 3);
  const origins = list.flatMap((x) => x.meta.origins);
  const kaiSent = origins.filter((o) => o.kind !== 'manual');
  const asIs = kaiSent.length ? Math.round((kaiSent.filter((o) => !o.change).length / kaiSent.length) * 100) : 0;
  void scaleN;
  return (
    <div className={s.ov}>
      {host.toast}
      <div className={s.ovScope}>
        <Badge tone="info">{role.id === 'dept' ? 'School of Computing' : role.scopeShort}</Badge>
        <span className="body-sm text-tertiary">Last 30 days</span>
        <InfoTip label="About these figures">
          Questions raised: everything students and faculty asked. Answered by KAI: closed by KAI with no staff needed. Waiting for staff: KAI couldn’t answer, so a team has it and hasn’t closed it yet. Late replies: the team missed the reply time it promised (its SLA, service-level agreement: for example IT replies within 4 hours, Finance within 2 working days).
        </InfoTip>
      </div>
      <KpiCards items={kpis.filter((x) => x.label !== 'Resolved by staff' && x.label !== 'Escalated today' && x.label !== 'Past SLA')} label="Support in the last 30 days" className={s.kpi4} />

      <Card>
        <div className={s.lateRow}>
          <span className={s.lateTile}>
            <Icon name="alert" size={16} />
          </span>
          <div className={s.grow}>
            <div className="label-md text-primary tabular">{fmtN(sup.pastSla)} past SLA</div>
            <div className="body-sm text-secondary">Not yet assigned to an owner</div>
          </div>
          <Button size="sm" icon="user" aria-expanded={lateOpen} onClick={() => setLateOpen(!lateOpen)}>
            Assign {fmtN(sup.pastSla)} past SLA
          </Button>
        </div>
        {lateOpen && (
          <div className={s.latePanel}>
            <ActionPanel
              key={lateItem.people?.length}
              item={lateItem}
              role={role}
              onCancel={() => setLateOpen(false)}
              onSend={(r) => {
                host.report(lateItem, r);
                setLateOpen(false);
              }}
            />
          </div>
        )}
      </Card>

      <div className={seesTeacherConcerns(role.key) ? s.escPair : undefined}>
      <Card>
        <CardHeader
          title={
            <span className={s.headRow}>
              Escalated to you · {escalated}
              <InfoTip label="How a request reaches you">
                KAI answers first. A request comes to you when KAI can’t answer it, when the team it went to misses its reply time, or when it needs your approval. Each row says which one.
              </InfoTip>
            </span>
          }
          action={
            <span className={s.headRow}>
              <Button size="sm" onClick={onAll}>
                See all {escalated}
              </Button>
              <Button size="sm" variant="ai" to="/admin/kai/queue">
                Clear them with KAI
              </Button>
            </span>
          }
        />
        {drafts.length === 0 ? (
          <p className={s.empty}>Nothing waiting for you.</p>
        ) : (
          <ul className={s.draftList}>
            {drafts.map((x) => {
              const why = whyYou(x);
              return (
                <li key={x.id} className={s.escRow}>
                  <span className={cx(s.escDot, s[`esc_${why.tone}`])} aria-hidden="true" />
                  <div className={s.grow}>
                    <div className={s.escTitle}>
                      <span className="label-md text-primary">{x.c.title}</span>
                      {sla(x).k === 'overdue' || sla(x).k === 'risk' ? <Badge tone="danger">Late reply</Badge> : null}
                      <span className="body-xs text-tertiary">{x.req.name} · {ago(x.meta.createdAt)}</span>
                    </div>
                    <div className={cx('body-xs', s.escWhy)} title={`${x.req.name} · ${x.typeLabel} · ${ago(x.meta.createdAt)}`}>
                      <span>
                        <b>Why you:</b> {why.text}
                      </span>
                    </div>
                  </div>
                  <Button size="sm" icon={suggestion(x) ? 'sparkles' : null} onClick={() => navigate(`/admin/requests/${x.id}`)}>
                    {suggestion(x) ? 'Review KAI draft' : 'Open'}
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
      {seesTeacherConcerns(role.key) && <TeacherConcernsCard />}
      </div>
      <div className={s.deskStrip}>
        <span className={s.deskItem}>
          <span className={cx(s.deskIcon, s.deskWarn)}>
            <Icon name="check" size={16} />
          </span>
          <span className="body-sm">
            <b className="tabular">{waiting.length}</b> approvals waiting
          </span>
          <Button size="sm" variant="ai" to="/admin/kai/approvals">
            Clear with KAI
          </Button>
        </span>
        <span className={s.deskItem}>
          <span className={s.deskIcon}>
            <Icon name="sparkles" size={16} />
          </span>
          <span className="body-sm">
            <b className="tabular">{asIs}%</b> of KAI drafts sent unchanged
          </span>
          <Button size="sm" to="/admin/quality">
            Improve
          </Button>
        </span>
        <span className={s.deskItem}>
          <span className={cx(s.deskIcon, s.deskNeutral)}>
            <Icon name="shield" size={16} />
          </span>
          <span className="body-sm">{audit.length ? `${audit[0].action} · ${audit[0].record}` : 'Activity log'}</span>
          <Button size="sm" to="/admin/audit">
            Open
          </Button>
        </span>
      </div>

      <div className={s.pair2}>
        <Card>
          <CardHeader title="What people ask" />
          <ul className={s.bars}>
            {[...types].sort((x, y) => y.raised - x.raised).slice(0, 4).map((r) => (
              <li key={r.label} className={s.barLi} onClick={onAll}>
                <span className="body-sm text-primary">{r.label}</span>
                <span className={s.barT} title={`${fmtN(r.kai)} of ${fmtN(r.raised)} answered by KAI`}>
                  <span style={{ width: `${(r.kai / r.raised) * 100}%` }} />
                </span>
                <span className="body-xs text-secondary tabular">{Math.round((r.kai / r.raised) * 100)}% KAI · {fmtN(r.open)} open</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <CardHeader title="Where requests are stuck" />
          <ul className={s.bars}>
            {[...teams].sort((x, y) => y.late - x.late).slice(0, 4).map((r) => (
              <li key={r.name} className={s.barLi} onClick={onAll}>
                <span className="body-sm text-primary">{r.name}</span>
                <span className={s.barT}>
                  <span className={s.barLate} style={{ width: `${(r.late / Math.max(1, r.open)) * 100}%` }} />
                </span>
                <span className="body-xs text-secondary tabular" title={`First reply in ${r.first}`}>
                  <b className="text-danger">{fmtN(r.late)}</b> late of {fmtN(r.open)}
                </span>
              </li>
            ))}
          </ul>
        </Card>
        {role.id === 'super' && (
          <Card className={s.ovTable}>
            <CardHeader title="By institution" />
            <div className={t.wrap + ' ' + s.bare}>
              <table className={t.table} aria-label="Requests by institution">
                <thead>
                  <tr>
                    <th>Institution</th>
                    <th className={s.r}>Raised</th>
                    <th className={s.r}>KAI answered</th>
                    <th className={s.r}>Waiting for staff</th>
                    <th className={s.r}>Late replies</th>
                  </tr>
                </thead>
                <tbody>
                  {inst.map((r) => (
                    <tr key={r.name}>
                      <td>{r.name}</td>
                      <td className={s.r}>{fmtN(r.raised)}</td>
                      <td className={s.r}>{fmtN(r.kai)}</td>
                      <td className={s.r}>{fmtN(r.open)}</td>
                      <td className={cx(s.r, r.late > 0 && 'text-danger')}>{fmtN(r.late)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
