import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { chromium } from 'playwright';
import { BASE, CHROME, goTo, loginPlatform, runAxe, watchErrors } from './f2-helpers.mjs';

let browser;
let context;
let page;
let errors;

before(async () => {
  browser = await chromium.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--disable-background-timer-throttling', '--disable-renderer-backgrounding'],
  });
  context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await context.addInitScript(() => sessionStorage.removeItem('lilac-platform-override'));
  page = await context.newPage();
  errors = watchErrors(page);
  await loginPlatform(page);
  await page.waitForURL('**/platform', { timeout: 20000 });
});

after(async () => {
  assert.deepEqual(errors, [], 'F2 browser console/page errors');
  await browser?.close();
});

test('creates a client end to end through the wizard', async () => {
  await goTo(page, '/platform/clients/new');
  await page.getByTestId('client-name').fill('F2 Browser Client');
  await page.getByTestId('client-city').fill('Faisalabad');
  await page.getByTestId('wizard-next').click();
  await page.getByTestId('plan-scale').click();
  await page.getByTestId('wizard-next').click();
  await page.getByTestId('module-hr').check();
  await page.getByTestId('wizard-next').click();
  await page.locator('#wizard-admin-name').fill('Ayesha Khan');
  await page.locator('#wizard-admin-email').fill('ayesha@f2client.test');
  await page.getByTestId('wizard-next').click();
  await page.getByTestId('wizard-step-review').waitFor();
  await page.getByTestId('create-client').click();
  await page.getByTestId('wizard-provisioning').waitFor();
  assert.ok((await page.getByTestId('provisioning-timeline').count()) > 0, 'provisioning timeline is rendered');
  await page.getByTestId('open-created-client').click();
  await page.waitForURL(/\/platform\/clients\/cl_/, { timeout: 20000 });
  await page.getByRole('heading', { name: 'F2 Browser Client', exact: true }).waitFor();
});

test('retries a failed provisioning job and advances its attempt count', async () => {
  await goTo(page, '/platform/provisioning');
  const retry = page.getByTestId('retry-job').first();
  await retry.waitFor();
  const jobId = await retry.getAttribute('data-job-id');
  assert.ok(jobId, 'failed job exposes an id');
  const before = await page.getByTestId(`job-attempts-${jobId}`).innerText();
  await retry.click();
  await page.waitForFunction(
    (id) => document.querySelector(`[data-testid="job-status-${id}"]`)?.textContent?.trim() === 'running',
    jobId,
    { timeout: 10000 },
  );
  const after = await page.getByTestId(`job-attempts-${jobId}`).innerText();
  assert.notEqual(after, before, 'attempt count advances after retry');
});

test('inspect mode blocks writes and exits back to the console', async () => {
  await goTo(page, '/platform/clients');
  await page.locator('tbody tr').filter({ hasText: 'Northwind Studios' }).click();
  await page.getByTestId('drawer-panel').waitFor();
  await page
    .getByTestId('drawer-panel')
    .getByRole('button')
    .filter({ hasText: /People|Human Resources|HR/ })
    .first()
    .click();
  await page.getByTestId('access-modal').waitFor();
  await page.getByTestId('start-inspect').click();
  await page.waitForURL('**/w/hr/dashboard', { timeout: 20000 });
  const banner = page.getByTestId('override-banner');
  await banner.waitFor();
  assert.equal(await banner.getAttribute('data-mode'), 'inspect');
  assert.match(await page.getByTestId('override-message').innerText(), /Inspecting Northwind Studios, read-only/);
  await page.getByTestId('write-action').dispatchEvent('click');
  await page.getByTestId('readonly-tooltip').waitFor();
  await page.getByTestId('override-exit').click();
  await page.waitForURL('**/platform', { timeout: 20000 });
});

test('support mode requires a typed reason and marks actions audited', async () => {
  await goTo(page, '/platform/clients/cl_northwind');
  await page.getByTestId('support-client').click();
  await page.getByTestId('access-modal').waitFor();
  const submit = page.getByTestId('start-support');
  assert.equal(await submit.isDisabled(), true, 'support submit is disabled without a reason');
  await page.getByTestId('support-reason').fill('Verify payroll export');
  assert.equal(await submit.isDisabled(), false, 'support submit unlocks after a reason');
  await submit.click();
  await page.waitForURL('**/w/hr/dashboard', { timeout: 20000 });
  const banner = page.getByTestId('override-banner');
  await banner.waitFor();
  assert.equal(await banner.getAttribute('data-mode'), 'support');
  assert.match(await page.getByTestId('override-message').innerText(), /Support mode · Northwind Studios/);
  assert.match(await page.locator('body').innerText(), /Reason: Verify payroll export/);
  assert.ok((await page.locator('.audited-mark').count()) > 0, 'audited marks are visible');
  await page.getByTestId('override-exit').click();
  await page.waitForURL('**/platform', { timeout: 20000 });
});

test('key platform screens have no serious axe violations', async () => {
  for (const route of ['/platform', '/platform/provisioning', '/platform/plans']) {
    await goTo(page, route);
    await runAxe(page, route);
  }
  assert.equal(BASE, 'http://localhost:3000');
});
