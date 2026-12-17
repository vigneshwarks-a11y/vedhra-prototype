import { FacultyTabs } from './FacultyTabs';
import { Pager, usePaged } from '@/components/Pager';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/Button';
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
          <table className={tb.table} aria-label="Course offerings">
            <thead>
              <tr>
                <th scope="col">Course</th>
                <th scope="col">Semester</th>
                <th scope="col">Type</th>
                <th scope="col">Hours</th>
                <th scope="col">Students</th>
                <th scope="col">Teacher</th>
              </tr>
            </thead>
            <tbody>
              {paged.rows.map((o) => {
                const t = facultyById(o.teacher, campus);
                const hours = t ? loadOf(t.id, termId, campus) : 0;
                const pool = campus.faculty.filter((f) => f.dept === o.dept);
                return (
                  <tr key={o.id}>
                    <td>
                      <span className={s.rowMain}>
                        <span className={s.rowTitle}>{o.title}</span>
                        <span className={s.rowMeta}>{o.code}</span>
                      </span>
                    </td>
                    <td className={s.nowrap}>
                      {o.semester} · {o.section.replace('Section ', '')}
                    </td>
                    <td>{o.kind}</td>
                    <td className={s.nowrap}>{o.hours} h a week</td>
                    <td>{o.students}</td>
                    <td className={s.teacherCell}>
                      <SelectField
                        label={`Teacher for ${o.code}`}
                        size="sm"
                        active={!!o.teacher}
                        value={o.teacher ?? NONE}
                        onChange={(v) => {
                          const id = v === NONE ? null : v;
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
                  </tr>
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
      {toast && <Toast tone="success" message={toast} onClose={() => setToast(null)} />}
    </div>
  );
}
