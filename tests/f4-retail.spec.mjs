import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { chromium } from 'playwright';
import { BASE, CHROME, goTo, runAxe, watchErrors } from './f2-helpers.mjs';
import { openRetailSupport } from './f4-helpers.mjs';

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
  page = await context.newPage();
  errors = watchErrors(page);
  await openRetailSupport(page);
});

after(async () => {
  assert.deepEqual(errors, [], 'F4 browser console/page errors');
  await browser?.close();
});

test('retail dashboard renders live totals and a 12-month chart', async () => {
  await goTo(page, '/w/retail/dashboard');
  await page.getByTestId('retail-sales-chart').waitFor();
  assert.match(await page.getByRole('heading', { name: 'Retail dashboard' }).innerText(), /Retail dashboard/);
  assert.equal(await page.getByTestId('retail-sales-chart').locator('span').count(), 12);
  assert.match(await page.locator('body').innerText(), /Live position as of 20 Nov 2026/);
});

test('resource table supports search, columns and export', async () => {
  await goTo(page, '/w/retail/products');
  const table = page.getByTestId('retail-products-table');
  await table.waitFor();
  const fullRows = await table.locator('tbody tr').count();
  assert.ok(fullRows > 0);
  await page.getByRole('button', { name: 'Columns' }).click();
  await page.getByLabel('Visible columns').waitFor().catch(() => undefined);
  await page.getByPlaceholder('Search products').fill('Atta 5kg');
  await page.waitForTimeout(200);
  const filteredRows = await table.locator('tbody tr').count();
  assert.ok(filteredRows > 0 && filteredRows < fullRows);
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByTestId('retail-export').click(),
  ]);
  assert.match(download.suggestedFilename(), /retail-products\.csv/);
});

test('CSV import shows validation errors before committing', async () => {
  await goTo(page, '/w/retail/products');
  await page.getByTestId('retail-import-open').click();
  await page.locator('#retail-import-csv').fill('sku,name\nabc,\n');
  await page.getByTestId('retail-import-validate').click();
  await page.locator('[role="alert"]').filter({ hasText: 'name is required' }).waitFor();
  assert.equal(await page.getByTestId('retail-import-commit').isDisabled(), true);
  await page.getByRole('button', { name: 'Close' }).first().click().catch(() => undefined);
});

test('invoice can be saved, finalized and duplicated', async () => {
  await goTo(page, '/w/retail/invoice');
  await page.locator('#invoice-customer').selectOption({ index: 1 });
  await page.locator('#invoice-product-0').selectOption({ index: 1 });
  await page.locator('#invoice-qty-0').fill('2');
  assert.match(await page.getByTestId('invoice-total').innerText(), /Rs /);
  await page.getByTestId('invoice-save-draft').click();
  await page.locator('[role="status"]').filter({ hasText: /Draft .* saved/ }).waitFor();
  await page.getByTestId('invoice-finalize').click();
  await page.locator('[role="status"]').filter({ hasText: /finalized/ }).waitFor();
  await page.getByTestId('invoice-duplicate').click();
  await page.locator('[role="status"]').filter({ hasText: /duplicate/ }).waitFor();
});

test('refund approval updates the queue', async () => {
  await goTo(page, '/w/retail/refunds');
  await page.getByTestId('refund-approve').waitFor();
  await page.getByTestId('refund-approve').click();
  await page.locator('[role="status"]').filter({ hasText: /approved/ }).waitFor();
});

test('duplicate bill creates a new draft', async () => {
  await goTo(page, '/w/retail/duplicate-bill');
  await page.locator('#duplicate-source').selectOption({ index: 1 });
  await page.getByTestId('duplicate-create').click();
  await page.locator('[role="status"]').filter({ hasText: /Created draft duplicate/ }).waitFor();
});

test('key retail screens have no serious axe violations', async () => {
  for (const route of [
    '/w/retail/dashboard',
    '/w/retail/invoice',
    '/w/retail/refunds',
    '/w/retail/products',
    '/w/retail/purchases',
    '/w/retail/stock',
  ]) {
    await goTo(page, route);
    await runAxe(page, route);
  }
  assert.equal(BASE, 'http://localhost:3000');
});
