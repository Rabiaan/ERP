import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { MotionConfig, useReducedMotion } from 'motion/react';

export interface MotionOrigin {
  x: number;
  y: number;
  element: HTMLElement | null;
}

interface MotionContextValue {
  origin: MotionOrigin;
  reduced: boolean;
  setOriginFromEvent: (event: { clientX: number; clientY: number; currentTarget: EventTarget | null }) => void;
  setOriginFromElement: (element: HTMLElement | null) => void;
}

const MotionContext = createContext<MotionContextValue | undefined>(undefined);

function centerOf(element: HTMLElement | null): { x: number; y: number } {
  if (!element) return { x: 0, y: 0 };
  const rect = element.getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

function initialOrigin(): MotionOrigin {
  if (typeof window === 'undefined') return { x: 0, y: 0, element: null };
  return { x: window.innerWidth / 2, y: window.innerHeight / 2, element: null };
}

export function MotionProvider({ children }: { children: ReactNode }) {
  const [origin, setOrigin] = useState<MotionOrigin>(initialOrigin);
  const reducedMotion = useReducedMotion();

  const setOriginFromElement = useCallback((element: HTMLElement | null) => {
    const point = centerOf(element);
    setOrigin({ ...point, element });
  }, []);

  const setOriginFromEvent = useCallback<MotionContextValue['setOriginFromEvent']>((event) => {
    const element = event.currentTarget instanceof HTMLElement ? event.currentTarget : null;
    setOrigin({ x: event.clientX, y: event.clientY, element });
  }, []);

  const value = useMemo(
    () => ({ origin, reduced: Boolean(reducedMotion), setOriginFromEvent, setOriginFromElement }),
    [origin, reducedMotion, setOriginFromEvent, setOriginFromElement],
  );

  return (
    <MotionConfig reducedMotion="user">
      <MotionContext.Provider value={value}>{children}</MotionContext.Provider>
    </MotionConfig>
  );
}

export function useMotionOrigin(): MotionContextValue {
  const context = useContext(MotionContext);
  if (!context) throw new Error('useMotionOrigin must be used within a MotionProvider');
  return context;
}
