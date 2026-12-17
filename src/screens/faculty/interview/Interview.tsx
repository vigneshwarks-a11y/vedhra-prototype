import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { KaiInsight, KaiNote } from '@/components/composites';
import { EmptyState, Input, KaiPromptBar, SelectField, Tabs, Toast } from '@/components/controls';
import t from '@/components/table.module.css';
import { useKai, useKaiLauncher } from '@/layout/KaiContext';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { INTERVIEW_TODAY, interviewApplicants, rescheduleSlot, rescheduleSlots, type Applicant, type InterviewStatus } from '@/data/interview.sample';
import { InterviewHeader } from './parts';
import { KaiTaskPanel } from '@/components/kai/KaiTaskPanel';
import { RescheduleSheet } from './RescheduleSheet';
import { formatDate, interviewActions, useInterviewStore } from './store';
import s from './interview.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

const TABS: { id: InterviewStatus; label: string }[] = [
  { id: 'scheduled', label: 'Interview Schedule' },
  { id: 'pending', label: 'Pending Evaluations' },
  { id: 'completed', label: 'Interview Completed' },
  { id: 'absent', label: 'Interview Absent' },
];
const TAB_LABEL = Object.fromEntries(TABS.map((x) => [x.id, x.label])) as Record<InterviewStatus, string>;

type Filters = { q: string; program: string; from: string; location: string; today: boolean };
const NO_FILTERS: Filters = { q: '', program: '', from: '', location: '', today: false };

const PROGRAMS = [...new Set(interviewApplicants.map((a) => a.program))].sort();
const LOCATIONS = [...new Set(interviewApplicants.map((a) => a.location))].sort();
const DATES = [...new Set(interviewApplicants.map((a) => a.date))].sort();

const byWhen = (a: Applicant, b: Applicant) => (a.date + a.time).localeCompare(b.date + b.time);

function joinNames(names: string[]) {
  if (names.length <= 1) return names[0] ?? '';
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

type ToastState = { message: string; undo?: () => void } | null;
type NavState = { tab?: InterviewStatus; toast?: string } | null;

/** F08 Interview 65:2541 · F08.2 Pending 79:4961 · F08.3 Completed 79:5304 · F08.4 Absent 79:5605 · F08.5 No results 79:5909 · F08.6 Empty tab 79:6136 */
export function Interview() {
  usePageBreadcrumb('Exams & evaluation / Interview');
  const { ask } = useKai();
  const navigate = useNavigate();
  const location = useLocation();
  const store = useInterviewStore();

  const navState = (location.state as NavState) ?? null;
  const [tab, setTab] = useState<InterviewStatus>(navState?.tab ?? 'scheduled');
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [sortAsc, setSortAsc] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState>(navState?.toast ? { message: navState.toast } : null);
  const [drafting, setDrafting] = useState(false);
  const [rescheduleFor, setRescheduleFor] = useState<Applicant | null>(null);
  const [savedReschedules, setSavedReschedules] = useState<string[]>([]);
  const timers = useRef<number[]>([]);

  // Consume one-time navigation state (tab + toast after submitting a scoresheet).
  useEffect(() => {
    if (navState) navigate('/interview', { replace: true, state: null });
    const list = timers.current;
    return () => list.forEach((id) => window.clearTimeout(id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const withStatus = useMemo(
    () => interviewApplicants.map((a) => ({ ...a, status: store.status[a.id] ?? a.status })),
    [store.status],
  );
  const counts = useMemo(() => {
    const c: Record<InterviewStatus, number> = { scheduled: 0, pending: 0, completed: 0, absent: 0 };
    withStatus.forEach((a) => (c[a.status] += 1));
    return c;
  }, [withStatus]);

  const tabList = useMemo(() => withStatus.filter((a) => a.status === tab), [withStatus, tab]);
  const filtersActive = JSON.stringify(filters) !== JSON.stringify(NO_FILTERS);
  const visible = useMemo(() => {
    const q = filters.q.trim().toLowerCase();
    const rows = tabList.filter(
      (a) =>
        (!q || a.name.toLowerCase().includes(q) || a.appNo.toLowerCase().includes(q)) &&
        (!filters.program || a.program === filters.program) &&
        (!filters.from || a.date >= filters.from) &&
        (!filters.location || a.location === filters.location) &&
        (!filters.today || a.date === INTERVIEW_TODAY),
    );
    rows.sort(byWhen);
    if (!sortAsc) rows.reverse();
    return rows;
  }, [tabList, filters, sortAsc]);

  const scheduled = useMemo(() => withStatus.filter((a) => a.status === 'scheduled').sort(byWhen), [withStatus]);
  const pending = useMemo(() => withStatus.filter((a) => a.status === 'pending').sort(byWhen), [withStatus]);
  const absent = useMemo(() => withStatus.filter((a) => a.status === 'absent').sort(byWhen), [withStatus]);
  const nextUp = scheduled[0];
  const focus = scheduled.find((a) => a.id === selectedId) ?? nextUp;

  // Ask KAI on this page opens Reschedule (toggle): the absent applicant first, else the selected or next scheduled one.
  const rescheduleTarget = useRef<Applicant | undefined>(undefined);
  rescheduleTarget.current = absent[0] ?? focus;
  const toggleReschedule = useCallback(() => setRescheduleFor((cur) => (cur ? null : rescheduleTarget.current ?? null)), []);
  const launcher = useMemo(
    () => ({
      context: 'About Interview',
      suggestions: ['Brief me on today’s applicants', `Suggest questions for ${nextUp?.name ?? 'the next applicant'}`] as [string, string],
      onOpen: toggleReschedule,
      openLabel: 'Reschedule an interview',
    }),
    [nextUp?.name, toggleReschedule],
  );
  useKaiLauncher(launcher);

  const closeToast = useCallback(() => setToast(null), []);

  /* ── Attendance actions (move between tabs, Toast + Undo) ── */
  const markAbsent = (a: Applicant & { status: InterviewStatus }) => {
    const from = a.status;
    interviewActions.markAbsent(a.id);
    if (selectedId === a.id) setSelectedId(null);
    setToast({
      message: `${a.name} marked absent. Moved to Interview Absent.`,
      undo: () => {
        interviewActions.setStatus(a.id, from);
        setToast({ message: `${a.name} moved back to ${TAB_LABEL[from]}.` });
      },
    });
  };
  const undoAbsent = (a: Applicant) => {
    interviewActions.undoAbsent(a.id);
    const back = store.beforeAbsent[a.id] ?? 'pending';
    setToast({
      message: `${a.name} marked present. Moved to ${TAB_LABEL[back]}.`,
      undo: () => {
        interviewActions.markAbsent(a.id);
        setToast({ message: `${a.name} marked absent again.` });
      },
    });
  };

  /* ── KAI: draft scores for pending evaluations ── */
  const allDrafted = pending.length > 0 && pending.every((a) => store.drafted.includes(a.id));
  // Draft scores opens a KAI chat: KAI reads the panel notes, drafts rubric scores, and waits for your OK
  const startDraft = () => {
    setTab('pending');
    if (allDrafted || drafting) return;
    setDrafting(true);
  };
  const applyDraftScores = () => {
    interviewActions.markDrafted(pending.map((a) => a.id));
    setDrafting(false);
    setToast({ message: `Draft scores added for ${pendingNames}. Nothing is saved until you submit each scoresheet.` });
  };

  /* ── KAI: reschedule email for absent applicant ── */
  const absentFocus = absent[0];
  const draftReschedule = (a: Applicant) => setRescheduleFor(a);

  const dismiss = (key: string, label: string) => {
    interviewActions.dismiss(key);
    setToast({ message: `${label} hidden.`, undo: () => { interviewActions.restore(key); setToast(null); } });
  };

  const setFilter = <K extends keyof Filters>(k: K, v: Filters[K]) => setFilters((f) => ({ ...f, [k]: v }));
  const clearFilters = () => setFilters(NO_FILTERS);

  /* ── Insights per tab ── */
  const showScheduleInsight = pending.length > 0 && !allDrafted && !store.dismissed.includes('schedule-open');
  const showPendingInsight = pending.length > 0 && !store.dismissed.includes('pending-draft');
  const rescheduleKey = absentFocus ? `reschedule-${absentFocus.id}` : '';
  const showAbsentInsight = !!absentFocus && !store.dismissed.includes(rescheduleKey);
  const pendingNames = joinNames(pending.map((a) => a.name));

  const pendingInsight = showPendingInsight && (
    <KaiInsight
      headingLevel={2}
      source={allDrafted ? 'from your panel notes · just now' : 'from interview notes'}
      title={
        allDrafted
          ? `Draft scores are ready for ${pending.length === 1 ? pending[0].name : `${pending.length} applicants`}`
          : pending.length === 2
            ? 'Your notes are ready to score for both applicants'
            : pending.length === 1
              ? `Your notes are ready to score for ${pending[0].name}`
              : `Your notes are ready to score for ${pending.length} applicants`
      }
      actions={
        allDrafted ? (
          <>
            <Button size="sm" variant="secondary" icon="arrow-right" to={`/interview/${pending[0].id}?source=manual`}>
              Review {pending[0].name.split(' ')[0]}’s scores
            </Button>
            <Button size="sm" variant="secondary" onClick={() => dismiss('pending-draft', 'KAI note')}>
              Hide
            </Button>
          </>
        ) : (
          <>
            <Button size="sm" variant="ai" onClick={startDraft}>
              Draft scores
            </Button>
            <Button size="sm" variant="secondary" onClick={() => dismiss('pending-draft', 'KAI suggestion')}>
              Not now
            </Button>
          </>
        )
      }
    >
      <p className="body-sm text-secondary">
        {allDrafted
          ? 'Each scoresheet now shows KAI’s suggested score per criterion. Accept or change them, then choose a recommendation. Nothing is saved until you submit.'
          : `KAI can turn the panel notes for ${pendingNames} into draft rubric scores. You confirm each score before it is saved.`}
      </p>
    </KaiInsight>
  );

  const absentInsight = showAbsentInsight && absentFocus && (
    <KaiInsight
      headingLevel={2}
      source="from your timetable and room bookings"
      title={`Offer ${absentFocus.name} a new slot?`}
      actions={
        savedReschedules.includes(absentFocus.id) ? (
          <>
            <Badge tone="ai">Draft saved</Badge>
            <Button size="sm" variant="secondary" onClick={() => setRescheduleFor(absentFocus)}>
              Edit draft
            </Button>
          </>
        ) : (
          <>
            <Button size="sm" variant="ai" onClick={() => draftReschedule(absentFocus)}>
              Pick a slot and draft email
            </Button>
            <Button size="sm" variant="secondary" onClick={() => dismiss(rescheduleKey, 'Reschedule suggestion')}>
              Dismiss
            </Button>
          </>
        )
      }
    >
      <p className="body-sm text-secondary">
        KAI found {rescheduleSlots.length} slots when you, the panel and an interview room are free, starting{' '}
        {rescheduleSlot.label}. Pick one and KAI drafts the email for you to review.
      </p>
    </KaiInsight>
  );

  const showKaiCol = tab === 'scheduled';

  return (
    <>
      <InterviewHeader />

      {/* KAI prompt bar (Figma 99:12285): always above the tabs, on every tab */}
      <KaiPromptBar
          prompts={[
            { label: 'Brief me on today’s applicants', kind: 'ask' },
            { label: `Suggest questions for ${focus?.name ?? 'the next applicant'}`, kind: 'draft' },
            { label: 'Summarise my notes into a scoresheet', kind: 'ask' },
          ]}
          onAsk={ask}
        />

      {/* Tab component (DESIGN §7 Tab 7:76): underline tabs, counts as "Label · N" */}
      <Tabs
        label="Interview status"
        value={tab}
        onChange={setTab}
        items={TABS.map((x) => ({ id: x.id, label: x.label, count: counts[x.id] }))}
      />

      {tab === 'pending' && pendingInsight}
      {tab === 'absent' && absentInsight}

      <section className={s.card} id="interview-panel" role="tabpanel" aria-label={TAB_LABEL[tab]}>
        <div className={s.filters}>
          <Input
            icon="search"
            aria-label="Search applicants"
            placeholder="Search applicants"
            width={200}
            value={filters.q}
            onChange={(e) => setFilter('q', e.target.value)}
          />
          <SelectField className={s.fitSelect} label="Program" value={filters.program} active={!!filters.program} onChange={(v) => setFilter('program', v)}>
            <option value="">All programs</option>
            {PROGRAMS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </SelectField>
          <SelectField className={s.fitSelect} label="From date" value={filters.from} active={!!filters.from} onChange={(v) => setFilter('from', v)}>
            <option value="">From</option>
            {DATES.map((d) => (
              <option key={d} value={d}>
                From {formatDate(d)}
              </option>
            ))}
          </SelectField>
          <SelectField className={s.fitSelect} label="Location" value={filters.location} active={!!filters.location} onChange={(v) => setFilter('location', v)}>
            <option value="">All locations</option>
            {LOCATIONS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </SelectField>
          <button
            type="button"
            aria-pressed={filters.today}
            className={cx('label-md', s.toggle, filters.today && s.toggleOn)}
            onClick={() => setFilter('today', !filters.today)}
          >
            Today
          </button>
          {filtersActive && (
            <button type="button" className={cx('label-md', s.textButton)} onClick={clearFilters}>
              Clear
            </button>
          )}
        </div>

        {tabList.length === 0 ? (
          <div className={s.emptyBox}>
            <EmptyState icon="search" title="No interviews here" body="Nothing in this tab yet." />
          </div>
        ) : visible.length === 0 ? (
          <div className={s.emptyBox}>
            <EmptyState
              icon="search"
              title="No interviews here"
              body="No applicants match these filters."
              action={
                <Button size="sm" onClick={clearFilters}>
                  Clear filters
                </Button>
              }
            />
          </div>
        ) : (
          <div className={cx(t.wrap, s.tableWrap)}>
            <table className={cx(t.table, s.table)}>
              <thead>
                <tr>
                  <th scope="col">Name · Application no.</th>
                  <th scope="col">Program</th>
                  <th scope="col" aria-sort={sortAsc ? 'ascending' : 'descending'}>
                    <button type="button" className={s.sortButton} onClick={() => setSortAsc((v) => !v)}>
                      Date · Time
                      <span className={cx(s.sortIcon, !sortAsc && s.sortIconDesc)} aria-hidden="true">
                        <Icon name="chevron-down" size={12} />
                      </span>
                      <span className="visually-hidden">{sortAsc ? ', earliest first' : ', latest first'}</span>
                    </button>
                  </th>
                  <th scope="col">Mode · Location</th>
                  <th scope="col">{showKaiCol ? 'KAI' : 'Link'}</th>
                  <th scope="col">Scoresheet</th>
                  <th scope="col">Attendance</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((a) => {
                  const selectable = tab === 'scheduled';
                  const selected = selectable && focus?.id === a.id && selectedId === a.id;
                  const drafted = store.drafted.includes(a.id) && a.status === 'pending';
                  return (
                    <tr
                      key={a.id}
                      className={cx(selectable && t.clickable, selected && t.selected)}
                      onClick={selectable ? () => setSelectedId(a.id) : undefined}
                      aria-selected={selectable ? selected : undefined}
                    >
                      <td>
                        <div className={s.stack}>
                          <span className={s.nameLine}>
                            <span className="label-md text-primary">{a.name}</span>
                            {drafted && <Badge tone="ai">Scores drafted</Badge>}
                          </span>
                          <span className="body-xs text-secondary">{a.appNo}</span>
                        </div>
                      </td>
                      <td className={s.nowrap}>{a.program}</td>
                      <td className={s.nowrap}>
                        <div className={s.stack}>
                          <span className="body-sm text-primary">{formatDate(a.date)}</span>
                          <span className="body-xs text-secondary tabular">{a.time}</span>
                        </div>
                      </td>
                      <td className={s.nowrap}>
                        <div className={s.stack}>
                          <span className="body-sm text-primary">{a.mode}</span>
                          <span className="body-xs text-secondary">
                            {a.location}
                            {showKaiCol && a.mode === 'Virtual' && !a.link && ' · link not provided'}
                          </span>
                        </div>
                      </td>
                      <td className={s.nowrap}>
                        {showKaiCol ? <Badge tone="ai">Brief ready</Badge> : a.link ?? 'Not provided'}
                      </td>
                      <td>
                        <Button size="sm" to={`/interview/${a.id}`} aria-label={`Open scoresheet for ${a.name}`}>
                          Open
                        </Button>
                      </td>
                      <td onClick={(e) => e.stopPropagation()}>
                        {a.status === 'completed' ? (
                          <Badge tone="success">Present</Badge>
                        ) : a.status === 'absent' ? (
                          <Button size="sm" onClick={() => undoAbsent(a)} aria-label={`Undo absent for ${a.name}`}>
                            Undo absent
                          </Button>
                        ) : (
                          <span style={{ display: 'inline-flex', gap: 8 }}>
                            <Button size="sm" onClick={() => markAbsent(a)} aria-label={`Mark ${a.name} absent`}>
                              Mark absent
                            </Button>
                            {a.status === 'scheduled' && (
                              <Button size="sm" onClick={() => setRescheduleFor(a)} aria-label={`Reschedule ${a.name}`}>
                                Reschedule
                              </Button>
                            )}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <p className="body-sm text-secondary" aria-live="polite">
          {visible.length} of {tabList.length} applicants
        </p>
      </section>

      {tab === 'scheduled' && (focus || showScheduleInsight) && (
        <div className={s.detailRow}>
          {focus ? (
            <section className={cx(s.card, s.detailCard)} aria-labelledby="next-interview-title">
              <div className={s.cardHeader}>
                <h2 id="next-interview-title" className="heading-sm text-primary">
                  {focus.id === nextUp?.id ? 'Next interview' : 'Selected interview'}
                </h2>
                <Link to={`/interview/${focus.id}`} className={cx('label-sm', s.link)}>
                  Open scoresheet
                </Link>
              </div>
              <p className="heading-sm text-primary">
                {focus.name} · {focus.date === INTERVIEW_TODAY ? focus.time : `${formatDate(focus.date)}, ${focus.time}`}
              </p>
              <p className="body-xs text-secondary">
                {focus.program} · {focus.location}
              </p>
              <KaiNote source={`from the application file · ${focus.appNo}`}>{focus.brief}</KaiNote>
              <p className="caption-overline text-tertiary">Suggested questions</p>
              <ul className={s.questionList}>
                {focus.questions.map((q) => (
                  <li key={q} className={cx('body-sm text-primary', s.question)}>
                    {q}
                  </li>
                ))}
              </ul>
              <div className={s.actions}>
                <Button
                  size="sm"
                  variant="ai"
                  onClick={() => navigate(`/interview/${focus.id}?source=manual`, { state: { dictate: true } })}
                >
                  Record notes
                </Button>
                <Button size="sm" onClick={() => markAbsent(focus)}>
                  Mark absent
                </Button>
              </div>
            </section>
          ) : (
            <div className={s.detailCard} />
          )}
          {showScheduleInsight ? (
            <KaiInsight
              headingLevel={2}
              className={s.detailCard}
              source="from interview notes"
              title={`${pending.length} evaluation${pending.length === 1 ? ' is' : 's are'} still open`}
              action={{ label: 'Draft scores', onClick: startDraft }}
              secondaryAction={{ label: 'Later', onClick: () => dismiss('schedule-open', 'KAI note') }}
            >
              <p className="body-sm text-secondary">
                Scoresheets for {pending.length} completed interview{pending.length === 1 ? ' has' : 's have'} notes but no scores. KAI can
                turn your notes into a draft score for you to confirm.
              </p>
            </KaiInsight>
          ) : (
            <div className={s.detailCard} />
          )}
        </div>
      )}

      <KaiTaskPanel
        open={drafting}
        onClose={() => setDrafting(false)}
        title="Draft interview scores"
        context="Interviews · uses your panel notes and the interview rubric"
        command={`Draft scores for ${pendingNames}.`}
        steps={[
          { text: `Read the panel notes for ${pendingNames}` },
          { text: 'Matched each note to a rubric criterion' },
          { text: 'Suggested a score and a one-line reason per criterion' },
          { text: 'The recommendation is left for you to choose', warn: true },
        ]}
        resultTitle={`Draft scores · ${pending.length} ${pending.length === 1 ? 'applicant' : 'applicants'}`}
        rows={pending.map((a) => ({ label: a.name, value: `${a.program} · draft score per criterion, from your notes` }))}
        confirmLabel="Add draft scores to the scoresheets"
        onConfirm={applyDraftScores}
        footnote="Each scoresheet shows KAI’s suggested score per criterion. You accept or change them; nothing is saved until you submit."
      />
      <RescheduleSheet
        applicant={rescheduleFor}
        missed={rescheduleFor?.status === 'absent' || (!!rescheduleFor && withStatus.find((x) => x.id === rescheduleFor.id)?.status === 'absent')}
        formatDate={formatDate}
        onClose={() => setRescheduleFor(null)}
        onSave={(ap, slot) => {
          setSavedReschedules((l) => [...new Set([...l, ap.id])]);
          setToast({ message: `Reschedule email for ${ap.name} (${slot.split(' · ')[0]}) saved as a local draft. Nothing was sent.` });
          setRescheduleFor(null);
        }}
      />

      {toast && (
        <Toast
          message={toast.message}
          action={toast.undo ? { label: 'Undo', onClick: toast.undo } : undefined}
          onClose={closeToast}
        />
      )}
    </>
  );
}
