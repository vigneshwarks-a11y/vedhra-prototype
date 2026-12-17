import { FacultyTabs } from './FacultyTabs';
import { Pager, usePaged } from '@/components/Pager';
import { Fragment, useState } from 'react';
import { Checkbox } from '@/components/Checkbox';
import { useAdminRole } from '@/screens/admin/adminRole';
import { ActionBar } from '@/screens/admin/kit/ActionBar';
import { RowActions, RowActionPanel, useRowActions } from '@/screens/admin/kit/RowActions';
import { useActionHost } from '@/screens/admin/kit/useActionHost';
import { facultyActions } from './peopleActions';
import { useNavigate } from 'react-router-dom';
import { Avatar } from '@/components/primitives';
import tb from '@/components/table.module.css';
import { Input, PageHeader, SelectField } from '@/components/controls';
import { KaiNudge, StatStrip } from '@/components/composites';
import { Button } from '@/components/Button';
import { DEPARTMENTS, type Faculty } from '@/data/admin/campus.sample';
import { HOD } from '@/data/admin/approvals.sample';
import { coursesOf, loadOf, termById, useCampus } from '@/store/campus';
import s from './people.module.css';

/** Load bar: hours against the person's cap (amber at the cap, red over it) */
export function LoadBar({ hours, cap }: { hours: number; cap: number }) {
  const cls = hours > cap ? s.over : hours === cap ? s.full : '';
  return (
    <span className={s.load}>
      <span className={`${s.loadText} ${hours > cap ? s.bad : ''}`}>
        {hours} of {cap} h a week{hours > cap ? `, ${hours - cap} over` : ''}
      </span>
      <span className={`${s.bar} ${cls}`} aria-hidden="true">
        <span style={{ width: `${Math.min(100, (hours / cap) * 100)}%` }} />
      </span>
    </span>
  );
}

/**
 * Admin · People · Faculty (/admin/people/faculty). Every teacher with their teaching load this term or next,
 * and the courses behind it. Assigning courses happens on Teaching Assignments. Rows open the full record page
 * (FacultyRecord); Edit opens it with the form. The HOD edits their own department's records only.
 */
type LoadKey = 'over' | 'full' | 'room' | 'none';
const LOAD_LABEL: Record<LoadKey, string> = { over: 'Over their hours', full: 'At their limit', room: 'Has room', none: 'No courses yet' };

export function FacultyList() {
  const campus = useCampus();
  const [termId, setTermId] = useState('even27');
  const role = useAdminRole();
  const [deptPick, setDept] = useState('Psychology');
  // A department head sees their own school only
  const dept = role.id === 'dept' ? 'Computer Science' : deptPick;
  const [sel, setSel] = useState<Set<string>>(new Set());
  const host = useActionHost();
  const ctl = useRowActions(host);
  const [q, setQ] = useState('');
  const [desig, setDesig] = useState('all');
  const [load, setLoad] = useState<'all' | LoadKey>('all');
  const [subject, setSubject] = useState('all');
  const navigate = useNavigate();
  const setOpen = (f: Faculty, m: 'view' | 'edit' = 'view') => navigate(`/admin/people/faculty/${f.id}${m === 'edit' ? '?edit=1' : ''}`);
  const canEdit = (f: Faculty) => f.dept === HOD.dept;

  const term = termById(termId, campus);
  const t = q.trim().toLowerCase();
  const inDept = campus.faculty.filter((f) => dept === 'all' || f.dept === dept);
  // Filter options come from the department in view
  const desigs = [...new Set(inDept.map((f) => f.designation))].sort();
  const subjects = [...new Set(inDept.flatMap((f) => f.expertise))].sort();
  const loadKey = (f: Faculty): LoadKey => {
    const h = loadOf(f.id, termId, campus);
    return termId !== 'odd26' && !coursesOf(f.id, termId, campus).length ? 'none' : h > f.cap ? 'over' : h === f.cap ? 'full' : 'room';
  };
  const filtered = desig !== 'all' || load !== 'all' || subject !== 'all';
  const clearFilters = () => (setDesig('all'), setLoad('all'), setSubject('all'));
  const shown = inDept
    .filter((f) => !t || [f.name, f.dept, f.designation, ...f.expertise].join(' ').toLowerCase().includes(t))
    .filter((f) => (desig === 'all' || f.designation === desig) && (load === 'all' || loadKey(f) === load) && (subject === 'all' || f.expertise.includes(subject)));
  const over = inDept.filter((f) => loadOf(f.id, termId, campus) > f.cap).length;
  const none = inDept.filter((f) => termId !== 'odd26' && !coursesOf(f.id, termId, campus).length).length;
  const noTeacher = campus.offerings.filter((o) => o.term === termId && !o.teacher && (dept === 'all' || o.dept === dept)).length;

  const paged = usePaged(shown, [termId, dept, q, desig, load, subject]);
  const picked = campus.faculty.filter((f) => sel.has(f.id));
  const pageOn = paged.rows.length > 0 && paged.rows.every((f) => sel.has(f.id));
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
      paged.rows.forEach((f) => (pageOn ? n.delete(f.id) : n.add(f.id)));
      return n;
    });

  return (
    <div className={s.page}>
      <PageHeader title="Faculty" subtitle="Teachers in your department, with their teaching load." kaiLine={false} />
      <FacultyTabs />
      {termId !== 'odd26' && (noTeacher > 0 || none > 0 || over > 0) && (
        <KaiNudge
          title={`${noTeacher} ${noTeacher === 1 ? 'course has' : 'courses have'} no teacher for ${term.name}${none ? `, and ${none} ${none === 1 ? 'teacher has' : 'teachers have'} no course yet` : ''}`}
          line="KAI can match them by subject and load, keeping everyone under their weekly hours. Nothing changes until you confirm."
          action={
            <Button variant="ai" to="/admin/kai/assign">
              Assign teachers with KAI
            </Button>
          }
        />
      )}
      <StatStrip
        variant="compact"
        label="Faculty summary"
        stats={[
          { label: 'Faculty', value: String(inDept.length) },
          { label: `Courses with no teacher, ${term.name}`, value: termId === 'odd26' ? '–' : String(noTeacher), tone: noTeacher && termId !== 'odd26' ? 'warning' : undefined },
          { label: `Over their hours, ${term.name}`, value: String(over), tone: over ? 'danger' : undefined },
          { label: `No courses yet, ${term.name}`, value: termId === 'odd26' ? '–' : String(none), tone: none && termId !== 'odd26' ? 'warning' : undefined },
        ]}
      />
      <section className={s.card} aria-label="Faculty">
        <div className={s.toolbar}>
          <Input className={s.search} icon="search" aria-label="Search faculty" placeholder="Search by name, department or subject" value={q} onChange={(e) => setQ(e.target.value)} />
          <SelectField
            label="Term"
            size="sm"
            value={termId}
            onChange={setTermId}
            options={campus.terms.map((x) => ({ value: x.id, label: `${x.name}${x.state === 'current' ? ' (current)' : x.state === 'draft' ? ' (draft)' : x.state === 'requested' ? ' (with the Principal)' : ''}` }))}
          />
          <SelectField
            label="Department"
            size="sm"
            value={dept}
            onChange={(v) => {
              setDept(v);
              clearFilters();
            }}
            options={role.id === 'dept' ? [{ value: 'Computer Science', label: role.scopeShort }] : [...DEPARTMENTS.map((d) => ({ value: d, label: d })), { value: 'all', label: 'All departments' }]}
          />
          <SelectField label="Designation" size="sm" value={desig} onChange={setDesig} options={[{ value: 'all', label: 'All designations' }, ...desigs.map((d) => ({ value: d, label: d }))]} />
          <SelectField<'all' | LoadKey>
            label="Teaching load"
            size="sm"
            value={load}
            onChange={setLoad}
            options={[{ value: 'all', label: 'Any load' }, ...(Object.keys(LOAD_LABEL) as LoadKey[]).map((k) => ({ value: k, label: LOAD_LABEL[k] }))]}
          />
          <SelectField label="Subject" size="sm" value={subject} onChange={setSubject} options={[{ value: 'all', label: 'All subjects' }, ...subjects.map((x) => ({ value: x, label: x }))]} />
          {filtered && (
            <button type="button" className={s.link} onClick={clearFilters}>
              Clear filters
            </button>
          )}
          <span className={s.count}>{shown.length} faculty</span>
        </div>
        <ActionBar count={picked.length} actions={facultyActions(picked, role.id)} onClear={() => setSel(new Set())} host={host} />
        <table className={tb.table} aria-label="Faculty">
          <thead>
            <tr>
              <th scope="col" style={{ width: 40 }}>
                <Checkbox aria-label="Select all on this page" checked={pageOn} indeterminate={!pageOn && paged.rows.some((r) => sel.has(r.id))} onChange={togglePage} />
              </th>
              <th scope="col">Name</th>
              <th scope="col">Department</th>
              <th scope="col">Courses, {term.name}</th>
              <th scope="col">Teaching load</th>
              <th scope="col">
                <span className="visually-hidden">Action</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {paged.rows.map((f, ri) => {
              const cs = coursesOf(f.id, termId, campus);
              return (
                <Fragment key={f.id}>
                  <tr className={tb.clickable} tabIndex={0} aria-label={`${f.name}, open record`} onClick={() => setOpen(f)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), setOpen(f))}>
                    <td onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
                      <Checkbox aria-label={`Select ${f.name}`} checked={sel.has(f.id)} onChange={() => toggle(f.id)} />
                    </td>
                    <td>
                      <span className={s.cell}>
                        <Avatar initials={f.initials} size="sm" />
                        <span className={s.rowMain}>
                          <span className={s.rowTitle}>{f.name}</span>
                          <span className={s.rowMeta}>{f.designation}</span>
                        </span>
                      </span>
                    </td>
                    <td>{f.dept}</td>
                    <td className={termId !== 'odd26' && !cs.length ? s.warn : undefined}>{termId === 'odd26' ? 'From the timetable' : cs.length ? cs.map((o) => o.code).join(', ') : 'None yet'}</td>
                    <td>
                      <LoadBar hours={loadOf(f.id, termId, campus)} cap={f.cap} />
                    </td>
                    <td className={s.actionCell}>
                      <RowActions
                        rowId={f.id}
                        label={f.name}
                        ctl={ctl}
                        up={ri >= paged.rows.length - 3 && paged.rows.length > 3}
                        onView={() => setOpen(f)}
                        onEdit={canEdit(f) ? () => setOpen(f, 'edit') : undefined}
                        actions={facultyActions([f], role.id)}
                      />
                    </td>
                  </tr>
                  <RowActionPanel rowId={f.id} colSpan={6} ctl={ctl} />
                </Fragment>
              );
            })}
            {!shown.length && (
              <tr>
                <td colSpan={6} className={s.empty}>
                  No faculty match.
                </td>
              </tr>
            )}
          </tbody>
        </table>
        <Pager paged={paged} noun="faculty" />
      </section>
      {host.toast}
    </div>
  );
}
