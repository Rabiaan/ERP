import React, { useMemo, useState } from 'react';
import { ChevronRight, Pencil, Plus } from 'lucide-react';
import { motion } from 'motion/react';
import { Card, PillBadge } from '../common/Ui';
import { ResourceForm, type ResourceFormField } from '../common/ResourceForm';
import { ExpandFromOrigin, motionTransition, useMotionOrigin } from '../../motion';
import { useAccounts } from '../../context/AccountsContext';
import type { AccountType, ChartAccount } from '../../data/accountsModel';

const TYPE_LABELS: Record<AccountType, string> = {
  asset: 'Asset',
  liability: 'Liability',
  equity: 'Equity',
  revenue: 'Revenue',
  expense: 'Expense',
};

const TYPE_COLORS: Record<AccountType, string> = {
  asset: 'viz-emerald',
  liability: 'viz-amber',
  equity: 'viz-violet',
  revenue: 'viz-sky',
  expense: 'viz-pink',
};

const COLOR_FALLBACKS: Record<string, string> = {
  'viz-emerald': 'var(--color-ok)',
  'viz-amber': 'var(--color-caution)',
  'viz-violet': 'var(--color-brand)',
  'viz-sky': 'var(--color-inform)',
  'viz-pink': 'var(--color-accounts-rose)',
};

function money(value: number): string {
  return `Rs ${Math.round(value).toLocaleString('en-US')}`;
}

function dotColor(account: ChartAccount): string {
  return `var(--color-${account.colorToken}, ${COLOR_FALLBACKS[account.colorToken] ?? 'var(--color-copy-muted)'})`;
}

interface AccountDraft extends Record<string, unknown> {
  code: string;
  name: string;
  type: string;
}

interface FormState {
  mode: 'add' | 'edit';
  parentId: string | null;
  accountId: string | null;
  draft: AccountDraft;
}

const FORM_FIELDS: Array<ResourceFormField<AccountDraft>> = [
  { key: 'code', label: 'Account code', placeholder: 'e.g. 5700', required: true, span: 'half' },
  { key: 'name', label: 'Account name', placeholder: 'e.g. Marketing Expense', required: true, span: 'half' },
  {
    key: 'type',
    label: 'Account type',
    type: 'select',
    options: [
      { label: 'Asset', value: 'asset' },
      { label: 'Liability', value: 'liability' },
      { label: 'Equity', value: 'equity' },
      { label: 'Revenue', value: 'revenue' },
      { label: 'Expense', value: 'expense' },
    ],
    required: true,
    span: 'full',
  },
];

export function ChartOfAccountsTree() {
  const { model } = useAccounts();
  const { reduced } = useMotionOrigin();
  const [localAccounts, setLocalAccounts] = useState<ChartAccount[]>([]);
  const [edits, setEdits] = useState<Record<string, { code: string; name: string }>>({});
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [form, setForm] = useState<FormState | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const accounts = useMemo<ChartAccount[]>(() => {
    const merged = model.chartOfAccounts.map((account) => {
      const edit = edits[account.id];
      return edit ? { ...account, code: edit.code, name: edit.name } : account;
    });
    return [...merged, ...localAccounts];
  }, [model.chartOfAccounts, edits, localAccounts]);

  const childrenOf = useMemo(() => {
    const map = new Map<string | null, ChartAccount[]>();
    for (const account of accounts) {
      const list = map.get(account.parent_id) ?? [];
      list.push(account);
      map.set(account.parent_id, list);
    }
    for (const list of map.values()) list.sort((a, b) => a.code.localeCompare(b.code));
    return map;
  }, [accounts]);

  const toggle = (id: string) => setExpanded((current) => ({ ...current, [id]: !current[id] }));

  const openAdd = (parentId: string | null) => {
    setFormError(null);
    setForm({ mode: 'add', parentId, accountId: null, draft: { code: '', name: '', type: 'expense' } });
  };

  const openEdit = (account: ChartAccount) => {
    setFormError(null);
    setForm({
      mode: 'edit',
      parentId: account.parent_id,
      accountId: account.id,
      draft: { code: account.code, name: account.name, type: account.type },
    });
  };

  const submitForm = () => {
    if (!form) return;
    const code = form.draft.code.trim();
    const name = form.draft.name.trim();
    if (!code || !name) {
      setFormError('Enter both an account code and a name.');
      return;
    }
    if (accounts.some((account) => account.code === code && account.id !== form.accountId)) {
      setFormError(`Code ${code} is already used by another account.`);
      return;
    }
    if (form.mode === 'edit' && form.accountId) {
      setEdits((current) => ({ ...current, [form.accountId as string]: { code, name } }));
    } else {
      const type = (form.draft.type || 'expense') as AccountType;
      const account: ChartAccount = {
        id: `local_coa_${localAccounts.length + 1}`,
        code,
        name,
        type,
        typeLabel: TYPE_LABELS[type],
        colorToken: TYPE_COLORS[type],
        parent_id: form.parentId,
        children: [],
        isGroup: false,
        balance: 0,
      };
      setLocalAccounts((current) => [...current, account]);
      if (form.parentId) setExpanded((current) => ({ ...current, [form.parentId as string]: true }));
    }
    setForm(null);
    setFormError(null);
  };

  const renderAccount = (account: ChartAccount, depth: number): React.ReactNode => {
    const children = childrenOf.get(account.id) ?? [];
    const isGroup = account.isGroup || children.length > 0;
    const open = Boolean(expanded[account.id]);
    return (
      <li key={account.id} data-testid={`coa-node-${account.id}`}>
        <div
          className="flex items-center gap-2 rounded-[12px] px-2 py-2 transition-colors hover:bg-muted-surface"
          style={{ paddingLeft: `${8 + depth * 20}px` }}
        >
          {isGroup ? (
            <button
              type="button"
              data-testid={`coa-toggle-${account.id}`}
              aria-expanded={open}
              aria-label={`${open ? 'Collapse' : 'Expand'} ${account.name}`}
              onClick={() => toggle(account.id)}
              className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-copy-faint transition hover:bg-brand-soft hover:text-ink"
            >
              <motion.span animate={{ rotate: open ? 90 : 0 }} transition={motionTransition('fast', reduced)} className="grid place-items-center">
                <ChevronRight className="h-3.5 w-3.5" aria-hidden />
              </motion.span>
            </button>
          ) : (
            <span className="h-6 w-6 shrink-0" aria-hidden />
          )}
          <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: dotColor(account) }} aria-hidden />
          <span className="w-12 shrink-0 text-xs font-semibold tabular-nums text-copy-muted">{account.code}</span>
          <span className="min-w-0 flex-1 truncate text-sm text-ink">{account.name}</span>
          <span className="hidden sm:inline-flex"><PillBadge>{account.typeLabel}</PillBadge></span>
          <span className="w-28 shrink-0 text-right text-xs font-medium tabular-nums text-ink-soft">{money(account.balance)}</span>
          <button
            type="button"
            data-testid={`coa-edit-${account.id}`}
            aria-label={`Edit ${account.name}`}
            onClick={() => openEdit(account)}
            className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-copy-faint transition hover:bg-brand-soft hover:text-ink"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden />
          </button>
          {isGroup ? (
            <button
              type="button"
              data-testid={`coa-add-child-${account.id}`}
              aria-label={`Add account under ${account.name}`}
              onClick={() => openAdd(account.id)}
              className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-copy-faint transition hover:bg-brand-soft hover:text-ink"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden />
            </button>
          ) : null}
        </div>
        {isGroup ? (
          <ExpandFromOrigin open={open}>
            <ul className="m-0 list-none p-0">{children.map((child) => renderAccount(child, depth + 1))}</ul>
          </ExpandFromOrigin>
        ) : null}
        {form && form.accountId === account.id ? (
          <div className="px-2 pb-3" style={{ paddingLeft: `${8 + (depth + 1) * 20}px` }}>
            <Card className="bg-muted-surface p-4 shadow-none">
              <ResourceForm
                fields={FORM_FIELDS}
                value={form.draft}
                onChange={(draft) => setForm((current) => (current ? { ...current, draft } : current))}
                errors={formError ? { name: formError } : {}}
                onSubmit={submitForm}
                onCancel={() => setForm(null)}
                submitLabel="Save account"
                testId="coa-form"
                idPrefix={`coa-edit-${account.id}`}
              />
            </Card>
          </div>
        ) : null}
      </li>
    );
  };

  const roots = childrenOf.get(null) ?? [];

  return (
    <Card className="p-4" >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-2">
        <p className="text-xs text-copy-muted">
          {accounts.length} accounts · balances from posted journals. New accounts and renames are staged locally for this session.
        </p>
        <button
          type="button"
          data-testid="coa-add-root"
          onClick={() => openAdd(null)}
          className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-accounts,var(--color-accounts))] px-4 py-2 text-xs font-medium text-on-brand transition hover:opacity-90"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden />
          Add account
        </button>
      </div>
      {form && form.mode === 'add' ? (
        <div className="mb-3 px-2">
          <Card className="bg-muted-surface p-4 shadow-none">
            <p className="mb-3 text-xs font-medium text-ink">
              {form.parentId
                ? `New account under ${accounts.find((account) => account.id === form.parentId)?.name ?? 'group'}`
                : 'New top-level account'}
            </p>
            <ResourceForm
              fields={FORM_FIELDS}
              value={form.draft}
              onChange={(draft) => setForm((current) => (current ? { ...current, draft } : current))}
              errors={formError ? { name: formError } : {}}
              onSubmit={submitForm}
              onCancel={() => setForm(null)}
              submitLabel="Add account"
              testId="coa-form"
              idPrefix="coa-add"
            />
          </Card>
        </div>
      ) : null}
      <ul data-testid="coa-tree" className="m-0 list-none p-0">
        {roots.map((account) => renderAccount(account, 0))}
      </ul>
    </Card>
  );
}
