import { Fragment, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Checkbox } from '@/components/Checkbox';
import { ActionBar } from '@/screens/admin/kit/ActionBar';
import { RowActions, RowActionPanel, useRowActions } from '@/screens/admin/kit/RowActions';
import { useActionHost } from '@/screens/admin/kit/useActionHost';
import { withEffects } from '@/screens/admin/academics/nextSteps';
import { RETURN_REASONS, internalActions, lockMarks, useLocked } from './internalActions';
import { Button } from '@/components/Button';
import { Badge, type BadgeTone } from '@/components/primitives';
import tb from '@/components/table.module.css';
import { PageHeader } from '@/components/controls';
import { StatStrip } from '@/components/composites';
import { Pager, usePaged } from '@/components/Pager';
import {
  EXAM_CELL_DUE,
  IM_COURSES,
  MARKS_DUE,
  STATUS_LABEL,
  approve,
  checksOf,
  remind,
  returnMarks,
  reminderOf,
  statusOf,
  submissionOf,
  teacherName,
  useInternalMarks,
  waitingForMe,
  type IMCourse,
  type IMStatus,
} from '@/store/internalMarks';
import p from '../people/people.module.css';
import { SectionTabs } from '@/screens/admin/intel/IntelKit';

export const STATUS_TONE: Record<IMStatus, BadgeTone> = {
  'no-students': 'neutral',
  'not-submitted': 'neutral',
  submitted: 'info',
  resubmitted: 'info',
  returned: 'warning',
  approved: 'success',
};

/**
 * HOD · Exams · Internal marks (/admin/exams/internal). Every Psychology course this term: who has submitted
 * internal marks, what the checks found, and what is with the exam cell. Due from teachers Sat 28 Nov; the HOD
 * sends them on by Mon 30 Nov. One “… with KAI” button: check the submitted marks.
 */
export function InternalMarks() {
  useInternalMarks();
  const navigate = useNavigate();
  const lockedNow = useLocked();
  const base = useActionHost();
  const host = withEffects(base, (it, r) => {
    const codes = (it.people ?? []).slice(0, r.sent).map((x) => x.prog);
    const undos =
      it.key === 'im-remind'
        ? codes.map((c) => remind(c))
        : it.key === 'im-approve'
          ? codes.map((c) => approve(c))
          : it.key === 'im-return'
            ? codes.map((c) => returnMarks(c, r.value ?? RETURN_REASONS[0]))
            : it.key === 'im-lock'
              ? [lockMarks(codes)]
              : [];
    return () => undos.forEach((u) => u());
  });
  const ctl = useRowActions(host);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const rows = IM_COURSES.map((c) => ({ c, st: statusOf(c), sub: submissionOf(c) }));
  const count = (f: (s: IMStatus) => boolean) => rows.filter((r) => f(r.st)).length;
  const waiting = count(waitingForMe);
  const missing = count((s) => s === 'not-submitted');
  const paged = usePaged(rows);
  const pageRows = paged.rows.filter((r) => r.st !== 'no-students');
  const pageOn = pageRows.length > 0 && pageRows.every((r) => sel.has(r.c.code));
  const picked = IM_COURSES.filter((c) => sel.has(c.code));
  const toggle = (code: string) =>
    setSel((cur) => {
      const n = new Set(cur);
      if (n.has(code)) n.delete(code);
      else n.add(code);
      return n;
    });
  const togglePage = () =>
    setSel((cur) => {
      const n = new Set(cur);
      pageRows.forEach((r) => (pageOn ? n.delete(r.c.code) : n.add(r.c.code)));
      return n;
    });
  const open = (c: IMCourse) => navigate(`/admin/exams/internal/${c.code}`);

  return (
    <div className={p.page}>
      <SectionTabs section="exams" />
      <PageHeader
        title="Internal marks"
        subtitle={`Internal marks for every Psychology course this term. Teachers submit them by ${MARKS_DUE}; you send them to the exam cell by ${EXAM_CELL_DUE}.`}
        kaiLine={false}
        actions={
          <Button variant="ai" to="/admin/kai/internal-marks">
            Check internal marks with KAI
          </Button>
        }
      />
      <StatStrip
        variant="compact"
        label="Internal marks summary"
        stats={[
          { label: 'Waiting for you', value: String(waiting), tone: waiting ? 'warning' : undefined },
          { label: 'Returned to the teacher', value: String(count((s) => s === 'returned')) },
          { label: 'Not submitted yet', value: String(missing), meta: `due ${MARKS_DUE}` },
          { label: 'Sent to the exam cell', value: `${count((s) => s === 'approved')} of ${rows.filter((r) => r.st !== 'no-students').length}`, tone: 'success' },
        ]}
      />
      <section className={p.card} aria-label="Internal marks by course">
        <ActionBar count={picked.length} actions={internalActions(picked, lockedNow)} onClear={() => setSel(new Set())} host={host} />
        <table className={tb.table} aria-label="Internal marks by course">
          <thead>
            <tr>
              <th scope="col" style={{ width: 40 }}>
                <Checkbox aria-label="Select all on this page" checked={pageOn} indeterminate={!pageOn && pageRows.some((r) => sel.has(r.c.code))} onChange={togglePage} />
              </th>
              <th scope="col">Course</th>
              <th scope="col">Teacher</th>
              <th scope="col">Status</th>
              <th scope="col">Checks</th>
              <th scope="col">Submitted</th>
              <th scope="col">
                <span className="visually-hidden">Action</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {paged.rows.map(({ c, st, sub }, ri) => {
              const empty = st === 'no-students';
              const issues = sub?.submitted ? checksOf(c, sub.values).filter((x) => !x.ok).length : null;
              const rem = reminderOf(c.code);
              return (
                <Fragment key={c.code}>
                  <tr
                    className={empty ? undefined : tb.clickable}
                    tabIndex={empty ? undefined : 0}
                    aria-label={empty ? undefined : `${c.code} ${c.title}, ${STATUS_LABEL[st]}. Open`}
                    onClick={empty ? undefined : () => open(c)}
                    onKeyDown={empty ? undefined : (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), open(c))}
                  >
                    <td onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
                      {!empty && <Checkbox aria-label={`Select ${c.code}`} checked={sel.has(c.code)} onChange={() => toggle(c.code)} />}
                    </td>
                    <td>
                      <span className={p.rowMain}>
                        <span className={p.rowTitle}>
                          {c.code} {c.title}
                        </span>
                        <span className={p.rowMeta}>
                          {c.programme} · Semester {c.semester} · {c.students.length} students
                        </span>
                      </span>
                    </td>
                    <td>{teacherName(c)}</td>
                    <td>
                      <span className={p.rowMain}>
                        <span>
                          <Badge tone={STATUS_TONE[st]}>{STATUS_LABEL[st]}</Badge> {lockedNow.has(c.code) && <Badge tone="neutral">Locked</Badge>}
                        </span>
                        {st === 'not-submitted' && <span className={p.rowMeta}>{rem ? `Reminded ${rem.at.replace('Today, ', 'today at ')}` : `Due ${MARKS_DUE}`}</span>}
                      </span>
                    </td>
                    <td>
                      {issues === null || st === 'approved' ? (
                        <span className={p.muted}>{st === 'approved' ? 'Checked' : 'None yet'}</span>
                      ) : issues ? (
                        <span className={p.warn}>{issues} to look at</span>
                      ) : (
                        <span className={p.ok}>No problems</span>
                      )}
                    </td>
                    <td>{sub?.submitted || st === 'returned' ? sub?.at : <span className={p.muted}>Not yet</span>}</td>
                    <td className={p.actionCell}>
                      {!empty && <RowActions rowId={c.code} label={c.code} ctl={ctl} up={ri >= paged.rows.length - 3 && paged.rows.length > 3} onView={() => open(c)} actions={internalActions([c], lockedNow)} />}
                    </td>
                  </tr>
                  <RowActionPanel rowId={c.code} colSpan={7} ctl={ctl} />
                </Fragment>
              );
            })}
          </tbody>
        </table>
        <Pager paged={paged} noun="courses" />
      </section>
      {host.toast}
    </div>
  );
}
