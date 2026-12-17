import { useState } from 'react';
import { Navigate, useParams, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Avatar, Badge } from '@/components/primitives';
import { Card } from '@/components/composites';
import { BackLink, Input, SelectField, Toast } from '@/components/controls';
import { HOD } from '@/data/admin/approvals.sample';
import type { Student, StudentStatus } from '@/data/admin/campus.sample';
import { rosterCourses } from '@/data/students.sample';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { campusSnapshot, updateStudent, useCampus } from '@/store/campus';
import { NextSteps, studentSteps } from './peopleActions';
import { EMAIL_RE, Field, initialsOf, STATUS_LABEL } from './recordParts';
import s from './people.module.css';

/**
 * HOD · Student record (/admin/people/students/:studentId), a full page. Details and where the record shows;
 * “Edit record” (or ?edit=1 from the table's Edit) turns the details card into a form. The HOD edits their own
 * department's students only. Saving writes the campus store and the audit log, with undo.
 */
export function StudentRecord() {
  const { studentId } = useParams();
  const [params, setParams] = useSearchParams();
  const { students } = useCampus();
  const st = students.find((x) => x.id === studentId);
  usePageBreadcrumb(`Students / ${st?.name ?? 'Student'}`);
  const [toast, setToast] = useState<{ msg: string; undo?: () => void } | null>(null);
  if (!st) return <Navigate to="/admin/people/students" replace />;

  const canEdit = st.dept === HOD.dept;
  const editing = canEdit && params.get('edit') === '1';
  const setEditing = (on: boolean) => setParams(on ? { edit: '1' } : {}, { replace: true });
  const inCourses = rosterCourses.filter((c) => c.students.some((x) => x.id === st.id));
  const save = (patch: Partial<Student>) => {
    const prev = updateStudent(st.id, patch);
    setEditing(false);
    if (prev && campusSnapshot().students.find((x) => x.id === st.id) !== prev) setToast({ msg: 'Record saved', undo: () => (updateStudent(st.id, prev, 'Undid edit'), setToast(null)) });
    else setToast({ msg: 'No changes to save' });
  };

  return (
    <div className={s.page}>
      <BackLink to="/admin/people/students">Students</BackLink>

      <Card className={s.recordHead}>
        <Avatar initials={st.initials} size="lg" />
        <div className={s.recordTitle}>
          <h1 className="heading-xl text-primary">{st.name}</h1>
          <p className="body-md text-secondary">
            {st.roll} · {st.programme} · Semester {st.semester} · {st.section}
          </p>
          <span className={s.badges}>
            {st.hold ? <Badge tone="warning">On hold</Badge> : st.status === 'alumni' ? <Badge>Alumni</Badge> : st.joins ? <Badge tone="info">Joins {st.joins}</Badge> : <Badge tone="success">Active</Badge>}
            {!st.apaar && st.status !== 'alumni' && <Badge tone="warning">APAAR ID missing</Badge>}
          </span>
        </div>
        {canEdit && !editing && (
          <Button icon="edit" onClick={() => setEditing(true)}>
            Edit record
          </Button>
        )}
      </Card>

      {!editing && <NextSteps steps={studentSteps(st)} who={st.name.split(' ')[0]} />}

      <div className={s.recordLayout}>
        {editing ? (
          <StudentForm st={st} onCancel={() => setEditing(false)} onSave={save} />
        ) : (
          <Card className={s.recordCard}>
            <h2 className={s.h}>Details</h2>
            <dl className={s.facts}>
              {(
                [
                  ['Roll number', st.roll],
                  ['Programme', st.programme],
                  ['Semester', String(st.semester)],
                  ['Section', st.section],
                  ['Email', st.email],
                  ['Status', STATUS_LABEL[st.status]],
                  ['APAAR ID', st.apaar ?? 'Missing: credits can’t go to the Academic Bank of Credits'],
                  ...(st.joins ? [['Joins', `${st.joins} (classes start Mon 4 Jan)`]] : []),
                  ...(st.hold ? [['Hold', st.hold]] : []),
                ] as [string, string][]
              ).map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd className={k === 'APAAR ID' && !st.apaar ? s.warn : undefined}>{v}</dd>
                </div>
              ))}
            </dl>
          </Card>
        )}

        <Card className={s.recordCard}>
          <h2 className={s.h}>Where this record shows</h2>
          <ul className={s.list}>
            {st.persona && <li>Student portal: this is the student who signs in as {st.name.split(' ')[0]}</li>}
            {inCourses.map((c) => (
              <li key={c.id}>
                Faculty portal: Dr. Mallika K’s {c.code} {c.name} (participants, attendance, My Students)
              </li>
            ))}
            {st.joins && <li>Next term’s Semester {st.semester} courses: counted in each course’s class size</li>}
            {!st.persona && !inCourses.length && !st.joins && <li>The course lists of their teachers this term</li>}
          </ul>
          {!canEdit && <p className={s.sub}>Only the {st.dept} HOD can edit this record.</p>}
        </Card>
      </div>
      {toast && <Toast tone="success" message={toast.msg} action={toast.undo ? { label: 'Undo', onClick: toast.undo } : undefined} onClose={() => setToast(null)} />}
    </div>
  );
}

const SECTIONS = ['Section A', 'Section B', 'Section C'];
type Draft = { name: string; email: string; semester: number; section: string; status: StudentStatus; hold: string; apaar: string };

/** What the department office keeps. Roll number and programme stay fixed. */
function StudentForm({ st, onCancel, onSave }: { st: Student; onCancel: () => void; onSave: (patch: Partial<Student>) => void }) {
  const [d, setD] = useState<Draft>({ name: st.name, email: st.email, semester: st.semester, section: st.section, status: st.hold ? 'hold' : st.status, hold: st.hold ?? '', apaar: st.apaar ?? '' });
  const put = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));
  const apaar = d.apaar.replace(/\s/g, '');
  const errors = {
    name: !d.name.trim() ? 'Enter a name' : '',
    email: !EMAIL_RE.test(d.email.trim()) ? 'Enter a valid email' : '',
    apaar: apaar && !/^\d{12}$/.test(apaar) ? 'APAAR ID is 12 digits' : '',
    hold: d.status === 'hold' && !d.hold.trim() ? 'Say why the record is on hold' : '',
  };
  const bad = Object.values(errors).some(Boolean);
  const save = () => {
    if (bad) return;
    const name = d.name.trim();
    onSave({ name, initials: initialsOf(name), email: d.email.trim(), semester: d.semester, section: d.section, status: d.status, hold: d.status === 'hold' ? d.hold.trim() : undefined, apaar: apaar || undefined });
  };
  return (
    <Card className={s.recordCard}>
      <form
        className={s.form}
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <div>
          <h2 className={s.h}>Edit details</h2>
          <p className={s.formNote}>Roll number and programme can’t be changed here.</p>
        </div>
        <div className={s.formRow}>
          <Field label="Full name" error={errors.name}>
            <Input aria-label="Full name" value={d.name} onChange={(e) => put('name', e.target.value)} />
          </Field>
          <Field label="Email" error={errors.email}>
            <Input aria-label="Email" type="email" value={d.email} onChange={(e) => put('email', e.target.value)} />
          </Field>
        </div>
        <div className={s.formRow}>
          <Field label="Semester">
            <SelectField<string> label="Semester" value={String(d.semester)} onChange={(v) => put('semester', Number(v))} options={[1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ value: String(n), label: `Semester ${n}` }))} />
          </Field>
          <Field label="Section">
            <SelectField<string> label="Section" value={d.section} onChange={(v) => put('section', v)} options={[...new Set([...SECTIONS, st.section])].map((x) => ({ value: x, label: x }))} />
          </Field>
        </div>
        <div className={s.formRow}>
          <Field label="Status">
            <SelectField<StudentStatus> label="Status" value={d.status} onChange={(v) => put('status', v)} options={(['active', 'hold', 'alumni'] as StudentStatus[]).map((x) => ({ value: x, label: STATUS_LABEL[x] }))} />
          </Field>
          <Field label="APAAR ID" hint="12 digits, from the Academic Bank of Credits" error={errors.apaar}>
            <Input aria-label="APAAR ID" inputMode="numeric" placeholder="Not added yet" value={d.apaar} onChange={(e) => put('apaar', e.target.value)} />
          </Field>
        </div>
        {d.status === 'hold' && (
          <Field label="Why it’s on hold" error={errors.hold}>
            <Input aria-label="Why it’s on hold" placeholder="e.g. Fee instalment 2 unpaid" value={d.hold} onChange={(e) => put('hold', e.target.value)} />
          </Field>
        )}
        <div className={s.formActions}>
          <Button type="submit" variant="primary" disabled={bad}>
            Save changes
          </Button>
          <Button onClick={onCancel}>Cancel</Button>
        </div>
      </form>
    </Card>
  );
}
