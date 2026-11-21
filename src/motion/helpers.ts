import { useCallback, useEffect, useLayoutEffect, useState, type CSSProperties, type RefObject } from 'react';
import { useMotionOrigin } from './MotionProvider';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

export function focusableElements(container: HTMLElement | null): HTMLElement[] {
  if (!container) return [];
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (element) => element.offsetParent !== null || element === document.activeElement,
  );
}

export function useLocalOriginStyle<T extends HTMLElement>(ref: RefObject<T | null>): CSSProperties {
  const { origin } = useMotionOrigin();
  const [style, setStyle] = useState<CSSProperties>(() =>
    ({ '--motion-origin-x': '50%', '--motion-origin-y': '50%' }) as CSSProperties,
  );

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const rect = element.getBoundingClientRect();
    const x = rect.width > 0 ? ((origin.x - rect.left) / rect.width) * 100 : 50;
    const y = rect.height > 0 ? ((origin.y - rect.top) / rect.height) * 100 : 50;
    setStyle({
      '--motion-origin-x': `${Math.max(0, Math.min(100, x))}%`,
      '--motion-origin-y': `${Math.max(0, Math.min(100, y))}%`,
    } as CSSProperties);
  }, [ref, origin.x, origin.y]);

  return style;
}

let overlayCount = 0;

export function useOverlayFocus(
  open: boolean,
  containerRef: RefObject<HTMLElement | null>,
  restoreRef?: RefObject<HTMLElement | null>,
) {
  useEffect(() => {
    if (!open) return;
    const restoreTo = restoreRef?.current ?? (document.activeElement as HTMLElement | null);
    overlayCount += 1;
    document.body.style.overflow = 'hidden';
    const frame = requestAnimationFrame(() => {
      const elements = focusableElements(containerRef.current);
      (elements[0] ?? containerRef.current)?.focus();
    });
    const handleTab = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;
      const elements = focusableElements(containerRef.current);
      if (!elements.length) {
        event.preventDefault();
        containerRef.current?.focus();
        return;
      }
      const first = elements[0];
      const last = elements[elements.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', handleTab);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('keydown', handleTab);
      overlayCount = Math.max(0, overlayCount - 1);
      if (overlayCount === 0) document.body.style.overflow = '';
      restoreTo?.focus?.();
    };
  }, [open, containerRef, restoreRef]);
}

export function useEscape(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const handle = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  }, [open, onClose]);
}

export function useOutsideClick(
  open: boolean,
  onClose: () => void,
  refs: Array<RefObject<HTMLElement | null>>,
) {
  const handle = useCallback(
    (event: MouseEvent) => {
      const target = event.target as Node;
      if (refs.some((ref) => ref.current?.contains(target))) return;
      onClose();
    },
    [onClose, refs],
  );

  useEffect(() => {
    if (!open) return;
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, [open, handle]);
}
