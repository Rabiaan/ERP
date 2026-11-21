import { useEffect, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Eye, ShieldCheck } from 'lucide-react';
import { usePlatformOverride } from '../../context/PlatformOverrideContext';
import { useMotionOrigin, motionTransition } from '../../motion';
import { moduleName } from '../../data/provider';

function elapsedLabel(startedAt: string): string {
  const started = new Date(startedAt).getTime();
  if (!Number.isFinite(started)) return '00:00';
  const seconds = Math.max(0, Math.floor((Date.now() - started) / 1000));
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

export function AuditedMark() {
  const { state } = usePlatformOverride();
  if (state?.mode !== 'support') return null;
  return <span className="audited-mark" aria-label="Audited action">audited</span>;
}

export function OverrideBanner() {
  const { state, stop } = usePlatformOverride();
  const { reduced } = useMotionOrigin();
  const navigate = useNavigate();
  const [nowTick, setNowTick] = useState(0);

  useEffect(() => {
    if (!state) return;
    const timer = window.setInterval(() => setNowTick((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [state]);

  const inspect = state?.mode === 'inspect';
  return (
    <AnimatePresence initial={false}>
      {state ? (
        <motion.div
          data-testid="override-banner"
          data-mode={state.mode}
          className="mt-4 overflow-hidden"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={motionTransition('base', reduced)}
        >
          <div
            className={`mb-0 flex flex-col gap-3 rounded-panel border px-4 py-3 sm:flex-row sm:items-center sm:justify-between ${
              inspect ? 'border-inform bg-inform-soft' : 'border-caution bg-caution-soft'
            }`}
          >
            <motion.div
              className="flex min-w-0 items-start gap-3"
              initial={{ y: reduced ? 0 : -8 }}
              animate={{ y: 0 }}
              transition={motionTransition('base', reduced)}
            >
              {inspect ? (
                <Eye className="mt-0.5 h-5 w-5 shrink-0 text-inform" aria-hidden />
              ) : (
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-caution-strong" aria-hidden />
              )}
              <div className="min-w-0">
                <p className="text-sm font-medium text-ink" data-testid="override-message">
                  {inspect
                    ? `Inspecting ${state.clientName}, read-only`
                    : `Support mode · ${state.clientName} / ${moduleName(state.moduleKey)}`}
                </p>
                <p className="mt-0.5 break-words text-xs text-ink-soft">
                  {inspect
                    ? 'Every write action is disabled while you inspect this workspace.'
                    : `Reason: ${state.reason}`}
                </p>
                <p className="mt-1 text-[11px] tabular-nums text-copy-muted" data-testid="override-elapsed" data-tick={nowTick}>
                  {elapsedLabel(state.startedAt)}
                </p>
              </div>
            </motion.div>
            <button
              type="button"
              data-allow-override
              data-testid="override-exit"
              onClick={() => void stop().then(() => navigate('/platform'))}
              className="h-9 shrink-0 self-start rounded-full border border-line bg-raised px-4 text-xs font-medium text-ink transition-colors hover:bg-violet-surface sm:self-auto"
            >
              Exit access
            </button>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

const WRITE_VERBS = /^(add|create|new|edit|delete|remove|save|approve|reject|enable|disable|retry|invite|revoke|suspend|submit|update|record|mark|post|generate|send|impersonate|cancel|reactivate)\b/i;

export function OverrideWriteGuard({ children }: { children: ReactNode }) {
  const { state } = usePlatformOverride();
  const [tooltip, setTooltip] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (state?.mode !== 'inspect') return;
    let timer: number | undefined;
    const handler = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const control = target.closest<HTMLElement>('button, [role="button"], a[href]');
      if (!control) return;
      if (control.closest('[data-allow-override]') || control.closest('[data-testid="override-banner"]')) return;
      const label = `${control.getAttribute('aria-label') ?? ''} ${control.textContent ?? ''}`.trim();
      if (!control.matches('[data-write-action]') && !WRITE_VERBS.test(label)) return;
      event.preventDefault();
      event.stopPropagation();
      const rect = control.getBoundingClientRect();
      setTooltip({ x: rect.left + rect.width / 2, y: rect.top });
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setTooltip(null), 2400);
    };
    document.addEventListener('click', handler, true);
    return () => {
      document.removeEventListener('click', handler, true);
      window.clearTimeout(timer);
    };
  }, [state?.mode]);

  return (
    <>
      {children}
      <AnimatePresence>
        {tooltip ? (
          <motion.div
            role="tooltip"
            data-testid="readonly-tooltip"
            className="pointer-events-none fixed z-[120] -translate-x-1/2 -translate-y-full rounded-xl bg-ink px-3 py-2 text-[11px] font-medium text-canvas shadow-floating"
            style={{ left: tooltip.x, top: Math.max(48, tooltip.y - 8) }}
            initial={{ opacity: 0, y: reducedMotionSafe() ? 0 : 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={motionTransition('fast', reducedMotionSafe())}
          >
            Read-only in Inspect mode — write actions are disabled.
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}

function reducedMotionSafe(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
