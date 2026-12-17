import { Fragment, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { InfoTip } from '@/components/InfoTip';
import { Avatar, Badge, IconButton, type BadgeTone } from '@/components/primitives';
import { EmptyState, Input, PageHeader } from '@/components/controls';
import { useKaiLauncher } from '@/layout/KaiContext';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { MENTEES, STATUS_LABEL, type InternState, type Mentee, type MenteeStatus, type ResumeState } from '@/data/placements.sample';
import { NEXT_SESSIONS, PLACEMENT_ALERTS, isInterning } from '@/data/placements.overview.sample';
import t from '@/components/table.module.css';
import s from './placements.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

type Filter = 'all' | MenteeStatus | 'interning' | 'at-risk';

const FILTERS: { id: Filter; label: string; test: (m: Mentee) => boolean }[] = [
  { id: 'all', label: 'All', test: () => true },
  { id: 'placed', label: 'Placed', test: (m) => m.status === 'placed' },
  { id: 'interviewing', label: 'Interviewing', test: (m) => m.status === 'interviewing' },
  { id: 'searching', label: 'Still searching', test: (m) => m.status === 'searching' },
  { id: 'not-eligible', label: 'Not eligible', test: (m) => m.status === 'not-eligible' },
  { id: 'not-registered', label: 'Not registered', test: (m) => m.status === 'not-registered' },
  { id: 'interning', label: 'Interning now', test: isInterning },
  { id: 'on-hold', label: 'On hold', test: (m) => m.status === 'on-hold' },
  { id: 'at-risk', label: 'At risk', test: (m) => !!m.atRisk },
];

const STATUS_BADGE: Record<MenteeStatus, BadgeTone> = { placed: 'success', interviewing: 'info', searching: 'warning', 'not-eligible': 'danger', 'not-registered': 'neutral', 'on-hold': 'neutral' };
const INTERN: Record<Exclude<InternState, 'none'>, { label: string; tone: BadgeTone }> = {
  'on-track': { label: 'On track', tone: 'success' },
  'log-overdue': { label: 'Log overdue', tone: 'danger' },
  done: { label: 'Done', tone: 'neutral' },
};
const RESUME: Record<ResumeState, { label: string; tone: BadgeTone }> = {
  approved: { label: 'Approved', tone: 'success' },
  'in-review': { label: 'In review', tone: 'warning' },
  missing: { label: 'Missing', tone: 'danger' },
};
const APPS = ['Applied', 'Shortlisted', 'Interviews', 'Offers'];

export function MyMentees() {
  usePageBreadcrumb('Placements / My mentees');
  useKaiLauncher(
    useMemo(
      () => ({
        context: 'About your mentees',
        suggestions: ['Which mentees haven’t applied this month?', 'Summarise Arjun Nair’s season so far'] as [string, string],
      }),
      [],
    ),
  );
  const [params, setParams] = useSearchParams();
  const filter = (FILTERS.find((f) => f.id === params.get('filter'))?.id ?? 'all') as Filter;
  const openId = params.get('open');
  const [q, setQ] = useState('');

  const setParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  const test = FILTERS.find((f) => f.id === filter)!.test;
  const needle = q.trim().toLowerCase();
  const rows = MENTEES.filter(test).filter((m) => !needle || `${m.name} ${m.roll} ${m.programme}`.toLowerCase().includes(needle));

  const download = () => {
    const head = ['Name', 'Roll', 'Programme', 'Status', 'At risk', 'Applied', 'Shortlisted', 'Interviews', 'Offers', 'Best offer', 'Internship', 'Resume', 'Readiness'];
    const lines = rows.map((m) => [
      m.name,
      m.roll,
      m.programme,
      STATUS_LABEL[m.status],
      m.atRisk ?? '',
      ...m.apps,
      m.bestOffer ? `${m.bestOffer.company} ${m.bestOffer.ctc}` : '',
      m.internship?.company ?? '',
      RESUME[m.resume.state].label,
      `${m.readiness}%`,
    ]);
    const csv = [head, ...lines].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = 'my-mentees.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const alerts = PLACEMENT_ALERTS.length;

  return (
    <div className={s.page}>
      <PageHeader
        title="My mentees"
        subtitle={`${MENTEES.length} mentees · 2026-27 season`}
        actions={
          <Button icon="download" onClick={download}>
            Download list
          </Button>
        }
      />

      {alerts > 0 && (
        <Link to="/placements" className={s.alertStrip}>
          <span className={cx(s.tile, s.tileDanger)}>
            <Icon name="alert" size={14} />
          </span>
          <span className="label-md text-primary">{alerts} alerts from the placement office</span>
          <span className={s.spacer} />
          <span className="label-sm text-link">View</span>
        </Link>
      )}

      <div className={s.chips} role="group" aria-label="Filter mentees">
        {FILTERS.map((f) => {
          const n = MENTEES.filter(f.test).length;
          const on = f.id === filter;
          return (
            <button key={f.id} type="button" aria-pressed={on} className={cx('label-sm', s.chip, on && s.chipOn)} onClick={() => setParam('filter', f.id === 'all' ? null : f.id)}>
              {f.label}
              <span className={cx(s.chipCount, 'tabular')}>{n}</span>
            </button>
          );
        })}
      </div>

      <section className={s.tableCard} aria-label="Mentee list">
        <div className={s.tableTools}>
          <Input icon="search" aria-label="Search mentees" placeholder="Search name or roll" value={q} onChange={(e) => setQ(e.target.value)} width={280} />
          <span className="body-xs text-tertiary">
            {rows.length} of {MENTEES.length}
          </span>
        </div>
        {rows.length ? (
          <div className={s.tableScroll}>
            <table className={t.table}>
              <thead>
                <tr>
                  <th>Mentee</th>
                  <th>
                    <span className={s.thTip}>
                      Status
                      <InfoTip label="About the status column" size={14}>
                        Dream lock: placed in a Dream company, no more drives. One offer: one offer per student rule applies.
                      </InfoTip>
                    </span>
                  </th>
                  <th>
                    <span className={s.thTip}>
                      Applications
                      <InfoTip label="About the application counts" size={14}>
                        Applied · Shortlisted · Interviews · Offers
                      </InfoTip>
                    </span>
                  </th>
                  <th>Interview</th>
                  <th>Best offer</th>
                  <th>Internship</th>
                  <th>Resume</th>
                  <th>Readiness</th>
                  <th aria-label="Open" />
                </tr>
              </thead>
              <tbody>
                {rows.map((m) => {
                  const open = openId === m.id;
                  return (
                    <Fragment key={m.id}>
                      <tr className={cx(t.clickable, open && t.selected)} onClick={() => setParam('open', open ? null : m.id)}>
                        <td>
                          <span className={s.menteeCell}>
                            <Avatar initials={m.initials} size="sm" />
                            <span className={s.personText}>
                              <span className="label-md text-primary">{m.name}</span>
                              <span className="body-xs text-tertiary">
                                {m.roll} · {m.programme}
                              </span>
                            </span>
                          </span>
                        </td>
                        <td>
                          <span className={s.statusCell}>
                            <span className={cx(s.inline, s.nowrap)}>
                              <Badge tone={STATUS_BADGE[m.status]}>{STATUS_LABEL[m.status]}</Badge>
                              {m.atRisk && (
                                <InfoTip label={`At risk: ${m.name}`} size={14} className={s.riskTip}>
                                  {m.atRisk}
                                </InfoTip>
                              )}
                            </span>
                            {(m.dreamLock || m.oneOffer) && (
                              <span className={cx(s.inline, s.nowrap)}>
                                {m.dreamLock && <span className={s.mini}>Dream lock</span>}
                                {m.oneOffer && <span className={s.mini}>One offer</span>}
                              </span>
                            )}
                          </span>
                        </td>
                        <td>
                          <span className={s.apps} aria-label={APPS.map((a, i) => `${a} ${m.apps[i]}`).join(', ')}>
                            {m.apps.map((n, i) => (
                              <span key={APPS[i]} className={cx(s.appBox, n === 0 && s.appZero, i === 3 && n > 0 && s.appOffer)} title={APPS[i]}>
                                {n}
                              </span>
                            ))}
                          </span>
                        </td>
                        <td>
                          {m.nextInterview ? (
                            <span className={s.personText}>
                              <span className="label-sm text-primary">{m.nextInterview.company}</span>
                              <span className={cx('body-xs text-tertiary', s.nowrap)}>{m.nextInterview.when}</span>
                            </span>
                          ) : (
                            <span className="text-tertiary">—</span>
                          )}
                        </td>
                        <td>
                          {m.bestOffer ? (
                            <span className={s.personText}>
                              <span className={s.inline}>
                                <span className="label-sm text-primary">{m.bestOffer.company}</span>
                                <Badge tone={m.bestOffer.tier === 'Dream' ? 'ai' : 'info'}>{m.bestOffer.tier}</Badge>
                              </span>
                              <span className="body-xs text-tertiary tabular">{m.bestOffer.ctc}</span>
                            </span>
                          ) : (
                            <span className="text-tertiary">—</span>
                          )}
                        </td>
                        <td>
                          {m.internship && m.internship.state !== 'none' ? (
                            <span className={s.personText}>
                              <span className="label-sm text-primary">{m.internship.company}</span>
                              <Badge tone={INTERN[m.internship.state].tone}>{INTERN[m.internship.state].label}</Badge>
                            </span>
                          ) : (
                            <span className="text-tertiary">—</span>
                          )}
                        </td>
                        <td>
                          <span className={s.statusCell}>
                            <Badge tone={RESUME[m.resume.state].tone}>{RESUME[m.resume.state].label}</Badge>
                            {m.resume.version && <span className="body-xs text-tertiary">{m.resume.version}</span>}
                          </span>
                        </td>
                        <td>
                          <span className={s.ready}>
                            <span className={s.readyTrack}>
                              <span className={cx(s.readyFill, m.readiness < 50 ? s.fillDanger : m.readiness < 70 && s.fillWarn)} style={{ width: `${m.readiness}%` }} />
                            </span>
                            <span className="label-sm text-primary tabular">{m.readiness}%</span>
                          </span>
                        </td>
                        <td>
                          <IconButton
                            icon={open ? 'chevron-up' : 'eye'}
                            aria-label={open ? `Close ${m.name}` : `Open ${m.name}`}
                            aria-expanded={open}
                            onClick={(e) => {
                              e.stopPropagation();
                              setParam('open', open ? null : m.id);
                            }}
                          />
                        </td>
                      </tr>
                      {open && (
                        <tr className={s.detailRow}>
                          <td colSpan={9}>
                            <MenteeDetail m={m} />
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState icon="search" title="No mentees match" action={<Button onClick={() => (setQ(''), setParam('filter', null))}>Clear filters</Button>} />
        )}
      </section>
    </div>
  );
}

/* ── Inline mentee record under the row (no pop-up) ── */
function MenteeDetail({ m }: { m: Mentee }) {
  const session = NEXT_SESSIONS.find((x) => x.menteeId === m.id);
  const facts: { label: string; value: string }[] = [
    { label: 'Status', value: STATUS_LABEL[m.status] + (m.atRisk ? ` · ${m.atRisk}` : '') },
    { label: 'Applications', value: APPS.map((a, i) => `${m.apps[i]} ${a.toLowerCase()}`).join(' · ') },
    { label: 'Best offer', value: m.bestOffer ? `${m.bestOffer.company} · ${m.bestOffer.tier} · ${m.bestOffer.ctc}` : 'None yet' },
    { label: 'Internship', value: m.internship ? `${m.internship.company} · ${INTERN[m.internship.state as Exclude<InternState, 'none'>]?.label ?? ''}` : 'None' },
    { label: 'Resume', value: `${RESUME[m.resume.state].label}${m.resume.version ? ` · ${m.resume.version}` : ''}` },
    { label: 'Next session', value: session ? `${session.day}, ${session.time} · ${session.topic}` : 'Not booked' },
  ];
  return (
    <div className={s.detail}>
      <dl className={s.factGrid}>
        {facts.map((f) => (
          <div key={f.label}>
            <dt className="caption-overline text-tertiary">{f.label}</dt>
            <dd className="body-sm text-primary">{f.value}</dd>
          </div>
        ))}
      </dl>
      <div className={s.detailActions}>
        <Button size="sm" icon="calendar" to="/placements/guidance">
          Book a session
        </Button>
        {m.internship && (
          <Button size="sm" icon="task" to="/placements/internships">
            Weekly logs
          </Button>
        )}
      </div>
    </div>
  );
}
