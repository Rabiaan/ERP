/** Centers a focus-trapped dialog and scales it from the origin that opened it. */
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { useMotionOrigin } from './MotionProvider';
import { motionTransition } from './tokens';
import { useEscape, useLocalOriginStyle, useOverlayFocus } from './helpers';
import { X } from 'lucide-react';

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const restoreRef = useRef<HTMLElement | null>(null);
  const titleId = useId();
  const { origin, reduced } = useMotionOrigin();
  const originStyle = useLocalOriginStyle(panelRef);

  useEffect(() => {
    if (open) {
      restoreRef.current = origin.element?.isConnected ? origin.element : (document.activeElement as HTMLElement | null);
    }
  }, [open, origin.element]);

  useOverlayFocus(open, panelRef, restoreRef);
  useEscape(open, onClose);

  if (typeof document === 'undefined') return null;

  const widths = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl' } as const;

  return createPortal(
    <AnimatePresence initial={false}>
      {open ? (
        <div className="fixed inset-0 z-[90] flex items-end justify-center p-0 sm:items-center sm:p-6">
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
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            className={`relative max-h-[90vh] w-full overflow-hidden rounded-t-card bg-raised shadow-floating sm:rounded-card ${widths[size]}`}
            style={{ ...originStyle, transformOrigin: 'var(--motion-origin-x) var(--motion-origin-y)' }}
            initial={{ opacity: 0, scale: reduced ? 1 : 0.96, y: reduced ? 0 : 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: reduced ? 1 : 0.96, y: reduced ? 0 : 12 }}
            transition={motionTransition('soft', reduced)}
          >
            <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-4">
              <div className="min-w-0">
                <h2 id={titleId} className="font-display text-base font-medium text-ink">{title}</h2>
                {description ? <p className="mt-0.5 text-xs text-copy-muted">{description}</p> : null}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close dialog"
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-copy-faint transition-colors hover:bg-violet-surface hover:text-ink"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            </div>
            <div className="max-h-[65vh] overflow-y-auto p-6">{children}</div>
            {footer ? <div className="border-t border-line bg-soft px-6 py-4">{footer}</div> : null}
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
