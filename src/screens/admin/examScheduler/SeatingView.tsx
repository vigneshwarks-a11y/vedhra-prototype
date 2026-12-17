import { useMemo, useState } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { InfoTip } from '@/components/InfoTip';
import { Pager, usePaged } from '@/components/Pager';
import { SegmentedControl, SelectField } from '@/components/controls';
import { IconButton, Progress } from '@/components/primitives';
import { DAYS, cohortOf, examById, slotLabel } from '@/data/admin/examSchedule.sample';
import type { Placements } from './engine';
import { downloadSeating, plural, slotCmp, seatRows } from './seating';
import { whenText } from './shared';
import tb from '@/components/table.module.css';
import s from './examScheduler.module.css';

type By = 'room' | 'course';
type Sel = { examId: string; room?: string };

/**
 * Seating inside the draft: rooms per day and slot with seats used against capacity, or one row per course, and a seat grid for the
 * room or course picked. Students are placed by roll number from the placements, so the plan is the same every time.
 */
export function SeatingView({ pl, part }: { pl: Placements; part: string }) {
  const [by, setBy] = useState<By>('room');
  const [day, setDay] = useState('all');
  const [sel, setSel] = useState<Sel | null>(null);
  const rows = useMemo(() => seatRows(pl), [pl]);
  const shownRows = rows.filter((r) => day === 'all' || r.day === Number(day));
  const courses = useMemo(
    () =>
      Object.keys(pl)
        .filter((id) => day === 'all' || pl[id].day === Number(day))
        .map((id) => ({ e: examById(id)!, p: pl[id] }))
        .sort((a, b) => a.p.day - b.p.day || slotCmp(a.p.slot, b.p.slot) || a.e.code.localeCompare(b.e.code)),
    [pl, day],
  );
  const pagedRooms = usePaged(shownRows, [by, day, part]);
  const pagedCourses = usePaged(courses, [by, day, part]);
  const paged = by === 'room' ? pagedRooms : pagedCourses;

  const picked = sel ? rows.filter((r) => r.examId === sel.examId && (!sel.room || r.room === sel.room)) : [];
  const pe = sel ? examById(sel.examId) : undefined;

  return (
    <>
      <div className={s.toolbar}>
        <SegmentedControl<By>
          label="Seating view"
          value={by}
          onChange={(v) => {
            setBy(v);
            setSel(null);
          }}
          items={[
            { id: 'room', label: 'Room-wise' },
            { id: 'course', label: 'Course-wise' },
          ]}
        />
        <SelectField label="Day" value={day} onChange={setDay} options={[{ value: 'all', label: 'All days' }, ...DAYS.map((d, i) => ({ value: String(i), label: d }))]} />
        <span className={s.grow}>
          <Button icon="download" onClick={() => downloadSeating(rows, `seating-plan-${part}.csv`)}>
            Download seating plan
          </Button>
        </span>
      </div>

      {sel && pe && picked.length > 0 && (
        <section className={`${s.pad} ${s.detail}`} aria-label="Seat grid">
          <div className={s.head}>
            <div>
              <h2 className={s.h}>{sel.room ?? plural(picked.length, 'room')}</h2>
              <p className={s.sub}>
                {pe.code} {pe.name} · {whenText(pl[pe.id].day, pl[pe.id].slot)}
              </p>
            </div>
            <span className={s.titleRow}>
              <InfoTip label="Seat order">Students sit in roll-number order, 10 seats to a row. Empty seats stay free.</InfoTip>
              <IconButton icon="close" iconSize={16} appearance="secondary" aria-label="Close seat grid" onClick={() => setSel(null)} />
            </span>
          </div>
          {picked.map((r) => (
            <div key={r.room} className={s.seatBlock}>
              {!sel.room && (
                <p className="label-md text-primary">
                  {r.room} · {r.rolls.length} of {r.capacity} seats
                </p>
              )}
              <div className={s.seats}>
                {Array.from({ length: r.capacity }, (_, i) => (
                  <span key={i} className={`${s.seat} ${r.rolls[i] ? '' : s.seatEmpty}`} aria-label={`Seat ${i + 1}, ${r.rolls[i] ?? 'empty'}`}>
                    <span className={s.seatNo}>{i + 1}</span>
                    {r.rolls[i] ?? 'Empty'}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </section>
      )}

      {by === 'room' ? (
        <table className={tb.table} aria-label="Rooms by day and slot">
          <thead>
            <tr>
              <th scope="col">Date and slot</th>
              <th scope="col">Room</th>
              <th scope="col">Exam</th>
              <th scope="col" className={tb.num}>
                Seats used
              </th>
              <th scope="col">Full</th>
              <th scope="col" aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {pagedRooms.rows.map((r) => {
              const e = examById(r.examId)!;
              const pct = Math.round((r.rolls.length / r.capacity) * 100);
              return (
                <tr key={`${r.examId}${r.room}`}>
                  <td className={s.nowrap}>{whenText(r.day, r.slot)}</td>
                  <td>{r.room}</td>
                  <td>
                    <span className={s.rowMain}>
                      <span className={s.rowTitle}>{e.code}</span>
                      <span className={s.rowMeta}>{cohortOf(e.cohort).name}</span>
                    </span>
                  </td>
                  <td className={tb.num}>
                    {r.rolls.length} / {r.capacity}
                  </td>
                  <td>
                    <span className={s.titleRow}>
                      <Progress value={pct} width={72} tone={pct > 95 ? 'warning' : 'neutral'} label={`${r.room} ${pct}% full`} />
                      <span className="tabular">{pct}%</span>
                    </span>
                  </td>
                  <td>
                    <span className={s.actions}>
                      <IconButton icon="eye" iconSize={16} aria-label={`Seat grid for ${r.room}, ${DAYS[r.day]} ${slotLabel(r.slot)}`} onClick={() => setSel({ examId: r.examId, room: r.room })} />
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      ) : (
        <table className={tb.table} aria-label="Seating by course">
          <thead>
            <tr>
              <th scope="col">Exam</th>
              <th scope="col">Date and slot</th>
              <th scope="col" className={tb.num}>
                Students
              </th>
              <th scope="col">Rooms</th>
              <th scope="col" className={tb.num}>
                Seats used
              </th>
              <th scope="col" aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {pagedCourses.rows.map(({ e, p }) => (
              <tr key={e.id}>
                <td>
                  <span className={s.rowMain}>
                    <span className={s.rowTitle}>{e.code}</span>
                    <span className={s.rowMeta}>{e.name}</span>
                  </span>
                </td>
                <td className={s.nowrap}>{whenText(p.day, p.slot)}</td>
                <td className={tb.num}>{e.students}</td>
                <td>{p.rooms.map((r) => r.room).join(', ')}</td>
                <td className={tb.num}>
                  {p.rooms.reduce((n, r) => n + r.students, 0)} / {p.rooms.reduce((n, r) => n + r.seats, 0)}
                </td>
                <td>
                  <span className={s.actions}>
                    <IconButton icon="eye" iconSize={16} aria-label={`Seat grid for ${e.code}`} onClick={() => setSel({ examId: e.id })} />
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {paged.total === 0 && (
        <p className={s.empty}>
          <Icon name="building" size={16} /> No bookings on this day.
        </p>
      )}
      <Pager paged={paged as never} noun={by === 'room' ? 'bookings' : 'exams'} />
    </>
  );
}
