import { useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { InfoTip } from '@/components/InfoTip';
import { BackLink, SelectField } from '@/components/controls';
import { Badge } from '@/components/primitives';
import { Icon } from '@/components/Icon';
import { DAYS, SLOTS, cohortOf, cycleById, examById, unfitOf, type SlotId } from '@/data/admin/examSchedule.sample';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { allPlacements, moveExam, partOf, useExamSchedule } from '@/store/examSchedule';
import { checkMove, nearestFree } from './engine';
import { LevelTile, whenText } from './shared';
import tb from '@/components/table.module.css';
import s from './examScheduler.module.css';

/**
 * Admin · Exam scheduling · One exam (/admin/exams/cycles/:cycleId/exams/:examId), a full page. Details, rooms and invigilators,
 * and a Move form that re-checks clashes as the date and slot change. A blocked move can't be saved.
 */
export function ExamRecord() {
  const { cycleId = '', examId = '' } = useParams();
  const cycle = cycleById(cycleId);
  const exam = examById(examId);
  usePageBreadcrumb(`Exam cycles / ${exam?.code ?? 'Exam'}`);
  const st = useExamSchedule();
  const nav = useNavigate();
  const part = exam?.level ?? 'PG';
  const p = cycle ? partOf(cycle.id, part, st) : undefined;
  const all = cycle ? allPlacements(cycle.id, st) : {};
  const pl = exam ? all[exam.id] : undefined;
  const [day, setDay] = useState<number | null>(null);
  const [slot, setSlot] = useState<SlotId | null>(null);
  const curDay = day ?? pl?.day ?? 0;
  const curSlot = slot ?? pl?.slot ?? 'M';
  const check = useMemo(() => (exam ? checkMove(all, exam.id, curDay, curSlot, p?.cfg ?? null) : null), [all, exam, curDay, curSlot, p?.cfg]);
  const near = useMemo(() => (exam ? nearestFree(all, exam.id, p?.cfg ?? null) : null), [all, exam, p?.cfg]);
  if (!cycle || !exam || !p || p.state === 'none') return <Navigate to="/admin/exams/cycles" replace />;

  const back = `/admin/exams/cycles/${cycle.id}/draft?part=${part}`;
  const readOnly = p.state === 'published';
  const same = !!pl && curDay === pl.day && curSlot === pl.slot;
  const u = unfitOf(exam.id);
  const save = () => {
    if (!check || check.status === 'blocked' || same) return;
    if (moveExam(cycle.id, part, exam.id, curDay, curSlot)) nav(back, { state: { toast: `${exam.code} moved to ${whenText(curDay, curSlot)}. No clashes` } });
  };
  const tone = check?.status === 'ok' ? 'success' : check?.status === 'warn' ? 'warning' : 'danger';

  return (
    <div className={s.page}>
      <BackLink to={back}>Draft timetable</BackLink>
      <section className={`${s.card} ${s.pad}`}>
        <div className={s.head}>
          <div>
            <h1 className="heading-xl text-primary">
              {exam.code} {exam.name}
            </h1>
            <p className="body-md text-secondary">
              {cohortOf(exam.cohort).name} · {exam.students} students
            </p>
          </div>
          <span className={s.titleRow}>
            <LevelTile level={exam.level} />
            <Badge tone={exam.core ? 'info' : 'neutral'}>{exam.core ? 'Core' : 'Elective'}</Badge>
            {!pl && <Badge tone="warning">Unscheduled</Badge>}
          </span>
        </div>
        <dl className={s.facts} style={{ marginTop: 'var(--space-16)' }}>
          <div>
            <dt>Cohort</dt>
            <dd>{cohortOf(exam.cohort).name}</dd>
          </div>
          <div>
            <dt>Students</dt>
            <dd>{exam.students}</dd>
          </div>
          <div>
            <dt>Type</dt>
            <dd>{exam.core ? 'Core' : 'Elective'}</dd>
          </div>
          <div>
            <dt>Date and slot</dt>
            <dd>{pl ? whenText(pl.day, pl.slot) : 'Not scheduled'}</dd>
          </div>
          <div>
            <dt>Course teacher</dt>
            <dd>{exam.teacher}</dd>
          </div>
        </dl>
      </section>

      {pl && (
        <section className={s.card} aria-label="Rooms and invigilators">
          <table className={tb.table}>
            <thead>
              <tr>
                <th scope="col">Room</th>
                <th scope="col" className={tb.num}>
                  Seats
                </th>
                <th scope="col" className={tb.num}>
                  Students
                </th>
                <th scope="col">Invigilator</th>
                <th scope="col" aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {pl.rooms.map((r, i) => (
                <tr key={r.room}>
                  <td>{r.room}</td>
                  <td className={tb.num}>{r.seats}</td>
                  <td className={tb.num}>{r.students}</td>
                  <td>{pl.invigilators[i]}</td>
                  <td>
                    <span className={s.actions}>
                      {!readOnly && (
                        <Link to={`/admin/exams/cycles/${cycle.id}/exams/${exam.id}/invigilator?room=${i}`} aria-label={`Change invigilator for ${r.room}`}>
                          <Icon name="edit" size={16} />
                        </Link>
                      )}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {!readOnly && (
        <section className={`${s.card} ${s.pad}`} aria-labelledby="move">
          <h2 id="move" className={s.h}>
            {pl ? 'Move' : 'Place'}
            {u && (
              <>
                {' '}
                <InfoTip label="Why it didn’t fit">{u.reason}</InfoTip>
              </>
            )}
          </h2>
          <div className={s.form}>
            <SelectField label="Date" value={String(curDay)} onChange={(v) => setDay(Number(v))} options={DAYS.map((d, i) => ({ value: String(i), label: d }))} />
            <SelectField label="Slot" value={curSlot} onChange={(v) => setSlot(v as SlotId)} options={SLOTS.map((x) => ({ value: x.id, label: `${x.label} · ${x.time}` }))} />
          </div>
          {check && !same && (
            <div className={s.check}>
              <span className={`${s.iconTile} ${s[`tone_${tone}`]}`}>
                <Icon name={check.status === 'ok' ? 'check' : 'alert'} size={16} />
              </span>
              <span className="body-md">{check.message}</span>
            </div>
          )}
          {near && (check?.status === 'blocked' || same) && (
            <p className="body-sm text-secondary" style={{ marginTop: 'var(--space-12)' }}>
              Nearest clash-free slot: {whenText(near.day, near.slot)}{' '}
              <button
                type="button"
                className={s.more}
                onClick={() => {
                  setDay(near.day);
                  setSlot(near.slot);
                }}
              >
                Use it
              </button>
            </p>
          )}
          <div className={s.btnRow}>
            <Button variant="primary" onClick={save} disabled={!check || check.status === 'blocked' || same}>
              Save
            </Button>
            <Button to={back}>Cancel</Button>
          </div>
        </section>
      )}
    </div>
  );
}
