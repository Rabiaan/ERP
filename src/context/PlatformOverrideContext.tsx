import React, { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { endAccessSession, startAccessSession, type AccessMode, type ModuleKey } from '../data/provider';

export interface OverrideState {
  sessionId: string;
  clientId: string;
  clientName: string;
  moduleKey: ModuleKey;
  mode: AccessMode;
  reason: string;
  startedAt: string;
}

interface OverrideContextValue {
  state: OverrideState | null;
  start: (input: {
    clientId: string;
    clientName: string;
    moduleKey: ModuleKey;
    mode: AccessMode;
    reason: string;
  }) => Promise<void>;
  stop: () => Promise<void>;
}

const STORAGE_KEY = 'lilac-platform-override';
const OverrideContext = createContext<OverrideContextValue | undefined>(undefined);

export function getActiveOverride(): OverrideState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as OverrideState) : null;
  } catch {
    return null;
  }
}

export function PlatformOverrideProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<OverrideState | null>(getActiveOverride);

  const persist = useCallback((next: OverrideState | null) => {
    setState(next);
    if (typeof window === 'undefined') return;
    if (next) window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    else window.sessionStorage.removeItem(STORAGE_KEY);
  }, []);

  const start = useCallback<OverrideContextValue['start']>(
    async (input) => {
      const session = await startAccessSession(input);
      persist({
        sessionId: session.id,
        clientId: input.clientId,
        clientName: input.clientName,
        moduleKey: input.moduleKey,
        mode: input.mode,
        reason: input.reason,
        startedAt: session.startedAt,
      });
    },
    [persist],
  );

  const stop = useCallback<OverrideContextValue['stop']>(async () => {
    const current = state;
    persist(null);
    if (current) await endAccessSession(current.sessionId);
  }, [persist, state]);

  const value = useMemo(() => ({ state, start, stop }), [state, start, stop]);
  return <OverrideContext.Provider value={value}>{children}</OverrideContext.Provider>;
}

export function usePlatformOverride(): OverrideContextValue {
  const context = useContext(OverrideContext);
  if (!context) throw new Error('usePlatformOverride must be used within a PlatformOverrideProvider');
  return context;
}
