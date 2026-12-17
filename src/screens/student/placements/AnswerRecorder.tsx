import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { cx } from './parts';
import r from './answerRecorder.module.css';

/** Words interviewers notice when they repeat: counted per answer for the Delivery score */
const FILLERS = /\b(um+|uh+|erm|like|you know|basically|actually|kind of|sort of|i mean)\b/g;
export const fillerCount = (text: string) => (text.toLowerCase().match(FILLERS) ?? []).length;

type Rec = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};
const SpeechRec = (): (new () => Rec) | undefined => {
  const w = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/**
 * Speak (or speak on camera) one interview answer. Uses the browser's speech recognition for a live transcript and,
 * in video mode, the camera for a self-view only: nothing is uploaded or recorded. When the student stops, the
 * transcript and its length go back for grading. If the browser can't transcribe, the student types instead.
 */
export function AnswerRecorder({ video, onDone }: { video?: boolean; onDone: (text: string, secs: number) => void }) {
  const Ctor = SpeechRec();
  const [state, setState] = useState<'idle' | 'live' | 'error'>(Ctor ? 'idle' : 'error');
  const [err, setErr] = useState(Ctor ? '' : 'This browser can’t turn speech into text. Type your answer below instead (Chrome and Edge support it).');
  const [finalText, setFinalText] = useState('');
  const [interim, setInterim] = useState('');
  const [secs, setSecs] = useState(0);
  const recRef = useRef<Rec | null>(null);
  const startRef = useRef(0);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const finalRef = useRef('');

  // Camera self-view for video mode (stays on this device)
  useEffect(() => {
    if (!video || !navigator.mediaDevices?.getUserMedia) return;
    let stopped = false;
    navigator.mediaDevices
      .getUserMedia({ video: true, audio: false })
      .then((s) => {
        if (stopped) return s.getTracks().forEach((t) => t.stop());
        streamRef.current = s;
        if (videoRef.current) videoRef.current.srcObject = s;
      })
      .catch(() => setErr((e) => e || 'Camera blocked. You can still answer by voice.'));
    return () => {
      stopped = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, [video]);

  useEffect(() => {
    if (state !== 'live') return;
    const id = window.setInterval(() => setSecs((Date.now() - startRef.current) / 1000), 250);
    return () => window.clearInterval(id);
  }, [state]);

  useEffect(() => () => recRef.current?.stop(), []);

  const start = () => {
    if (!Ctor) return;
    const rec = new Ctor();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = 'en-IN';
    rec.onresult = (e) => {
      let fin = '';
      let mid = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) fin += res[0].transcript + ' ';
        else mid += res[0].transcript;
      }
      if (fin) {
        finalRef.current += fin;
        setFinalText(finalRef.current);
      }
      setInterim(mid);
    };
    rec.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        setErr('Microphone blocked. Allow it in the browser bar, or type your answer below.');
        setState('error');
      }
    };
    rec.onend = () => {
      // Chrome stops after silence; keep listening until the student presses Done
      if (recRef.current === rec && startRef.current) {
        try {
          rec.start();
        } catch {
          /* already started */
        }
      }
    };
    recRef.current = rec;
    finalRef.current = '';
    setFinalText('');
    setInterim('');
    startRef.current = Date.now();
    setSecs(0);
    try {
      rec.start();
      setState('live');
    } catch {
      setErr('Couldn’t start the microphone. Type your answer below instead.');
      setState('error');
    }
  };

  const finish = () => {
    const rec = recRef.current;
    const took = (Date.now() - startRef.current) / 1000;
    startRef.current = 0;
    recRef.current = null;
    rec?.stop();
    const text = `${finalRef.current} ${interim}`.replace(/\s+/g, ' ').trim();
    if (!text) {
      setState('idle');
      setErr('I didn’t catch anything. Check the microphone and try again, or type below.');
      return;
    }
    onDone(text, Math.max(took, 1));
  };

  return (
    <div className={r.box}>
      {video && (
        <div className={r.stage}>
          <video ref={videoRef} className={r.video} autoPlay muted playsInline aria-label="Your camera, visible only to you" />
          <span className={cx('label-sm', r.self)}>You · only you see this</span>
        </div>
      )}
      <div className={r.bar}>
        {state === 'live' ? (
          <>
            <span className={r.dot} aria-hidden="true" />
            <span className="label-md text-primary tabular">{mmss(secs)}</span>
            <span className="body-xs text-tertiary">Listening… take your time; aim for 1 to 2 minutes</span>
            <Button variant="primary" icon="check" onClick={finish} className={r.go}>
              Done answering
            </Button>
          </>
        ) : (
          <>
            <Icon name={video ? 'video' : 'mic'} size={16} />
            <span className="body-sm text-secondary">{state === 'error' ? 'Voice not available here' : 'Press Start, then answer out loud.'}</span>
            {state !== 'error' && (
              <Button variant="primary" icon="mic" onClick={start} className={r.go}>
                Start answering
              </Button>
            )}
          </>
        )}
      </div>
      {(finalText || interim) && (
        <p className={cx('body-sm text-primary', r.live)} aria-live="polite">
          {finalText}
          <span className="text-tertiary">{interim}</span>
        </p>
      )}
      {err && <p className="body-xs text-warning">{err}</p>}
      <p className="body-xs text-tertiary">Speech is turned into text in your browser. Audio and video aren’t saved or sent anywhere.</p>
    </div>
  );
}
