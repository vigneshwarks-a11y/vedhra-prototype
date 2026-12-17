import { Fragment, useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { Dialog } from '@/components/controls';
import { AgentNote, AgentResult, AgentStats, AgentSuccess, AgentThread, AgentWorkspace, KaiBullets, KaiMsg, MeMsg, useKaiPace } from '@/components/kai/AgentWorkspace';
import { Chip, guideStyles as gs } from '@/components/kai/guide/GuidePieces';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { notify } from '@/layout/topbar/notifyBus';
import { logStudentUse } from '@/layout/askKai/kaiStatus';
import { setKaiOff } from '@/layout/kaiOff';
import { campus } from '@/screens/student/campus/campusStore';
import { learn } from '@/screens/student/learn/store';
import { roomFor, type RoomInfo } from '@/data/student/interviewRoom.sample';
import { appDrive, usePlacements } from './store';
import { cx } from './parts';
import r from './interviewRoom.module.css';

type Phase = 'lobby' | 'live' | 'debrief';
const mmss = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** Camera self-view (stays on this device) */
function useCamera(on: boolean) {
  const ref = useRef<HTMLVideoElement>(null);
  const [ok, setOk] = useState<boolean | null>(null);
  useEffect(() => {
    if (!on || !navigator.mediaDevices?.getUserMedia) return;
    let stream: MediaStream | undefined;
    let dead = false;
    navigator.mediaDevices
      .getUserMedia({ video: true, audio: false })
      .then((s) => {
        if (dead) return s.getTracks().forEach((t) => t.stop());
        stream = s;
        if (ref.current) ref.current.srcObject = s;
        setOk(true);
      })
      .catch(() => setOk(false));
    return () => {
      dead = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [on]);
  return { ref, ok };
}

/**
 * Real interview room (/student/placements/interviews/:ivId/room). Lobby (camera check, transcript consent, campus
 * rule) → the call → KAI's private debrief from the transcript, with follow-ups the student confirms.
 * Prototype: the call stage stands in for Google Meet, which can't be framed; in production KAI's part runs through
 * the Meet Add-ons SDK and the transcript comes from the Meet REST API, only when the interviewer agrees.
 */
export function InterviewRoom() {
  const { ivId = '' } = useParams();
  const navigate = useNavigate();
  const st = usePlacements();
  const iv = st.interviews.find((i) => i.id === ivId);
  const info = roomFor(ivId);
  usePageBreadcrumb(`Placements / ${info?.company ?? 'Interview'} interview room`);
  const [phase, setPhase] = useState<Phase>('lobby');
  const [transcript, setTranscript] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [notes, setNotes] = useState('');
  if (!iv || !info) return <Navigate to="/student/placements?tab=interviews" replace />;
  const app = st.apps.find((a) => a.id === iv.appId);
  const when = iv.date ? `${iv.date} · ${iv.time}` : 'Slot not booked yet';

  if (phase === 'lobby')
    return (
      <Lobby
        info={info}
        when={when}
        role={app ? appDrive(app).role : ''}
        transcript={transcript}
        setTranscript={setTranscript}
        onBack={() => navigate('/student/placements?tab=interviews')}
        onJoin={() => {
          setPhase('live');
          logStudentUse('Interview room', 'Placements');
        }}
      />
    );
  if (phase === 'live') return <Live info={info} transcript={transcript} agreed={agreed} setAgreed={setAgreed} notes={notes} setNotes={setNotes} onLeave={() => setPhase('debrief')} />;
  return <Debrief info={info} kept={transcript && agreed} notes={notes} onExit={() => navigate('/student/placements?tab=interviews')} />;
}

/* ── Lobby ── */
function Lobby({ info, when, role, transcript, setTranscript, onBack, onJoin }: { info: RoomInfo; when: string; role: string; transcript: boolean; setTranscript: (v: boolean) => void; onBack: () => void; onJoin: () => void }) {
  const [cam, setCam] = useState(true);
  const [mic, setMic] = useState(true);
  const { ref, ok } = useCamera(cam);
  return (
    <div className={r.page}>
      <button type="button" className={cx('label-md', r.back)} onClick={onBack}>
        <Icon name="chevron-left" size={16} /> Interviews
      </button>
      <header className={r.head}>
        <h1 className="heading-lg text-primary">
          {info.company} · {info.round}
        </h1>
        <p className="body-md text-secondary">
          {role} · {when} · with {info.interviewer.name}, {info.interviewer.role}
        </p>
      </header>

      <div className={r.lobby}>
        <section className={r.preview} aria-label="Camera and microphone check">
          <div className={r.previewStage}>
            {cam && ok !== false ? <video ref={ref} className={r.selfVideo} autoPlay muted playsInline aria-label="Your camera" /> : <span className={r.bigAvatar}>AR</span>}
            <span className={cx('label-sm', r.tag)}>You</span>
          </div>
          <div className={r.previewBar}>
            <button type="button" className={cx(r.round, !mic && r.roundOff)} aria-pressed={!mic} aria-label={mic ? 'Mute microphone' : 'Unmute microphone'} onClick={() => setMic(!mic)}>
              <Icon name="mic" size={20} />
            </button>
            <button type="button" className={cx(r.round, !cam && r.roundOff)} aria-pressed={!cam} aria-label={cam ? 'Turn camera off' : 'Turn camera on'} onClick={() => setCam(!cam)}>
              <Icon name="video" size={20} />
            </button>
            <span className="body-xs text-tertiary">{ok === false ? 'Camera blocked: allow it in the browser bar' : 'Camera and microphone look good'}</span>
          </div>
        </section>

        <section className={r.side} aria-label="Before you join">
          <div className={r.card}>
            <h2 className="label-lg text-primary">Before you join</h2>
            <ul className={cx('body-sm text-secondary', r.list)}>
              <li>
                <Icon name="check" size={14} /> Join link: meet.google.com/{info.meetCode}
              </li>
              <li>
                <Icon name="check" size={14} /> Quiet room, charger in, résumé and a pen nearby
              </li>
              <li>
                <Icon name="check" size={14} /> 45 minutes · coding, your projects and CS basics
              </li>
            </ul>
          </div>

          <div className={cx(r.card, transcript && r.cardOn)}>
            <label className={r.consent}>
              <input type="checkbox" checked={transcript} onChange={(e) => setTranscript(e.target.checked)} />
              <span>
                <span className="label-md text-primary">Keep a transcript for my private debrief</span>
                <span className="body-xs text-secondary">
                  Only if {info.interviewer.name.split(' ')[0]} agrees: Meet asks them when the call starts, and everyone sees that it’s on. The transcript and KAI’s debrief are for you only, never sent to {info.company} or the placement office, and deleted after 30 days.
                </span>
              </span>
            </label>
          </div>

          <div className={r.rule}>
            <Icon name="shield" size={16} />
            <p className="body-xs">
              <strong>KAI stays off during the interview.</strong> Using AI help in a live round breaks the placement policy and can bar you from the cycle. KAI helps only after you leave.
            </p>
          </div>

          <div className={r.joinRow}>
            <Button variant="primary" icon="video" onClick={onJoin}>
              Join interview
            </Button>
            <a className={cx('label-md', r.ext)} href={`https://meet.google.com/${info.meetCode}`} target="_blank" rel="noreferrer">
              Open in Google Meet <Icon name="link" size={14} />
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}

/* ── The call ── */
function Live({ info, transcript, agreed, setAgreed, notes, setNotes, onLeave }: { info: RoomInfo; transcript: boolean; agreed: boolean; setAgreed: (v: boolean) => void; notes: string; setNotes: (v: string) => void; onLeave: () => void }) {
  const [secs, setSecs] = useState(0);
  const [cam, setCam] = useState(true);
  const [mic, setMic] = useState(true);
  const [panel, setPanel] = useState(true);
  const [asking, setAsking] = useState(transcript);
  const [line, setLine] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const { ref } = useCamera(cam);

  useEffect(() => {
    const t = window.setInterval(() => setSecs((s) => s + 1), 1000);
    setKaiOff(true);
    return () => {
      window.clearInterval(t);
      setKaiOff(false);
    };
  }, []);
  // Meet asks the interviewer for transcript consent at the start (simulated: they allow it)
  useEffect(() => {
    if (!transcript) return;
    const t = window.setTimeout(() => {
      setAsking(false);
      setAgreed(true);
    }, 2200);
    return () => window.clearTimeout(t);
  }, [transcript, setAgreed]);
  // Live captions: the prototype plays the sample conversation back, one line every few seconds
  useEffect(() => {
    if (!agreed) return;
    const t = window.setInterval(() => setLine((n) => Math.min(n + 1, info.transcript.length - 1)), 3500);
    return () => window.clearInterval(t);
  }, [agreed, info.transcript.length]);
  const cur = info.transcript[line];

  return (
    <div className={r.call}>
      <div className={r.callTop}>
        <span className={cx('label-md', r.meetTitle)}>
          <span className={r.meetDot} aria-hidden="true" /> Google Meet · {info.company} · {info.round}
        </span>
        <span className="label-md tabular">{mmss(secs)}</span>
        {transcript ? (
          <span className={cx('label-sm', r.pill, agreed ? r.pillOn : r.pillWait)} role="status">
            {asking ? `Asking ${info.interviewer.name} to allow a transcript…` : agreed ? `Transcript on · ${info.interviewer.name.split(' ')[0]} agreed · private to you` : 'Transcript declined'}
          </span>
        ) : (
          <span className={cx('label-sm', r.pill)}>Not recording</span>
        )}
      </div>

      <div className={r.callBody}>
        <div className={r.stage}>
          <div className={r.them}>
            <span className={r.themAvatar}>{info.interviewer.initials}</span>
            <span className={cx('label-md', r.tag)}>
              {info.interviewer.name} · {info.company}
            </span>
          </div>
          <div className={r.me}>
            {cam ? <video ref={ref} className={r.selfVideo} autoPlay muted playsInline aria-label="Your camera" /> : <span className={r.smallAvatar}>AR</span>}
            <span className={cx('label-sm', r.tag)}>You{mic ? '' : ' · muted'}</span>
          </div>
          {agreed && cur && (
            <p className={cx('body-md', r.caption)} aria-live="polite">
              <strong>{cur.who === 'them' ? info.interviewer.name.split(' ')[0] : 'You'}:</strong> {cur.text}
            </p>
          )}
        </div>

        {panel && (
          <aside className={r.panel} aria-label="Your private notes">
            <h2 className="label-lg">Your notes</h2>
            <p className="body-xs">Private. Only you see these; KAI reads them after the call.</p>
            <textarea className={cx('body-sm', r.notes)} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Questions they asked, names, next steps…" aria-label="Private notes" />
            <div className={r.kaiOff}>
              <Icon name="lock" size={14} />
              <span className="body-xs">KAI is off until the call ends.</span>
            </div>
          </aside>
        )}
      </div>

      <div className={r.controls}>
        <button type="button" className={cx(r.round, r.dark, !mic && r.roundOff)} aria-pressed={!mic} aria-label={mic ? 'Mute' : 'Unmute'} onClick={() => setMic(!mic)}>
          <Icon name="mic" size={20} />
        </button>
        <button type="button" className={cx(r.round, r.dark, !cam && r.roundOff)} aria-pressed={!cam} aria-label={cam ? 'Camera off' : 'Camera on'} onClick={() => setCam(!cam)}>
          <Icon name="video" size={20} />
        </button>
        <button type="button" className={cx(r.round, r.dark, panel && r.roundActive)} aria-pressed={panel} aria-label="Notes" onClick={() => setPanel(!panel)}>
          <Icon name="edit" size={20} />
        </button>
        <button type="button" className={cx('label-md', r.leave)} onClick={() => setLeaving(true)}>
          <Icon name="phone" size={20} /> Leave
        </button>
      </div>

      <Dialog
        open={leaving}
        onClose={() => setLeaving(false)}
        width={440}
        title="Leave the interview?"
        description="Only leave once the interviewer has closed the call."
        footer={
          <>
            <Button onClick={() => setLeaving(false)}>Stay</Button>
            <Button variant="primary" onClick={onLeave}>
              Leave and get my debrief
            </Button>
          </>
        }
      >
        <p className="body-sm text-secondary">{agreed ? 'KAI will read the transcript and your notes and prepare a private debrief.' : 'No transcript was kept, so KAI will work from your notes and a few quick questions.'}</p>
      </Dialog>
    </div>
  );
}

/* ── Debrief ── */
type ActId = 'thanks' | 'prep' | 'mock' | 'watch';
function Debrief({ info, kept, notes, onExit }: { info: RoomInfo; kept: boolean; notes: string; onExit: () => void }) {
  const navigate = useNavigate();
  const pace = useKaiPace(900);
  const [ready, setReady] = useState(false);
  const [picked, setPicked] = useState<ActId[]>(['thanks', 'prep', 'watch']);
  const [done, setDone] = useState(false);
  const [showT, setShowT] = useState(false);
  const [turns, setTurns] = useState<{ id: number; me: string; kai: string }[]>([]);
  useEffect(() => {
    pace.say(() => setReady(true), 1400);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const acts: { id: ActId; label: string; why: string }[] = [
    { id: 'thanks', label: `Send a thank-you note to ${info.interviewer.name}`, why: 'Sent through the placement office within 24 hours; you check it first' },
    { id: 'prep', label: 'Add Tech 2 prep to my study plan', why: `${info.nextPrep.length} sessions before the result: system design, DP, thinking aloud` },
    { id: 'mock', label: 'Practise the questions I found hard', why: 'A mock interview on the two-transaction problem and scaling' },
    { id: 'watch', label: 'Watch for the result and tell me', why: 'The placement office replies within 5 working days' },
  ];
  const toggle = (id: ActId) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  const confirm = () => {
    if (picked.includes('prep'))
      learn.addTasks(info.nextPrep.map((p, i) => ({ id: `iv-prep-${Date.now()}-${i}`, title: p.title, iso: ['2026-12-08', '2026-12-09', '2026-12-10'][i] ?? '2026-12-10', time: '18:00', mins: p.mins, kind: 'other' as const, kai: true })));
    if (picked.includes('watch')) campus.addWatch({ id: `watch-${info.ivId}`, label: `${info.company} ${info.round} result`, kind: 'status', until: 'Mon 14 Dec', created: 'Mon 7 Dec', topic: 'career' });
    if (picked.includes('thanks')) notify('student', { icon: 'send', title: `Thank-you note queued · ${info.interviewer.name}`, meta: 'The placement office forwards it to Goldman Sachs', to: '/student/placements?tab=interviews' });
    notify('student', { icon: 'check', title: `Interview debrief saved · ${info.company}`, meta: `${picked.length} follow-ups done by KAI · private to you`, to: '/student/placements?tab=interviews' });
    setDone(true);
    if (picked.includes('mock')) window.setTimeout(() => navigate('/student/placements/mock-interview?company=goldman'), 1800);
  };

  const onType = (t: string) => {
    const l = t.toLowerCase();
    const kai = /two|transaction|dp|stock/.test(l)
      ? info.asked[2].better ?? ''
      : /scale|design|queue|redis/.test(l)
        ? info.asked[4].better ?? ''
        : /result|when|hear/.test(l)
          ? info.told[0]
          : 'I can only answer from this interview’s transcript and your notes. Try asking about a question they asked, or what to prepare next.';
    setTurns((v) => [...v, { id: Date.now(), me: t, kai }]);
  };

  return (
    <AgentWorkspace
      variant="page"
      title="Interview debrief with KAI"
      context={`${info.company} · ${info.round} · ${kept ? `from the ${info.minutes}-minute transcript and your notes` : 'from your notes'} · private to you`}
      onExit={onExit}
      exitLabel="Interviews"
      exitHint="Back to Interviews"
      steps={['Read the interview', 'How it went', 'Follow-ups', 'Done']}
      current={done ? 3 : ready ? 2 : 0}
      rail={{
        source: kept ? `Meet transcript (${info.interviewer.name} agreed) and your private notes` : 'Your private notes',
        tiles: kept
          ? [
              { label: 'Minutes', value: String(info.minutes) },
              { label: 'You spoke', value: `${info.talk.youPct}%` },
            ]
          : [{ label: 'Notes', value: notes.trim() ? 'Yes' : 'None' }],
        rulesTitle: 'KAI follows',
        rules: [
          { text: `Private to you; never sent to ${info.company} or the placement office`, tag: 'Privacy', tone: 'success' },
          { text: 'Feedback on how you did, not a prediction of the result', tag: 'Honest', tone: 'warning' },
          { text: 'Nothing is sent until you confirm', tag: 'Guardrail', tone: 'ai' },
          { text: 'Transcript deleted after 30 days', tag: 'Retention', tone: 'neutral' },
        ],
      }}
      composer={ready ? { placeholder: 'Ask about your interview, e.g. “how do I answer the two-transaction one?”', onSend: onType } : false}
      scrollKey={`${ready}-${done}-${turns.length}-${showT}`}
    >
      <AgentThread>
        {!ready ? (
          <KaiMsg>
            <p className="body-md text-primary">{kept ? `Reading the ${info.minutes}-minute transcript and your notes…` : 'Reading your notes…'}</p>
          </KaiMsg>
        ) : kept ? (
          <>
            <KaiMsg>
              <p className="body-md text-primary">
                Here’s your private debrief for the {info.company} {info.round.toLowerCase()} with {info.interviewer.name}. It’s feedback on how you did, not a guess at the result.
              </p>
              <KaiBullets items={info.summary} />
            </KaiMsg>

            <KaiMsg>
              <AgentResult title="Scorecard" meta="From the transcript · out of 5 · each with what you actually said">
                <ul className={r.rubric}>
                  {info.rubric.map((x) => (
                    <li key={x.skill}>
                      <div className={r.rubricHead}>
                        <span className="label-md text-primary">{x.skill}</span>
                        <Badge tone={x.score >= 4 ? 'success' : x.score >= 3 ? 'info' : 'warning'}>{x.score} / 5</Badge>
                        <span className="body-xs text-tertiary tabular">at {x.at}</span>
                      </div>
                      <p className="body-xs text-secondary">{x.evidence}</p>
                      <p className="body-xs text-primary">
                        <strong>Next time:</strong> {x.tip}
                      </p>
                    </li>
                  ))}
                </ul>
              </AgentResult>
              <AgentStats
                items={[
                  { label: 'You spoke', value: `${info.talk.youPct}%`, tone: 'brand' },
                  { label: 'Average answer', value: info.talk.avgAnswer },
                  { label: 'Filler words', value: info.talk.fillers, tone: info.talk.fillers > 5 ? 'warning' : 'success' },
                  { label: 'Questions you asked', value: info.talk.questionsYouAsked },
                ]}
              />
            </KaiMsg>

            <KaiMsg>
              <AgentResult title={`Questions they asked · ${info.asked.length}`} meta="What you said, what worked, what to add">
                <ol className={r.asked}>
                  {info.asked.map((a) => (
                    <li key={a.at}>
                      <p className="label-md text-primary">
                        {a.q} <span className="body-xs text-tertiary tabular">· {a.at}</span>
                      </p>
                      <p className="body-xs text-secondary">You: {a.yourGist}</p>
                      <p className="body-xs text-success">Worked: {a.strong}</p>
                      {a.add && <p className="body-xs text-warning">Add: {a.add}</p>}
                      {a.better && <p className={cx('body-xs text-primary', r.better)}>Stronger answer: {a.better}</p>}
                    </li>
                  ))}
                </ol>
              </AgentResult>
              <AgentResult title="What they told you">
                <KaiBullets items={info.told} />
              </AgentResult>
              <button type="button" className={cx('label-sm', r.tToggle)} onClick={() => setShowT((v) => !v)} aria-expanded={showT}>
                <Icon name={showT ? 'chevron-up' : 'chevron-down'} size={14} /> {showT ? 'Hide' : 'Show'} transcript
              </button>
              {showT && (
                <ol className={r.transcript}>
                  {info.transcript.map((l) => (
                    <li key={l.at}>
                      <span className="body-xs text-tertiary tabular">{l.at}</span>
                      <span className="label-sm text-primary">{l.who === 'them' ? info.interviewer.name : 'You'}</span>
                      <span className="body-sm text-secondary">{l.text}</span>
                    </li>
                  ))}
                </ol>
              )}
            </KaiMsg>
          </>
        ) : (
          <KaiMsg>
            <p className="body-md text-primary">No transcript was kept, so there’s no scorecard this time. {notes.trim() ? 'From your notes:' : 'You didn’t take notes either, so here’s what I’d still do.'}</p>
            {notes.trim() && <p className={cx('body-sm text-secondary', r.better)}>{notes.trim()}</p>}
            <AgentNote tone="warning">Next time, tick “Keep a transcript” in the lobby. If the interviewer says no, a few notes during the call still help.</AgentNote>
          </KaiMsg>
        )}

        {ready && !done && (
          <KaiMsg>
            <p className="body-md text-primary">Here’s what I can do next. I ticked what matters most; change anything, then confirm. Nothing is sent before that.</p>
            <div className={gs.chips} role="group" aria-label="Follow-ups">
              {acts.map((a) => (
                <Chip key={a.id} toggle on={picked.includes(a.id)} suggested={a.id !== 'mock'} label={a.label} reason={a.why} onClick={() => toggle(a.id)} />
              ))}
            </div>
            {picked.includes('thanks') && (
              <AgentResult title={`Thank-you note to ${info.interviewer.name}`} meta="Draft · via the placement office">
                <p className={cx('body-sm text-primary', r.draft)}>{info.thankYou}</p>
              </AgentResult>
            )}
            <div className={gs.actions}>
              <Button variant="primary" icon="check" disabled={!picked.length} onClick={confirm}>
                {picked.length ? `Confirm ${picked.length} ${picked.length === 1 ? 'follow-up' : 'follow-ups'}` : 'Pick a follow-up'}
              </Button>
            </div>
          </KaiMsg>
        )}

        {turns.map((t) => (
          <Fragment key={t.id}>
            <MeMsg>{t.me}</MeMsg>
            <KaiMsg>
              <p className="body-md text-primary">{t.kai}</p>
            </KaiMsg>
          </Fragment>
        ))}

        {done && (
          <AgentSuccess
            title="Follow-ups done"
            actions={
              <>
                <Button variant="primary" onClick={onExit}>
                  Back to Interviews
                </Button>
                <Button to="/student/study-plan">Open my study plan</Button>
              </>
            }
          >
            {[
              picked.includes('thanks') && 'Thank-you note queued with the placement office',
              picked.includes('prep') && `${info.nextPrep.length} prep sessions added to your plan (Tue 8 to Thu 10 Dec, 18:00)`,
              picked.includes('watch') && 'Watching for the result; it’s in Settings › KAI',
              picked.includes('mock') && 'Opening a mock interview on the hard questions…',
            ]
              .filter(Boolean)
              .join(' · ')}
            . Your debrief stays private to you.
          </AgentSuccess>
        )}
      </AgentThread>
    </AgentWorkspace>
  );
}
