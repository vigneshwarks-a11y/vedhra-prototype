import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { Icon } from '@/components/Icon';
import { Avatar, Badge, type BadgeTone } from '@/components/primitives';
import { ActionBar } from '@/components/composites';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { KaiLauncher } from '@/layout/KaiLauncher';
import {
  sampleRoster as roster,
  sampleSession as session,
  type AttendanceStatus,
  type RosterStudent,
} from '@/data/markAttendance.sample';
import s from './MarkAttendance.module.css';

type Marks = Record<string, AttendanceStatus>;

const STATUS_BADGE: Record<AttendanceStatus, { label: string; tone: BadgeTone }> = {
  present: { label: 'Present', tone: 'neutral' },
  absent: { label: 'Absent', tone: 'danger' },
  leave: { label: 'On leave', tone: 'warning' },
};

const SOURCE_NOTE: Record<NonNullable<RosterStudent['source']>, string> = {
  voice: 'From your voice note',
  'approved-leave': 'Approved leave, auto-filled',
};

const DRAFT_KEY = `vedhra:attendance-draft:${session.courseCode}:${session.date}`;
/** Last submitted marks: reopening the session (e.g. Undo on the saved screen) starts from these. */
const SUBMITTED_KEY = `vedhra:attendance-submitted:${session.courseCode}:${session.date}`;

const initialMarks = (): Marks => Object.fromEntries(roster.map((st) => [st.id, st.initial]));

type Draft = { marks: Marks; touched: string[]; savedAt: string };

function loadDraft(): Draft | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY) ?? localStorage.getItem(SUBMITTED_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

const nowHHMM = () => new Date().toTimeString().slice(0, 5);

/** 07 Mark Attendance (Figma 20:1570). Everyone starts present; the teacher unticks absentees. */
export function MarkAttendance() {
  usePageBreadcrumb(`Attendance / ${session.date} · ${session.course}`);
  const navigate = useNavigate();

  const [draft] = useState(loadDraft);
  const [marks, setMarks] = useState<Marks>(() => draft?.marks ?? initialMarks());
  /** Rows a person has changed. KAI's attribution note goes away once a person edits the row. */
  const [touched, setTouched] = useState<Set<string>>(() => new Set(draft?.touched ?? []));
  const [savedAt, setSavedAt] = useState<string>(() => draft?.savedAt ?? session.draftSavedAt);
  const [dirty, setDirty] = useState(false);

  // Autosave the draft locally on every change.
  useEffect(() => {
    if (!dirty) return;
    const at = nowHHMM();
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ marks, touched: [...touched], savedAt: at } satisfies Draft));
      setSavedAt(at);
    } catch {
      /* storage unavailable: keep working without the draft */
    }
  }, [marks, touched, dirty]);

  const editable = roster.filter((st) => marks[st.id] !== 'leave');
  const counts = useMemo(() => {
    const c = { present: 0, absent: 0, leave: 0 };
    roster.forEach((st) => c[marks[st.id]]++);
    return c;
  }, [marks]);

  const allPresent = editable.every((st) => marks[st.id] === 'present');
  const nonePresent = editable.every((st) => marks[st.id] !== 'present');

  const update = (next: Marks, ids: string[]) => {
    setMarks(next);
    setTouched((prev) => new Set([...prev, ...ids]));
    setDirty(true);
  };

  const toggle = (id: string) => {
    if (marks[id] === 'leave') return;
    update({ ...marks, [id]: marks[id] === 'present' ? 'absent' : 'present' }, [id]);
  };

  const setAll = (status: 'present' | 'absent') =>
    update(
      Object.fromEntries(roster.map((st) => [st.id, marks[st.id] === 'leave' ? 'leave' : status])),
      editable.map((st) => st.id),
    );

  const submit = () => {
    try {
      localStorage.setItem(SUBMITTED_KEY, JSON.stringify({ marks, touched: [...touched], savedAt } satisfies Draft));
      localStorage.removeItem(DRAFT_KEY);
    } catch {
      /* ignore */
    }
    navigate('/attendance/saved', { state: { ...counts, course: session.course, date: session.date } });
  };

  return (
    <>
      <header className={s.pageHeader}>
        <h1 className="heading-xl text-primary">Mark attendance</h1>
        <p className="body-sm text-tertiary">
          {session.course} · {session.date} · {session.time} · {session.room}
        </p>
      </header>

      {/* KAI quick mark: voice roll call */}
      <section className={s.quickMark} aria-label="Quick mark with KAI">
        <button
          type="button"
          className={s.mic}
          aria-label="Voice roll call"
          // TODO: start speech capture; KAI turns the transcript into marks for review.
        >
          <Icon name="mic" size={20} />
        </button>
        <div className={s.quickMarkText}>
          <p className="body-md text-primary">{session.voiceTranscript}</p>
          <p className="body-xs text-tertiary">Everyone starts as present. Untick who was absent, or just say it.</p>
        </div>
        <Button size="sm" icon="camera">
          Photo roll call
        </Button>
      </section>

      <div className={s.rosterCard}>
        <table className={s.roster}>
          <caption className="visually-hidden">
            {session.course} roster, {session.date}. Ticked means present.
          </caption>
          <thead>
            <tr>
              <th scope="col" className={s.colCheck}>
                <Checkbox
                  aria-label={allPresent ? 'Mark everyone absent' : 'Mark everyone present'}
                  checked={allPresent}
                  indeterminate={!allPresent && !nonePresent}
                  onChange={() => setAll(allPresent ? 'absent' : 'present')}
                />
              </th>
              <th scope="col" colSpan={3} className="caption-overline">
                Student · {counts.present} of {editable.length} present
              </th>
              <th scope="col" className={`caption-overline ${s.colTerm}`}>
                Term
              </th>
              <th scope="col" className={`caption-overline ${s.colStatus}`}>
                Status
              </th>
            </tr>
          </thead>
          <tbody>
            {roster.map((st) => {
              const status = marks[st.id];
              const badge = STATUS_BADGE[status];
              const showNote = st.source && !touched.has(st.id);
              const onLeave = status === 'leave';
              return (
                <tr key={st.id} className={onLeave ? s.rowLocked : s.row} onClick={() => toggle(st.id)}>
                  <td className={s.colCheck} onClick={(e) => e.stopPropagation()}>
                    <Checkbox
                      aria-label={`${st.name} present`}
                      checked={status === 'present'}
                      disabled={onLeave}
                      onChange={() => toggle(st.id)}
                    />
                  </td>
                  <td className={s.colAvatar}>
                    <Avatar initials={st.initials} />
                  </td>
                  <th scope="row" className={s.colName}>
                    <span className="label-md text-primary">{st.name}</span>
                    <span className="body-xs text-tertiary">{st.roll}</span>
                  </th>
                  <td className={s.colNote}>
                    {showNote && st.source && (
                      <span className={s.kaiNote}>
                        <Icon name="sparkles" size={12} />
                        <span className="body-xs">{SOURCE_NOTE[st.source]}</span>
                      </span>
                    )}
                  </td>
                  <td className={`label-sm text-secondary tabular ${s.colTerm}`}>{st.term}%</td>
                  <td className={s.colStatus}>
                    <Badge tone={badge.tone}>{badge.label}</Badge>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <ActionBar
        label="Submit attendance"
        summary={
          <>
            <Badge tone="success">{counts.present} present</Badge>
            <Badge tone="danger">{counts.absent} absent</Badge>
            <Badge tone="warning">{counts.leave} on leave</Badge>
          </>
        }
      >
        <p className="body-xs text-tertiary tabular" aria-live="polite">
          Draft saved {savedAt}
        </p>
        <Button variant="primary" icon="check" onClick={submit}>
          Submit attendance
        </Button>
      </ActionBar>

      <KaiLauncher />
    </>
  );
}
