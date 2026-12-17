import { useMemo, useState } from 'react';
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { InfoTip } from '@/components/InfoTip';
import { Pager, usePaged } from '@/components/Pager';
import { BackLink, Input } from '@/components/controls';
import { Badge } from '@/components/primitives';
import { FACULTY, cohortOf, cycleById, examById } from '@/data/admin/examSchedule.sample';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { allPlacements, partOf, setInvigilator, useExamSchedule } from '@/store/examSchedule';
import { useExamRules } from '@/store/examRules';
import { dutiesByFaculty } from './InvigilatorView';
import { whenText } from './shared';
import tb from '@/components/table.module.css';
import s from './examScheduler.module.css';

/**
 * Admin · Exam scheduling · Change invigilator (/admin/exams/cycles/:cycleId/exams/:examId/invigilator?room=n), a full page.
 * Lists faculty who are free in that day and slot (not on any duty in it), fewest duties first. Pick one and save.
 */
export function ChangeInvigilator() {
  const { cycleId = '', examId = '' } = useParams();
  const [qs] = useSearchParams();
  const cycle = cycleById(cycleId);
  const exam = examById(examId);
  usePageBreadcrumb(`Exam cycles / ${exam?.code ?? 'Exam'} / Change invigilator`);
  const st = useExamSchedule();
  const rules = useExamRules();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [pick, setPick] = useState<string | null>(null);
  const idx = Number(qs.get('room') ?? 0);
  const all = cycle ? allPlacements(cycle.id, st) : {};
  const pl = exam ? all[exam.id] : undefined;
  const part = exam?.level ?? 'PG';
  const ps = cycle ? partOf(cycle.id, part, st) : undefined;

  const free = useMemo(() => {
    if (!pl) return [];
    const duties = dutiesByFaculty(all);
    const busy = new Set<string>();
    Object.entries(all).forEach(([id, p]) => {
      if (p.day === pl.day && p.slot === pl.slot) p.invigilators.forEach((f, i) => !(id === examId && i === idx) && busy.add(f));
    });
    const own = !('own' in rules.off);
    return FACULTY.filter((f) => !busy.has(f) && f !== pl.invigilators[idx] && !(own && f === exam?.teacher))
      .map((f) => ({ f, n: duties.get(f)?.length ?? 0 }))
      .sort((a, b) => a.n - b.n || a.f.localeCompare(b.f));
  }, [all, pl, examId, idx, exam, rules.off]);
  const shown = free.filter((x) => x.f.toLowerCase().includes(q.trim().toLowerCase()));
  const paged = usePaged(shown, [q]);

  if (!cycle || !exam || !pl || !ps || ps.state !== 'draft' || !pl.rooms[idx]) return <Navigate to="/admin/exams/cycles" replace />;
  const back = `/admin/exams/cycles/${cycle.id}/draft?part=${part}&view=invigilators`;
  const save = () => {
    if (pick && setInvigilator(cycle.id, exam.id, idx, pick)) nav(back, { state: { toast: `${pick} now invigilates ${pl.rooms[idx].room} for ${exam.code}` } });
  };

  return (
    <div className={s.page}>
      <BackLink to={back}>Draft timetable</BackLink>
      <section className={`${s.card} ${s.pad}`}>
        <h1 className="heading-xl text-primary">Change invigilator</h1>
        <dl className={s.facts} style={{ marginTop: 'var(--space-12)' }}>
          <div>
            <dt>Exam</dt>
            <dd>
              {exam.code} {exam.name}
            </dd>
          </div>
          <div>
            <dt>Cohort</dt>
            <dd>{cohortOf(exam.cohort).name}</dd>
          </div>
          <div>
            <dt>Date and slot</dt>
            <dd>{whenText(pl.day, pl.slot)}</dd>
          </div>
          <div>
            <dt>Room</dt>
            <dd>{pl.rooms[idx].room}</dd>
          </div>
          <div>
            <dt>Now</dt>
            <dd>{pl.invigilators[idx]}</dd>
          </div>
        </dl>
      </section>

      <section className={s.card} aria-label="Free faculty">
        <div className={s.toolbar}>
          <h2 className={s.h}>
            Free faculty · {free.length}{' '}
            <InfoTip label="Who is listed">Faculty with no duty in this day and slot, fewest duties first. The course teacher is left out while that rule is on.</InfoTip>
          </h2>
          <Input icon="search" aria-label="Search faculty" placeholder="Search faculty" value={q} onChange={(e) => setQ(e.target.value)} className={`${s.search} ${s.grow}`} />
        </div>
        <table className={tb.table}>
          <thead>
            <tr>
              <th scope="col">Faculty</th>
              <th scope="col" className={tb.num}>
                Duties
              </th>
              <th scope="col" aria-label="Pick" />
            </tr>
          </thead>
          <tbody>
            {paged.rows.map(({ f, n }) => (
              <tr key={f}>
                <td>{f}</td>
                <td className={tb.num}>{n}</td>
                <td>
                  <span className={s.actions}>
                    {pick === f ? (
                      <Badge tone="success">Selected</Badge>
                    ) : (
                      <Button size="sm" onClick={() => setPick(f)}>
                        Select
                      </Button>
                    )}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!shown.length && (
          <p className={s.empty}>
            <Icon name="users" size={16} /> No free faculty match.
          </p>
        )}
        <Pager paged={paged as never} noun="faculty" />
      </section>

      <div className={s.btnRow} style={{ marginTop: 0 }}>
        <Button variant="primary" disabled={!pick} onClick={save}>
          Save
        </Button>
        <Button to={back}>Cancel</Button>
      </div>
    </div>
  );
}
