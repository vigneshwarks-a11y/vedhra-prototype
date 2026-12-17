import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Badge } from '@/components/primitives';
import { Card, CardHeader, StatStrip } from '@/components/composites';
import { EmptyState, PageHeader, SegmentedControl, SelectField, Toast } from '@/components/controls';
import { useKaiLauncher } from '@/layout/KaiContext';
import { alumni, DEPT_NAME, DEPTS, NETWORK_COUNT, OPEN_TO, loadConnections, replyLine, saveConnections, type Alumnus, type Connection, type Dept, type OpenTo } from '@/data/student/alumni.sample';
import s from './alumni.module.css';

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');
const MY_DEPT: Dept = 'CSE';
const MY_BATCH = 2027;
const LAUNCHER = { context: 'About the alumni network', suggestions: ['Which seniors work in backend roles?', 'Find CSE alumni at Razorpay'] as [string, string] };


/**
 * Career · Alumni Network (route /student/startups). Ken alumni who opted in to hear from students, grouped by batch
 * or by department so a student can find seniors easily. A student sends a request to connect (through the alumni
 * office, with a purpose and a note, optionally asking for an online meeting). Once connected, they book an online
 * meeting in a slot from their timetable. Alumni see name, department, batch and the note, never marks.
 */
export function AlumniNetwork() {
  useKaiLauncher(LAUNCHER);
  const navigate = useNavigate();
  const [conns, setConns] = useState<Connection[]>(loadConnections);
  useEffect(() => saveConnections(conns), [conns]);

  const [q, setQ] = useState('');
  const [dept, setDept] = useState<'All' | Dept>('All');
  const [batch, setBatch] = useState<string>('All');
  const [openTo, setOpenTo] = useState<'All' | OpenTo>('All');
  const [group, setGroup] = useState<'batch' | 'dept'>('batch');
  const [toast, setToast] = useState<{ msg: string; undo?: () => void } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);

  const batches = useMemo(() => [...new Set(alumni.map((a) => a.batch))].sort((a, b) => b - a), []);
  const connOf = (id: string) => conns.find((c) => c.alumnusId === id && c.status !== 'Declined');
  const byId = (id: string) => alumni.find((a) => a.id === id);

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return alumni.filter(
      (a) =>
        (dept === 'All' || a.dept === dept) &&
        (batch === 'All' || String(a.batch) === batch) &&
        (openTo === 'All' || a.openTo.includes(openTo)) &&
        (!t || `${a.name} ${a.company} ${a.role} ${a.city} ${a.dept} ${DEPT_NAME[a.dept]} ${a.batch}`.toLowerCase().includes(t)),
    );
  }, [q, dept, batch, openTo]);

  const groups = useMemo(() => {
    if (group === 'batch') {
      return batches.map((b) => ({ key: String(b), title: `Batch of ${b}`, meta: `${MY_BATCH - b} ${MY_BATCH - b === 1 ? 'year' : 'years'} senior to you`, rows: list.filter((a) => a.batch === b) })).filter((g) => g.rows.length);
    }
    return DEPTS.map((d) => ({ key: d, title: DEPT_NAME[d], meta: d === MY_DEPT ? 'your department' : '', rows: [...list.filter((a) => a.dept === d)].sort((a, b) => b.batch - a.batch) })).filter((g) => g.rows.length);
  }, [group, list, batches]);

  const withdraw = (c: Connection) => {
    setConns((all) => all.filter((x) => x.id !== c.id));
    setToast({ msg: 'Request withdrawn', undo: () => setConns((all) => [...all, c]) });
  };
  const connected = conns.filter((c) => c.status === 'Connected');
  const meetings = conns.filter((c) => c.meeting);
  const filtered = dept !== 'All' || batch !== 'All' || openTo !== 'All' || q.trim() !== '';

  const action = (a: Alumnus) => {
    const c = connOf(a.id);
    if (!c)
      return (
        <Button size="sm" onClick={() => navigate(`/student/kai/connect-${a.id}`)}>
          Request to connect
        </Button>
      );
    if (c.status === 'Pending')
      return (
        <span className={s.actionRow}>
          <Badge tone="info">Request sent</Badge>
          <Button size="sm" onClick={() => withdraw(c)} aria-label={`Withdraw request to ${a.name}`}>
            Withdraw
          </Button>
        </span>
      );
    return c.meeting ? (
      <span className={s.actionRow}>
        <Badge tone="success">Meeting · {c.meeting.when}</Badge>
      </span>
    ) : (
      <span className={s.actionRow}>
        <Badge tone="success">Connected</Badge>
        <Button size="sm" variant="primary" icon="video" onClick={() => navigate(`/student/kai/meet-${a.id}`)}>
          Book online meeting
        </Button>
      </span>
    );
  };

  return (
    <div className={s.page}>
      <PageHeader title="Alumni Network" subtitle="Find seniors from Ken by batch and department, send a request to connect, and meet them online." />

      <StatStrip
        label="Alumni network"
        stats={[
          { label: 'Alumni you can reach', value: String(alumni.length), meta: `opted in, of ${NETWORK_COUNT.toLocaleString('en-IN')} alumni` },
          { label: 'From your department', value: String(alumni.filter((a) => a.dept === MY_DEPT).length), meta: `${DEPT_NAME[MY_DEPT]}` },
          { label: 'Your connections', value: String(connected.length), meta: (() => { const n = conns.filter((c) => c.status === 'Pending').length; return `${n} ${n === 1 ? 'request' : 'requests'} waiting`; })() },
          { label: 'Online meetings', value: String(meetings.length), meta: meetings[0]?.meeting ? `next ${meetings[0].meeting.when}` : 'none booked yet' },
        ]}
      />

      <div className={s.columns}>
        <Card className={s.dirCard} aria-labelledby="al-dir">
          <div className={s.dirHead}>
            <div className={s.dirTitle}>
              <CardHeader id="al-dir" title="Alumni directory" />
              <SegmentedControl
                label="Group alumni by"
                value={group}
                onChange={setGroup}
                items={[
                  { id: 'batch', label: 'By batch' },
                  { id: 'dept', label: 'By department' },
                ]}
              />
            </div>
            <input className={cx('body-sm', s.search)} type="search" placeholder="Search by name, company, role or city" aria-label="Search alumni" value={q} onChange={(e) => setQ(e.target.value)} />
            <div className={s.deptChips} role="group" aria-label="Filter by department">
              {(['All', ...DEPTS] as const).map((d) => {
                const n = d === 'All' ? alumni.length : alumni.filter((a) => a.dept === d).length;
                return (
                  <button key={d} type="button" aria-pressed={dept === d} className={cx('label-sm', s.chip, dept === d && s.chipOn)} onClick={() => setDept(d)}>
                    {d === 'All' ? 'All departments' : d}
                    <span className={cx('body-xs tabular', s.chipCount)}>{n}</span>
                  </button>
                );
              })}
            </div>
            <div className={s.selects}>
              <SelectField label="Batch" size="sm" value={batch} onChange={setBatch} active={batch !== 'All'} options={[{ value: 'All', label: 'All batches' }, ...batches.map((b) => ({ value: String(b), label: `Batch of ${b}` }))]} />
              <SelectField<'All' | OpenTo> label="Open to" size="sm" value={openTo} onChange={setOpenTo} active={openTo !== 'All'} options={[{ value: 'All', label: 'Open to anything' }, ...OPEN_TO.map((o) => ({ value: o, label: o }))]} />
              <span className="body-xs text-secondary">
                {list.length} {list.length === 1 ? 'alumnus' : 'alumni'}
                {filtered && (
                  <>
                    {' · '}
                    <button
                      type="button"
                      className={cx('label-sm text-link', s.linkBtn)}
                      onClick={() => {
                        setQ('');
                        setDept('All');
                        setBatch('All');
                        setOpenTo('All');
                      }}
                    >
                      Clear filters
                    </button>
                  </>
                )}
              </span>
            </div>
          </div>

          {groups.length === 0 ? (
            <div className={s.empty}>
              <EmptyState icon="search" title="No alumni match" body="Try another batch or department, or clear the search." />
            </div>
          ) : (
            groups.map((g) => (
              <section key={g.key} className={s.group} aria-labelledby={`al-g-${g.key}`}>
                <h3 id={`al-g-${g.key}`} className={s.groupHead}>
                  <span className="label-md text-primary">{g.title}</span>
                  <span className="body-xs text-secondary">
                    {g.rows.length} {g.rows.length === 1 ? 'alumnus' : 'alumni'}
                    {g.meta ? ` · ${g.meta}` : ''}
                  </span>
                </h3>
                <ul className={s.rows}>
                  {g.rows.map((a) => (
                    <li key={a.id} className={s.row}>
                      <span className={cx('label-sm', s.initials)} aria-hidden="true">
                        {a.initials}
                      </span>
                      <span className={s.grow}>
                        <span className={s.nameLine}>
                          <span className="label-md text-primary">{a.name}</span>
                          <span className="body-xs text-secondary">
                            {a.dept} · {a.batch}
                          </span>
                        </span>
                        <span className="body-sm text-primary">
                          {a.role} · {a.company} · <span className="text-secondary">{a.city}</span>
                        </span>
                        {a.common && <span className="body-xs text-ai">{a.common}</span>}
                        <span className={s.tags}>
                          {a.openTo.map((o) => (
                            <span key={o} className={cx('body-xs', s.tag)}>
                              {o}
                            </span>
                          ))}
                          <span className="body-xs text-tertiary">replies in about {a.replies} · {replyLine(a)}</span>
                        </span>
                      </span>
                      <span className={s.action}>{action(a)}</span>
                    </li>
                  ))}
                </ul>
              </section>
            ))
          )}
        </Card>

        <div className={s.side}>
          <Card aria-labelledby="al-meet">
            <div className={s.stack}>
              <CardHeader id="al-meet" title="Upcoming online meetings" />
              {meetings.length === 0 ? (
                <p className="body-sm text-secondary">None yet.</p>
              ) : (
                <ul className={s.list}>
                  {meetings.map((c) => {
                    const a = byId(c.alumnusId);
                    return (
                      <li key={c.id} className={s.listRow}>
                        <span className={s.grow}>
                          <span className="label-md text-primary">{a?.name}</span>
                          <span className="body-xs text-secondary">
                            {c.meeting!.when} · {c.meeting!.length} · {c.meeting!.platform}
                          </span>
                          <span className="body-xs text-tertiary">{c.meeting!.link}</span>
                        </span>
                        <Button size="sm" variant="primary" icon="video" onClick={() => window.open(`https://${c.meeting!.link}`, '_blank', 'noopener')} aria-label={`Join the meeting with ${a?.name}`}>
                          Join
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </Card>

          <Card aria-labelledby="al-req">
            <div className={s.stack}>
              <CardHeader id="al-req" title="Your requests" />
              {conns.length === 0 ? (
                <p className="body-sm text-secondary">No requests yet.</p>
              ) : (
                <ul className={s.list}>
                  {conns.map((c) => {
                    const a = byId(c.alumnusId);
                    return (
                      <li key={c.id} className={s.listRow}>
                        <span className={s.grow}>
                          <span className="label-md text-primary">{a?.name ?? 'Alumnus'}</span>
                          <span className="body-xs text-secondary">
                            {a ? `${a.dept} ${a.batch} · ` : ''}
                            {c.purpose} · sent {c.sent}
                            {c.meetingAsked && !c.meeting ? ' · asked for a call' : ''}
                          </span>
                          {c.reply && <span className="body-xs text-primary">“{c.reply}”</span>}
                        </span>
                        <Badge tone={c.status === 'Connected' ? 'success' : c.status === 'Declined' ? 'neutral' : 'info'}>{c.status === 'Pending' ? 'Waiting' : c.status}</Badge>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </Card>
        </div>
      </div>

      {toast && <Toast message={toast.msg} tone="success" action={toast.undo ? { label: 'Undo', onClick: () => (toast.undo?.(), setToast(null)) } : undefined} onClose={closeToast} />}
    </div>
  );
}
