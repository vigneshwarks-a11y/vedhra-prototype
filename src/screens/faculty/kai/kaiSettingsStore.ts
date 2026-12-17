import { useCallback, useEffect, useState } from 'react';
import {
  defaultWritingStyle,
  memories as defaultMemories,
  permissions as defaultPermissions,
  type Memory,
  type PermissionId,
  type WritingStyle,
} from '@/data/kaiSettings.sample';

/**
 * KAI settings, kept in this browser only (localStorage). Nothing here is sent anywhere.
 * "sendWithoutReview" is forced off on every load and write: it is locked by product rule (DESIGN §2).
 */
export type KaiSettingsState = {
  personalise: boolean;
  permissions: Record<PermissionId, boolean>;
  memories: Memory[];
  writingStyle: WritingStyle;
};

const KEY = 'vedhra.kaiSettings.v2';

const defaults: KaiSettingsState = {
  personalise: true,
  permissions: Object.fromEntries(defaultPermissions.map((p) => [p.id, p.on])) as Record<PermissionId, boolean>,
  memories: defaultMemories,
  writingStyle: defaultWritingStyle,
};

function sanitize(s: KaiSettingsState): KaiSettingsState {
  return { ...s, permissions: { ...s.permissions, sendWithoutReview: false } };
}

function load(): KaiSettingsState {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return defaults;
    const p = JSON.parse(raw) as Partial<KaiSettingsState>;
    return sanitize({
      personalise: typeof p.personalise === 'boolean' ? p.personalise : defaults.personalise,
      permissions: { ...defaults.permissions, ...(p.permissions ?? {}) },
      memories: Array.isArray(p.memories) ? p.memories : defaults.memories,
      writingStyle: p.writingStyle ?? defaults.writingStyle,
    });
  } catch {
    return defaults;
  }
}

export function useKaiSettings() {
  const [state, setState] = useState<KaiSettingsState>(load);

  useEffect(() => {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(sanitize(state)));
    } catch {
      /* storage unavailable: settings last for this visit only */
    }
  }, [state]);

  const update = useCallback((patch: Partial<KaiSettingsState> | ((s: KaiSettingsState) => Partial<KaiSettingsState>)) => {
    setState((s) => sanitize({ ...s, ...(typeof patch === 'function' ? patch(s) : patch) }));
  }, []);

  return [state, update] as const;
}
