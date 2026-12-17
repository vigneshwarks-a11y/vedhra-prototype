import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { CYCLES, fmt, type Level } from '@/data/examTimetable.sample';
import { pauseFlow, useTimetableStore } from './timetableStore';
import s from './timetable.module.css';

const CYCLE = CYCLES[0];

/** Header action on Exams: start, resume or open the exam timetable with KAI. */
export function TimetableKaiButton() {
  const st = useTimetableStore();
  // Once there is a set-up, draft or published timetable, the card below owns the next step
  if (st.paused || st.record) return null;
  return (
    <Button variant="ai" to="/exams/timetable/new">
      Create timetable with KAI
    </Button>
  );
}

/**
 * Exam timetable card on Exams: shows a KAI set-up left with Save & exit, the saved draft, or the published
 * timetable. Hidden until there is something to show.
 */
export function ExamTimetableCard() {
  const st = useTimetableStore();
  if (!st.paused && !st.record) return null;
  const rec = st.record;
  const rest = (['PG', 'UG'] as Level[]).filter((l) => st.levels[l] === 'none');
  return (
    <section className={s.card} aria-labelledby="tt-card">
      <div className={s.cardHead}>
        <span className={s.cardTile} aria-hidden="true">
          <Icon name="calendar" size={20} />
        </span>
        <div className={s.cardText}>
          <p className={s.cardTitle}>
            <span id="tt-card" className="heading-sm text-primary">
              Exam timetable · {CYCLE.name}
            </span>
            {st.paused ? (
              <Badge tone="ai">KAI set-up saved</Badge>
            ) : rec?.status === 'published' ? (
              <Badge tone="success">Published · v{rec.version}</Badge>
            ) : (
              <Badge tone="ai">Draft {rec?.version} · not published</Badge>
            )}
          </p>
          <p className="body-xs text-secondary">
            {st.paused
              ? `${st.paused.scopeLabel ? `Scope: ${st.paused.scopeLabel}` : 'Scope not chosen yet'} · ${st.paused.rules.filter((r) => !st.paused!.removed.includes(r.id)).length} rules so far · nothing generated yet`
              : rec?.status === 'published'
                ? `${rec.scopeLabel} · published ${rec.savedAt} · students and faculty can see it${rest.length ? ` · ${rest.join(' and ')} not scheduled yet` : ''}`
                : `${rec?.scopeLabel} · saved ${rec?.savedAt} · only the exam cell can see it`}
          </p>
        </div>
        <div className={s.cardActions}>
          {st.paused ? (
            <>
              <Button size="sm" onClick={() => pauseFlow(null)}>
                Discard set-up
              </Button>
              <Button size="sm" variant="ai" to="/exams/timetable/new">
                Resume with KAI
              </Button>
            </>
          ) : rec?.status === 'draft' ? (
            <Button size="sm" variant="primary" to="/exams/timetable/new?view=draft">
              Open draft
            </Button>
          ) : rest.length ? (
            <Button size="sm" variant="ai" to={`/exams/timetable/new?scope=${rest[0]}`}>
              Schedule {rest[0]} with KAI
            </Button>
          ) : null}
        </div>
      </div>
      {rec && !st.paused && (
        <dl className={s.cardStats}>
          <div>
            <dt className="body-xs text-secondary">Exams scheduled</dt>
            <dd className="heading-md text-primary tabular">
              {rec.stats.placed} <span className="body-xs text-tertiary">of {rec.stats.total}</span>
            </dd>
          </div>
          <div>
            <dt className="body-xs text-secondary">Backlog</dt>
            <dd className={`heading-md tabular ${rec.stats.backlog ? 'text-warning' : 'text-success'}`}>{rec.stats.backlog}</dd>
          </div>
          <div>
            <dt className="body-xs text-secondary">Room bookings</dt>
            <dd className="heading-md text-primary tabular">{rec.stats.rooms}</dd>
          </div>
          <div>
            <dt className="body-xs text-secondary">Students fully scheduled</dt>
            <dd className="heading-md text-primary tabular">
              {fmt(rec.stats.ok)} <span className="body-xs text-tertiary">of {fmt(rec.stats.studs)}</span>
            </dd>
          </div>
        </dl>
      )}
    </section>
  );
}
