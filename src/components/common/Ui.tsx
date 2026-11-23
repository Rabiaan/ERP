import React, { useEffect, useId, type MouseEvent, type ReactNode } from 'react';
import { AlertCircle, Inbox, LoaderCircle, LockKeyhole, X } from 'lucide-react';
import { cn } from '../../lib/utils';
import { useAuth } from '../../context/AuthContext';

export function Card({
  children,
  className,
  as: Tag = 'section',
  ...props
}: React.HTMLAttributes<HTMLElement> & {
  children: ReactNode;
  as?: 'section' | 'div' | 'article';
}) {
  return (
    <Tag {...props} className={cn('rounded-card bg-surface p-5 shadow-elevated', className)}>
      {children}
    </Tag>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
  eyebrow,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  eyebrow?: string;
}) {
  return (
    <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow ? (
          <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-copy-faint">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="font-display text-[28px] font-medium leading-tight tracking-[-0.02em] text-ink sm:text-[32px]">
          {title}
        </h1>
        {subtitle ? <p className="mt-1 max-w-2xl text-sm text-copy-muted">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2 text-ink">{actions}</div> : null}
    </header>
  );
}

export function PrimaryLink({
  to,
  children,
  className,
}: {
  to: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <a
      href={to}
      className={cn(
        'inline-flex h-12 items-center justify-center rounded-full bg-ink px-6 text-sm font-medium text-canvas transition hover:bg-ink-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink',
        className,
      )}
    >
      {children}
    </a>
  );
}

export function HeroCard({
  eyebrow,
  title,
  value,
  note,
  cta,
  progress,
  className,
}: {
  eyebrow: string;
  title: string;
  value: string | number;
  note?: string;
  cta?: { label: string; href: string };
  progress?: { value: number; max: number };
  className?: string;
}) {
  const max = progress?.max ?? 100;
  const pct = max > 0 ? Math.min(100, Math.round(((progress?.value ?? 0) / max) * 100)) : 0;
  return (
    <Card
      className={cn(
        'relative overflow-hidden bg-gradient-to-br from-primary-lilac to-brand p-6 text-on-primary',
        className,
      )}
    >
      <div className="pointer-events-none absolute -right-12 -top-16 h-52 w-52 rounded-full bg-on-primary/12" />
      <div className="relative flex h-full flex-col">
        <p className="text-xs font-medium text-on-primary/80">{eyebrow}</p>
        <p className="mt-1 text-sm text-on-primary/75">{title}</p>
        <p className="mt-5 font-display text-[44px] font-medium leading-none tabular-nums">
          {value}
          {progress ? <span className="text-[26px] text-on-primary/70"> / {max}</span> : null}
        </p>
        {note ? <p className="mt-2 text-xs text-on-primary/80">{note}</p> : null}
        {progress ? (
          <div
            className="mt-5 h-3.5 w-full overflow-hidden rounded-full bg-[repeating-linear-gradient(135deg,color-mix(in_oklab,var(--color-on-primary)_38%,transparent)_0_1.5px,transparent_1.5px_5px)] bg-on-primary/20"
            role="progressbar"
            aria-valuenow={progress.value}
            aria-valuemin={0}
            aria-valuemax={max}
            aria-label={`${title} progress`}
          >
            <div className="h-full rounded-full bg-on-primary" style={{ width: `${pct}%` }} />
          </div>
        ) : null}
        {cta ? (
          <a
            href={cta.href}
            className="mt-6 inline-flex h-11 w-fit items-center justify-center rounded-full bg-ink px-5 text-xs font-medium text-canvas transition hover:bg-ink-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-primary"
          >
            {cta.label}
          </a>
        ) : null}
      </div>
    </Card>
  );
}

export function KpiCard({
  label,
  value,
  hint,
  href,
}: {
  label: string;
  value: string | number;
  hint?: string;
  href?: string;
}) {
  const content = (
    <>
      <p className="text-[13px] font-medium text-copy-muted">{label}</p>
      <p className="mt-3 font-display text-[36px] font-medium leading-none tabular-nums text-ink">
        {value}
      </p>
      {hint ? <p className="mt-2 text-[11px] text-copy-faint">{hint}</p> : null}
    </>
  );
  return href ? (
    <a href={href} className="block rounded-card bg-surface p-5 shadow-elevated transition hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
      {content}
    </a>
  ) : (
    <Card>{content}</Card>
  );
}

export function StatePanel({
  kind = 'empty',
  title,
  message,
  action,
}: {
  kind?: 'loading' | 'empty' | 'error' | 'denied' | 'future';
  title: string;
  message?: string;
  action?: ReactNode;
}) {
  const icon = {
    loading: <LoaderCircle className="h-6 w-6 animate-spin" aria-hidden />,
    empty: <Inbox className="h-6 w-6" aria-hidden />,
    error: <AlertCircle className="h-6 w-6" aria-hidden />,
    denied: <LockKeyhole className="h-6 w-6" aria-hidden />,
    future: <Inbox className="h-6 w-6" aria-hidden />,
  }[kind];
  return (
    <div
      role={kind === 'error' ? 'alert' : 'status'}
      className={cn(
        'flex min-h-[220px] flex-col items-center justify-center gap-3 rounded-card p-8 text-center',
        kind === 'future'
          ? 'border border-dashed border-line-strong bg-[repeating-linear-gradient(135deg,color-mix(in_oklab,var(--color-ink)_5%,transparent)_0_1.5px,transparent_1.5px_5px)]'
          : 'bg-surface shadow-elevated',
      )}
    >
      <div
        className={cn(
          'grid h-11 w-11 place-items-center rounded-full',
          kind === 'error' ? 'bg-critical-soft text-critical' : 'bg-brand-soft text-brand',
        )}
      >
        {icon}
      </div>
      <div>
        <p className="text-sm font-medium text-ink">{title}</p>
        {message ? <p className="mt-1 max-w-md text-xs text-copy-muted">{message}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div data-testid="not-found-page" className="mx-auto max-w-xl px-4 py-16">
      <StatePanel
        kind="empty"
        title="Page not found"
        message="The page you requested is not part of this workspace."
        action={<PrimaryLink to="/">Go to home</PrimaryLink>}
      />
    </div>
  );
}

export function PillBadge({
  children,
  tone = 'neutral',
}: {
  children: ReactNode;
  tone?: 'neutral' | 'success' | 'warning' | 'danger' | 'info';
}) {
  const tones = {
    neutral: 'bg-brand-soft text-brand-hover',
    success: 'bg-ok-soft text-ok',
    warning: 'bg-caution-soft text-caution-strong',
    danger: 'bg-critical-soft text-critical-strong',
    info: 'bg-inform-soft text-inform',
  } as const;
  return (
    <span className={cn('inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-medium capitalize', tones[tone])}>
      {children}
    </span>
  );
}

export function toneForStatus(status: unknown): 'neutral' | 'success' | 'warning' | 'danger' | 'info' {
  const value = String(status ?? '').toLowerCase();
  if (['active', 'approved', 'paid', 'succeeded', 'up', "on track", 'valid', 'posted', 'complete'].includes(value)) {
    return 'success';
  }
  if (['pending', 'draft', 'processing', 'queued', 'probation', 'upcoming', 'expiring soon'].includes(value)) {
    return 'warning';
  }
  if (['failed', 'rejected', 'archived', 'suspended', 'expired', 'down', 'behind', 'disabled'].includes(value)) {
    return 'danger';
  }
  if (['inspect', 'support', 'running'].includes(value)) return 'info';
  return 'neutral';
}

export interface GridColumn<T> {
  key: string;
  header: ReactNode;
  render?: (row: T) => ReactNode;
  className?: string;
}

export function DataGrid<T>({
  columns,
  rows,
  keyFor,
  onRowClick,
  sort,
  onSort,
  emptyTitle = 'Nothing here yet',
  emptyMessage = 'New records will appear here once they are added.',
}: {
  columns: GridColumn<T>[];
  rows: T[];
  keyFor?: (row: T, index: number) => string;
  onRowClick?: (row: T, index: number, event: MouseEvent<HTMLTableRowElement>) => void;
  sort?: { key: string; dir: 'asc' | 'desc' };
  onSort?: (key: string) => void;
  emptyTitle?: string;
  emptyMessage?: string;
}) {
  if (!rows.length) return <StatePanel title={emptyTitle} message={emptyMessage} />;
  return (
    <div
      role="region"
      aria-label="Table scroll area"
      tabIndex={0}
      className="w-full overflow-x-auto rounded-panel bg-muted-surface"
    >
      <table className="w-full min-w-[640px] border-collapse text-left">
        <thead>
          <tr>
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className="whitespace-nowrap px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.1em] text-copy-faint"
              >
                {onSort && column.key !== 'actions' && column.key !== 'select' ? (
                  <button
                    type="button"
                    onClick={() => onSort(column.key)}
                    className="inline-flex items-center gap-1 rounded px-1 py-0.5 transition hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
                    aria-label={`Sort by ${typeof column.header === 'string' ? column.header : column.key}`}
                  >
                    {column.header}
                    <span aria-hidden className="text-[9px]">
                      {sort?.key === column.key ? (sort.dir === 'asc' ? '▲' : '▼') : '↕'}
                    </span>
                  </button>
                ) : (
                  column.header
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr
              key={keyFor?.(row, index) ?? String((row as { id?: unknown }).id ?? index)}
              onClick={onRowClick ? (event) => onRowClick(row, index, event) : undefined}
              className={cn('border-t border-line', onRowClick ? 'cursor-pointer transition-colors hover:bg-violet-surface/50' : '')}
            >
              {columns.map((column) => (
                <td key={column.key} className={cn('px-4 py-3 text-xs text-ink-soft align-middle', column.className)}>
                  {column.render ? column.render(row) : formatCell((row as Record<string, unknown>)[column.key])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function formatCell(value: unknown): ReactNode {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (value instanceof Array) return value.join(', ');
  if (typeof value === 'object') {
    if ('name' in (value as object)) return String((value as { name: unknown }).name);
    return JSON.stringify(value);
  }
  return String(value);
}

export function Field({
  label,
  hint,
  children,
  htmlFor,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  htmlFor?: string;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-xs font-medium text-ink-soft">
        {label}
      </label>
      {children}
      {hint ? <p className="text-[11px] text-copy-faint">{hint}</p> : null}
    </div>
  );
}

export const inputClass =
  'h-11 w-full rounded-[14px] border border-line-strong bg-surface px-3.5 text-sm text-ink outline-none transition placeholder:text-copy-faint focus:border-primary-lilac focus:ring-2 focus:ring-primary-lilac/25';

export function Modal({
  open,
  title,
  onClose,
  children,
  wide = false,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  const titleId = useId();
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-scrim p-0 backdrop-blur-[2px] sm:items-center sm:p-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={cn(
          'max-h-[90vh] w-full overflow-y-auto rounded-t-card bg-surface p-5 shadow-floating sm:rounded-card',
          wide ? 'sm:max-w-3xl' : 'sm:max-w-lg',
        )}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 id={titleId} className="font-display text-lg font-medium">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-soft text-copy-muted hover:bg-primary-100"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function PermissionGate({
  permission,
  children,
  fallback,
}: {
  permission: string | string[];
  children: ReactNode;
  fallback?: ReactNode;
}) {
  const { can, canAny } = useAuth();
  const allowed = Array.isArray(permission) ? canAny(permission) : can(permission);
  if (!allowed) {
    return fallback ?? <StatePanel kind="denied" title="Permission denied" message="You do not have access to this area." />;
  }
  return <>{children}</>;
}

export function Toolbar({ children }: { children: ReactNode }) {
  return <div className="mb-4 flex flex-wrap items-center gap-2">{children}</div>;
}

export function SearchInput({
  value,
  onChange,
  placeholder = 'Search…',
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <input
      type="search"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      aria-label={placeholder}
      className={cn(inputClass, 'h-10 max-w-xs rounded-full bg-surface/80')}
    />
  );
}
