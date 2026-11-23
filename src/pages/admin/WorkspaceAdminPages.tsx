import React, { useEffect, useMemo, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { motion } from 'motion/react';
import { Card, PageHeader, PermissionGate, PillBadge, StatePanel, toneForStatus, type GridColumn } from '../../components/common/Ui';
import { ResourceTable } from '../../components/common/ResourceTable';
import { ResourceForm, type ResourceFormField } from '../../components/common/ResourceForm';
import { ExpandFromOrigin, motionTransition, useMotionOrigin } from '../../motion';
import { AccountsProvider, useAccounts } from '../../context/AccountsContext';
import { useAuth } from '../../context/AuthContext';
import { PermissionMatrix } from '../../components/admin/PermissionMatrix';
import { AuditDiffViewer } from '../../components/admin/AuditDiffViewer';
import { UploadsPanel } from '../../components/admin/UploadsPanel';
import {
  accountsProvider,
  getRolePreview,
  type AdminBranch,
  type AdminRole,
  type AdminUser,
  type RolePreview,
  type TaxRate,
} from '../../data/accountsModel';

const SECTIONS: Record<string, { title: string; permission: string; subtitle: string }> = {
  users: { title: 'Users', permission: 'admin.users.view', subtitle: 'Invite teammates, change roles and control access.' },
  roles: { title: 'Roles', permission: 'admin.roles.view', subtitle: 'Edit role permissions with a resource-by-action matrix.' },
  company: { title: 'Company profile', permission: 'admin.company.view', subtitle: 'Legal identity and invoicing defaults for this workspace.' },
  branches: { title: 'Branches', permission: 'admin.branches.view', subtitle: 'Locations that journals and users belong to.' },
  tax: { title: 'Tax rates', permission: 'admin.tax.view', subtitle: 'Sales tax, withholding and advance tax rates.' },
  audit: { title: 'Audit log', permission: 'admin.audit.view', subtitle: 'Every administrative change with human-readable before and after values.' },
  uploads: { title: 'Uploads', permission: 'admin.uploads.view', subtitle: 'Statements and documents, validated by the provider.' },
};

export function WorkspaceAdminForbiddenPage({ permission }: { permission?: string }) {
  return (
    <div data-testid="admin-forbidden">
      <StatePanel
        kind="denied"
        title="Administration access denied"
        message={permission ? `This area requires ${permission}. Ask a workspace administrator for access.` : 'You do not have access to this administration area.'}
        action={<a href="/w/accounts/dashboard" className="mt-2 text-xs font-medium text-[var(--color-accounts,var(--color-accounts))] hover:underline">Back to accounts dashboard</a>}
      />
    </div>
  );
}

interface InviteDraft extends Record<string, unknown> {
  name: string;
  email: string;
  roleId: string;
  branchId: string;
}

function UsersView() {
  const { model, scope, run } = useAccounts();
  const auth = useAuth();
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastAdmin, setLastAdmin] = useState<string | null>(null);
  const [invite, setInvite] = useState<InviteDraft>({ name: '', email: '', roleId: '', branchId: 'br_isb' });
  const canUpdate = auth.can('admin.users.update');

  const isAdminRole = (roleId: string) => {
    const role = model.adminRoles.find((item) => item.id === roleId);
    return Boolean(role && (role.permissions.includes('*') || role.permissions.includes('admin.users.update')));
  };
  const activeAdmins = model.adminUsers.filter((user) => user.status === 'active' && isAdminRole(user.roleId));

  const guardLastAdmin = (user: AdminUser, next: { status?: AdminUser['status']; roleId?: string }): boolean => {
    const removesAdmin =
      user.status === 'active' &&
      isAdminRole(user.roleId) &&
      activeAdmins.length <= 1 &&
      (next.status === 'suspended' || (next.roleId !== undefined && !isAdminRole(next.roleId)));
    if (removesAdmin) {
      setLastAdmin(`${user.name} is the last active administrator. You cannot suspend or demote the last admin.`);
      return true;
    }
    setLastAdmin(null);
    return false;
  };

  const changeStatus = (user: AdminUser) => {
    const next: AdminUser['status'] = user.status === 'active' ? 'suspended' : 'active';
    if (guardLastAdmin(user, { status: next })) return;
    setError(null);
    setNotice(null);
    try {
      const result = run(() => accountsProvider.setAdminUserStatus(user.id, next, scope));
      setNotice(`${result.name} is now ${result.status}.`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not update the user.');
    }
  };

  const changeRole = (user: AdminUser, roleId: string) => {
    if (guardLastAdmin(user, { roleId })) return;
    setError(null);
    setNotice(null);
    try {
      const result = run(() => accountsProvider.changeAdminUserRole(user.id, roleId, scope));
      setNotice(`${result.name} is now ${result.roleName}.`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not change the role.');
    }
  };

  const sendInvite = () => {
    setError(null);
    setNotice(null);
    try {
      const result = run(() => accountsProvider.createAdminUser(invite, scope));
      setNotice(`Invited ${result.name} as ${result.roleName}.`);
      setInvite({ name: '', email: '', roleId: '', branchId: 'br_isb' });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not send the invite.');
    }
  };

  const inviteFields: Array<ResourceFormField<InviteDraft>> = [
    { key: 'name', label: 'Full name', required: true, span: 'half' },
    { key: 'email', label: 'Email', required: true, span: 'half' },
    { key: 'roleId', label: 'Role', type: 'select', options: model.adminRoles.map((role) => ({ label: role.name, value: role.id })), required: true, span: 'half' },
    { key: 'branchId', label: 'Branch', type: 'select', options: model.branches.map((branch) => ({ label: branch.name, value: branch.id })), required: true, span: 'half' },
  ];

  const columns: GridColumn<AdminUser>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'roleName', header: 'Role' },
    { key: 'status', header: 'Status', render: (row) => <PillBadge tone={toneForStatus(row.status)}>{row.status}</PillBadge> },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <span className="flex flex-wrap items-center gap-2">
          <select
            aria-label={`Role for ${row.name}`}
            value={row.roleId}
            disabled={!canUpdate}
            onChange={(event) => changeRole(row, event.target.value)}
            className="h-8 rounded-[10px] border border-line-strong bg-surface px-2 text-[11px] text-ink"
          >
            {model.adminRoles.map((role) => (
              <option key={role.id} value={role.id}>{role.name}</option>
            ))}
          </select>
          <button
            type="button"
            data-testid={`user-status-${row.id}`}
            disabled={!canUpdate}
            onClick={() => changeStatus(row)}
            className="rounded-full border border-line-strong px-3 py-1.5 text-[11px] font-medium text-ink transition hover:bg-muted-surface disabled:opacity-50"
          >
            {row.status === 'active' ? 'Suspend' : 'Activate'}
          </button>
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      {lastAdmin ? <p role="alert" data-testid="last-admin-message" className="rounded-[14px] bg-critical-soft px-4 py-3 text-xs text-critical-strong">{lastAdmin}</p> : null}
      {notice ? <p role="status" className="text-xs font-medium text-ok">{notice}</p> : null}
      {error ? <p role="alert" className="rounded-[14px] bg-critical-soft px-4 py-3 text-xs text-critical-strong">{error}</p> : null}
      <ResourceTable columns={columns} rows={model.adminUsers} keyFor={(row) => row.id} testId="admin-users-table" />
      <PermissionGate permission="admin.users.create" fallback={null}>
        <Card>
          <h2 className="mb-3 text-sm font-medium text-ink">Invite a user</h2>
          <ResourceForm
            fields={inviteFields}
            value={invite}
            onChange={setInvite}
            onSubmit={sendInvite}
            submitLabel="Send invite"
            testId="user-invite"
            idPrefix="user-invite"
          />
        </Card>
      </PermissionGate>
    </div>
  );
}

function RolesView() {
  const { model, scope, run } = useAccounts();
  const auth = useAuth();
  const [roleId, setRoleId] = useState(model.adminRoles[0]?.id ?? '');
  const [draft, setDraft] = useState<string[]>(model.adminRoles[0]?.permissions ?? []);
  const [preview, setPreview] = useState<RolePreview | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const canUpdate = auth.can('admin.roles.update');

  const role = model.adminRoles.find((item) => item.id === roleId) ?? null;

  useEffect(() => {
    const next = model.adminRoles.find((item) => item.id === roleId);
    setDraft(next ? [...next.permissions] : []);
    try {
      setPreview(getRolePreview(roleId));
    } catch {
      setPreview(null);
    }
  }, [roleId, model.adminRoles]);

  const save = () => {
    setError(null);
    setNotice(null);
    try {
      const result = run(() => accountsProvider.updateRolePermissions(roleId, draft, scope));
      setPreview(getRolePreview(result.id));
      setNotice(`Saved ${result.name} with ${result.permissions.length} permission${result.permissions.length === 1 ? '' : 's'}.`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save the role.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-full max-w-xs">
          <label htmlFor="role-select" className="mb-1.5 block text-xs font-medium text-ink-soft">Role</label>
          <select
            id="role-select"
            data-testid="role-select"
            value={roleId}
            onChange={(event) => setRoleId(event.target.value)}
            className="h-11 w-full rounded-[14px] border border-line-strong bg-surface px-3.5 text-sm text-ink"
          >
            {model.adminRoles.map((item) => (
              <option key={item.id} value={item.id}>{item.name}</option>
            ))}
          </select>
        </div>
        {role ? <p className="pb-2 text-xs text-copy-muted">{role.description}</p> : null}
      </div>
      {notice ? <p role="status" className="text-xs font-medium text-ok">{notice}</p> : null}
      {error ? <p role="alert" className="rounded-[14px] bg-critical-soft px-4 py-3 text-xs text-critical-strong">{error}</p> : null}
      <PermissionMatrix value={draft} onChange={setDraft} held={scope.permissions} disabled={!canUpdate} />
      <div className="flex items-center justify-end gap-2">
        {!canUpdate ? <span className="text-[11px] text-copy-faint">Editing roles needs admin.roles.update.</span> : null}
        <button
          type="button"
          data-testid="role-save"
          disabled={!canUpdate || !role}
          onClick={save}
          className="rounded-full bg-[var(--color-accounts,var(--color-accounts))] px-5 py-2.5 text-xs font-medium text-on-brand transition hover:opacity-90 disabled:opacity-50"
        >
          Save role permissions
        </button>
      </div>
      {preview ? (
        <Card data-testid="role-preview">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-medium text-ink">Capability preview · {preview.name}</h2>
            {preview.isSystem ? <PillBadge tone="info">system role</PillBadge> : null}
            <span className="text-[11px] text-copy-faint">{preview.userCount} user{preview.userCount === 1 ? '' : 's'} on this role</span>
          </div>
          <p className="mb-3 text-xs text-copy-muted">{preview.description}</p>
          <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
            {preview.permissions.map((permission) => (
              <li key={permission}>
                <span className="inline-flex rounded-full bg-brand-soft px-2.5 py-1 font-mono text-[11px] font-medium text-brand-hover">
                  {permission === '*' ? 'All permissions (*)' : permission}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
    </div>
  );
}

interface BranchDraft extends Record<string, unknown> {
  name: string;
  code: string;
  city: string;
  address: string;
}

function BranchesView() {
  const { model, scope, run } = useAccounts();
  const [draft, setDraft] = useState<BranchDraft>({ name: '', code: '', city: '', address: '' });
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const create = () => {
    setError(null);
    setNotice(null);
    try {
      const result = run(() => accountsProvider.createBranch(draft, scope));
      setNotice(`Created branch ${result.name} (${result.code}).`);
      setDraft({ name: '', code: '', city: '', address: '' });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not create the branch.');
    }
  };

  const fields: Array<ResourceFormField<BranchDraft>> = [
    { key: 'name', label: 'Branch name', required: true, span: 'half' },
    { key: 'code', label: 'Code', required: true, span: 'half' },
    { key: 'city', label: 'City', required: true, span: 'half' },
    { key: 'address', label: 'Address', span: 'half' },
  ];

  return (
    <div className="space-y-4">
      {notice ? <p role="status" className="text-xs font-medium text-ok">{notice}</p> : null}
      {error ? <p role="alert" className="rounded-[14px] bg-critical-soft px-4 py-3 text-xs text-critical-strong">{error}</p> : null}
      <ResourceTable
        columns={[
          { key: 'name', header: 'Branch' },
          { key: 'code', header: 'Code' },
          { key: 'city', header: 'City' },
          { key: 'address', header: 'Address' },
          { key: 'isPrimary', header: 'Primary', render: (row: AdminBranch) => (row.isPrimary ? <PillBadge tone="info">primary</PillBadge> : '—') },
          { key: 'status', header: 'Status', render: (row: AdminBranch) => <PillBadge tone={toneForStatus(row.status)}>{row.status}</PillBadge> },
        ]}
        rows={model.branches}
        keyFor={(row) => row.id}
        testId="admin-branches-table"
      />
      <PermissionGate permission="admin.branches.create" fallback={null}>
        <Card>
          <h2 className="mb-3 text-sm font-medium text-ink">Add a branch</h2>
          <ResourceForm fields={fields} value={draft} onChange={setDraft} onSubmit={create} submitLabel="Create branch" testId="branch-form" idPrefix="branch-form" />
        </Card>
      </PermissionGate>
    </div>
  );
}

interface TaxDraft extends Record<string, unknown> {
  name: string;
  ratePct: number;
  type: string;
  appliesTo: string;
}

function TaxView() {
  const { model, scope, run } = useAccounts();
  const [draft, setDraft] = useState<TaxDraft>({ name: '', ratePct: 0, type: 'sales_tax', appliesTo: '' });
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const create = () => {
    setError(null);
    setNotice(null);
    try {
      const result = run(() =>
        accountsProvider.createTaxRate(
          { name: draft.name, ratePct: Number(draft.ratePct), type: draft.type as TaxRate['type'], appliesTo: draft.appliesTo },
          scope,
        ),
      );
      setNotice(`Created ${result.name} at ${result.ratePct}%.`);
      setDraft({ name: '', ratePct: 0, type: 'sales_tax', appliesTo: '' });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not create the tax rate.');
    }
  };

  const fields: Array<ResourceFormField<TaxDraft>> = [
    { key: 'name', label: 'Tax name', required: true, span: 'half' },
    { key: 'ratePct', label: 'Rate %', type: 'number', required: true, span: 'half' },
    {
      key: 'type',
      label: 'Type',
      type: 'select',
      options: [
        { label: 'Sales tax', value: 'sales_tax' },
        { label: 'Withholding', value: 'withholding' },
        { label: 'Advance tax', value: 'advance_tax' },
      ],
      span: 'half',
    },
    { key: 'appliesTo', label: 'Applies to', span: 'half' },
  ];

  return (
    <div className="space-y-4">
      {notice ? <p role="status" className="text-xs font-medium text-ok">{notice}</p> : null}
      {error ? <p role="alert" className="rounded-[14px] bg-critical-soft px-4 py-3 text-xs text-critical-strong">{error}</p> : null}
      <ResourceTable
        columns={[
          { key: 'name', header: 'Tax' },
          { key: 'ratePct', header: 'Rate', render: (row: TaxRate) => `${row.ratePct}%` },
          { key: 'type', header: 'Type' },
          { key: 'appliesTo', header: 'Applies to' },
          { key: 'isActive', header: 'Active', render: (row: TaxRate) => <PillBadge tone={row.isActive ? 'success' : 'neutral'}>{row.isActive ? 'active' : 'inactive'}</PillBadge> },
        ]}
        rows={model.taxRates}
        keyFor={(row) => row.id}
        testId="admin-tax-table"
      />
      <PermissionGate permission="admin.tax.create" fallback={null}>
        <Card>
          <h2 className="mb-3 text-sm font-medium text-ink">Add a tax rate</h2>
          <ResourceForm fields={fields} value={draft} onChange={setDraft} onSubmit={create} submitLabel="Create tax rate" testId="tax-form" idPrefix="tax-form" />
        </Card>
      </PermissionGate>
    </div>
  );
}

interface CompanyDraft extends Record<string, unknown> {
  name: string;
  legalName: string;
  city: string;
  currency: string;
  taxRegistration: string;
}

function CompanyView() {
  const { model } = useAccounts();
  const auth = useAuth();
  const [draft, setDraft] = useState<CompanyDraft>({ ...model.company });
  const [notice, setNotice] = useState<string | null>(null);

  const fields: Array<ResourceFormField<CompanyDraft>> = [
    { key: 'name', label: 'Company name', required: true, span: 'half' },
    { key: 'legalName', label: 'Legal name', required: true, span: 'half' },
    { key: 'city', label: 'City', required: true, span: 'half' },
    { key: 'currency', label: 'Currency', required: true, span: 'half' },
    { key: 'taxRegistration', label: 'Tax registration', span: 'full' },
  ];

  return (
    <div className="space-y-4">
      {notice ? <p role="status" className="text-xs font-medium text-ok">{notice}</p> : null}
      <Card>
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <h2 className="text-sm font-medium text-ink">Company identity</h2>
          <PillBadge tone="neutral">{model.company.currency}</PillBadge>
          <PillBadge tone="info">{model.company.city}</PillBadge>
        </div>
        <ResourceForm
          fields={fields}
          value={draft}
          onChange={setDraft}
          disabled={!auth.can('admin.company.update')}
          onSubmit={() => setNotice(`Company profile saved for ${draft.name}.`)}
          testId="company-profile-form"
          idPrefix="company-profile"
        />
      </Card>
    </div>
  );
}

function AuditView() {
  const { model } = useAccounts();
  const { reduced } = useMotionOrigin();
  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <ul data-testid="audit-list" className="m-0 list-none space-y-2 p-0">
      {model.auditEvents.map((event) => {
        const open = expandedId === event.id;
        return (
          <li key={event.id}>
            <button
              type="button"
              aria-expanded={open}
              onClick={() => setExpandedId(open ? null : event.id)}
              className="flex w-full items-center gap-3 rounded-[14px] border border-line bg-surface px-4 py-3 text-left transition hover:bg-muted-surface"
            >
              <motion.span animate={{ rotate: open ? 90 : 0 }} transition={motionTransition('fast', reduced)} className="grid shrink-0 place-items-center text-copy-faint">
                <ChevronRight className="h-4 w-4" aria-hidden />
              </motion.span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm text-ink">{event.summary}</span>
                <span className="block text-[11px] text-copy-faint">{event.actor} · {new Date(event.at).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}</span>
              </span>
              <PillBadge tone="info">{event.action}</PillBadge>
            </button>
            <ExpandFromOrigin open={open} className="pt-2">
              <AuditDiffViewer event={event} />
            </ExpandFromOrigin>
          </li>
        );
      })}
    </ul>
  );
}

function AdminSection({ section }: { section: string }) {
  if (section === 'users') return <UsersView />;
  if (section === 'roles') return <RolesView />;
  if (section === 'company') return <CompanyView />;
  if (section === 'branches') return <BranchesView />;
  if (section === 'tax') return <TaxView />;
  if (section === 'audit') return <AuditView />;
  if (section === 'uploads') return <UploadsPanel />;
  return <StatePanel kind="empty" title="Unknown admin section" message={`No administration screen is registered for ${section}.`} />;
}

export function WorkspaceAdminPage({ module, section }: { module: string; section: string }) {
  const auth = useAuth();
  const config = useMemo(() => SECTIONS[section], [section]);

  if (!config) return <WorkspaceAdminForbiddenPage />;
  if (!auth.can(config.permission)) return <WorkspaceAdminForbiddenPage permission={config.permission} />;

  return (
    <AccountsProvider>
      <PageHeader eyebrow={`${module} · administration`} title={config.title} subtitle={config.subtitle} />
      <AdminSection section={section} />
    </AccountsProvider>
  );
}
