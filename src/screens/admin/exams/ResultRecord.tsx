import { useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Avatar } from '@/components/primitives';
import { Card } from '@/components/composites';
import { BackLink, Input, Toast } from '@/components/controls';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { useCampus } from '@/store/campus';
import { applyGrace, askForApaar, creditsOf, failText, isApaar, recordApaar, removeGrace, resultRows, uploadCredits, useResults } from '@/store/results';
import { PASS_RULE, SUPP_EXAM } from '@/data/admin/results.sample';
import { ResultBadge } from './DeptResults';
import { useActionHost } from '@/screens/admin/kit/useActionHost';
import { withEffects } from '@/screens/admin/academics/nextSteps';
import { NextSteps } from '@/screens/admin/academics/nextSteps';
import { HOLD_REASONS, holdResults, resultActions, useHeld } from './resultActions';
import p from '../people/people.module.css';
import r from './results.module.css';

const ASK_BY = 'Mon 30 Nov';

/**
 * HOD · Results · one student (/admin/exams/results/:studentId), a full page. Each supplementary paper with its
 * marks and the passing rule, grace marks where Regulation 14.3 allows (until the HOD signs), and the student's
 * APAAR ID and ABC credits after the exam cell publishes.
 */
export function ResultRecord() {
  const { studentId = '' } = useParams();
  useCampus();
  const res = useResults();
  const row = resultRows(res).find((x) => x.studentId === studentId);
  usePageBreadcrumb(`Results / ${row?.name ?? 'Student'}`);
  const [toast, setToast] = useState<{ msg: string; undo?: () => void } | null>(null);
  const heldNow = useHeld();
  const host = withEffects(useActionHost(), (it, x) => (it.key === 'rs-hold' ? holdResults([studentId], x.value ?? HOLD_REASONS[0]) : undefined));
  const [id, setId] = useState('');
  const [idError, setIdError] = useState('');
  if (!row) return <Navigate to="/admin/exams/results" replace />;

  const published = res.stage === 'published' || res.stage === 'credits';
  const credits = creditsOf(row);
  const uploaded = res.uploaded.includes(row.studentId);
  const asked = res.asked[row.studentId];
  const abc = !credits ? 'Nothing to upload: no paper passed' : uploaded ? 'Uploaded to ABC' : !row.apaar ? 'Waiting for an APAAR ID' : published ? 'Ready to upload' : 'Goes to ABC after the exam cell publishes';

  return (
    <div className={p.page}>
      <BackLink to="/admin/exams/results">Results</BackLink>
      <Card className={p.recordHead}>
        <Avatar initials={row.initials} size="lg" />
        <div className={p.recordTitle}>
          <h1 className="heading-xl text-primary">{row.name}</h1>
          <p className="body-md text-secondary">
            {row.roll} · BA Psychology Semester {row.semester} · sat Semester {row.semesterSat} {row.papers.length === 1 ? 'paper' : 'papers'} in the {SUPP_EXAM.name.replace('Even 2026 ', '')}
          </p>
          <span className={p.badges}>
            <ResultBadge row={row} />
          </span>
        </div>
      </Card>

      <div className={p.recordLayout}>
        <Card className={p.recordCard}>
          <h2 className={p.h}>Papers</h2>
          {row.papers.map((q) => (
            <div key={q.code} className={r.paper}>
              <div className={r.paperHead}>
                <h3 className={r.paperTitle}>
                  {q.code} {q.title}
                </h3>
                <span className={p.rowMeta}>{q.credits} credits</span>
              </div>
              <dl className={p.facts}>
                {(
                  [
                    ['Internal (from May)', `${q.internal} of 30`],
                    ['Exam', q.absent ? 'Absent' : `${q.ext} of 70${q.grace ? ` (${q.external} + ${q.grace} grace)` : ''}`],
                    ['Total', q.absent ? '–' : `${q.total} of 100`],
                    ['Grade', q.absent ? 'AB' : q.grade],
                  ] as [string, string][]
                ).map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd className={k === 'Grade' && !q.pass ? p.bad : undefined}>{v}</dd>
                  </div>
                ))}
              </dl>
              <p className={r.paperNote}>
                {q.absent
                  ? `Absent from the exam. Next attempt ${SUPP_EXAM.nextAttempt}; the internal marks carry over.`
                  : q.grace
                    ? `Passes with ${q.grace} grace ${q.grace === 1 ? 'mark' : 'marks'}. Before grace: ${failText(q)}.`
                    : q.pass
                      ? 'Pass.'
                      : q.canGrace
                        ? `Fails: ${failText(q)}. ${q.short} grace ${q.short === 1 ? 'mark' : 'marks'} would make it a pass.`
                        : q.inRange
                          ? `Fails: ${failText(q)}. Signed without grace marks. Next attempt ${SUPP_EXAM.nextAttempt}.`
                          : `Fails: ${failText(q)}. That’s ${q.short} short, more than grace allows. Next attempt ${SUPP_EXAM.nextAttempt}.`}
              </p>
              {res.stage === 'check' && q.grace > 0 && (
                <div className={p.formActions}>
                  <Button
                    icon="close"
                    onClick={() => {
                      removeGrace(row.studentId, q.code);
                      setToast({ msg: 'Grace marks removed', undo: () => applyGrace(row.studentId, q.code) });
                    }}
                  >
                    Remove grace marks
                  </Button>
                </div>
              )}
              {res.stage === 'check' && q.canGrace && !q.grace && (
                <div className={p.formActions}>
                  <Button
                    variant="primary"
                    icon="check"
                    onClick={() => {
                      const undo = applyGrace(row.studentId, q.code);
                      setToast({ msg: `${q.short} grace ${q.short === 1 ? 'mark' : 'marks'} added · ${q.code} is now a pass`, undo });
                    }}
                  >
                    Apply {q.short} grace {q.short === 1 ? 'mark' : 'marks'}
                  </Button>
                </div>
              )}
            </div>
          ))}
          <p className={p.formNote}>
            {PASS_RULE.text} {PASS_RULE.graceText}
            {res.stage !== 'check' ? ' Signed: grace marks can’t be changed now.' : ''}
          </p>
        </Card>

        <Card className={p.recordCard}>
          <h2 className={p.h}>Credits and APAAR</h2>
          <dl className={p.facts}>
            {(
              [
                ['APAAR ID', row.apaar ? row.apaar.replace(/(\d{4})(?=\d)/g, '$1 ') : 'Not on record'],
                ['Credits from this exam', `${credits}`],
                ['ABC', abc],
                ['Asked for the ID', asked ? (row.apaar ? 'Asked, and received' : `Yes, reply by ${asked}`) : row.apaar ? 'Not needed' : 'Not yet'],
              ] as [string, string][]
            ).map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd className={k === 'APAAR ID' && !row.apaar ? p.warn : undefined}>{v}</dd>
              </div>
            ))}
          </dl>
          {!row.apaar && (
            <>
              {!asked && (
                <div className={p.formActions}>
                  <Button
                    icon="message"
                    onClick={() => {
                      askForApaar([row.studentId], ASK_BY);
                      setToast({ msg: `Asked ${row.name} for their APAAR ID by ${ASK_BY}` });
                    }}
                  >
                    Ask for the APAAR ID
                  </Button>
                </div>
              )}
              <form
                className={r.idRow}
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!isApaar(id)) return setIdError('Enter the 12-digit APAAR ID');
                  recordApaar(row.studentId, id.replace(/\s/g, ''));
                  setId('');
                  setIdError('');
                  setToast({ msg: `APAAR ID recorded for ${row.name}` });
                }}
              >
                <label className={p.field}>
                  <span className={p.fieldLabel}>ID received from the student</span>
                  <Input aria-label="APAAR ID" inputMode="numeric" placeholder="12 digits" value={id} onChange={(e) => (setId(e.target.value), setIdError(''))} />
                  {idError && <span className={p.fieldError}>{idError}</span>}
                </label>
                <Button type="submit" icon="edit">
                  Save ID
                </Button>
              </form>
            </>
          )}
          {row.apaar && credits > 0 && published && !uploaded && (
            <div className={p.formActions}>
              <Button
                variant="primary"
                icon="upload"
                onClick={() => {
                  uploadCredits([row.studentId]);
                  setToast({ msg: `${credits} credits uploaded to ABC for ${row.name}` });
                }}
              >
                Upload {credits} credits to ABC
              </Button>
            </div>
          )}

          <h2 className={p.h}>What {row.name.split(' ')[0]} sees</h2>
          <p className={p.sub}>
            {published
              ? `Student portal → Results: ${row.papers.map((q) => `${q.code} ${q.absent ? 'absent' : `${q.grade}${q.pass ? '' : ', fail'}`}`).join(' · ')} (supplementary).${uploaded ? ' The credits also show in their ABC account and DigiLocker.' : ''}`
              : 'Nothing yet. The results reach the Student portal when the exam cell publishes them.'}
          </p>
        </Card>
      </div>
      <NextSteps actions={resultActions([row], heldNow)} host={host} hint="Each step goes to this student only. Everything sent is written to the audit log." />
      {host.toast}
      {toast && <Toast tone="success" message={toast.msg} action={toast.undo ? { label: 'Undo', onClick: () => (toast.undo!(), setToast(null)) } : undefined} onClose={() => setToast(null)} />}
    </div>
  );
}
