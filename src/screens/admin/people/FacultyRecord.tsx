import { useState } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Avatar } from '@/components/primitives';
import { Card } from '@/components/composites';
import { BackLink, Input, SelectField, Toast } from '@/components/controls';
import { HOD } from '@/data/admin/approvals.sample';
import type { Faculty } from '@/data/admin/campus.sample';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { campusSnapshot, coursesOf, loadOf, updateFaculty, useCampus } from '@/store/campus';
import { NextSteps, facultySteps } from './peopleActions';
import { LoadBar } from './FacultyList';
import { EMAIL_RE, Field, initialsOf } from './recordParts';
import s from './people.module.css';

/**
 * HOD · Faculty record (/admin/people/faculty/:facultyId), a full page: details, and the teaching load and courses
 * for each term. “Edit record” (or ?edit=1 from the table's Edit) turns the details card into a form. Department
 * and courses stay fixed (courses change on Teaching Assignments). Own department only; saving is audited, with undo.
 */
export function FacultyRecord() {
  const { facultyId } = useParams();
  const [params, setParams] = useSearchParams();
  const campus = useCampus();
  const f = campus.faculty.find((x) => x.id === facultyId);
  usePageBreadcrumb(`Faculty / ${f?.name ?? 'Faculty'}`);
  const [toast, setToast] = useState<{ msg: string; undo?: () => void } | null>(null);
  if (!f) return <Navigate to="/admin/people/faculty" replace />;

  const canEdit = f.dept === HOD.dept;
  const editing = canEdit && params.get('edit') === '1';
  const setEditing = (on: boolean) => setParams(on ? { edit: '1' } : {}, { replace: true });
  const save = (patch: Partial<Faculty>) => {
    const prev = updateFaculty(f.id, patch);
    setEditing(false);
    if (prev && campusSnapshot().faculty.find((x) => x.id === f.id) !== prev) setToast({ msg: 'Record saved', undo: () => (updateFaculty(f.id, prev, 'Undid edit'), setToast(null)) });
    else setToast({ msg: 'No changes to save' });
  };

  return (
    <div className={s.page}>
      <BackLink to="/admin/people/faculty">Faculty</BackLink>

      <Card className={s.recordHead}>
        <Avatar initials={f.initials} size="lg" />
        <div className={s.recordTitle}>
          <h1 className="heading-xl text-primary">{f.name}</h1>
          <p className="body-md text-secondary">
            {f.designation} · {f.dept} · {f.email}
          </p>
        </div>
        {canEdit && !editing && (
          <Button icon="edit" onClick={() => setEditing(true)}>
            Edit record
          </Button>
        )}
      </Card>

      {!editing && <NextSteps steps={facultySteps(f)} who={f.name.replace(/^(Dr|Prof)\.\s*/, '').split(' ')[0]} />}

      <div className={s.recordLayout}>
        {editing ? (
          <FacultyForm f={f} onCancel={() => setEditing(false)} onSave={save} />
        ) : (
          <Card className={s.recordCard}>
            <h2 className={s.h}>Details</h2>
            <dl className={s.facts}>
              {(
                [
                  ['Designation', f.designation],
                  ['Department', f.dept],
                  ['Email', f.email],
                  ['Teaching hours a week', `Up to ${f.cap}`],
                  ['Subjects', f.expertise.join(', ') || 'None added'],
                  ['Taught before', f.taught.join(', ') || 'None yet'],
                ] as [string, string][]
              ).map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
            {!canEdit && <p className={s.sub}>Only the {f.dept} HOD can edit this record.</p>}
          </Card>
        )}

        <Card className={s.recordCard}>
          <h2 className={s.h}>Teaching load</h2>
          {campus.terms.map((x) => {
            const cs = coursesOf(f.id, x.id, campus);
            return (
              <div key={x.id} className={s.termBlock}>
                <div className={s.hRow}>
                  <span className={s.rowTitle}>{x.name}</span>
                  <LoadBar hours={loadOf(f.id, x.id, campus)} cap={f.cap} />
                </div>
                {x.id === 'odd26' ? (
                  <p className={s.sub}>From this term’s timetable.</p>
                ) : cs.length ? (
                  <ul className={s.list}>
                    {cs.map((o) => (
                      <li key={o.id}>
                        {o.code} {o.title} · Semester {o.semester} · {o.hours} h a week
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className={s.sub}>
                    No courses yet.{' '}
                    <Link to="/admin/people/assignments" className={s.link}>
                      Assign on Teaching Assignments
                    </Link>
                  </p>
                )}
              </div>
            );
          })}
        </Card>
      </div>
      {toast && <Toast tone="success" message={toast.msg} action={toast.undo ? { label: 'Undo', onClick: toast.undo } : undefined} onClose={() => setToast(null)} />}
    </div>
  );
}

const DESIGNATIONS = ['Asst. Professor', 'Assoc. Professor', 'Professor', 'Professor and HOD', 'Guest faculty'];
type Draft = { name: string; designation: string; email: string; cap: string; expertise: string };

function FacultyForm({ f, onCancel, onSave }: { f: Faculty; onCancel: () => void; onSave: (patch: Partial<Faculty>) => void }) {
  const [d, setD] = useState<Draft>({ name: f.name, designation: f.designation, email: f.email, cap: String(f.cap), expertise: f.expertise.join(', ') });
  const put = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));
  const cap = Number(d.cap);
  const next = loadOf(f.id, 'even27');
  const errors = {
    name: !d.name.trim() ? 'Enter a name' : '',
    email: !EMAIL_RE.test(d.email.trim()) ? 'Enter a valid email' : '',
    cap: !Number.isInteger(cap) || cap < 2 || cap > 24 ? 'Enter whole hours between 2 and 24' : '',
  };
  const bad = Object.values(errors).some(Boolean);
  const save = () => {
    if (bad) return;
    const name = d.name.trim();
    onSave({
      name,
      initials: initialsOf(name),
      designation: d.designation,
      email: d.email.trim(),
      cap,
      expertise: d.expertise
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean),
    });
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
          <p className={s.formNote}>Department can’t be changed here. Courses are assigned on Teaching Assignments.</p>
        </div>
        <div className={s.formRow}>
          <Field label="Full name" error={errors.name}>
            <Input aria-label="Full name" value={d.name} onChange={(e) => put('name', e.target.value)} />
          </Field>
          <Field label="Designation">
            <SelectField<string> label="Designation" value={d.designation} onChange={(v) => put('designation', v)} options={[...new Set([...DESIGNATIONS, f.designation])].map((x) => ({ value: x, label: x }))} />
          </Field>
        </div>
        <div className={s.formRow}>
          <Field label="Email" error={errors.email}>
            <Input aria-label="Email" type="email" value={d.email} onChange={(e) => put('email', e.target.value)} />
          </Field>
          <Field label="Teaching hours a week (max)" hint={!errors.cap && cap < next ? `Below the ${next} h already assigned for Even 2027` : 'Used for the load bars and Teaching Assignments'} error={errors.cap}>
            <Input aria-label="Teaching hours a week" inputMode="numeric" value={d.cap} onChange={(e) => put('cap', e.target.value)} />
          </Field>
        </div>
        <Field label="Subjects" hint="Separate with commas. KAI uses these to suggest who should teach what.">
          <Input aria-label="Subjects" value={d.expertise} onChange={(e) => put('expertise', e.target.value)} />
        </Field>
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
