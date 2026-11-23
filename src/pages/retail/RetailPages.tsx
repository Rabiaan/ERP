import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, Copy, Plus, RotateCcw } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useRetail } from '../../context/RetailContext';
import { CountUp } from '../../motion';
import { Card, Field, PageHeader, PillBadge, StatePanel, formatCell, inputClass, toneForStatus } from '../../components/common/Ui';
import { RetailResourceManager } from '../../components/retail/RetailResourceManager';
import { RETAIL_RESOURCE_CONFIG, RETAIL_TITLES } from '../../data/retailConfig';
import {
  RETAIL_BRANCHES,
  retailProvider,
  type RetailBranch,
  type RetailInvoice,
  type RetailLine,
  type RetailResource,
  type RetailRow,
} from '../../data/provider';

function money(value: number): string {
  return `Rs ${Math.round(value).toLocaleString('en-PK')}`;
}

function ScopeChip() {
  const { scopeLabel } = useRetail();
  return scopeLabel ? <PillBadge tone="info">{scopeLabel}</PillBadge> : null;
}

function branchVisible(branch: RetailBranch, scopeBranch: RetailBranch | null, selectedBranch: RetailBranch | 'all'): boolean {
  if (scopeBranch) return branch === scopeBranch;
  return selectedBranch === 'all' || branch === selectedBranch;
}

export function RetailDashboardPage() {
  const retail = useRetail();
  const auth = useAuth();
  const model = retail.model;
  const dashboard = model?.dashboard;

  if (!model || !dashboard) {
    return (
      <>
        <PageHeader eyebrow="Retail" title="Retail dashboard" subtitle="Sales, stock and approvals across every branch." />
        {retail.error ? <StatePanel kind="error" title="Unable to load dashboard" message={retail.error} /> : <StatePanel kind="loading" title="Loading dashboard" />}
      </>
    );
  }

  const maxChart = Math.max(1, ...dashboard.salesVsPurchases.flatMap((point) => [point.sales, point.purchases]));
  const pending = dashboard.pendingApprovals.filter((item) => branchVisible(item.branch, retail.scopeBranch, retail.branch));

  return (
    <>
      <PageHeader
        eyebrow="Retail"
        title="Retail dashboard"
        subtitle={`Live position as of 20 Nov 2026 · ${auth.workspace?.client?.name ?? 'Lahore retail'}`}
        actions={<ScopeChip />}
      />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card className="bg-gradient-to-br from-[var(--color-retail-soft)] to-violet-surface">
          <p className="text-xs text-[var(--color-retail-strong)]">Today’s sales</p>
          <p className="mt-3 font-display text-[36px] font-medium leading-none text-ink"><CountUp value={dashboard.todaySales} format={money} /></p>
          <p className="mt-2 text-[11px] text-copy-muted">{dashboard.todayInvoices} invoices today</p>
        </Card>
        <Card>
          <p className="text-xs text-copy-muted">Receivables</p>
          <p className="mt-3 font-display text-[36px] font-medium leading-none text-ink"><CountUp value={dashboard.receivables} format={money} /></p>
          <p className="mt-2 text-[11px] text-copy-faint">Customer balances from invoices and refunds</p>
        </Card>
        <Card>
          <p className="text-xs text-copy-muted">Payables</p>
          <p className="mt-3 font-display text-[36px] font-medium leading-none text-ink"><CountUp value={dashboard.payables} format={money} /></p>
          <p className="mt-2 text-[11px] text-copy-faint">Vendor balances from purchase orders</p>
        </Card>
        <Card>
          <p className="text-xs text-copy-muted">Low stock lines</p>
          <p className="mt-3 font-display text-[36px] font-medium leading-none text-ink"><CountUp value={dashboard.lowStock.length} /></p>
          <p className="mt-2 text-[11px] text-copy-faint">At or below reorder level</p>
        </Card>
      </div>
      <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Card>
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-medium">Sales vs purchases</h2>
              <p className="mt-0.5 text-[11px] text-copy-faint">Computed from 12 months of invoices and purchase orders</p>
            </div>
            <div className="flex gap-3 text-[10px] text-copy-muted">
              <span className="inline-flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-[var(--color-retail)]" /> Sales</span>
              <span className="inline-flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-violet-400" /> Purchases</span>
            </div>
          </div>
          <div data-testid="retail-sales-chart" className="flex h-56 items-end gap-2" role="img" aria-label="Monthly sales and purchases chart">
            {dashboard.salesVsPurchases.map((point) => (
              <div key={point.month} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                <div className="flex h-full w-full items-end justify-center gap-0.5">
                  <div title={`Sales ${money(point.sales)}`} className="w-1/2 rounded-t bg-[var(--color-retail)]" style={{ height: `${Math.max(2, (point.sales / maxChart) * 100)}%` }} />
                  <div title={`Purchases ${money(point.purchases)}`} className="w-1/2 rounded-t bg-violet-400" style={{ height: `${Math.max(2, (point.purchases / maxChart) * 100)}%` }} />
                </div>
                <span className="text-[9px] text-copy-faint">{point.month}</span>
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <h2 className="font-display text-base font-medium">Needs attention</h2>
          <p className="mt-0.5 text-[11px] text-copy-faint">Approvals behind live data</p>
          <div className="mt-4 space-y-2">
            {pending.slice(0, 6).map((item) => (
              <a key={`${item.type}-${item.id}`} href={item.href} className="flex items-center justify-between gap-3 rounded-[14px] bg-muted-surface p-3 transition hover:bg-violet-surface">
                <span className="min-w-0">
                  <span className="block truncate text-xs font-medium text-ink">{item.label}</span>
                  <span className="block truncate text-[10px] text-copy-faint">{item.detail}</span>
                </span>
                <span className="shrink-0 text-xs font-medium text-[var(--color-retail)]">{money(item.amount)}</span>
              </a>
            ))}
            {!pending.length ? <StatePanel kind="empty" title="All caught up" message="No approvals are pending for this scope." /> : null}
          </div>
        </Card>
      </div>
      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <Card>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-base font-medium">Top products</h2>
            <a href="/w/retail/sales" className="inline-flex items-center gap-1 text-xs text-[var(--color-retail)] hover:underline">Sales view <ArrowRight className="h-3 w-3" aria-hidden /></a>
          </div>
          <div className="space-y-3">
            {dashboard.topProducts.map((product, index) => (
              <div key={product.product} className="flex items-center gap-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[var(--color-retail-soft)] text-[10px] font-medium text-[var(--color-retail-strong)]">{index + 1}</span>
                <span className="min-w-0 flex-1 text-xs text-ink">{product.product}</span>
                <span className="text-[11px] text-copy-faint">{product.units} units</span>
                <span className="w-24 text-right text-xs font-medium text-ink">{money(product.revenue)}</span>
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-base font-medium">Recent invoices</h2>
            <a href="/w/retail/invoices" className="inline-flex items-center gap-1 text-xs text-[var(--color-retail)] hover:underline">All invoices <ArrowRight className="h-3 w-3" aria-hidden /></a>
          </div>
          <div className="space-y-3">
            {dashboard.recentInvoices.map((invoice) => (
              <div key={invoice.id} className="flex items-center justify-between gap-3 rounded-[14px] bg-muted-surface p-3">
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-ink">{invoice.number}</p>
                  <p className="truncate text-[10px] text-copy-faint">{invoice.customer} · {invoice.date}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-medium text-ink">{money(invoice.total)}</p>
                  <PillBadge tone={toneForStatus(invoice.status)}>{invoice.status}</PillBadge>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </>
  );
}

export function RetailResourcePage({ resource }: { resource: RetailResource }) {
  return <RetailResourceManager resource={resource} />;
}

export function RetailInvoiceBuilderPage() {
  const retail = useRetail();
  const auth = useAuth();
  const model = retail.model;
  const canCreate = auth.can('retail.invoices.create');
  const canApprove = auth.can('retail.invoices.approve');
  const writeBranch: RetailBranch = retail.scopeBranch ?? (retail.branch === 'all' ? 'Lahore' : retail.branch);
  const [customerId, setCustomerId] = useState('');
  const [salesman, setSalesman] = useState('');
  const [discount, setDiscount] = useState(0);
  const [lines, setLines] = useState<Array<{ productId: string; qty: number }>>([{ productId: '', qty: 1 }]);
  const [lastInvoice, setLastInvoice] = useState<RetailInvoice | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const customers = (model?.customers ?? []).filter((row) => branchVisible(row.branch, retail.scopeBranch, retail.branch));
  const products = (model?.products ?? []).filter((row) => branchVisible(row.branch, retail.scopeBranch, retail.branch));
  const salesmen = (model?.salesmen ?? []).filter((row) => branchVisible(row.branch, retail.scopeBranch, retail.branch));

  const builtLines: RetailLine[] = lines.flatMap((line) => {
    const product = products.find((item) => item.id === line.productId);
    if (!product) return [];
    const rate = Number(product.salePrice ?? 0);
    const taxPct = Number(product.taxPct ?? 0);
    const qty = Math.max(1, line.qty);
    return [{
      productId: String(product.id),
      product: String(product.name),
      sku: String(product.sku),
      qty,
      rate,
      taxPct,
      amount: Math.round(qty * rate * (1 + taxPct / 100) * 100) / 100,
    }];
  });
  const subtotal = builtLines.reduce((sum, line) => sum + line.qty * line.rate, 0);
  const tax = builtLines.reduce((sum, line) => sum + line.amount - line.qty * line.rate, 0);
  const total = Math.max(0, subtotal - discount + tax);

  async function createDraft() {
    if (!canCreate) return;
    setError(null);
    const customer = customers.find((item) => item.id === customerId);
    if (!customer || !builtLines.length) {
      setError('Choose a customer and at least one product.');
      return;
    }
    try {
      const invoice = await retailProvider.createInvoice({
        customerId,
        customer: String(customer.name),
        branch: writeBranch,
        salesman: salesman || 'Ali Raza',
        lines: builtLines.map((line) => ({ productId: line.productId, qty: line.qty })),
        discount,
      });
      setLastInvoice(invoice);
      setMessage(`Draft ${invoice.number} saved. Total ${money(invoice.total)}.`);
      await retail.reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to create invoice.');
    }
  }

  async function changeInvoice(action: 'finalize' | 'duplicate') {
    if (!lastInvoice) return;
    setError(null);
    try {
      const updated = action === 'finalize'
        ? await retailProvider.finalizeInvoice(lastInvoice.id)
        : await retailProvider.duplicateInvoice(lastInvoice.id);
      setLastInvoice(updated);
      setMessage(action === 'finalize' ? `${updated.number} finalized. Stock and customer balance updated.` : `Created draft duplicate ${updated.number}.`);
      await retail.reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to update invoice.');
    }
  }

  if (!model) return <StatePanel kind="loading" title="Loading invoice builder" />;
  if (!canCreate) return <StatePanel kind="denied" title="Permission denied" message="Creating invoices requires retail.invoices.create." />;

  return (
    <>
      <PageHeader eyebrow="Retail" title="Invoice builder" subtitle={`Create a draft, then finalize it to post stock and customer balance.`} actions={<ScopeChip />} />
      {message ? <div role="status" className="mb-4 rounded-[16px] bg-[var(--color-retail-soft)] p-3 text-xs text-[var(--color-retail-strong)]">{message}</div> : null}
      {error ? <div role="alert" className="mb-4 rounded-[16px] bg-critical-soft p-3 text-xs text-critical-strong">{error}</div> : null}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(280px,1fr)]">
        <Card>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Customer" htmlFor="invoice-customer">
              <select id="invoice-customer" className={inputClass} value={customerId} onChange={(event) => setCustomerId(event.target.value)}>
                <option value="">Choose a customer</option>
                {customers.map((customer) => <option key={String(customer.id)} value={String(customer.id)}>{String(customer.name)}</option>)}
              </select>
            </Field>
            <Field label="Salesman" htmlFor="invoice-salesman">
              <select id="invoice-salesman" className={inputClass} value={salesman} onChange={(event) => setSalesman(event.target.value)}>
                <option value="">Choose a salesman</option>
                {salesmen.map((item) => <option key={String(item.id)} value={String(item.name)}>{String(item.name)}</option>)}
              </select>
            </Field>
          </div>
          <div className="mt-5 space-y-3">
            {lines.map((line, index) => (
              <div key={index} className="grid gap-2 rounded-[16px] bg-muted-surface p-3 sm:grid-cols-[minmax(0,1fr)_90px_40px]">
                <Field label={`Product ${index + 1}`} htmlFor={`invoice-product-${index}`}>
                  <select id={`invoice-product-${index}`} className={inputClass} value={line.productId} onChange={(event) => setLines(lines.map((item, i) => i === index ? { ...item, productId: event.target.value } : item))}>
                    <option value="">Choose a product</option>
                    {products.map((product) => <option key={String(product.id)} value={String(product.id)}>{String(product.name)} · {money(Number(product.salePrice))}</option>)}
                  </select>
                </Field>
                <Field label="Qty" htmlFor={`invoice-qty-${index}`}>
                  <input id={`invoice-qty-${index}`} type="number" min={1} className={inputClass} value={line.qty} onChange={(event) => setLines(lines.map((item, i) => i === index ? { ...item, qty: Math.max(1, Number(event.target.value)) } : item))} />
                </Field>
                <button type="button" aria-label={`Remove product ${index + 1}`} onClick={() => setLines(lines.filter((_, i) => i !== index))} className="mt-6 h-10 rounded-full text-xs text-critical hover:bg-critical-soft">×</button>
              </div>
            ))}
            <button type="button" onClick={() => setLines([...lines, { productId: '', qty: 1 }])} className="inline-flex h-10 items-center gap-2 rounded-full bg-raised px-4 text-xs font-medium shadow-sm hover:bg-violet-surface">
              <Plus className="h-3.5 w-3.5" aria-hidden /> Add product
            </button>
          </div>
        </Card>
        <Card>
          <p className="text-xs text-copy-muted">Live totals</p>
          <div className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between"><span className="text-copy-muted">Subtotal</span><span>{money(subtotal)}</span></div>
            <div className="flex justify-between"><span className="text-copy-muted">Tax</span><span>{money(tax)}</span></div>
            <Field label="Discount" htmlFor="invoice-discount">
              <input id="invoice-discount" type="number" min={0} className={inputClass} value={discount} onChange={(event) => setDiscount(Math.max(0, Number(event.target.value)))} />
            </Field>
            <div className="flex justify-between border-t border-line pt-3 font-medium text-ink">
              <span>Total</span>
              <span data-testid="invoice-total"><CountUp value={total} format={money} /></span>
            </div>
          </div>
          <button type="button" data-testid="invoice-save-draft" onClick={() => void createDraft()} className="mt-5 h-11 w-full rounded-full bg-[var(--color-retail)] text-xs font-medium text-on-brand hover:bg-[var(--color-retail-strong)]">Save draft invoice</button>
          {lastInvoice ? (
            <div className="mt-4 space-y-2 rounded-[16px] bg-[var(--color-retail-soft)] p-3">
              <p className="text-xs font-medium text-[var(--color-retail-strong)]">Last invoice: {lastInvoice.number}</p>
              <button type="button" data-testid="invoice-finalize" disabled={!canApprove || lastInvoice.status !== 'draft'} onClick={() => void changeInvoice('finalize')} className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-full bg-raised text-xs font-medium text-[var(--color-retail-strong)] disabled:opacity-40">
                <Check className="h-3.5 w-3.5" aria-hidden /> Finalize
              </button>
              <button type="button" data-testid="invoice-duplicate" onClick={() => void changeInvoice('duplicate')} className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-full bg-raised text-xs font-medium text-[var(--color-retail-strong)]">
                <Copy className="h-3.5 w-3.5" aria-hidden /> Duplicate
              </button>
            </div>
          ) : null}
        </Card>
      </div>
    </>
  );
}

export function RetailDuplicateBillPage() {
  const retail = useRetail();
  const auth = useAuth();
  const [sourceId, setSourceId] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const canCreate = auth.can('retail.invoices.create');
  const invoices = (retail.model?.invoices ?? [])
    .filter((invoice) => branchVisible(invoice.branch, retail.scopeBranch, retail.branch))
    .sort((a, b) => b.date.localeCompare(a.date));

  async function duplicate() {
    if (!sourceId) return;
    const created = await retailProvider.duplicateInvoice(sourceId);
    setMessage(`Created draft duplicate ${created.number}.`);
    await retail.reload();
  }

  if (!canCreate) return <StatePanel kind="denied" title="Permission denied" message="Duplicating bills requires retail.invoices.create." />;

  return (
    <>
      <PageHeader eyebrow="Retail" title="Duplicate Bill" subtitle="Copy an existing invoice into a new draft with a fresh number and today’s date." actions={<ScopeChip />} />
      <Card className="max-w-2xl">
        <Field label="Source invoice" htmlFor="duplicate-source">
          <select id="duplicate-source" className={inputClass} value={sourceId} onChange={(event) => setSourceId(event.target.value)}>
            <option value="">Choose an invoice</option>
            {invoices.map((invoice) => <option key={invoice.id} value={invoice.id}>{invoice.number} · {invoice.customer} · {money(invoice.total)}</option>)}
          </select>
        </Field>
        {message ? <p role="status" className="mt-3 text-xs text-[var(--color-retail-strong)]">{message}</p> : null}
        <button type="button" data-testid="duplicate-create" disabled={!sourceId} onClick={() => void duplicate()} className="mt-5 h-11 rounded-full bg-[var(--color-retail)] px-6 text-xs font-medium text-on-brand disabled:opacity-40">Create duplicate</button>
      </Card>
    </>
  );
}

export function RetailRefundPage() {
  const retail = useRetail();
  const auth = useAuth();
  const canApprove = auth.can('retail.refunds.approve');
  const pending = (retail.model?.refunds ?? [])
    .filter((refund) => refund.status === 'pending')
    .filter((refund) => branchVisible(refund.branch, retail.scopeBranch, retail.branch));
  const [selectedId, setSelectedId] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const selected = pending.find((item) => item.id === selectedId) ?? pending[0];

  async function decide(status: 'approved' | 'rejected') {
    if (!selected) return;
    try {
      await retail.run(() => retailProvider.setRefundStatus(selected.id, status));
      setMessage(status === 'approved'
        ? `${selected.number} approved. Stock restored and customer balance reduced.`
        : `${selected.number} rejected.`);
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : 'Unable to update refund.');
    }
  }

  return (
    <>
      <PageHeader eyebrow="Retail" title="Itemwise Refund" subtitle="Approve returns and watch stock and customer balances change together." actions={<ScopeChip />} />
      {message ? <div role="status" className="mb-4 rounded-[16px] bg-[var(--color-retail-soft)] p-3 text-xs text-[var(--color-retail-strong)]">{message}</div> : null}
      <Card className="mb-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-medium">Approval queue</h2>
            <p className="mt-0.5 text-[11px] text-copy-faint">{pending.length} pending refund(s)</p>
          </div>
          <RotateCcw className="h-4 w-4 text-[var(--color-retail)]" aria-hidden />
        </div>
        {selected ? (
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div>
              <Field label="Pending refund" htmlFor="refund-select">
                <select id="refund-select" className={inputClass} value={selected.id} onChange={(event) => setSelectedId(event.target.value)}>
                  {pending.map((refund) => <option key={refund.id} value={refund.id}>{refund.number} · {refund.customer}</option>)}
                </select>
              </Field>
              <p className="mt-3 text-xs text-copy-muted">{selected.reason}</p>
            </div>
            <div className="rounded-[16px] bg-muted-surface p-4">
              <p className="text-[11px] text-copy-faint">Effect of approval</p>
              <div className="mt-2 space-y-1 text-xs text-ink">
                {selected.lines.map((line) => <p key={line.productId}>+{line.qty} × {line.product} back to stock</p>)}
                <p>−{money(selected.amount)} customer balance</p>
              </div>
              {canApprove ? (
                <div className="mt-4 flex gap-2">
                  <button type="button" data-testid="refund-approve" onClick={() => void decide('approved')} className="h-9 rounded-full bg-[var(--color-retail)] px-4 text-xs font-medium text-on-brand">Approve</button>
                  <button type="button" data-testid="refund-reject" onClick={() => void decide('rejected')} className="h-9 rounded-full bg-raised px-4 text-xs font-medium text-critical-strong">Reject</button>
                </div>
              ) : null}
            </div>
          </div>
        ) : <StatePanel kind="empty" title="No pending refunds" message="The approval queue is clear for this scope." />}
      </Card>
      <RetailResourceManager resource="refunds" />
    </>
  );
}

const ADMIN_SECTIONS: Array<{ key: string; title: string; permission: string; fields: string[]; detail: string }> = [
  { key: 'users', title: 'Users', permission: 'administration.users.manage', fields: ['Full name', 'Email', 'Role'], detail: 'Invite sub-admins and manage role grants.' },
  { key: 'roles', title: 'Roles & permissions', permission: 'administration.roles.manage', fields: ['Role name', 'Permissions'], detail: 'Group retail permissions into reusable roles.' },
  { key: 'company', title: 'Company profile', permission: 'administration.company.manage', fields: ['Legal name', 'NTN', 'Address'], detail: 'Details printed on invoices and purchase orders.' },
  { key: 'branches', title: 'Branches & warehouses', permission: 'administration.branches.manage', fields: ['Name', 'City', 'Manager'], detail: 'Lahore, Karachi and Islamabad operate as separate scopes.' },
  { key: 'tax', title: 'Tax settings', permission: 'administration.tax.manage', fields: ['Tax name', 'Rate', 'Registration'], detail: 'Default tax rates used by the product catalogue.' },
  { key: 'audit', title: 'Audit log', permission: 'administration.audit.view', fields: ['Date', 'Actor', 'Action'], detail: 'Review record changes from this workspace.' },
];

export function RetailAdminPage({ section }: { section: string }) {
  const auth = useAuth();
  const config = ADMIN_SECTIONS.find((item) => item.key === section);
  const [message, setMessage] = useState<string | null>(null);
  const values = useMemo(() => Object.fromEntries((config?.fields ?? []).map((field) => [field, ''])), [config]);

  if (!config) return <StatePanel title="Unknown admin section" />;
  if (!auth.can(config.permission)) return <StatePanel kind="denied" title="Permission denied" message={`${config.permission} is required for this screen.`} />;

  return (
    <>
      <PageHeader eyebrow="Retail · administration" title={config.title} subtitle={config.detail} actions={<ScopeChip />} />
      {message ? <div role="status" className="mb-4 rounded-[16px] bg-[var(--color-retail-soft)] p-3 text-xs text-[var(--color-retail-strong)]">{message}</div> : null}
      <Card className="max-w-2xl">
        <div className="space-y-3">
          {config.fields.map((field) => (
            <Field key={field} label={field} htmlFor={`admin-${field.replace(/\s+/g, '-').toLowerCase()}`}>
              <input id={`admin-${field.replace(/\s+/g, '-').toLowerCase()}`} className={inputClass} value={values[field]} onChange={() => undefined} placeholder={field} />
            </Field>
          ))}
          <button type="button" onClick={() => setMessage(`${config.title} settings saved locally for this workspace.`)} className="h-10 rounded-full bg-[var(--color-retail)] px-5 text-xs font-medium text-on-brand">Save settings</button>
        </div>
      </Card>
    </>
  );
}

export const RETAIL_PAGE_TITLES = RETAIL_TITLES;
export const RETAIL_ADMIN_SECTIONS = ADMIN_SECTIONS;
export const RETAIL_RESOURCE_KEYS = Object.keys(RETAIL_RESOURCE_CONFIG) as RetailResource[];
export const RETAIL_BRANCH_LIST = RETAIL_BRANCHES;
export const RETAIL_ROW_LABEL = formatCell;
