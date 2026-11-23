import React from 'react';
import { Card, PillBadge } from '../common/Ui';
import type { AdminAuditEvent } from '../../data/accountsModel';

function formatAt(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });
}

export function AuditDiffViewer({ event }: { event: AdminAuditEvent }) {
  const before = event.before ?? {};
  const after = event.after ?? {};
  const keys = [...new Set([...Object.keys(before), ...Object.keys(after)])];
  const created = event.before === null;
  const removed = event.after === null;

  return (
    <Card className="bg-muted-surface p-4 shadow-none" >
      <div data-testid="audit-diff" className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <PillBadge tone="info">{event.action}</PillBadge>
          <span className="text-xs font-medium text-ink">{event.summary}</span>
        </div>
        <p className="text-[11px] text-copy-faint">
          {event.actor} · {formatAt(event.at)} · {event.entity} {event.entityId}
        </p>
        {created ? (
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-copy-faint">Created with</p>
            <ul className="m-0 list-none space-y-1 p-0">
              {keys.map((key) => (
                <li key={key} className="flex items-center justify-between gap-3 rounded-[10px] bg-surface px-3 py-2 text-xs">
                  <span className="text-copy-muted">{key}</span>
                  <span className="font-medium text-ink">{after[key]}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : removed ? (
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-copy-faint">Removed values</p>
            <ul className="m-0 list-none space-y-1 p-0">
              {keys.map((key) => (
                <li key={key} className="flex items-center justify-between gap-3 rounded-[10px] bg-surface px-3 py-2 text-xs">
                  <span className="text-copy-muted">{key}</span>
                  <span className="font-medium text-critical-strong line-through">{before[key]}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-[12px] bg-surface">
            <table className="w-full min-w-[420px] border-collapse text-left">
              <caption className="sr-only">Before and after values for {event.summary}</caption>
              <thead>
                <tr>
                  <th scope="col" className="px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-copy-faint">Field</th>
                  <th scope="col" className="px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-copy-faint">Before</th>
                  <th scope="col" className="px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-copy-faint">After</th>
                </tr>
              </thead>
              <tbody>
                {keys.map((key) => {
                  const hadBefore = key in before;
                  const hasAfter = key in after;
                  const changed = hadBefore && hasAfter && before[key] !== after[key];
                  return (
                    <tr key={key} className="border-t border-line">
                      <th scope="row" className="px-3 py-2 text-xs font-medium text-ink">{key}</th>
                      <td className="px-3 py-2 text-xs text-copy-muted">
                        {hadBefore ? before[key] : <span className="text-copy-faint">not set</span>}
                      </td>
                      <td className="px-3 py-2 text-xs">
                        {hasAfter ? (
                          <span className={changed ? 'rounded-[8px] bg-[color-mix(in_oklab,var(--color-accounts-rose,var(--color-accounts-rose))_10%,white)] px-2 py-0.5 font-medium text-ink' : 'text-ink-soft'}>
                            {after[key]}
                          </span>
                        ) : (
                          <span className="text-copy-faint">removed</span>
                        )}
                        {changed ? <span className="sr-only"> (changed)</span> : null}
                        {!hadBefore && hasAfter ? <span className="sr-only"> (added)</span> : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Card>
  );
}
