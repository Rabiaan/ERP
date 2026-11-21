/** Crossfades routed content without changing layout geometry during the transition. */
import { type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useMotionOrigin } from './MotionProvider';
import { motionTransition } from './tokens';

export function RouteTransition({
  routeKey,
  children,
  className = '',
}: {
  routeKey: string;
  children: ReactNode;
  className?: string;
}) {
  const { reduced } = useMotionOrigin();

  return (
    <div className={className}>
      <AnimatePresence initial={false} mode="wait">
        <motion.div
          key={routeKey}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={motionTransition('fast', reduced)}
        >
          {children}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
