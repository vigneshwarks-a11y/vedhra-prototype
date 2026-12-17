/**
 * Morning brief store, shared by Home (which publishes the brief for the selected date) and the top bar
 * (pill, dropdown, login pop-up and Tune panel). Layout only imports data types from here, never screens.
 *
 * - Content: Home publishes it while it is mounted, so the pill only shows on Home (the only frames with it).
 * - Settings (focus areas, pop-up vs header only, length) persist in this browser (localStorage).
 * - The login pop-up opens once per browser session (sessionStorage), when Home first shows today.
 */
import { useSyncExternalStore } from 'react';
import { BRIEF_AREAS, BRIEF_SHORT_LENGTH, type BriefArea, type BriefItem } from '@/data/homeBrief.sample';

export type BriefSettings = {
  areas: Record<BriefArea, boolean>;
  show: 'login' | 'header';
  length: 'short' | 'detailed';
};

export type BriefContent = {
  kind: 'today' | 'past' | 'future';
  /** e.g. "Tuesday, 24 Nov" */
  longDate: string;
  /** e.g. "Tue 24 Nov" */
  shortDate: string;
  /** Candidate items in priority order; settings decide which show */
  items: BriefItem[];
  /** Day note above the items (holiday, no classes) */
  note?: string;
  /** "9:00" when there is a class today */
  firstClass?: string;
  /** Time the brief was generated or updated, e.g. "08:02" */
  updated: string;
  nextRefresh?: string;
};

const SETTINGS_KEY = 'vedhra.brief.settings';
const SHOWN_KEY = 'vedhra.brief.popup-shown';

export const DEFAULT_SETTINGS: BriefSettings = {
  areas: Object.fromEntries(BRIEF_AREAS.map((a) => [a.id, a.defaultOn])) as Record<BriefArea, boolean>,
  show: 'login',
  length: 'short',
};

function loadSettings(): BriefSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const v = JSON.parse(raw) as Partial<BriefSettings>;
    return {
      areas: { ...DEFAULT_SETTINGS.areas, ...(v.areas ?? {}) },
      show: v.show === 'header' ? 'header' : 'login',
      length: v.length === 'detailed' ? 'detailed' : 'short',
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

type State = { content: BriefContent | null; settings: BriefSettings; popup: boolean; tune: boolean };

let state: State = { content: null, settings: loadSettings(), popup: false, tune: false };
const listeners = new Set<() => void>();

function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function useBriefState() {
  return useSyncExternalStore(subscribe, () => state);
}

function popupAlreadyShown() {
  try {
    return sessionStorage.getItem(SHOWN_KEY) === '1';
  } catch {
    return false;
  }
}

/**
 * Home publishes the brief for its selected date (null when it unmounts). The first time today's brief is
 * published in a session, the login pop-up opens (unless Tune says "Header only").
 */
export function publishBrief(content: BriefContent | null) {
  const patch: Partial<State> = { content };
  // The brief is a card on Home now, so the login pop-up no longer opens
  if (false && content?.kind === 'today' && state.settings.show === 'login' && !popupAlreadyShown()) {
    patch.popup = true;
    try {
      sessionStorage.setItem(SHOWN_KEY, '1');
    } catch {
      /* storage unavailable: the pop-up may show again on the next visit */
    }
  }
  set(patch);
}

export const closeBriefPopup = () => set({ popup: false });
export const openTune = () => set({ popup: false, tune: true });
export const closeTune = () => set({ tune: false });

export function saveBriefSettings(next: BriefSettings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
  } catch {
    /* storage unavailable: applies until reload */
  }
  set({ settings: next });
}

/** Items the brief shows with these settings: focus areas filter, length trims to 3. */
export function visibleItems(content: BriefContent | null, settings: BriefSettings) {
  if (!content) return [];
  const on = content.items.filter((i) => !i.area || settings.areas[i.area]);
  return settings.length === 'short' ? on.slice(0, BRIEF_SHORT_LENGTH) : on;
}

/** "attendance, submissions and your timetable" */
export function sourceList(items: BriefItem[], extra?: string) {
  const all = [...new Set([...items.map((i) => i.source), ...(extra ? [extra] : [])])];
  if (all.length <= 1) return all.join('');
  return `${all.slice(0, -1).join(', ')} and ${all[all.length - 1]}`;
}
