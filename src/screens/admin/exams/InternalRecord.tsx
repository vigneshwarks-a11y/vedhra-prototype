import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { Card } from '@/components/composites';
import tb from '@/components/table.module.css';
import { BackLink, TextArea, Toast } from '@/components/controls';
import { Pager, usePaged } from '@/components/Pager';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import {
  EXAM_CELL_DUE,
  MARKS_DUE,
  STATUS_LABEL,
  approve,
  averagePct,
  blocking,
  checksOf,
  decisionOf,
  deptAverage,
  imCourse,
  remind,
  reminderOf,
  returnMarks,
  statusOf,
  submissionOf,
  teacherName,
  useInternalMarks,
  waitingForMe,
} from '@/store/internalMarks';
import { useActionHost } from '@/screens/admin/kit/useActionHost';
import { NextSteps, withEffects } from '@/screens/admin/academics/nextSteps';
import { internalActions, lockMarks, useLocked } from './internalActions';
import { Field } from '../people/recordParts';
import { STATUS_TONE } from './InternalMarks';
import p from '../people/people.module.css';
import a from '../academics/academics.module.css';
import s from './internal.module.css';

/**
 * HOD · Internal marks · one course (/admin/exams/internal/:courseCode), a full page. The marks as the teacher sent
 * them, with flagged cells, the checks, and the decision: approve and send to the exam cell, or return to the
 * teacher with a note. Not submitted yet: remind the teacher.
 */
export function InternalRecord() {
  const { courseCode = '' } = useParams();
  useInternalMarks();
  const c = imCourse(courseCode);
  usePageBreadcrumb(`Internal marks / ${c ? `${c.code} · ${c.title}` : 'Course'}`);
  const [note, setNote] = useState('');
  const [toast, setToast] = useState<{ msg: string; undo?: () => void } | null>(null);
  const lockedNow = useLocked();
  const host = withEffects(useActionHost(), (it, r) => (it.key === 'im-lock' ? lockMarks((it.people ?? []).slice(0, r.sent).map((x) => x.prog)) : undefined));
  // Checks and flagged cells use every student; the table shows 10 a page
  const paged = usePaged(c?.students ?? [], [courseCode]);
  if (!c || !c.students.length) return <Navigate to="/admin/exams/internal" replace />;

  const st = statusOf(c);
  const sub = submissionOf(c);
  const d = decisionOf(c.code);
  const rem = reminderOf(c.code);
  const teacher = teacherName(c);
  const showMarks = !!sub && (sub.submitted || st === 'returned');
  const checks = showMarks ? checksOf(c, sub!.values) : [];
  const flagged = new Set(checks.flatMap((x) => x.cells ?? []));
  const stops = blocking(checks);
  const avg = showMarks ? averagePct(c, sub!.values) : null;
  const dept = deptAverage();
  const max = c.components.reduce((n, k) => n + k.max, 0);
  const own = c.teacher === 'rao';

  return (
    <div className={p.page}>
      <BackLink to="/admin/exams/internal">Internal marks</BackLink>
      <Card className={p.recordHead}>
        <div className={p.recordTitle}>
          <h1 className="heading-xl text-primary">
            {c.code} {c.title}
          </h1>
          <p className="body-md text-secondary">
            {c.programme} Semester {c.semester} · {teacher} · {c.students.length} students
          </p>
          <span className={p.badges}>
            <Badge tone={STATUS_TONE[st]}>{STATUS_LABEL[st]}</Badge>
          </span>
        </div>
      </Card>

      <div className={p.recordLayout}>
        <Card className={p.recordCard}>
          <h2 className={p.h}>Marks</h2>
          {showMarks ? (
            <>
              <div className={s.tableWrap}>
                <table className={tb.table} aria-label={`Internal marks, ${c.code}`}>
                  <thead>
                    <tr>
                      <th scope="col">Student</th>
                      {c.components.map((k) => (
                        <th scope="col" key={k.key} className={s.num}>
                          {k.label} <span className={p.muted}>/{k.max}</span>
                        </th>
                      ))}
                      <th scope="col" className={s.num}>
                        Total <span className={p.muted}>/{max}</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {paged.rows.map((stu) => {
                      const m = c.components.map((k) => sub!.values[stu.roll]?.[k.key] ?? null);
                      const total = m.every((x) => x !== null) ? (m as number[]).reduce((x, y) => x + y, 0) : null;
                      return (
                        <tr key={stu.roll}>
                          <td>
                            <span className={p.rowMain}>
                              <span>{stu.name}</span>
                              <span className={p.rowMeta}>{stu.roll}</span>
                            </span>
                          </td>
                          {c.components.map((k, i) => (
                            <td key={k.key} className={`${s.num} ${flagged.has(`${stu.roll}:${k.key}`) ? s.flag : ''}`}>
                              {m[i] ?? <span className={s.blank}>Blank</span>}
                            </td>
                          ))}
                          <td className={`${s.num} ${s.total}`}>{total ?? '–'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <Pager paged={paged} noun="students" />
              {sub!.reply && st !== 'approved' && (
                <p className="body-md text-primary">
                  <strong>{teacher}:</strong> “{sub!.reply}”
                </p>
              )}
            </>
          ) : (
            <p className={p.sub}>
              {sub ? `${teacher} has saved a draft but hasn’t submitted it.` : `${teacher} hasn’t submitted these yet.`} They’re due {MARKS_DUE}.
            </p>
          )}

          {waitingForMe(st) && (
            <form
              className={p.form}
              onSubmit={(e) => {
                e.preventDefault();
              }}
            >
              <h2 className={p.h}>Your decision</h2>
              {st === 'resubmitted' && d?.state === 'returned' && (
                <p className={p.formNote}>
                  You returned these {d.at.replace('Today, ', 'today at ')}: “{d.note}”
                </p>
              )}
              <Field label="Note to the teacher" hint="Needed to return the marks. The teacher sees it on their Internal exam page.">
                <TextArea aria-label="Note to the teacher" rows={3} placeholder="e.g. Divya Menon has no Mid-term mark. Please add it and resubmit." value={note} onChange={(e) => setNote(e.target.value)} />
              </Field>
              {stops.length > 0 && <p className={`${p.formNote} ${p.warn}`}>The exam cell needs every mark, so this can’t go yet. Return it to {teacher}.</p>}
              <div className={p.formActions}>
                <Button
                  variant="primary"
                  icon="check"
                  disabled={stops.length > 0}
                  title={stops.length ? stops[0].text : undefined}
                  onClick={() => {
                    const undo = approve(c.code);
                    setNote('');
                    setToast({ msg: `${c.code} approved and sent to the exam cell`, undo });
                  }}
                >
                  Approve and send to the exam cell
                </Button>
                <Button
                  icon="message"
                  disabled={note.trim().length < 3}
                  title={note.trim().length < 3 ? 'Write a note first' : undefined}
                  onClick={() => {
                    const undo = returnMarks(c.code, note.trim());
                    setNote('');
                    setToast({ msg: `${c.code} returned to ${teacher}`, undo });
                  }}
                >
                  Return to the teacher
                </Button>
              </div>
            </form>
          )}

          {st === 'returned' && d && (
            <div className={p.form}>
              <h2 className={p.h}>Returned</h2>
              <p className="body-md text-primary">
                You returned these {d.at.replace('Today, ', 'today at ')}: “{d.note}”
              </p>
              <p className={p.formNote}>Waiting for {teacher} to resubmit. You’ll see them here as Resubmitted.</p>
            </div>
          )}

          {st === 'approved' && d && (
            <div className={p.form}>
              <h2 className={p.h}>Sent to the exam cell</h2>
              <p className="body-md text-primary">{own ? `${d.note} (${d.at}).` : `You approved these ${d.at.replace('Today, ', 'today at ')}. The exam cell adds them to the end-semester results.`}</p>
            </div>
          )}

          {st === 'not-submitted' && (
            <div className={p.form}>
              {rem ? (
                <p className="body-md text-primary">
                  You reminded {teacher} {rem.at.replace('Today, ', 'today at ')} to submit by {rem.by}.
                </p>
              ) : (
                <div className={p.formActions}>
                  <Button
                    icon="bell"
                    onClick={() => {
                      const undo = remind(c.code);
                      setToast({ msg: `Reminder sent to ${teacher}`, undo });
                    }}
                  >
                    Remind the teacher
                  </Button>
                </div>
              )}
            </div>
          )}
        </Card>

        <Card className={p.recordCard}>
          <h2 className={p.h}>About these marks</h2>
          <dl className={p.facts}>
            {(
              [
                ['Teacher', teacher],
                ['Due', `${MARKS_DUE} · to the exam cell by ${EXAM_CELL_DUE}`],
                ['Submitted', showMarks ? sub!.at : 'Not yet'],
                ['Components', `${c.components.map((k) => `${k.label} ${k.max}`).join(' · ')} = ${max}`],
                ...(avg !== null ? [['Class average', `${Math.round(avg)}%${dept !== null ? ` · department ${Math.round(dept)}%` : ''}`]] : []),
              ] as [string, string][]
            ).map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          {checks.length > 0 && (
            <>
              <h2 className={p.h}>Checks</h2>
              <ul className={a.checks} aria-label="Checks">
                {checks.map((x) => (
                  <li key={x.text} className={x.ok ? p.ok : p.warn}>
                    <Icon name={x.ok ? 'check' : 'alert'} size={16} />
                    {x.text}
                  </li>
                ))}
              </ul>
            </>
          )}
          {c.teacher === 'mallika' && (
            <Link to="/internal-exam" className={p.link}>
              See it as Dr. Mallika K
            </Link>
          )}
        </Card>
      </div>
      <NextSteps actions={internalActions([c], lockedNow).filter((x) => x.key === 'im-lock')} host={host} hint="Locking stops further edits to these marks." />
      {host.toast}
      {toast && <Toast tone="success" message={toast.msg} action={toast.undo ? { label: 'Undo', onClick: () => (toast.undo!(), setToast(null)) } : undefined} onClose={() => setToast(null)} />}
    </div>
  );
}
