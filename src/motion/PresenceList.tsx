/** Keeps list gaps animated when items leave and restores them at their original index on Undo. */
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useMotionOrigin } from './MotionProvider';
import { motionTransition } from './tokens';

export function PresenceList<T>({
  items,
  getKey,
  renderItem,
  label,
}: {
  items: T[];
  getKey: (item: T) => string;
  renderItem: (item: T) => ReactNode;
  label: string;
}) {
  const { reduced } = useMotionOrigin();
  const [ordered, setOrdered] = useState<T[]>(items);
  const [removed, setRemoved] = useState<Array<{ key: string; item: T; index: number }>>([]);

  useEffect(() => {
    setOrdered(items);
    setRemoved([]);
  }, [items]);

  const visible = useMemo(
    () => ordered.filter((item) => !removed.some((entry) => entry.key === getKey(item))),
    [ordered, removed, getKey],
  );

  function removeItem(item: T, index: number) {
    setRemoved((current) => [...current, { key: getKey(item), item, index }]);
  }

  function undo() {
    const last = removed[removed.length - 1];
    if (!last) return;
    setOrdered((current) => {
      const next = current.filter((item) => getKey(item) !== last.key);
      next.splice(Math.min(last.index, next.length), 0, last.item);
      return next;
    });
    setRemoved((current) => current.slice(0, -1));
  }

  return (
    <div>
      <ul className="space-y-2" aria-label={label}>
        <AnimatePresence initial={false}>
          {visible.map((item, index) => (
            <motion.li
              layout="position"
              key={getKey(item)}
              className="flex items-center justify-between gap-3 rounded-panel border border-line bg-raised px-3 py-2.5 text-xs text-ink-soft"
              initial={{ opacity: 0, scale: reduced ? 1 : 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: reduced ? 1 : 0.94, x: reduced ? 0 : 18 }}
              transition={motionTransition('base', reduced)}
            >
              <span className="min-w-0 flex-1">{renderItem(item)}</span>
              <button
                type="button"
                onClick={() => removeItem(item, index)}
                className="rounded-full px-2 py-1 text-[11px] font-medium text-copy-muted transition-colors hover:bg-critical-soft hover:text-critical-strong"
              >
                Remove
              </button>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      <button
        type="button"
        onClick={undo}
        disabled={!removed.length}
        className="mt-3 rounded-full border border-line px-3 py-1.5 text-[11px] font-medium text-copy-muted transition-colors hover:bg-violet-surface disabled:cursor-not-allowed disabled:opacity-40"
      >
        Undo {removed.length ? `(${removed.length})` : ''}
      </button>
    </div>
  );
}
