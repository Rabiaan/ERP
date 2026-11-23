import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Columns3, Download, Plus, Save, Upload } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useRetail } from '../../context/RetailContext';
import { CountUp, ExpandFromOrigin, SideDrawer, useMotionOrigin } from '../../motion';
import {
  Card,
  DataGrid,
  Field,
  PageHeader,
  PillBadge,
  SearchInput,
  StatePanel,
  Toolbar,
  formatCell,
  inputClass,
  toneForStatus,
} from '../common/Ui';
import { RETAIL_RESOURCE_CONFIG } from '../../data/retailConfig';
import {
  queryRetailRows,
  retailCsv,
  retailProvider,
  validateRetailImport,
  type RetailBranch,
  type RetailPurchase,
  type RetailQuery,
  type RetailResource,
  type RetailRow,
} from '../../data/provider';

type Row = RetailRow;

function toNumber(value: unknown, fallback = 0): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function money(value: unknown): string {
  return `Rs ${toNumber(value).toLocaleString('en-PK', { maximumFractionDigits: 0 })}`;
}

function readOnlyLabel(value: unknown): string {
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  return String(value ?? '—');
}

function downloadText(filename: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function RetailResourceManager({ resource }: { resource: RetailResource }) {
  const config = RETAIL_RESOURCE_CONFIG[resource];
  const auth = useAuth();
  const retail = useRetail();
  const { setOriginFromEvent } = useMotionOrigin();
  const anchorRef = useRef<HTMLElement | null>(null);
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<{ key: string; dir: 'asc' | 'desc' }>({ key: 'id', dir: 'asc' });
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [visibleColumns, setVisibleColumns] = useState<string[]>(config.columns.slice(0, 6).map((column) => column.key));
  const [columnPickerOpen, setColumnPickerOpen] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [detail, setDetail] = useState<Row | null>(null);
  const [editor, setEditor] = useState<Row | 'new' | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [receiving, setReceiving] = useState<RetailPurchase | null>(null);
  const [receiveQuantities, setReceiveQuantities] = useState<Record<string, number>>({});
  const [filterName, setFilterName] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [formErrors, setFormErrors] = useState<string[]>([]);
  const [importPreview, setImportPreview] = useState<{ rows: Row[]; errors: string[] } | null>(null);

  const permission = (action: string) => `${config.permission}.${action}`;
  const canView = auth.can(permission('view'));
  const canCreate = !config.readOnly && auth.can(permission('create'));
  const canUpdate = !config.readOnly && auth.can(permission('update'));
  const canDelete = !config.readOnly && auth.can(permission('delete'));
  const canExport = auth.can(permission('export'));
  const writeBranch: RetailBranch = retail.scopeBranch ?? (retail.branch === 'all' ? 'Lahore' : retail.branch);

  useEffect(() => {
    setQ('');
    setPage(1);
    setFilters({});
    setSelected([]);
    setVisibleColumns(config.columns.slice(0, 6).map((column) => column.key));
    setMessage(null);
  }, [resource]);

  const query = useMemo<RetailQuery>(() => ({
    q,
    sort: sort.key,
    dir: sort.dir,
    page,
    perPage,
    filters: Object.fromEntries(Object.entries(filters).filter(([, value]) => value.trim())),
    branch: retail.scopeBranch ?? (retail.branch === 'all' ? null : retail.branch),
  }), [filters, page, perPage, q, retail.branch, retail.scopeBranch, sort.dir, sort.key]);

  const result = useMemo(
    () => (retail.model ? queryRetailRows(retail.model, resource, query) : null),
    [query, resource, retail.model],
  );

  const savedFilters = (retail.model?.savedFilters ?? []).filter((item) => item.resource === resource);

  function resetForm(row: Row | 'new') {
    const fields = config.fields;
    setForm(
      row === 'new'
        ? Object.fromEntries(fields.map((field) => [field.key, field.key === 'branch' ? writeBranch : '']))
        : Object.fromEntries(
          fields.map((field) => [field.key, row[field.key] === null || row[field.key] === undefined ? '' : String(row[field.key])]),
        ),
    );
    setFormErrors([]);
    setEditor(row);
  }

  function validate(values: Record<string, string>): string[] {
    const required = new Set(['name', 'sku', 'customer', 'vendor']);
    return config.fields
      .filter((field) => required.has(field.key) && !String(values[field.key] ?? '').trim())
      .map((field) => `${field.label} is required.`);
  }

  function payloadFromForm(): Record<string, unknown> {
    const values: Record<string, unknown> = {};
    config.fields.forEach((field) => {
      const raw = form[field.key] ?? '';
      if (field.type === 'number') values[field.key] = raw === '' ? 0 : toNumber(raw);
      else if (field.key === 'isActive') values[field.key] = raw === 'true';
      else values[field.key] = raw;
    });
    return values;
  }

  async function saveEditor(event: React.FormEvent) {
    event.preventDefault();
    if (!editor) return;
    const errors = validate(form);
    setFormErrors(errors);
    if (errors.length) return;
    setBusy(true);
    setMessage(null);
    try {
      await retail.run(async () => {
        if (editor === 'new') await retailProvider.createRecord(resource, payloadFromForm(), writeBranch);
        else await retailProvider.updateRecord(resource, String(editor.id), payloadFromForm());
      });
      setEditor(null);
      setMessage(editor === 'new' ? 'Record created.' : 'Record updated.');
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : 'Unable to save record.');
    } finally {
      setBusy(false);
    }
  }

  async function removeSelected() {
    if (!selected.length) return;
    setBusy(true);
    try {
      await retail.run(async () => {
        for (const id of selected) await retailProvider.deleteRecord(resource, id);
      });
      setMessage(`${selected.length} record(s) deleted.`);
      setSelected([]);
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : 'Unable to delete records.');
    } finally {
      setBusy(false);
    }
  }

  async function performAction(row: Row, actionId: string) {
    setBusy(true);
    setMessage(null);
    try {
      if (actionId === 'finalize') {
        await retail.run(() => retailProvider.finalizeInvoice(String(row.id)));
        setMessage(`Invoice ${String(row.number ?? row.id)} finalized. Stock and balance updated.`);
      } else if (actionId === 'duplicate') {
        await retail.run(() => retailProvider.duplicateInvoice(String(row.id)));
        setMessage('Draft duplicate created.');
      } else if (actionId === 'approve' && resource === 'refunds') {
        await retail.run(() => retailProvider.setRefundStatus(String(row.id), 'approved'));
        setMessage('Refund approved. Stock restored and customer balance reduced.');
      } else if (actionId === 'approve') {
        await retail.run(() => retailProvider.setRowStatus(resource as 'expenses' | 'purchase-returns', String(row.id), 'approved'));
        setMessage('Request approved.');
      } else if (actionId === 'reject' && resource === 'refunds') {
        await retail.run(() => retailProvider.setRefundStatus(String(row.id), 'rejected'));
        setMessage('Refund rejected.');
      } else if (actionId === 'reject') {
        await retail.run(() => retailProvider.setRowStatus(resource as 'expenses' | 'purchase-returns', String(row.id), 'rejected'));
        setMessage('Request rejected.');
      } else if (actionId === 'receive') {
        setReceiving(row as RetailPurchase);
        setReceiveQuantities(Object.fromEntries((row as RetailPurchase).lines.map((line) => [line.productId, line.qty - line.received])));
      }
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : 'Unable to complete action.');
    } finally {
      setBusy(false);
    }
  }

  async function submitReceive(event: React.FormEvent) {
    event.preventDefault();
    if (!receiving) return;
    setBusy(true);
    try {
      await retail.run(() => retailProvider.receivePurchase(String(receiving.id), receiveQuantities));
      setMessage(`Purchase ${receiving.number} received. Stock updated.`);
      setReceiving(null);
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : 'Unable to receive purchase.');
    } finally {
      setBusy(false);
    }
  }

  function previewImport() {
    const validation = validateRetailImport(resource, importText, writeBranch);
    setImportPreview(validation);
    setMessage(validation.errors.length ? `${validation.errors.length} validation error(s).` : `${validation.rows.length} row(s) ready to import.`);
  }

  async function commitImport() {
    if (!importPreview || importPreview.errors.length) return;
    setBusy(true);
    try {
      await retail.run(() => retailProvider.bulkCreate(resource, importPreview.rows, writeBranch));
      setImportOpen(false);
      setImportText('');
      setImportPreview(null);
      setMessage(`${importPreview.rows.length} row(s) imported.`);
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : 'Unable to import rows.');
    } finally {
      setBusy(false);
    }
  }

  async function saveFilter() {
    if (!filterName.trim()) return;
    await retail.run(() => retailProvider.saveFilter(resource, filterName.trim(), query));
    setFilterName('');
  }

  function renderCell(value: unknown, format?: string) {
    if (format === 'status') return <PillBadge tone={toneForStatus(value)}>{formatCell(value)}</PillBadge>;
    if (format === 'currency') return money(value);
    if (format === 'number') return toNumber(value).toLocaleString('en-PK');
    return formatCell(readOnlyLabel(value));
  }

  if (!canView) {
    return (
      <>
        <PageHeader eyebrow="Retail" title={config.title} />
        <StatePanel kind="denied" title="You cannot view this screen" message={`Your role needs ${permission('view')}.`} />
      </>
    );
  }

  const allRows = result?.data ?? [];
  const total = result?.meta?.total ?? allRows.length;
  const columns = [
    ...(canDelete ? [{
      key: 'select',
      header: (
        <input
          type="checkbox"
          aria-label="Select all rows on this page"
          checked={allRows.length > 0 && allRows.every((row) => selected.includes(String(row.id)))}
          onChange={(event) => setSelected(event.target.checked ? allRows.map((row) => String(row.id)) : [])}
          className="h-3.5 w-3.5 accent-[var(--color-retail)]"
        />
      ),
      render: (row: Row) => (
        <input
          type="checkbox"
          aria-label={`Select row ${String(row.id)}`}
          checked={selected.includes(String(row.id))}
          onChange={(event) => setSelected(event.target.checked ? [...selected, String(row.id)] : selected.filter((id) => id !== String(row.id)))}
          className="h-3.5 w-3.5 accent-[var(--color-retail)]"
        />
      ),
    }] : []),
    ...config.columns
      .filter((column) => visibleColumns.includes(column.key))
      .map((column) => ({
        key: column.key,
        header: column.header,
        render: (row: Row) => (
          <ExpandFromOrigin open={detail?.id === row.id}>
            {renderCell(row[column.key], column.format)}
          </ExpandFromOrigin>
        ),
      })),
    {
      key: 'actions',
      header: 'Actions',
      render: (row: Row) => (
        <div className="flex flex-wrap gap-2">
          {canUpdate ? <button type="button" onClick={() => resetForm(row)} className="text-xs font-medium text-[var(--color-retail)] hover:underline">Edit</button> : null}
          {config.actions
            .filter((item) => auth.can(item.permission))
            .map((item) => (
              <button key={item.id} type="button" data-testid={`retail-action-${item.id}`} disabled={busy} onClick={() => void performAction(row, item.id)} className="text-xs font-medium text-[var(--color-retail)] hover:underline disabled:opacity-50">
                {item.label}
              </button>
            ))}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Retail"
        title={config.title}
        subtitle={config.description}
        actions={
          <>
            {retail.scopeLabel ? <PillBadge tone="info">{retail.scopeLabel}</PillBadge> : null}
            {canExport ? (
              <button
                type="button"
                data-testid="retail-export"
                onClick={() => retail.model && downloadText(`retail-${resource}.csv`, retailCsv(retail.model, resource, query))}
                className="inline-flex h-10 items-center gap-2 rounded-full bg-raised px-4 text-xs font-medium shadow-sm hover:bg-violet-surface"
              >
                <Download className="h-3.5 w-3.5" aria-hidden /> Export
              </button>
            ) : null}
            {canCreate ? (
              <button
                type="button"
                data-testid="retail-new"
                onClick={() => resetForm('new')}
                className="inline-flex h-10 items-center gap-2 rounded-full bg-[var(--color-retail)] px-4 text-xs font-medium text-on-brand hover:bg-[var(--color-retail-strong)]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden /> New
              </button>
            ) : null}
            {canCreate ? (
              <button
                type="button"
                data-testid="retail-import-open"
                onClick={() => setImportOpen(true)}
                className="inline-flex h-10 items-center gap-2 rounded-full bg-raised px-4 text-xs font-medium shadow-sm hover:bg-violet-surface"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden /> Import CSV
              </button>
            ) : null}
          </>
        }
      />
      {message ? <div role="status" className="mb-4 rounded-[16px] bg-[var(--color-retail-soft)] p-3 text-xs text-[var(--color-retail-strong)]">{message}</div> : null}
      <Toolbar>
        <SearchInput value={q} onChange={(value) => { setQ(value); setPage(1); }} placeholder={`Search ${config.title.toLowerCase()}`} />
        <button
          type="button"
          onClick={() => setColumnPickerOpen((open) => !open)}
          aria-expanded={columnPickerOpen}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-raised px-4 text-xs font-medium shadow-sm hover:bg-violet-surface"
        >
          <Columns3 className="h-3.5 w-3.5" aria-hidden /> Columns
        </button>
        <select
          aria-label="Rows per page"
          className="h-10 rounded-full border border-line bg-surface px-3 text-xs"
          value={perPage}
          onChange={(event) => { setPerPage(Number(event.target.value)); setPage(1); }}
        >
          {[10, 25, 50].map((value) => <option key={value} value={value}>{value} / page</option>)}
        </select>
        {selected.length && canDelete ? (
          <button type="button" onClick={() => void removeSelected()} disabled={busy} className="h-10 rounded-full bg-critical px-4 text-xs font-medium text-white disabled:opacity-50">
            Delete {selected.length}
          </button>
        ) : null}
      </Toolbar>
      {columnPickerOpen ? (
        <Card className="mb-4">
          <p className="mb-3 text-xs font-medium text-ink">Visible columns</p>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {config.columns.map((column) => (
              <label key={column.key} className="flex items-center gap-2 text-xs text-ink-soft">
                <input
                  type="checkbox"
                  checked={visibleColumns.includes(column.key)}
                  onChange={(event) => setVisibleColumns(event.target.checked ? [...visibleColumns, column.key] : visibleColumns.filter((key) => key !== column.key))}
                  className="h-3.5 w-3.5 accent-[var(--color-retail)]"
                />
                {column.header}
              </label>
            ))}
          </div>
        </Card>
      ) : null}
      {config.filters.length ? (
        <div className="mb-4 flex flex-wrap gap-2">
          {config.filters.map((filter) => (
            <input
              key={filter}
              aria-label={`Filter by ${filter}`}
              placeholder={`Filter: ${filter}`}
              value={filters[filter] ?? ''}
              onChange={(event) => { setFilters({ ...filters, [filter]: event.target.value }); setPage(1); }}
              className="h-9 w-40 rounded-full border border-line bg-surface px-3 text-xs outline-none focus:border-[var(--color-retail)]"
            />
          ))}
        </div>
      ) : null}
      {savedFilters.length ? (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {savedFilters.map((saved) => (
            <span key={saved.id} className="inline-flex items-center gap-1 rounded-full bg-[var(--color-retail-soft)] px-3 py-1 text-[11px] text-[var(--color-retail-strong)]">
              <button type="button" onClick={() => { setFilters(saved.query.filters ?? {}); setQ(saved.query.q ?? ''); setPage(1); }}>{saved.name}</button>
              <button type="button" aria-label={`Delete filter ${saved.name}`} onClick={() => void retail.run(() => retailProvider.deleteFilter(String(saved.id)))}>×</button>
            </span>
          ))}
        </div>
      ) : null}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <input
          aria-label="Saved filter name"
          placeholder="Save current view as…"
          value={filterName}
          onChange={(event) => setFilterName(event.target.value)}
          className="h-9 w-52 rounded-full border border-line bg-surface px-3 text-xs outline-none focus:border-[var(--color-retail)]"
        />
        <button type="button" onClick={() => void saveFilter()} className="inline-flex h-9 items-center gap-1 rounded-full bg-raised px-3 text-xs shadow-sm hover:bg-violet-surface">
          <Save className="h-3.5 w-3.5" aria-hidden /> Save filter
        </button>
        <span className="text-[11px] text-copy-faint"><CountUp value={total} /> records</span>
      </div>
      <div data-testid={`retail-${resource}-table`}>
        <Card>
          {retail.loading && !result ? <StatePanel kind="loading" title="Loading retail records" /> : (
            <DataGrid
              rows={allRows}
              columns={columns}
              sort={sort}
              onSort={(key) => setSort((current) => ({ key, dir: current.key === key && current.dir === 'asc' ? 'desc' : 'asc' }))}
              onRowClick={(row, _index, event) => {
                setOriginFromEvent(event);
                anchorRef.current = event.currentTarget;
                setDetail(row);
              }}
            />
          )}
          <div className="mt-4 flex items-center justify-between gap-3">
            <button type="button" disabled={page <= 1} onClick={() => setPage((value) => value - 1)} className="h-9 rounded-full bg-muted-surface px-4 text-xs font-medium disabled:opacity-40">Previous</button>
            <span className="text-xs text-copy-faint">Page {page}</span>
            <button type="button" disabled={allRows.length < perPage} onClick={() => setPage((value) => value + 1)} className="h-9 rounded-full bg-muted-surface px-4 text-xs font-medium disabled:opacity-40">Next</button>
          </div>
        </Card>
      </div>

      <SideDrawer
        open={detail !== null}
        onClose={() => setDetail(null)}
        title={detail ? String(detail.number ?? detail.name ?? detail.id) : ''}
        description={`${config.title} detail`}
        anchorRef={anchorRef}
      >
        {detail ? (
          <div className="space-y-4">
            <dl className="grid grid-cols-2 gap-3">
              {Object.entries(detail)
                .filter(([key, value]) => key !== 'lines' && value !== null && typeof value !== 'object')
                .map(([key, value]) => (
                  <div key={key} className="rounded-[14px] bg-muted-surface p-3">
                    <dt className="text-[10px] uppercase tracking-wide text-copy-faint">{key.replace(/([A-Z])/g, ' $1')}</dt>
                    <dd className="mt-1 text-xs text-ink">{formatCell(value)}</dd>
                  </div>
                ))}
            </dl>
            {'lines' in detail && Array.isArray(detail.lines) && detail.lines.length ? (
              <DataGrid
                rows={detail.lines as Array<Record<string, unknown>>}
                columns={[
                  { key: 'product', header: 'Product' },
                  { key: 'qty', header: 'Qty' },
                  { key: 'rate', header: 'Rate', render: (line) => money(line.rate) },
                  { key: 'amount', header: 'Amount', render: (line) => money(line.amount) },
                ]}
              />
            ) : null}
          </div>
        ) : null}
      </SideDrawer>

      <SideDrawer
        open={editor !== null}
        onClose={() => setEditor(null)}
        title={editor === 'new' ? `New ${config.title.replace(/s$/, '')}` : `Edit ${config.title.replace(/s$/, '')}`}
        description={editor === 'new' ? `Created in ${writeBranch} branch.` : String(editor?.id ?? '')}
      >
        <form onSubmit={(event) => void saveEditor(event)} className="space-y-3">
          {config.fields.map((field) => (
            <Field key={field.key} label={field.label} htmlFor={`retail-field-${field.key}`}>
              {field.options ? (
                <select id={`retail-field-${field.key}`} className={inputClass} value={form[field.key] ?? ''} onChange={(event) => setForm({ ...form, [field.key]: event.target.value })}>
                  <option value="">Choose…</option>
                  {field.options.map((option) => <option key={option} value={option}>{option}</option>)}
                </select>
              ) : (
                <input
                  id={`retail-field-${field.key}`}
                  type={field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : 'text'}
                  step={field.type === 'number' ? '0.01' : undefined}
                  className={inputClass}
                  value={form[field.key] ?? ''}
                  onChange={(event) => setForm({ ...form, [field.key]: event.target.value })}
                />
              )}
            </Field>
          ))}
          {formErrors.length ? <ul role="alert" className="space-y-1 text-xs text-critical-strong">{formErrors.map((error) => <li key={error}>{error}</li>)}</ul> : null}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setEditor(null)} className="h-10 rounded-full px-4 text-xs font-medium text-copy-muted hover:bg-muted-surface">Cancel</button>
            <button type="submit" data-testid="retail-form-save" disabled={busy} className="h-10 rounded-full bg-[var(--color-retail)] px-5 text-xs font-medium text-on-brand disabled:opacity-50">Save</button>
          </div>
        </form>
      </SideDrawer>

      <SideDrawer
        open={importOpen}
        onClose={() => { setImportOpen(false); setImportPreview(null); }}
        title={`Import ${config.title}`}
        description="Paste CSV with a header row. Validation runs before anything is saved."
        width="520px"
      >
        <div className="space-y-3">
          <Field label="CSV data" htmlFor="retail-import-csv">
            <textarea id="retail-import-csv" rows={10} className={`${inputClass} h-auto py-3 font-mono text-[11px]`} value={importText} onChange={(event) => setImportText(event.target.value)} placeholder={`name,sku,salePrice\nExample item,RTL-999,450`} />
          </Field>
          <button type="button" data-testid="retail-import-validate" onClick={previewImport} className="h-10 rounded-full bg-[var(--color-retail)] px-5 text-xs font-medium text-on-brand">Validate import</button>
          {importPreview ? (
            <div>
              {importPreview.errors.length ? (
                <ul role="alert" className="space-y-1 text-xs text-critical-strong">
                  {importPreview.errors.slice(0, 12).map((error) => <li key={error}>{error}</li>)}
                </ul>
              ) : (
                <p role="status" className="text-xs text-[var(--color-retail-strong)]">{importPreview.rows.length} row(s) passed validation.</p>
              )}
              {importPreview.rows.length ? (
                <div className="mt-3 max-h-52 overflow-auto rounded-[14px] border border-line">
                  <DataGrid
                    rows={importPreview.rows.slice(0, 8)}
                    columns={config.columns.slice(0, 4).map((column) => ({ key: column.key, header: column.header }))}
                  />
                </div>
              ) : null}
            </div>
          ) : null}
          <button type="button" data-testid="retail-import-commit" onClick={() => void commitImport()} disabled={busy || !importPreview || importPreview.errors.length > 0} className="h-10 rounded-full bg-ink px-5 text-xs font-medium text-white disabled:opacity-50">
            Import {importPreview?.rows.length ?? 0} row(s)
          </button>
        </div>
      </SideDrawer>

      <SideDrawer
        open={receiving !== null}
        onClose={() => setReceiving(null)}
        title={`Receive ${receiving?.number ?? ''}`}
        description="Confirm quantities received. Stock updates when you save."
      >
        <form onSubmit={(event) => void submitReceive(event)} className="space-y-3">
          {receiving?.lines.map((line) => (
            <Field key={line.productId} label={`${line.product} (ordered ${line.qty}, received ${line.received})`} htmlFor={`receive-${line.productId}`}>
              <input
                id={`receive-${line.productId}`}
                type="number"
                min={line.received}
                max={line.qty}
                className={inputClass}
                value={receiveQuantities[line.productId] ?? 0}
                onChange={(event) => setReceiveQuantities({ ...receiveQuantities, [line.productId]: Math.min(line.qty, Math.max(0, Number(event.target.value))) })}
              />
            </Field>
          ))}
          <button type="submit" disabled={busy} className="h-10 rounded-full bg-[var(--color-retail)] px-5 text-xs font-medium text-on-brand disabled:opacity-50">Receive stock</button>
        </form>
      </SideDrawer>
    </>
  );
}
