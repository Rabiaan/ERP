import assert from 'node:assert/strict';
import test from 'node:test';
import { PLATFORM_SEED, createPlatformModel, monthLabel } from './platformModel';

const model = createPlatformModel(PLATFORM_SEED);

test('platform metrics are derived from the mock dataset', () => {
  assert.equal(model.metrics.totalClients, 3);
  assert.equal(model.metrics.activeClients, 3);
  assert.equal(model.metrics.activeModules, 4);
  assert.equal(model.metrics.activeUsers, 97);
  assert.equal(model.metrics.mrr, 490000);
  assert.equal(model.metrics.pendingJobs, 1);
  assert.equal(model.metrics.failedJobs, 1);
});

test('northwind has 47 people with hr and retail enabled', () => {
  const northwind = model.clients.find((client) => client.slug === 'northwind-studios');
  assert.equal(northwind?.users, 47);
  assert.deepEqual(northwind?.modules.map((module) => module.moduleKey), ['hr', 'retail']);
});

test('provisioning jobs never exceed five attempts', () => {
  assert.ok(model.jobs.every((job) => job.maxAttempts === 5));
  const failed = model.jobs.find((job) => job.status === 'failed');
  assert.equal(failed?.attempts, 4);
  assert.equal(failed?.steps.at(-1)?.status, 'failed');
});

test('usage history has twelve months and readable labels', () => {
  assert.equal(model.usageHistory.length, 12);
  assert.equal(model.usageHistory[0].label, 'Dec 25');
  assert.equal(model.usageHistory.at(-1)?.label, 'Nov 26');
  assert.equal(monthLabel('2026-11'), 'Nov 26');
});

test('plan summaries calculate clients and mrr by plan', () => {
  assert.deepEqual(
    model.plans.map((plan) => [plan.name, plan.clients, plan.mrr]),
    [['Starter', 1, 45000], ['Growth', 1, 125000], ['Scale', 1, 320000]],
  );
});
