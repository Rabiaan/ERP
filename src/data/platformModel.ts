export const MODULE_KEYS = ['hr', 'retail', 'school', 'accounts'] as const;

export type ModuleKey = (typeof MODULE_KEYS)[number];
export type PlanKey = 'starter' | 'growth' | 'scale';
export type ClientStatus = 'active' | 'suspended' | 'archived';
export type ModuleStatus = 'active' | 'disabled' | 'provisioning' | 'failed';
export type JobStatus = 'queued' | 'running' | 'failed' | 'complete' | 'cancelled';
export type AccessMode = 'inspect' | 'support';

export interface ModuleDefinition {
  key: ModuleKey;
  name: string;
  description: string;
  version: string;
  category: string;
  available: boolean;
}

export interface ModuleSummary extends ModuleDefinition {
  instances: number;
  activeInstances: number;
}

export interface Plan {
  key: PlanKey;
  name: string;
  pricePkr: number;
  maxUsers: number;
  maxModules: number;
  storageMb: number;
  features: string[];
}

export interface ClientModule {
  moduleKey: ModuleKey;
  status: ModuleStatus;
  schemaVersion: string;
  health: 'healthy' | 'degraded' | 'down';
  users: number;
  records: number;
}

export interface Client {
  id: string;
  name: string;
  slug: string;
  city: string;
  planKey: PlanKey;
  status: ClientStatus;
  users: number;
  createdAt: string;
  admin: { name: string; email: string };
  modules: ClientModule[];
}

export interface ProvisioningStep {
  key: string;
  label: string;
  status: 'complete' | 'running' | 'queued' | 'failed';
  detail: string;
}

export interface ProvisioningJob {
  id: string;
  clientId: string;
  clientName: string;
  moduleKey: ModuleKey;
  jobType: 'provision' | 'retry' | 'deprovision';
  status: JobStatus;
  step: string;
  attempts: number;
  maxAttempts: number;
  createdAt: string;
  nextAttemptAt: string | null;
  steps: ProvisioningStep[];
}

export interface UsagePoint {
  month: string;
  value: number;
}

export interface UsageCounter {
  id: string;
  clientId: string;
  clientName: string;
  moduleKey: ModuleKey;
  metric: 'users' | 'records' | 'storage_mb';
  value: number;
  limit: number;
  periodStart: string;
}

export interface AuditEvent {
  id: string;
  createdAt: string;
  actor: string;
  actorType: 'super_admin' | 'system' | 'client_admin';
  action: string;
  entity: string;
  clientId: string | null;
  clientName: string | null;
  moduleKey: ModuleKey | null;
  requestId: string;
  platformOverride: boolean;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
}

export interface AccessSession {
  id: string;
  clientId: string;
  clientName: string;
  moduleKey: ModuleKey;
  mode: AccessMode;
  reason: string;
  platformUserEmail: string;
  startedAt: string;
  endedAt: string | null;
  expiresAt: string | null;
}

export interface HealthService {
  name: string;
  status: 'up' | 'degraded' | 'down';
  uptimePct: number;
  latencyMs: number;
  detail: string;
}

export interface PlatformUser {
  id: string;
  name: string;
  email: string;
  role: string;
  status: 'active' | 'suspended';
  mfaEnabled: boolean;
  lastLoginAt: string;
  memberships: string[];
}

export interface PlatformSeed {
  clients: Client[];
  jobs: ProvisioningJob[];
  usageHistory: UsagePoint[];
  usageCounters: UsageCounter[];
  auditEvents: AuditEvent[];
  accessSessions: AccessSession[];
  health: {
    services: HealthService[];
    databaseSizesMb: Array<{ name: string; sizeMb: number }>;
    queueDepth: number;
    lastBackupAt: string;
    errorRatePct: number;
  };
  platformUsers: PlatformUser[];
}

export interface PlatformMetrics {
  mrr: number;
  totalClients: number;
  activeClients: number;
  activeModules: number;
  activeUsers: number;
  pendingJobs: number;
  failedJobs: number;
  uptimePct: number;
  auditEvents24h: number;
  tenantPools: number;
}

export interface PlanSummary extends Plan {
  clients: number;
  mrr: number;
}

export interface PlatformModel {
  clients: Client[];
  modules: ModuleSummary[];
  plans: PlanSummary[];
  jobs: ProvisioningJob[];
  usageHistory: Array<UsagePoint & { label: string }>;
  usageCounters: UsageCounter[];
  auditEvents: AuditEvent[];
  accessSessions: AccessSession[];
  health: PlatformSeed['health'];
  platformUsers: PlatformUser[];
  metrics: PlatformMetrics;
  clientsByStatus: Array<{ status: ClientStatus; count: number }>;
  recentJobs: ProvisioningJob[];
}

export const MODULE_CATALOG: ModuleDefinition[] = [
  { key: 'hr', name: 'People', description: 'Employees, attendance, leave and payroll.', version: '2.8.1', category: 'Workforce', available: true },
  { key: 'retail', name: 'Retail', description: 'Products, inventory, invoicing and sales.', version: '3.2.0', category: 'Commerce', available: true },
  { key: 'school', name: 'School', description: 'Students, classes, exams and fees.', version: '1.9.4', category: 'Education', available: true },
  { key: 'accounts', name: 'Accounts', description: 'Ledgers, journals and reconciliations.', version: '2.1.7', category: 'Finance', available: true },
];

export const PLANS: Plan[] = [
  { key: 'starter', name: 'Starter', pricePkr: 45000, maxUsers: 25, maxModules: 2, storageMb: 2048, features: ['2 modules', '25 users', '2 GB storage'] },
  { key: 'growth', name: 'Growth', pricePkr: 125000, maxUsers: 150, maxModules: 3, storageMb: 10240, features: ['3 modules', '150 users', '10 GB storage'] },
  { key: 'scale', name: 'Scale', pricePkr: 320000, maxUsers: 1000, maxModules: 4, storageMb: 51200, features: ['All modules', '1,000 users', '50 GB storage'] },
];

const REFERENCE_DAY = '2026-11-20';
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function step(key: string, label: string, status: ProvisioningStep['status'], detail: string): ProvisioningStep {
  return { key, label, status, detail };
}

function completeSteps(moduleName: string): ProvisioningStep[] {
  return [
    step('queued', 'Queued', 'complete', 'Job accepted by the provisioning queue.'),
    step('database', 'Creating database', 'complete', `Isolated ${moduleName.toLowerCase()} schema created.`),
    step('migrating', 'Running migrations', 'complete', 'Schema version applied successfully.'),
    step('seeding', 'Seeding defaults', 'complete', 'Base roles and settings seeded.'),
    step('activating', 'Activating module', 'complete', 'Module is live for the client.'),
  ];
}

export const PLATFORM_SEED: PlatformSeed = {
  clients: [
    {
      id: 'cl_northwind',
      name: 'Northwind Studios',
      slug: 'northwind-studios',
      city: 'Lahore',
      planKey: 'scale',
      status: 'active',
      users: 47,
      createdAt: '2026-03-04T09:20:00.000Z',
      admin: { name: 'Ayesha Khan', email: 'ayesha@northwind.example' },
      modules: [
        { moduleKey: 'hr', status: 'active', schemaVersion: '2.8.1', health: 'healthy', users: 47, records: 1240 },
        { moduleKey: 'retail', status: 'active', schemaVersion: '3.2.0', health: 'healthy', users: 18, records: 8640 },
      ],
    },
    {
      id: 'cl_beacon',
      name: 'Beacon Academy',
      slug: 'beacon-academy',
      city: 'Karachi',
      planKey: 'growth',
      status: 'active',
      users: 32,
      createdAt: '2026-05-18T11:05:00.000Z',
      admin: { name: 'Raza Siddiqui', email: 'raza@beacon.example' },
      modules: [
        { moduleKey: 'school', status: 'active', schemaVersion: '1.9.4', health: 'healthy', users: 32, records: 5120 },
      ],
    },
    {
      id: 'cl_meridian',
      name: 'Meridian Traders',
      slug: 'meridian-traders',
      city: 'Islamabad',
      planKey: 'starter',
      status: 'active',
      users: 18,
      createdAt: '2026-08-02T07:45:00.000Z',
      admin: { name: 'Sana Iqbal', email: 'sana@meridian.example' },
      modules: [
        { moduleKey: 'retail', status: 'active', schemaVersion: '3.2.0', health: 'healthy', users: 18, records: 3180 },
        {
          moduleKey: 'accounts',
          status: 'failed',
          schemaVersion: '2.1.7',
          health: 'down',
          users: 0,
          records: 0,
        },
      ],
    },
  ],
  jobs: [
    {
      id: 'job_1001',
      clientId: 'cl_northwind',
      clientName: 'Northwind Studios',
      moduleKey: 'hr',
      jobType: 'provision',
      status: 'complete',
      step: 'Activating module',
      attempts: 1,
      maxAttempts: 5,
      createdAt: '2026-03-04T09:21:00.000Z',
      nextAttemptAt: null,
      steps: completeSteps('People'),
    },
    {
      id: 'job_1002',
      clientId: 'cl_northwind',
      clientName: 'Northwind Studios',
      moduleKey: 'retail',
      jobType: 'provision',
      status: 'complete',
      step: 'Activating module',
      attempts: 2,
      maxAttempts: 5,
      createdAt: '2026-03-04T09:26:00.000Z',
      nextAttemptAt: null,
      steps: completeSteps('Retail'),
    },
    {
      id: 'job_1003',
      clientId: 'cl_beacon',
      clientName: 'Beacon Academy',
      moduleKey: 'school',
      jobType: 'provision',
      status: 'complete',
      step: 'Activating module',
      attempts: 1,
      maxAttempts: 5,
      createdAt: '2026-05-18T11:07:00.000Z',
      nextAttemptAt: null,
      steps: completeSteps('School'),
    },
    {
      id: 'job_1004',
      clientId: 'cl_meridian',
      clientName: 'Meridian Traders',
      moduleKey: 'retail',
      jobType: 'provision',
      status: 'complete',
      step: 'Activating module',
      attempts: 1,
      maxAttempts: 5,
      createdAt: '2026-08-02T07:47:00.000Z',
      nextAttemptAt: null,
      steps: completeSteps('Retail'),
    },
    {
      id: 'job_1005',
      clientId: 'cl_meridian',
      clientName: 'Meridian Traders',
      moduleKey: 'accounts',
      jobType: 'provision',
      status: 'failed',
      step: 'Activating module',
      attempts: 4,
      maxAttempts: 5,
      createdAt: '2026-11-20T06:12:00.000Z',
      nextAttemptAt: '2026-11-20T06:20:00.000Z',
      steps: [
        step('queued', 'Queued', 'complete', 'Job accepted by the provisioning queue.'),
        step('database', 'Creating database', 'complete', 'Isolated accounts schema created.'),
        step('migrating', 'Running migrations', 'complete', 'Schema version applied successfully.'),
        step('seeding', 'Seeding defaults', 'complete', 'Base roles and settings seeded.'),
        step('activating', 'Activating module', 'failed', 'Activation lock held by tenant pool 2.'),
      ],
    },
    {
      id: 'job_1006',
      clientId: 'cl_beacon',
      clientName: 'Beacon Academy',
      moduleKey: 'accounts',
      jobType: 'provision',
      status: 'queued',
      step: 'Creating database',
      attempts: 0,
      maxAttempts: 5,
      createdAt: '2026-11-20T08:40:00.000Z',
      nextAttemptAt: '2026-11-20T08:45:00.000Z',
      steps: [
        step('queued', 'Queued', 'complete', 'Job accepted by the provisioning queue.'),
        step('database', 'Creating database', 'running', 'Waiting for an available tenant pool.'),
        step('migrating', 'Running migrations', 'queued', 'Pending database creation.'),
        step('seeding', 'Seeding defaults', 'queued', 'Pending migrations.'),
        step('activating', 'Activating module', 'queued', 'Pending defaults.'),
      ],
    },
  ],
  usageHistory: [
    { month: '2025-12', value: 38 },
    { month: '2026-01', value: 42 },
    { month: '2026-02', value: 47 },
    { month: '2026-03', value: 51 },
    { month: '2026-04', value: 58 },
    { month: '2026-05', value: 62 },
    { month: '2026-06', value: 69 },
    { month: '2026-07', value: 73 },
    { month: '2026-08', value: 78 },
    { month: '2026-09', value: 84 },
    { month: '2026-10', value: 91 },
    { month: '2026-11', value: 97 },
  ],
  usageCounters: [
    { id: 'use_1', clientId: 'cl_northwind', clientName: 'Northwind Studios', moduleKey: 'hr', metric: 'users', value: 47, limit: 1000, periodStart: '2026-11-01T00:00:00.000Z' },
    { id: 'use_2', clientId: 'cl_northwind', clientName: 'Northwind Studios', moduleKey: 'retail', metric: 'storage_mb', value: 41984, limit: 51200, periodStart: '2026-11-01T00:00:00.000Z' },
    { id: 'use_3', clientId: 'cl_beacon', clientName: 'Beacon Academy', moduleKey: 'school', metric: 'users', value: 32, limit: 150, periodStart: '2026-11-01T00:00:00.000Z' },
    { id: 'use_4', clientId: 'cl_meridian', clientName: 'Meridian Traders', moduleKey: 'retail', metric: 'users', value: 18, limit: 25, periodStart: '2026-11-01T00:00:00.000Z' },
    { id: 'use_5', clientId: 'cl_meridian', clientName: 'Meridian Traders', moduleKey: 'retail', metric: 'storage_mb', value: 1760, limit: 2048, periodStart: '2026-11-01T00:00:00.000Z' },
  ],
  auditEvents: [
    { id: 'aud_1', createdAt: '2026-11-20T08:41:00.000Z', actor: 'super.admin@lilac.example', actorType: 'super_admin', action: 'provisioning.job.queued', entity: 'provisioning_job', clientId: 'cl_beacon', clientName: 'Beacon Academy', moduleKey: 'accounts', requestId: 'req_8f21a7', platformOverride: false, before: null, after: { job_id: 'job_1006', module_key: 'accounts', status: 'queued' } },
    { id: 'aud_2', createdAt: '2026-11-20T07:58:00.000Z', actor: 'super.admin@lilac.example', actorType: 'super_admin', action: 'platform.access.enter', entity: 'access_session', clientId: 'cl_northwind', clientName: 'Northwind Studios', moduleKey: 'hr', requestId: 'req_6c04bd', platformOverride: true, before: null, after: { mode: 'inspect', reason: 'Quarterly configuration review' } },
    { id: 'aud_3', createdAt: '2026-11-20T06:12:00.000Z', actor: 'system', actorType: 'system', action: 'provisioning.job.failed', entity: 'provisioning_job', clientId: 'cl_meridian', clientName: 'Meridian Traders', moduleKey: 'accounts', requestId: 'req_2b77ea', platformOverride: false, before: { status: 'running', attempts: 3 }, after: { status: 'failed', attempts: 4, error: 'Activation lock held by tenant pool 2.' } },
    { id: 'aud_4', createdAt: '2026-11-19T16:22:00.000Z', actor: 'super.admin@lilac.example', actorType: 'super_admin', action: 'client.module.disabled', entity: 'client_module', clientId: 'cl_meridian', clientName: 'Meridian Traders', moduleKey: 'accounts', requestId: 'req_91ad33', platformOverride: false, before: { status: 'active' }, after: { status: 'disabled', snapshot: 'pre-disable-20261119' } },
    { id: 'aud_5', createdAt: '2026-11-19T14:05:00.000Z', actor: 'super.admin@lilac.example', actorType: 'super_admin', action: 'client.plan.changed', entity: 'client', clientId: 'cl_beacon', clientName: 'Beacon Academy', moduleKey: null, requestId: 'req_4d18cc', platformOverride: false, before: { plan_key: 'starter', mrr: 45000 }, after: { plan_key: 'growth', mrr: 125000 } },
    { id: 'aud_6', createdAt: '2026-11-18T10:30:00.000Z', actor: 'super.admin@lilac.example', actorType: 'super_admin', action: 'platform.user.invited', entity: 'platform_user', clientId: null, clientName: null, moduleKey: null, requestId: 'req_7e02f5', platformOverride: false, before: null, after: { email: 'harper@lilac.example', role: 'support', mfa_required: true } },
    { id: 'aud_7', createdAt: '2026-11-17T09:16:00.000Z', actor: 'super.admin@lilac.example', actorType: 'super_admin', action: 'platform.access.exit', entity: 'access_session', clientId: 'cl_northwind', clientName: 'Northwind Studios', moduleKey: 'retail', requestId: 'req_9a3c18', platformOverride: true, before: { mode: 'support', reason: 'Investigate posted invoice' }, after: { ended: true } },
    { id: 'aud_8', createdAt: '2026-11-16T12:44:00.000Z', actor: 'client.admin@meridian.example', actorType: 'client_admin', action: 'retail.invoice.created', entity: 'invoice', clientId: 'cl_meridian', clientName: 'Meridian Traders', moduleKey: 'retail', requestId: 'req_1f5b90', platformOverride: false, before: null, after: { invoice_no: 'INV-1042', total: 84500 } },
  ],
  accessSessions: [
    { id: 'acc_1', clientId: 'cl_northwind', clientName: 'Northwind Studios', moduleKey: 'hr', mode: 'inspect', reason: 'Quarterly configuration review', platformUserEmail: 'super.admin@lilac.example', startedAt: '2026-11-20T07:58:00.000Z', endedAt: null, expiresAt: '2026-11-20T09:58:00.000Z' },
    { id: 'acc_2', clientId: 'cl_meridian', clientName: 'Meridian Traders', moduleKey: 'retail', mode: 'support', reason: 'Invoice correction for ticket SUP-219', platformUserEmail: 'harper@lilac.example', startedAt: '2026-11-17T09:02:00.000Z', endedAt: '2026-11-17T09:16:00.000Z', expiresAt: null },
  ],
  health: {
    services: [
      { name: 'Platform API', status: 'up', uptimePct: 99.99, latencyMs: 42, detail: 'All regions healthy' },
      { name: 'Platform database', status: 'up', uptimePct: 99.98, latencyMs: 11, detail: 'Primary and replica in sync' },
      { name: 'Tenant pools', status: 'up', uptimePct: 99.95, latencyMs: 18, detail: '3 of 3 pools available' },
      { name: 'Provisioning worker', status: 'degraded', uptimePct: 99.12, latencyMs: 284, detail: 'One retry queued behind a lock' },
      { name: 'Audit sink', status: 'up', uptimePct: 99.97, latencyMs: 26, detail: 'Append-only stream healthy' },
      { name: 'Backup service', status: 'up', uptimePct: 99.99, latencyMs: 35, detail: 'Last snapshot verified' },
    ],
    databaseSizesMb: [
      { name: 'northwind_hr', sizeMb: 1840 },
      { name: 'northwind_retail', sizeMb: 41984 },
      { name: 'beacon_school', sizeMb: 5120 },
      { name: 'meridian_retail', sizeMb: 1760 },
    ],
    queueDepth: 2,
    lastBackupAt: '2026-11-20T03:00:00.000Z',
    errorRatePct: 0.08,
  },
  platformUsers: [
    { id: 'pu_1', name: 'Alica Morgan', email: 'super.admin@lilac.example', role: 'super_admin', status: 'active', mfaEnabled: true, lastLoginAt: '2026-11-20T07:52:00.000Z', memberships: ['*'] },
    { id: 'pu_2', name: 'Harper Lee', email: 'harper@lilac.example', role: 'support', status: 'active', mfaEnabled: true, lastLoginAt: '2026-11-19T15:44:00.000Z', memberships: ['platform.clients.view', 'platform.modules.access'] },
    { id: 'pu_3', name: 'Bilal Ahmed', email: 'bilal@lilac.example', role: 'billing', status: 'active', mfaEnabled: true, lastLoginAt: '2026-11-18T09:10:00.000Z', memberships: ['platform.plans.manage'] },
    { id: 'pu_4', name: 'Nadia Hussain', email: 'nadia@lilac.example', role: 'auditor', status: 'suspended', mfaEnabled: false, lastLoginAt: '2026-10-30T12:05:00.000Z', memberships: ['platform.audit.view'] },
  ],
};

export function monthLabel(month: string): string {
  const [year, index] = month.split('-');
  return `${MONTH_NAMES[Number(index) - 1] ?? month} ${year?.slice(2) ?? ''}`.trim();
}

export function createPlatformModel(seed: PlatformSeed): PlatformModel {
  const plans = PLANS.map((plan) => {
    const planClients = seed.clients.filter((client) => client.planKey === plan.key && client.status === 'active');
    return {
      ...plan,
      clients: planClients.length,
      mrr: planClients.length * plan.pricePkr,
    };
  });
  const activeClients = seed.clients.filter((client) => client.status === 'active');
  const activeModules = activeClients.reduce(
    (total, client) => total + client.modules.filter((item) => item.status === 'active').length,
    0,
  );
  const activeUsers = activeClients.reduce((total, client) => total + client.users, 0);
  const pendingJobs = seed.jobs.filter((job) => job.status === 'queued' || job.status === 'running').length;
  const failedJobs = seed.jobs.filter((job) => job.status === 'failed').length;
  const uptime = seed.health.services.length
    ? Math.min(...seed.health.services.map((service) => service.uptimePct))
    : 100;
  const auditStart = new Date(`${REFERENCE_DAY}T00:00:00.000Z`).getTime() - 24 * 60 * 60 * 1000;
  const auditEvents24h = seed.auditEvents.filter((event) => new Date(event.createdAt).getTime() >= auditStart).length;
  const statuses: ClientStatus[] = ['active', 'suspended', 'archived'];

  return {
    clients: seed.clients,
    modules: MODULE_CATALOG.map((module) => {
      const instances = seed.clients.flatMap((client) =>
        client.modules.filter((item) => item.moduleKey === module.key),
      );
      return {
        ...module,
        instances: instances.length,
        activeInstances: instances.filter((item) => item.status === 'active').length,
      };
    }),
    plans,
    jobs: seed.jobs,
    usageHistory: seed.usageHistory.map((point) => ({ ...point, label: monthLabel(point.month) })),
    usageCounters: seed.usageCounters,
    auditEvents: seed.auditEvents,
    accessSessions: seed.accessSessions,
    health: seed.health,
    platformUsers: seed.platformUsers,
    metrics: {
      mrr: plans.reduce((total, plan) => total + plan.mrr, 0),
      totalClients: seed.clients.length,
      activeClients: activeClients.length,
      activeModules,
      activeUsers,
      pendingJobs,
      failedJobs,
      uptimePct: Number(uptime.toFixed(2)),
      auditEvents24h,
      tenantPools: seed.health.services.find((service) => service.name === 'Tenant pools')?.status === 'up' ? 3 : 0,
    },
    clientsByStatus: statuses.map((status) => ({
      status,
      count: seed.clients.filter((client) => client.status === status).length,
    })),
    recentJobs: [...seed.jobs].sort((left, right) => right.createdAt.localeCompare(left.createdAt)).slice(0, 5),
  };
}

export function cloneSeed(seed: PlatformSeed): PlatformSeed {
  return JSON.parse(JSON.stringify(seed)) as PlatformSeed;
}

export function moduleName(key: ModuleKey): string {
  return MODULE_CATALOG.find((item) => item.key === key)?.name ?? key;
}

export function clientName(seed: PlatformSeed, clientId: string): string {
  return seed.clients.find((client) => client.id === clientId)?.name ?? clientId;
}

export function nextRequestId(seed: PlatformSeed): string {
  return `req_${(seed.auditEvents.length + 1).toString(16).padStart(6, '0')}`;
}
