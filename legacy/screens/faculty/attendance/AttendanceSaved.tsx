import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Toast } from '@/components/controls';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { KaiLauncher } from '@/layout/KaiLauncher';
import { sampleSaved } from '@/data/attendance.sample';
import { DraftPanel, KaiNoteAction } from './shared';
import s from './AttendanceSaved.module.css';

type SavedState = { present: number; absent: number; leave: number; course: string; date: string };

/** Undo stays available for this long after submitting. */
const UNDO_SECONDS = 600;

function readState(raw: unknown): SavedState {
  const r = (raw ?? {}) as Partial<SavedState>;
  const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
  return {
    present: num(r.present, sampleSaved.present),
    absent: num(r.absent, sampleSaved.absent),
    leave: num(r.leave, sampleSaved.leave),
    course: typeof r.course === 'string' ? r.course : sampleSaved.course,
    date: typeof r.date === 'string' ? r.date : sampleSaved.date,
  };
}

const mmss = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;

/** 08 Attendance Saved (Figma 20:1929) */
export function AttendanceSaved() {
  const location = useLocation();
  const navigate = useNavigate();
  const [data] = useState(() => readState(location.state));
  usePageBreadcrumb(`Attendance / ${data.date} · ${data.course}`);

  const [left, setLeft] = useState(UNDO_SECONDS);
  const [panel, setPanel] = useState(false);
  const [draft, setDraft] = useState<'ready' | 'sent' | 'discarded'>('ready');
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (left <= 0) return;
    const id = setTimeout(() => setLeft((l) => l - 1), 1000);
    return () => clearTimeout(id);
  }, [left]);

  const undoable = left > 0;
  const showNote = data.absent > 0;

  return (
    <div className={s.center}>
      <section className={s.card} aria-labelledby="saved-title">
        <span className={s.check}>
          <Icon name="check" size={20} />
        </span>
        <div className={s.text}>
          <h1 id="saved-title" className="heading-lg text-primary">
            Attendance submitted
          </h1>
          <p className="body-sm text-secondary tabular">
            {data.course}, {data.date}. {data.present} present, {data.absent} absent, {data.leave} on leave. Students can see it on
            their portal now.
          </p>
        </div>

        {showNote &&
          (draft === 'ready' ? (
            <KaiNoteAction action={{ label: 'Review draft', onClick: () => setPanel(true) }}>
              {sampleSaved.note.name} is now at {sampleSaved.note.pct}. KAI drafted a short check-in in your tone.
            </KaiNoteAction>
          ) : (
            <KaiNoteAction>
              {draft === 'sent'
                ? `Check-in sent to ${sampleSaved.note.name}.`
                : `Draft discarded. ${sampleSaved.note.name} is still at ${sampleSaved.note.pct}.`}
            </KaiNoteAction>
          ))}

        <div className={s.actions}>
          <Button variant="primary" icon={null} width={128} to="/">
            Back to Home
          </Button>
          <Button icon={null} width={128} disabled={!undoable} onClick={() => navigate('/attendance/mark')}>
            Undo
          </Button>
        </div>

        <p className="body-xs text-tertiary tabular" aria-live="off">
          {undoable
            ? `You can undo for ${mmss(left)}. No other sessions are pending for this course.`
            : 'Undo has expired. To change marks, edit the session from attendance history. No other sessions are pending for this course.'}
        </p>
      </section>

      <DraftPanel
        open={panel}
        onClose={() => setPanel(false)}
        to="Rohan Iyer"
        initial={sampleSaved.draft}
        source={sampleSaved.draftSource}
        onSend={() => {
          setDraft('sent');
          setPanel(false);
          setToast('Check-in sent to Rohan.');
        }}
        onDiscard={() => {
          setDraft('discarded');
          setPanel(false);
          setToast('Draft discarded.');
        }}
      />

      {toast && (
        <Toast
          message={toast}
          action={{
            label: 'Undo',
            onClick: () => {
              setDraft('ready');
              setToast(null);
            },
          }}
          onClose={() => setToast(null)}
        />
      )}
      <KaiLauncher />
    </div>
  );
}
