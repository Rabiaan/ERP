import { AlertCircle, Check, Circle, LoaderCircle } from 'lucide-react';
import type { ProvisioningJob } from '../../data/provider';
import { PillBadge } from '../common/Ui';

function tone(status: ProvisioningJob['status']): 'neutral' | 'success' | 'warning' | 'danger' | 'info' {
  if (status === 'complete') return 'success';
  if (status === 'failed') return 'danger';
  if (status === 'running') return 'info';
  if (status === 'queued') return 'warning';
  return 'neutral';
}

function stepIcon(status: string) {
  if (status === 'complete') return <Check className="h-3.5 w-3.5" aria-hidden />;
  if (status === 'failed') return <AlertCircle className="h-3.5 w-3.5" aria-hidden />;
  if (status === 'running') return <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden />;
  return <Circle className="h-3.5 w-3.5" aria-hidden />;
}

export function ProvisioningTimeline({ job, compact = false }: { job?: ProvisioningJob; compact?: boolean }) {
  if (!job) return <p className="text-xs text-copy-muted">No provisioning job selected.</p>;
  const backoffMinutes = 2 ** Math.max(0, job.attempts - 1);
  return (
    <div data-testid="provisioning-timeline" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium text-ink">{job.clientName}</span>
          <span className="text-xs capitalize text-copy-muted">{job.moduleKey}</span>
          <PillBadge tone={tone(job.status)}>{job.status}</PillBadge>
        </div>
        <span className="text-[11px] tabular-nums text-copy-muted" data-testid="job-attempts">
          Attempt {job.attempts} / {job.maxAttempts}
        </span>
      </div>
      <ol className="space-y-2">
        {job.steps.map((item, index) => (
          <li key={item.key} className="flex gap-3">
            <div className="flex flex-col items-center">
              <span
                className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ${
                  item.status === 'complete'
                    ? 'bg-ok-soft text-ok'
                    : item.status === 'failed'
                      ? 'bg-critical-soft text-critical'
                      : item.status === 'running'
                        ? 'bg-inform-soft text-inform'
                        : 'bg-muted-surface text-copy-faint'
                }`}
              >
                {stepIcon(item.status)}
              </span>
              {index < job.steps.length - 1 ? <span className="my-1 w-px flex-1 bg-line" aria-hidden /> : null}
            </div>
            <div className={`min-w-0 flex-1 ${compact ? 'pb-1' : 'pb-2'}`}>
              <p className="text-xs font-medium text-ink">{item.label}</p>
              <p className="mt-0.5 text-[11px] text-copy-muted">{item.detail}</p>
            </div>
          </li>
        ))}
      </ol>
      {job.status === 'failed' ? (
        <p className="rounded-panel bg-critical-soft px-3 py-2 text-[11px] text-critical-strong">
          Automatic retry backoff is {backoffMinutes} minute{backoffMinutes === 1 ? '' : 's'} after attempt {job.attempts}; maximum {job.maxAttempts} attempts.
        </p>
      ) : null}
    </div>
  );
}
