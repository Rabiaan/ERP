/** An interruptible, focus-safe drawer that slides from an edge and returns focus to its origin. */
import { useEffect, useId, useRef, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { useMotionOrigin } from './MotionProvider';
import { motionTransition } from './tokens';
import { useEscape, useLocalOriginStyle, useOverlayFocus } from './helpers';
import { X } from 'lucide-react';

export function SideDrawer({
  open,
  onClose,
  title,
  description,
  side = 'right',
  width = '420px',
  children,
  footer,
  anchorRef,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  side?: 'left' | 'right';
  width?: string;
  children: ReactNode;
  footer?: ReactNode;
  anchorRef?: RefObject<HTMLElement | null>;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const restoreRef = useRef<HTMLElement | null>(null);
  const titleId = useId();
  const { origin, reduced } = useMotionOrigin();
  const originStyle = useLocalOriginStyle(panelRef);

  useEffect(() => {
    if (open) {
      const originElement = anchorRef?.current ?? origin.element;
      restoreRef.current = originElement?.isConnected ? originElement : (document.activeElement as HTMLElement | null);
    }
  }, [open, origin.element, anchorRef]);

  useOverlayFocus(open, panelRef, restoreRef);
  useEscape(open, onClose);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence initial={false}>
      {open ? (
        <div className="fixed inset-0 z-[80]">
          <motion.div
            className="absolute inset-0 bg-scrim"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={motionTransition('fast', reduced)}
            onClick={onClose}
            aria-hidden
          />
          <motion.div
            ref={panelRef}
            data-testid="drawer-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            className={`absolute inset-y-0 ${side === 'right' ? 'right-0' : 'left-0'} flex max-w-full flex-col border-line bg-raised shadow-floating ${side === 'right' ? 'border-l' : 'border-r'}`}
            style={{ width, maxWidth: '100vw', ...originStyle, transformOrigin: 'var(--motion-origin-x) var(--motion-origin-y)' }}
            initial={{ opacity: 0, x: reduced ? 0 : side === 'right' ? '100%' : '-100%' }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: reduced ? 0 : side === 'right' ? '100%' : '-100%' }}
            transition={motionTransition('soft', reduced)}
          >
            <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-4">
              <div className="min-w-0">
                <h2 id={titleId} className="font-display text-base font-medium text-ink">{title}</h2>
                {description ? <p className="mt-0.5 text-xs text-copy-muted">{description}</p> : null}
              </div>
              <button
                type="button"
                data-testid="drawer-close"
                onClick={onClose}
                aria-label="Close drawer"
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-copy-faint transition-colors hover:bg-violet-surface hover:text-ink"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-6">{children}</div>
            {footer ? <div className="border-t border-line bg-soft px-6 py-4">{footer}</div> : null}
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
