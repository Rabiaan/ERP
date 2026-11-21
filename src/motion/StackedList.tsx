/** Fans stacked cards out from the click origin and folds them back on close. */
import { useRef, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useMotionOrigin } from './MotionProvider';
import { motionEase, motionDuration } from './tokens';
import { useLocalOriginStyle } from './helpers';

export function StackedList<T extends { id: string }>({
  items,
  open,
  renderItem,
}: {
  items: T[];
  open: boolean;
  renderItem: (item: T, index: number) => ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { origin, reduced } = useMotionOrigin();
  const originStyle = useLocalOriginStyle(ref);

  return (
    <div
      ref={ref}
      className="relative"
      style={{ ...originStyle, transformOrigin: 'var(--motion-origin-x) var(--motion-origin-y)' }}
    >
      <AnimatePresence initial={false}>
        {open
          ? items.map((item, index) => {
              const direction = origin.x < window.innerWidth / 2 ? 1 : -1;
              return (
                <motion.div
                  key={item.id}
                  layout="position"
                  className="mb-2 rounded-panel border border-line bg-raised p-3 shadow-elevated last:mb-0"
                  style={{ transformOrigin: 'var(--motion-origin-x) var(--motion-origin-y)' }}
                  initial={{ opacity: 0, scale: reduced ? 1 : 0.92, x: reduced ? 0 : direction * 12, y: reduced ? 0 : index * 4 }}
                  animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
                  exit={{ opacity: 0, scale: reduced ? 1 : 0.94, x: reduced ? 0 : direction * 8, y: reduced ? 0 : index * 2 }}
                  transition={{ duration: reduced ? 0.01 : motionDuration.base, ease: motionEase, delay: reduced ? 0 : index * 0.035 }}
                >
                  {renderItem(item, index)}
                </motion.div>
              );
            })
          : null}
      </AnimatePresence>
    </div>
  );
}
