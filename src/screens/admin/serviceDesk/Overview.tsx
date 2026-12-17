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
import { ago, needsAttention, sla, suggestion, useDesk } from './store';
import { cx } from './parts';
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

const dl = (v: number, goodWhen: 'up' | 'down') => ({ meta: `${v >= 0 ? '▲' : '▼'} ${Math.abs(v)}% vs prior 30d`, metaTone: v >= 0 === (goodWhen === 'up') ? ('success' as const) : ('danger' as const) });

export function Overview({ onAll }: { onAll: () => void }) {
  const role = useAdminRole();
  const navigate = useNavigate();
  const { list } = useDesk();
  const sup = SUPPORT(role.id);
  const host = withEffects(useActionHost(), applyDesk);
  const [lateOpen, setLateOpen] = useState(false);
  const staffDone = sup.raised - sup.answered - sup.pending;
  const kaiPct = Math.round((sup.answered / sup.raised) * 100);
  const unassigned = Math.round(sup.pending * 0.22);
  const progress = sup.pending - unassigned - sup.pastSla;

  const kpis: Kpi[] = [
    { label: 'Raised', icon: 'support', value: fmtN(sup.raised), ...dl(DELTA.raised, 'up'), metaTone: undefined },
    { label: 'Answered by KAI', icon: 'sparkles', value: fmtN(sup.answered), ring: kaiPct, ...dl(DELTA.kai, 'up') },
    { label: 'Resolved by staff', icon: 'check', value: fmtN(staffDone), ...dl(DELTA.staff, 'up'), metaTone: undefined },
    { label: 'Still open', icon: 'clock', value: fmtN(sup.pending), tone: 'warning', ...dl(DELTA.open, 'down') },
    { label: 'Past SLA', icon: 'alert', value: fmtN(sup.pastSla), tone: 'danger', ...dl(DELTA.late, 'down') },
    { label: 'Escalated today', icon: 'flash', value: fmtN(sup.escalated), ...dl(DELTA.esc, 'down') },
  ];

  const segs = [
    { label: 'Answered by KAI', n: sup.answered, c: s.segKai },
    { label: 'Resolved by staff', n: staffDone, c: s.segDone },
    { label: 'In progress', n: progress, c: s.segProg },
    { label: 'Open, unassigned', n: unassigned, c: s.segOpen },
    { label: 'Past SLA', n: sup.pastSla, c: s.segLate },
  ];
  const finished = sup.answered + staffDone;

  const types = useMemo(() => {
    const q = QUESTION_TYPES(role.id);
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
  }, [role.id, sup.answered, sup.pending, sup.pastSla]);
  // keep the table's total equal to the headline figure
  const diff = sup.raised - types.reduce((a, r) => a + r.raised, 0);
  if (diff && types.length) {
    const last = types[types.length - 1];
    last.raised += diff;
    last.staff += diff;
  }

  const teams = useMemo(() => {
    const open = apportion(
      sup.pending,
      TEAMS.map((x) => x.open),
    );
    const late = apportion(
      sup.pastSla,
      TEAMS.map((x) => x.late),
    );
    return TEAMS.map((x, i) => ({ ...x, open: open[i], late: late[i] }));
  }, [sup.pending, sup.pastSla]);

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
      .slice(0, 5);
  }, [list]);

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

  void scaleN;
  return (
    <div className={s.ov}>
      {host.toast}
      <div className={s.ovScope}>
        <Badge tone="info">{role.id === 'dept' ? 'School of Computing' : role.scopeShort}</Badge>
        <span className="body-sm text-tertiary">Last 30 days</span>
        <InfoTip label="About these figures">KAI answers first. Anything it can’t answer comes to you with a draft reply you can edit and send. “Still open” is every request with staff that isn’t closed.</InfoTip>
      </div>
      <KpiCards items={kpis} label="Support in the last 30 days" />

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

      <Card>
        <CardHeader title="Finished vs not finished" />
        <div className={s.stack} role="img" aria-label={segs.map((g) => `${g.label} ${fmtN(g.n)}`).join(', ')}>
          {segs.map((g) => (
            <span key={g.label} className={cx(s.seg, g.c)} style={{ flexGrow: g.n }} title={`${g.label} · ${fmtN(g.n)}`} />
          ))}
        </div>
        <ul className={s.legend}>
          {segs.map((g) => (
            <li key={g.label} className="body-sm">
              <i className={g.c} aria-hidden="true" />
              {g.label}
              <b className="numeric-sm tabular">{fmtN(g.n)}</b>
            </li>
          ))}
        </ul>
        <p className={cx('body-sm text-secondary', s.sum)}>
          <b className="tabular">{fmtN(finished)}</b> finished + <b className="tabular">{fmtN(sup.pending)}</b> not finished = <b className="tabular">{fmtN(sup.raised)}</b> raised
        </p>
      </Card>

      <Card>
        <CardHeader title="Escalated to you · KAI drafts ready" />
        {drafts.length === 0 ? (
          <p className={s.empty}>Nothing waiting for you.</p>
        ) : (
          <ul className={s.draftList}>
            {drafts.map((x) => (
              <li key={x.id} className={s.draftRow}>
                <div className={s.grow}>
                  <div className="label-md">{x.c.title}</div>
                  <div className="body-xs text-tertiary">
                    {x.req.name} · {x.portal === 'faculty' ? 'Faculty' : 'Student'} · {ago(x.meta.createdAt)}
                  </div>
                </div>
                {sla(x).k === 'overdue' || sla(x).k === 'risk' ? <Badge tone="danger">Past SLA</Badge> : null}
                {suggestion(x) ? <Badge tone="info">KAI draft ready</Badge> : <Badge tone="neutral">Escalated</Badge>}
                <Button size="sm" onClick={() => navigate(`/admin/requests/${x.id}`)}>
                  Review draft
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card className={s.ovTable}>
        <CardHeader title="By question type" />
        <div className={t.wrap + ' ' + s.bare}>
          <table className={t.table} aria-label="Requests by question type">
            <thead>
              <tr>
                <th>Type</th>
                <th className={s.r}>Raised</th>
                <th className={s.r}>KAI answered</th>
                <th className={s.r}>Staff resolved</th>
                <th className={s.r}>Still open</th>
                <th className={s.r}>Past SLA</th>
                <th className={s.r}>Avg time to close</th>
              </tr>
            </thead>
            <tbody>
              {types.map((r) => (
                <tr key={r.label} className={s.tr} onClick={onAll}>
                  <td>{r.label}</td>
                  <td className={s.r}>{fmtN(r.raised)}</td>
                  <td className={s.r}>{fmtN(r.kai)}</td>
                  <td className={s.r}>{fmtN(r.staff)}</td>
                  <td className={s.r}>{fmtN(r.open)}</td>
                  <td className={cx(s.r, r.late > 0 && 'text-danger')}>{fmtN(r.late)}</td>
                  <td className={s.r}>{r.days} days</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <div className={cx(s.ovPair, role.id === 'super' && s.ovPair2)}>
        <Card className={s.ovTable}>
          <CardHeader title="By team" />
          <div className={t.wrap + ' ' + s.bare}>
            <table className={t.table} aria-label="Open requests by team">
              <thead>
                <tr>
                  <th>Team</th>
                  <th className={s.r}>Open</th>
                  <th className={s.r}>Past SLA</th>
                  <th className={s.r}>Avg first response</th>
                </tr>
              </thead>
              <tbody>
                {teams.map((r) => (
                  <tr key={r.name}>
                    <td>{r.name}</td>
                    <td className={s.r}>{fmtN(r.open)}</td>
                    <td className={cx(s.r, r.late > 0 && 'text-danger')}>{fmtN(r.late)}</td>
                    <td className={s.r}>{r.first}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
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
                    <th className={s.r}>Still open</th>
                    <th className={s.r}>Past SLA</th>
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
