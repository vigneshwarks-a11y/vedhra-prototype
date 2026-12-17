import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Portal settings from the profile menu (Figma F01a 95:12470): Portal, View, Brand, Semester phase.
 * Saved in this browser. `?phase=setup|teaching|closure` in the URL also sets the phase (DESIGN §10 Home phases).
 */
export type Phase = 'setup' | 'teaching' | 'closure';
export type PortalKind = 'student' | 'faculty' | 'admin' | 'alumni';
export type ViewMode = 'auto' | 'mobile' | 'desktop';
export type Brand = 'ku' | 'smu' | 'kj';

/** `account: 'new'`: a faculty member's first login, before anything is set up (Home shows the setup steps). */
export type Account = 'existing' | 'new';
export type PortalSettings = { portal: PortalKind; view: ViewMode; brand: Brand; phase: Phase; account: Account };

type PortalContextValue = PortalSettings & {
  set: <K extends keyof PortalSettings>(key: K, value: PortalSettings[K]) => void;
};

const STORAGE_KEY = 'vedhra.portal.v1';
const defaults: PortalSettings = { portal: 'faculty', view: 'auto', brand: 'ku', phase: 'teaching', account: 'existing' };
const phases: Phase[] = ['setup', 'teaching', 'closure'];

function load(): PortalSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? { ...defaults, ...(JSON.parse(raw) as Partial<PortalSettings>), portal: 'faculty' } : defaults;
  } catch {
    return defaults;
  }
}

const PortalContext = createContext<PortalContextValue | null>(null);

export function PortalProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<PortalSettings>(load);
  const { search } = useLocation();

  // ?phase= in the URL wins (shareable links to each Home phase)
  useEffect(() => {
    const p = new URLSearchParams(search).get('phase') as Phase | null;
    if (p && phases.includes(p)) setSettings((s) => (s.phase === p ? s : { ...s, phase: p }));
    // ?stage=new shows a new faculty member's first login (shareable link for the demo)
    const st = new URLSearchParams(search).get('stage');
    if (st === 'new' || st === 'existing') setSettings((s) => (s.account === st ? s : { ...s, account: st }));
  }, [search]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      /* storage unavailable: settings last for this visit only */
    }
  }, [settings]);

  const set = useCallback(<K extends keyof PortalSettings>(key: K, value: PortalSettings[K]) => {
    setSettings((s) => ({ ...s, [key]: value }));
  }, []);

  const value = useMemo(() => ({ ...settings, set }), [settings, set]);
  return <PortalContext.Provider value={value}>{children}</PortalContext.Provider>;
}

export function usePortal() {
  const ctx = useContext(PortalContext);
  if (!ctx) throw new Error('usePortal must be used inside <PortalProvider>');
  return ctx;
}
