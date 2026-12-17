import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Avatar, Badge } from '@/components/primitives';
import { Card } from '@/components/composites';
import { BackLink, Toast } from '@/components/controls';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { ELIG_DUE, EXAMS_WINDOW, SUPPLEMENTARY, TICKETS_ON } from '@/data/admin/eligibility.sample';
import { markNotices, outcomeOf, PAPER, recommendCondonation, remindHold, useEligibility, type Paper } from '@/store/eligibility';
import { facultyById } from '@/store/campus';
import { pctText, toRecover } from '@/screens/admin/academics/attendanceRows';
import { TICKET_LABEL } from './ExamEligibility';
import { useActionHost } from '@/screens/admin/kit/useActionHost';
import { NextSteps, withEffects } from '@/screens/admin/academics/nextSteps';
import { NOT_ELIGIBLE_REASONS, eligibilityActions, releaseTickets, setMarks, useMarks, useReleased } from './eligibilityActions';
import p from '../people/people.module.css';
import e from './eligibility.module.css';

/**
 * HOD · Exam eligibility · one student (/admin/exams/eligibility/:studentId), a full page. Each paper they're
 * registered for, whether they can sit it and the next step (credit, recommend a condonation, or the supplementary
 * exam), any hold another office has placed, and what their hall ticket says.
 */
export function EligibilityRecord() {
  const { studentId = '' } = useParams();
  const { rows, state } = useEligibility();
  const r = rows.find((x) => x.id === studentId);
  usePageBreadcrumb(`Exam eligibility / ${r?.name ?? 'Student'}`);
  const [toast, setToast] = useState<{ msg: string; undo?: () => void } | null>(null);
  const marks = useMarks();
  const released = useReleased();
  const host = withEffects(useActionHost(), (it, res) => {
    if (!r) return;
    if (it.key === 'el-eligible') return setMarks([r.id], { state: 'eligible' });
    if (it.key === 'el-not') return setMarks([r.id], { state: 'not', reason: res.value ?? NOT_ELIGIBLE_REASONS[0] });
    if (it.key === 'el-release') return releaseTickets([r.id]);
    if (it.key === 'el-notify' || it.key === 'el-docs') markNotices([{ studentId: r.id, name: r.name }], it.key === 'el-docs' ? 'Condonation documents requested' : 'Not eligible notice');
  });
  if (!r) return <Navigate to="/admin/exams/eligibility" replace />;

  const first = r.name.split(' ')[0];
  const issued = state.cert.issued?.outcomes[r.id];
  const o = issued ?? outcomeOf(r);
  const ticket = issued ? TICKET_LABEL(issued) : null;
  const locked = state.cert.step !== 'draft';

  const next = (x: Paper) => {
    const att = `/admin/academics/attendance/${r.id}/${x.row.course}`;
    switch (x.status) {
      case 'ok':
        return null;
      case 'credit':
        return (
          <>
            Approved OD or leave isn’t in the register yet; crediting it takes {first} to 75%.
            <Link to={att} className={`${p.link} ${p.iconLink}`}>
              <Icon name="eye" size={16} />
              Credit it on the Attendance page
            </Link>
          </>
        );
      case 'recommend':
        return x.approval ? (
          <>
            {x.ground?.text}. Their condonation request is waiting for your recommendation.
            <Link to={`/admin/approvals/${x.approval.id}`} className={`${p.link} ${p.iconLink}`}>
              <Icon name="eye" size={16} />
              Open the request
            </Link>
          </>
        ) : (
          <>
            {x.ground?.text}. You can recommend a condonation; the Principal decides.
            <Button
              size="sm"
              variant="primary"
              icon="check"
              disabled={locked}
              onClick={() => {
                const undo = recommendCondonation(r.id, r.name, x.row.course);
                setToast({ msg: `Condonation recommended to the Principal for ${r.name}, ${x.row.course}`, undo });
              }}
            >
              Recommend condonation
            </Button>
          </>
        );
      case 'principal':
        return <>{x.approval ? `You recommended it (${x.approval.id}).` : 'You recommended it.'} The Principal decides; you’ll see it here.</>;
      case 'condoned':
        return <>Condoned by the Principal on medical grounds. {first} can sit this paper.</>;
      case 'declined':
        return (
          <>
            Condonation declined. {first} takes this paper in the supplementary exam ({SUPPLEMENTARY}).
          </>
        );
      case 'short':
        return (
          <>
            No medical grounds on file, so it can’t be condoned. It would take {toRecover(x.row)} classes in a row to reach 75%, and the term ends {ELIG_DUE}; otherwise the supplementary exam ({SUPPLEMENTARY}).
            <Link to={att} className={`${p.link} ${p.iconLink}`}>
              <Icon name="eye" size={16} />
              Open attendance
            </Link>
          </>
        );
      case 'detained':
        return (
          <>
            Below 65% can’t be condoned. {first} takes this paper in the supplementary exam ({SUPPLEMENTARY}).
          </>
        );
    }
  };

  return (
    <div className={p.page}>
      <BackLink to="/admin/exams/eligibility">Exam eligibility</BackLink>
      <Card className={p.recordHead}>
        <Avatar initials={r.initials} size="lg" />
        <div className={p.recordTitle}>
          <h1 className="heading-xl text-primary">{r.name}</h1>
          <p className="body-md text-secondary">
            {r.roll} · BA Psychology · Semester {r.semester}
          </p>
          <span className={p.badges}>{ticket ? <Badge tone={ticket.tone}>{ticket.label}</Badge> : <Badge tone={r.status.tone}>{r.status.label}</Badge>}</span>
        </div>
      </Card>

      <div className={p.recordLayout}>
        <Card className={p.recordCard}>
          <h2 className={p.h}>Papers</h2>
          {r.papers.length ? (
            <ul className={e.papers}>
              {r.papers.map((x) => (
                <li key={x.row.course} className={e.paper}>
                  <div className={e.paperHead}>
                    <span className={e.paperTitle}>
                      {x.row.course} {x.row.title}
                    </span>
                    <Badge tone={PAPER[x.status].tone}>{PAPER[x.status].label}</Badge>
                  </div>
                  <span className={p.rowMeta}>
                    Attendance {pctText(x.row.pct)} · {x.row.attended + x.row.credited} of {x.row.marked} sessions{x.row.credited ? `, ${x.row.credited} credited` : ''} · {facultyById(x.row.teacher)?.name}
                  </span>
                  {x.status !== 'ok' && <span className={e.next}>{next(x)}</span>}
                </li>
              ))}
            </ul>
          ) : (
            <p className={p.sub}>No attendance concerns in any Psychology paper.</p>
          )}

          {!!r.holds.length && (
            <>
              <h2 className={p.h}>Holds from other offices</h2>
              <ul className={e.papers}>
                {r.holds.map((h) => (
                  <li key={h.id} className={e.paper}>
                    <div className={e.paperHead}>
                      <span className={e.paperTitle}>
                        {h.office}: {h.what}
                      </span>
                      <Badge tone={h.cleared ? 'success' : 'warning'}>{h.cleared ? 'Cleared' : 'Blocks the hall ticket'}</Badge>
                    </div>
                    <span className={e.next}>
                      {h.cleared ? (
                        `Cleared ${h.cleared.replace(/^Today, /, 'today at ')}.`
                      ) : (
                        <>
                          {h.clears}; you can’t clear it from here.
                          {h.reminded ? (
                            <span>Reminded {h.reminded.replace(/^Today, /, 'today at ')}</span>
                          ) : (
                            <Button
                              size="sm"
                              icon="message"
                              onClick={() => {
                                remindHold(h, r.name);
                                setToast({ msg: `Reminder sent to ${r.name}` });
                              }}
                            >
                              Remind {first}
                            </Button>
                          )}
                        </>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Card>

        <Card className={p.recordCard}>
          <h2 className={p.h}>Hall ticket</h2>
          <dl className={p.facts}>
            {(
              [
                ['Status', issued ? TICKET_LABEL(issued).label : o.ticket === 'withheld' ? 'Would be withheld' : o.ticket === 'partial' ? `Would be issued without ${o.notEligible.join(', ')}` : 'Would be issued'],
                ...(o.ticket === 'withheld' ? [['Papers on it', 'None until the hold is cleared']] : o.papers.length ? [['Psychology papers on it', o.papers.join(', ')]] : []),
                ...(o.notEligible.length ? [['Supplementary exam', `${o.notEligible.join(', ')} · ${SUPPLEMENTARY}`]] : []),
                ...(o.why ? [['Withheld because', o.why]] : []),
                ['Exams', `${EXAMS_WINDOW} · tickets ${issued ? 'issued ' + state.cert.issued?.at.replace(/^Today, /, 'today at ') : TICKETS_ON}`],
                ['Notice', r.notice ? `${r.notice.what} · ${r.notice.at.replace(/^Today, /, 'today at ')}` : 'None sent'],
              ] as [string, string][]
            ).map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <p className={p.formNote}>
            {issued
              ? o.ticket === 'withheld'
                ? `${first} sees “Hall ticket withheld” and the reason under Exams in the Student portal.`
                : `${first} can download the hall ticket under Exams in the Student portal.`
              : `${first} sees nothing yet. The exam cell issues hall tickets on ${TICKETS_ON} from the list you certify.`}
          </p>
          <Link to={`/admin/people/students/${r.id}`} className={`${p.link} ${p.iconLink}`}>
            <Icon name="eye" size={16} />
            Open {first}’s student record
          </Link>
        </Card>
      </div>
      <NextSteps actions={eligibilityActions([r], marks, released)} host={host} hint="Each step applies to this student only. Everything is written to the audit log." />
      {host.toast}
      {toast && <Toast tone="success" message={toast.msg} action={toast.undo ? { label: 'Undo', onClick: () => (toast.undo!(), setToast(null)) } : undefined} onClose={() => setToast(null)} />}
    </div>
  );
}
