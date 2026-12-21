import type { IconName } from '@/components/Icon';
import { KaiTaskButton } from '@/screens/shared/kaiTask/KaiTaskButton';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { Badge, type BadgeTone } from '@/components/primitives';
import { sourceList, useBriefState, visibleItems } from '@/layout/topbar/briefStore';
import { Card, KaiInsight, KaiNote } from '@/components/composites';
import { BriefHero, HeroAside, HeroLink } from '@/components/kai/BriefHero';
import { Toast } from '@/components/controls';
import { useKai, useKaiLauncher } from '@/layout/KaiContext';
import { facultyToday } from './today/facultyToday';
import { Today } from '@/screens/shared/today/Today';
import { GlobalSearch, todayAskHandler } from '@/screens/shared/today/search';
import { useFacultyWatches } from '@/layout/askKai/facultyWatch';
import { useRiskRows } from '@/store/atRisk';
import { usePlacement } from '@/data/shared/placement';
import { useAttendanceState } from '@/screens/faculty/attendance/attendanceStore';
import { usePortal } from '@/layout/PortalContext';
import { checklist, countdown, homeHeader, meetKaiPrompts, phaseInsight, statusWorkbench, type DraftKind } from '@/data/home.sample';
import { BorderlineDialog, DraftDialog } from './HomeDrafts';
import { HeadWithMeta, RecapDialog, TodayCard, cx, type HomeToast } from './HomeParts';
import { DateControl, ScopeLabel, ViewingBanner } from './HomeDate';
import { academicWeek, countdownFor, useHomeDate } from './dateScope';
import { usePublishBrief } from './homeBrief';
import { HOME_TODAY } from '@/data/homeDate.sample';
import { TeachingTermStrip } from './HomeTeaching';
import { HomeSwitch, KaiHome } from '@/screens/shared/kaiHome/KaiHome';
import { FacultyFirstRun } from './FacultyFirstRun';
import { facultyHome } from '@/screens/shared/kaiHome/kaiHomeData';
import { useJourney } from '@/data/shared/retentionJourney';
import { usePublishedTimetable } from '@/data/shared/publishedTimetable';
import { useAssignments } from '@/screens/admin/assign/assignStore';
import { PortalWork } from '@/screens/shared/journey/PortalWork';
import { FacultyAlerts } from './FacultyAlerts';
import s from './Home.module.css';

export type { HomeToast } from './HomeParts';

type ClosingPhase = 'setup' | 'closure';

/** Home state that survives leaving Home and coming back (kept in memory for this visit, like the prototype's local state). */
const memory = new Map<string, unknown>();
function useHomeState<T>(key: string, init: () => T) {
  const [value, setValue] = useState<T>(() => (memory.has(key) ? (memory.get(key) as T) : init()));
  const current = useRef(value);
  current.current = value;
  // Writes to memory right away: a click that also navigates away unmounts Home before effects run.
  const set = useCallback(
    (next: T | ((prev: T) => T)) => {
      const v = typeof next === 'function' ? (next as (prev: T) => T)(current.current) : next;
      current.current = v;
      memory.set(key, v);
      setValue(v);
    },
    [key],
  );
  return [value, set] as const;
}

const initialChecks = (p: ClosingPhase) => Object.fromEntries(checklist[p].items.map((i) => [i.id, i.done]));

/**
 * F01 Home. Shared header (overline, greeting, subtitle, summary strip) above the dashboard.
 * Phase (setup | teaching | closure) comes from the profile menu / `?phase=`.
 * Figma: Teaching 85:6021 / 85:6568 · Setup 90:6686 / 90:7110 · Closure 90:7419 / 90:7831.
 * The morning brief lives in the top bar (pill + dropdown, login pop-up, Tune: F01g–F01i); Home publishes it for the selected date.
 */
function HomeOverview() {
  const { phase } = usePortal();
  const header = homeHeader[phase];
  const { date, isToday, setDate } = useHomeDate();
  const overline = phase === 'teaching' ? `Week ${academicWeek(date)} · Teaching in progress` : header.overline;
  const prompts = meetKaiPrompts[phase].prompts;
  const launcher = useMemo(() => ({ context: 'Home', suggestions: [prompts[0], prompts[1]] as [string, string] }), [prompts]);
  useKaiLauncher(launcher);

  /* ── Morning brief: shown in the top bar while Home is open (pill, dropdown, once-per-session pop-up) ── */
  usePublishBrief(phase, date);
  const { settings: briefSettings } = useBriefState();
  const { openPanel } = useKai();
  const watches = useFacultyWatches();
  const [searchOpen, setSearchOpen] = useState(false);
  // Today re-reads the shared stores when anything moves (mentees, placements, leave decisions)
  useRiskRows();
  usePlacement();
  useAttendanceState();

  /* ── Toast ── */
  const [toast, setToast] = useState<HomeToast>(null);
  const closeToast = useCallback(() => setToast(null), []);

  /* ── Checklists (Setup, Closure), KAI drafts ── */
  const [checks, setChecks] = useHomeState<Record<ClosingPhase, Record<string, boolean>>>('checks', () => ({ setup: initialChecks('setup'), closure: initialChecks('closure') }));
  const [drafted, setDrafted] = useHomeState<Set<DraftKind>>('drafted', () => new Set());
  const [draft, setDraft] = useState<{ kind: DraftKind; instant: boolean } | null>(null);
  const openDraft = (kind: DraftKind) => setDraft({ kind, instant: drafted.has(kind) });

  const onDraftDone = (kind: DraftKind, how: 'review' | 'save') => {
    setDraft(null);
    setDrafted((cur) => new Set(cur).add(kind));
    if (how === 'save') setToast({ message: 'Draft saved locally · nothing shared with students', tone: 'success' });
  };

  const toggleCheck = (p: ClosingPhase, id: string, title: string) => {
    const was = checks[p][id];
    setChecks((cur) => ({ ...cur, [p]: { ...cur[p], [id]: !was } }));
    setToast({
      message: was ? `“${title}” marked not done` : `“${title}” marked done · saved locally`,
      tone: was ? 'neutral' : 'success',
      undo: () => setChecks((cur) => ({ ...cur, [p]: { ...cur[p], [id]: was } })),
    });
  };

  /* ── Insights ── */
  const [, setRecapInsight] = useHomeState<'open' | 'hidden' | 'saved'>('recap', () => 'open');
  const [recapOpen, setRecapOpen] = useState(false);
  const closeRecap = useCallback(() => setRecapOpen(false), []);
  const [phaseInsightState, setPhaseInsightState] = useHomeState<Record<ClosingPhase, 'open' | 'hidden' | 'saved'>>('insights', () => ({ setup: 'open', closure: 'open' }));
  const [borderlineOpen, setBorderlineOpen] = useState(false);

  // Today command centre (Rubina's VC prototype adapted to faculty): the old header, date control, brief hero, term
  // strip, closing checklists and every dashboard card are kept inside it (header actions, notices, catalog reports)
  const config = facultyToday(
    { phase, date, settings: briefSettings, watches, firstName: 'Mallika', dateLine: `${date.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })} · ${overline}` },
    {
      headerExtra: (
        <>
          <DateControl value={date} onChange={setDate} />
          <KaiTaskButton task="plan-day" />
          <Button icon="search" onClick={() => setSearchOpen(true)} aria-label="Search (students, courses, reports)">
            Search
          </Button>
          <Button icon="settings" to="/brief/tune">
            Tune my brief
          </Button>
        </>
      ),
      notices: (
        <>
          {!isToday && <ViewingBanner date={date} onToday={() => setDate(HOME_TODAY)} />}
          <FacultyBriefHero />
          <TeachingTermStrip />
          {phase !== 'teaching' && <FacultyBrief />}
          {phase !== 'teaching' && (
            <ClosingMain
              phase={phase}
              date={date}
              checks={checks[phase]}
              drafted={drafted}
              onToggle={(id, title) => toggleCheck(phase, id, title)}
              onDraft={openDraft}
              insight={phaseInsightState[phase]}
              onInsightAction={() => (phase === 'setup' ? openDraft('week1') : setBorderlineOpen(true))}
              onInsightLater={() => {
                setPhaseInsightState((cur) => ({ ...cur, [phase]: 'hidden' }));
                setToast({ message: 'Insight hidden for today', undo: () => setPhaseInsightState((cur) => ({ ...cur, [phase]: 'open' })) });
              }}
            />
          )}
        </>
      ),
    },
  );

  return (
    <div className={s.todayWrap}>
      <Today config={config} />
      <GlobalSearch open={searchOpen} onClose={() => setSearchOpen(false)} items={config.search} suggestions={config.askSuggestions} onAsk={(q) => (todayAskHandler() ?? openPanel)(q)} />
      <RecapDialog
        open={recapOpen}
        onClose={closeRecap}
        onSave={() => {
          setRecapOpen(false);
          setRecapInsight('saved');
          setToast({ message: 'Recap saved as a draft · nothing shared with students', tone: 'success', undo: () => setRecapInsight('open') });
        }}
      />
      <DraftDialog kind={draft?.kind ?? null} instant={draft?.instant ?? false} onClose={() => setDraft(null)} onDone={onDraftDone} />
      <BorderlineDialog
        open={borderlineOpen}
        onClose={() => setBorderlineOpen(false)}
        onSave={() => {
          setBorderlineOpen(false);
          setPhaseInsightState((cur) => ({ ...cur, closure: 'saved' }));
          setToast({ message: 'Summary saved to moderation notes · saved locally', tone: 'success', undo: () => setPhaseInsightState((cur) => ({ ...cur, closure: 'open' })) });
        }}
      />

      {toast && <Toast message={toast.message} tone={toast.tone} onClose={closeToast} action={toast.undo ? { label: 'Undo', onClick: () => (toast.undo?.(), setToast(null)) } : undefined} />}
    </div>
  );
}

/* ═════════════════════════ Setup (90:6686) and Closure (90:7419) · first tab ═════════════════════════ */

function ClosingMain({
  phase,
  date,
  checks,
  drafted,
  onToggle,
  onDraft,
  insight,
  onInsightAction,
  onInsightLater,
}: {
  phase: ClosingPhase;
  date: Date;
  checks: Record<string, boolean>;
  drafted: Set<DraftKind>;
  onToggle: (id: string, title: string) => void;
  onDraft: (kind: DraftKind) => void;
  insight: 'open' | 'hidden' | 'saved';
  onInsightAction: () => void;
  onInsightLater: () => void;
}) {
  const list = checklist[phase];
  const doneCount = list.items.filter((i) => checks[i.id]).length;
  const firstOpen = list.items.find((i) => !checks[i.id]);
  const cd = countdown[phase];
  const rel = countdownFor(phase, date);
  const ins = phaseInsight[phase];
  const insightDone = phase === 'setup' ? drafted.has('week1') : insight === 'saved';

  return (
    <>
      <TodayCard phase={phase} date={date} />
      <div className={s.columns}>
        <div className={s.left}>
          <Card className={s.card} aria-labelledby="checklist-title">
            <HeadWithMeta
              id="checklist-title"
              title={list.title}
              meta={
                <span aria-live="polite">
                  {doneCount}/{list.items.length} complete
                </span>
              }
              link={list.link}
              scope="live"
            />
            <ul className={cx(s.rows, s.rowsRuled)}>
              {list.items.map((item) => {
                const done = checks[item.id];
                const hasDraft = item.draft && drafted.has(item.draft.kind);
                return (
                  <li key={item.id} className={cx(s.checkRow, done && s.checkDone)}>
                    <Checkbox aria-label={`${item.title}: mark ${done ? 'not done' : 'done'}`} checked={done} onChange={() => onToggle(item.id, item.title)} />
                    <span className={s.checkText}>
                      <Link to={item.to} className={cx('label-md text-primary', s.plainLink, s.checkTitle)}>
                        {item.title}
                      </Link>
                      {!done && item.meta && <span className="body-xs text-secondary">{item.meta}</span>}
                    </span>
                    {!done && item.draft && (
                      <span className={s.checkActions}>
                        {hasDraft ? (
                          <>
                            <Badge tone="ai">Draft ready</Badge>
                            <Button size="sm" onClick={() => onDraft(item.draft!.kind)}>
                              Open draft
                            </Button>
                          </>
                        ) : (
                          <Button size="sm" variant="ai" onClick={() => onDraft(item.draft!.kind)}>
                            {item.draft.label}
                          </Button>
                        )}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </Card>

          <Card className={s.card} aria-labelledby="workbench-title">
            <HeadWithMeta id="workbench-title" title="Course Workbench" meta="3 courses" scope="live" link={{ label: 'Open courses →', to: '/courses' }} />
            <ul className={cx(s.rows, s.rowsRuled)}>
              {statusWorkbench[phase].map((c) => (
                <li key={c.id} className={s.statusRow}>
                  <div className={s.statusBody}>
                    <div className={s.cardTitleRow}>
                      <Link to={`/courses/${c.id}`} className={cx('label-md text-primary', s.plainLink)}>
                        {c.title}
                      </Link>
                      <span className="body-xs text-secondary">{c.onTrack}</span>
                    </div>
                    <p className="body-xs text-secondary">{c.meta}</p>
                    <div className={s.badges}>
                      {c.badges.map((b) => (
                        <Badge key={b.label} tone={b.tone}>
                          {b.label}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <Button size="sm" icon="arrow-right" to={c.action.to}>
                    {c.action.label}
                  </Button>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <div className={cx(s.right, s.rightNarrow)}>
          <section className={s.countdown} aria-labelledby="countdown-title">
            <div className={s.overlineRow}>
              <p id="countdown-title" className="caption-overline text-brand">
                {cd.overline}
              </p>
              <ScopeLabel scope="day" />
            </div>
            <div className={s.countdownMain}>
              <span className="display-lg text-primary tabular">{Math.abs(rel.days)}</span>
              <span className={s.countdownText}>
                <span className="body-sm text-primary">{countdownText(rel.days, cd.label)}</span>
                <span className="body-xs text-secondary">{rel.window}</span>
              </span>
            </div>
            {firstOpen ? (
              <Button variant="primary" icon="arrow-right" to={firstOpen.to} className={s.fullWidth} aria-label={`${cd.action}: next, ${firstOpen.title}`}>
                {cd.action}
              </Button>
            ) : (
              <>
                <Button variant="primary" icon="check" disabled className={s.fullWidth}>
                  {cd.action}
                </Button>
                <p className={cx('body-xs text-secondary', s.disabledReason)}>All {list.items.length} checklist items are done.</p>
              </>
            )}
          </section>

          {insight === 'open' && !insightDone && (
            <KaiInsight
              headingLevel={2}
              title={ins.title}
              body={ins.body}
              source={ins.source}
              action={{ label: phase === 'setup' ? ins.action : ins.action, onClick: onInsightAction }}
              onDismiss={onInsightLater}
              dismissLabel="Later"
            />
          )}
          {insightDone &&
            (phase === 'setup' ? (
              <KaiNote action={{ label: 'Review drafts', to: '/courses/psy-512/sessions/1/prepare/review' }} source="Drafted by KAI from the PSY-512 outline">
                Week 1 drafts for Environmental Psychology are ready · nothing published yet
              </KaiNote>
            ) : (
              <KaiNote action={{ label: 'Open roster', to: '/students/psy-301' }} source="Grouped by KAI from attendance, submissions and marks">
                Borderline summary saved to moderation notes · decide each case before the meeting
              </KaiNote>
            ))}
        </div>
      </div>
    </>
  );
}

/** "days to IA-1 grading lock" with 3 → "days to IA-1 grading lock", 1 → "day to …", 0 → "… is today", -2 → "days since …" */
function countdownText(days: number, label: string) {
  const what = label.replace(/^days? to /, '');
  if (days === 0) return `${what[0].toUpperCase()}${what.slice(1)} is today`;
  if (days > 0) return `${days === 1 ? 'day' : 'days'} to ${what}`;
  return `${days === -1 ? 'day' : 'days'} since ${what}`;
}

const BRIEF_TAG: Record<string, { label: string; tone: BadgeTone }> = {
  grading: { label: 'Waiting on you', tone: 'warning' },
  risk: { label: 'Student at risk', tone: 'danger' },
  attendance: { label: 'Attendance', tone: 'success' },
  exams: { label: 'Exam duty', tone: 'info' },
  thesis: { label: 'Thesis', tone: 'info' },
  campus: { label: 'Today', tone: 'neutral' },
};

/**
 * Things to do (SaaS redesign, Direction C): the morning brief as a list instead of a banner.
 * Reads the brief Home publishes for the selected date; each row says why it needs you and has one action.
 */
function FacultyBrief() {
  const { content, settings } = useBriefState();
  const { phase } = usePortal();
  if (!content) return null;
  const items = content.kind === 'future' ? [] : visibleItems(content, settings);
  const shown = phase === 'teaching' ? items : items.slice(0, 4);
  const from = `KAI · from ${sourceList(items) || 'your timetable'} · updated ${content.updated}`;
  const sub = content.kind === 'past' ? `Your brief for ${content.longDate} · ${from}` : content.firstClass ? `First class at ${content.firstClass} · ${from}` : from;
  const empty = content.kind === 'future' ? `Your brief for ${content.longDate} is written that morning.` : (content.note ?? 'Nothing needs you today.');
  return (
    <Card className={s.card} aria-labelledby="todo-title">
      <HeadWithMeta
        id="todo-title"
        title={<>Things to do{items.length > 0 && <span className={cx('label-sm tabular', s.todoCount)}>{items.length}</span>}</>}
        meta={sub}
        link={{ label: 'View all', to: '/students/activity' }}
      />
      {shown.length ? (
        <ul className={cx(s.rows, s.rowsRuled)}>
          {shown.map((i) => {
            const tag = BRIEF_TAG[i.area ?? 'campus'];
            return (
              <li key={i.id} className={s.todoRow}>
                <Link to={i.action.to} className={s.todoText}>
                  <span className="label-md text-primary">{i.title}</span>
                  <span className="body-xs text-secondary">{i.meta}</span>
                </Link>
                <Badge tone={tag.tone}>{tag.label}</Badge>
                <Button size="sm" to={i.action.to}>
                  {i.action.label}
                </Button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className={cx('body-sm text-secondary', s.todoEmpty)}>{empty}</p>
      )}
    </Card>
  );
}

/**
 * Morning brief banner (same BriefHero as the student Home): a one-line headline, the top three items and up to two actions.
 * Reads the brief Home publishes for the selected date; hidden for future dates, which have no brief yet.
 */
/** Icon for a brief task, from where its action leads. */
function taskIcon(to: string): IconName {
  if (to.includes('attendance')) return 'attendance';
  if (/evaluat|grade|assess|mark/.test(to)) return 'check';
  if (to.includes('students')) return 'users';
  if (/timetable|session|plan/.test(to)) return 'calendar';
  if (/resource|create/.test(to)) return 'file';
  return 'task';
}

function FacultyBriefHero() {
  const { content, settings } = useBriefState();
  if (!content || content.kind === 'future') return null;
  const items = visibleItems(content, settings);
  if (!items.length) return null;
  const count = `${items.length} thing${items.length === 1 ? '' : 's'}`;
  const text = content.kind === 'past' ? `${count} on ${content.longDate}` : `${count} today${content.firstClass ? `, first class at ${content.firstClass}` : ''}`;
  return (
    <BriefHero
      label={content.kind === 'past' ? 'Your brief that morning' : 'Your morning brief'}
      text={text}
      source={`KAI · from ${sourceList(items) || 'your timetable'} · updated ${content.updated}`}
      tasks={items.slice(0, 3).map((i) => ({ title: i.title, icon: taskIcon(i.action.to), action: content.kind === 'today' ? { label: i.action.label, to: i.action.to } : undefined }))}
      aside={
        <HeroAside kind="links">
          <HeroLink icon="attendance" label="Attendance" to="/attendance" />
          <HeroLink icon="users" label="My Students" to="/students" />
          <HeroLink icon="calendar" label="Timetable" to="/timetable" />
        </HeroAside>
      }
    />
  );
}

/** F01 Home: KAI home (personalised, assistant-first) by default, with Today (the command centre holding the old dashboard) as the second tab. */
export function Home() {
  const { phase, account } = usePortal();
  // Cards from other portals (HOD's mentoring cohort, the published timetable) refresh the brief when they change
  const journey = useJourney();
  const published = usePublishedTimetable();
  const work = useAssignments();
  const model = useMemo(() => facultyHome(phase), [phase, journey, published, work]);
  // First login: nothing is set up yet, so Home is the setup steps (Rubina, 17 Dec: stages start from an empty state)
  if (account === 'new') return <FacultyFirstRun />;
  // Work sent to her (HOD, Dean, offices) and KAI's alerts sit above For you today
  const extra = (
    <>
      <PortalWork who="faculty" />
      <FacultyAlerts />
    </>
  );
  // Second tab: the Today command centre (was "Explore"); KAI home stays the landing tab
  return <HomeSwitch kai={<KaiHome model={model} work={extra} />} overview={<HomeOverview />} overviewLabel="Today" />;
}
