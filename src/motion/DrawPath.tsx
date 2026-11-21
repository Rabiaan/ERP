/** Draws SVG paths once on mount and renders them immediately under reduced motion. */
import { motion } from 'motion/react';
import { useMotionOrigin } from './MotionProvider';
import { motionTransition } from './tokens';

export function DrawPath({
  d,
  stroke = 'var(--primary)',
  strokeWidth = 2,
  className = '',
  delay = 0,
}: {
  d: string;
  stroke?: string;
  strokeWidth?: number;
  className?: string;
  delay?: number;
}) {
  const { reduced } = useMotionOrigin();
  const transition = { ...motionTransition('slow', reduced), delay: reduced ? 0 : delay };

  return (
    <svg className={className} viewBox="0 0 320 80" fill="none" aria-hidden>
      <motion.path
        d={d}
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        initial={{ pathLength: reduced ? 1 : 0, opacity: reduced ? 1 : 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={transition}
      />
    </svg>
  );
}
