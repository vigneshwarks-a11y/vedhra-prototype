import { useEffect, useRef, useState } from 'react';
import { Icon } from '@/components/Icon';
import m from './micButton.module.css';

/* Minimal typing for the Web Speech API (not in lib.dom for every TS target) */
type SpeechResultList = ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((e: { resultIndex: number; results: SpeechResultList }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};
const Speech = (): (new () => Recognition) | undefined => {
  if (typeof window === 'undefined') return undefined;
  const w = window as unknown as Record<string, unknown>;
  return (w.SpeechRecognition ?? w.webkitSpeechRecognition) as (new () => Recognition) | undefined;
};

/**
 * Speak instead of typing: fills the composer with what you say (Web Speech API, Indian English) while you talk.
 * Nothing is sent by the mic itself: you read the text, change it if needed, and press Send.
 */
export function MicButton({ value, onChange, disabled, lang = 'en-IN' }: { value: string; onChange: (text: string) => void; disabled?: boolean; lang?: string }) {
  const [on, setOn] = useState(false);
  const [note, setNote] = useState('');
  const rec = useRef<Recognition | null>(null);
  const base = useRef('');
  const latest = useRef(onChange);
  latest.current = onChange;

  useEffect(() => () => rec.current?.stop(), []);
  useEffect(() => {
    if (!note) return;
    const t = window.setTimeout(() => setNote(''), 3200);
    return () => window.clearTimeout(t);
  }, [note]);

  const toggle = () => {
    if (on) {
      rec.current?.stop();
      return;
    }
    const Ctor = Speech();
    if (!Ctor) {
      setNote('Voice input needs Chrome, Edge or Safari. Type your message instead.');
      return;
    }
    const r = new Ctor();
    r.lang = lang;
    r.interimResults = true;
    r.continuous = false;
    base.current = value.trim();
    r.onresult = (e) => {
      let said = '';
      for (let i = 0; i < e.results.length; i++) said += e.results[i][0].transcript;
      latest.current([base.current, said.trim()].filter(Boolean).join(' '));
    };
    r.onerror = (e) =>
      setNote(
        e.error === 'not-allowed' || e.error === 'service-not-allowed'
          ? 'Microphone is blocked. Allow it in your browser settings.'
          : e.error === 'no-speech'
            ? 'Didn’t catch that. Tap the mic and try again.'
            : 'Voice input stopped. Try again or type instead.',
      );
    r.onend = () => setOn(false);
    rec.current = r;
    try {
      r.start();
      setOn(true);
    } catch {
      setNote('Voice input could not start. Type your message instead.');
    }
  };

  return (
    <span className={m.wrap}>
      <button
        type="button"
        className={m.mic}
        data-on={on || undefined}
        aria-pressed={on}
        aria-label={on ? 'Stop listening' : 'Speak your message'}
        title={on ? 'Stop listening' : 'Speak your message'}
        disabled={disabled}
        onClick={toggle}
      >
        <Icon name={on ? 'pause' : 'mic'} size={16} />
      </button>
      {on && (
        <span className={`body-xs ${m.live}`} role="status">
          <span className={m.dot} aria-hidden="true" />
          Listening…
        </span>
      )}
      {note && !on && (
        <span className={`body-xs ${m.note}`} role="status">
          {note}
        </span>
      )}
    </span>
  );
}
