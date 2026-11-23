import {
  PLATFORM_SEED,
  cloneSeed,
  clientName,
  createPlatformModel,
  moduleName,
  nextRequestId,
  type AccessMode,
  type AuditEvent,
  type Client,
  type ClientStatus,
  type ModuleKey,
  type PlanKey,
  type PlatformModel,
  type PlatformSeed,
  type ProvisioningJob,
  type ProvisioningStep,
} from './platformModel';

export * from './platformModel';
export * from './retailModel';
export * from './schoolModel';

import { retailProvider } from './retailModel';

export interface ProviderEnvelope<T> {
  data: T;
  meta?: { page: number; per_page: number; total: number };
}

export interface CreateClientInput {
  name: string;
  city: string;
  planKey: PlanKey;
  modules: ModuleKey[];
  adminName: string;
  adminEmail: string;
}

export interface InviteInput {
  fullName: string;
  email: string;
  moduleKey: ModuleKey;
  grants: string;
}

let store: PlatformSeed = cloneSeed(PLATFORM_SEED);

function wait(ms = 45): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function envelope<T>(data: T, total?: number): ProviderEnvelope<T> {
  return {
    data,
    meta: total === undefined ? undefined : { page: 1, per_page: 100, total },
  };
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function nextNumberId(prefix: string, values: Array<{ id: string }>): string {
  const highest = values.reduce((max, item) => {
    const parsed = Number(item.id.replace(/\D/g, ''));
    return Number.isFinite(parsed) ? Math.max(max, parsed) : max;
  }, 0);
  return `${prefix}${highest + 1}`;
}

function provisioningSteps(label: string, failedAt?: string, runningAt = 'database'): ProvisioningStep[] {
  const definitions: Array<[string, string, string]> = [
    ['queued', 'Queued', 'Job accepted by the provisioning queue.'],
    ['database', 'Creating database', `Isolated ${label.toLowerCase()} schema created.`],
    ['migrating', 'Running migrations', 'Schema version applied successfully.'],
    ['seeding', 'Seeding defaults', 'Base roles and settings seeded.'],
    ['activating', 'Activating module', 'Module is live for the client.'],
  ];
  let reachedFailure = false;
  return definitions.map(([key, stepLabel, detail], index) => {
    let status: ProvisioningStep['status'] = 'complete';
    if (failedAt) {
      if (reachedFailure) status = 'queued';
      else if (definitions[index][0] === failedAt) {
        status = 'failed';
        reachedFailure = true;
      }
    } else if (definitions[index][0] === runningAt) {
      status = 'running';
    } else if (index > 1) {
      status = 'queued';
    }
    return { key, label: stepLabel, status, detail };
  });
}

function addAudit(input: Omit<AuditEvent, 'id' | 'createdAt' | 'requestId' | 'actor' | 'actorType'>): void {
  store.auditEvents.unshift({
    id: nextNumberId('aud_', store.auditEvents),
    createdAt: new Date().toISOString(),
    actor: 'super.admin@lilac.example',
    actorType: 'super_admin',
    requestId: nextRequestId(store),
    ...input,
  });
}

function findClient(clientId: string): Client {
  const client = store.clients.find((item) => item.id === clientId);
  if (!client) throw new Error('Client not found.');
  return client;
}

function findJob(jobId: string): ProvisioningJob {
  const job = store.jobs.find((item) => item.id === jobId);
  if (!job) throw new Error('Provisioning job not found.');
  return job;
}

function completeJob(jobId: string): void {
  const job = store.jobs.find((item) => item.id === jobId);
  if (!job || job.status !== 'running') return;
  job.status = 'complete';
  job.step = 'Activating module';
  job.nextAttemptAt = null;
  job.steps = job.steps.map((item) => ({ ...item, status: 'complete' }));
  const client = store.clients.find((item) => item.id === job.clientId);
  const instance = client?.modules.find((item) => item.moduleKey === job.moduleKey);
  if (instance) {
    instance.status = 'active';
    instance.health = 'healthy';
  }
  addAudit({
    action: 'provisioning.job.complete',
    entity: 'provisioning_job',
    clientId: job.clientId,
    clientName: job.clientName,
    moduleKey: job.moduleKey,
    platformOverride: false,
    before: { status: 'running', attempts: job.attempts },
    after: { status: 'complete', attempts: job.attempts },
  });
}

function scheduleCompletion(jobId: string): void {
  setTimeout(() => completeJob(jobId), 900);
}

export const platformProvider = {
  async getModel(): Promise<ProviderEnvelope<PlatformModel>> {
    await wait();
    return envelope(createPlatformModel(store), store.clients.length);
  },

  async getClient(clientId: string): Promise<ProviderEnvelope<Client>> {
    await wait(25);
    return envelope(findClient(clientId));
  },

  async createClient(input: CreateClientInput): Promise<ProviderEnvelope<Client>> {
    await wait(120);
    const id = nextNumberId('cl_', store.clients);
    const client: Client = {
      id,
      name: input.name,
      slug: slugify(input.name) || `client-${store.clients.length + 1}`,
      city: input.city || '—',
      planKey: input.planKey,
      status: 'active',
      users: 1,
      createdAt: new Date().toISOString(),
      admin: { name: input.adminName, email: input.adminEmail },
      modules: input.modules.map((moduleKey) => ({
        moduleKey,
        status: 'provisioning',
        schemaVersion: 'pending',
        health: 'degraded',
        users: 0,
        records: 0,
      })),
    };
    store.clients.push(client);
    input.modules.forEach((moduleKey) => {
      const jobId = nextNumberId('job_', store.jobs);
      store.jobs.unshift({
        id: jobId,
        clientId: id,
        clientName: input.name,
        moduleKey,
        jobType: 'provision',
        status: 'running',
        step: 'Creating database',
        attempts: 1,
        maxAttempts: 5,
        createdAt: new Date().toISOString(),
        nextAttemptAt: null,
        steps: provisioningSteps(moduleName(moduleKey)),
      });
      scheduleCompletion(jobId);
    });
    addAudit({
      action: 'client.created',
      entity: 'client',
      clientId: id,
      clientName: input.name,
      moduleKey: null,
      platformOverride: false,
      before: null,
      after: { plan_key: input.planKey, modules: input.modules, admin_email: input.adminEmail },
    });
    return envelope(client);
  },

  async retryJob(jobId: string): Promise<ProviderEnvelope<ProvisioningJob>> {
    await wait(90);
    const job = findJob(jobId);
    if (job.attempts >= job.maxAttempts) throw new Error('Maximum retry attempts reached.');
    if (job.status !== 'failed') throw new Error('Only failed jobs can be retried.');
    const before = { status: job.status, attempts: job.attempts };
    job.attempts += 1;
    job.status = 'running';
    job.step = 'Running migrations';
    job.nextAttemptAt = null;
    job.steps = provisioningSteps(moduleName(job.moduleKey), undefined, 'migrating');
    addAudit({
      action: 'provisioning.job.retried',
      entity: 'provisioning_job',
      clientId: job.clientId,
      clientName: job.clientName,
      moduleKey: job.moduleKey,
      platformOverride: false,
      before,
      after: { status: job.status, attempts: job.attempts },
    });
    scheduleCompletion(job.id);
    return envelope(job);
  },

  async cancelJob(jobId: string): Promise<ProviderEnvelope<ProvisioningJob>> {
    await wait(60);
    const job = findJob(jobId);
    job.status = 'cancelled';
    job.step = 'Cancelled by operator';
    job.nextAttemptAt = null;
    addAudit({
      action: 'provisioning.job.cancelled',
      entity: 'provisioning_job',
      clientId: job.clientId,
      clientName: job.clientName,
      moduleKey: job.moduleKey,
      platformOverride: false,
      before: { status: 'queued' },
      after: { status: 'cancelled' },
    });
    return envelope(job);
  },

  async toggleModule(clientId: string, moduleKey: ModuleKey): Promise<ProviderEnvelope<Client>> {
    await wait(70);
    const client = findClient(clientId);
    const instance = client.modules.find((item) => item.moduleKey === moduleKey);
    const beforeStatus = instance?.status ?? 'disabled';
    if (instance) {
      instance.status = instance.status === 'active' ? 'disabled' : 'active';
      instance.health = instance.status === 'active' ? 'healthy' : 'degraded';
      if (instance.status !== 'active') instance.users = 0;
    } else {
      client.modules.push({
        moduleKey,
        status: 'active',
        schemaVersion: '2.0.0',
        health: 'healthy',
        users: 0,
        records: 0,
      });
    }
    addAudit({
      action: instance?.status === 'disabled' ? 'client.module.disabled' : 'client.module.enabled',
      entity: 'client_module',
      clientId,
      clientName: client.name,
      moduleKey,
      platformOverride: false,
      before: { status: beforeStatus, snapshot: beforeStatus === 'active' ? `snapshot-${Date.now()}` : null },
      after: { status: instance?.status ?? 'active' },
    });
    return envelope(client);
  },

  async setClientStatus(clientId: string, status: ClientStatus): Promise<ProviderEnvelope<Client>> {
    await wait(60);
    const client = findClient(clientId);
    const before = client.status;
    client.status = status;
    addAudit({
      action: status === 'active' ? 'client.reactivated' : 'client.suspended',
      entity: 'client',
      clientId,
      clientName: client.name,
      moduleKey: null,
      platformOverride: false,
      before: { status: before },
      after: { status },
    });
    return envelope(client);
  },

  async inviteAdmin(clientId: string, input: InviteInput): Promise<ProviderEnvelope<Client>> {
    await wait(80);
    const client = findClient(clientId);
    client.users += 1;
    const instance = client.modules.find((item) => item.moduleKey === input.moduleKey);
    if (instance) instance.users += 1;
    addAudit({
      action: 'client.admin.invited',
      entity: 'client_admin',
      clientId,
      clientName: client.name,
      moduleKey: input.moduleKey,
      platformOverride: false,
      before: null,
      after: { email: input.email, role: 'admin', grants: input.grants.split(',').filter(Boolean) },
    });
    return envelope(client);
  },

  async invitePlatformUser(input: { fullName: string; email: string; role: string }): Promise<ProviderEnvelope<{ temporaryPassword: string }>> {
    await wait(80);
    store.platformUsers.unshift({
      id: nextNumberId('pu_', store.platformUsers),
      name: input.fullName,
      email: input.email,
      role: input.role,
      status: 'active',
      mfaEnabled: false,
      lastLoginAt: '—',
      memberships: ['platform.clients.view'],
    });
    const temporaryPassword = `Lilac-${Math.random().toString(36).slice(2, 8)}!`;
    addAudit({
      action: 'platform.user.invited',
      entity: 'platform_user',
      clientId: null,
      clientName: null,
      moduleKey: null,
      platformOverride: false,
      before: null,
      after: { email: input.email, role: input.role, mfa_required: true },
    });
    return envelope({ temporaryPassword });
  },

  async setPlatformUserStatus(userId: string, status: 'active' | 'suspended'): Promise<ProviderEnvelope<PlatformSeed['platformUsers'][number]>> {
    await wait(50);
    const user = store.platformUsers.find((item) => item.id === userId);
    if (!user) throw new Error('Platform user not found.');
    user.status = status;
    addAudit({
      action: status === 'active' ? 'platform.user.reactivated' : 'platform.user.suspended',
      entity: 'platform_user',
      clientId: null,
      clientName: null,
      moduleKey: null,
      platformOverride: false,
      before: { status: status === 'active' ? 'suspended' : 'active' },
      after: { status },
    });
    return envelope(user);
  },

  async startAccessSession(input: {
    clientId: string;
    moduleKey: ModuleKey;
    mode: AccessMode;
    reason: string;
  }): Promise<ProviderEnvelope<PlatformSeed['accessSessions'][number]>> {
    await wait(60);
    const session = {
      id: nextNumberId('acc_', store.accessSessions),
      clientId: input.clientId,
      clientName: clientName(store, input.clientId),
      moduleKey: input.moduleKey,
      mode: input.mode,
      reason: input.reason,
      platformUserEmail: 'super.admin@lilac.example',
      startedAt: new Date().toISOString(),
      endedAt: null,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
    };
    store.accessSessions.unshift(session);
    addAudit({
      action: 'platform.access.enter',
      entity: 'access_session',
      clientId: input.clientId,
      clientName: session.clientName,
      moduleKey: input.moduleKey,
      platformOverride: true,
      before: null,
      after: { mode: input.mode, reason: input.reason },
    });
    return envelope(session);
  },

  async endAccessSession(sessionId: string): Promise<ProviderEnvelope<null>> {
    await wait(40);
    const session = store.accessSessions.find((item) => item.id === sessionId);
    if (session) {
      session.endedAt = new Date().toISOString();
      addAudit({
        action: 'platform.access.exit',
        entity: 'access_session',
        clientId: session.clientId,
        clientName: session.clientName,
        moduleKey: session.moduleKey,
        platformOverride: true,
        before: { mode: session.mode, reason: session.reason },
        after: { ended: true },
      });
    }
    return envelope(null);
  },

  downloadAuditCsv(): void {
    if (typeof document === 'undefined') return;
    const rows = [
      ['created_at', 'action', 'actor', 'client', 'module', 'request_id', 'override'],
      ...createPlatformModel(store).auditEvents.map((event) => [
        event.createdAt,
        event.action,
        event.actor,
        event.clientName ?? '',
        event.moduleKey ?? '',
        event.requestId,
        event.platformOverride ? 'yes' : 'no',
      ]),
    ];
    const csv = rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'platform-audit.csv';
    link.click();
    URL.revokeObjectURL(url);
  },
};

export async function getPlatformModel(): Promise<PlatformModel> {
  return (await platformProvider.getModel()).data;
}

export async function getPlatformClient(clientId: string): Promise<Client> {
  return (await platformProvider.getClient(clientId)).data;
}

export async function createClient(input: CreateClientInput): Promise<Client> {
  return (await platformProvider.createClient(input)).data;
}

export async function retryJob(jobId: string): Promise<ProvisioningJob> {
  return (await platformProvider.retryJob(jobId)).data;
}

export async function cancelJob(jobId: string): Promise<ProvisioningJob> {
  return (await platformProvider.cancelJob(jobId)).data;
}

export async function toggleModule(clientId: string, moduleKey: ModuleKey): Promise<Client> {
  return (await platformProvider.toggleModule(clientId, moduleKey)).data;
}

export async function setClientStatus(clientId: string, status: ClientStatus): Promise<Client> {
  return (await platformProvider.setClientStatus(clientId, status)).data;
}

export async function inviteAdmin(clientId: string, input: InviteInput): Promise<Client> {
  return (await platformProvider.inviteAdmin(clientId, input)).data;
}

export async function invitePlatformUser(input: { fullName: string; email: string; role: string }): Promise<{ temporaryPassword: string }> {
  return (await platformProvider.invitePlatformUser(input)).data;
}

export async function setPlatformUserStatus(userId: string, status: 'active' | 'suspended'): Promise<PlatformSeed['platformUsers'][number]> {
  return (await platformProvider.setPlatformUserStatus(userId, status)).data;
}

export async function startAccessSession(input: {
  clientId: string;
  moduleKey: ModuleKey;
  mode: AccessMode;
  reason: string;
}): Promise<PlatformSeed['accessSessions'][number]> {
  return (await platformProvider.startAccessSession(input)).data;
}

export async function endAccessSession(sessionId: string): Promise<void> {
  await platformProvider.endAccessSession(sessionId);
}

export async function getRetailModel() {
  return (await retailProvider.getModel()).data;
}

export async function queryRetailResource(resource: Parameters<typeof retailProvider.query>[0], query: Parameters<typeof retailProvider.query>[1] = {}) {
  return retailProvider.query(resource, query);
}

export async function exportRetailCsv(resource: Parameters<typeof retailProvider.export>[0], query: Parameters<typeof retailProvider.export>[1] = {}) {
  return retailProvider.export(resource, query);
}

export { retailProvider };
