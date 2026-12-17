import { Fragment, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { ActionBar } from '@/screens/admin/kit/ActionBar';
import { RowActions, RowActionPanel, useRowActions } from '@/screens/admin/kit/RowActions';
import { useActionHost } from '@/screens/admin/kit/useActionHost';
import { withEffects } from '@/screens/admin/academics/nextSteps';
import { HOLD_REASONS, PROGRAMMES, holdResults, programmeActions, publishProgramme, resultActions, useHeld, usePublished } from './resultActions';
import { Icon } from '@/components/Icon';
import { Avatar, Badge } from '@/components/primitives';
import tb from '@/components/table.module.css';
import { Dialog, PageHeader, Stepper, Tabs, TextArea, Toast } from '@/components/controls';
import { StatStrip } from '@/components/composites';
import { Pager, usePaged } from '@/components/Pager';
import { CohortFilters, useCohort } from '../people/cohort';
import { useCampus } from '@/store/campus';
import {
  applyGrace,
  askForApaar,
  counts,
  creditable,
  creditsOf,
  failText,
  graceCandidates,
  graced,
  readyToUpload,
  removeGrace,
  resultRows,
  signAndSend,
  uploadCredits,
  useResults,
  waitingApaar,
  withdraw,
  type ResultRow,
} from '@/store/results';
import { PASS_RULE, SUPP_EXAM } from '@/data/admin/results.sample';
import p from '../people/people.module.css';
import t from '../term/term.module.css';
import r from './results.module.css';
import { SectionTabs } from '@/screens/admin/intel/IntelKit';

type Tab = 'look' | 'all' | 'papers';
const time = (at?: number) =>
  at
    ? new Date(at).toLocaleTimeString('en-GB', {
        hour: '2-digit',
        minute: '2-digit',
      })
    : '';
const ASK_BY = 'Mon 30 Nov';
const listOf = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

const STAGE = {
  check: { label: 'With you', tone: 'warning' },
  sent: { label: 'With the exam cell', tone: 'info' },
  published: { label: 'Published', tone: 'success' },
  credits: { label: 'Credits in ABC', tone: 'success' },
} as const;

/** One student's outcome, as a badge (list and record page) */
export function ResultBadge({ row }: { row: ResultRow }) {
  if (row.outcome === 'pass') return <Badge tone="success">Pass</Badge>;
  if (row.outcome === 'grace') return <Badge tone="info">Pass with grace</Badge>;
  if (row.outcome === 'absent') return <Badge>Absent</Badge>;
  return row.papers.some((x) => !x.pass && x.canGrace && !x.grace) ? <Badge tone="warning">Grace candidate</Badge> : <Badge tone="danger">Fail</Badge>;
}

/**
 * HOD · Exams · Results (/admin/exams/results). The Psychology passing board for the Even 2026 supplementary exams:
 *  1. Check and sign: the HOD adds grace marks where Regulation 14.3 allows, then signs and sends to the exam cell.
 *  2. With the exam cell: the HOD can withdraw until the exam cell publishes.
 *  3. Published: students see their results on the Student portal.
 *  4. Credits in ABC: credits go to the Academic Bank of Credits against each APAAR ID; students without one wait.
 */
export function DeptResults() {
  useCampus();
  const res = useResults();
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>('look');
  const [paper, setPaper] = useState<string | null>(null);
  const [signing, setSigning] = useState(false);
  const [toast, setToast] = useState<{ msg: string; undo?: () => void } | null>(null);
  const rows = resultRows(res);
  const c = counts(rows);
  const heldNow = useHeld();
  const publishedNow = usePublished();
  const host = withEffects(useActionHost(), (it, r) => {
    if (it.key.startsWith('rs-publish-')) return publishProgramme(it.key.slice('rs-publish-'.length));
    if (it.key === 'rs-hold') {
      const ids = (it.people ?? [])
        .slice(0, r.sent)
        .map((x) => rows.find((s) => s.roll === x.prog)?.studentId)
        .filter((x): x is string => !!x);
      return holdResults(ids, r.value ?? HOLD_REASONS[0]);
    }
  });
  const ctl = useRowActions(host);
  const progCtl = useRowActions(host);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const { cohort, setCohort, matches } = useCohort();
  const look = rows.filter((x) => x.outcome !== 'pass' || !x.apaar);
  const shown = (tab === 'look' ? look : rows).filter((x) => matches(x) && (!paper || x.papers.some((q) => q.code === paper)));
  const paged = usePaged(shown, [tab, cohort, paper]);
  const openPaper = (code: string) => (setPaper(code), setTab('all'));
  const open = (x: ResultRow) => navigate(`/admin/exams/results/${x.studentId}`);

  // Tell the HOD when the exam cell publishes while they're on the page
  const prev = useRef(res.stage);
  useEffect(() => {
    if (prev.current === 'sent' && res.stage === 'published') setToast({ msg: 'The exam cell published the supplementary results' });
    prev.current = res.stage;
  }, [res.stage]);

  const papers = [...new Set(rows.flatMap((x) => x.papers.map((q) => q.code)))].map((code) => {
    const taken = rows.flatMap((x) => x.papers.filter((q) => q.code === code));
    const sat = taken.filter((q) => !q.absent);
    return {
      code,
      title: taken[0].title,
      students: taken.length,
      absent: taken.length - sat.length,
      passed: sat.filter((q) => q.pass).length,
      grace: sat.filter((q) => q.grace).length,
      pct: sat.length ? Math.round((sat.filter((q) => q.pass).length / sat.length) * 100) : 0,
    };
  });
  const pagedPapers = usePaged(papers, [tab]);
  const picked = rows.filter((x) => sel.has(x.studentId));
  const pageOn = paged.rows.length > 0 && paged.rows.every((x) => sel.has(x.studentId));
  const toggle = (id: string) =>
    setSel((cur) => {
      const n = new Set(cur);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const togglePage = () =>
    setSel((cur) => {
      const n = new Set(cur);
      paged.rows.forEach((x) => (pageOn ? n.delete(x.studentId) : n.add(x.studentId)));
      return n;
    });

  return (
    <div className={p.page}>
      <SectionTabs section="exams" />
      <PageHeader
        title="Results"
        subtitle={`The ${SUPP_EXAM.name} for Psychology: check, add grace marks, sign for the exam cell, then send credits to ABC.`}
        kaiLine={false}
        actions={
          <Button variant="ai" to="/admin/kai/results">
            Check the results with KAI
          </Button>
        }
      />

      <StageCard onSign={() => setSigning(true)} onToast={(msg, undo) => setToast({ msg, undo })} />

      <StatStrip
        variant="compact"
        label="Results summary"
        stats={[
          { label: 'Passed', value: String(c.passed) },
          {
            label: 'Failed',
            value: String(c.failed),
            tone: c.failed ? 'danger' : undefined,
          },
          {
            label: 'Grace candidates',
            value: String(c.candidates),
            tone: c.candidates ? 'warning' : undefined,
          },
          { label: 'Absent', value: String(c.absent) },
          {
            label: 'No APAAR ID',
            value: String(c.noApaar),
            tone: c.noApaar ? 'warning' : undefined,
          },
        ]}
      />

      <section className={p.card} aria-label="Programmes">
        <table className={tb.table} aria-label="Results by programme">
          <thead>
            <tr>
              <th scope="col">Programme</th>
              <th scope="col">Students</th>
              <th scope="col">With a paper to retake</th>
              <th scope="col">Status</th>
              <th scope="col">
                <span className="visually-hidden">Action</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {PROGRAMMES.map((g, gi) => (
              <Fragment key={g.id}>
                <tr>
                  <td>
                    <span className={p.rowTitle}>{g.name}</span>
                  </td>
                  <td>{g.students}</td>
                  <td>{g.backlogs}</td>
                  <td>{publishedNow.has(g.id) ? <Badge tone="success">Published</Badge> : <Badge tone="warning">Not published</Badge>}</td>
                  <td className={p.actionCell}>
                    <RowActions rowId={g.id} label={g.name} ctl={progCtl} up={gi >= PROGRAMMES.length - 1} actions={programmeActions(g, publishedNow.has(g.id))} />
                  </td>
                </tr>
                <RowActionPanel rowId={g.id} colSpan={5} ctl={progCtl} />
              </Fragment>
            ))}
          </tbody>
        </table>
      </section>

      <section className={p.card} aria-label="Results">
        <Tabs<Tab>
          className={p.tabs}
          label="What to show"
          value={tab}
          onChange={(v) => (setTab(v), setPaper(null))}
          items={[
            { id: 'look', label: 'Needs a look', count: look.length },
            { id: 'all', label: 'Everyone', count: rows.length },
            { id: 'papers', label: 'By paper', count: papers.length },
          ]}
        />
        {tab !== 'papers' && (
          <div className={p.toolbar}>
            <CohortFilters rows={tab === 'look' ? look : rows} value={cohort} onChange={setCohort} />
            {paper && (
              <button type="button" className={p.link} onClick={() => setPaper(null)}>
                {paper} only · Show all papers
              </button>
            )}
            <span className={p.count}>
              {shown.length} {shown.length === 1 ? 'student' : 'students'}
            </span>
          </div>
        )}
        {tab === 'papers' ? (
          <>
            <table className={tb.table} aria-label="Pass rate by paper">
              <thead>
                <tr>
                  <th scope="col">Paper</th>
                  <th scope="col">Students</th>
                  <th scope="col">Passed</th>
                  <th scope="col">Pass rate</th>
                  <th scope="col">
                    <span className="visually-hidden">Action</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {pagedPapers.rows.map((q) => (
                  <tr
                    key={q.code}
                    className={tb.clickable}
                    tabIndex={0}
                    aria-label={`${q.code} ${q.title}: show its students`}
                    onClick={() => openPaper(q.code)}
                    onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), openPaper(q.code))}
                  >
                    <td>
                      <span className={p.rowMain}>
                        <span className={p.rowTitle}>
                          {q.code} {q.title}
                        </span>
                      </span>
                    </td>
                    <td>
                      {q.students}
                      {q.absent ? <span className={p.rowMeta}> · {q.absent} absent</span> : null}
                    </td>
                    <td>
                      {q.passed}
                      {q.grace ? <span className={p.rowMeta}> · {q.grace} with grace</span> : null}
                    </td>
                    <td>{q.pct}% of those who sat</td>
                    <td className={p.actionCell}>
                      <span className={`${p.link} ${p.iconLink}`}>
                        <Icon name="eye" size={16} />
                        View
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Pager paged={pagedPapers} noun="papers" />
          </>
        ) : (
          <>
            <ActionBar count={picked.length} actions={resultActions(picked, heldNow)} onClear={() => setSel(new Set())} host={host} />
            <table className={tb.table} aria-label="Results by student">
              <thead>
                <tr>
                  <th scope="col" style={{ width: 40 }}>
                    <Checkbox aria-label="Select all on this page" checked={pageOn} indeterminate={!pageOn && paged.rows.some((x) => sel.has(x.studentId))} onChange={togglePage} />
                  </th>
                  <th scope="col">Student</th>
                  <th scope="col">Papers</th>
                  <th scope="col">Marks (internal + exam)</th>
                  <th scope="col">Result</th>
                  <th scope="col">
                    <span className="visually-hidden">Action</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {paged.rows.map((x, xi) => (
                  <Fragment key={x.studentId}>
                    <tr
                      className={tb.clickable}
                      tabIndex={0}
                      aria-label={`${x.name}, ${x.papers.map((q) => q.code).join(' and ')}. Open`}
                      onClick={() => open(x)}
                      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), open(x))}
                    >
                      <td onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
                        <Checkbox aria-label={`Select ${x.name}`} checked={sel.has(x.studentId)} onChange={() => toggle(x.studentId)} />
                      </td>
                      <td>
                        <span className={p.cell}>
                          <Avatar initials={x.initials} size="sm" />
                          <span className={p.rowMain}>
                            <span className={p.rowTitle}>{x.name}</span>
                            <span className={p.rowMeta}>
                              {x.roll}
                              {x.apaar ? '' : ' · no APAAR ID'}
                            </span>
                          </span>
                        </span>
                      </td>
                      <td>
                        <span className={r.lines}>
                          {x.papers.map((q) => (
                            <span key={q.code}>
                              {q.code} {q.title}
                            </span>
                          ))}
                        </span>
                      </td>
                      <td>
                        <span className={r.lines}>
                          {x.papers.map((q) => (
                            <span key={q.code} className={q.pass ? undefined : q.absent ? p.muted : p.bad}>
                              {q.absent ? (
                                `${q.internal} + absent`
                              ) : (
                                <>
                                  {q.internal} + {q.ext} = {q.total}
                                  {q.grace ? <span className={r.grace}> (+{q.grace} grace)</span> : null}
                                </>
                              )}
                            </span>
                          ))}
                        </span>
                      </td>
                      <td>
                        <span className={p.rowMain}>
                          <span>
                            <ResultBadge row={x} />
                          </span>
                          {heldNow[x.studentId] && <span className={p.rowMeta}>Held: {heldNow[x.studentId]}</span>}
                        </span>
                      </td>
                      <td className={p.actionCell}>
                        <RowActions rowId={x.studentId} label={x.name} ctl={ctl} up={xi >= paged.rows.length - 3 && paged.rows.length > 3} onView={() => open(x)} actions={resultActions([x], heldNow)} />
                      </td>
                    </tr>
                    <RowActionPanel rowId={x.studentId} colSpan={6} ctl={ctl} />
                  </Fragment>
                ))}
                {!shown.length && (
                  <tr>
                    <td colSpan={6} className={p.empty}>
                      {tab === 'look' && !look.length ? 'Nothing needs a look: everyone passed and has an APAAR ID.' : 'No students match these filters.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
            <Pager paged={paged} noun="students" />
          </>
        )}
      </section>

      {signing && (
        <SignDialog
          onClose={() => setSigning(false)}
          onSent={() => {
            setSigning(false);
            setToast({
              msg: 'Signed and sent to the exam cell. You’ll see when they publish.',
            });
          }}
        />
      )}
      {host.toast}
      {toast && (
        <Toast
          tone="success"
          message={toast.msg}
          action={
            toast.undo
              ? {
                  label: 'Undo',
                  onClick: () => (toast.undo!(), setToast(null)),
                }
              : undefined
          }
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
}

/** The step the results are at, and the one thing to do there */
function StageCard({ onSign, onToast }: { onSign: () => void; onToast: (msg: string, undo?: () => void) => void }) {
  const res = useResults();
  const rows = resultRows(res);
  const c = counts(rows);
  const cands = graceCandidates(rows);
  const done = graced(rows);
  const ready = readyToUpload(rows, res);
  const waiting = waitingApaar(rows, res);
  const allDone = res.stage === 'credits' && !waiting.length && !ready.length;
  const step = { check: 0, sent: 1, published: 2, credits: allDone ? 4 : 3 }[res.stage];
  const papers = rows.reduce((n, x) => n + x.papers.length, 0);

  return (
    <section className={`${p.card} ${p.cardPad}`} aria-labelledby="rs-stage">
      <div className={t.head}>
        <div>
          <h2 id="rs-stage" className={t.title}>
            {SUPP_EXAM.name}
          </h2>
          <p className={p.sub}>
            Held {SUPP_EXAM.held} · {c.students} students, {papers} papers · sign by {SUPP_EXAM.due}
          </p>
        </div>
        <Badge tone={STAGE[res.stage].tone}>{STAGE[res.stage].label}</Badge>
      </div>
      <div className={t.stepper}>
        <Stepper steps={['Check and sign', 'With the exam cell', 'Published', 'Credits in ABC']} current={step} />
      </div>

      {res.stage === 'check' && (
        <>
          <div className={t.hRow}>
            <h3 className={t.h}>Grace marks</h3>
            <span className={p.rowMeta}>
              {done.length} added · {cands.length} to decide
            </span>
          </div>
          <p className={t.body}>{PASS_RULE.graceText}</p>
          {cands.length + done.length > 0 && (
            <ul className={`${t.tasks} ${r.gap}`}>
              {[...done, ...cands].map(({ r: x, p: q }) => (
                <li key={`${x.studentId}:${q.code}`} className={t.task}>
                  <span className={`${t.taskIcon} ${q.grace ? t.taskOk : t.taskTodo}`} aria-hidden="true">
                    {q.grace ? <Icon name="check" size={14} /> : null}
                  </span>
                  <span className={p.rowMain}>
                    <span className={p.rowTitle}>
                      {x.name} · {q.code} {q.title}
                    </span>
                    <span className={p.rowMeta}>
                      {q.internal} + {q.external} = {q.internal + (q.external ?? 0)} · {failText(q)}
                      {q.grace ? ` · passes with ${q.grace} grace` : ''}
                    </span>
                  </span>
                  <span className={r.taskSide}>
                    {q.grace ? (
                      <button
                        type="button"
                        className={p.link}
                        onClick={() => {
                          removeGrace(x.studentId, q.code);
                          onToast(`Grace marks removed for ${x.name}`);
                        }}
                      >
                        Undo
                      </button>
                    ) : (
                      <Button
                        size="sm"
                        icon="check"
                        onClick={() => {
                          const undo = applyGrace(x.studentId, q.code);
                          onToast(`${q.short} grace ${q.short === 1 ? 'mark' : 'marks'} added for ${x.name} · ${q.code}`, undo);
                        }}
                      >
                        Apply {q.short} grace {q.short === 1 ? 'mark' : 'marks'}
                      </Button>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <div className={t.foot}>
            <Button variant="primary" icon="check" onClick={onSign}>
              Sign and send to the exam cell
            </Button>
            <span className={p.rowMeta}>
              {cands.length
                ? `${cands.length} grace ${cands.length === 1 ? 'candidate' : 'candidates'} left as they are unless you add grace.`
                : 'Every grace candidate is decided. The exam cell publishes once you sign.'}
            </span>
          </div>
        </>
      )}

      {res.stage === 'sent' && (
        <>
          <h3 className={t.h}>Waiting for the exam cell</h3>
          <p className={t.body}>
            Signed at {time(res.sentAt)} today: {c.passed} pass, {c.failed} fail, {c.absent} absent, {done.length} with grace marks. The exam cell publishes the results; you’ll see it here and in the Audit log.
          </p>
          {res.note && <blockquote className={t.note}>{res.note}</blockquote>}
          <div className={t.foot}>
            <Button
              icon="close"
              onClick={() => {
                withdraw();
                onToast('Withdrawn. The results are back with you.');
              }}
            >
              Withdraw
            </Button>
            <span className={p.rowMeta}>You can withdraw until the exam cell publishes.</span>
          </div>
        </>
      )}

      {(res.stage === 'published' || res.stage === 'credits') && (
        <>
          <h3 className={t.h}>{allDone ? 'Done' : res.stage === 'credits' ? 'Credits in ABC' : 'Published'}</h3>
          <p className={t.body}>
            The exam cell published the results
            {res.publishedAt ? ` at ${time(res.publishedAt)} today` : ''}. Students see them on their Results page.{' '}
            {res.stage === 'credits'
              ? `${res.uploaded.length} ${res.uploaded.length === 1 ? 'student’s' : 'students’'} credits uploaded to ABC${waiting.length ? `, ${waiting.length} waiting for an APAAR ID` : ''}.`
              : `${creditable(rows).length} students earned credits; they go to the Academic Bank of Credits against each APAAR ID.`}
          </p>
          <ul className={`${t.tasks} ${r.gap}`}>
            {ready.length > 0 && (
              <li className={t.task}>
                <span className={`${t.taskIcon} ${t.taskTodo}`} aria-hidden="true" />
                <span className={p.rowMain}>
                  <span className={p.rowTitle}>
                    {ready.length} {ready.length === 1 ? 'student' : 'students'} ready for ABC
                  </span>
                  <span className={p.rowMeta}>{ready.map((x) => `${x.name} (${creditsOf(x)} credits)`).join(', ')}</span>
                </span>
                <Button
                  size="sm"
                  variant="primary"
                  icon="upload"
                  onClick={() => {
                    const n = uploadCredits();
                    onToast(`Credits uploaded to ABC for ${n} ${n === 1 ? 'student' : 'students'}`);
                  }}
                >
                  Upload credits to ABC
                </Button>
              </li>
            )}
            {res.uploaded.length > 0 && (
              <li className={t.task}>
                <span className={`${t.taskIcon} ${t.taskOk}`} aria-hidden="true">
                  <Icon name="check" size={14} />
                </span>
                <span className={p.rowMain}>
                  <span className={p.rowTitle}>
                    {res.uploaded.length} {res.uploaded.length === 1 ? 'student’s' : 'students’'} credits in ABC
                  </span>
                  <span className={p.rowMeta}>They show in each student’s ABC account and DigiLocker</span>
                </span>
              </li>
            )}
            {waiting.map((x) => (
              <li key={x.studentId} className={t.task}>
                <span className={`${t.taskIcon} ${t.taskTodo}`} aria-hidden="true" />
                <span className={p.rowMain}>
                  <span className={p.rowTitle}>{x.name}: no APAAR ID</span>
                  <span className={p.rowMeta}>
                    {creditsOf(x)} credits waiting
                    {res.asked[x.studentId] ? ` · asked, reply by ${res.asked[x.studentId]}` : ''}
                  </span>
                </span>
                <span className={r.taskSide}>
                  {!res.asked[x.studentId] && (
                    <Button
                      size="sm"
                      icon="message"
                      onClick={() => {
                        askForApaar([x.studentId], ASK_BY);
                        onToast(`Asked ${x.name} for their APAAR ID by ${ASK_BY}`);
                      }}
                    >
                      Ask for the APAAR ID
                    </Button>
                  )}
                  <Link to={`/admin/exams/results/${x.studentId}`} className={`${p.link} ${p.iconLink}`}>
                    <Icon name="eye" size={16} />
                    View
                  </Link>
                </span>
              </li>
            ))}
          </ul>
          {allDone && <p className={p.formNote}>Everything from this exam is done: results published and every student’s credits in ABC.</p>}
        </>
      )}
    </section>
  );
}

function SignDialog({ onClose, onSent }: { onClose: () => void; onSent: () => void }) {
  const rows = resultRows();
  const c = counts(rows);
  const [note, setNote] = useState('');
  const repeat = rows.filter((x) => x.outcome === 'fail' || x.outcome === 'absent');
  return (
    <Dialog
      open
      onClose={onClose}
      title="Sign and send the results to the exam cell?"
      description="As chair of the Psychology passing board, you confirm these results. The exam cell then publishes them:"
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            icon="check"
            onClick={() => {
              signAndSend(note.trim());
              onSent();
            }}
          >
            Sign and send
          </Button>
        </>
      }
    >
      <ul className={p.list}>
        <li>
          {c.passed} of {c.students} students pass
          {c.graced ? `, ${c.graced} with grace marks` : ''}.
        </li>
        <li>{repeat.length ? `${listOf(repeat.map((x) => x.name))} (${c.failed} failed, ${c.absent} absent) sit again in ${SUPP_EXAM.nextAttempt}.` : 'No one needs to sit again.'}</li>
        {c.candidates > 0 && (
          <li>
            {c.candidates} grace {c.candidates === 1 ? 'candidate stays' : 'candidates stay'} as failed.
          </li>
        )}
        <li>After the exam cell publishes, grace marks can’t be changed.</li>
      </ul>
      <label className={p.field}>
        <span className={p.fieldLabel}>Note to the exam cell (optional)</span>
        <TextArea rows={3} aria-label="Note to the exam cell" placeholder="e.g. Grace marks under Regulation 14.3 for three papers." value={note} onChange={(e) => setNote(e.target.value)} />
      </label>
    </Dialog>
  );
}
