import { Pager, usePaged } from '@/components/Pager';
import { Fragment, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { ActionPanel } from '@/screens/admin/kit/ActionPanel';
import { useAdminRole } from '@/screens/admin/adminRole';
import { apaarRequest, studentActions } from './peopleActions';
import { ActionBar } from '@/screens/admin/kit/ActionBar';
import { RowActions, RowActionPanel, useRowActions } from '@/screens/admin/kit/RowActions';
import { useActionHost } from '@/screens/admin/kit/useActionHost';
import { Avatar, Badge } from '@/components/primitives';
import tb from '@/components/table.module.css';
import { Input, PageHeader, SelectField, Tabs } from '@/components/controls';
import { KaiNudge, StatStrip } from '@/components/composites';
import { DEPARTMENTS, type Student, type StudentStatus } from '@/data/admin/campus.sample';
import { HOD } from '@/data/admin/approvals.sample';
import { useCampus } from '@/store/campus';
import { STATUS_LABEL } from './recordParts';
import { batchOf, yearLabel, yearOf } from './cohort';
import s from './people.module.css';

export { batchOf, yearOf, yearLabel } from './cohort';

/**
 * Admin (HOD) · People · Students (/admin/people/students). A table of everyone enrolled, Psychology by default,
 * with what's missing on each record (an APAAR ID, a hold). Rows open the full record page
 * (StudentRecord); Edit opens it with the form. The HOD edits their own department's students only. One “… with KAI” button: import.
 */
/** What each functional head looks for in the student list (role-based content, 17 Dec 2026). */
const STUDENT_LENS: Record<string, { subtitle: string; title: string; line: string; cta: string; to: string }> = {
  finance: {
    subtitle: 'Students with fee holds first. Clearing a hold here lifts it in the Student portal.',
    title: '142 students have fee dues that block exam registration',
    line: 'KAI sorted them by risk: 38 can clear with an instalment plan, 16 need emergency support.',
    cta: 'Open payment risk',
    to: '/admin/intel/fees?tab=risk',
  },
  exams: {
    subtitle: 'Students by programme and semester, with what affects exam eligibility.',
    title: '38 students are not yet eligible for end-semester exams',
    line: 'Mostly attendance below 75% and missing internal marks. Final list locks on 5 Jan.',
    cta: 'Open eligibility',
    to: '/admin/exams/eligibility',
  },
  admissions: {
    subtitle: 'Students joining next term and their documents. Confirmed admits move here from Admissions.',
    title: '23 new admits have not sent their documents',
    line: 'Without them, their portal accounts stay locked on joining day. KAI can remind each one.',
    cta: 'Open admissions',
    to: '/admin/intel/admissions',
  },
};

export function Students() {
  const { students } = useCampus();
  const role = useAdminRole();
  // Role-based: Finance opens on students with holds; the others on active students
  const [tab, setTab] = useState<StudentStatus>(role.key === 'finance' ? 'hold' : 'active');
  const lens = STUDENT_LENS[role.key];
  const [deptPick, setDept] = useState<string>('Psychology');
  // A department head sees their own school only
  const dept = role.id === 'dept' ? 'Computer Science' : deptPick;
  const [apaarOpen, setApaarOpen] = useState(false);
  const [prog, setProg] = useState('all');
  const [batch, setBatch] = useState('all');
  const [year, setYear] = useState('all');
  const [sem, setSem] = useState('all');
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<Set<string>>(new Set());
  const host = useActionHost();
  const ctl = useRowActions(host);
  const navigate = useNavigate();
  const setOpen = (x: Student, m: 'view' | 'edit' = 'view') => navigate(`/admin/people/students/${x.id}${m === 'edit' ? '?edit=1' : ''}`);

  const scoped = students.filter((x) => dept === 'all' || x.dept === dept);
  const programmes = [...new Set(scoped.map((x) => x.programme))].sort();
  const inProg = scoped.filter((x) => prog === 'all' || x.programme === prog);
  const inTab = inProg.filter((x) => x.status === tab);
  const batches = [...new Set(inTab.map(batchOf).filter((b): b is number => b !== null))].sort((a, b) => b - a);
  const years = [...new Set(inTab.map((x) => yearOf(x.semester)))].sort((a, b) => a - b);
  const sems = [...new Set(inTab.filter((x) => year === 'all' || yearOf(x.semester) === +year).map((x) => x.semester))].sort((a, b) => a - b);
  const filtered = batch !== 'all' || year !== 'all' || sem !== 'all';
  const clearFilters = () => (setBatch('all'), setYear('all'), setSem('all'));
  const term = q.trim().toLowerCase();
  const shown = inTab
    .filter((x) => (batch === 'all' || batchOf(x) === +batch) && (year === 'all' || yearOf(x.semester) === +year) && (sem === 'all' || x.semester === +sem))
    .filter((x) => !term || [x.name, x.roll, x.email, x.programme].join(' ').toLowerCase().includes(term))
    .sort((a, b) => a.programme.localeCompare(b.programme) || a.semester - b.semester || a.name.localeCompare(b.name));
  const paged = usePaged(shown, [tab, dept, prog, batch, year, sem, q]);
  const rows = paged.rows;
  const picked = students.filter((x) => sel.has(x.id));
  const pageOn = rows.length > 0 && rows.every((x) => sel.has(x.id));
  const toggle = (id: string) =>
    setSel((c) => {
      const n = new Set(c);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const togglePage = () =>
    setSel((c) => {
      const n = new Set(c);
      rows.forEach((x) => (pageOn ? n.delete(x.id) : n.add(x.id)));
      return n;
    });
  const count = (st: StudentStatus) => scoped.filter((x) => x.status === st).length;
  const active = scoped.filter((x) => x.status !== 'alumni');
  const noApaarList = active.filter((x) => !x.apaar);
  const noApaar = noApaarList.length;
  const apaarItem = useMemo(() => apaarRequest(noApaarList), [noApaarList.map((x) => x.id).join()]); // eslint-disable-line react-hooks/exhaustive-deps
  const joining = scoped.filter((x) => x.joins).length;

  return (
    <div className={s.page}>
      <PageHeader
        title="Students"
        subtitle={lens?.subtitle ?? 'Students in your department, by programme and semester. Changes here show in the Student and Faculty portals.'}
        kaiLine={false}
        actions={
          <Button variant="ai" to="/admin/people/students/import">
            Import students with KAI
          </Button>
        }
      />
      {lens && (
        <KaiNudge
          title={lens.title}
          line={lens.line}
          action={
            <Button variant="ai" to={lens.to}>
              {lens.cta}
            </Button>
          }
        />
      )}
      {!lens && noApaar > 0 && (
        <KaiNudge
          title={`${noApaar} ${noApaar === 1 ? 'student has' : 'students have'} no APAAR ID on record`}
          line="APAAR IDs are needed for the ABC credit bank and NAAC student data. KAI can ask each student for theirs and fill it in when they reply."
          action={
            <Button variant="ai" onClick={() => setApaarOpen(true)}>
              Request with KAI
            </Button>
          }
        />
      )}
      <StatStrip
        variant="compact"
        label="Students summary"
        stats={[
          { label: 'Enrolled', value: String(active.length) },
          { label: 'Joining next term', value: String(joining) },
          { label: 'On hold', value: String(count('hold')), tone: count('hold') ? 'warning' : undefined },
          {
            label: 'APAAR ID missing',
            value: String(noApaar),
            tone: noApaar ? 'warning' : undefined,
            meta: noApaar ? (
              <button type="button" className={s.link} aria-expanded={apaarOpen} onClick={() => setApaarOpen(!apaarOpen)}>
                Request from {noApaar} {noApaar === 1 ? 'student' : 'students'}
              </button>
            ) : undefined,
          },
        ]}
      />
      {apaarOpen && noApaar > 0 && (
        <ActionPanel
          item={apaarItem}
          role={role}
          onCancel={() => setApaarOpen(false)}
          onSend={(r) => {
            host.report(apaarItem, r);
            setApaarOpen(false);
          }}
        />
      )}
      <section className={s.card} aria-label="Students">
        <Tabs<StudentStatus>
          className={s.tabs}
          label="Student status"
          value={tab}
          onChange={(t) => (setTab(t), clearFilters())}
          items={(['active', 'hold', 'alumni'] as StudentStatus[]).map((id) => ({ id, label: STATUS_LABEL[id], count: count(id) }))}
        />
        <div className={s.toolbar}>
          <Input className={s.search} icon="search" aria-label="Search students" placeholder="Search by name, roll number or email" value={q} onChange={(e) => setQ(e.target.value)} />
          <SelectField
            label="Department"
            size="sm"
            value={dept}
            onChange={(v) => {
              setDept(v);
              setProg('all');
              clearFilters();
            }}
            options={role.id === 'dept' ? [{ value: 'Computer Science', label: role.scopeShort }] : [...DEPARTMENTS.map((d) => ({ value: d, label: d })), { value: 'all', label: 'All departments' }]}
          />
          <SelectField
            label="Programme"
            size="sm"
            value={prog}
            onChange={(v) => {
              setProg(v);
              clearFilters();
            }}
            options={[{ value: 'all', label: 'All programmes' }, ...programmes.map((p) => ({ value: p, label: p }))]}
          />
          <SelectField label="Batch" size="sm" value={batch} onChange={setBatch} options={[{ value: 'all', label: 'All batches' }, ...batches.map((b) => ({ value: String(b), label: `${b} batch` }))]} />
          <SelectField
            label="Year of study"
            size="sm"
            value={year}
            onChange={(v) => {
              setYear(v);
              setSem('all');
            }}
            options={[{ value: 'all', label: 'All years' }, ...years.map((y) => ({ value: String(y), label: yearLabel(y) }))]}
          />
          <SelectField label="Semester" size="sm" value={sem} onChange={setSem} options={[{ value: 'all', label: 'All semesters' }, ...sems.map((n) => ({ value: String(n), label: `Semester ${n}` }))]} />
          {filtered && (
            <button type="button" className={s.link} onClick={clearFilters}>
              Clear filters
            </button>
          )}
          <span className={s.count}>
            {shown.length} {shown.length === 1 ? 'student' : 'students'}
          </span>
        </div>
        <ActionBar count={picked.length} actions={studentActions(picked)} onClear={() => setSel(new Set())} host={host} />
        <table className={tb.table} aria-label="Students">
          <thead>
            <tr>
              <th scope="col" style={{ width: 40 }}>
                <Checkbox aria-label="Select all on this page" checked={pageOn} indeterminate={!pageOn && rows.some((r) => sel.has(r.id))} onChange={togglePage} />
              </th>
              <th scope="col">Student</th>
              <th scope="col">Roll no.</th>
              <th scope="col">Batch</th>
              <th scope="col">Programme</th>
              <th scope="col">Semester</th>
              <th scope="col">Section</th>
              <th scope="col">Status</th>
              <th scope="col">
                <span className="visually-hidden">Action</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((x, ri) => (
              <Fragment key={x.id}>
                <tr className={tb.clickable} tabIndex={0} aria-label={`${x.name}, open record`} onClick={() => setOpen(x)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), setOpen(x))}>
                  <td onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
                    <Checkbox aria-label={`Select ${x.name}`} checked={sel.has(x.id)} onChange={() => toggle(x.id)} />
                  </td>
                  <td>
                    <span className={s.cell}>
                      <Avatar initials={x.initials} size="sm" />
                      <span className={s.rowMain}>
                        <span className={s.rowTitle}>{x.name}</span>
                        <span className={s.rowMeta}>{x.email}</span>
                      </span>
                    </span>
                  </td>
                  <td>{x.roll}</td>
                  <td>{batchOf(x) ?? '—'}</td>
                  <td>{x.programme}</td>
                  <td>
                    <span className={s.rowMain}>
                      <span>Semester {x.semester}</span>
                      <span className={s.rowMeta}>{yearLabel(yearOf(x.semester))}</span>
                    </span>
                  </td>
                  <td>{x.section.replace('Section ', '')}</td>
                  <td>
                    <span className={s.badges}>
                      {x.hold ? <Badge tone="warning">On hold</Badge> : x.status === 'alumni' ? <Badge>Alumni</Badge> : x.joins ? <Badge tone="info">Joins {x.joins}</Badge> : <Badge tone="success">Active</Badge>}
                      {!x.apaar && x.status !== 'alumni' && <Badge tone="warning">APAAR ID missing</Badge>}
                    </span>
                  </td>
                  <td className={s.actionCell}>
                    <RowActions
                      rowId={x.id}
                      label={x.name}
                      ctl={ctl}
                      up={ri >= rows.length - 3 && rows.length > 3}
                      onView={() => setOpen(x)}
                      onEdit={x.dept === HOD.dept ? () => setOpen(x, 'edit') : undefined}
                      actions={studentActions([x])}
                    />
                  </td>
                </tr>
                <RowActionPanel rowId={x.id} colSpan={9} ctl={ctl} />
              </Fragment>
            ))}
            {!shown.length && (
              <tr>
                <td colSpan={9} className={s.empty}>
                  No students match.
                </td>
              </tr>
            )}
          </tbody>
        </table>
        <Pager paged={paged} noun="students" />
      </section>
      {host.toast}
    </div>
  );
}
