export type MotionPreset = 'fast' | 'base' | 'slow' | 'snappy' | 'soft';

export const motionDuration = {
  fast: 0.16,
  base: 0.26,
  slow: 0.42,
} as const;

export const motionEase = [0.2, 0.8, 0.2, 1] as const;

export const motionSpring = {
  snappy: { type: 'spring', stiffness: 420, damping: 34 },
  soft: { type: 'spring', stiffness: 260, damping: 30 },
} as const;

export function motionTransition(preset: 'fast' | 'base' | 'slow' | 'snappy' | 'soft' = 'base', reduced = false) {
  if (reduced) return { duration: 0.01, ease: motionEase } as const;
  if (preset === 'snappy' || preset === 'soft') return motionSpring[preset];
  return { duration: motionDuration[preset], ease: motionEase } as const;
}
