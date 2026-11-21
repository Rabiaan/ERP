/** Moves a single active pill between items using a shared layout id. */
import { useId, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { useMotionOrigin } from './MotionProvider';
import { motionTransition } from './tokens';

export function SlidingIndicator({
  items,
  activeId,
  onSelect,
  layoutId,
  label,
}: {
  items: Array<{ id: string; label: string; icon?: ReactNode }>;
  activeId: string;
  onSelect: (id: string) => void;
  layoutId?: string;
  label: string;
}) {
  const generatedId = useId();
  const { reduced } = useMotionOrigin();

  return (
    <div role="tablist" aria-label={label} className="flex flex-wrap gap-1 rounded-full bg-muted-surface p-1">
      {items.map((item) => {
        const active = item.id === activeId;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onSelect(item.id)}
            className="relative isolate rounded-full px-3 py-2 text-xs font-medium text-copy-muted transition-colors aria-selected:text-ink"
          >
            {active ? (
              <motion.span
                layoutId={layoutId ?? `indicator-${generatedId}`}
                className="absolute inset-0 -z-10 rounded-full bg-raised shadow-elevated"
                transition={motionTransition('snappy', reduced)}
              />
            ) : null}
            <span className="relative flex items-center gap-2">
              {item.icon}
              {item.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
