import React, { useMemo } from 'react';
import { Card } from '../common/Ui';
import { ACCOUNTS_PERMISSIONS } from '../../data/accountsModel';

function familyOf(permission: string): string {
  return permission.split('.')[0] ?? '';
}

function resourceOf(permission: string): string {
  const parts = permission.split('.');
  return `${parts[0]}.${parts[1]}`;
}

function actionOf(permission: string): string {
  return permission.split('.')[2] ?? '';
}

function expandWildcards(perms: string[], all: string[]): string[] {
  if (perms.includes('*')) return [...all];
  const next = new Set<string>();
  for (const permission of perms) {
    if (permission.endsWith('.*')) {
      const family = permission.slice(0, -2);
      for (const candidate of all) {
        if (familyOf(candidate) === family) next.add(candidate);
      }
    } else {
      next.add(permission);
    }
  }
  return [...next];
}

export function PermissionMatrix({
  value,
  onChange,
  held,
  disabled = false,
}: {
  value: string[];
  onChange: (next: string[]) => void;
  held: string[];
  disabled?: boolean;
}) {
  const all = ACCOUNTS_PERMISSIONS;
  const families = useMemo(() => [...new Set(all.map(familyOf))], [all]);
  const heldAllows = (permission: string) =>
    held.includes('*') || held.includes(permission) || held.includes(`${familyOf(permission)}.*`);
  const granted = (permission: string) =>
    value.includes('*') || value.includes(permission) || value.includes(`${familyOf(permission)}.*`);

  const togglePermission = (permission: string) => {
    const base = expandWildcards(value, all);
    onChange(base.includes(permission) ? base.filter((item) => item !== permission) : [...base, permission]);
  };

  const toggleFamily = (family: string) => {
    const familyPerms = all.filter((permission) => familyOf(permission) === family);
    const base = expandWildcards(value, all);
    const allGranted = familyPerms.every((permission) => base.includes(permission));
    onChange(
      allGranted
        ? base.filter((permission) => !familyPerms.includes(permission))
        : [...new Set([...base, ...familyPerms])],
    );
  };

  const toggleMaster = () => {
    onChange(value.includes('*') ? [...all] : ['*']);
  };

  return (
    <Card className="p-4" >
      <div data-testid="permission-matrix" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <label className="flex items-center gap-2 text-sm font-medium text-ink">
            <input
              type="checkbox"
              data-testid="perm-master"
              checked={value.includes('*')}
              disabled={disabled}
              onChange={toggleMaster}
              className="h-4 w-4 accent-[var(--color-accounts,var(--color-accounts))]"
            />
            All permissions (*)
          </label>
          <p className="text-[11px] text-copy-faint">You can only grant permissions you hold.</p>
        </div>
        {value.includes('*') ? (
          <p className="px-1 text-[11px] text-copy-muted">Wildcard active — every child below is expanded and granted.</p>
        ) : null}
        {families.map((family) => {
          const familyPerms = all.filter((permission) => familyOf(permission) === family);
          const resources = [...new Set(familyPerms.map(resourceOf))];
          const actions = [...new Set(familyPerms.map(actionOf))];
          const base = expandWildcards(value, all);
          const familyChecked = familyPerms.every((permission) => base.includes(permission));
          return (
            <div key={family} className="rounded-[14px] border border-line">
              <div className="flex items-center justify-between gap-2 border-b border-line bg-muted-surface px-3 py-2">
                <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.1em] text-copy-muted">
                  <input
                    type="checkbox"
                    data-testid={`perm-family-${family}`}
                    checked={familyChecked}
                    disabled={disabled}
                    onChange={() => toggleFamily(family)}
                    className="h-4 w-4 accent-[var(--color-accounts,var(--color-accounts))]"
                  />
                  {family}
                </label>
                <span className="text-[11px] text-copy-faint">{familyPerms.length} permissions</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] border-collapse text-left">
                  <thead>
                    <tr>
                      <th scope="col" className="px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-copy-faint">Resource</th>
                      {actions.map((action) => (
                        <th key={action} scope="col" className="px-3 py-2 text-center text-[11px] font-semibold uppercase tracking-[0.1em] text-copy-faint">
                          {action}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {resources.map((resource) => (
                      <tr key={resource} className="border-t border-line">
                        <th scope="row" className="px-3 py-2 text-xs font-medium text-ink">{resource}</th>
                        {actions.map((action) => {
                          const permission = `${resource}.${action}`;
                          if (!all.includes(permission)) {
                            return <td key={action} className="px-3 py-2 text-center text-xs text-copy-faint">—</td>;
                          }
                          const allowed = heldAllows(permission);
                          return (
                            <td key={action} className="px-3 py-2 text-center">
                              <input
                                type="checkbox"
                                data-testid={`perm-${permission}`}
                                aria-label={permission}
                                checked={granted(permission)}
                                disabled={disabled || !allowed}
                                onChange={() => togglePermission(permission)}
                                className="h-4 w-4 accent-[var(--color-accounts,var(--color-accounts))] disabled:opacity-40"
                              />
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
