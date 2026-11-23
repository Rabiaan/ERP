import React, { useState, type MouseEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Check,
  Download,
  Eye,
  FileClock,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { AsyncView, useApiData } from '../../components/common/Async';
import {
  Card,
  DataGrid,
  Field,
  HeroCard,
  KpiCard,
  PageHeader,
  PillBadge,
  SearchInput,
  StatePanel,
  Toolbar,
  formatCell,
  inputClass,
  toneForStatus,
} from '../../components/common/Ui';
import { Modal, SideDrawer, useMotionOrigin } from '../../motion';
import { usePlatformOverride } from '../../context/PlatformOverrideContext';
import { ClientWizard } from '../../components/platform/ClientWizard';
import { ProvisioningTimeline } from '../../components/platform/ProvisioningTimeline';
import { AuditedMark } from '../../components/platform/OverrideBanners';
import {
  cancelJob,
  getPlatformModel,
  inviteAdmin,
  invitePlatformUser,
  moduleName,
  platformProvider,
  retryJob,
  setClientStatus,
  setPlatformUserStatus,
  toggleModule,
  type AccessMode,
  type AuditEvent,
  type Client,
  type ClientModule,
  type ModuleKey,
  type PlatformModel,
  type ProvisioningJob,
  type UsageCounter,
} from '../../data/provider';

function fmtDate(value: unknown): string {
  if (!value || value === '—') return '—';
  const date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString('en-PK', { dateStyle: 'medium', timeStyle: 'short' });
}

function money(value: number): string {
  return `PKR ${value.toLocaleString('en-PK')}`;
}

function pct(value: number, limit: number): number {
  if (!limit) return 0;
  return Math.min(100, Math.round((value / limit) * 100));
}

function useModel() {
  return useApiData(getPlatformModel, []);
}

function TrendChart({ points }: { points: PlatformModel['usageHistory'] }) {
  const values = points.map((point) => point.value);
  const min = Math.min(...values, 0);
  const max = Math.max(...values, 1);
  const coordinates = points.map((point, index) => {
    const x = points.length > 1 ? (index / (points.length - 1)) * 100 : 50;
    const y = 92 - ((point.value - min) / (max - min || 1)) * 78;
    return `${x},${y}`;
  });
  return (
    <div data-testid="usage-trend">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-40 w-full" role="img" aria-label="Twelve month usage trend">
        <polygon points={`0,100 ${coordinates.join(' ')} 100,100`} fill="var(--primary-soft)" />
        <polyline
          points={coordinates.join(' ')}
          fill="none"
          stroke="var(--primary)"
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </svg>
      <div className="mt-1 flex justify-between text-[10px] text-copy-faint">
        <span>{points[0]?.label}</span>
        <span>{points.at(-1)?.label}</span>
      </div>
    </div>
  );
}

function UsageBar({ counter }: { counter: UsageCounter }) {
  const used = pct(counter.value, counter.limit);
  return (
    <div data-testid={`usage-${counter.id}`}>
      <div className="flex items-center justify-between gap-3 text-xs">
        <span className="min-w-0 truncate text-ink-soft">{counter.clientName} · {counter.moduleKey} · {counter.metric.replace('_', ' ')}</span>
        <span className="shrink-0 tabular-nums text-copy-muted">{counter.value.toLocaleString()} / {counter.limit.toLocaleString()}</span>
      </div>
      <div
        className="mt-2 h-2 overflow-hidden rounded-full bg-muted-surface"
        role="progressbar"
        aria-valuenow={counter.value}
        aria-valuemin={0}
        aria-valuemax={counter.limit}
        aria-label={`${counter.clientName} ${counter.metric} usage`}
      >
        <div
          className={`h-full rounded-full ${used >= 80 ? 'bg-caution' : 'bg-brand'}`}
          style={{ width: `${used}%` }}
        />
      </div>
      {used >= 80 ? <p className="mt-1 text-[10px] text-caution-strong">Approaching plan limit ({used}%).</p> : null}
    </div>
  );
}

function AuditDiff({ event }: { event: AuditEvent }) {
  return (
    <details data-testid={`audit-${event.id}`} className="rounded-panel bg-muted-surface px-3 py-2">
      <summary className="cursor-pointer text-xs font-medium text-ink">{event.action}</summary>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <div>
          <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-copy-faint">Before</p>
          <pre className="overflow-x-auto rounded-xl bg-surface p-3 text-[10px] text-copy-muted">{JSON.stringify(event.before ?? {}, null, 2)}</pre>
        </div>
        <div>
          <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-copy-faint">After</p>
          <pre className="overflow-x-auto rounded-xl bg-surface p-3 text-[10px] text-copy-muted">{JSON.stringify(event.after ?? {}, null, 2)}</pre>
        </div>
      </div>
    </details>
  );
}

function AccessModal({
  client,
  moduleKey,
  initialMode = 'inspect',
  onClose,
}: {
  client: Client;
  moduleKey: ModuleKey;
  initialMode?: AccessMode;
  onClose: () => void;
}) {
  const override = usePlatformOverride();
  const navigate = useNavigate();
  const [mode, setMode] = useState<AccessMode>(initialMode);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (mode === 'support' && !reason.trim()) {
      setError('A reason is required for support mode.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await override.start({
        clientId: client.id,
        clientName: client.name,
        moduleKey,
        mode,
        reason: mode === 'support' ? reason.trim() : 'Platform inspection',
      });
      navigate(`/w/${moduleKey}/dashboard`);
    } catch (reason_) {
      setError(reason_ instanceof Error ? reason_.message : 'Unable to open workspace.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open onClose={onClose} title={`Open ${moduleName(moduleKey)} workspace`} description={client.name}>
      <div data-testid="access-modal">
        <form onSubmit={(event) => void submit(event)} className="space-y-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-ink-soft">Mode</span>
            <select
              data-testid="access-mode"
              value={mode}
              onChange={(event) => setMode(event.target.value as AccessMode)}
              className={inputClass}
            >
              <option value="inspect">Inspect — read-only</option>
              <option value="support">Support — write access</option>
            </select>
          </label>
          {mode === 'support' ? (
            <Field label="Reason" htmlFor="support-reason" hint="Typed reasons are written to the platform audit trail.">
              <input
                id="support-reason"
                data-testid="support-reason"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                className={inputClass}
                required
                minLength={3}
              />
            </Field>
          ) : (
            <p className="rounded-panel bg-inform-soft p-3 text-xs text-ink-soft">
              Inspect mode opens the workspace read-only. No reason is required.
            </p>
          )}
          {error ? <p role="alert" className="text-xs text-critical-strong">{error}</p> : null}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="h-10 rounded-full px-4 text-xs font-medium text-copy-muted hover:bg-violet-surface">Cancel</button>
            <button
              type="submit"
              data-testid={mode === 'support' ? 'start-support' : 'start-inspect'}
              disabled={busy || (mode === 'support' && !reason.trim())}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-ink px-5 text-xs font-medium text-canvas disabled:opacity-50"
            >
              {busy ? 'Opening…' : 'Open workspace'} <AuditedMark />
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}

function ModuleToggleModal({
  client,
  instance,
  onClose,
  onConfirm,
}: {
  client: Client;
  instance: ClientModule;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const disabling = instance.status === 'active';
  return (
    <Modal open onClose={onClose} title={`${disabling ? 'Disable' : 'Enable'} ${moduleName(instance.moduleKey)}`}>
      <div data-testid="module-toggle-confirm" className="space-y-3">
        <p className="text-sm text-ink-soft">
          {disabling
            ? `${instance.users} ${instance.users === 1 ? 'user' : 'users'} will lose access to ${moduleName(instance.moduleKey)} immediately. A snapshot will be taken first.`
            : `${moduleName(instance.moduleKey)} will be activated for ${client.name}.`}
        </p>
        <div className="rounded-panel bg-muted-surface p-3 text-[11px] text-copy-muted">
          Snapshot: <span className="font-medium text-ink">{disabling ? `pre-disable-${client.slug}` : 'not required'}</span>
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="h-10 rounded-full px-4 text-xs font-medium text-copy-muted hover:bg-violet-surface">Cancel</button>
          <button
            type="button"
            data-testid="confirm-module-toggle"
            onClick={onConfirm}
            className="h-10 rounded-full bg-ink px-5 text-xs font-medium text-canvas"
          >
            {disabling ? 'Disable module' : 'Enable module'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

export function PlatformOverviewPage() {
  const state = useModel();
  return (
    <>
      <PageHeader
        eyebrow="Platform console"
        title="Good morning, Super Admin"
        subtitle="A calm view of clients, modules, provisioning and platform health."
        actions={<a href="/platform/clients/new" data-testid="overview-add-client" className="inline-flex h-10 items-center rounded-full bg-raised px-4 text-xs font-medium shadow-elevated hover:bg-violet-surface">Add client</a>}
      />
      <AsyncView state={state}>
        {(model) => (
          <div className="space-y-5">
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <HeroCard
                eyebrow="Monthly recurring revenue"
                title="Computed from active client plans"
                value={money(model.metrics.mrr)}
                note={`${model.metrics.activeClients} active clients across ${model.plans.length} plans`}
                cta={{ label: 'View plans', href: '/platform/plans' }}
              />
              <KpiCard label="Active clients" value={model.metrics.activeClients} hint={`${model.metrics.totalClients} total clients`} href="/platform/clients" />
              <KpiCard label="Modules enabled" value={model.metrics.activeModules} hint={`${model.metrics.activeUsers} active users`} href="/platform/modules/instances" />
              <KpiCard label="Open / failed jobs" value={`${model.metrics.pendingJobs} / ${model.metrics.failedJobs}`} hint="Provisioning queue" href="/platform/provisioning" />
            </div>
            <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
              <Card data-testid="usage-trend-card" as="div">
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <h2 className="font-display text-base font-medium">Usage trend</h2>
                    <p className="text-[11px] text-copy-muted">Active users across the last twelve months</p>
                  </div>
                  <PillBadge tone="success">{model.usageHistory.at(-1)?.value} users</PillBadge>
                </div>
                <TrendChart points={model.usageHistory} />
              </Card>
              <Card>
                <h2 className="mb-3 font-display text-base font-medium">Clients by plan</h2>
                <div className="space-y-3">
                  {model.plans.map((plan) => (
                    <div key={plan.key}>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-ink">{plan.name}</span>
                        <span className="tabular-nums text-copy-muted">{plan.clients} · {money(plan.mrr)}</span>
                      </div>
                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted-surface">
                        <div className="h-full rounded-full bg-brand" style={{ width: `${pct(plan.clients, model.metrics.totalClients)}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
              <Card>
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="font-display text-base font-medium">Live provisioning timeline</h2>
                    <p className="text-[11px] text-copy-muted">Latest job with five-attempt exponential retry policy</p>
                  </div>
                  <a href="/platform/provisioning" className="text-xs font-medium text-brand hover:underline">View queue</a>
                </div>
                <ProvisioningTimeline job={model.jobs.find((job) => job.status === 'failed') ?? model.recentJobs[0]} compact />
              </Card>
              <div className="space-y-4">
                <Card>
                  <h2 className="mb-3 font-display text-base font-medium">Health strip</h2>
                  <div className="grid grid-cols-2 gap-2">
                    {model.health.services.slice(0, 4).map((service) => (
                      <div key={service.name} className="rounded-xl bg-muted-surface p-3">
                        <p className="truncate text-[11px] text-copy-muted">{service.name}</p>
                        <p className="mt-1 text-xs font-medium text-ink">{service.uptimePct}%</p>
                      </div>
                    ))}
                  </div>
                  <p className="mt-3 text-[11px] text-copy-muted">Platform uptime {model.metrics.uptimePct}% · queue {model.health.queueDepth}</p>
                </Card>
                <Card>
                  <h2 className="mb-3 font-display text-base font-medium">Recent audit events</h2>
                  <div className="space-y-2">
                    {model.auditEvents.slice(0, 3).map((event) => (
                      <div key={event.id} className="flex items-start justify-between gap-3 text-[11px]">
                        <span className="min-w-0 truncate text-ink-soft">{event.action}</span>
                        <span className="shrink-0 text-copy-faint">{fmtDate(event.createdAt)}</span>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
            </div>
          </div>
        )}
      </AsyncView>
    </>
  );
}

export function ClientsPage() {
  const state = useModel();
  const [search, setSearch] = useState('');
  const [plan, setPlan] = useState('');
  const [status, setStatus] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [access, setAccess] = useState<{ client: Client; moduleKey: ModuleKey; mode: AccessMode } | null>(null);
  const { setOriginFromEvent } = useMotionOrigin();

  return (
    <>
      <PageHeader
        eyebrow="Clients"
        title="Client accounts"
        subtitle="Every client owns isolated module databases. Select a row for details."
        actions={<a href="/platform/clients/new" data-testid="new-client" className="inline-flex h-10 items-center rounded-full bg-raised px-4 text-xs font-medium shadow-elevated hover:bg-violet-surface">New client</a>}
      />
      <Toolbar>
        <SearchInput value={search} onChange={setSearch} placeholder="Search clients" />
        <select value={plan} onChange={(event) => setPlan(event.target.value)} aria-label="Filter by plan" className={`${inputClass} h-10 w-36 rounded-full`}>
          <option value="">All plans</option>
          <option value="starter">Starter</option>
          <option value="growth">Growth</option>
          <option value="scale">Scale</option>
        </select>
        <select value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filter by status" className={`${inputClass} h-10 w-40 rounded-full`}>
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
          <option value="archived">Archived</option>
        </select>
      </Toolbar>
      <AsyncView state={state}>
        {(model) => {
          const rows = model.clients.filter((client) => {
            const query = search.toLowerCase();
            return (!query || `${client.name} ${client.slug} ${client.city}`.toLowerCase().includes(query))
              && (!plan || client.planKey === plan)
              && (!status || client.status === status);
          });
          const selected = model.clients.find((client) => client.id === selectedId) ?? null;
          return (
            <>
              <Card>
                <div className="mb-3 text-[11px] text-copy-faint">{rows.length} clients</div>
                <DataGrid
                  rows={rows}
                  keyFor={(row) => row.id}
                  onRowClick={(row, _index, event: MouseEvent<HTMLTableRowElement>) => {
                    setOriginFromEvent(event);
                    setSelectedId(row.id);
                  }}
                  columns={[
                    { key: 'name', header: 'Client', render: (row) => <span className="font-medium">{row.name}</span> },
                    { key: 'city', header: 'City' },
                    { key: 'plan', header: 'Plan', render: (row) => <PillBadge>{row.planKey}</PillBadge> },
                    { key: 'modules', header: 'Modules', render: (row) => row.modules.map((item) => <PillBadge key={item.moduleKey}>{item.moduleKey}</PillBadge>) },
                    { key: 'users', header: 'Users', render: (row) => <span className="tabular-nums">{row.users}</span> },
                    { key: 'status', header: 'Status', render: (row) => <PillBadge tone={toneForStatus(row.status)}>{row.status}</PillBadge> },
                    { key: 'createdAt', header: 'Created', render: (row) => fmtDate(row.createdAt) },
                  ]}
                />
              </Card>
              <SideDrawer
                open={Boolean(selected)}
                onClose={() => setSelectedId(null)}
                title={selected?.name ?? 'Client'}
                description={selected ? `${selected.city} · ${selected.planKey} · ${selected.status}` : undefined}
                width="460px"
              >
                {selected ? (
                  <div className="space-y-5">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-panel bg-muted-surface p-3">
                        <p className="text-[11px] text-copy-muted">Users</p>
                        <p className="mt-1 font-display text-2xl tabular-nums">{selected.users}</p>
                      </div>
                      <div className="rounded-panel bg-muted-surface p-3">
                        <p className="text-[11px] text-copy-muted">Modules</p>
                        <p className="mt-1 font-display text-2xl tabular-nums">{selected.modules.length}</p>
                      </div>
                    </div>
                    <div>
                      <p className="mb-2 text-xs font-medium text-ink">Administrator</p>
                      <p className="text-sm text-ink-soft">{selected.admin.name}</p>
                      <p className="text-xs text-copy-muted">{selected.admin.email}</p>
                    </div>
                    <div>
                      <p className="mb-2 text-xs font-medium text-ink">Modules</p>
                      <div className="space-y-2">
                        {selected.modules.map((item) => (
                          <button
                            key={item.moduleKey}
                            type="button"
                            onClick={() => setAccess({ client: selected, moduleKey: item.moduleKey, mode: 'inspect' })}
                            className="flex w-full items-center justify-between rounded-panel border border-line p-3 text-left transition hover:bg-violet-surface"
                          >
                            <span className="text-sm font-medium">{moduleName(item.moduleKey)}</span>
                            <span className="flex items-center gap-2">
                              <PillBadge tone={toneForStatus(item.status)}>{item.status}</PillBadge>
                              <Eye className="h-3.5 w-3.5 text-brand" aria-hidden />
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                    <a href={`/platform/clients/${selected.id}`} className="inline-flex h-10 items-center gap-1 rounded-full bg-ink px-5 text-xs font-medium text-canvas">
                      Open client <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                    </a>
                  </div>
                ) : null}
              </SideDrawer>
              {access ? <AccessModal client={access.client} moduleKey={access.moduleKey} initialMode={access.mode} onClose={() => setAccess(null)} /> : null}
            </>
          );
        }}
      </AsyncView>
    </>
  );
}

export function ClientNewPage() {
  return <ClientWizard />;
}

const CLIENT_TABS = ['overview', 'modules', 'users', 'usage', 'audit', 'danger'] as const;

export function ClientDetailPage() {
  const { clientId = '' } = useParams();
  const state = useModel();
  const [tab, setTab] = useState<(typeof CLIENT_TABS)[number]>('overview');
  const [access, setAccess] = useState<{ moduleKey: ModuleKey; mode: AccessMode } | null>(null);
  const [toggle, setToggle] = useState<ClientModule | null>(null);
  const [danger, setDanger] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [invite, setInvite] = useState({ fullName: '', email: '', moduleKey: 'hr' as ModuleKey, grants: 'hr.dashboard.view' });

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError(null);
    try {
      await action();
      state.reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Action failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader eyebrow="Client detail" title="Loading client…" subtitle={clientId} />
      <AsyncView state={state}>
        {(model) => {
          const client = model.clients.find((item) => item.id === clientId);
          if (!client) return <StatePanel kind="error" title="Client not found" message="The requested client is not in the mock provider dataset." />;
          const clientAudit = model.auditEvents.filter((event) => event.clientId === client.id);
          const clientUsage = model.usageCounters.filter((item) => item.clientId === client.id);
          const plan = model.plans.find((item) => item.key === client.planKey);
          const defaultModule = client.modules[0]?.moduleKey ?? 'hr';
          return (
            <>
              <PageHeader
                eyebrow={`${client.city} · ${client.slug}`}
                title={client.name}
                subtitle={`${plan?.name ?? client.planKey} · ${client.status} · Created ${fmtDate(client.createdAt)}`}
                actions={
                  <>
                    <button
                      type="button"
                      data-testid="inspect-client"
                      onClick={() => setAccess({ moduleKey: defaultModule, mode: 'inspect' })}
                      className="inline-flex h-11 items-center gap-2 rounded-full border border-line bg-raised px-5 text-xs font-medium shadow-elevated"
                    >
                      <Eye className="h-3.5 w-3.5 text-inform" aria-hidden /> Inspect
                    </button>
                    <button
                      type="button"
                      data-testid="support-client"
                      onClick={() => setAccess({ moduleKey: defaultModule, mode: 'support' })}
                      className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-5 text-xs font-medium text-canvas"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden /> Support mode
                    </button>
                  </>
                }
              />
              {error ? <div role="alert" className="mb-4 rounded-panel bg-critical-soft p-3 text-xs text-critical-strong">{error}</div> : null}
              <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Client detail sections">
                {CLIENT_TABS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    role="tab"
                    data-testid={`client-tab-${item}`}
                    aria-selected={tab === item}
                    onClick={() => setTab(item)}
                    className={`h-9 rounded-full px-4 text-xs font-medium capitalize ${tab === item ? 'bg-ink text-canvas' : 'bg-raised text-copy-muted shadow-elevated hover:bg-violet-surface'}`}
                  >
                    {item}
                  </button>
                ))}
              </div>

              {tab === 'overview' ? (
                <div className="space-y-4">
                  <div className="grid gap-4 md:grid-cols-3">
                    <KpiCard label="Users" value={client.users} hint="Across enabled modules" />
                    <KpiCard label="Monthly revenue" value={money(plan?.pricePkr ?? 0)} hint={plan?.name} />
                    <KpiCard label="Modules" value={client.modules.length} hint="Enabled and pending" />
                  </div>
                  <Card>
                    <h2 className="mb-3 font-display text-base font-medium">Client profile</h2>
                    <dl className="grid gap-3 text-xs sm:grid-cols-2">
                      <div><dt className="text-copy-muted">Administrator</dt><dd className="mt-1 font-medium">{client.admin.name}</dd></div>
                      <div><dt className="text-copy-muted">Email</dt><dd className="mt-1 font-medium">{client.admin.email}</dd></div>
                      <div><dt className="text-copy-muted">City</dt><dd className="mt-1 font-medium">{client.city}</dd></div>
                      <div><dt className="text-copy-muted">Plan limits</dt><dd className="mt-1 font-medium">{plan?.maxUsers} users · {plan?.maxModules} modules</dd></div>
                    </dl>
                  </Card>
                </div>
              ) : null}

              {tab === 'modules' ? (
                <div className="space-y-4">
                  <Card>
                    <h2 className="mb-4 font-display text-base font-medium">Enabled modules</h2>
                    <DataGrid
                      rows={client.modules}
                      keyFor={(row) => row.moduleKey}
                      columns={[
                        { key: 'module', header: 'Module', render: (row) => <span className="font-medium">{moduleName(row.moduleKey)}</span> },
                        { key: 'status', header: 'Status', render: (row) => <PillBadge tone={toneForStatus(row.status)}>{row.status}</PillBadge> },
                        { key: 'health', header: 'Health', render: (row) => <PillBadge tone={toneForStatus(row.health)}>{row.health}</PillBadge> },
                        { key: 'users', header: 'Users', render: (row) => <span className="tabular-nums">{row.users}</span> },
                        {
                          key: 'actions',
                          header: 'Actions',
                          render: (row) => (
                            <div className="flex flex-wrap items-center gap-2">
                              <button type="button" onClick={() => setAccess({ moduleKey: row.moduleKey, mode: 'inspect' })} className="text-xs font-medium text-brand hover:underline">Open</button>
                              <button
                                type="button"
                                data-write-action
                                data-testid={`toggle-${row.moduleKey}`}
                                onClick={() => setToggle(row)}
                                className="text-xs text-copy-muted hover:underline"
                              >
                                {row.status === 'active' ? 'Disable' : 'Enable'}
                              </button>
                            </div>
                          ),
                        },
                      ]}
                    />
                  </Card>
                  <Card>
                    <h2 className="mb-3 font-display text-base font-medium">Add a module</h2>
                    <div className="flex flex-wrap items-end gap-3">
                      <Field label="Module" htmlFor="add-module">
                        <select
                          id="add-module"
                          className={inputClass}
                          value={invite.moduleKey}
                          onChange={(event) => setInvite({ ...invite, moduleKey: event.target.value as ModuleKey })}
                        >
                          {model.modules.map((item) => <option key={item.key} value={item.key}>{item.name}</option>)}
                        </select>
                      </Field>
                      <button
                        type="button"
                        data-write-action
                        disabled={busy || client.modules.some((item) => item.moduleKey === invite.moduleKey)}
                        onClick={() => {
                          const existing = client.modules.find((item) => item.moduleKey === invite.moduleKey);
                          if (existing) setToggle(existing);
                          else void run(async () => {
                            await toggleModule(client.id, invite.moduleKey);
                            await new Promise((resolve) => setTimeout(resolve, 60));
                          });
                        }}
                        className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-5 text-xs font-medium text-canvas disabled:opacity-50"
                      >
                        Enable module <AuditedMark />
                      </button>
                    </div>
                  </Card>
                </div>
              ) : null}

              {tab === 'users' ? (
                <div className="space-y-4">
                  <Card>
                    <h2 className="mb-4 font-display text-base font-medium">Memberships</h2>
                    <DataGrid
                      rows={[
                        { id: 'admin', name: client.admin.name, email: client.admin.email, module: defaultModule, role: 'Client admin', status: 'active' },
                        ...Array.from({ length: Math.max(0, client.users - 1) }, (_, index) => ({
                          id: `member-${index}`,
                          name: `Team member ${index + 1}`,
                          email: `${client.slug}-${index + 1}@example.com`,
                          module: defaultModule,
                          role: 'Member',
                          status: 'active',
                        })),
                      ]}
                      columns={[
                        { key: 'name', header: 'Name' },
                        { key: 'email', header: 'Email' },
                        { key: 'module', header: 'Module', render: (row) => <PillBadge>{row.module}</PillBadge> },
                        { key: 'role', header: 'Role' },
                        { key: 'status', header: 'Status', render: (row) => <PillBadge tone={toneForStatus(row.status)}>{row.status}</PillBadge> },
                      ]}
                    />
                  </Card>
                  <Card>
                    <h2 className="mb-4 font-display text-base font-medium">Invite an administrator</h2>
                    <form
                      className="grid gap-3 sm:grid-cols-2"
                      onSubmit={(event) => {
                        event.preventDefault();
                        void run(async () => {
                          await inviteAdmin(client.id, {
                            fullName: invite.fullName,
                            email: invite.email,
                            moduleKey: invite.moduleKey,
                            grants: invite.grants,
                          });
                          setInvite({ ...invite, fullName: '', email: '' });
                        });
                      }}
                    >
                      <Field label="Full name" htmlFor="invite-name"><input id="invite-name" className={inputClass} value={invite.fullName} onChange={(event) => setInvite({ ...invite, fullName: event.target.value })} required /></Field>
                      <Field label="Email" htmlFor="invite-email"><input id="invite-email" type="email" className={inputClass} value={invite.email} onChange={(event) => setInvite({ ...invite, email: event.target.value })} required /></Field>
                      <Field label="Module" htmlFor="invite-module">
                        <select id="invite-module" className={inputClass} value={invite.moduleKey} onChange={(event) => setInvite({ ...invite, moduleKey: event.target.value as ModuleKey })}>
                          {model.modules.map((item) => <option key={item.key} value={item.key}>{item.name}</option>)}
                        </select>
                      </Field>
                      <Field label="Grants" htmlFor="invite-grants"><input id="invite-grants" className={inputClass} value={invite.grants} onChange={(event) => setInvite({ ...invite, grants: event.target.value })} /></Field>
                      <button type="submit" data-write-action disabled={busy} className="inline-flex h-11 w-fit items-center gap-2 rounded-full bg-ink px-5 text-xs font-medium text-canvas disabled:opacity-50">Send invite <AuditedMark /></button>
                    </form>
                  </Card>
                </div>
              ) : null}

              {tab === 'usage' ? (
                <Card>
                  <h2 className="mb-4 font-display text-base font-medium">Usage against plan limits</h2>
                  <div className="space-y-5">{clientUsage.map((counter) => <UsageBar key={counter.id} counter={counter} />)}</div>
                </Card>
              ) : null}

              {tab === 'audit' ? (
                <Card>
                  <h2 className="mb-4 font-display text-base font-medium">Client audit trail</h2>
                  <div className="space-y-2">{clientAudit.map((event) => <AuditDiff key={event.id} event={event} />)}</div>
                </Card>
              ) : null}

              {tab === 'danger' ? (
                <Card>
                  <h2 className="mb-2 font-display text-base font-medium text-critical-strong">Danger zone</h2>
                  <p className="text-xs text-copy-muted">Suspending a client disables sign-in for every module while preserving data.</p>
                  <button
                    type="button"
                    data-write-action
                    onClick={() => setDanger(true)}
                    className="mt-4 inline-flex h-10 items-center gap-2 rounded-full bg-critical-soft px-5 text-xs font-medium text-critical-strong"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden /> {client.status === 'active' ? 'Suspend client' : 'Reactivate client'}
                  </button>
                </Card>
              ) : null}

              {access ? <AccessModal client={client} moduleKey={access.moduleKey} initialMode={access.mode} onClose={() => setAccess(null)} /> : null}
              {toggle ? (
                <ModuleToggleModal
                  client={client}
                  instance={toggle}
                  onClose={() => setToggle(null)}
                  onConfirm={() => void run(async () => toggleModule(client.id, toggle.moduleKey)).then(() => setToggle(null))}
                />
              ) : null}
              {danger ? (
                <Modal open onClose={() => setDanger(false)} title={client.status === 'active' ? 'Suspend client' : 'Reactivate client'}>
                  <p className="text-sm text-ink-soft">This change is appended to the platform audit trail with a before/after snapshot.</p>
                  <div className="mt-4 flex justify-end gap-2">
                    <button type="button" onClick={() => setDanger(false)} className="h-10 rounded-full px-4 text-xs font-medium text-copy-muted">Cancel</button>
                    <button
                      type="button"
                      data-testid="confirm-client-status"
                      onClick={() => void run(async () => setClientStatus(client.id, client.status === 'active' ? 'suspended' : 'active')).then(() => setDanger(false))}
                      className="h-10 rounded-full bg-ink px-5 text-xs font-medium text-canvas"
                    >
                      Confirm
                    </button>
                  </div>
                </Modal>
              ) : null}
            </>
          );
        }}
      </AsyncView>
    </>
  );
}

export function ModulesPage() {
  const state = useModel();
  return (
    <>
      <PageHeader eyebrow="Catalog" title="Module catalog" subtitle="Available modules, versions and rollout status." />
      <AsyncView state={state}>
        {(model) => (
          <Card>
            <DataGrid
              rows={model.modules}
              keyFor={(row) => row.key}
              columns={[
                { key: 'name', header: 'Module', render: (row) => <span className="font-medium">{row.name}</span> },
                { key: 'key', header: 'Key', render: (row) => <code className="rounded bg-muted-surface px-2 py-1 text-[11px]">{row.key}</code> },
                { key: 'category', header: 'Category' },
                { key: 'version', header: 'Version' },
                { key: 'instances', header: 'Instances', render: (row) => <span className="tabular-nums">{row.instances}</span> },
                { key: 'active', header: 'Active', render: (row) => <span className="tabular-nums">{row.activeInstances}</span> },
                { key: 'available', header: 'Available', render: (row) => <PillBadge tone={row.available ? 'success' : 'neutral'}>{row.available ? 'yes' : 'no'}</PillBadge> },
              ]}
            />
          </Card>
        )}
      </AsyncView>
    </>
  );
}

export function ModuleInstancesPage() {
  const state = useModel();
  const [access, setAccess] = useState<{ client: Client; moduleKey: ModuleKey; mode: AccessMode } | null>(null);
  return (
    <>
      <PageHeader eyebrow="All modules" title="Module instances" subtitle="Open any client module in Inspect or Support mode." />
      <AsyncView state={state}>
        {(model) => {
          const rows = model.clients.flatMap((client) =>
            client.modules.map((instance) => ({
              id: `${client.id}-${instance.moduleKey}`,
              client,
              clientName: client.name,
              moduleKey: instance.moduleKey,
              status: instance.status,
              health: instance.health,
              schemaVersion: instance.schemaVersion,
              users: instance.users,
              records: instance.records,
            })),
          );
          return (
            <Card>
              <DataGrid
                rows={rows}
                columns={[
                  { key: 'clientName', header: 'Client', render: (row) => <a href={`/platform/clients/${row.client.id}`} className="font-medium hover:underline">{row.clientName}</a> },
                  { key: 'moduleKey', header: 'Module', render: (row) => moduleName(row.moduleKey) },
                  { key: 'status', header: 'Status', render: (row) => <PillBadge tone={toneForStatus(row.status)}>{row.status}</PillBadge> },
                  { key: 'health', header: 'Health', render: (row) => <PillBadge tone={toneForStatus(row.health)}>{row.health}</PillBadge> },
                  { key: 'schemaVersion', header: 'Version' },
                  { key: 'users', header: 'Users', render: (row) => <span className="tabular-nums">{row.users}</span> },
                  { key: 'records', header: 'Records', render: (row) => <span className="tabular-nums">{row.records.toLocaleString()}</span> },
                  {
                    key: 'open',
                    header: 'Action',
                    render: (row) => (
                      <div className="flex gap-2">
                        <button type="button" onClick={() => setAccess({ client: row.client, moduleKey: row.moduleKey, mode: 'inspect' })} className="text-xs font-medium text-brand hover:underline">Inspect</button>
                        <button type="button" onClick={() => setAccess({ client: row.client, moduleKey: row.moduleKey, mode: 'support' })} className="text-xs text-copy-muted hover:underline">Support</button>
                      </div>
                    ),
                  },
                ]}
              />
            </Card>
          );
        }}
      </AsyncView>
      {access ? <AccessModal client={access.client} moduleKey={access.moduleKey} initialMode={access.mode} onClose={() => setAccess(null)} /> : null}
    </>
  );
}

export function ProvisioningPage() {
  const state = useModel();
  const [expanded, setExpanded] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function act(job: ProvisioningJob, action: 'retry' | 'cancel') {
    setBusyId(job.id);
    try {
      if (action === 'retry') await retryJob(job.id);
      else await cancelJob(job.id);
      state.reload();
      window.setTimeout(() => state.reload(), 1100);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <PageHeader eyebrow="Provisioning" title="Provisioning jobs" subtitle="Database creation, migrations, seeding and activation with five-attempt exponential retry." />
      <AsyncView state={state}>
        {(model) => (
          <Card>
            <DataGrid
              rows={model.jobs}
              keyFor={(row) => row.id}
              columns={[
                { key: 'clientName', header: 'Client' },
                { key: 'moduleKey', header: 'Module', render: (row) => moduleName(row.moduleKey) },
                { key: 'jobType', header: 'Job' },
                { key: 'step', header: 'Step' },
                { key: 'attempts', header: 'Attempts', render: (row) => <span data-testid={`job-attempts-${row.id}`} className="tabular-nums">{row.attempts} / {row.maxAttempts}</span> },
                { key: 'status', header: 'Status', render: (row) => <PillBadge tone={toneForStatus(row.status)}><span data-testid={`job-status-${row.id}`}>{row.status}</span></PillBadge> },
                { key: 'createdAt', header: 'Created', render: (row) => fmtDate(row.createdAt) },
                {
                  key: 'actions',
                  header: 'Actions',
                  render: (row) => (
                    <div className="flex gap-2">
                      <button type="button" onClick={() => setExpanded(expanded === row.id ? null : row.id)} className="text-xs font-medium text-brand hover:underline">Steps</button>
                      {row.status === 'failed' ? (
                        <button
                          type="button"
                          data-testid="retry-job"
                          data-job-id={row.id}
                          disabled={busyId === row.id}
                          onClick={() => void act(row, 'retry')}
                          className="text-xs text-copy-muted hover:underline disabled:opacity-50"
                        >
                          {busyId === row.id ? 'Retrying…' : 'Retry'}
                        </button>
                      ) : null}
                      {row.status === 'queued' ? (
                        <button type="button" onClick={() => void act(row, 'cancel')} className="text-xs text-copy-muted hover:underline">Cancel</button>
                      ) : null}
                    </div>
                  ),
                },
              ]}
            />
            {expanded ? (
              <div className="mt-4 rounded-panel bg-muted-surface p-4">
                <ProvisioningTimeline job={model.jobs.find((job) => job.id === expanded)} />
              </div>
            ) : null}
          </Card>
        )}
      </AsyncView>
    </>
  );
}

export function PlansPage() {
  const state = useModel();
  return (
    <>
      <PageHeader eyebrow="Commercial" title="Plans and usage" subtitle="Plan limits and live counters by client and module." />
      <AsyncView state={state}>
        {(model) => (
          <div className="space-y-4">
            <div className="grid gap-4 md:grid-cols-3">
              {model.plans.map((plan) => (
                <Card key={plan.key}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-display text-base font-medium">{plan.name}</p>
                      <p className="text-[11px] text-copy-faint">{plan.clients} client{plan.clients === 1 ? '' : 's'}</p>
                    </div>
                    <PillBadge tone="success">active</PillBadge>
                  </div>
                  <p className="mt-4 font-display text-2xl font-medium tabular-nums">{money(plan.pricePkr)}</p>
                  <p className="mt-1 text-[11px] text-copy-muted">per month · {money(plan.mrr)} MRR</p>
                  <dl className="mt-4 space-y-1.5 text-[11px] text-copy-muted">
                    <div className="flex justify-between"><dt>Users</dt><dd>{plan.maxUsers}</dd></div>
                    <div className="flex justify-between"><dt>Modules</dt><dd>{plan.maxModules}</dd></div>
                    <div className="flex justify-between"><dt>Storage</dt><dd>{plan.storageMb.toLocaleString()} MB</dd></div>
                  </dl>
                </Card>
              ))}
            </div>
            <Card>
              <h2 className="mb-4 font-display text-base font-medium">Usage counters</h2>
              <div className="grid gap-6 md:grid-cols-2">{model.usageCounters.map((counter) => <UsageBar key={counter.id} counter={counter} />)}</div>
            </Card>
          </div>
        )}
      </AsyncView>
    </>
  );
}

export function PlatformAuditPage() {
  const state = useModel();
  const [action, setAction] = useState('');
  const [clientId, setClientId] = useState('');
  return (
    <>
      <PageHeader
        eyebrow="Governance"
        title="Audit trail"
        subtitle="Append-only record of every privileged action with before and after values."
        actions={
          <button type="button" onClick={() => platformProvider.downloadAuditCsv()} className="inline-flex h-10 items-center gap-2 rounded-full bg-raised px-4 text-xs font-medium shadow-elevated hover:bg-violet-surface">
            <Download className="h-3.5 w-3.5" aria-hidden /> Export CSV
          </button>
        }
      />
      <Toolbar>
        <SearchInput value={action} onChange={setAction} placeholder="Filter by action" />
        <input value={clientId} onChange={(event) => setClientId(event.target.value)} placeholder="Client ID" aria-label="Client ID" className={`${inputClass} h-10 w-64 rounded-full`} />
      </Toolbar>
      <AsyncView state={state}>
        {(model) => {
          const rows = model.auditEvents.filter((event) =>
            (!action || event.action.toLowerCase().includes(action.toLowerCase()))
            && (!clientId || event.clientId?.includes(clientId)),
          );
          return (
            <Card>
              <div className="mb-3 text-[11px] text-copy-faint">{rows.length} events</div>
              <div className="space-y-2">
                {rows.map((event) => (
                  <div key={event.id} className="rounded-panel border border-line p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex min-w-0 flex-wrap items-center gap-2">
                        <span className="text-xs font-medium text-ink">{event.action}</span>
                        <PillBadge tone={event.platformOverride ? 'warning' : 'neutral'}>{event.platformOverride ? 'override' : 'standard'}</PillBadge>
                        <span className="text-[11px] text-copy-muted">{event.clientName ?? 'Platform'}</span>
                      </div>
                      <span className="text-[10px] text-copy-faint">{fmtDate(event.createdAt)}</span>
                    </div>
                    <p className="mt-1 text-[10px] text-copy-faint">Request {event.requestId} · Actor {event.actor}</p>
                    <div className="mt-2"><AuditDiff event={event} /></div>
                  </div>
                ))}
              </div>
            </Card>
          );
        }}
      </AsyncView>
    </>
  );
}

export function AccessLogPage() {
  const state = useModel();
  return (
    <>
      <PageHeader eyebrow="Governance" title="Super Admin access log" subtitle="Every Inspect and Support session with its reason." />
      <AsyncView state={state}>
        {(model) => (
          <div className="space-y-4">
            {model.accessSessions.some((session) => !session.endedAt) ? (
              <Card>
                <h2 className="mb-4 flex items-center gap-2 font-display text-base font-medium"><Activity className="h-4 w-4 text-brand" aria-hidden /> Active sessions</h2>
                <DataGrid
                  rows={model.accessSessions.filter((session) => !session.endedAt)}
                  columns={[
                    { key: 'clientName', header: 'Client' },
                    { key: 'moduleKey', header: 'Module', render: (row) => moduleName(row.moduleKey) },
                    { key: 'mode', header: 'Mode', render: (row) => <PillBadge tone={toneForStatus(row.mode)}>{row.mode}</PillBadge> },
                    { key: 'reason', header: 'Reason' },
                    { key: 'expiresAt', header: 'Expires', render: (row) => fmtDate(row.expiresAt) },
                  ]}
                />
              </Card>
            ) : null}
            <Card>
              <h2 className="mb-4 font-display text-base font-medium">History</h2>
              <DataGrid
                rows={model.accessSessions}
                columns={[
                  { key: 'startedAt', header: 'Started', render: (row) => fmtDate(row.startedAt) },
                  { key: 'platformUserEmail', header: 'Actor' },
                  { key: 'clientName', header: 'Client' },
                  { key: 'moduleKey', header: 'Module', render: (row) => moduleName(row.moduleKey) },
                  { key: 'mode', header: 'Mode', render: (row) => <PillBadge tone={toneForStatus(row.mode)}>{row.mode}</PillBadge> },
                  { key: 'reason', header: 'Reason' },
                  { key: 'endedAt', header: 'Ended', render: (row) => fmtDate(row.endedAt) },
                ]}
              />
            </Card>
          </div>
        )}
      </AsyncView>
    </>
  );
}

export function PlatformHealthPage() {
  const state = useModel();
  return (
    <>
      <PageHeader eyebrow="Platform" title="System health" subtitle="Services, database sizes, queue depth, backups and error rate." />
      <AsyncView state={state}>
        {(model) => (
          <div className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {model.health.services.map((service) => (
                <Card key={service.name}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-display text-sm font-medium">{service.name}</p>
                      <p className="mt-1 text-[11px] text-copy-muted">{service.detail}</p>
                    </div>
                    <PillBadge tone={toneForStatus(service.status)}>{service.status}</PillBadge>
                  </div>
                  <div className="mt-4 flex items-center justify-between text-xs">
                    <span className="text-copy-muted">Uptime</span>
                    <span className="font-medium tabular-nums">{service.uptimePct}%</span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-xs">
                    <span className="text-copy-muted">Latency</span>
                    <span className="font-medium tabular-nums">{service.latencyMs} ms</span>
                  </div>
                </Card>
              ))}
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              <Card className="min-w-0">
                <h2 className="mb-4 font-display text-base font-medium">Database sizes</h2>
                <DataGrid
                  rows={model.health.databaseSizesMb.map((item, index) => ({ id: String(index), ...item }))}
                  columns={[
                    { key: 'name', header: 'Database' },
                    { key: 'sizeMb', header: 'Size', render: (row) => <span className="tabular-nums">{Number(row.sizeMb).toLocaleString()} MB</span> },
                  ]}
                />
              </Card>
              <Card className="min-w-0">
                <h2 className="mb-4 font-display text-base font-medium">Operations</h2>
                <dl className="space-y-3 text-xs">
                  <div className="flex justify-between"><dt className="text-copy-muted">Queue depth</dt><dd className="font-medium tabular-nums">{model.health.queueDepth}</dd></div>
                  <div className="flex justify-between"><dt className="text-copy-muted">Last backup</dt><dd className="font-medium">{fmtDate(model.health.lastBackupAt)}</dd></div>
                  <div className="flex justify-between"><dt className="text-copy-muted">Error rate</dt><dd className="font-medium tabular-nums">{model.health.errorRatePct}%</dd></div>
                  <div className="flex justify-between"><dt className="text-copy-muted">Tenant pools</dt><dd className="font-medium tabular-nums">{model.metrics.tenantPools}</dd></div>
                </dl>
              </Card>
            </div>
          </div>
        )}
      </AsyncView>
    </>
  );
}

export function PlatformUsersPage() {
  const state = useModel();
  const [form, setForm] = useState({ fullName: '', email: '', role: 'support' });
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const result = await invitePlatformUser(form);
      setMessage(`Temporary password: ${result.temporaryPassword}`);
      setForm({ fullName: '', email: '', role: 'support' });
      state.reload();
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : 'Unable to invite user.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader eyebrow="Governance" title="Platform users" subtitle="Super Admin accounts with enforced MFA and audited session revocation." />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <AsyncView state={state}>
          {(model) => (
            <Card>
              <DataGrid
                rows={model.platformUsers}
                keyFor={(row) => row.id}
                columns={[
                  { key: 'name', header: 'Name', render: (row) => <span className="font-medium">{row.name}</span> },
                  { key: 'email', header: 'Email' },
                  { key: 'role', header: 'Role' },
                  { key: 'status', header: 'Status', render: (row) => <PillBadge tone={toneForStatus(row.status)}>{row.status}</PillBadge> },
                  { key: 'mfaEnabled', header: 'MFA', render: (row) => <PillBadge tone={row.mfaEnabled ? 'success' : 'warning'}>{row.mfaEnabled ? 'Enabled' : 'Required'}</PillBadge> },
                  { key: 'lastLoginAt', header: 'Last login', render: (row) => fmtDate(row.lastLoginAt) },
                  {
                    key: 'actions',
                    header: 'Actions',
                    render: (row) => (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          data-write-action
                          onClick={() => void setPlatformUserStatus(row.id, row.status === 'active' ? 'suspended' : 'active').then(() => state.reload())}
                          className="text-xs text-copy-muted hover:underline"
                        >
                          {row.status === 'active' ? 'Suspend' : 'Reactivate'}
                        </button>
                        <button
                          type="button"
                          data-write-action
                          onClick={() => void setPlatformUserStatus(row.id, 'suspended').then(() => state.reload())}
                          className="text-xs text-copy-muted hover:underline"
                        >
                          Revoke sessions
                        </button>
                      </div>
                    ),
                  },
                ]}
              />
            </Card>
          )}
        </AsyncView>
        <Card className="h-fit">
          <h2 className="mb-4 font-display text-base font-medium">Invite a platform user</h2>
          <form onSubmit={(event) => void submit(event)} className="space-y-3">
            <Field label="Full name" htmlFor="platform-name"><input id="platform-name" className={inputClass} value={form.fullName} onChange={(event) => setForm({ ...form, fullName: event.target.value })} required /></Field>
            <Field label="Email" htmlFor="platform-email"><input id="platform-email" type="email" className={inputClass} value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required /></Field>
            <Field label="Role" htmlFor="platform-role">
              <select id="platform-role" className={inputClass} value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })}>
                <option value="support">Support</option>
                <option value="billing">Billing</option>
                <option value="auditor">Auditor</option>
              </select>
            </Field>
            <button type="submit" data-testid="invite-platform-user" disabled={busy} className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-5 text-xs font-medium text-canvas disabled:opacity-50">Send invite <AuditedMark /></button>
            {message ? <p role="status" className="break-words rounded-panel bg-muted-surface p-3 text-[11px] text-ink-soft">{message}</p> : null}
          </form>
        </Card>
      </div>
    </>
  );
}

export function PlatformDeniedPage() {
  return <div className="p-6"><StatePanel kind="denied" title="Platform access required" message="Sign in with a Super Admin account to open the platform console." /></div>;
}

export function PlatformFallbackPage() {
  return <div className="p-6"><StatePanel title="Platform page not found" message="Choose a section from the platform sidebar." action={<a href="/platform" className="mt-2 text-xs font-medium text-brand hover:underline">Go to overview</a>} /></div>;
}
