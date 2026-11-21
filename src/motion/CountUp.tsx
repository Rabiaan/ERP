/** Animates a value toward its target with an interruptible spring or an instant reduced-motion update. */
import { useEffect } from 'react';
import { animate, motion, useMotionValue, useTransform } from 'motion/react';
import { useMotionOrigin } from './MotionProvider';
import { motionDuration, motionEase } from './tokens';

export function CountUp({
  value,
  format = (input) => Math.round(input).toLocaleString(),
  className = '',
}: {
  value: number;
  format?: (value: number) => string;
  className?: string;
}) {
  const { reduced } = useMotionOrigin();
  const current = useMotionValue(reduced ? value : 0);
  const label = useTransform(current, (latest) => format(latest));

  useEffect(() => {
    if (reduced) {
      current.set(value);
      return;
    }
    const controls = animate(current, value, { duration: motionDuration.slow, ease: motionEase });
    return () => controls.stop();
  }, [current, reduced, value]);

  return <motion.span className={`tabular-nums ${className}`}>{label}</motion.span>;
}
