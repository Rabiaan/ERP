/** Expands content from the last clicked origin and folds it back on exit. */
import { useRef, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useMotionOrigin } from './MotionProvider';
import { motionTransition } from './tokens';
import { useLocalOriginStyle } from './helpers';

export function ExpandFromOrigin({
  open,
  children,
  className = '',
}: {
  open: boolean;
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { reduced } = useMotionOrigin();
  const originStyle = useLocalOriginStyle(ref);

  return (
    <AnimatePresence initial={false}>
      {open ? (
        <motion.div
          ref={ref}
          className={className}
          style={{ ...originStyle, transformOrigin: 'var(--motion-origin-x) var(--motion-origin-y)' }}
          initial={{ opacity: 0, scale: reduced ? 1 : 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: reduced ? 1 : 0.94 }}
          transition={motionTransition('base', reduced)}
        >
          {children}
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
