import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { StatStrip } from '@/components/composites';
import { BackLink, PageHeader } from '@/components/controls';
import { EXAMS, cycleById, ruleLabel, type Level } from '@/data/admin/examSchedule.sample';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { logAudit } from '@/store/audit';
import { partOf, publishCycle, useExamSchedule } from '@/store/examSchedule';
import { statsOf } from './engine';
import { LevelTile } from './shared';
import { afterPublish } from '@/screens/admin/journeys/exams/examJourney';
import s from './examScheduler.module.css';

/**
 * Admin · Exam scheduling · Publish (/admin/exams/cycles/:cycleId/publish), a full page. What goes out, what is left out,
 * and which rules were turned off; "Confirm and publish" sets the drafts to published.
 */
export function PublishDraft() {
  const { cycleId = '' } = useParams();
  const cycle = cycleById(cycleId);
  usePageBreadcrumb(`Exam timetable / Publish`);
  const st = useExamSchedule();
  const nav = useNavigate();
  if (!cycle) return <Navigate to="/admin/exams/cycles" replace />;
  const parts = (['PG', 'UG'] as Level[]).map((p) => ({ p, ...partOf(cycle.id, p, st) }));
  const drafts = parts.filter((x) => x.state === 'draft');
  if (!drafts.length) return <Navigate to="/admin/exams/cycles" replace />;
  const left = parts.filter((x) => x.state === 'none');
  const sums = drafts.map((d) => ({ d, st: statsOf(d.placements, [d.p]) }));
  const total = sums.reduce((a, x) => ({ exams: a.exams + x.st.scheduled, bookings: a.bookings + x.st.bookings, duties: a.duties + x.st.duties }), { exams: 0, bookings: 0, duties: 0 });
  const out = drafts.flatMap((d) => EXAMS.filter((e) => e.level === d.p && !d.placements[e.id]));
  const off = [...new Set(drafts.flatMap((d) => d.off))];

  const confirm = () => {
    publishCycle(cycle.id);
    // Overall user flow: students see their exams; the Dean's hand-off closes with a reply
    afterPublish(cycle.id);
    logAudit({ area: 'Examinations', action: 'Published the exam timetable', record: cycle.name, detail: drafts.map((d) => d.p).join(' and ') });
    nav('/admin/exams/cycles', { state: { toast: `${drafts.map((d) => d.p).join(' and ')} timetable published for ${cycle.name}. Students see their date, time, room and seat.` } });
  };

  return (
    <div className={s.page}>
      <BackLink to={`/admin/exams/cycles/${cycle.id}/draft?part=${drafts[0].p}`}>Draft timetable</BackLink>
      <PageHeader title={`Publish ${cycle.name}`} subtitle={drafts.map((d) => `${d.p} v${d.version}`).join(' · ')} kaiLine={false} />
      <StatStrip
        label="What will be published"
        stats={[
          { label: 'Exams', value: total.exams },
          { label: 'Room bookings', value: total.bookings },
          { label: 'Invigilation duties', value: total.duties },
        ]}
      />
      <section className={`${s.card} ${s.pad}`}>
        <div className={s.section}>
          <h2 className={s.h}>Left out</h2>
          {out.length ? (
            <ul className={s.bullets}>
              {out.map((e) => (
                <li key={e.id}>
                  {e.code} {e.name} · {e.students} students
                </li>
              ))}
            </ul>
          ) : (
            <p className="body-md text-secondary">Nothing. Every exam is scheduled.</p>
          )}
        </div>
        <div className={s.section}>
          <h2 className={s.h}>Rules turned off</h2>
          {off.length ? (
            <ul className={s.bullets}>
              {off.map((r) => (
                <li key={r}>{ruleLabel(r)}</li>
              ))}
            </ul>
          ) : (
            <p className="body-md text-secondary">None.</p>
          )}
        </div>
        <div className={s.section}>
          <h2 className={s.h}>Parts still not scheduled</h2>
          {left.length ? (
            <p className={`${s.titleRow} body-md`}>
              {left.map((x) => (
                <LevelTile key={x.p} level={x.p} />
              ))}
              stay unscheduled and are not published.
            </p>
          ) : (
            <p className="body-md text-secondary">None.</p>
          )}
        </div>
        <div className={s.btnRow}>
          <Button variant="primary" onClick={confirm}>
            Confirm and publish
          </Button>
          <Button to={`/admin/exams/cycles/${cycle.id}/draft?part=${drafts[0].p}`}>Cancel</Button>
        </div>
      </section>
    </div>
  );
}
