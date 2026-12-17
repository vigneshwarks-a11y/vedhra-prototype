import { useState } from 'react';
import { Icon } from '@/components/Icon';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Badge, IconButton } from '@/components/primitives';
import tb from '@/components/table.module.css';
import { PageHeader, Tabs, Toast } from '@/components/controls';
import { StatStrip } from '@/components/composites';
import { Pager, usePaged } from '@/components/Pager';
import { DEPT_CLASSES, TERM_LAST_DAY, TT_TODAY } from '@/data/admin/academics.sample';
import { facultyById, termById, useCampus } from '@/store/campus';
import { addDaysIso, classesOn, dateOf, dayLabel, slotLabel, undoMove, useTimetable, type Occurrence } from '@/store/timetable';
import p from '../people/people.module.css';
import a from './academics.module.css';
import { SectionTabs } from '@/screens/admin/intel/IntelKit';

type Tab = 'week' | 'changes' | 'next';
const THIS_WEEK = '2026-11-23';
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const mins = (t: string) => +t.slice(0, 2) * 60 + +t.slice(3);
const teacherName = (id: string | null) => (id ? (facultyById(id)?.name ?? id) : 'No teacher yet');

/**
 * HOD · Academics · Timetable (/admin/academics/timetable). Psychology's classes by week. Moving a class checks
 * the teacher, the room and the students, then publishes: the teacher's timetable shows the class as “Changed”.
 * Approving a move request in Approvals publishes the same way. One “… with KAI” button: build next term's timetable.
 */
export function DeptTimetable() {
  const tt = useTimetable();
  const campus = useCampus();
  const [tab, setTab] = useState<Tab>('week');
  const changes = usePaged([...tt.changes].reverse(), [tab]);
  const [week, setWeek] = useState(THIS_WEEK);
  const navigate = useNavigate();
  const openClass = (o: Occurrence) => navigate(`/admin/academics/timetable/${o.date}/${o.id}${o.change ? '?moved=1' : ''}`);
  const [toast, setToast] = useState<{ msg: string; undo?: () => void } | null>(null);
  const next = termById('even27', campus);

  const days = DAYS.map((_, i) => addDaysIso(week, i));
  const occ = days.map((d) => ({ d, list: classesOn(d, tt) }));
  const held = occ.flatMap((x) => x.list).filter((o) => !o.movedAway);
  const changedThisWeek = occ.flatMap((x) => x.list).filter((o) => o.change).length;
  const weekEnd = dateOf(addDaysIso(week, 4));

  return (
    <div className={p.page}>
      <SectionTabs section="academic" />
      <PageHeader
        title="Timetable"
        subtitle="Psychology’s classes this term. Move a class and the teacher sees it as Changed in their timetable."
        kaiLine={false}
        actions={
          <Button variant="ai" to="/admin/kai/timetable">
            Build the {next.name} timetable with KAI
          </Button>
        }
      />
      <StatStrip
        variant="compact"
        label="Timetable summary"
        stats={[
          { label: 'Classes this week', value: String(held.length) },
          {
            label: 'Changed this week',
            value: String(changedThisWeek),
            tone: changedThisWeek ? 'warning' : undefined,
          },
          { label: 'Moves this term', value: String(tt.changes.length) },
          {
            label: `${next.name} timetable`,
            value: tt.draft ? (next.state === 'published' ? 'Live' : 'Draft') : 'Not built',
            tone: tt.draft ? undefined : 'warning',
          },
        ]}
      />
      <section className={p.card} aria-label="Timetable">
        <Tabs<Tab>
          className={p.tabs}
          label="Timetable view"
          value={tab}
          onChange={setTab}
          items={[
            { id: 'week', label: 'By week' },
            { id: 'changes', label: 'Changes', count: tt.changes.length },
            { id: 'next', label: next.name },
          ]}
        />
        {tab === 'week' && (
          <>
            <div className={p.toolbar}>
              <span className={a.weekNav}>
                <IconButton icon="chevron-left" aria-label="Previous week" onClick={() => setWeek(addDaysIso(week, -7))} />
                <span className={a.weekTitle}>
                  {dayLabel(week)} to {weekEnd.getDate()} {dayLabel(addDaysIso(week, 4)).split(' ')[2]}
                </span>
                <IconButton icon="chevron-right" aria-label="Next week" onClick={() => setWeek(addDaysIso(week, 7))} />
              </span>
              {week !== THIS_WEEK && (
                <button type="button" className={p.link} onClick={() => setWeek(THIS_WEEK)}>
                  This week
                </button>
              )}
              <span className={p.count}>{held.length} classes</span>
            </div>
            <table className={tb.table} aria-label="Classes this week">
              <thead>
                <tr>
                  <th scope="col">Time</th>
                  <th scope="col">Class</th>
                  <th scope="col">Teacher</th>
                  <th scope="col">Room</th>
                  <th scope="col">Status</th>
                  <th scope="col">
                    <span className="visually-hidden">Action</span>
                  </th>
                </tr>
              </thead>
              {occ.map(({ d, list }) => (
                <tbody key={d}>
                  <tr className={a.dayRow}>
                    <th scope="colgroup" colSpan={6}>
                      {dayLabel(d)}
                      {d === TT_TODAY ? ' · Today' : ''}
                      {d > TERM_LAST_DAY ? ' · make-up week' : ''}
                    </th>
                  </tr>
                  {list.map((o) => (
                    <tr
                      key={o.occId}
                      className={`${tb.clickable} ${o.movedAway ? a.gone : ''}`}
                      tabIndex={0}
                      aria-label={`${o.code} ${o.title}, ${dayLabel(d)} ${o.start}. Open`}
                      onClick={() => openClass(o)}
                      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), openClass(o))}
                    >
                      <td className={a.time}>
                        <span className={a.strike}>
                          {o.start} – {o.end}
                        </span>
                      </td>
                      <td>
                        <span className={p.rowMain}>
                          <span className={`${p.rowTitle} ${a.strike}`}>
                            {o.code} {o.title}
                          </span>
                          <span className={p.rowMeta}>
                            {o.kind} · Semester {o.semester}
                          </span>
                        </span>
                      </td>
                      <td>{teacherName(o.teacher)}</td>
                      <td>{o.room}</td>
                      <td>{o.change ? <Badge tone="warning">Changed</Badge> : o.movedAway ? <Badge>Moved to {slotLabel(o.movedAway.to)}</Badge> : null}</td>
                      <td className={p.actionCell}>
                        <span className={`${p.link} ${p.iconLink}`}>
                          <Icon name="eye" size={16} />
                          View
                        </span>
                      </td>
                    </tr>
                  ))}
                  {!list.length && (
                    <tr>
                      <td colSpan={6} className={p.muted}>
                        No classes
                      </td>
                    </tr>
                  )}
                </tbody>
              ))}
            </table>
          </>
        )}
        {tab === 'changes' &&
          (tt.changes.length ? (
            <>
              <table className={tb.table} aria-label="Class moves">
                <thead>
                  <tr>
                    <th scope="col">Class</th>
                    <th scope="col">From</th>
                    <th scope="col">To</th>
                    <th scope="col">Reason</th>
                    <th scope="col">Published</th>
                    <th scope="col">
                      <span className="visually-hidden">Action</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {changes.rows.map((ch) => {
                    const c = DEPT_CLASSES.find((k) => k.id === ch.classId)!;
                    return (
                      <tr key={ch.id}>
                        <td>
                          <span className={p.rowMain}>
                            <span className={p.rowTitle}>
                              {c.code} {c.title}
                            </span>
                            <span className={p.rowMeta}>{teacherName(c.teacher)}</span>
                          </span>
                        </td>
                        <td className={a.time}>{slotLabel(ch.from)}</td>
                        <td className={a.time}>
                          {slotLabel(ch.to)} · {ch.to.room}
                        </td>
                        <td>{ch.reason}</td>
                        <td>
                          <span className={p.rowMain}>
                            <span>{ch.at}</span>
                            <span className={p.rowMeta}>{ch.via === 'Timetable' ? 'Moved here' : ch.via}</span>
                          </span>
                        </td>
                        <td className={p.actionCell}>
                          <button type="button" className={p.link} onClick={() => undoMove(ch.id)}>
                            Undo
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <Pager paged={changes} noun="moves" />
            </>
          ) : (
            <p className={a.empty}>No classes moved this term. Open a class on By week to move it.</p>
          ))}
        {tab === 'next' &&
          (tt.draft ? (
            <>
              <div className={p.toolbar}>
                <span className={p.sub}>
                  {next.state === 'published' ? `Live · teachers see their class times under Courses → Upcoming` : `Draft saved ${tt.draft.at.toLowerCase()} · teachers see it once the Principal publishes ${next.name}`}
                </span>
                <span className={p.count}>{tt.draft.slots.length} slots a week</span>
              </div>
              <table className={tb.table} aria-label={`${next.name} draft timetable`}>
                <thead>
                  <tr>
                    <th scope="col">Time</th>
                    <th scope="col">Class</th>
                    <th scope="col">Teacher</th>
                    <th scope="col">Room</th>
                  </tr>
                </thead>
                {[1, 2, 3, 4, 5].map((day) => (
                  <tbody key={day}>
                    <tr className={a.dayRow}>
                      <th scope="colgroup" colSpan={4}>
                        {['', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'][day]}
                      </th>
                    </tr>
                    {tt
                      .draft!.slots.filter((x) => x.day === day)
                      .sort((x, y) => mins(x.start) - mins(y.start))
                      .map((x) => (
                        <tr key={`${day}-${x.start}-${x.code}`}>
                          <td className={a.time}>
                            {x.start} – {x.end}
                          </td>
                          <td>
                            <span className={p.rowMain}>
                              <span className={p.rowTitle}>
                                {x.code} {x.title}
                              </span>
                              <span className={p.rowMeta}>{x.kind}</span>
                            </span>
                          </td>
                          {(() => {
                            // Teachers come from the live assignments, so a later assignment shows here too
                            const who = campus.offerings.find((o) => o.term === tt.draft!.term && o.code === x.code)?.teacher ?? x.teacher;
                            return <td className={who ? undefined : p.warn}>{teacherName(who)}</td>;
                          })()}
                          <td>{x.room}</td>
                        </tr>
                      ))}
                  </tbody>
                ))}
              </table>
            </>
          ) : (
            <p className={a.empty}>
              The {next.name} timetable isn’t built yet. Use “Build the {next.name} timetable with KAI” at the top of the page.
            </p>
          ))}
      </section>
      {toast && (
        <Toast
          tone="success"
          message={toast.msg}
          action={
            toast.undo
              ? {
                  label: 'Undo',
                  onClick: () => (toast.undo!(), setToast(null)),
                }
              : undefined
          }
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
}
