import { Badge } from '@/components/primitives';
import { Link } from 'react-router-dom';
import { Button } from '@/components/Button';
import { FULL_CYCLE } from '@/data/admin/examSchedule.sample';
import { usePublishedExams } from '@/data/shared/publishedExams';
import { useAdminRole } from '@/screens/admin/adminRole';
import type { Assignment } from '@/screens/admin/assign/assignStore';
import { useExamSchedule } from '@/store/examSchedule';
import { EXAM_TT_ITEM, draftParts, draftStats } from './examJourney';
import j from '../admissions/journey.module.css';

export const isExamHandoff = (a: Assignment) => a.itemId === EXAM_TT_ITEM;

/** On the Dean's exam timetable draft in the Exam Controller's Tasks: where the draft stands, then Publish */
export function ExamHandoffPanel({ a }: { a: Assignment }) {
  useExamSchedule();
  const role = useAdminRole();
  const pub = usePublishedExams();
  const st = draftStats();
  const drafting = draftParts().length > 0;
  return (
    <section className={j.card} aria-label="Exam timetable draft">
      <div className={j.spread}>
        <h2 className="heading-sm">Exam timetable</h2>
        <Badge tone={drafting ? 'warning' : st ? 'success' : 'neutral'}>{drafting ? 'Draft' : st ? 'Published' : 'No draft'}</Badge>
      </div>
      {st ? (
        <>
          <dl className={j.figs}>
            <div className={j.fig}>
              <dt className="body-xs text-tertiary">Placed</dt>
              <dd className="label-md">{`${st.scheduled} of ${st.inScope}`}</dd>
            </div>
            <div className={j.fig}>
              <dt className="body-xs text-tertiary">To fix</dt>
              <dd className="label-md">{st.backlog}</dd>
            </div>
            <div className={j.fig}>
              <dt className="body-xs text-tertiary">Clashes</dt>
              <dd className="label-md">{st.conflicts}</dd>
            </div>
          </dl>
          <p className="body-xs text-tertiary">{`${st.parts.join(' and ')} · ${st.bookings} room bookings · ${st.duties} invigilation duties`}</p>
        </>
      ) : (
        <p className="body-sm text-secondary">Draft not in this browser. Ask the Dean to rebuild it with KAI.</p>
      )}
      {pub && !drafting && <p className="body-sm">{`Published ${pub.cycle} · ${pub.rows.length} papers`}</p>}
      <div className={j.row}>
        {drafting && role.key === 'exams' && a.status === 'open' ? (
          <>
            <Button variant="secondary" icon="arrow-right" to={`/admin/exams/cycles/${FULL_CYCLE}/publish`}>
              Review and publish
            </Button>
            <Link className={j.link} to={`/admin/exams/cycles/${FULL_CYCLE}/draft`}>
              Open the draft
            </Link>
          </>
        ) : (
          <Button to={`/admin/exams/cycles/${FULL_CYCLE}/draft`}>Open the draft</Button>
        )}
        {role.key === 'exams' && (
          <Link className={j.link} to="/admin/kai/exam-schedule">
            Scheduling agent
          </Link>
        )}
      </div>
    </section>
  );
}
