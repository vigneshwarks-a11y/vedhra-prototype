import { FacultyTabs } from './FacultyTabs';
import { Pager, usePaged } from '@/components/Pager';
import { Fragment, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { ActionBar } from '@/screens/admin/kit/ActionBar';
import { RowActions, RowActionPanel, useRowActions } from '@/screens/admin/kit/RowActions';
import { useActionHost } from '@/screens/admin/kit/useActionHost';
import { withEffects } from '@/screens/admin/academics/nextSteps';
import { assignmentActions } from './assignmentActions';
import { KpiCards, type Kpi } from '@/components/KpiCards';
import { PageHeader, SelectField, Tabs, Toast } from '@/components/controls';
import { DEPARTMENTS } from '@/data/admin/campus.sample';
import { assignTeacher, facultyById, loadOf, termById, useCampus } from '@/store/campus';
import { LoadBar } from './FacultyList';
import tb from '@/components/table.module.css';
import s from './people.module.css';

type View = 'all' | 'open';
const NONE = '__none';

/**
 * Admin · People · Teaching Assignments (/admin/people/assignments). Who teaches each course offering next term.
 * The picker shows each teacher's load; the side column shows the department's load as it changes.
 * Teachers see their courses (Courses → Upcoming) once the term is published.
 */
export function Assignments() {
  const campus = useCampus();
  const [termId, setTermId] = useState('even27');
  const [dept, setDept] = useState<string>('Psychology');
  const [view, setView] = useState<View>('all');
  const [toast, setToast] = useState<string | null>(null);

  const term = termById(termId, campus);
  const inScope = campus.offerings.filter((o) => o.term === termId && (dept === 'all' || o.dept === dept));
  const unassigned = inScope.filter((o) => !o.teacher);
  const shown = view === 'open' ? unassigned : inScope;
  const people = campus.faculty.filter((f) => dept === 'all' || f.dept === dept);
  const allOpen = campus.offerings.filter((o) => o.term === termId && !o.teacher).length;

  const paged = usePaged(shown, [termId, dept, view]);
  const ctx = { campus, termId };
  const host = withEffects(useActionHost(), (it, r) => {
    if (it.key !== 'as-assign' && it.key !== 'as-reassign') return;
    const to = campus.faculty.find((f) => f.name === r.owner)?.id;
    if (!to) return;
    const done = (it.people ?? [])
      .slice(0, r.sent)
      .map((x) => inScope.find((o) => o.code === x.prog))
      .filter((o): o is (typeof inScope)[number] => !!o);
    // Never over the teacher's weekly cap: courses are moved while they fit; the rest stay with their current teacher
    const f = facultyById(to, campus)!;
    let h = loadOf(to, termId, campus);
    const fits = done.filter((o) => {
      const add = o.teacher === to ? 0 : o.hours;
      if (h + add > f.cap) return false;
      h += add;
      return true;
    });
    if (fits.length < done.length) setToast(`${done.length - fits.length} of ${done.length} not moved: ${f.name} would go over ${f.cap} h a week (now ${h} of ${f.cap} h)`);
    const before = fits.map((o) => [o.id, o.teacher] as const);
    fits.forEach((o) => assignTeacher(o.id, to, 'Action'));
    return () => before.forEach(([id, t]) => assignTeacher(id, t, 'Undo'));
  });
  const ctl = useRowActions(host);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const picked = inScope.filter((o) => sel.has(o.id));
  const pageOn = paged.rows.length > 0 && paged.rows.every((o) => sel.has(o.id));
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
      paged.rows.forEach((o) => (pageOn ? n.delete(o.id) : n.add(o.id)));
      return n;
    });

  // KPI row: live from the same offerings, so it moves as teachers are picked in the table
  const assigned = inScope.length - unassigned.length;
  const hoursAll = inScope.reduce((n, o) => n + o.hours, 0);
  const hoursOpen = unassigned.reduce((n, o) => n + o.hours, 0);
  const loads = people.map((f) => ({ f, h: loadOf(f.id, termId, campus) }));
  const spare = loads.reduce((n, x) => n + Math.max(0, x.f.cap - x.h), 0);
  const over = loads.filter((x) => x.h > x.f.cap).length;
  const idle = loads.filter((x) => x.h === 0).length;
  const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
  const kpis: Kpi[] = [
    { label: 'Courses with a teacher', icon: 'book', value: `${assigned}/${inScope.length}`, meta: `${pct(assigned, inScope.length)}% assigned`, ring: pct(assigned, inScope.length) },
    {
      label: 'No teacher yet',
      icon: 'alert',
      value: String(unassigned.length),
      meta: unassigned.length ? `${hoursOpen} h a week uncovered` : 'All covered',
      tone: unassigned.length ? 'warning' : undefined,
      metaTone: unassigned.length ? 'warning' : 'success',
    },
    { label: 'Hours covered', icon: 'clock', value: `${hoursAll - hoursOpen}/${hoursAll} h`, meta: 'a week, this term', ring: pct(hoursAll - hoursOpen, hoursAll) },
    {
      label: 'Spare capacity',
      icon: 'users',
      value: `${spare} h`,
      meta: over ? `${over} over their cap` : idle ? `${idle} with no courses yet` : `across ${people.length} faculty`,
      metaTone: over ? 'danger' : undefined,
    },
  ];

  return (
    <div className={s.page}>
      <PageHeader
        title="Faculty"
        subtitle="Who teaches each Psychology course next term. Teachers see their courses once the Principal publishes the term."
        kaiLine={false}
        actions={
          <Button variant="ai" to="/admin/kai/assign">
            Assign teachers with KAI
          </Button>
        }
      />
      <FacultyTabs />
      <KpiCards label={`Teaching Assignments, ${term.name}`} items={kpis} className={s.kpis4} />
      <div className={s.split}>
        <section className={s.card} aria-label="Course offerings">
          <Tabs<View>
            className={s.tabs}
            label="Offerings"
            value={view}
            onChange={setView}
            items={[
              { id: 'all', label: 'All courses', count: inScope.length },
              { id: 'open', label: 'No teacher yet', count: unassigned.length },
            ]}
          />
          <div className={s.toolbar}>
            <SelectField
              label="Term"
              size="sm"
              value={termId}
              onChange={setTermId}
              options={campus.terms.filter((t) => t.id !== 'odd26').map((t) => ({ value: t.id, label: `${t.name} · ${t.state === 'published' ? 'Published' : t.state === 'requested' ? 'With the Principal' : 'Draft'}` }))}
            />
            <SelectField label="Department" size="sm" value={dept} onChange={setDept} options={[{ value: 'all', label: 'All departments' }, ...DEPARTMENTS.map((d) => ({ value: d, label: d }))]} />
            <span className={s.count}>
              {term.name} is {term.state === 'published' ? 'published' : term.state === 'requested' ? 'with the Principal to publish' : 'a draft'} ·{' '}
              <Link to="/admin/term" className={s.link}>
                Term and calendar
              </Link>
            </span>
          </div>
          <ActionBar count={picked.length} actions={assignmentActions(picked, ctx)} onClear={() => setSel(new Set())} host={host} />
          <table className={tb.table} aria-label="Course offerings">
            <thead>
              <tr>
                <th scope="col" style={{ width: 40 }}>
                  <Checkbox aria-label="Select all on this page" checked={pageOn} indeterminate={!pageOn && paged.rows.some((o) => sel.has(o.id))} onChange={togglePage} />
                </th>
                <th scope="col">Course</th>
                <th scope="col">Semester</th>
                <th scope="col">Hours</th>
                <th scope="col">Teacher</th>
                <th scope="col">
                  <span className="visually-hidden">Action</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {paged.rows.map((o, oi) => {
                const t = facultyById(o.teacher, campus);
                const hours = t ? loadOf(t.id, termId, campus) : 0;
                const pool = campus.faculty.filter((f) => f.dept === o.dept);
                return (
                  <Fragment key={o.id}>
                    <tr>
                      <td>
                        <Checkbox aria-label={`Select ${o.code}`} checked={sel.has(o.id)} onChange={() => toggle(o.id)} />
                      </td>
                      <td>
                        <span className={s.rowMain}>
                          <span className={s.rowTitle}>{o.title}</span>
                          <span className={s.rowMeta}>
                            {o.code} · {o.kind} · {o.students} students
                          </span>
                        </span>
                      </td>
                      <td className={s.nowrap}>
                        {o.semester} · {o.section.replace('Section ', '')}
                      </td>
                      <td className={s.nowrap}>{o.hours} h a week</td>
                      <td className={s.teacherCell} style={{ minWidth: 180 }}>
                        <SelectField
                          label={`Teacher for ${o.code}`}
                          size="sm"
                          active={!!o.teacher}
                          value={o.teacher ?? NONE}
                          onChange={(v) => {
                            const id = v === NONE ? null : v;
                            const f = id ? facultyById(id, campus) : undefined;
                            const after = f ? loadOf(f.id, termId, campus) + (o.teacher === f.id ? 0 : o.hours) : 0;
                            if (f && after > f.cap) return setToast(`${o.code} not assigned: ${f.name} would be ${after} of ${f.cap} h a week, over their hours. Pick someone with room.`);
                            assignTeacher(o.id, id);
                            setToast(id ? `${o.code} assigned to ${facultyById(id)?.name}` : `${o.code} has no teacher now`);
                          }}
                          options={[
                            { value: NONE, label: 'No teacher yet' },
                            ...pool.map((f) => {
                              const h = loadOf(f.id, termId, campus) + (o.teacher === f.id ? 0 : o.hours);
                              return { value: f.id, label: `${f.name} · ${h} of ${f.cap} h${h > f.cap ? ' (over)' : ''}` };
                            }),
                          ]}
                        />
                        {t && hours > t.cap ? (
                          <span className={s.bad}>
                            {t.name.replace(/^(Dr\.|Prof\.)\s+/, '')} is {hours - t.cap} h over
                          </span>
                        ) : null}
                      </td>
                      <td className={s.actionCell}>
                        <RowActions rowId={o.id} label={o.code} ctl={ctl} up={oi >= paged.rows.length - 3 && paged.rows.length > 3} actions={assignmentActions([o], ctx)} />
                      </td>
                    </tr>
                    <RowActionPanel rowId={o.id} colSpan={6} ctl={ctl} />
                  </Fragment>
                );
              })}
              {!shown.length && (
                <tr>
                  <td colSpan={6} className={s.empty}>
                    {view === 'open' ? 'Every course here has a teacher.' : 'No courses in this department next term.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          <Pager paged={paged} noun="courses" />
        </section>

        <aside className={`${s.card} ${s.cardPad} ${s.aside}`} aria-labelledby="load">
          <h2 id="load" className={s.h}>
            Teaching load, {term.name}
          </h2>
          <p className={s.sub}>
            {dept === 'all' ? 'All departments' : dept} · {allOpen ? `${allOpen} ${allOpen === 1 ? 'course has' : 'courses have'} no teacher across the college` : 'every course has a teacher'}
          </p>
          <ul className={s.loadList}>
            {people.map((f) => (
              <li key={f.id}>
                <span className={s.rowTitle}>{f.name}</span>
                <LoadBar hours={loadOf(f.id, termId, campus)} cap={f.cap} />
              </li>
            ))}
          </ul>
        </aside>
      </div>
      {host.toast}
      {toast && <Toast tone="success" message={toast} onClose={() => setToast(null)} />}
    </div>
  );
}
