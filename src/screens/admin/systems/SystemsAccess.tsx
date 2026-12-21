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
export const SYSTEMS = [
  { name: 'Student information system', what: 'Students, programmes, enrolment', status: 'ok', last: '06:00 today' },
  { name: 'Learning management system', what: 'Courses, assignments, attendance', status: 'ok', last: '06:05 today' },
  { name: 'Payment gateway (Razorpay)', what: 'Fee payments and refunds', status: 'fail', last: 'Failed 06:10 and 07:10' },
  { name: 'Finance ledger (Tally)', what: 'Budget and spend', status: 'ok', last: 'Yesterday 23:00' },
  { name: 'Admissions CRM', what: 'Enquiries and applications', status: 'warn', last: '2 days ago' },
  { name: 'Library and research (Scopus)', what: 'Publications for NIRF', status: 'ok', last: 'Mon 02:00' },
];
export const REQUESTS = [
  { rk: 'dept', m: 'fees' as AdminModule, who: 'Dr. Suresh Rao', role: 'Dean & HOD', wants: 'Fees for School of Computing students', why: 'To follow up on students with holds before exams' },
  { rk: 'exams', m: 'academic' as AdminModule, who: 'Dr. Meera Kulkarni', role: 'Exam Controller', wants: 'Attendance', why: 'Eligibility depends on attendance' },
  { rk: 'finance', m: 'admissions' as AdminModule, who: 'Ms. Priya Nair', role: 'Finance Head', wants: 'Admissions', why: 'To forecast next year’s fee income' },
];
export const CHECKS = [
  { field: 'Students enrolled (NIRF)', issue: 'Portal says 2,265; AISHE return says 2,198', owner: 'Registrar office' },
  { field: 'PhD graduates 2025', issue: '14 records without a thesis date', owner: 'Research office' },
  { field: 'Placement salaries', issue: '61 offers missing a salary figure', owner: 'Placement cell' },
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
  const canEdit = editsAccess(me.key);
  const anyChanged = ADMIN_ROLES.some((r) => accessChanged(r.key));
  const act = (id: string, msg: string) => {
    setDone((d) => [...d, id]);
    setToast(msg);
  };

  const kpis: Kpi[] = [
    { label: 'Roles set up', icon: 'users', value: String(ADMIN_ROLES.length), meta: 'from Chairman to CIO' },
    { label: 'Systems connected', icon: 'refresh', value: `${SYSTEMS.length}`, meta: '1 failing', metaTone: 'danger', tone: 'warning' },
    { label: 'Access requests', icon: 'shield', value: String(REQUESTS.length - done.filter((d) => d.startsWith('r')).length), meta: 'waiting for you' },
    { label: 'Data checks failing', icon: 'alert', value: String(CHECKS.length), meta: 'blocks NIRF upload' },
  ];
  const brief: BriefItem[] = [
    { title: 'Payment gateway sync failed twice this morning', line: '361 payments since 06:10 are not matched to students, so Finance sees them as overdue.', tone: 'danger', cta: { label: 'Retry the sync', onClick: () => setToast('Sync started. KAI will tell Finance once payments are matched.') } },
    { title: `${REQUESTS.length} people asked for more access`, line: 'Each is checked against what their role needs. KAI suggests approving two and a narrower view for one.', tone: 'warning', cta: { label: 'Review requests', onClick: () => setTab('access') } },
    { title: 'Students enrolled differs between the portal and AISHE', line: 'NIRF uses this number; a mismatch is a common reason for a lower score.', cta: { label: 'See data checks', onClick: () => setTab('data') } },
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
                <td>{x.name}</td>
                <td className="body-sm">{x.what}</td>
                <td className="body-sm">{x.last}</td>
                <td>
                  <Badge tone={x.status === 'ok' ? 'success' : x.status === 'fail' ? 'danger' : 'warning'}>{x.status === 'ok' ? 'Working' : x.status === 'fail' ? 'Failing' : 'Late'}</Badge>
                </td>
                <td>{x.status !== 'ok' && <Button size="sm" onClick={() => setToast(`Sync started for ${x.name}.`)}>Retry</Button>}</td>
              </tr>
            ))}
          </Table>
        </TCard>
      )}

      {tab === 'data' && (
        <TCard title="Data checks failing">
          <Table head={['Field', 'What is wrong', 'Owner', '']} label="Data checks">
            {CHECKS.map((c, i) => {
              const id = `c${i}`;
              return (
                <tr key={c.field}>
                  <td>{c.field}</td>
                  <td className="body-sm">{c.issue}</td>
                  <td>{c.owner}</td>
                  <td>
                    {done.includes(id) ? (
                      <Badge tone="success">Sent</Badge>
                    ) : (
                      <Button size="sm" onClick={() => act(id, `Sent to ${c.owner} with the records to fix.`)}>
                        Send to owner
                      </Button>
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
