import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';

/** What the floating KAI Launcher shows on the current page (Figma KAI Launcher 45:264). */
export type LauncherConfig = {
  /** Subtitle under "Ask KAI" in the expanded box, e.g. "About Attendance" */
  context: string;
  /** Exactly two page-specific prompts */
  suggestions: [string, string];
  /**
   * Height in px of a sticky bottom action bar / panel footer on this page.
   * The collapsed pill lifts above it: bottom = offset + 16 + 24 (DESIGN §7 launcher behaviour).
   */
  offset?: number;
  /** When set, the launcher pill runs this instead of expanding (e.g. Service & Support opens its Raise a request panel). */
  onOpen?: () => void;
  /** Label for onOpen in the Ask KAI window's “What I can do here” list. Without one, onOpen is the page's Raise a request. */
  openLabel?: string;
  /** Hide the floating pill on this page (KAI home has its own ask box). */
  hidden?: boolean;
};

type KaiContextValue = {
  /** Text in the top-bar command bar */
  query: string;
  setQuery: (q: string) => void;
  inputRef: RefObject<HTMLInputElement>;
  /** Ask KAI panel (22) */
  panelOpen: boolean;
  /** The question the panel is answering, if any */
  panelQuestion: string | null;
  /** Open the Ask KAI panel. With a question, the panel shows the answer to it. */
  openPanel: (question?: string) => void;
  /** Text to place in the composer (not sent), e.g. "About “Session 15 notes”: ". Changes on every prefill() call. */
  panelPrefill: { text: string; n: number } | null;
  /** Open Ask KAI with the composer pre-filled, for the person to finish the question. */
  prefill: (text: string) => void;
  closePanel: () => void;
  /**
   * Use this from any screen for prompt chips / "Ask KAI" actions.
   * Opens the Ask KAI panel with the question. Nothing is ever sent to students from here.
   */
  ask: (prompt: string) => void;
  /** Page override for the launcher, set with useKaiLauncher(). null = route default. */
  launcher: LauncherConfig | null;
  setLauncher: (c: LauncherConfig | null) => void;
};

const KaiContext = createContext<KaiContextValue | null>(null);

export function KaiProvider({ children }: { children: ReactNode }) {
  const [query, setQuery] = useState('');
  const [panelOpen, setPanelOpen] = useState(false);
  const [panelQuestion, setPanelQuestion] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [launcher, setLauncher] = useState<LauncherConfig | null>(null);
  const [panelPrefill, setPanelPrefill] = useState<{ text: string; n: number } | null>(null);

  const openPanel = useCallback((question?: string) => {
    setPanelQuestion(question?.trim() ? question.trim() : null);
    setPanelOpen(true);
  }, []);
  const closePanel = useCallback(() => setPanelOpen(false), []);
  const prefill = useCallback((text: string) => {
    setPanelQuestion(null);
    setPanelPrefill((p) => ({ text, n: (p?.n ?? 0) + 1 }));
    setPanelOpen(true);
  }, []);
  /* “About “…”: ” prompts (from a session or resource) are pre-filled for the person to finish, not sent. */
  const ask = useCallback((prompt: string) => (/^About “[^”]*”:\s*$/.test(prompt) ? prefill(prompt) : openPanel(prompt)), [openPanel, prefill]);

  const value = useMemo(
    () => ({ query, setQuery, inputRef, panelOpen, panelQuestion, openPanel, closePanel, ask, launcher, setLauncher, panelPrefill, prefill }),
    [query, panelOpen, panelQuestion, openPanel, closePanel, ask, launcher, panelPrefill, prefill],
  );
  return <KaiContext.Provider value={value}>{children}</KaiContext.Provider>;
}

export function useKai() {
  const ctx = useContext(KaiContext);
  if (!ctx) throw new Error('useKai must be used inside <KaiProvider>');
  return ctx;
}

/**
 * Set the KAI Launcher's context line and two prompts for this page, and lift the pill above a
 * sticky action bar (`offset` = bar height in px). Resets to the route default on unmount.
 * Pass a stable object (module constant or useMemo).
 */
export function useKaiLauncher(config: LauncherConfig) {
  const { setLauncher } = useKai();
  const key = JSON.stringify(config);
  const onOpen = config.onOpen;
  useEffect(() => {
    setLauncher({ ...(JSON.parse(key) as LauncherConfig), onOpen });
    return () => setLauncher(null);
  }, [key, onOpen, setLauncher]);
}
