import { useState } from 'react';
import { PageHeader, Toast } from '@/components/controls';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { KpiCards, type Kpi } from '@/components/KpiCards';
import { IntelTabs, KaiBrief, ScopeChips, TCard, Table, useTab, type BriefItem } from '@/screens/admin/intel/IntelKit';
import { ADMIN_ROLES } from '@/screens/admin/adminRole';
import { editsAccess, accessChanged, hasModule, resetAccess, ROLE_ACCESS, setModule, useAccessVersion, type AdminModule } from '@/screens/admin/roleAccess';
import { Checkbox } from '@/components/Checkbox';
import { useAdminRole } from '@/screens/admin/adminRole';
import s from '@/screens/admin/intel/intel.module.css';
import { ALL_CHECKS, CHECKS, GATEWAY, SYSTEMS, checkHistory, checkStatus, gatewayFailing, retrySync, sendCheck, sysLog, taskOf, unmatchedNow, useSystems, verifyCheck } from './systemsStore';
import { shortName } from '@/screens/admin/assign/assignStore';
import { timeOf } from '@/screens/admin/targets/targetStore';

/* Live (simulated) systems and data checks: one source in systemsStore; the CIO's Today reads the same lists */
export { CHECKS, SYSTEMS };

/**
 * Admin · Systems and Access (CIO / CDO persona, Rubina's persona map, 17 Dec 2026). Who sees what (read straight from
 * roleAccess, so it always matches the sidebar), the connected systems and data checks. SAMPLE data.
 */
const MODULE_LABEL: [AdminModule, string][] = [
  ['academic', 'Academic'],
  ['exams', 'Examination'],
  ['fees', 'Fees'],
  ['budget', 'Budgeting'],
  ['admissions', 'Admissions'],
  ['rankings', 'Ranking'],
  ['support', 'Support'],
  ['students', 'Students'],
  ['faculty', 'Faculty'],
  ['events', 'Campus'],
  ['systems', 'Systems'],
  ['priorities', 'Priorities'],
  ['explore', 'Explore'],
  ['following', 'Following'],
  ['history', 'History'],
];
export const REQUESTS = [
  { rk: 'dept', m: 'fees' as AdminModule, who: 'Dr. Suresh Rao', role: 'Dean & HOD', wants: 'Fees for School of Computing students', why: 'To follow up on students with holds before exams' },
  { rk: 'exams', m: 'academic' as AdminModule, who: 'Dr. Meera Kulkarni', role: 'Exam Controller', wants: 'Attendance', why: 'Eligibility depends on attendance' },
  { rk: 'finance', m: 'admissions' as AdminModule, who: 'Ms. Priya Nair', role: 'Finance Head', wants: 'Admissions', why: 'To forecast next year’s fee income' },
];
const TABS = [
  { id: 'access' as const, label: 'Who sees what' },
  { id: 'systems' as const, label: 'Connected systems' },
  { id: 'data' as const, label: 'Data checks' },
];
type Tab = (typeof TABS)[number]['id'];

export function SystemsAccess() {
  const [tab, setTab] = useTab<Tab>(TABS.map((t) => t.id), 'access');
  const [toast, setToast] = useState<string | null>(null);
  const [done, setDone] = useState<string[]>([]);
  const [editing, setEditing] = useState(false);
  useAccessVersion();
  const me = useAdminRole();
  useSystems();
  const failing = SYSTEMS.filter((x) => x.status === 'fail' || x.status === 'warn' || x.status === 'retrying');
  const um = unmatchedNow();
  const retry = (name: string) => {
    retrySync(name, me.name);
    setToast(name === GATEWAY ? `Sync started for ${name}. When it succeeds KAI matches ${um.txns} payments and Finance’s figures update.` : `Sync started for ${name}.`);
  };
  const canEdit = editsAccess(me.key);
  const anyChanged = ADMIN_ROLES.some((r) => accessChanged(r.key));
  const act = (id: string, msg: string) => {
    setDone((d) => [...d, id]);
    setToast(msg);
  };

  const kpis: Kpi[] = [
    { label: 'Roles set up', icon: 'users', value: String(ADMIN_ROLES.length), meta: 'from Chairman to CIO' },
    { label: 'Systems connected', icon: 'refresh', value: `${SYSTEMS.length}`, meta: failing.length ? `${failing.length} failing or late` : 'All syncing', metaTone: failing.length ? 'danger' : 'success', tone: failing.length ? 'warning' : undefined },
    { label: 'Access requests', icon: 'shield', value: String(REQUESTS.length - done.filter((d) => d.startsWith('r')).length), meta: 'waiting for you' },
    { label: 'Data checks failing', icon: 'alert', value: String(CHECKS.length), meta: CHECKS.length ? 'blocks NIRF upload' : 'All checks pass' },
  ];
  const brief: BriefItem[] = [
    ...(gatewayFailing()
      ? [{ title: 'Payment gateway sync failed twice this morning', line: `${um.txns} payments since 06:10 are not matched to students, so Finance sees them as overdue.`, tone: 'danger' as const, cta: { label: 'Retry the sync', onClick: () => retry(GATEWAY) } }]
      : []),
    { title: `${REQUESTS.length} people asked for more access`, line: 'Each is checked against what their role needs. KAI suggests approving two and a narrower view for one.', tone: 'warning', cta: { label: 'Review requests', onClick: () => setTab('access') } },
    ...(CHECKS.length ? [{ title: CHECKS[0].field === 'Students enrolled (NIRF)' ? 'Students enrolled differs between the portal and AISHE' : `${CHECKS.length} data check${CHECKS.length > 1 ? 's' : ''} still failing`, line: CHECKS[0].field === 'Students enrolled (NIRF)' ? 'NIRF uses this number; a mismatch is a common reason for a lower score.' : CHECKS.map((c) => c.field).join(', '), cta: { label: 'See data checks', onClick: () => setTab('data') } }] : []),
  ];

  return (
    <div className={s.page}>
      <PageHeader title="Systems and Access" subtitle="Who sees what, connected systems and data quality" kaiLine={false} />
      <ScopeChips extra={<Badge tone="neutral">Sample data</Badge>} />
      <KpiCards items={kpis} label="Systems key figures" className={`${s.kpis} ${s.kpiHi}`} />
      <KaiBrief items={brief} note="From system logs, access rules and data checks" />
      <IntelTabs items={TABS} value={tab} onChange={setTab} label="Systems sections" />

      {tab === 'access' && (
        <>
          {canEdit && (
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              {anyChanged && (
                <Button size="sm" onClick={() => { resetAccess(); setToast('Access set back to the defaults.'); }}>
                  Reset to defaults
                </Button>
              )}
              <Button size="sm" variant={editing ? 'primary' : 'secondary'} icon={editing ? 'check' : 'edit'} onClick={() => { if (editing) setToast('Access saved. Each person sees the change the next time they open the portal.'); setEditing(!editing); }}>
                {editing ? 'Done' : 'Edit access'}
              </Button>
            </div>
          )}
          {!canEdit && <p className="body-sm text-secondary">You can see who has access. The Chairman and the CIO / CDO can change it.</p>}
          <TCard title="Who sees what" info="Each role sees only these modules in the sidebar, brief and search. Tabs inside a module can be narrower, for example the Vice-Chancellor sees outcomes but not the working pages. Every change is logged in the audit log.">
            <Table head={['Role', ...MODULE_LABEL.map(([, l]) => l)]} label="Modules by role">
              {ADMIN_ROLES.map((r) => (
                <tr key={r.key}>
                  <td style={{ minWidth: 220 }}>
                    <span className="label-md">{r.level}</span>
                    {accessChanged(r.key) && <> <Badge tone="info">Changed</Badge></>}
                    <br />
                    <span className="body-xs text-tertiary">{ROLE_ACCESS[r.key]?.why.split(':')[1]?.split('.')[0]?.trim() ?? r.title}</span>
                  </td>
                  {MODULE_LABEL.map(([m]) => (
                    <td key={m} style={{ textAlign: 'center' }} aria-label={hasModule(r.key, m) ? 'Yes' : 'No'}>
                      {editing ? (
                        <Checkbox aria-label={`${r.level} sees ${m}`} checked={hasModule(r.key, m)} onChange={(e) => setModule(r.key, m, e.target.checked)} />
                      ) : hasModule(r.key, m) ? (
                        <Icon name="check" size={16} className="text-success" />
                      ) : (
                        <span className="text-tertiary">–</span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </Table>
          </TCard>
          <TCard title="Access requests">
            <Table head={['Who', 'Asks to see', 'Why', '']} label="Access requests">
              {REQUESTS.map((q, i) => {
                const id = `r${i}`;
                return (
                  <tr key={q.who}>
                    <td>
                      {q.who} <span className="body-xs text-tertiary">· {q.role}</span>
                    </td>
                    <td>{q.wants}</td>
                    <td className="body-sm">{q.why}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      {done.includes(id) ? (
                        <Badge tone="success">Done</Badge>
                      ) : (
                        <>
                          <Button size="sm" variant="primary" onClick={() => { setModule(q.rk, q.m, true); act(id, `${q.who} can now see ${q.wants.toLowerCase()}. The ${q.role} row above is updated and the change is in the audit log.`); }}>
                            Approve
                          </Button>{' '}
                          <Button size="sm" onClick={() => act(id, `Declined. ${q.who} gets a note with the reason.`)}>
                            Decline
                          </Button>
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
            </Table>
          </TCard>
        </>
      )}

      {tab === 'systems' && (
        <TCard title="Connected systems">
          <Table head={['System', 'Brings in', 'Last sync', 'Status', '']} label="Connected systems">
            {SYSTEMS.map((x) => (
              <tr key={x.name}>
                <td>
                  {x.name}
                  {sysLog(x.name).length > 0 && <div className="body-xs text-tertiary">{sysLog(x.name).map((e) => `${timeOf(e.at)} · ${e.who.split(',')[0]}: ${e.what}`).join(' · ')}</div>}
                </td>
                <td className="body-sm">{x.what}</td>
                <td className="body-sm">{x.last}</td>
                <td>
                  <Badge tone={x.status === 'ok' ? 'success' : x.status === 'fail' ? 'danger' : x.status === 'retrying' ? 'info' : 'warning'}>{x.status === 'ok' ? 'Working' : x.status === 'fail' ? 'Failing' : x.status === 'retrying' ? 'Retrying…' : 'Late'}</Badge>
                </td>
                <td>{(x.status === 'fail' || x.status === 'warn') && <Button size="sm" onClick={() => retry(x.name)}>Retry</Button>}</td>
              </tr>
            ))}
          </Table>
        </TCard>
      )}

      {tab === 'data' && (
        <TCard title="Data checks" info="Send to owner creates a task in the owner’s Tasks. When they mark it fixed, Verify data re-runs the check; a passing check updates the figures it was holding back.">
          <Table head={['Field', 'What is wrong', 'Owner', 'Status', '']} label="Data checks">
            {ALL_CHECKS.map((c) => {
              const st = checkStatus(c.id);
              const t = taskOf(c.id);
              const hist = checkHistory(c.id);
              return (
                <tr key={c.id}>
                  <td>{c.field}</td>
                  <td className="body-sm">
                    {st === 'resolved' ? <s>{c.issue}</s> : c.issue}
                    {hist.length > 0 && (
                      <details>
                        <summary className="body-xs text-secondary">{`History (${hist.length})`}</summary>
                        <ul className="body-xs text-tertiary">
                          {hist.map((e, i) => (
                            <li key={i}>{`${timeOf(e.at)} · ${e.who.split(',')[0]}: ${e.what}`}</li>
                          ))}
                        </ul>
                      </details>
                    )}
                  </td>
                  <td>
                    {c.owner}
                    <div className="body-xs text-tertiary">{shortName(c.ownerKey)}</div>
                  </td>
                  <td>
                    <Badge tone={st === 'resolved' ? 'success' : st === 'fixed' ? 'info' : st === 'sent' ? 'warning' : 'danger'}>{st === 'resolved' ? 'Resolved' : st === 'fixed' ? 'Fixed by owner · verify' : st === 'sent' ? `In ${shortName(c.ownerKey).split(' ').slice(-1)[0]}’s Tasks` : 'Failing'}</Badge>
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    {st === 'resolved' ? null : (
                      <>
                        {st === 'open' && (
                          <Button size="sm" onClick={() => { sendCheck(c.id, me.key); setToast(`Sent to ${shortName(c.ownerKey)} as a task in Tasks, with the records to fix.`); }}>
                            Send to owner
                          </Button>
                        )}
                        {t && st === 'sent' && (
                          <Button size="sm" variant="secondary" to={`/admin/assigned/${t.id}`}>
                            Open task
                          </Button>
                        )}{' '}
                        <Button size="sm" variant={st === 'fixed' ? 'primary' : 'secondary'} onClick={() => setToast(verifyCheck(c.id, me.name) ? `Check passes. ${c.fixed}.` : 'Still failing: the records are not fixed yet. See the history.')}>
                          Verify data
                        </Button>
                      </>
                    )}
                  </td>
                </tr>
              );
            })}
          </Table>
        </TCard>
      )}
      {toast && <Toast tone="success" message={toast} onClose={() => setToast(null)} />}
    </div>
  );
}
