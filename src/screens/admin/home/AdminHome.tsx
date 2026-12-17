import { Link } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon, type IconName } from '@/components/Icon';
import { PageHeader } from '@/components/controls';
import { StatStrip } from '@/components/composites';
import { AP_KIND, HOD, type ApKind } from '@/data/admin/approvals.sample';
import { daysLeft, dueText, failed, mine, useApprovals, useAudit } from '@/screens/admin/approvals/store';
import { ownerName, sla, useDesk } from '@/screens/admin/serviceDesk/store';
import { useCampus } from '@/store/campus';
import { useActivities } from '@/data/studentActivities.sample';
import { eventsFrom, proofOverdue, proofToCheck, waitingForMe } from '@/screens/admin/campus/eventOd';
import { internalNeedsYou, useInternalMarks } from '@/store/internalMarks';
import { eligibilityNeedsYou, useEligibilityState } from '@/store/eligibility';
import { resultsNeedsYou, useResults } from '@/store/results';
import { useCredits } from '@/store/attendance';
import s from './AdminHome.module.css';

const KIND_ICON: Record<ApKind, IconName> = {
  od: 'trophy',
  leave: 'calendar',
  timetable: 'clock',
  revaluation: 'file',
  fees: 'wallet',
  condonation: 'attendance',
  elective: 'book',
  other: 'support',
};
const time = (t: number) =>
  new Date(t).toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  });

/**
 * HOD · Home (/admin). A queue, not a dashboard: what needs the Psychology HOD today, from Approvals and the
 * Service desk, and what was done. One “… with KAI” button in the header.
 */
export function AdminHome() {
  const approvals = useApprovals();
  const { list } = useDesk();
  const audit = useAudit();
  const campus = useCampus();
  const next = campus.terms.find((x) => x.state === 'draft' || x.state === 'requested' || x.state === 'published');
  // Event OD waiting for the HOD, and overdue proof (Campus life)
  const acts = useActivities();
  const odEvents = eventsFrom(acts)
    .map((e) => ({
      e,
      mine: e.acts.filter(waitingForMe).length,
      check: e.acts.filter(proofToCheck).length,
      late: e.acts.filter((a) => proofOverdue(e, a) && !a.reminded).length,
    }))
    .filter((x) => x.mine || x.check || x.late);
  const noTeacher = next ? campus.offerings.filter((o) => o.term === next.id && !o.teacher) : [];

  const toDecide = approvals.filter((a) => a.state === 'pending');
  const soon = toDecide.filter((a) => daysLeft(a) <= 1);
  const open = list.filter((t) => t.open && !t.meta.restricted);
  const overdue = open.filter((t) => t.stage !== 'approval' && sla(t).k === 'overdue');
  // Exams: internal marks to check, the eligibility list to certify, results to sign (each store says what's due)
  useInternalMarks();
  useEligibilityState();
  useResults();
  useCredits();
  const exams: { id: string; title: string; meta: string; to: string; icon: IconName }[] = [
    ...internalNeedsYou().map((x) => ({ ...x, icon: 'task' as IconName })),
    ...eligibilityNeedsYou().map((x) => ({ ...x, icon: 'exam' as IconName })),
    ...resultsNeedsYou().map((x) => ({ ...x, icon: 'trophy' as IconName })),
  ];
  const urgent = [...soon, ...toDecide.filter((a) => daysLeft(a) > 1 && failed(a).length)].slice(0, 5);

  return (
    <div className={s.page}>
      <PageHeader
        title={`Good morning, ${HOD.short}`}
        subtitle={`Tuesday 24 November · what needs you in ${HOD.dept} today`}
        kaiLine={false}
        actions={
          <Button variant="ai" to="/admin/kai/approvals">
            Clear today’s approvals with KAI
          </Button>
        }
      />

      <StatStrip
        variant="compact"
        label="Today"
        stats={[
          { label: 'Approvals to decide', value: String(toDecide.length) },
          {
            label: 'Due today or tomorrow',
            value: String(soon.length),
            tone: soon.length ? 'warning' : undefined,
          },
          { label: 'Service requests open', value: String(open.length) },
          {
            label: 'Past the SLA',
            value: String(overdue.length),
            tone: overdue.length ? 'danger' : undefined,
          },
        ]}
      />

      <div className={s.grid}>
        <section className={s.card} aria-labelledby="needs">
          <header className={s.cardHead}>
            <h2 id="needs" className={s.h}>
              Needs you today
            </h2>
            <Link to="/admin/approvals" className={s.more}>
              All approvals
            </Link>
          </header>
          {urgent.length === 0 && overdue.length === 0 && noTeacher.length === 0 && odEvents.length === 0 && exams.length === 0 && <p className={s.empty}>Nothing urgent. Approvals due later this week are in Approvals.</p>}
          <ul className={s.rows}>
            {urgent.map((a) => {
              const miss = failed(a).length;
              return (
                <li key={a.id}>
                  <Link to={`/admin/approvals/${a.id}`} className={s.row}>
                    <span className={s.tile}>
                      <Icon name={KIND_ICON[a.kind]} size={16} />
                    </span>
                    <span className={s.rowMain}>
                      <span className={s.rowTitle}>{a.title}</span>
                      <span className={s.rowMeta}>
                        {a.who.name} · {AP_KIND[a.kind]}
                        {mine(a) ? '' : ` · you recommend to the ${a.approver}`}
                      </span>
                    </span>
                    <span className={s.rowSide}>
                      <span className={daysLeft(a) <= 1 ? s.warn : undefined}>{dueText(a)}</span>
                      {miss > 0 && (
                        <span className={s.warn}>
                          {miss} check{miss === 1 ? '' : 's'} not met
                        </span>
                      )}
                    </span>
                    <span className={s.view} aria-hidden="true">
                      <Icon name="eye" size={16} />
                      View
                    </span>
                  </Link>
                </li>
              );
            })}
            {odEvents.map(({ e, mine, check, late }) => (
              <li key={e.key}>
                <Link to={`/admin/campus/events/${encodeURIComponent(e.key)}`} className={s.row}>
                  <span className={s.tile}>
                    <Icon name="event" size={16} />
                  </span>
                  <span className={s.rowMain}>
                    <span className={s.rowTitle}>
                      {mine ? `${mine} OD ${mine === 1 ? 'request' : 'requests'} for ${e.title}` : check ? `${check} ${check === 1 ? 'proof' : 'proofs'} to check for ${e.title}` : `Proof overdue for ${e.title}`}
                    </span>
                    <span className={s.rowMeta}>
                      {e.org} · {mine ? 'Events and OD' : check ? 'Uploaded by the students' : `${late} ${late === 1 ? 'student hasn’t' : 'students haven’t'} sent it`}
                    </span>
                  </span>
                  <span className={s.rowSide}>
                    <span className={mine || check ? s.warn : s.bad}>{mine || check ? 'Waiting for you' : 'Overdue'}</span>
                  </span>
                  <span className={s.view} aria-hidden="true">
                    <Icon name="eye" size={16} />
                    View
                  </span>
                </Link>
              </li>
            ))}
            {exams.map((x) => (
              <li key={x.id}>
                <Link to={x.to} className={s.row}>
                  <span className={s.tile}>
                    <Icon name={x.icon} size={16} />
                  </span>
                  <span className={s.rowMain}>
                    <span className={s.rowTitle}>{x.title}</span>
                    <span className={s.rowMeta}>{x.meta}</span>
                  </span>
                  <span className={s.rowSide}>
                    <span>Exams</span>
                  </span>
                  <span className={s.view} aria-hidden="true">
                    <Icon name="eye" size={16} />
                    View
                  </span>
                </Link>
              </li>
            ))}
            {next && noTeacher.length > 0 && (
              <li>
                <Link to="/admin/people/assignments" className={s.row}>
                  <span className={s.tile}>
                    <Icon name="briefcase" size={16} />
                  </span>
                  <span className={s.rowMain}>
                    <span className={s.rowTitle}>
                      {noTeacher.length} {next.name} {noTeacher.length === 1 ? 'course has' : 'courses have'} no teacher
                    </span>
                    <span className={s.rowMeta}>
                      {noTeacher.map((o) => o.code).join(', ')} · classes start {next.starts.replace(/ 20\d\d$/, '')}
                    </span>
                  </span>
                  <span className={s.rowSide}>
                    <span className={s.warn}>{next.state === 'draft' ? 'Term not published' : next.state === 'requested' ? 'With the Principal' : 'Published'}</span>
                  </span>
                  <span className={s.view} aria-hidden="true">
                    <Icon name="eye" size={16} />
                    View
                  </span>
                </Link>
              </li>
            )}
            {overdue.slice(0, 3).map((t) => (
              <li key={t.id}>
                <Link to={`/admin/requests/${t.id}`} className={s.row}>
                  <span className={s.tile}>
                    <Icon name="support" size={16} />
                  </span>
                  <span className={s.rowMain}>
                    <span className={s.rowTitle}>{t.c.title}</span>
                    <span className={s.rowMeta}>
                      {t.req.name} · Service request · {ownerName(t)}
                    </span>
                  </span>
                  <span className={s.rowSide}>
                    <span className={s.bad}>{sla(t).text}</span>
                  </span>
                  <span className={s.view} aria-hidden="true">
                    <Icon name="eye" size={16} />
                    View
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className={s.card} aria-labelledby="done">
          <header className={s.cardHead}>
            <h2 id="done" className={s.h}>
              Done today
            </h2>
            <Link to="/admin/audit" className={s.more}>
              Audit log
            </Link>
          </header>
          {audit.length === 0 ? (
            <p className={s.empty}>Nothing yet. Your decisions show here and in the audit log.</p>
          ) : (
            <ul className={s.log}>
              {audit.slice(0, 6).map((e) => (
                <li key={`${e.at}-${e.record}`}>
                  <span className={s.logTime}>{time(e.at)}</span>
                  <span>
                    <span className={s.logWhat}>
                      {e.action} · {e.record}
                    </span>
                    {e.detail && <span className={s.rowMeta}>{e.detail}</span>}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
