import { KaiTaskButton } from '@/screens/shared/kaiTask/KaiTaskButton';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Avatar, Badge, type BadgeTone } from '@/components/primitives';
import { Card, KaiInsight, KaiNote, StatStrip } from '@/components/composites';
import { KaiBuilder } from '@/components/kai/KaiBuilder';
import { EmptyState, Input, KaiPromptBar, PageHeader, SelectField, Toast } from '@/components/controls';
import t from '@/components/table.module.css';
import { useKai, useKaiLauncher } from '@/layout/KaiContext';
import {
  meetingNotes,
  meetingNudge,
  milestones,
  reviews,
  scholars,
  stages,
  type Scholar,
  type Stage,
  type ThesisReview,
} from '@/data/thesis.sample';
import { setSent, useThesisState } from './thesisStore';
import type { PreReadSentState } from './ThesisPreRead';
import s from './Thesis.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

type ToastState = { message: string; tone?: 'success' | 'neutral'; undo?: () => void } | null;
type NudgeState = 'idle' | 'working' | 'suggested' | 'booked' | 'dismissed';

const PROMPTS = [
  { label: 'Summarise Priya’s chapter 3', kind: 'ask' as const },
  { label: 'Which scholars have a milestone this month?', kind: 'ask' as const },
  { label: 'Draft feedback on the methods section', kind: 'draft' as const },
];

/** F09 Thesis Management (Figma 88:5959). Review queue, scholars, milestones, meeting notes, and a KAI chapter pre-read. */
export function Thesis() {
  const { ask } = useKai();
  useKaiLauncher({
    context: 'About Thesis Management',
    suggestions: ['Summarise Priya’s chapter 3', 'Which scholars have a milestone this month?'],
  });

  const navigate = useNavigate();
  const location = useLocation();
  /** Reviews whose kept comments were sent to the scholar (shared with the pre-read route) */
  const { sent } = useThesisState();
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());
  const [showSent, setShowSent] = useState(false);
  const [nudge, setNudge] = useState<NudgeState>('idle');
  const [slotIndex, setSlotIndex] = useState(0);
  const [toast, setToast] = useState<ToastState>(null);
  const closeToast = useCallback(() => setToast(null), []);

  const queue = reviews.filter((r) => !sent.has(r.id));
  const listed = showSent ? reviews : queue;
  const insightReview = queue.find((r) => !dismissed.has(r.id));
  const overdue = queue.filter((r) => r.overdue).length;
  const openPreRead = (r: ThesisReview) => navigate(`/thesis/${r.scholarId}/pre-read`);

  const statusFor = (sc: Scholar): { label: string; tone: BadgeTone } => {
    if (reviews.some((r) => r.scholarId === sc.id && sent.has(r.id))) return { label: 'Feedback sent', tone: 'success' };
    if (sc.id === meetingNudge.scholarId && nudge === 'booked') return { label: `Meeting ${meetingNudge.slots[slotIndex].split(' · ')[0].slice(4)}`, tone: 'info' };
    return sc.status;
  };

  /** Coming back from the pre-read after "Send feedback": show the sent toast with Undo, once. */
  useEffect(() => {
    const st = location.state as PreReadSentState | null;
    if (!st?.sentReviewId) return;
    const r = reviews.find((x) => x.id === st.sentReviewId);
    navigate(location.pathname, { replace: true, state: null });
    if (!r) return;
    setToast({
      tone: 'success',
      message: `${st.count} ${st.count === 1 ? 'comment' : 'comments'} sent to ${r.name} on ${r.short.toLowerCase()}`,
      undo: () => {
        setSent(r.id, false);
        setToast(null);
      },
    });
  }, [location.state, location.pathname, navigate]);

  const dismissInsight = (r: ThesisReview) => {
    setDismissed((cur) => new Set(cur).add(r.id));
    setToast({
      message: `Pre-read for ${r.name} hidden. It stays in the review queue.`,
      undo: () => {
        setDismissed((cur) => {
          const n = new Set(cur);
          n.delete(r.id);
          return n;
        });
        setToast(null);
      },
    });
  };

  return (
    <>
      <PageHeader title="Thesis Management" subtitle="Scholars you supervise"
        actions={<KaiTaskButton task="reviews" />}
      />

      <KaiPromptBar prompts={PROMPTS} onAsk={ask} topic="Thesis Management" />

      <StatStrip
        variant="compact"
        metaInline
        label="Thesis summary"
        stats={[
          { label: 'Scholars', value: scholars.length, meta: "you supervise" },
          { label: 'To review', value: queue.length, meta: queue.length === 1 ? 'chapter' : 'chapters' },
          { label: 'Overdue', value: overdue, meta: overdue === 1 ? 'review' : 'reviews', tone: overdue ? 'danger' : undefined },
          { label: 'Next milestone', value: milestones[0].date, meta: milestones[0].scholar },
        ]}
      />

      <div className={s.columns}>
        <div className={s.col}>
          {/* Review queue */}
          <Card className={s.flush} aria-labelledby="queue-title">
            <div className={s.cardHead}>
              <h2 id="queue-title" className="heading-sm text-primary">
                Review queue
              </h2>
              <button type="button" className={cx('label-sm', s.textButton)} onClick={() => setShowSent((v) => !v)} aria-pressed={showSent}>
                {showSent ? 'Waiting only' : 'View all'}
              </button>
            </div>
            {listed.length === 0 ? (
              <div className={s.queueEmpty}>
                <EmptyState
                  title="No chapters waiting"
                  body="Every submitted chapter has your feedback. New submissions show up here."
                  action={
                    <Button size="sm" onClick={() => setShowSent(true)}>
                      Show sent reviews
                    </Button>
                  }
                />
              </div>
            ) : (
              <ul className={s.list} aria-label="Chapters waiting for your review">
                {listed.map((r) => {
                  const done = sent.has(r.id);
                  return (
                    <li key={r.id} className={s.queueRow}>
                      <Avatar initials={r.initials} size="md" />
                      <div className={s.rowText}>
                        <p className="label-md text-primary">{r.name}</p>
                        <p className="body-xs text-secondary">{r.meta}</p>
                        <p className="body-xs text-tertiary">{r.submitted}</p>
                      </div>
                      {done ? (
                        <Badge tone="success">Feedback sent</Badge>
                      ) : (
                        <>
                          <Badge tone="ai">Pre-read ready</Badge>
                          <Badge tone={r.due.tone}>{r.due.label}</Badge>
                        </>
                      )}
                      <Button
                        size="sm"
                        width={132}
                        variant={r.overdue && !done ? 'primary' : 'secondary'}
                        onClick={() => openPreRead(r)}
                      >
                        {done ? 'View feedback' : r.openLabel}
                      </Button>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          <ScholarsCard statusFor={statusFor} />
        </div>

        <div className={s.col}>
          {insightReview && (
            <KaiInsight
              headingLevel={2}
              source={insightReview.insight.source}
              title={insightReview.insight.title}
              body={insightReview.insight.body}
              action={{ label: 'Open drafted comments', kind: 'plain', onClick: () => openPreRead(insightReview) }}
              onDismiss={() => dismissInsight(insightReview)}
            />
          )}

          <Card className={s.flush} aria-labelledby="ms-title">
            <div className={s.cardHead}>
              <h2 id="ms-title" className="heading-sm text-primary">
                Upcoming milestones
              </h2>
              <Link to="/timetable/month" className={cx('label-sm', s.textButton)}>
                Calendar
              </Link>
            </div>
            <ul className={s.list}>
              {milestones.map((m) => (
                <li key={m.id} className={s.msRow}>
                  <span className={cx('label-sm text-primary tabular', s.dateTile)}>{m.date}</span>
                  <div className={s.rowText}>
                    <p className="label-md text-primary">{m.scholar}</p>
                    <p className="body-xs text-secondary">{m.title}</p>
                  </div>
                </li>
              ))}
            </ul>
          </Card>

          <MeetingNotesCard
            nudge={nudge}
            setNudge={setNudge}
            slotIndex={slotIndex}
            setSlotIndex={setSlotIndex}
            onBooked={(slot) =>
              setToast({
                tone: 'success',
                message: `Meeting with ${meetingNudge.name} added to your timetable for ${slot.split(' · ')[0]}`,
                undo: () => {
                  setNudge('suggested');
                  setToast(null);
                },
              })
            }
          />
        </div>
      </div>

      {toast && (
        <Toast
          message={toast.message}
          tone={toast.tone}
          action={toast.undo ? { label: 'Undo', onClick: toast.undo } : undefined}
          onClose={closeToast}
        />
      )}
    </>
  );
}


/* ── Scholars table: search, stage filter, sortable columns ── */
type SortKey = 'name' | 'stage' | 'progress' | 'meeting';
type StageFilter = 'all' | Stage;

function ScholarsCard({ statusFor }: { statusFor: (sc: Scholar) => { label: string; tone: BadgeTone } }) {
  const [q, setQ] = useState('');
  const [stage, setStage] = useState<StageFilter>('all');
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 } | null>(null);

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const filtered = scholars.filter(
      (sc) => (stage === 'all' || sc.stage === stage) && (!needle || `${sc.name} ${sc.topic}`.toLowerCase().includes(needle)),
    );
    if (!sort) return filtered;
    const val = (sc: Scholar) =>
      sort.key === 'name' ? sc.name : sort.key === 'stage' ? stages.indexOf(sc.stage) : sort.key === 'progress' ? sc.progress : sc.lastMeetingDay;
    return [...filtered].sort((a, b) => {
      const x = val(a);
      const y = val(b);
      return (typeof x === 'string' ? x.localeCompare(y as string) : x - (y as number)) * sort.dir;
    });
  }, [q, stage, sort]);

  const toggle = (key: SortKey) => setSort((cur) => (cur?.key === key ? { key, dir: cur.dir === 1 ? -1 : 1 } : { key, dir: 1 }));
  const ariaSort = (key: SortKey) => (sort?.key === key ? (sort.dir === 1 ? 'ascending' : 'descending') : undefined);
  const head = (key: SortKey, label: string) => (
    <button type="button" className={cx(s.sortBtn, sort?.key === key && s.sortActive)} onClick={() => toggle(key)}>
      {label}
      <span className={s.sortIcon} aria-hidden="true">
        <Icon name={sort?.key === key && sort.dir === -1 ? 'chevron-up' : 'chevron-down'} size={12} />
      </span>
    </button>
  );
  const filtered = q.trim() !== '' || stage !== 'all';

  return (
    <Card className={s.scholarsCard} aria-labelledby="scholars-title">
      <div className={s.scholarsHead}>
        <div className={s.scholarsTitle}>
          <h2 id="scholars-title" className="heading-sm text-primary">
            Scholars
          </h2>
          <p className="body-xs text-secondary">
            {filtered ? `${rows.length} of ${scholars.length} scholars` : `${scholars.length} scholars`} · PhD Psychology
          </p>
        </div>
        <Input icon="search" aria-label="Search scholars" placeholder="Search scholars" value={q} onChange={(e) => setQ(e.target.value)} width={220} />
        <SelectField<StageFilter>
          label="Stage"
          value={stage}
          onChange={setStage}
          active={stage !== 'all'}
          options={[{ value: 'all', label: 'All stages' }, ...stages.map((st) => ({ value: st, label: st }))]}
        />
      </div>
      {rows.length === 0 ? (
        <div className={s.tableEmpty}>
          <EmptyState
            icon="search"
            title="No scholars match"
            body="Try another name or stage."
            action={
              <Button
                size="sm"
                onClick={() => {
                  setQ('');
                  setStage('all');
                }}
              >
                Clear filters
              </Button>
            }
          />
        </div>
      ) : (
        <table className={cx(t.table, s.table)}>
          <thead>
            <tr>
              <th scope="col" aria-sort={ariaSort('name')}>
                {head('name', 'Scholar · topic')}
              </th>
              <th scope="col" className={s.colStage} aria-sort={ariaSort('stage')}>
                {head('stage', 'Stage')}
              </th>
              <th scope="col" className={s.colProgress} aria-sort={ariaSort('progress')}>
                {head('progress', 'Progress')}
              </th>
              <th scope="col" className={s.colMeeting} aria-sort={ariaSort('meeting')}>
                {head('meeting', 'Last meeting')}
              </th>
              <th scope="col" className={s.colStatus}>
                Status
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((sc) => {
              const status = statusFor(sc);
              return (
                <tr key={sc.id}>
                  <th scope="row">
                    <span className={s.scholarCell}>
                      <span className="label-md text-primary">{sc.name}</span>
                      <span className="body-xs text-secondary">{sc.topic}</span>
                    </span>
                  </th>
                  <td>{sc.stage}</td>
                  <td>
                    <span className={s.prog}>
                      <span className="label-sm text-primary tabular">{sc.progress}%</span>
                      <span
                        className={s.progTrack}
                        role="progressbar"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={sc.progress}
                        aria-label={`${sc.name} thesis progress`}
                      >
                        <span className={cx(s.progValue, sc.progress >= 80 && s.progDone)} style={{ width: `${sc.progress}%`, display: 'block' }} />
                      </span>
                    </span>
                  </td>
                  <td className="tabular">{sc.lastMeeting}</td>
                  <td>
                    <Badge tone={status.tone}>{status.label}</Badge>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </Card>
  );
}

/* ── Recent meeting notes + KAI meeting nudge ── */
function MeetingNotesCard({
  nudge,
  setNudge,
  slotIndex,
  setSlotIndex,
  onBooked,
}: {
  nudge: NudgeState;
  setNudge: (n: NudgeState) => void;
  slotIndex: number;
  setSlotIndex: (fn: (i: number) => number) => void;
  onBooked: (slot: string) => void;
}) {
  const [showAll, setShowAll] = useState(false);
  const notes = showAll ? meetingNotes : meetingNotes.slice(0, 1);
  const slot = meetingNudge.slots[slotIndex];


  return (
    <Card className={s.notesCard} aria-labelledby="notes-title">
      <div className={s.cardHead}>
        <h2 id="notes-title" className="heading-sm text-primary">
          Recent meeting notes
        </h2>
        <button type="button" className={cx('label-sm', s.textButton)} onClick={() => setShowAll((v) => !v)} aria-expanded={showAll}>
          {showAll ? 'Latest only' : 'All notes'}
        </button>
      </div>
      <div className={s.notes}>
        {notes.map((n) => (
          <div key={n.id} className={s.note}>
            <p className="label-md text-primary">
              {n.who} · {n.date}
            </p>
            <p className="body-sm text-secondary">{n.text}</p>
          </div>
        ))}
      </div>

      {nudge === 'idle' && (
        <>
          <KaiNote source={meetingNudge.source}>{meetingNudge.text}</KaiNote>
          <div className={s.aiRow}>
            <Button size="sm" variant="ai" onClick={() => setNudge('working')}>
              Suggest a meeting time
            </Button>
          </div>
        </>
      )}
      {/* Suggest a meeting time: a KAI chat. KAI checks your free hours, asks which slot, then waits for Add to timetable */}
      <KaiBuilder
        open={nudge === 'working'}
        onClose={() => setNudge('idle')}
        title={`Meeting with ${meetingNudge.name}`}
        context={`Thesis supervision · uses meeting notes and your timetable`}
        command={`Suggest a meeting time with ${meetingNudge.name}.`}
        intro={`${meetingNudge.name} has not had a supervision meeting in 3 weeks. I checked your timetable for free half-hours this week.`}
        pulled={{ bullets: [`Last meeting: 3 weeks ago`, `${meetingNudge.slots.length} free half-hours in your timetable this week`, 'Your classes, office hours and duties are left as they are'] }}
        steps={[
          {
            id: 'slot',
            label: 'Slot',
            ask: 'Which time suits you? I put the earliest one first.',
            options: meetingNudge.slots.map((v) => ({ value: v, label: v })),
            suggest: [meetingNudge.slots[slotIndex]],
            why: 'Earliest free half-hour that is not next to a class.',
          },
        ]}
        skipSummary
        loader="ticks"
        persist={false}
        stages={['Pick a time', 'KAI checks', 'Add to timetable']}
        working={(a) => [`Checked ${a.slot?.[0] ?? slot} against your timetable`, 'No clash with classes, duties or office hours', `${meetingNudge.name} is not told until you send an invite`]}
        resultTitle="Supervision meeting"
        renderResult={(a) => (
          <p className="label-md text-primary tabular">
            {a.slot?.[0] ?? slot} · {meetingNudge.name}
          </p>
        )}
        followUps={[{ label: 'Why this time?', reply: 'It is the earliest free half-hour this week that is not right before or after a class, so you are not rushed.' }]}
        confirmLabel={() => 'Add to timetable'}
        confirmIcon="calendar"
        onConfirm={(a) => {
          const pick = a.slot?.[0] ?? slot;
          const idx = Math.max(0, meetingNudge.slots.indexOf(pick));
          setSlotIndex(() => idx);
          setNudge('booked');
          onBooked(pick);
        }}
        secondary={{ label: 'Not now', icon: 'close', onClick: () => setNudge('dismissed') }}
        footnote="Free in your timetable. Arvind is not told until you send an invite."
      />
      {nudge === 'suggested' && (
        <div className={s.slot} aria-live="polite">
          <p className="caption-overline text-ai">Suggested slot</p>
          <p className="label-md text-primary tabular">
            {slot} · {meetingNudge.name}
          </p>
          <p className="body-xs text-tertiary">Free in your timetable. Arvind is not told until you send an invite. KAI · {meetingNudge.source}</p>
          <div className={s.slotActions}>
            <Button
              size="sm"
              icon="calendar"
              onClick={() => {
                setNudge('booked');
                onBooked(slot);
              }}
            >
              Add to timetable
            </Button>
            <Button size="sm" onClick={() => setSlotIndex((i) => (i + 1) % meetingNudge.slots.length)}>
              Another time
            </Button>
            <Button size="sm" onClick={() => setNudge('dismissed')}>
              Not now
            </Button>
          </div>
        </div>
      )}
      {nudge === 'booked' && (
        <p className={cx('body-sm', s.booked)} role="status">
          <Icon name="check" size={16} />
          <span>
            Meeting with {meetingNudge.name} on {slot}. Send the invite from your calendar when ready.
          </span>
        </p>
      )}
      {nudge === 'dismissed' && (
        <div className={s.aiRow}>
          <Button size="sm" variant="ai" onClick={() => setNudge('working')}>
            Suggest a meeting time
          </Button>
        </div>
      )}
    </Card>
  );
}
