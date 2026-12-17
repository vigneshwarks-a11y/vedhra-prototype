import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useChartTip } from '@/components/ChartTip';
import { Icon } from '@/components/Icon';
import { InfoTip } from '@/components/InfoTip';
import { Pager, usePaged } from '@/components/Pager';
import { Input, SegmentedControl, SelectField } from '@/components/controls';
import { DAYS, FACULTY, examById, slotLabel } from '@/data/admin/examSchedule.sample';
import type { Placements } from './engine';
import { plural, slotCmp } from './seating';
import { whenText } from './shared';
import tb from '@/components/table.module.css';
import s from './examScheduler.module.css';

type By = 'room' | 'faculty';

/** Duties per faculty across a whole cycle (PG and UG share the pool) */
export function dutiesByFaculty(all: Placements) {
  const m = new Map<string, { examId: string; room: string; day: number; slot: 'M' | 'E' }[]>();
  Object.entries(all).forEach(([id, p]) => p.invigilators.forEach((f, i) => m.set(f, [...(m.get(f) ?? []), { examId: id, room: p.rooms[i]?.room ?? '', day: p.day, slot: p.slot }])));
  return m;
}

/**
 * Invigilators inside the draft: one row per room duty (change opens a full page), or one row per faculty with a load bar.
 * `mine` is this part's placements, `all` is the whole cycle so a faculty's load counts every duty.
 */
export function InvigilatorView({ mine, all, cycleId, part, readOnly }: { mine: Placements; all: Placements; cycleId: string; part: string; readOnly: boolean }) {
  const [by, setBy] = useState<By>('room');
  const [day, setDay] = useState('all');
  const [q, setQ] = useState('');
  const { bind, tipEl } = useChartTip();

  const duties = useMemo(
    () =>
      Object.entries(mine)
        .flatMap(([id, p]) => p.rooms.map((r, i) => ({ id, i, p, room: r.room, who: p.invigilators[i] })))
        .filter((d) => day === 'all' || d.p.day === Number(day))
        .sort((a, b) => a.p.day - b.p.day || slotCmp(a.p.slot, b.p.slot) || a.room.localeCompare(b.room, undefined, { numeric: true })),
    [mine, day],
  );
  const byFac = useMemo(() => dutiesByFaculty(all), [all]);
  const faculty = useMemo(() => {
    const top = Math.max(1, ...[...byFac.values()].map((v) => v.length));
    const max = Math.max(top, 6);
    return {
      max,
      list: FACULTY.map((f) => ({ f, n: byFac.get(f)?.length ?? 0 }))
        .filter((x) => x.f.toLowerCase().includes(q.trim().toLowerCase()))
        .sort((a, b) => b.n - a.n || a.f.localeCompare(b.f)),
    };
  }, [byFac, q]);
  const pagedDuty = usePaged(duties, [by, day, part]);
  const pagedFac = usePaged(faculty.list, [by, q, part]);

  return (
    <>
      <div className={s.toolbar}>
        <SegmentedControl<By>
          label="Invigilator view"
          value={by}
          onChange={setBy}
          items={[
            { id: 'room', label: 'Room-wise' },
            { id: 'faculty', label: 'Faculty-wise' },
          ]}
        />
        {by === 'room' ? (
          <SelectField label="Day" value={day} onChange={setDay} options={[{ value: 'all', label: 'All days' }, ...DAYS.map((d, i) => ({ value: String(i), label: d }))]} />
        ) : (
          <Input icon="search" aria-label="Search faculty" placeholder="Search faculty" value={q} onChange={(e) => setQ(e.target.value)} className={s.search} />
        )}
      </div>

      {by === 'room' ? (
        <>
          <table className={tb.table} aria-label="Invigilators by room">
            <thead>
              <tr>
                <th scope="col">Date and slot</th>
                <th scope="col">Room</th>
                <th scope="col">Exam</th>
                <th scope="col">Invigilator</th>
                <th scope="col" aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {pagedDuty.rows.map((d) => {
                const e = examById(d.id)!;
                return (
                  <tr key={`${d.id}${d.i}`}>
                    <td className={s.nowrap}>{whenText(d.p.day, d.p.slot)}</td>
                    <td>{d.room}</td>
                    <td>{e.code}</td>
                    <td>{d.who}</td>
                    <td>
                      <span className={s.actions}>
                        {!readOnly && (
                          <Link to={`/admin/exams/cycles/${cycleId}/exams/${d.id}/invigilator?room=${d.i}&part=${part}`} aria-label={`Change invigilator for ${d.room}, ${e.code}`}>
                            <Icon name="edit" size={16} />
                          </Link>
                        )}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <Pager paged={pagedDuty as never} noun="duties" />
        </>
      ) : (
        <>
          {tipEl}
          <table className={tb.table} aria-label="Invigilator load by faculty">
            <thead>
              <tr>
                <th scope="col">Faculty</th>
                <th scope="col" className={tb.num}>
                  Duties
                </th>
                <th scope="col">
                  Load <InfoTip label="About load">Duties in this cycle, PG and UG together. Hover a bar for the dates.</InfoTip>
                </th>
              </tr>
            </thead>
            <tbody>
              {pagedFac.rows.map(({ f, n }) => {
                const list = byFac.get(f) ?? [];
                return (
                  <tr key={f}>
                    <td>{f}</td>
                    <td className={tb.num}>{n}</td>
                    <td>
                      <span className={s.loadTrack}>
                        <span
                          className={`${s.loadFill} ${n >= 5 && n >= faculty.max ? s.loadHot : ''}`}
                          style={{ width: `${Math.max(2, (n / faculty.max) * 100)}%` }}
                          {...bind(f, {
                            title: f,
                            rows: [
                              { label: 'Duties', value: String(n) },
                              ...list.slice(0, 5).map((d) => ({ label: `${DAYS[d.day]} · ${slotLabel(d.slot)}`, value: d.room })),
                              ...(list.length > 5 ? [{ label: 'More', value: plural(list.length - 5, 'duty', 'duties') }] : []),
                            ],
                          })}
                        />
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <Pager paged={pagedFac as never} noun="faculty" />
        </>
      )}
    </>
  );
}
