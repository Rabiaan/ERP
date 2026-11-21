/** Anchors a small surface to its trigger, expanding from the click origin. */
import { useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { useMotionOrigin } from './MotionProvider';
import { motionTransition } from './tokens';
import { useEscape, useLocalOriginStyle, useOutsideClick } from './helpers';

export function Popover({
  open,
  onClose,
  anchorRef,
  children,
  align = 'start',
  className = '',
  role = 'dialog',
}: {
  open: boolean;
  onClose: () => void;
  anchorRef: RefObject<HTMLElement | null>;
  children: ReactNode;
  align?: 'start' | 'end';
  className?: string;
  role?: 'dialog' | 'menu';
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const { reduced } = useMotionOrigin();
  const originStyle = useLocalOriginStyle(panelRef);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const refs = [anchorRef, panelRef];

  useEscape(open, onClose);
  useOutsideClick(open, onClose, refs);

  useLayoutEffect(() => {
    if (!open) return;
    const anchor = anchorRef.current;
    const panel = panelRef.current;
    if (!anchor || !panel) return;
    const rect = anchor.getBoundingClientRect();
    const panelRect = panel.getBoundingClientRect();
    const left = align === 'end' ? rect.right - panelRect.width : rect.left;
    setPosition({
      top: Math.min(rect.bottom + 8, window.innerHeight - panelRect.height - 8),
      left: Math.max(8, Math.min(left, window.innerWidth - panelRect.width - 8)),
    });
  }, [open, anchorRef, align]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence initial={false}>
      {open ? (
        <motion.div
          ref={panelRef}
          role={role}
          tabIndex={-1}
          className={`fixed z-[95] rounded-panel border border-line bg-raised p-1.5 shadow-floating ${className}`}
          style={{ top: position.top, left: position.left, ...originStyle, transformOrigin: 'var(--motion-origin-x) var(--motion-origin-y)' }}
          initial={{ opacity: 0, scale: reduced ? 1 : 0.96, y: reduced ? 0 : -4 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: reduced ? 1 : 0.96, y: reduced ? 0 : -4 }}
          transition={motionTransition('fast', reduced)}
        >
          {children}
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
