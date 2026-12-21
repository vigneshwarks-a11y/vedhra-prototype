import { useSyncExternalStore } from 'react';
import { campus, type Card, type Topic } from '@/screens/student/campus/campusStore';

/**
 * KAI’s watch layer (spec §4.5, §7). Watches live in the shared campus store; this module decides when a watch
 * message may be shown. Quiet hours (default 23:00–07:00, the student can change them) hold a message until the
 * quiet hours end, except safety and hostel-emergency notices and urgent ones (starts in 15 minutes, due today,
 * a payment or eligibility risk). Every watch message carries its watch, so the chat can offer “Stop watching this”.
 */
export type WatchPrefs = { quiet: boolean; from: string; to: string };
const KEY = 'vedhra.student.kai.watchPrefs';
const DEFAULTS: WatchPrefs = { quiet: true, from: '23:00', to: '07:00' };

let prefs: WatchPrefs = (() => {
  try {
    return { ...DEFAULTS, ...JSON.parse(window.localStorage.getItem(KEY) ?? '{}') };
  } catch {
    return DEFAULTS;
  }
})();
const subs = new Set<() => void>();

export const getWatchPrefs = () => prefs;
export function setWatchPrefs(patch: Partial<WatchPrefs>) {
  prefs = { ...prefs, ...patch };
  try {
    window.localStorage.setItem(KEY, JSON.stringify(prefs));
  } catch {
    /* storage unavailable */
  }
  subs.forEach((f) => f());
}
export function useWatchPrefs() {
  return useSyncExternalStore(
    (f) => (subs.add(f), () => subs.delete(f)),
    () => prefs,
  );
}

const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
/** True when HH:MM falls inside the quiet hours (which may run past midnight). */
export function inQuietHours(time: string, p: WatchPrefs = prefs) {
  if (!p.quiet) return false;
  const t = mins(time);
  const a = mins(p.from);
  const b = mins(p.to);
  return a <= b ? t >= a && t < b : t >= a || t < b;
}
export const quietLabel = (p: WatchPrefs = prefs) => (p.quiet ? `Quiet hours ${p.from}–${p.to}, except safety and hostel emergencies` : 'Quiet hours are off');

/**
 * Post a message from a watch. Skipped if the watch was stopped. A message stamped inside quiet hours is held until
 * they end, unless it’s urgent or about safety.
 */
export function watchPost(watchId: string, topic: Topic, text: string, card?: Card, o: { at: string; urgent?: boolean; safety?: boolean; chips?: string[]; source?: string } = { at: 'Now' }) {
  if (campus.get().watches.find((w) => w.id === watchId)?.stopped) return false;
  let at = o.at;
  let source = o.source;
  const hhmm = at.match(/(\d\d:\d\d)$/)?.[1];
  if (hhmm && !o.urgent && !o.safety && inQuietHours(hhmm)) {
    at = at.replace(hhmm, prefs.to);
    source = `${source ? `${source} · ` : ''}held for quiet hours (came in at ${hhmm})`;
  }
  campus.post({ who: 'kai', topic, text, card, at, source, chips: o.chips, watchId });
  return true;
}

/* Following (R-4.8): a subject the student follows is also a KAI watch in the campus store (Stop watching works there) */
export const followAsStudentWatch = (id: string, title: string) =>
  campus.addWatch({ id: `follow:${id}`, label: title, kind: 'status', created: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), topic: 'general' });
export const unfollowStudentWatch = (id: string) => campus.stopWatch(`follow:${id}`);
