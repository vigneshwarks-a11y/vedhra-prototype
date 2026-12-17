import { Fragment, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { ActionBar } from '@/screens/admin/kit/ActionBar';
import { RowActions, RowActionPanel, useRowActions } from '@/screens/admin/kit/RowActions';
import { useActionHost } from '@/screens/admin/kit/useActionHost';
import { withEffects } from '@/screens/admin/academics/nextSteps';
import { NOT_ELIGIBLE_REASONS, eligibilityActions, releaseTickets, setMarks, useMarks, useReleased } from './eligibilityActions';
import { Avatar, Badge } from '@/components/primitives';
import tb from '@/components/table.module.css';
import { PageHeader, Stepper, Tabs, TextArea, Toast } from '@/components/controls';
import { StatStrip } from '@/components/composites';
import { Pager, usePaged } from '@/components/Pager';
import { CohortFilters, useCohort } from '../people/cohort';
import { ELIG_DUE, EXAMS_WINDOW, TICKETS_ON } from '@/data/admin/eligibility.sample';
import { certify, markNotices, outcomeOf, PAPER, PAPER_SHORT, useEligibility, withdrawCertification, type EligStudent, type Outcome } from '@/store/eligibility';
import { pctText } from '@/screens/admin/academics/attendanceRows';
import p from '../people/people.module.css';
import t from '../term/term.module.css';
import e from './eligibility.module.css';
import { SectionTabs } from '@/screens/admin/intel/IntelKit';

type Tab = 'look' | 'all';

/** The hall ticket as the exam cell issued it, in words */
export const TICKET_LABEL = (o: Outcome) =>
  o.ticket === 'withheld'
    ? { label: 'Hall ticket withheld', tone: 'warning' as const }
    : o.ticket === 'partial'
      ? { label: `Issued without ${o.notEligible.join(', ')}`, tone: 'info' as const }
      : { label: 'Hall ticket issued', tone: 'success' as const };

/**
 * HOD · Exams · Exam eligibility (/admin/exams/eligibility). Who can sit each end-semester paper, from attendance
 * (credits included), condonations and other offices' holds. The HOD certifies the list to the exam cell by Fri 27 Nov;
 * the exam cell issues hall tickets from it. One “… with KAI” button: prepare the list.
 */
export function ExamEligibility() {
  const { rows, state } = useEligibility();
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>('look');
  const [sending, setSending] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const marks = useMarks();
  const released = useReleased();
  const host = withEffects(useActionHost(), (it, r) => {
    const people = (it.people ?? []).slice(0, r.sent);
    const ids = people.map((x) => rows.find((s) => s.roll === x.prog)?.id).filter((x): x is string => !!x);
    if (it.key === 'el-eligible') return setMarks(ids, { state: 'eligible' });
    if (it.key === 'el-not') return setMarks(ids, { state: 'not', reason: r.value ?? NOT_ELIGIBLE_REASONS[0] });
    if (it.key === 'el-release') return releaseTickets(ids);
    if (it.key === 'el-notify' || it.key === 'el-docs')
      markNotices(
        ids.map((id) => ({ studentId: id, name: rows.find((s) => s.id === id)?.name ?? id })),
        it.key === 'el-docs' ? 'Condonation documents requested' : 'Not eligible notice',
      );
  });
  const ctl = useRowActions(host);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const open = (r: EligStudent) => navigate(`/admin/exams/eligibility/${r.id}`);
  const { cohort, setCohort, matches } = useCohort();

  // Tell the HOD when a decision arrives while they're on the page
  const prev = useRef(state);
  useEffect(() => {
    const was = prev.current;
    if (was.cert.step === 'sent' && state.cert.step === 'issued') setToast('The exam cell issued the hall tickets');
    const condoned = Object.keys(state.principal).find((k) => !was.principal[k]);
    if (condoned) {
      const [sid, course] = condoned.split(':');
      setToast(`The Principal condoned ${rows.find((r) => r.id === sid)?.name ?? sid}’s ${course} attendance`);
    }
    const cleared = Object.keys(state.cleared).find((k) => !was.cleared[k]);
    if (cleared) setToast(`The Library cleared a hold: ${rows.find((r) => r.holds.some((h) => h.id === cleared))?.name ?? ''}’s books are back`);
    prev.current = state;
  }, [state, rows]);

  const issued = state.cert.issued?.outcomes;
  const count = (k: EligStudent['status']['key'][]) => rows.filter((r) => k.includes(r.status.key)).length;
  const condonation = rows.filter((r) => r.papers.some((x) => ['recommend', 'principal', 'condoned'].includes(x.status))).length;
  const notEligible = rows.filter((r) => r.papers.some((x) => !PAPER[x.status].eligible && !PAPER[x.status].open)).length;
  const holds = rows.filter((r) => r.holds.some((h) => !h.cleared)).length;
  const look = rows.filter((r) => r.status.key !== 'eligible' || r.holds.length);
  const inTab = tab === 'look' ? look : rows;
  const shown = inTab.filter(matches).sort((a, b) => (a.lowest?.pct ?? 100) - (b.lowest?.pct ?? 100) || a.name.localeCompare(b.name));
  const paged = usePaged(shown, [tab, cohort]);
  const pageOn = paged.rows.length > 0 && paged.rows.every((r) => sel.has(r.id));
  const picked = rows.filter((r) => sel.has(r.id));
  const toggle = (id: string) =>
    setSel((c) => {
      const n = new Set(c);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const togglePage = () =>
    setSel((c) => {
      const n = new Set(c);
      paged.rows.forEach((r) => (pageOn ? n.delete(r.id) : n.add(r.id)));
      return n;
    });

  return (
    <div className={p.page}>
      <SectionTabs section="exams" />
      <PageHeader
        title="Exam eligibility"
        subtitle={`Who can sit each Psychology paper in the end-semester exams (${EXAMS_WINDOW}). Certify the list to the exam cell by ${ELIG_DUE}; it issues hall tickets from it.`}
        kaiLine={false}
        actions={
          <Button variant="ai" to="/admin/kai/eligibility">
            Prepare the eligibility list with KAI
          </Button>
        }
      />
      <Certification
        rows={rows}
        step={state.cert.step}
        sent={state.cert.sent}
        issuedAt={state.cert.issued?.at}
        outcomes={issued}
        confirming={sending}
        onSend={() => setSending(true)}
        onCancel={() => setSending(false)}
        onSent={() => {
          setSending(false);
          setToast(`Sent to the exam cell. You’ll see the hall tickets here once they’re issued.`);
        }}
        onWithdraw={() => (withdrawCertification(), setToast('List withdrawn. Certify it again when it’s ready.'))}
      />
      <StatStrip
        variant="compact"
        label="Eligibility summary"
        stats={[
          { label: 'Eligible for every paper', value: String(count(['eligible', 'condoned'])) },
          { label: 'Condonation', value: String(condonation), tone: rows.some((r) => r.papers.some((x) => x.status === 'recommend')) ? 'warning' : undefined },
          { label: 'Not eligible for a paper', value: String(notEligible), tone: notEligible ? 'danger' : undefined },
          { label: 'Office holds', value: String(holds), tone: holds ? 'warning' : undefined },
        ]}
      />
      <section className={p.card} aria-label="Students">
        <Tabs<Tab>
          className={p.tabs}
          label="Who to show"
          value={tab}
          onChange={setTab}
          items={[
            { id: 'look', label: 'Needs a look', count: look.length },
            { id: 'all', label: 'Everyone', count: rows.length },
          ]}
        />
        <div className={p.toolbar}>
          <CohortFilters rows={inTab} value={cohort} onChange={setCohort} />
          <span className={p.count}>
            {shown.length} {shown.length === 1 ? 'student' : 'students'}
          </span>
        </div>
        <ActionBar count={picked.length} actions={eligibilityActions(picked, marks, released)} onClear={() => setSel(new Set())} host={host} />
        <table className={tb.table} aria-label="Exam eligibility by student">
          <thead>
            <tr>
              <th scope="col" style={{ width: 40 }}>
                <Checkbox aria-label="Select all on this page" checked={pageOn} indeterminate={!pageOn && paged.rows.some((r) => sel.has(r.id))} onChange={togglePage} />
              </th>
              <th scope="col">Student</th>
              <th scope="col">Papers</th>
              <th scope="col">Lowest attendance</th>
              <th scope="col">Office holds</th>
              <th scope="col">Status</th>
              <th scope="col">
                <span className="visually-hidden">Action</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {paged.rows.map((r, ri) => {
              const affected = r.papers.filter((x) => x.status !== 'ok');
              const ticket = issued?.[r.id] ? TICKET_LABEL(issued[r.id]) : null;
              return (
                <Fragment key={r.id}>
                  <tr
                    className={tb.clickable}
                    tabIndex={0}
                    aria-label={`${r.name}, ${r.status.label}. Open`}
                    onClick={() => open(r)}
                    onKeyDown={(ev) => (ev.key === 'Enter' || ev.key === ' ') && (ev.preventDefault(), open(r))}
                  >
                    <td onClick={(ev) => ev.stopPropagation()} onKeyDown={(ev) => ev.stopPropagation()}>
                      <Checkbox aria-label={`Select ${r.name}`} checked={sel.has(r.id)} onChange={() => toggle(r.id)} />
                    </td>
                    <td>
                      <span className={p.cell}>
                        <Avatar initials={r.initials} size="sm" />
                        <span className={p.rowMain}>
                          <span className={p.rowTitle}>{r.name}</span>
                          <span className={p.rowMeta}>
                            {r.roll} · Semester {r.semester}
                          </span>
                        </span>
                      </span>
                    </td>
                    <td>
                      <span className={p.rowMain}>
                        <span>{r.papers.length ? r.papers.map((x) => x.row.course).join(' · ') : <span className={p.muted}>No attendance concerns</span>}</span>
                        {!!affected.length && <span className={p.rowMeta}>{affected.map((x) => `${x.row.course}: ${PAPER_SHORT[x.status]}`).join(' · ')}</span>}
                      </span>
                    </td>
                    <td>
                      {r.lowest ? (
                        <span className={p.rowMain}>
                          <span className={r.lowest.pct < 65 ? p.bad : r.lowest.pct < 75 ? p.warn : undefined}>{pctText(r.lowest.pct)}</span>
                          <span className={p.rowMeta}>{r.lowest.course}</span>
                        </span>
                      ) : (
                        <span className={p.muted}>None</span>
                      )}
                    </td>
                    <td>
                      {r.holds.length ? (
                        <span className={p.rowMain}>
                          {r.holds.map((h) => (
                            <span key={h.id}>{h.cleared ? `${h.office}: cleared` : `${h.office}: ${h.what.replace(/ since .*/, '')}`}</span>
                          ))}
                        </span>
                      ) : (
                        <span className={p.muted}>None</span>
                      )}
                    </td>
                    <td>
                      <span className={p.rowMain}>
                        {ticket ? (
                          <Badge tone={ticket.tone}>{ticket.label}</Badge>
                        ) : marks[r.id] ? (
                          <Badge tone={marks[r.id].state === 'eligible' ? 'success' : 'danger'}>{marks[r.id].state === 'eligible' ? 'Marked eligible' : 'Marked not eligible'}</Badge>
                        ) : (
                          <Badge tone={r.status.tone}>{r.status.label}</Badge>
                        )}
                        {released.has(r.id) && <Badge tone="info">Hall ticket released</Badge>}
                        {marks[r.id]?.reason && <span className={p.rowMeta}>{marks[r.id].reason}</span>}
                        {r.notice && <span className={p.rowMeta}>Notice sent</span>}
                      </span>
                    </td>
                    <td className={p.actionCell}>
                      <RowActions rowId={r.id} label={r.name} ctl={ctl} up={ri >= paged.rows.length - 3 && paged.rows.length > 3} onView={() => open(r)} actions={eligibilityActions([r], marks, released)} />
                    </td>
                  </tr>
                  <RowActionPanel rowId={r.id} colSpan={7} ctl={ctl} />
                </Fragment>
              );
            })}
            {!shown.length && (
              <tr>
                <td colSpan={7} className={p.empty}>
                  Everyone can sit every paper, and no office has a hold.
                </td>
              </tr>
            )}
          </tbody>
        </table>
        <Pager paged={paged} noun="students" />
      </section>
      {toast && <Toast tone="success" message={toast} onClose={() => setToast(null)} />}
      {host.toast}
    </div>
  );
}

/** The certification flow: Check the list → With the exam cell → Hall tickets issued */
function Certification({
  rows,
  step,
  sent,
  issuedAt,
  outcomes,
  confirming,
  onSend,
  onCancel,
  onSent,
  onWithdraw,
}: {
  rows: EligStudent[];
  step: 'draft' | 'sent' | 'issued';
  sent?: { at: string; note: string };
  issuedAt?: string;
  outcomes?: Record<string, Outcome>;
  confirming: boolean;
  onSend: () => void;
  onCancel: () => void;
  onSent: () => void;
  onWithdraw: () => void;
}) {
  const openRows = rows.filter((r) => r.status.key === 'open');
  const n = (k: Outcome['ticket']) => (outcomes ? Object.values(outcomes).filter((o) => o.ticket === k).length : 0);
  return (
    <section className={`${p.card} ${p.cardPad}`} aria-labelledby="el-cert">
      <div className={t.head}>
        <div>
          <h2 id="el-cert" className={t.title}>
            Odd 2026 end-semester exams
          </h2>
          <p className={p.sub}>
            {EXAMS_WINDOW} · {rows.length} Psychology students · list due {ELIG_DUE} · hall tickets {TICKETS_ON}
          </p>
        </div>
        <Badge tone={step === 'issued' ? 'success' : step === 'sent' ? 'info' : 'warning'}>{step === 'issued' ? 'Hall tickets issued' : step === 'sent' ? 'With the exam cell' : `Due ${ELIG_DUE}`}</Badge>
      </div>
      <div className={t.stepper}>
        <Stepper steps={['Check the list', 'With the exam cell', 'Hall tickets issued']} current={step === 'draft' ? 0 : step === 'sent' ? 1 : 3} />
      </div>
      {step === 'draft' && confirming && <CertifyPanel rows={rows} onClose={onCancel} onSent={onSent} />}
      {step === 'draft' && !confirming && (
        <>
          <p className={t.body}>
            {openRows.length
              ? `${openRows.length} ${openRows.length === 1 ? 'student needs' : 'students need'} a decision before you certify: ${openRows.map((r) => r.name).join(', ')}. Anything still open when the exam cell issues tickets counts as not eligible.`
              : 'Every decision is made. The exam cell issues hall tickets from the list exactly as you send it.'}
          </p>
          <div className={t.foot}>
            <Button variant="primary" icon="check" onClick={onSend}>
              Certify and send to the exam cell
            </Button>
          </div>
        </>
      )}
      {step === 'sent' && sent && (
        <>
          <p className={t.body}>Sent {sent.at.replace(/^Today, /, 'today at ')}. The exam cell issues hall tickets from this list. You can withdraw it until they do.</p>
          {sent.note && <p className={t.note}>“{sent.note}”</p>}
          <div className={t.foot}>
            <Button icon="close" onClick={onWithdraw}>
              Withdraw the list
            </Button>
          </div>
        </>
      )}
      {step === 'issued' && (
        <>
          <ul className={e.counts}>
            <li>{n('issued')} hall tickets issued for every paper</li>
            {!!n('partial') && <li>{n('partial')} issued without a paper the student can’t sit; they take it in the supplementary exam</li>}
            {!!n('withheld') && <li>{n('withheld')} withheld until another office clears a hold</li>}
          </ul>
          <div className={t.foot}>
            <span className={p.rowMeta}>Issued by the exam cell {issuedAt?.replace(/^Today, /, 'today at ')}</span>
            <Link to="/admin/people/students" className={p.link}>
              See holds in Students
            </Link>
            <Link to="/students" className={p.link}>
              See it as Dr. Mallika K
            </Link>
          </div>
        </>
      )}
    </section>
  );
}

/** The certify step, inline in the certification card: summary, a required tick, Confirm and Cancel */
function CertifyPanel({ rows, onClose, onSent }: { rows: EligStudent[]; onClose: () => void; onSent: () => void }) {
  const [note, setNote] = useState('');
  const [ticked, setTicked] = useState(false);
  const outs = rows.map((r) => ({ r, o: outcomeOf(r) }));
  const open = rows.filter((r) => r.status.key === 'open');
  const of = (k: Outcome['ticket']) => outs.filter((x) => x.o.ticket === k && !open.includes(x.r));
  return (
    <div role="group" aria-labelledby="el-confirm">
      <div className={t.hRow}>
        <h3 id="el-confirm" className={t.h}>
          Certify the list and send it to the exam cell?
        </h3>
      </div>
      <p className={t.body}>The exam cell issues hall tickets on {TICKETS_ON} from the list as it stands then:</p>
      <ul className={p.list}>
        <li>{of('issued').length} students get a hall ticket for every paper.</li>
        {!!of('partial').length && (
          <li>
            {of('partial')
              .map((x) => `${x.r.name} (${x.o.notEligible.join(', ')})`)
              .join(', ')}
            : hall ticket without that paper, which they take in the supplementary exam.
          </li>
        )}
        {!!of('withheld').length && (
          <li>
            {of('withheld')
              .map((x) => x.r.name)
              .join(', ')}
            : hall ticket withheld (
            {of('withheld')
              .map((x) => x.o.why)
              .join('; ')}
            ).
          </li>
        )}
        {!!open.length && <li>Still open: {open.map((r) => r.name).join(', ')}. If it isn’t decided before the tickets are issued, that paper is left off the hall ticket.</li>}
      </ul>
      <label className={p.field} style={{ marginTop: 'var(--space-12)' }}>
        <span className={p.fieldLabel}>Note to the exam cell (optional)</span>
        <TextArea
          rows={3}
          aria-label="Note to the exam cell"
          placeholder="e.g. Divya Menon’s condonation is with the Principal; please hold her ticket until it’s decided."
          value={note}
          onChange={(ev) => setNote(ev.target.value)}
        />
      </label>
      <label className={p.cell} style={{ marginTop: 'var(--space-12)' }}>
        <Checkbox aria-label="I have checked the list and certify it" checked={ticked} onChange={(ev) => setTicked(ev.target.checked)} />
        <span className="body-md text-primary">I have checked the list and certify it</span>
      </label>
      <div className={t.foot}>
        <Button
          variant="primary"
          icon="check"
          disabled={!ticked}
          onClick={() => {
            certify(note.trim());
            onSent();
          }}
        >
          Certify and send
        </Button>
        <Button onClick={onClose}>Cancel</Button>
      </div>
    </div>
  );
}
