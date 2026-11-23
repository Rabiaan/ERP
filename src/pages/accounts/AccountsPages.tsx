import React, { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, Circle } from 'lucide-react';
import { motion } from 'motion/react';
import {
  Card,
  PageHeader,
  PermissionGate,
  PillBadge,
  SearchInput,
  StatePanel,
  Toolbar,
  inputClass,
  toneForStatus,
  type GridColumn,
} from '../../components/common/Ui';
import { ResourceTable } from '../../components/common/ResourceTable';
import { CountUp, Modal, SideDrawer, motionTransition, useMotionOrigin } from '../../motion';
import { AccountsProvider, useAccounts } from '../../context/AccountsContext';
import { useAuth } from '../../context/AuthContext';
import { ChartOfAccountsTree } from '../../components/accounts/ChartOfAccountsTree';
import { JournalEditor } from '../../components/accounts/JournalEditor';
import { BankReconciliation } from '../../components/accounts/BankReconciliation';
import { accountsProvider, buildLedger, type Journal, type LedgerEntry } from '../../data/accountsModel';
import { TODAY_KEY } from '../../data/today';

function money(value: number): string {
  return `Rs ${Math.round(value).toLocaleString('en-US')}`;
}

function AccountsGate({ children }: { children: React.ReactNode }) {
  const { enabled } = useAccounts();
  if (!enabled) return <AccountsModuleDisabledPage />;
  return <>{children}</>;
}

function accountsView<P extends object>(View: React.ComponentType<P>) {
  return function AccountsView(props: P) {
    return (
      <AccountsProvider>
        <AccountsGate>
          <View {...props} />
        </AccountsGate>
      </AccountsProvider>
    );
  };
}

function MoneyStat({ label, value, href, hint }: { label: string; value: number; href?: string; hint?: string }) {
  const body = (
    <>
      <p className="text-[13px] font-medium text-copy-muted">{label}</p>
      <p className="mt-3 font-display text-[32px] font-medium leading-none text-ink">
        <CountUp value={value} format={money} />
      </p>
      {hint ? <p className="mt-2 text-[11px] text-copy-faint">{hint}</p> : null}
    </>
  );
  return href ? (
    <a href={href} className="block rounded-card bg-surface p-5 shadow-elevated transition hover:-translate-y-0.5">
      {body}
    </a>
  ) : (
    <Card>{body}</Card>
  );
}

function AgeingCard({ title, total, buckets, href }: { title: string; total: number; buckets: Array<{ bucket: string; amount: number }>; href: string }) {
  return (
    <Card>
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="text-sm font-medium text-ink">{title}</h2>
        <a href={href} className="text-[11px] font-medium text-[var(--color-accounts,var(--color-accounts))] hover:underline">Open items</a>
      </div>
      <p className="mb-4 font-display text-[26px] font-medium tabular-nums text-ink">{money(total)}</p>
      <ul className="m-0 list-none space-y-2.5 p-0">
        {buckets.map((bucket) => (
          <li key={bucket.bucket}>
            <div className="mb-1 flex items-center justify-between text-[11px]">
              <span className="text-copy-muted">{bucket.bucket}</span>
              <span className="font-medium tabular-nums text-ink-soft">{money(bucket.amount)}</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-muted-surface">
              <div
                className="h-full rounded-full bg-[var(--color-accounts,var(--color-accounts))]"
                style={{ width: `${total > 0 ? Math.round((bucket.amount / total) * 100) : 0}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function DashboardView() {
  const { model, dashboard, scope } = useAccounts();
  const { reduced } = useMotionOrigin();
  const cash = dashboard.cashPosition;
  const maxBar = Math.max(1, ...dashboard.pnlMonthly.map((month) => Math.max(month.revenue, month.expenses)));
  const period = dashboard.periodStatus;

  return (
    <div>
      <PageHeader
        eyebrow="Accounts"
        title="Accounts dashboard"
        subtitle={`${model.company.name} · ${model.company.city} · ${scope.label}`}
        actions={
          <a href="/w/accounts/fiscal-periods" className="inline-flex items-center gap-1.5 rounded-full border border-line-strong px-4 py-2 text-xs font-medium text-ink transition hover:bg-muted-surface">
            Fiscal close
            <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </a>
        }
      />
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="relative overflow-hidden bg-gradient-to-br from-[var(--color-accounts,var(--color-accounts))] to-[var(--color-accounts-rose,var(--color-accounts-rose))] p-6 text-white lg:col-span-1">
          <p className="text-xs font-medium text-white/80">Cash position</p>
          <p className="mt-1 text-sm text-white/75">Cash in hand plus all bank balances</p>
          <p data-testid="accounts-cash-total" className="mt-5 font-display text-[40px] font-medium leading-none">
            <CountUp value={cash.total} format={money} />
          </p>
          <div className="mt-5 space-y-1.5 text-xs text-white/85">
            <p className="flex justify-between gap-2"><span>Cash in hand</span><span className="tabular-nums">{money(cash.cashInHand)}</span></p>
            <p className="flex justify-between gap-2"><span>Bank total</span><span className="tabular-nums">{money(cash.bankTotal)}</span></p>
            {cash.banks.map((bank) => (
              <p key={bank.bankAccountId} className="flex justify-between gap-2 text-white/70">
                <span className="truncate">{bank.name}</span>
                <span className="tabular-nums">{money(bank.balance)}</span>
              </p>
            ))}
          </div>
        </Card>
        <div className="grid gap-4 sm:grid-cols-3 lg:col-span-2">
          <MoneyStat label="Receivables" value={dashboard.receivables} href="/w/accounts/ar-open-items" hint="Open AR items" />
          <MoneyStat label="Payables" value={dashboard.payables} href="/w/accounts/ap-open-items" hint="Open AP items" />
          <MoneyStat label="Draft journals" value={dashboard.draftJournals} href="/w/accounts/journals" hint="Awaiting posting" />
          <Card className="sm:col-span-3">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-medium text-ink">Revenue vs expenses · last 13 months</h2>
              <span className="flex items-center gap-3 text-[11px] text-copy-muted">
                <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[var(--color-accounts,var(--color-accounts))]" aria-hidden />Revenue</span>
                <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[var(--color-accounts-rose,var(--color-accounts-rose))]" aria-hidden />Expenses</span>
              </span>
            </div>
            <div
              data-testid="accounts-pnl-chart"
              role="img"
              aria-label="Monthly revenue and expenses for the last 13 months"
              className="flex h-40 items-end gap-1.5"
            >
              {dashboard.pnlMonthly.map((month) => (
                <div key={month.period} className="flex min-w-0 flex-1 flex-col items-center gap-1">
                  <div className="flex h-32 w-full items-end justify-center gap-[2px]">
                    <motion.div
                      data-bar
                      aria-hidden
                      className="w-1/3 max-w-[14px] rounded-t-[3px] bg-[var(--color-accounts,var(--color-accounts))]"
                      initial={{ height: reduced ? `${Math.round((month.revenue / maxBar) * 100)}%` : 0 }}
                      animate={{ height: `${Math.round((month.revenue / maxBar) * 100)}%` }}
                      transition={motionTransition('slow', reduced)}
                    />
                    <motion.div
                      data-bar
                      aria-hidden
                      className="w-1/3 max-w-[14px] rounded-t-[3px] bg-[var(--color-accounts-rose,var(--color-accounts-rose))]"
                      initial={{ height: reduced ? `${Math.round((month.expenses / maxBar) * 100)}%` : 0 }}
                      animate={{ height: `${Math.round((month.expenses / maxBar) * 100)}%` }}
                      transition={motionTransition('slow', reduced)}
                    />
                  </div>
                  <span className="truncate text-[9px] text-copy-faint">{month.label}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <AgeingCard title="Receivables ageing" total={dashboard.arAgeing.total} buckets={dashboard.arAgeing.buckets} href="/w/accounts/ar-open-items" />
        <AgeingCard title="Payables ageing" total={dashboard.apAgeing.total} buckets={dashboard.apAgeing.buckets} href="/w/accounts/ap-open-items" />
        <Card>
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-sm font-medium text-ink">Current period</h2>
            <PillBadge tone={toneForStatus(period.currentStatus)}>{period.currentStatus}</PillBadge>
          </div>
          <p className="font-display text-[26px] font-medium text-ink">{period.currentLabel}</p>
          {period.blockers.length > 0 ? (
            <ul className="mt-3 list-none space-y-1.5 p-0 text-xs text-caution-strong">
              {period.blockers.map((blocker) => (
                <li key={blocker} className="rounded-[10px] bg-caution-soft px-3 py-2">{blocker}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 rounded-[10px] bg-ok-soft px-3 py-2 text-xs text-ok">No blockers — ready to close.</p>
          )}
          <p className="mt-3 text-[11px] text-copy-faint">
            {period.closedCount} closed · {period.openCount} open · {period.lockedCount} locked
          </p>
          <a href="/w/accounts/fiscal-periods" className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-[var(--color-accounts,var(--color-accounts))] hover:underline">
            Run fiscal close <ArrowRight className="h-3 w-3" aria-hidden />
          </a>
        </Card>
      </div>
    </div>
  );
}

export const AccountsDashboardPage = accountsView(DashboardView);

function ChartOfAccountsView() {
  const { model } = useAccounts();
  return (
    <div>
      <PageHeader
        eyebrow="Accounts"
        title="Chart of accounts"
        subtitle={`${model.chartOfAccounts.length} accounts grouped by type. Expand a group to see its children.`}
      />
      <ChartOfAccountsTree />
    </div>
  );
}

export const ChartOfAccountsPage = accountsView(ChartOfAccountsView);

function JournalsView() {
  const { model } = useAccounts();
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Journal | 'new' | null>(null);
  const [viewing, setViewing] = useState<Journal | null>(null);

  const rows = useMemo(() => {
    const query = search.trim().toLowerCase();
    return [...model.journals]
      .sort((a, b) => b.date.localeCompare(a.date) || b.number.localeCompare(a.number))
      .filter((journal) =>
        query
          ? [journal.number, journal.reference, journal.memo].some((value) => value.toLowerCase().includes(query))
          : true,
      );
  }, [model.journals, search]);

  const columns: GridColumn<Journal>[] = [
    { key: 'number', header: 'Number' },
    { key: 'date', header: 'Date' },
    { key: 'reference', header: 'Reference' },
    { key: 'status', header: 'Status', render: (row) => <PillBadge tone={toneForStatus(row.status)}>{row.status}</PillBadge> },
    { key: 'total', header: 'Amount', render: (row) => <span className="tabular-nums">{money(row.lines.reduce((sum, line) => sum + line.debit, 0))}</span> },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) =>
        row.status === 'draft' ? (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              setEditing(row);
            }}
            className="rounded-full bg-[var(--color-accounts,var(--color-accounts))] px-3 py-1.5 text-[11px] font-medium text-on-brand transition hover:opacity-90"
          >
            Edit & post
          </button>
        ) : (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              setViewing(row);
            }}
            className="rounded-full border border-line-strong px-3 py-1.5 text-[11px] font-medium text-ink transition hover:bg-muted-surface"
          >
            View
          </button>
        ),
    },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="Accounts"
        title="Journals"
        subtitle="Draft, balance and post double-entry journals into the open period."
        actions={
          <PermissionGate permission="accounts.journals.create" fallback={null}>
            <button
              type="button"
              data-testid="journal-new"
              onClick={() => setEditing('new')}
              className="rounded-full bg-[var(--color-accounts,var(--color-accounts))] px-5 py-2.5 text-xs font-medium text-on-brand transition hover:opacity-90"
            >
              New journal
            </button>
          </PermissionGate>
        }
      />
      <Toolbar>
        <SearchInput value={search} onChange={setSearch} placeholder="Search journals" />
        <span role="status" aria-live="polite" className="text-[11px] text-copy-faint">{rows.length} journals</span>
      </Toolbar>
      <ResourceTable
        columns={columns}
        rows={rows}
        keyFor={(row) => row.id}
        testId="journals-table"
        emptyTitle="No journals found"
        emptyMessage="Adjust the search or create a new journal."
        onRowClick={(row) => (row.status === 'draft' ? setEditing(row) : setViewing(row))}
      />
      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? 'New journal' : `Edit ${editing?.number ?? ''}`}
        description="Debits must equal credits before the journal can be posted."
        size="lg"
      >
        {editing !== null ? (
          <JournalEditor key={editing === 'new' ? 'new' : editing.id} journal={editing === 'new' ? null : editing} />
        ) : null}
      </Modal>
      <SideDrawer
        open={viewing !== null}
        onClose={() => setViewing(null)}
        title={viewing?.number ?? 'Journal'}
        description={viewing ? `${viewing.date} · ${viewing.reference}` : undefined}
        width="480px"
      >
        {viewing ? (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <PillBadge tone={toneForStatus(viewing.status)}>{viewing.status}</PillBadge>
              <span className="text-xs text-copy-muted">{viewing.memo}</span>
            </div>
            <ResourceTable
              columns={[
                { key: 'account_name', header: 'Account' },
                { key: 'debit', header: 'Debit', render: (row: Journal['lines'][number]) => <span className="tabular-nums">{row.debit ? money(row.debit) : '—'}</span> },
                { key: 'credit', header: 'Credit', render: (row: Journal['lines'][number]) => <span className="tabular-nums">{row.credit ? money(row.credit) : '—'}</span> },
              ]}
              rows={viewing.lines}
              keyFor={(row) => row.id}
              testId="journal-view-lines"
            />
          </div>
        ) : null}
      </SideDrawer>
    </div>
  );
}

export const JournalsPage = accountsView(JournalsView);

function LedgerView() {
  const { model, scope } = useAccounts();
  const [accountId, setAccountId] = useState('');
  const [period, setPeriod] = useState('');
  const [search, setSearch] = useState('');
  const [drill, setDrill] = useState<LedgerEntry | null>(null);

  const entries = useMemo(
    () =>
      buildLedger(
        model,
        {
          accountId: accountId || undefined,
          period: period || undefined,
          q: search || undefined,
        },
        scope,
      ),
    [model, accountId, period, search, scope],
  );

  const drillJournal = drill ? model.journals.find((journal) => journal.id === drill.journalId) ?? null : null;

  const columns: GridColumn<LedgerEntry>[] = [
    { key: 'date', header: 'Date' },
    { key: 'journalNumber', header: 'Journal' },
    { key: 'accountName', header: 'Account' },
    { key: 'memo', header: 'Memo' },
    { key: 'debit', header: 'Debit', render: (row) => <span className="tabular-nums">{row.debit ? money(row.debit) : '—'}</span> },
    { key: 'credit', header: 'Credit', render: (row) => <span className="tabular-nums">{row.credit ? money(row.credit) : '—'}</span> },
    { key: 'runningBalance', header: 'Balance', render: (row) => <span className="tabular-nums">{money(row.runningBalance)}</span> },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="Accounts"
        title="General ledger"
        subtitle="Every posted line with its running balance. Click a row to open the source journal."
      />
      <Toolbar>
        <select aria-label="Filter by account" value={accountId} onChange={(event) => setAccountId(event.target.value)} className={`${inputClass} h-10 max-w-xs`}>
          <option value="">All accounts</option>
          {model.chartOfAccounts.filter((account) => !account.isGroup).map((account) => (
            <option key={account.id} value={account.id}>{account.code} · {account.name}</option>
          ))}
        </select>
        <select aria-label="Filter by period" value={period} onChange={(event) => setPeriod(event.target.value)} className={`${inputClass} h-10 max-w-[160px]`}>
          <option value="">All periods</option>
          {model.fiscalPeriods.map((item) => (
            <option key={item.id} value={item.period}>{item.label}</option>
          ))}
        </select>
        <SearchInput value={search} onChange={setSearch} placeholder="Search ledger" />
        <span role="status" aria-live="polite" className="text-[11px] text-copy-faint">{entries.length} entries</span>
      </Toolbar>
      <ResourceTable
        columns={columns}
        rows={entries}
        keyFor={(row) => row.id}
        testId="ledger-table"
        emptyTitle="No ledger entries"
        emptyMessage="Post a journal or relax the filters to see entries."
        onRowClick={(row) => setDrill(row)}
      />
      <SideDrawer
        open={drill !== null}
        onClose={() => setDrill(null)}
        title={drillJournal?.number ?? 'Journal'}
        description={drill ? `${drill.date} · ${drill.accountName}` : undefined}
        width="480px"
      >
        {drillJournal ? (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <PillBadge tone={toneForStatus(drillJournal.status)}>{drillJournal.status}</PillBadge>
              <span className="text-xs text-copy-muted">{drillJournal.reference}</span>
            </div>
            <p className="text-xs text-copy-muted">{drillJournal.memo}</p>
            <ResourceTable
              columns={[
                { key: 'account_name', header: 'Account' },
                { key: 'debit', header: 'Debit', render: (row: Journal['lines'][number]) => <span className="tabular-nums">{row.debit ? money(row.debit) : '—'}</span> },
                { key: 'credit', header: 'Credit', render: (row: Journal['lines'][number]) => <span className="tabular-nums">{row.credit ? money(row.credit) : '—'}</span> },
              ]}
              rows={drillJournal.lines}
              keyFor={(row) => row.id}
              testId="ledger-drill-lines"
            />
          </div>
        ) : null}
      </SideDrawer>
    </div>
  );
}

export const GeneralLedgerPage = accountsView(LedgerView);

function FiscalCloseView() {
  const { model, dashboard, scope, run } = useAccounts();
  const auth = useAuth();
  const { reduced } = useMotionOrigin();
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const current =
    model.fiscalPeriods.find((item) => item.id === dashboard.periodStatus.currentPeriodId) ??
    model.fiscalPeriods.find((item) => item.status === 'open');

  if (!current) return <StatePanel kind="empty" title="No fiscal period" message="The provider returned no fiscal periods." />;

  const drafts = model.journals.filter((journal) => journal.status === 'draft' && journal.period === current.period).length;
  const unmatched = model.bankStatementLines.filter((line) => line.status === 'unmatched' && line.date.slice(0, 7) === current.period).length;
  const checklist = [
    {
      label: 'All journals posted',
      detail: drafts > 0 ? `${drafts} draft journal${drafts === 1 ? '' : 's'} still waiting to post` : 'Every journal in this period is posted',
      done: drafts === 0,
    },
    {
      label: 'Bank lines reconciled',
      detail: unmatched > 0 ? `${unmatched} unmatched statement line${unmatched === 1 ? '' : 's'} in this period` : 'All statement lines in this period are matched',
      done: unmatched === 0,
    },
    {
      label: 'Period closed',
      detail: current.status === 'closed' ? 'Closed — posting into this period is now rejected' : 'Close once the checklist above is clear',
      done: current.status === 'closed',
    },
  ];
  const canClose = auth.can('accounts.fiscal_periods.close');
  const closeDisabled = current.blockers.length > 0 || current.status !== 'open' || !canClose;

  const close = () => {
    setError(null);
    setNotice(null);
    try {
      const result = run(() => accountsProvider.closePeriod(current.id, scope));
      setNotice(`Closed ${result.label}. Posting into ${result.period} is now rejected.`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not close the period.');
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Accounts"
        title="Fiscal close"
        subtitle="Work through the checklist, then close the open period. Closed and locked periods reject new postings."
      />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="text-sm font-medium text-ink">{current.label} · {current.period}</h2>
            <PillBadge tone={toneForStatus(current.status)}>{current.status}</PillBadge>
          </div>
          <ul data-testid="fiscal-checklist" className="m-0 list-none space-y-3 p-0">
            {checklist.map((item) => (
              <li key={item.label} className="flex items-start gap-3">
                <motion.span
                  animate={{ scale: item.done ? 1 : 0.85, opacity: item.done ? 1 : 0.55 }}
                  transition={motionTransition('snappy', reduced)}
                  className={`mt-0.5 grid place-items-center ${item.done ? 'text-ok' : 'text-copy-faint'}`}
                >
                  {item.done ? <CheckCircle2 className="h-5 w-5" aria-hidden /> : <Circle className="h-5 w-5" aria-hidden />}
                </motion.span>
                <span>
                  <span className={`block text-sm ${item.done ? 'font-medium text-ink' : 'text-ink-soft'}`}>{item.label}</span>
                  <span className="block text-[11px] text-copy-faint">{item.detail}</span>
                </span>
              </li>
            ))}
          </ul>
          <div data-testid="fiscal-blockers" className="mt-4">
            {current.blockers.length > 0 ? (
              <ul className="m-0 list-none space-y-1.5 p-0">
                {current.blockers.map((blocker) => (
                  <li key={blocker} className="rounded-[10px] bg-caution-soft px-3 py-2 text-xs text-caution-strong">{blocker}</li>
                ))}
              </ul>
            ) : (
              <p className="rounded-[10px] bg-ok-soft px-3 py-2 text-xs text-ok">No blockers from the provider.</p>
            )}
          </div>
          <div className="mt-4 flex items-center justify-end gap-2">
            {!canClose ? <span className="text-[11px] text-copy-faint">Closing needs accounts.fiscal_periods.close.</span> : null}
            <button
              type="button"
              data-testid="fiscal-close"
              disabled={closeDisabled}
              onClick={close}
              className="rounded-full bg-[var(--color-accounts,var(--color-accounts))] px-5 py-2.5 text-xs font-medium text-on-brand transition hover:opacity-90 disabled:opacity-50"
            >
              Close {current.label}
            </button>
          </div>
          {notice ? <p role="status" className="mt-3 text-xs font-medium text-ok">{notice}</p> : null}
          {error ? <p role="alert" className="mt-3 rounded-[14px] bg-critical-soft px-4 py-3 text-xs text-critical-strong">{error}</p> : null}
        </Card>
        <Card className="p-4">
          <h2 className="mb-3 px-1 text-sm font-medium text-ink">All periods</h2>
          <ResourceTable
            columns={[
              { key: 'label', header: 'Period' },
              { key: 'range', header: 'Dates', render: (row: (typeof model.fiscalPeriods)[number]) => `${row.startDate} → ${row.endDate}` },
              { key: 'status', header: 'Status', render: (row: (typeof model.fiscalPeriods)[number]) => <PillBadge tone={toneForStatus(row.status)}>{row.status}</PillBadge> },
              { key: 'blockers', header: 'Blockers', render: (row: (typeof model.fiscalPeriods)[number]) => (row.blockers.length ? row.blockers.join('; ') : '—') },
            ]}
            rows={model.fiscalPeriods}
            keyFor={(row) => row.id}
            testId="fiscal-periods-table"
          />
        </Card>
      </div>
    </div>
  );
}

export const FiscalClosePage = accountsView(FiscalCloseView);

function BankReconciliationView() {
  return (
    <div>
      <PageHeader
        eyebrow="Accounts"
        title="Bank reconciliation"
        subtitle="Match bank statement lines to book ledger entries. Matched pairs are drawn together."
      />
      <BankReconciliation />
    </div>
  );
}

export const BankReconciliationPage = accountsView(BankReconciliationView);

interface OpenItemRow {
  id: string;
  date: string;
  journalNumber: string;
  reference: string;
  remaining: number;
  bucket: string;
}

function daysSince(date: string): number {
  const then = new Date(`${date}T00:00:00`);
  const now = new Date(`${TODAY_KEY}T00:00:00`);
  return Math.max(0, Math.round((now.getTime() - then.getTime()) / 86400000));
}

function bucketFor(date: string): string {
  const age = daysSince(date);
  return age <= 30 ? '0–30 days' : age <= 60 ? '31–60 days' : age <= 90 ? '61–90 days' : 'Over 90 days';
}

function openItemsFor(journals: Journal[], accountId: string): OpenItemRow[] {
  const items: OpenItemRow[] = [];
  const posted = journals
    .filter((journal) => journal.status === 'posted')
    .sort((a, b) => a.date.localeCompare(b.date) || a.number.localeCompare(b.number));
  for (const journal of posted) {
    for (const line of journal.lines) {
      if (line.account_id !== accountId) continue;
      if (line.debit > 0) {
        items.push({
          id: line.id,
          date: journal.date,
          journalNumber: journal.number,
          reference: journal.reference,
          remaining: line.debit,
          bucket: bucketFor(journal.date),
        });
      }
      if (line.credit > 0) {
        let toSettle = line.credit;
        for (const item of items) {
          if (toSettle <= 0) break;
          if (item.remaining <= 0) continue;
          const applied = Math.min(item.remaining, toSettle);
          item.remaining -= applied;
          toSettle -= applied;
        }
      }
    }
  }
  return items.filter((item) => item.remaining > 0);
}

function OpenItemsView({ resource }: { resource: 'ar-open-items' | 'ap-open-items' }) {
  const { model } = useAccounts();
  const isAr = resource === 'ar-open-items';
  const account = model.chartOfAccounts.find((item) => item.code === (isAr ? '1300' : '2100'));
  const items = useMemo(
    () => (account ? openItemsFor(model.journals, account.id) : []),
    [model.journals, account],
  );
  const total = items.reduce((sum, item) => sum + item.remaining, 0);

  return (
    <div>
      <PageHeader
        eyebrow="Accounts"
        title={isAr ? 'Receivables' : 'Payables'}
        subtitle={account ? `${account.code} · ${account.name} — open items settled first-in, first-out.` : 'Control account not found.'}
      />
      <Card className="mb-4 inline-flex items-center gap-3 px-5 py-4">
        <span className="text-xs text-copy-muted">Open total</span>
        <span className="font-display text-[24px] font-medium text-ink">
          <CountUp value={total} format={money} />
        </span>
      </Card>
      <ResourceTable
        columns={[
          { key: 'date', header: 'Date' },
          { key: 'journalNumber', header: 'Journal' },
          { key: 'reference', header: 'Reference' },
          { key: 'bucket', header: 'Age', render: (row: OpenItemRow) => <PillBadge tone={row.bucket === 'Over 90 days' ? 'danger' : row.bucket === '61–90 days' ? 'warning' : 'neutral'}>{row.bucket}</PillBadge> },
          { key: 'remaining', header: 'Remaining', render: (row: OpenItemRow) => <span className="tabular-nums">{money(row.remaining)}</span> },
        ]}
        rows={items}
        keyFor={(row) => row.id}
        testId={isAr ? 'ar-open-items-table' : 'ap-open-items-table'}
        emptyTitle="Nothing open"
        emptyMessage="Every item on this control account has been settled."
      />
    </div>
  );
}

function BanksView() {
  const { model, dashboard } = useAccounts();
  return (
    <div>
      <PageHeader
        eyebrow="Accounts"
        title="Banks"
        subtitle="Bank accounts and their live balances, with statement-to-ledger reconciliation below."
      />
      <ResourceTable
        columns={[
          { key: 'name', header: 'Account' },
          { key: 'bankName', header: 'Bank' },
          { key: 'accountNumber', header: 'Account number' },
          { key: 'iban', header: 'IBAN' },
          { key: 'currency', header: 'Currency' },
          {
            key: 'balance',
            header: 'Balance',
            render: (row: (typeof model.bankAccounts)[number]) => (
              <span className="tabular-nums">
                {money(dashboard.cashPosition.banks.find((bank) => bank.bankAccountId === row.id)?.balance ?? 0)}
              </span>
            ),
          },
        ]}
        rows={model.bankAccounts}
        keyFor={(row) => row.id}
        testId="banks-table"
      />
      <div className="mt-6">
        <h2 className="mb-3 font-display text-lg font-medium text-ink">Reconciliation</h2>
        <BankReconciliation />
      </div>
    </div>
  );
}

export function AccountsResourcePage({ resource }: { resource: string }) {
  if (resource === 'chart-of-accounts') {
    return (
      <AccountsProvider>
        <AccountsGate>
          <PermissionGate permission="accounts.chart_of_accounts.view">
            <ChartOfAccountsView />
          </PermissionGate>
        </AccountsGate>
      </AccountsProvider>
    );
  }
  if (resource === 'bank-accounts') {
    return (
      <AccountsProvider>
        <AccountsGate>
          <PermissionGate permission="accounts.bank_accounts.view">
            <BanksView />
          </PermissionGate>
        </AccountsGate>
      </AccountsProvider>
    );
  }
  if (resource === 'ar-open-items' || resource === 'ap-open-items') {
    const permission = resource === 'ar-open-items' ? 'accounts.ar_open_items.view' : 'accounts.ap_open_items.view';
    return (
      <AccountsProvider>
        <AccountsGate>
          <PermissionGate permission={permission}>
            <OpenItemsView resource={resource} />
          </PermissionGate>
        </AccountsGate>
      </AccountsProvider>
    );
  }
  return <StatePanel kind="empty" title="Unknown accounts resource" message={`No accounts screen is registered for ${resource}.`} />;
}

export function AccountsModuleDisabledPage() {
  const auth = useAuth();
  const activeModule = auth.workspace?.activeModule ?? 'hr';
  return (
    <div data-testid="accounts-module-disabled" className="mx-auto max-w-xl py-10">
      <Card className="p-8 text-center">
        <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-[var(--color-accounts,var(--color-accounts))] to-[var(--color-accounts-rose,var(--color-accounts-rose))] text-white">
          <BookOpen className="h-6 w-6" aria-hidden />
        </div>
        <PillBadge tone="warning">Module disabled</PillBadge>
        <h1 className="mt-3 font-display text-[24px] font-medium text-ink">Accounts is not enabled for this client</h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-copy-muted">
          This workspace does not include the Accounts module. Ask your platform administrator to enable it on the client plan, then reload the workspace.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <a href={`/w/${activeModule}/dashboard`} className="rounded-full bg-ink px-5 py-2.5 text-xs font-medium text-canvas transition hover:bg-ink-soft">
            Back to {activeModule} dashboard
          </a>
          <a href="/platform" className="rounded-full border border-line-strong px-5 py-2.5 text-xs font-medium text-ink transition hover:bg-muted-surface">
            Platform console
          </a>
        </div>
      </Card>
    </div>
  );
}
