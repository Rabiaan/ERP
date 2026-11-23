import React, { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link2, Unlink } from 'lucide-react';
import { motion } from 'motion/react';
import { Card, Field, PillBadge, inputClass } from '../common/Ui';
import { motionTransition, useMotionOrigin } from '../../motion';
import { useAccounts } from '../../context/AccountsContext';
import { useAuth } from '../../context/AuthContext';
import { accountsProvider } from '../../data/accountsModel';

function money(value: number): string {
  return `Rs ${Math.round(value).toLocaleString('en-US')}`;
}

interface Connector {
  id: string;
  d: string;
}

export function BankReconciliation({ bankAccountId }: { bankAccountId?: string }) {
  const { model, scope, run } = useAccounts();
  const auth = useAuth();
  const { reduced } = useMotionOrigin();
  const [selectedBank, setSelectedBank] = useState(bankAccountId ?? model.bankAccounts[0]?.id ?? '');
  const [statementId, setStatementId] = useState<string | null>(null);
  const [ledgerId, setLedgerId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [connectors, setConnectors] = useState<Connector[]>([]);

  const containerRef = useRef<HTMLDivElement>(null);
  const statementRefs = useRef(new Map<string, HTMLButtonElement>());
  const ledgerRefs = useRef(new Map<string, HTMLButtonElement>());

  const statementLines = useMemo(
    () => model.bankStatementLines.filter((line) => line.bankAccountId === selectedBank).sort((a, b) => a.date.localeCompare(b.date)),
    [model.bankStatementLines, selectedBank],
  );
  const ledgerLines = useMemo(
    () => model.bankLedgerLines.filter((line) => line.bankAccountId === selectedBank).sort((a, b) => a.date.localeCompare(b.date)),
    [model.bankLedgerLines, selectedBank],
  );
  const unmatchedCount = statementLines.filter((line) => line.status === 'unmatched').length;
  const canMatch = auth.can('accounts.bank_accounts.match');

  const measure = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    const base = container.getBoundingClientRect();
    const next: Connector[] = [];
    for (const line of statementLines) {
      if (!line.matchedLedgerLineId) continue;
      const from = statementRefs.current.get(line.id);
      const to = ledgerRefs.current.get(line.matchedLedgerLineId);
      if (!from || !to) continue;
      const a = from.getBoundingClientRect();
      const b = to.getBoundingClientRect();
      const x1 = a.right - base.left;
      const y1 = a.top + a.height / 2 - base.top;
      const x2 = b.left - base.left;
      const y2 = b.top + b.height / 2 - base.top;
      const mid = (x1 + x2) / 2;
      next.push({ id: line.id, d: `M ${x1} ${y1} C ${mid} ${y1}, ${mid} ${y2}, ${x2} ${y2}` });
    }
    setConnectors(next);
  }, [statementLines]);

  useLayoutEffect(() => {
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [measure, ledgerLines]);

  const match = () => {
    if (!statementId || !ledgerId) return;
    setError(null);
    setNotice(null);
    try {
      const result = run(() => accountsProvider.matchBankLine(statementId, ledgerId, scope));
      setNotice(`Matched ${result.statementLine.description} to ${result.ledgerLine.journalNumber}.`);
      setStatementId(null);
      setLedgerId(null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not match these lines.');
    }
  };

  const unmatch = (id: string) => {
    setError(null);
    setNotice(null);
    try {
      const result = run(() => accountsProvider.unmatchBankLine(id, scope));
      setNotice(`Unmatched ${result.description}.`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not unmatch this line.');
    }
  };

  const registerRef = (map: React.MutableRefObject<Map<string, HTMLButtonElement>>, id: string) =>
    (element: HTMLButtonElement | null) => {
      if (element) map.current.set(id, element);
      else map.current.delete(id);
    };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="w-full max-w-xs">
          <Field label="Bank account" htmlFor="recon-bank">
            <select
              id="recon-bank"
              data-testid="recon-bank-select"
              value={selectedBank}
              onChange={(event) => {
                setSelectedBank(event.target.value);
                setStatementId(null);
                setLedgerId(null);
              }}
              className={inputClass}
            >
              {model.bankAccounts.map((bank) => (
                <option key={bank.id} value={bank.id}>{bank.name}</option>
              ))}
            </select>
          </Field>
        </div>
        <p role="status" aria-live="polite" data-testid="recon-unmatched-count" className="text-xs font-medium text-copy-muted">
          {unmatchedCount} unmatched statement line{unmatchedCount === 1 ? '' : 's'}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          data-testid="recon-match"
          disabled={!statementId || !ledgerId || !canMatch}
          onClick={match}
          className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-accounts,var(--color-accounts))] px-5 py-2.5 text-xs font-medium text-on-brand transition hover:opacity-90 disabled:opacity-50"
        >
          <Link2 className="h-3.5 w-3.5" aria-hidden />
          Match selected lines
        </button>
        <span className="text-[11px] text-copy-faint">
          Select one statement line and one ledger line with the same amount, then match.
        </span>
      </div>

      {notice ? <p role="status" className="text-xs font-medium text-ok">{notice}</p> : null}
      {error ? <p role="alert" className="rounded-[14px] bg-critical-soft px-4 py-3 text-xs text-critical-strong">{error}</p> : null}

      <div ref={containerRef} className="relative">
        <svg
          data-testid="recon-connector"
          className="pointer-events-none absolute inset-0 z-10 h-full w-full overflow-visible"
          aria-hidden
        >
          {connectors.map((connector) => (
            <motion.path
              key={connector.id}
              d={connector.d}
              fill="none"
              stroke="var(--color-accounts, var(--color-accounts))"
              strokeWidth={2}
              strokeLinecap="round"
              initial={{ pathLength: reduced ? 1 : 0, opacity: reduced ? 1 : 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={motionTransition('slow', reduced)}
            />
          ))}
        </svg>
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="p-4">
            <h3 className="mb-3 px-1 text-sm font-medium text-ink">Bank statement</h3>
            <ul className="m-0 list-none space-y-1.5 p-0">
              {statementLines.map((line) => {
                const matched = line.status === 'matched';
                const selected = statementId === line.id;
                return (
                  <li key={line.id} className="flex items-center gap-1.5">
                    <button
                      type="button"
                      ref={registerRef(statementRefs, line.id)}
                      data-testid="recon-statement-line"
                      data-line-id={line.id}
                      data-reference={line.reference}
                      data-amount={line.amount}
                      data-status={line.status}
                      aria-pressed={selected}
                      disabled={matched}
                      onClick={() => setStatementId(selected ? null : line.id)}
                      className={`flex-1 rounded-[12px] border px-3 py-2 text-left transition ${
                        selected
                          ? 'border-[var(--color-accounts,var(--color-accounts))] bg-[color-mix(in_oklab,var(--color-accounts,var(--color-accounts))_8%,white)]'
                          : 'border-line bg-surface hover:bg-muted-surface'
                      } ${matched ? 'opacity-70' : ''}`}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className="text-[11px] text-copy-faint">{line.date} · {line.reference}</span>
                        <span className="text-xs font-semibold tabular-nums text-ink">{money(line.amount)}</span>
                      </span>
                      <span className="mt-0.5 flex items-center justify-between gap-2">
                        <span className="truncate text-xs text-copy-muted">{line.description}</span>
                        {matched ? <PillBadge tone="success">matched</PillBadge> : <PillBadge tone="warning">unmatched</PillBadge>}
                      </span>
                    </button>
                    {matched ? (
                      <button
                        type="button"
                        data-testid="recon-unmatch"
                        data-line-id={line.id}
                        aria-label={`Unmatch ${line.description}`}
                        disabled={!canMatch}
                        onClick={() => unmatch(line.id)}
                        className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-copy-faint transition hover:bg-critical-soft hover:text-critical disabled:opacity-40"
                      >
                        <Unlink className="h-3.5 w-3.5" aria-hidden />
                      </button>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </Card>
          <Card className="p-4">
            <h3 className="mb-3 px-1 text-sm font-medium text-ink">Book ledger</h3>
            <ul className="m-0 list-none space-y-1.5 p-0">
              {ledgerLines.map((line) => {
                const matched = Boolean(line.matchedStatementLineId);
                const selected = ledgerId === line.id;
                return (
                  <li key={line.id}>
                    <button
                      type="button"
                      ref={registerRef(ledgerRefs, line.id)}
                      data-testid="recon-ledger-line"
                      data-line-id={line.id}
                      data-reference={line.journalNumber}
                      data-amount={line.amount}
                      data-matched={matched}
                      aria-pressed={selected}
                      disabled={matched}
                      onClick={() => setLedgerId(selected ? null : line.id)}
                      className={`w-full rounded-[12px] border px-3 py-2 text-left transition ${
                        selected
                          ? 'border-[var(--color-accounts-rose,var(--color-accounts-rose))] bg-[color-mix(in_oklab,var(--color-accounts-rose,var(--color-accounts-rose))_7%,white)]'
                          : 'border-line bg-surface hover:bg-muted-surface'
                      } ${matched ? 'opacity-70' : ''}`}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className="text-[11px] text-copy-faint">{line.date} · {line.journalNumber}</span>
                        <span className="text-xs font-semibold tabular-nums text-ink">{money(line.amount)}</span>
                      </span>
                      <span className="mt-0.5 flex items-center justify-between gap-2">
                        <span className="truncate text-xs text-copy-muted">{line.memo}</span>
                        {matched ? <PillBadge tone="success">matched</PillBadge> : <PillBadge tone="warning">unmatched</PillBadge>}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
