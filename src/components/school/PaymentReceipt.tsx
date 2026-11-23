import React, { useState } from 'react';
import { Printer } from 'lucide-react';
import { Card, Field, PillBadge, inputClass } from '../common/Ui';
import { useSchool } from '../../context/SchoolContext';
import type { PaymentReceiptData, SchoolFeeInvoice } from '../../data/provider';

function money(value: number): string {
  return `Rs ${Math.round(value).toLocaleString('en-PK')}`;
}

const METHODS = ['Cash', 'Bank transfer', 'JazzCash', 'Easypaisa'];

export function PaymentReceipt({
  invoice,
  onClose,
  onRecorded,
}: {
  invoice: SchoolFeeInvoice;
  onClose: () => void;
  onRecorded?: (receipt: PaymentReceiptData) => void;
}) {
  const school = useSchool();
  const [amount, setAmount] = useState(String(invoice.balance));
  const [method, setMethod] = useState('Cash');
  const [reference, setReference] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<PaymentReceiptData | null>(null);

  const numericAmount = Number(amount);
  const valid = Number.isFinite(numericAmount) && numericAmount > 0 && numericAmount <= invoice.balance + 0.01;
  const newBalance = valid ? Math.max(0, Math.round((invoice.balance - numericAmount) * 100) / 100) : invoice.balance;

  async function submit() {
    if (!valid) {
      setError('Enter an amount between Rs 1 and the outstanding balance.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const result = await school.recordPayment({ invoiceId: invoice.id, amount: numericAmount, method, reference });
      setReceipt(result);
      onRecorded?.(result);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The payment could not be recorded.');
    } finally {
      setBusy(false);
    }
  }

  if (receipt) {
    return (
      <Card data-testid="payment-receipt" className="border border-[var(--color-school,var(--color-school))]/30">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--color-school-strong,var(--color-school-strong))]">
              Payment receipt
            </p>
            <p className="mt-1 font-display text-[22px] font-medium text-ink">{receipt.payment.number}</p>
            <p className="mt-0.5 text-xs text-copy-muted">{receipt.payment.date} · Received by {receipt.payment.receivedBy}</p>
          </div>
          <PillBadge tone="success">{receipt.payment.status}</PillBadge>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
          <div>
            <dt className="text-copy-faint">Student</dt>
            <dd className="mt-0.5 font-medium text-ink">{receipt.studentName}</dd>
          </div>
          <div>
            <dt className="text-copy-faint">Guardian</dt>
            <dd className="mt-0.5 font-medium text-ink">{receipt.guardianName}</dd>
          </div>
          <div>
            <dt className="text-copy-faint">Invoice</dt>
            <dd className="mt-0.5 font-medium text-ink">{receipt.invoice.number} · {receipt.invoice.period}</dd>
          </div>
          <div>
            <dt className="text-copy-faint">Method</dt>
            <dd className="mt-0.5 font-medium text-ink">{receipt.payment.method} · {receipt.payment.reference}</dd>
          </div>
          <div>
            <dt className="text-copy-faint">Amount received</dt>
            <dd className="mt-0.5 font-medium tabular-nums text-ink">{money(receipt.payment.amount)}</dd>
          </div>
          <div>
            <dt className="text-copy-faint">Balance after payment</dt>
            <dd data-testid="receipt-new-balance" className="mt-0.5 font-medium tabular-nums text-ink">{money(receipt.newBalance)}</dd>
          </div>
        </dl>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            data-testid="payment-print"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-full border border-line-strong px-4 py-2 text-xs font-medium text-ink transition hover:bg-muted-surface"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden />
            Print receipt
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-[var(--color-school-strong,var(--color-school-strong))] px-4 py-2 text-xs font-medium text-on-brand transition hover:opacity-90"
          >
            Done
          </button>
        </div>
      </Card>
    );
  }

  return (
    <Card data-testid="payment-panel" className="border border-[var(--color-school,var(--color-school))]/30">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-medium text-ink">Record payment · {invoice.number}</h2>
          <p className="mt-0.5 text-xs text-copy-muted">
            {invoice.studentName} · {invoice.className} · {invoice.period}
          </p>
        </div>
        <p className="text-xs text-copy-muted">
          Outstanding{' '}
          <span data-testid="payment-current-balance" className="font-medium tabular-nums text-ink">{money(invoice.balance)}</span>
        </p>
      </div>
      <form
        className="grid gap-4 sm:grid-cols-3"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <Field label="Amount (Rs)" htmlFor="school-payment-amount">
          <input
            id="school-payment-amount"
            data-testid="payment-amount"
            type="number"
            min={1}
            max={invoice.balance}
            step="any"
            required
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            className={inputClass}
          />
        </Field>
        <Field label="Method" htmlFor="school-payment-method">
          <select
            id="school-payment-method"
            data-testid="payment-method"
            value={method}
            onChange={(event) => setMethod(event.target.value)}
            className={inputClass}
          >
            {METHODS.map((option) => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
        </Field>
        <Field label="Reference" htmlFor="school-payment-reference" hint="Optional transaction or cheque reference.">
          <input
            id="school-payment-reference"
            data-testid="payment-reference"
            type="text"
            value={reference}
            onChange={(event) => setReference(event.target.value)}
            className={inputClass}
          />
        </Field>
        <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-3">
          <p className="text-xs text-copy-muted">
            Balance after payment{' '}
            <span data-testid="payment-new-balance" className="font-medium tabular-nums text-ink">{money(newBalance)}</span>
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-line-strong px-4 py-2 text-xs font-medium text-copy-muted transition hover:bg-muted-surface"
            >
              Cancel
            </button>
            <button
              type="submit"
              data-testid="payment-submit"
              disabled={busy || !valid}
              className="rounded-full bg-[var(--color-school-strong,var(--color-school-strong))] px-4 py-2 text-xs font-medium text-on-brand transition hover:opacity-90 disabled:opacity-60"
            >
              {busy ? 'Recording…' : 'Record payment'}
            </button>
          </div>
        </div>
        {error ? (
          <p role="alert" className="text-xs text-critical sm:col-span-3">{error}</p>
        ) : null}
      </form>
    </Card>
  );
}
