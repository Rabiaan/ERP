import React, { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Field, PermissionGate, PillBadge, inputClass } from '../common/Ui';
import { motionTransition, useMotionOrigin } from '../../motion';
import { useAccounts } from '../../context/AccountsContext';
import { useAuth } from '../../context/AuthContext';
import { accountsProvider, type Journal, type JournalDraftInput } from '../../data/accountsModel';
import { TODAY_KEY } from '../../data/today';

function money(value: number): string {
  return `Rs ${Math.round(value).toLocaleString('en-US')}`;
}

interface EditorLine {
  key: string;
  account_id: string;
  debit: string;
  credit: string;
  memo: string;
}

let lineCounter = 0;
function newLine(): EditorLine {
  lineCounter += 1;
  return { key: `line_${lineCounter}`, account_id: '', debit: '', credit: '', memo: '' };
}

function amount(value: string): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

export function JournalEditor({
  journal = null,
  onPosted,
  onSaved,
}: {
  journal?: Journal | null;
  onPosted?: (journal: Journal) => void;
  onSaved?: (journal: Journal) => void;
}) {
  const { model, scope, run } = useAccounts();
  const auth = useAuth();
  const { reduced } = useMotionOrigin();

  const [date, setDate] = useState(journal?.date ?? TODAY_KEY);
  const [branchId, setBranchId] = useState(journal?.branchId ?? 'br_isb');
  const [reference, setReference] = useState(journal?.reference ?? '');
  const [memo, setMemo] = useState(journal?.memo ?? '');
  const [lines, setLines] = useState<EditorLine[]>(() =>
    journal
      ? journal.lines.map((line) => ({
          key: line.id,
          account_id: line.account_id,
          debit: line.debit ? String(line.debit) : '',
          credit: line.credit ? String(line.credit) : '',
          memo: line.memo,
        }))
      : [newLine(), newLine()],
  );
  const [draftId, setDraftId] = useState<string | null>(journal?.id ?? null);
  const [posted, setPosted] = useState<Journal | null>(journal?.status === 'posted' ? journal : null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const leafAccounts = useMemo(() => model.chartOfAccounts.filter((account) => !account.isGroup), [model.chartOfAccounts]);
  const locked = posted !== null;
  const canCreate = auth.can('accounts.journals.create');
  const canPost = auth.can('accounts.journals.post');

  const totalDebit = lines.reduce((sum, line) => sum + amount(line.debit), 0);
  const totalCredit = lines.reduce((sum, line) => sum + amount(line.credit), 0);
  const difference = totalDebit - totalCredit;
  const balanced = totalDebit === totalCredit && totalDebit > 0;
  const linesValid =
    lines.length >= 2 &&
    lines.every((line) => line.account_id && (amount(line.debit) > 0 || amount(line.credit) > 0) && !(amount(line.debit) > 0 && amount(line.credit) > 0));

  const period = model.fiscalPeriods.find((item) => item.period === date.slice(0, 7));
  const periodOpen = period?.status === 'open';

  const buildInput = (): JournalDraftInput => ({
    date,
    branchId,
    reference,
    memo,
    lines: lines.map((line) => ({ account_id: line.account_id, debit: amount(line.debit), credit: amount(line.credit), memo: line.memo })),
  });

  const updateLine = (key: string, patch: Partial<EditorLine>) => {
    setLines((current) => current.map((line) => (line.key === key ? { ...line, ...patch } : line)));
  };

  const saveDraft = () => {
    setError(null);
    setNotice(null);
    try {
      const created = run(() => accountsProvider.createJournal(buildInput(), scope));
      setDraftId(created.id);
      setNotice(`Draft ${created.number} saved.`);
      onSaved?.(created);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save the draft.');
    }
  };

  const post = () => {
    setError(null);
    setNotice(null);
    try {
      let id = draftId;
      if (!id) {
        const created = run(() => accountsProvider.createJournal(buildInput(), scope));
        id = created.id;
        setDraftId(created.id);
      }
      const result = run(() => accountsProvider.postJournal(id as string, scope));
      setPosted(result);
      setNotice(`Posted ${result.number} for ${money(result.lines.reduce((sum, line) => sum + line.debit, 0))}.`);
      onPosted?.(result);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not post the journal.');
    }
  };

  const postDisabled = locked || !balanced || !linesValid || !periodOpen || !canPost;
  const saveDisabled = locked || !linesValid || !canCreate;

  return (
    <motion.div
      data-testid="journal-editor"
      animate={locked && !reduced ? { scale: [1, 0.99, 1] } : { scale: 1 }}
      transition={{ duration: 0.3 }}
      className="space-y-4"
    >
      <div className="flex flex-wrap items-center gap-2">
        {posted ? (
          <span data-testid="journal-locked" className="inline-flex items-center gap-2">
            <PillBadge tone="success">Posted</PillBadge>
            <span className="text-xs font-medium text-ink">{posted.number}</span>
            <span className="text-[11px] text-copy-faint">Locked — posted journals cannot be edited.</span>
          </span>
        ) : (
          <PillBadge tone="warning">{draftId ? 'Draft' : 'New journal'}</PillBadge>
        )}
        {period ? (
          <span className="text-[11px] text-copy-faint">
            Period {period.period} · {period.status}
          </span>
        ) : null}
      </div>

      <fieldset disabled={locked} className="space-y-4 border-0 p-0">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Date" htmlFor="journal-date">
            <input id="journal-date" type="date" value={date} onChange={(event) => setDate(event.target.value)} className={inputClass} />
          </Field>
          <Field label="Branch" htmlFor="journal-branch">
            <select id="journal-branch" value={branchId} onChange={(event) => setBranchId(event.target.value)} className={inputClass}>
              {model.branches.map((branch) => (
                <option key={branch.id} value={branch.id}>{branch.name}</option>
              ))}
            </select>
          </Field>
          <Field label="Reference" htmlFor="journal-reference">
            <input id="journal-reference" value={reference} onChange={(event) => setReference(event.target.value)} placeholder="e.g. INV-MT-1042" className={inputClass} />
          </Field>
          <Field label="Memo" htmlFor="journal-memo">
            <input id="journal-memo" value={memo} onChange={(event) => setMemo(event.target.value)} placeholder="What is this journal for?" className={inputClass} />
          </Field>
        </div>

        <div className="space-y-2">
          <AnimatePresence initial={false}>
            {lines.map((line, index) => (
              <motion.div
                key={line.key}
                layout
                data-testid="journal-line"
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={motionTransition('fast', reduced)}
                className="grid items-center gap-2 rounded-[14px] border border-line bg-surface p-2 sm:grid-cols-[minmax(0,2fr)_110px_110px_minmax(0,1.4fr)_auto]"
              >
                <select
                  id={`journal-account-${index}`}
                  aria-label={`Account for line ${index + 1}`}
                  value={line.account_id}
                  onChange={(event) => updateLine(line.key, { account_id: event.target.value })}
                  className={inputClass}
                >
                  <option value="">Select account</option>
                  {leafAccounts.map((account) => (
                    <option key={account.id} value={account.id}>{account.code} · {account.name}</option>
                  ))}
                </select>
                <input
                  id={`journal-debit-${index}`}
                  aria-label={`Debit for line ${index + 1}`}
                  type="number"
                  min={0}
                  inputMode="decimal"
                  placeholder="Debit"
                  value={line.debit}
                  onChange={(event) => updateLine(line.key, { debit: event.target.value, ...(amount(event.target.value) > 0 ? { credit: '' } : {}) })}
                  className={inputClass}
                />
                <input
                  id={`journal-credit-${index}`}
                  aria-label={`Credit for line ${index + 1}`}
                  type="number"
                  min={0}
                  inputMode="decimal"
                  placeholder="Credit"
                  value={line.credit}
                  onChange={(event) => updateLine(line.key, { credit: event.target.value, ...(amount(event.target.value) > 0 ? { debit: '' } : {}) })}
                  className={inputClass}
                />
                <input
                  id={`journal-line-memo-${index}`}
                  aria-label={`Memo for line ${index + 1}`}
                  placeholder="Line memo"
                  value={line.memo}
                  onChange={(event) => updateLine(line.key, { memo: event.target.value })}
                  className={inputClass}
                />
                <button
                  type="button"
                  aria-label={`Remove line ${index + 1}`}
                  disabled={lines.length <= 2}
                  onClick={() => setLines((current) => current.filter((item) => item.key !== line.key))}
                  className="grid h-9 w-9 place-items-center rounded-full text-copy-faint transition hover:bg-critical-soft hover:text-critical disabled:opacity-40"
                >
                  <Trash2 className="h-4 w-4" aria-hidden />
                </button>
              </motion.div>
            ))}
          </AnimatePresence>
          <button
            type="button"
            data-testid="journal-add-line"
            onClick={() => setLines((current) => [...current, newLine()])}
            className="inline-flex items-center gap-1.5 rounded-full border border-line-strong px-4 py-2 text-xs font-medium text-copy-muted transition hover:bg-muted-surface"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden />
            Add line
          </button>
        </div>

        <div
          data-testid="journal-difference"
          role="status"
          aria-live="polite"
          className="rounded-[14px] px-4 py-3 text-sm"
          style={{
            background: balanced
              ? 'color-mix(in oklab, var(--color-accounts, var(--color-accounts)) 8%, white)'
              : totalDebit + totalCredit > 0
                ? 'color-mix(in oklab, var(--color-accounts-rose, var(--color-accounts-rose)) 9%, white)'
                : 'var(--color-muted-surface, var(--color-muted-surface))',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-copy-muted">
              Debits <strong className="tabular-nums text-ink">{money(totalDebit)}</strong>
              {' · '}Credits <strong className="tabular-nums text-ink">{money(totalCredit)}</strong>
            </span>
            <span className={`text-xs font-medium ${balanced ? 'text-ok' : 'text-critical-strong'}`}>
              {totalDebit + totalCredit === 0
                ? 'Add amounts to balance this journal'
                : balanced
                  ? 'Balanced — debits and credits match'
                  : `Out of balance by ${money(Math.abs(difference))}`}
            </span>
          </div>
        </div>

        {period && !periodOpen ? (
          <p role="status" className="rounded-[14px] bg-caution-soft px-4 py-3 text-xs text-caution-strong">
            Period {period.period} is {period.status}; journals can only be posted into the open period.
          </p>
        ) : null}
        <div className="flex flex-wrap items-center justify-end gap-2">
          <PermissionGate permission="accounts.journals.create" fallback={<span className="text-[11px] text-copy-faint">Saving drafts needs accounts.journals.create.</span>}>
            <button
              type="button"
              data-testid="journal-save-draft"
              disabled={saveDisabled}
              onClick={saveDraft}
              className="rounded-full border border-line-strong px-5 py-2.5 text-xs font-medium text-ink transition hover:bg-muted-surface disabled:opacity-50"
            >
              Save draft
            </button>
          </PermissionGate>
          <PermissionGate permission="accounts.journals.post" fallback={<span className="text-[11px] text-copy-faint">Posting needs accounts.journals.post.</span>}>
            <button
              type="button"
              data-testid="journal-post"
              disabled={postDisabled}
              onClick={post}
              className="rounded-full bg-[var(--color-accounts,var(--color-accounts))] px-5 py-2.5 text-xs font-medium text-on-brand transition hover:opacity-90 disabled:opacity-50"
            >
              Post journal
            </button>
          </PermissionGate>
        </div>
      </fieldset>

      {notice ? <p role="status" className="text-xs font-medium text-ok">{notice}</p> : null}
      {error ? <p role="alert" data-testid="journal-error" className="rounded-[14px] bg-critical-soft px-4 py-3 text-xs text-critical-strong">{error}</p> : null}
    </motion.div>
  );
}
