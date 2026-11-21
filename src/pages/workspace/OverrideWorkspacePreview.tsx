import { useApiData, AsyncView } from '../../components/common/Async';
import { Card, DataGrid, KpiCard, PageHeader, PillBadge, toneForStatus } from '../../components/common/Ui';
import { usePlatformOverride } from '../../context/PlatformOverrideContext';
import { getPlatformModel, moduleName } from '../../data/provider';
import { AuditedMark } from '../../components/platform/OverrideBanners';

export function OverrideWorkspacePreview() {
  const { state } = usePlatformOverride();
  const modelState = useApiData(getPlatformModel, []);

  return (
    <div data-testid="override-workspace">
      <AsyncView state={modelState}>
        {(model) => {
          const client = model.clients.find((item) => item.id === state?.clientId);
          const instance = client?.modules.find((item) => item.moduleKey === state?.moduleKey);
          const moduleLabel = state ? moduleName(state.moduleKey) : 'Module';
          const rows = Array.from({ length: 4 }, (_, index) => ({
            id: `${index + 1}`,
            reference: `${state?.moduleKey.toUpperCase()}-${1024 + index}`,
            owner: ['Ayesha Khan', 'Bilal Ahmed', 'Sana Iqbal', 'Raza Siddiqui'][index],
            status: index === 2 ? 'Pending' : 'Complete',
            updated: `2026-11-${20 - index}`,
          }));
          return (
            <>
              <PageHeader
                eyebrow={`${client?.name ?? 'Client'} · ${moduleLabel}`}
                title={`${moduleLabel} workspace`}
                subtitle="Live client context supplied by the platform mock provider. Writes follow the active override mode."
                actions={
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      data-write-action
                      data-testid="write-action"
                      aria-disabled={state?.mode === 'inspect'}
                      className={`inline-flex h-10 items-center gap-2 rounded-full bg-ink px-4 text-xs font-medium text-canvas ${state?.mode === 'inspect' ? 'opacity-60' : ''}`}
                    >
                      Add record <AuditedMark />
                    </button>
                    <button
                      type="button"
                      data-write-action
                      aria-disabled={state?.mode === 'inspect'}
                      className={`inline-flex h-10 items-center gap-2 rounded-full border border-line bg-raised px-4 text-xs font-medium text-ink ${state?.mode === 'inspect' ? 'opacity-60' : ''}`}
                    >
                      Save changes <AuditedMark />
                    </button>
                  </div>
                }
              />
              <div className="grid gap-4 md:grid-cols-3">
                <KpiCard label="Active users" value={instance?.users ?? 0} hint="In this module" />
                <KpiCard label="Records" value={instance?.records ?? 0} hint="Mock tenant data" />
                <KpiCard label="Module health" value={instance?.health ?? 'unknown'} hint={moduleLabel} />
              </div>
              <Card className="mt-4">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-base font-medium">Recent records</h2>
                    <p className="text-[11px] text-copy-muted">Read-only preview for platform overrides.</p>
                  </div>
                  <PillBadge tone={state?.mode === 'support' ? 'warning' : 'info'}>
                    {state?.mode === 'support' ? 'Support writes audited' : 'Inspect read-only'}
                  </PillBadge>
                </div>
                <DataGrid
                  rows={rows}
                  keyFor={(row) => row.id}
                  columns={[
                    { key: 'reference', header: 'Reference', render: (row) => <span className="font-medium">{row.reference}</span> },
                    { key: 'owner', header: 'Owner' },
                    { key: 'status', header: 'Status', render: (row) => <PillBadge tone={toneForStatus(row.status)}>{row.status}</PillBadge> },
                    { key: 'updated', header: 'Updated' },
                  ]}
                />
              </Card>
            </>
          );
        }}
      </AsyncView>
    </div>
  );
}
