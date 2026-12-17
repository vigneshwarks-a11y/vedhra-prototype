import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Avatar } from '@/components/primitives';
import { Card } from '@/components/composites';
import { BackLink, Toast } from '@/components/controls';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { facultyById } from '@/store/campus';
import { creditSessions, undoCredit, useCredits } from '@/store/attendance';
import { useApprovals, yesLabel } from '@/screens/admin/approvals/store';
import { attendanceRows, band, pctText, toRecover } from './attendanceRows';
import { AttStatus } from './DeptAttendance';
import { useActionHost } from '@/screens/admin/kit/useActionHost';
import { attendanceActions } from './attendanceActions';
import { NextSteps } from './nextSteps';
import p from '../people/people.module.css';

/**
 * HOD · Attendance · one student in one course (/admin/academics/attendance/:studentId/:course), a full page.
 * Their figure, the OD, leave and condonation behind it, and the one thing to do: credit approved sessions,
 * or follow the condonation request. A credit changes what the teacher sees in My Students.
 */
export function AttendanceRecord() {
  const { studentId = '', course = '' } = useParams();
  useCredits();
  const approvals = useApprovals();
  const r = attendanceRows().find((x) => x.studentId === studentId && x.course === course);
  usePageBreadcrumb(`Attendance / ${r ? `${r.name} · ${r.course}` : 'Student'}`);
  const [toast, setToast] = useState<{ msg: string; undo?: () => void } | null>(null);
  const host = useActionHost();
  if (!r) return <Navigate to="/admin/academics/attendance" replace />;
  const teacher = facultyById(r.teacher)?.name ?? '';

  return (
    <div className={p.page}>
      <BackLink to="/admin/academics/attendance">Attendance</BackLink>
      <Card className={p.recordHead}>
        <Avatar initials={r.initials} size="lg" />
        <div className={p.recordTitle}>
          <h1 className="heading-xl text-primary">{r.name}</h1>
          <p className="body-md text-secondary">
            {r.roll} · {r.course} {r.title} · {teacher}
          </p>
          <span className={p.badges}>
            <AttStatus r={r} approvals={approvals} />
          </span>
        </div>
      </Card>

      <div className={p.recordLayout}>
        <Card className={p.recordCard}>
          <h2 className={p.h}>OD and leave</h2>
          {r.cases.length ? (
            <ul className={p.list}>
              {r.cases.map((c) => {
                const ap = c.approval ? approvals.find((x) => x.id === c.approval) : undefined;
                return (
                  <li key={c.id}>
                    <strong>{c.kind}:</strong> {c.text}.{' '}
                    {ap ? (
                      <>
                        {ap.state === 'approved' ? `Condonation ${yesLabel(ap).toLowerCase()}. ` : 'Condonation request waiting for you. '}
                        <Link to={`/admin/approvals/${ap.id}`} className={p.link}>
                          Open the request
                        </Link>
                      </>
                    ) : r.credited && c.approved && c.sessions ? (
                      <>
                        {r.credited} {r.credited === 1 ? 'session' : 'sessions'} credited.{' '}
                        <button
                          type="button"
                          className={p.link}
                          onClick={() => {
                            undoCredit(r.studentId, r.name, r.course);
                            setToast({ msg: 'Credit undone' });
                          }}
                        >
                          Undo
                        </button>
                      </>
                    ) : c.approved && c.sessions ? (
                      <span className={p.formActions}>
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() => {
                            creditSessions(r.studentId, r.name, r.course, c.sessions, `${c.kind} approved`);
                            setToast({ msg: `${c.sessions} ${c.sessions === 1 ? 'session' : 'sessions'} credited to ${r.name}`, undo: () => undoCredit(r.studentId, r.name, r.course) });
                          }}
                        >
                          Credit {c.sessions} {c.sessions === 1 ? 'session' : 'sessions'}
                        </Button>
                      </span>
                    ) : (
                      !c.approved && 'Not approved yet, so it can’t be credited.'
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className={p.sub}>No OD or leave on record. {band(r) !== 'ok' ? 'A notice from “Act on the shortage list with KAI” is the next step.' : ''}</p>
          )}
          <p className={p.formNote}>A credit changes the figure {teacher} sees in My Students. The register itself stays as marked.</p>
        </Card>

        <Card className={p.recordCard}>
          <h2 className={p.h}>Attendance</h2>
          <dl className={p.facts}>
            {(
              [
                ['This course', `${pctText(r.pct)} · ${r.attended + r.credited} of ${r.marked} sessions${r.credited ? `, ${r.credited} credited` : ''}`],
                ['To reach 75%', band(r) === 'ok' ? 'Already there' : `${toRecover(r)} classes in a row without a miss`],
                ['Rule', band(r) === 'low' ? 'Below 65%: can’t be condoned' : band(r) === 'condonable' ? '65 to 75%: the Principal can condone on medical grounds' : '75% or more: can sit the exam'],
                ['Teacher', teacher],
              ] as [string, string][]
            ).map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd className={k === 'This course' && band(r) !== 'ok' ? (band(r) === 'low' ? p.bad : p.warn) : undefined}>{v}</dd>
              </div>
            ))}
          </dl>
          {r.teacher === 'mallika' && (
            <Link to="/students" className={p.link}>
              See it as Dr. Mallika K
            </Link>
          )}
        </Card>
      </div>
      {band(r) !== 'ok' && <NextSteps actions={attendanceActions([r])} host={host} hint="Each step goes to this student only. Everything sent is written to the audit log." />}
      {host.toast}
      {toast && <Toast tone="success" message={toast.msg} action={toast.undo ? { label: 'Undo', onClick: () => (toast.undo!(), setToast(null)) } : undefined} onClose={() => setToast(null)} />}
    </div>
  );
}
