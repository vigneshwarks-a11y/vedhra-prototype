import { Fragment, useMemo, useState } from 'react';
import { Icon } from '@/components/Icon';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { ActionBar } from '@/screens/admin/kit/ActionBar';
import { ActionPanel } from '@/screens/admin/kit/ActionPanel';
import { RowActions, RowActionPanel, useRowActions } from '@/screens/admin/kit/RowActions';
import { useActionHost } from '@/screens/admin/kit/useActionHost';
import { useAdminRole } from '@/screens/admin/adminRole';
import { InfoTip } from '@/components/controls';
import { attendanceActions, unmarkedAction } from './attendanceActions';
import { Avatar, Badge } from '@/components/primitives';
import tb from '@/components/table.module.css';
import { PageHeader, Tabs } from '@/components/controls';
import { StatStrip } from '@/components/composites';
import { facultyById, useCampus } from '@/store/campus';
import { Pager, usePaged } from '@/components/Pager';
import { CohortFilters, useCohort } from '../people/cohort';
import { useCredits } from '@/store/attendance';
import { useApprovals, yesLabel, type Approval } from '@/screens/admin/approvals/store';
import { UNMARKED, attendanceRows, band, creditable, pctText, type AttRow } from './attendanceRows';
import p from '../people/people.module.css';
import a from './academics.module.css';
import { SectionTabs } from '@/screens/admin/intel/IntelKit';

type Tab = 'short' | 'all';

/**
 * HOD · Academics · Attendance (/admin/academics/attendance). Everyone below 75% in a Psychology course, with
 * the OD, leave and condonation cases behind each. Crediting approved OD or leave corrects the figure the
 * teacher sees in My Students. One “… with KAI” button: act on the shortage list.
 */
export function DeptAttendance() {
  useCredits();
  const approvals = useApprovals();
  const [tab, setTab] = useState<Tab>('short');
  const navigate = useNavigate();
  const host = useActionHost();
  const ctl = useRowActions(host);
  const role = useAdminRole();
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [unmarkedOpen, setUnmarkedOpen] = useState(false);
  const openRow = (r: AttRow) => navigate(`/admin/academics/attendance/${r.studentId}/${r.course}`);

  const { students } = useCampus();
  const { cohort, setCohort, matches } = useCohort();
  // Semester from the student record; the roll's cohort year if there's no record
  const semOf = (r: AttRow) => students.find((x) => x.id === r.studentId)?.semester ?? 0;
  const rows = attendanceRows();
  const short = rows.filter((r) => band(r) !== 'ok');
  const inTab = (tab === 'short' ? short : rows).map((r) => ({
    r,
    roll: r.roll,
    semester: semOf(r),
  }));
  const shown = inTab
    .filter(matches)
    .map((x) => x.r)
    .sort((x, y) => x.pct - y.pct || x.name.localeCompare(y.name));
  const paged = usePaged(shown, [tab, cohort]);
  const picked = shown.filter((r) => sel.has(r.key) && band(r) !== 'ok');
  const rowsOn = paged.rows.filter((r) => band(r) !== 'ok');
  const pageOn = rowsOn.length > 0 && rowsOn.every((r) => sel.has(r.key));
  const unmarkedItem = useMemo(() => unmarkedAction(), []);
  const toggle = (key: string) =>
    setSel((c) => {
      const n = new Set(c);
      if (n.has(key)) n.delete(key);
      else n.add(key);
      return n;
    });
  const togglePage = () =>
    setSel((c) => {
      const n = new Set(c);
      rowsOn.forEach((r) => (pageOn ? n.delete(r.key) : n.add(r.key)));
      return n;
    });
  const unmarkedClasses = UNMARKED.reduce((n, u) => n + u.classes, 0);
  const toCredit = rows.filter((r) => creditable(r).length);
  const condonable = short.filter((r) => band(r) === 'condonable').length;
  const low = short.filter((r) => band(r) === 'low').length;

  return (
    <div className={p.page}>
      <SectionTabs section="academic" />
      <PageHeader
        title="Attendance"
        subtitle="Psychology students below 75% this term, and the OD, leave and condonation behind each. Corrections show in the teacher’s figures."
        kaiLine={false}
        actions={
          <Button variant="ai" to="/admin/kai/shortage">
            Act on the shortage list with KAI
          </Button>
        }
      />
      <StatStrip
        variant="compact"
        label="Attendance summary"
        stats={[
          {
            label: 'Below 75%',
            value: String(short.length),
            tone: short.length ? 'warning' : undefined,
          },
          {
            label: 'Approved OD or leave not credited',
            value: String(toCredit.length),
            tone: toCredit.length ? 'warning' : undefined,
          },
          { label: 'Can be condoned (65 to 75%)', value: String(condonable) },
          { label: 'Unmarked classes', value: String(unmarkedClasses), tone: 'warning', meta: `${UNMARKED.length} faculty` },
          {
            label: 'Below 65%',
            value: String(low),
            tone: low ? 'danger' : undefined,
          },
        ]}
      />
      <section className={`${p.card} ${p.cardPad} ${a.unmarked}`} aria-label="Unmarked classes">
        <div className={a.unmarkedRow}>
          <span className={a.unmarkedTile}>
            <Icon name="alert" size={16} />
          </span>
          <span className={a.unmarkedMain}>
            <span className="label-md text-primary">
              {unmarkedClasses} classes unmarked · {UNMARKED.length} faculty
            </span>
            <InfoTip label="About unmarked classes">Shortage lists are only as accurate as the registers. Oldest unmarked class: {UNMARKED.map((u) => u.oldest).sort()[0]}.</InfoTip>
          </span>
          <Button size="sm" icon="bell" aria-expanded={unmarkedOpen} onClick={() => setUnmarkedOpen(!unmarkedOpen)}>
            Notify faculty
          </Button>
        </div>
        {unmarkedOpen && <ActionPanel item={unmarkedItem} role={role} onCancel={() => setUnmarkedOpen(false)} onSend={(r) => (host.report(unmarkedItem, r), setUnmarkedOpen(false))} />}
      </section>
      <section className={p.card} aria-label="Attendance">
        <Tabs<Tab>
          className={p.tabs}
          label="Who to show"
          value={tab}
          onChange={setTab}
          items={[
            { id: 'short', label: 'Below 75%', count: short.length },
            { id: 'all', label: 'Everyone', count: rows.length },
          ]}
        />
        <div className={p.toolbar}>
          <CohortFilters rows={inTab} value={cohort} onChange={setCohort} />
          <span className={p.count}>
            {shown.length} {shown.length === 1 ? 'row' : 'rows'}
          </span>
        </div>
        <ActionBar count={picked.length} actions={attendanceActions(picked)} onClear={() => setSel(new Set())} host={host} />
        <table className={tb.table} aria-label="Attendance by student and course">
          <thead>
            <tr>
              <th scope="col" style={{ width: 40 }}>
                <Checkbox aria-label="Select all on this page" checked={pageOn} indeterminate={!pageOn && rowsOn.some((r) => sel.has(r.key))} onChange={togglePage} />
              </th>
              <th scope="col">Student</th>
              <th scope="col">Course</th>
              <th scope="col">Attendance</th>
              <th scope="col">OD or leave</th>
              <th scope="col">Status</th>
              <th scope="col">
                <span className="visually-hidden">Action</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {paged.rows.map((r, ri) => (
              <Fragment key={r.key}>
                <tr
                  className={tb.clickable}
                  tabIndex={0}
                  aria-label={`${r.name}, ${r.course}, ${pctText(r.pct)}. Open`}
                  onClick={() => openRow(r)}
                  onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), openRow(r))}
                >
                  <td onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
                    <Checkbox aria-label={`Select ${r.name}, ${r.course}`} checked={sel.has(r.key)} disabled={band(r) === 'ok'} onChange={() => toggle(r.key)} />
                  </td>
                  <td>
                    <span className={p.cell}>
                      <Avatar initials={r.initials} size="sm" />
                      <span className={p.rowMain}>
                        <span className={p.rowTitle}>{r.name}</span>
                        <span className={p.rowMeta}>{r.roll}</span>
                      </span>
                    </span>
                  </td>
                  <td>
                    <span className={p.rowMain}>
                      <span>
                        {r.course} {r.title}
                      </span>
                      <span className={p.rowMeta}>{facultyById(r.teacher)?.name}</span>
                    </span>
                  </td>
                  <td>
                    <span className={p.rowMain}>
                      <span className={`${a.pct} ${band(r) === 'low' ? p.bad : band(r) === 'condonable' ? p.warn : ''}`}>{pctText(r.pct)}</span>
                      <span className={p.rowMeta}>
                        {r.attended + r.credited} of {r.marked} sessions
                        {r.credited ? ` · ${r.credited} credited` : ''}
                      </span>
                    </span>
                  </td>
                  <td>{r.cases.length ? r.cases.map((c) => `${c.kind}${c.approved ? '' : ', pending'}`).join(' · ') : <span className={p.muted}>None</span>}</td>
                  <td>
                    <AttStatus r={r} approvals={approvals} />
                  </td>
                  <td className={p.actionCell}>
                    <RowActions rowId={r.key} label={r.name} ctl={ctl} up={ri >= paged.rows.length - 3 && paged.rows.length > 3} onView={() => openRow(r)} actions={band(r) === 'ok' ? [] : attendanceActions([r])} />
                  </td>
                </tr>
                <RowActionPanel rowId={r.key} colSpan={7} ctl={ctl} />
              </Fragment>
            ))}
            {!shown.length && (
              <tr>
                <td colSpan={7} className={p.empty}>
                  {inTab.length ? 'No one matches these filters.' : 'Everyone is at 75% or more.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
        <Pager paged={paged} noun="rows" />
      </section>
      {host.toast}
    </div>
  );
}

/** Where a student stands: condonation, credit, or how far below 75% (list and record page) */
export function AttStatus({ r, approvals }: { r: AttRow; approvals: Approval[] }) {
  const id = r.cases.find((c) => c.approval)?.approval;
  const ap = id ? approvals.find((x) => x.id === id) : undefined;
  if (band(r) === 'ok') return r.credited ? <Badge tone="success">Credited</Badge> : <Badge tone="success">75% or more</Badge>;
  if (ap) return ap.state === 'approved' ? <Badge tone="info">Condonation {yesLabel(ap).toLowerCase()}</Badge> : <Badge tone="warning">Condonation requested</Badge>;
  if (creditable(r).length) return <Badge tone="info">Can be credited</Badge>;
  return band(r) === 'low' ? <Badge tone="danger">Below 65%</Badge> : <Badge tone="warning">Below 75%</Badge>;
}
