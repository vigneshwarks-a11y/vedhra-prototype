import { useCallback, useState } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { IconButton } from '@/components/primitives';
import { Card } from '@/components/composites';
import { Dialog, InfoTip, PageHeader, SelectField, Switch, Toast } from '@/components/controls';
import { connectorsBase } from '@/screens/shared/connectors/ConnectedAccounts';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { useKaiLauncher } from '@/layout/KaiContext';
import { EXAM_TODAY, setKaiStatus, useKaiStatus } from '@/layout/askKai/kaiStatus';
import { getWatchPrefs, setWatchPrefs, useWatchPrefs } from '@/layout/askKai/watch';
import { campus, useCampus } from '@/screens/student/campus/campusStore';
import s from './settings.module.css';

const SOURCES = [
  { id: 'courses', label: 'Courses and published material', meta: 'To answer from what your lecturers shared', on: true },
  { id: 'timetable', label: 'Timetable and attendance', meta: 'For plans, what-ifs and reminders', on: true },
  { id: 'marks', label: 'Marks and results', meta: 'To explain marks and plan revision', on: true },
  { id: 'notes', label: 'Notes you upload', meta: 'Only for your own study kit', on: true },
  { id: 'career', label: 'Career profile and résumés', meta: 'For résumé tips and job matching', on: true },
  { id: 'clubs', label: 'Club and event activity', meta: 'For event and club suggestions', on: false },
];
const NEVER = ['Your phone number or email', 'Your grades with clubs, recruiters or classmates', 'Your LinkedIn, unless you add it to a résumé', 'Your private messages', 'Your wellbeing check-ins'];
const MEMORY = ['You prefer worked examples over definitions', 'You’re aiming for a backend internship', 'You study best in the afternoon'];

const HOURS = Array.from({ length: 24 }, (_, h) => `${String(h).padStart(2, '0')}:00`).map((v) => ({ value: v, label: v }));
const LAUNCHER = { context: 'About KAI settings', suggestions: ['What can KAI see about me?', 'Is my data used to train models?'] as [string, string] };
type State = { personalise: boolean; sources: Record<string, boolean>; memory: string[]; wellbeing: boolean; history: boolean };
/** Kept outside the component so settings survive route changes (sample session store). */
let store: State = { personalise: true, sources: Object.fromEntries(SOURCES.map((x) => [x.id, x.on])), memory: MEMORY, wellbeing: false, history: true };
type ToastState = { message: string; tone?: 'success'; undo?: () => void } | null;

/** S23 KAI settings (Figma 182:8459). No prompt bar. Data is never used to train models. */
export function StudentKaiSettings() {
  usePageBreadcrumb('Settings / KAI');
  useKaiLauncher(LAUNCHER);
  const [st, setSt] = useState<State>(store);
  const update = (patch: Partial<State>) => {
    store = { ...store, ...patch };
    setSt(store);
  };
  const [toast, setToast] = useState<ToastState>(null);
  const [confirm, setConfirm] = useState<'memory' | 'history' | null>(null);
  const closeToast = useCallback(() => setToast(null), []);
  const undo = (before: Partial<State>) => () => {
    update(before);
    setToast({ message: 'Change undone' });
  };

  const off = !st.personalise;
  const kai = useKaiStatus();
  const prefs = useWatchPrefs();
  const watches = useCampus((x) => x.watches).filter((w) => !w.stopped);
  const setPrefs = (patch: Parameters<typeof setWatchPrefs>[0], message: string) => {
    const before = getWatchPrefs();
    setWatchPrefs(patch);
    setToast({ message, undo: () => (setWatchPrefs(before), setToast({ message: 'Change undone' })) });
  };
  return (
    <div className={s.page}>
      <PageHeader
        title="KAI settings"
        subtitle="Choose what KAI can use to help you. You can change this at any time."
        actions={
          <Button icon="link" to={connectorsBase('student')}>
            Connected accounts
          </Button>
        }
      />
      <div className={s.columns}>
        <div className={s.col}>
          <Card aria-labelledby="ks-use" className={s.fill}>
            <div className={s.cardHead}>
              <h2 id="ks-use" className="heading-sm text-primary">
                What KAI can use
                <InfoTip label="About personalisation">KAI uses your records to give answers about you, not just general ones. When Personalise KAI is off, KAI uses none of these.</InfoTip>
              </h2>
            </div>
            <ul className={s.list}>
              <li className={s.row}>
                <span className={s.text}>
                  <span className="label-md text-primary">Personalise KAI</span>
                </span>
                <Switch
                  label="Personalise KAI"
                  checked={st.personalise}
                  onChange={(v) => {
                    update({ personalise: v });
                    setToast(v ? { message: 'KAI can use your records again', tone: 'success' } : { message: 'Personalisation off. KAI only answers general questions.', undo: undo({ personalise: true }) });
                  }}
                />
              </li>
              {SOURCES.map((x) => (
                <li key={x.id} className={s.row}>
                  <span className={s.text}>
                    <span className="label-md text-primary">{x.label}</span>
                    <span className="body-xs text-tertiary">{x.meta}</span>
                  </span>
                  <Switch
                    label={x.label}
                    disabled={off}
                    checked={!off && st.sources[x.id]}
                    onChange={(v) => {
                      const before = st.sources;
                      update({ sources: { ...st.sources, [x.id]: v } });
                      setToast(v ? { message: `KAI can use ${x.label.toLowerCase()}`, tone: 'success' } : { message: `KAI will stop using ${x.label.toLowerCase()}`, undo: undo({ sources: before }) });
                    }}
                  />
                </li>
              ))}
            </ul>
          </Card>
          <Card aria-labelledby="ks-well">
            <h2 id="ks-well" className="heading-sm text-primary">
              Wellbeing
            </h2>
            <div className={s.row}>
              <span className={s.text}>
                <span className="label-md text-primary">Share weekly check-ins with a counsellor</span>
              </span>
              <InfoTip label="About wellbeing sharing">Off by default. Only you see your check-ins unless you turn this on.</InfoTip>
              <Switch
                label="Share my weekly check-ins with a counsellor"
                checked={st.wellbeing}
                onChange={(v) => {
                  update({ wellbeing: v });
                  setToast(v ? { message: 'Your counsellor will see your weekly check-ins', undo: undo({ wellbeing: false }) } : { message: 'Check-ins are private to you again', tone: 'success' });
                }}
              />
            </div>
          </Card>
        </div>
        <div className={s.col}>
          <Card aria-labelledby="ks-exam">
            <h2 id="ks-exam" className="heading-sm text-primary">
              Exam-day mode
              <InfoTip label="About exam-day mode">
                On an exam day Ask KAI pauses until the exam ends. Preview it as if {EXAM_TODAY.title} ({EXAM_TODAY.time}) were today.
              </InfoTip>
            </h2>
            <div className={s.row}>
              <span className={s.text}>
                <span className="label-md text-primary">Preview exam-day mode</span>
                <span className="body-xs text-tertiary">Pauses Ask KAI</span>
              </span>
              <Switch
                label="Preview exam-day mode"
                checked={kai.examPreview}
                onChange={(v) => {
                  setKaiStatus({ examPreview: v });
                  setToast(v ? { message: 'Exam-day preview on: Ask KAI is paused', undo: () => setKaiStatus({ examPreview: false }) } : { message: 'Exam-day preview ended', tone: 'success' });
                }}
              />
            </div>
          </Card>
          <Card aria-labelledby="ks-watch">
            <h2 id="ks-watch" className="heading-sm text-primary">
              What KAI is watching · {watches.length}
            </h2>
            {watches.length === 0 ? (
              <p className="body-sm text-tertiary">Nothing right now. Ask KAI “tell me when my fan is fixed”.</p>
            ) : (
              <ul className={s.memory}>
                {watches.map((w) => (
                  <li key={w.id}>
                    <span className={s.text}>
                      <span className="body-sm text-primary">{w.label}</span>
                      <span className="body-xs text-tertiary">
                        Since {w.created}
                        {w.until ? ` · ${w.until}` : ''}
                      </span>
                    </span>
                    <button
                      type="button"
                      className="label-sm text-link"
                      onClick={() => {
                        campus.stopWatch(w.id);
                        setToast({ message: `Stopped watching: ${w.label}`, undo: () => (campus.addWatch({ ...w, stopped: false }), setToast({ message: 'Watching again' })) });
                      }}
                    >
                      Stop
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <div className={s.row}>
              <span className={s.text}>
                <span className="label-md text-primary">
                  Quiet hours
                  <InfoTip label="About quiet hours">KAI holds its messages until they end. Safety and hostel emergencies still come through.</InfoTip>
                </span>
              </span>
              <Switch label="Quiet hours" checked={prefs.quiet} onChange={(v) => setPrefs({ quiet: v }, v ? `Quiet hours on · ${prefs.from}–${prefs.to}` : 'Quiet hours off')} />
            </div>
            {prefs.quiet && (
              <div className={s.row}>
                <span className="body-sm text-secondary">From</span>
                <SelectField size="sm" label="Quiet hours start" value={prefs.from} options={HOURS} onChange={(v) => setPrefs({ from: v }, `Quiet hours ${v}–${prefs.to}`)} />
                <span className="body-sm text-secondary">to</span>
                <SelectField size="sm" label="Quiet hours end" value={prefs.to} options={HOURS} onChange={(v) => setPrefs({ to: v }, `Quiet hours ${prefs.from}–${v}`)} />
              </div>
            )}
          </Card>
          <Card aria-labelledby="ks-never" className={s.fill}>
            <h2 id="ks-never" className="heading-sm text-primary">
              KAI never shares
            </h2>
            <ul className={s.never}>
              {NEVER.map((n) => (
                <li key={n} className="body-sm text-primary">
                  <Icon name="close" size={14} />
                  {n}
                </li>
              ))}
            </ul>
            <p className={`body-xs text-tertiary ${s.foot}`}>
              <Icon name="lock" size={14} />
              Your data is never used to train AI models
            </p>
          </Card>
        </div>
        <div className={s.col}>
          <Card aria-labelledby="ks-mem">
            <div className={s.cardHead}>
              <h2 id="ks-mem" className="heading-sm text-primary">
                What KAI remembers · {st.memory.length}
              </h2>
              {st.memory.length > 0 && (
                <button type="button" className="label-sm text-link" onClick={() => setConfirm('memory')}>
                  Clear all
                </button>
              )}
            </div>
            {st.memory.length === 0 ? (
              <p className="body-sm text-tertiary">KAI doesn’t remember anything about you right now.</p>
            ) : (
              <ul className={s.memory}>
                {st.memory.map((m) => (
                  <li key={m} className="body-sm text-primary">
                    <span>{m}</span>
                    <IconButton
                      icon="close"
                      iconSize={16}
                      aria-label={`Forget: ${m}`}
                      onClick={() => {
                        const before = st.memory;
                        update({ memory: st.memory.filter((x) => x !== m) });
                        setToast({ message: 'KAI forgot this', undo: undo({ memory: before }) });
                      }}
                    />
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card aria-labelledby="ks-data">
            <h2 id="ks-data" className="heading-sm text-primary">
              Your data
            </h2>
            <div className={s.dataBtns}>
              <Button size="sm" icon="download" onClick={() => setToast({ message: 'Your KAI history is downloading (JSON)', tone: 'success' })}>
                Download history
              </Button>
              <Button size="sm" icon="close" disabled={!st.history} onClick={() => setConfirm('history')}>
                {st.history ? 'Delete chats' : 'Chats deleted'}
              </Button>
            </div>
          </Card>
          <Card aria-labelledby="ks-uselog" className={s.fill}>
            <h2 id="ks-uselog" className="heading-sm text-primary">
              My AI use log · {kai.studentUse.length}
            </h2>
            {kai.policy.studentLog ? (
              <ul className={s.useLog}>
                {kai.studentUse.map((u) => (
                  <li key={u.id}>
                    <span className={s.text}>
                      <span className="label-md text-primary">{u.type}</span>
                      <span className="body-xs text-tertiary">{u.place}</span>
                    </span>
                    <span className="body-xs text-secondary tabular">{u.at}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="body-sm text-tertiary">Your university has turned off this view.</p>
            )}
          </Card>
        </div>
      </div>

      <Dialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        title={confirm === 'memory' ? 'Clear everything KAI remembers?' : 'Delete your chat history?'}
        description={confirm === 'memory' ? 'KAI forgets all 3 things it remembers about you. Answers become less tailored until it learns again.' : 'All your Ask KAI conversations are deleted. This can’t be undone.'}
        footer={
          <>
            <Button onClick={() => setConfirm(null)}>Cancel</Button>
            <Button
              variant="danger"
              icon="delete"
              onClick={() => {
                if (confirm === 'memory') update({ memory: [] });
                else update({ history: false });
                setToast({ message: confirm === 'memory' ? 'KAI’s memory cleared' : 'Chat history deleted', tone: 'success' });
                setConfirm(null);
              }}
            >
              {confirm === 'memory' ? 'Clear all' : 'Delete history'}
            </Button>
          </>
        }
      />
      {toast && <Toast tone={toast.tone} message={toast.message} action={toast.undo ? { label: 'Undo', onClick: toast.undo } : undefined} onClose={closeToast} />}
    </div>
  );
}
