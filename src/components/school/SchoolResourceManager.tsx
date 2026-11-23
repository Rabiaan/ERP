import React, { useMemo, useRef, useState } from 'react';
import { Pencil, Plus } from 'lucide-react';
import { Card, PageHeader, PermissionGate, SearchInput, StatePanel, Toolbar, type GridColumn } from '../common/Ui';
import { ResourceTable } from '../common/ResourceTable';
import { ResourceForm } from '../common/ResourceForm';
import { ExpandFromOrigin, SideDrawer, useMotionOrigin } from '../../motion';
import { useSchool } from '../../context/SchoolContext';
import { useAuth } from '../../context/AuthContext';
import { SCHOOL_RESOURCE_CONFIG, schoolPermissionDeniedMessage } from '../../data/schoolConfig';
import { schoolResourceRows, type LooseRow, type SchoolFeeInvoice, type SchoolResourceKey } from '../../data/provider';
import { StudentProfile } from './StudentProfile';
import { PaymentReceipt } from './PaymentReceipt';

const PAGE_SIZE = 10;

function blankRow(fields: Array<{ key: string }>): LooseRow {
  const row: LooseRow = { id: '' };
  for (const field of fields) row[field.key] = '';
  return row;
}

export function SchoolResourceManager({ resource }: { resource: SchoolResourceKey }) {
  const config = SCHOOL_RESOURCE_CONFIG[resource];
  const school = useSchool();
  const auth = useAuth();
  const { setOriginFromEvent } = useMotionOrigin();
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<{ key: string; dir: 'asc' | 'desc' } | null>(null);
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState<LooseRow | null>(null);
  const [creating, setCreating] = useState(false);
  const [detail, setDetail] = useState<LooseRow | null>(null);
  const [profileId, setProfileId] = useState<string | null>(null);
  const [paying, setPaying] = useState<SchoolFeeInvoice | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [formErrors, setFormErrors] = useState<Partial<Record<string, string>>>({});
  const [busy, setBusy] = useState(false);
  const rowAnchor = useRef<HTMLTableRowElement | null>(null);

  const canView = auth.can(`${config.permission}.view`);
  const canCreate = auth.can(`${config.permission}.create`);
  const canUpdate = auth.can(`${config.permission}.update`);

  const rows = useMemo(
    () => (school.model ? schoolResourceRows(school.model, resource, school.scope) : []),
    [school.model, resource, school.scope],
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    let next = rows;
    if (needle) {
      next = next.filter((row) =>
        config.searchKeys.some((key) => String(row[key] ?? '').toLowerCase().includes(needle)),
      );
    }
    if (sort) {
      const { key, dir } = sort;
      next = [...next].sort((a, b) => {
        const left = a[key];
        const right = b[key];
        const result = typeof left === 'number' && typeof right === 'number'
          ? left - right
          : String(left ?? '').localeCompare(String(right ?? ''));
        return dir === 'asc' ? result : -result;
      });
    }
    return next;
  }, [rows, query, sort, config.searchKeys]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount - 1);
  const pageRows = filtered.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);

  function toggleSort(key: string) {
    setSort((current) =>
      current?.key === key
        ? { key, dir: current.dir === 'asc' ? 'desc' : 'asc' }
        : { key, dir: 'asc' },
    );
  }

  function openCreate() {
    setFormError(null);
    setFormErrors({});
    setEditing(blankRow(config.fields));
    setCreating(true);
  }

  function openEdit(row: LooseRow) {
    setFormError(null);
    setFormErrors({});
    setEditing({ ...row });
    setCreating(false);
  }

  async function submitForm() {
    if (!editing) return;
    const errors: Partial<Record<string, string>> = {};
    for (const field of config.fields) {
      if (field.required && String(editing[field.key] ?? '').trim() === '') {
        errors[field.key] = `${field.label} is required.`;
      }
    }
    setFormErrors(errors);
    if (Object.keys(errors).length) return;
    setBusy(true);
    setFormError(null);
    try {
      if (creating) {
        if (resource === 'students') {
          await school.createStudent({
            name: String(editing.name ?? ''),
            className: String(editing.className ?? ''),
            guardianName: String(editing.guardianName ?? ''),
          });
        } else {
          await school.createResource(resource, editing);
        }
        setMessage(`New ${config.singular} created.`);
      } else {
        await school.updateResource(resource, editing.id, editing);
        setMessage(`${config.singular} updated.`);
      }
      setEditing(null);
      setCreating(false);
    } catch (caught) {
      setFormError(caught instanceof Error ? caught.message : 'The record could not be saved.');
    } finally {
      setBusy(false);
    }
  }

  const columns = useMemo<Array<GridColumn<LooseRow>>>(() => {
    const actions: GridColumn<LooseRow> = {
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      render: (row) => (
        <span className="flex items-center justify-end gap-1.5">
          {resource === 'fee-invoices' && Number(row.balance ?? 0) > 0 && canCreate ? (
            <button
              type="button"
              data-testid={`record-payment-${row.id}`}
              data-balance={Number(row.balance ?? 0)}
              onClick={(event) => {
                event.stopPropagation();
                setOriginFromEvent(event);
                setPaying(row as unknown as SchoolFeeInvoice);
              }}
              className="rounded-full bg-[var(--color-school-soft,var(--color-school-soft))] px-3 py-1.5 text-[11px] font-medium text-[var(--color-school-strong,var(--color-school-strong))] transition hover:bg-[var(--color-school,var(--color-school))]/20"
            >
              Record payment
            </button>
          ) : null}
          {canUpdate ? (
            <button
              type="button"
              aria-label={`Edit ${String(row.name ?? row.number ?? row.id)}`}
              onClick={(event) => {
                event.stopPropagation();
                openEdit(row);
              }}
              className="grid h-7 w-7 place-items-center rounded-full text-copy-faint transition hover:bg-muted-surface hover:text-ink"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden />
            </button>
          ) : null}
        </span>
      ),
    };
    return [...config.columns, actions];
  }, [config.columns, resource, canCreate, canUpdate, setOriginFromEvent]);

  if (!canView) {
    return <StatePanel kind="denied" title="Permission denied" message={schoolPermissionDeniedMessage(config.permission)} />;
  }

  if (school.error && !school.model) {
    return (
      <StatePanel
        kind="error"
        title="School data failed to load"
        message={school.error}
        action={
          <button type="button" onClick={() => void school.reload()} className="rounded-full bg-ink px-4 py-2 text-xs font-medium text-canvas transition hover:bg-ink-soft">
            Retry
          </button>
        }
      />
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow="School"
        title={config.title}
        subtitle={config.description}
        actions={
          canCreate ? (
            <button
              type="button"
              data-testid="school-new"
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-school-strong,var(--color-school-strong))] px-4 py-2 text-xs font-medium text-on-brand transition hover:opacity-90"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden />
              New {config.singular}
            </button>
          ) : null
        }
      />

      {message ? (
        <p role="status" data-testid="school-message" className="mb-4 rounded-panel bg-ok-soft px-4 py-2.5 text-xs font-medium text-ok">
          {message}
        </p>
      ) : null}

      <ExpandFromOrigin open={paying !== null} className="mb-4">
        {paying ? (
          <PaymentReceipt
            invoice={paying}
            onClose={() => setPaying(null)}
            onRecorded={(receipt) => {
              setMessage(`Receipt ${receipt.payment.number} recorded for ${receipt.studentName}.`);
            }}
          />
        ) : null}
      </ExpandFromOrigin>

      <Card>
        <Toolbar>
          <SearchInput value={query} onChange={(value) => { setQuery(value); setPage(0); }} placeholder={`Search ${config.title.toLowerCase()}`} />
          <span className="ml-auto text-[11px] tabular-nums text-copy-faint">
            {filtered.length} record{filtered.length === 1 ? '' : 's'}
          </span>
        </Toolbar>
        <ResourceTable
          columns={columns}
          rows={pageRows}
          loading={school.loading && !school.model}
          sort={sort ?? undefined}
          onSort={toggleSort}
          testId={`school-${resource}-table`}
          emptyTitle={`No ${config.title.toLowerCase()} found`}
          emptyMessage={query ? 'Try a different search term.' : `New ${config.title.toLowerCase()} will appear here once they are added.`}
          onRowClick={(row, _index, event) => {
            rowAnchor.current = event.currentTarget;
            setOriginFromEvent(event);
            if (resource === 'students') setProfileId(row.id);
            else setDetail(row);
          }}
        />
        {filtered.length > PAGE_SIZE ? (
          <div className="mt-4 flex items-center justify-between gap-2">
            <button
              type="button"
              data-testid="school-prev"
              disabled={safePage === 0}
              onClick={() => setPage(safePage - 1)}
              className="rounded-full border border-line-strong px-4 py-2 text-xs font-medium text-ink transition hover:bg-muted-surface disabled:opacity-40"
            >
              Previous
            </button>
            <span className="text-[11px] tabular-nums text-copy-faint">
              Page {safePage + 1} of {pageCount}
            </span>
            <button
              type="button"
              data-testid="school-next"
              disabled={safePage >= pageCount - 1}
              onClick={() => setPage(safePage + 1)}
              className="rounded-full border border-line-strong px-4 py-2 text-xs font-medium text-ink transition hover:bg-muted-surface disabled:opacity-40"
            >
              Next
            </button>
          </div>
        ) : null}
      </Card>

      <SideDrawer
        open={editing !== null}
        onClose={() => { setEditing(null); setCreating(false); }}
        title={creating ? `New ${config.singular}` : `Edit ${config.singular}`}
        description={creating ? `Add a record to ${config.title.toLowerCase()}.` : `Update this ${config.singular}.`}
        width="480px"
      >
        {editing ? (
          <ResourceForm
            fields={config.fields}
            value={editing}
            onChange={setEditing}
            errors={formErrors}
            disabled={busy}
            onSubmit={() => void submitForm()}
            onCancel={() => { setEditing(null); setCreating(false); }}
            submitLabel={creating ? `Create ${config.singular}` : 'Save changes'}
            testId="school-form"
            idPrefix={`school-${resource}`}
          />
        ) : null}
        {formError ? <p role="alert" className="mt-3 text-xs text-critical">{formError}</p> : null}
      </SideDrawer>

      <SideDrawer
        open={detail !== null}
        onClose={() => setDetail(null)}
        title={String(detail?.name ?? detail?.number ?? config.singular)}
        description={`${config.singular} details`}
        width="420px"
        anchorRef={rowAnchor}
      >
        {detail ? (
          <dl className="grid grid-cols-1 gap-3 text-xs">
            {Object.entries(detail)
              .filter(([, value]) => value === null || ['string', 'number', 'boolean'].includes(typeof value))
              .map(([key, value]) => (
                <div key={key} className="flex items-start justify-between gap-4 border-b border-line pb-2">
                  <dt className="capitalize text-copy-faint">{key.replace(/([A-Z])/g, ' $1')}</dt>
                  <dd className="text-right font-medium text-ink">{String(value ?? '—')}</dd>
                </div>
              ))}
          </dl>
        ) : null}
      </SideDrawer>

      <SideDrawer
        open={profileId !== null}
        onClose={() => setProfileId(null)}
        title="Student profile"
        description="Guardians, fees, attendance and documents."
        width="560px"
        anchorRef={rowAnchor}
      >
        <ExpandFromOrigin open={profileId !== null}>
          {profileId ? <StudentProfile studentId={profileId} /> : null}
        </ExpandFromOrigin>
      </SideDrawer>
    </div>
  );
}
