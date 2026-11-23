import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { BASE, goTo, runAxe, watchErrors } from './f2-helpers.mjs';
import { launchBrowser, openAccountsContext, tempSession } from './f6-helpers.mjs';

let browser;
let context;
let page;
let errors;

before(async () => {
  browser = await launchBrowser();
  ({ context, page } = await openAccountsContext(browser));
  errors = watchErrors(page);
});

after(async () => {
  assert.deepEqual(errors, [], 'F6 browser console/page errors');
  await browser?.close();
});

test('accounts dashboard renders cash hero and a 13-month chart', async () => {
  await goTo(page, '/w/accounts/dashboard');
  await page.getByTestId('accounts-cash-total').waitFor();
  assert.match(await page.getByTestId('accounts-cash-total').innerText(), /Rs /);
  assert.equal(await page.getByTestId('accounts-pnl-chart').locator('[data-bar]').count(), 26);
  assert.match(await page.getByRole('heading', { name: 'Accounts dashboard' }).innerText(), /Accounts dashboard/);
});

test('chart of accounts tree expands and collapses groups', async () => {
  await goTo(page, '/w/accounts/chart-of-accounts');
  await page.getByTestId('coa-tree').waitFor();
  const toggle = page.locator('[data-testid^="coa-toggle-"]').first();
  assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
  await toggle.click();
  assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
  await toggle.click();
  assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
});

test('unbalanced journal blocks posting, balanced journal posts and locks', async () => {
  await goTo(page, '/w/accounts/journals');
  await page.getByTestId('journal-new').click();
  await page.getByTestId('journal-editor').waitFor();
  await page.locator('#journal-account-0').selectOption('acc_5400');
  await page.locator('#journal-debit-0').fill('1000');
  await page.locator('#journal-account-1').selectOption('acc_1100');
  await page.locator('#journal-credit-1').fill('900');
  assert.match(await page.getByTestId('journal-difference').innerText(), /Out of balance by Rs 100/);
  assert.equal(await page.getByTestId('journal-post').isDisabled(), true);
  await page.locator('#journal-credit-1').fill('1000');
  await page.locator('#journal-reference').fill('F6-TEST-JV');
  assert.match(await page.getByTestId('journal-difference').innerText(), /Balanced/);
  assert.equal(await page.getByTestId('journal-post').isDisabled(), false);
  await page.getByTestId('journal-post').click();
  await page.getByTestId('journal-locked').waitFor();
  assert.match(await page.getByTestId('journal-locked').innerText(), /JV-\d{4}-\d{4}/);
  await page.getByRole('button', { name: 'Close dialog' }).click();
  await page.getByPlaceholder('Search journals').fill('F6-TEST-JV');
  await page.waitForTimeout(200);
  const rows = page.getByTestId('journals-table').locator('tbody tr');
  assert.equal(await rows.count(), 1);
  assert.match(await rows.first().innerText(), /F6-TEST-JV/);
});

test('general ledger drills into the source journal', async () => {
  await goTo(page, '/w/accounts/ledgers');
  const table = page.getByTestId('ledger-table');
  await table.waitFor();
  assert.ok((await table.locator('tbody tr').count()) > 0);
  await table.locator('tbody tr').first().click();
  await page.getByTestId('ledger-drill-lines').waitFor();
  await page.getByRole('button', { name: 'Close drawer' }).click();
});

test('bank reconciliation matches a statement line to its ledger twin', async () => {
  await goTo(page, '/w/accounts/bank-accounts');
  await page.getByTestId('recon-bank-select').waitFor();
  const before = Number((await page.getByTestId('recon-unmatched-count').innerText()).match(/\d+/)?.[0] ?? '0');
  assert.ok(before > 0);
  const statement = page.locator('[data-testid="recon-statement-line"][data-status="unmatched"]').first();
  const reference = await statement.getAttribute('data-reference');
  const amount = await statement.getAttribute('data-amount');
  await statement.click();
  const ledger = page.locator(
    `[data-testid="recon-ledger-line"][data-reference="${reference}"][data-amount="${amount}"][data-matched="false"]`,
  );
  assert.equal(await ledger.count(), 1);
  await ledger.click();
  assert.equal(await page.getByTestId('recon-match').isDisabled(), false);
  await page.getByTestId('recon-match').click();
  await page.waitForFunction(
    (expected) => {
      const node = document.querySelector('[data-testid="recon-unmatched-count"]');
      return node && Number(node.textContent.match(/\d+/)?.[0] ?? '-1') === expected;
    },
    before - 1,
  );
  assert.ok((await page.getByTestId('recon-connector').locator('path').count()) > 0);
});

test('fiscal close shows the checklist and blocks while drafts remain', async () => {
  await goTo(page, '/w/accounts/fiscal-periods');
  await page.getByTestId('fiscal-checklist').waitFor();
  assert.match(await page.getByTestId('fiscal-blockers').innerText(), /draft/i);
  assert.equal(await page.getByTestId('fiscal-close').isDisabled(), true);
  assert.ok((await page.getByTestId('fiscal-periods-table').locator('tbody tr').count()) > 0);
});

test('role matrix grants a permission and the preview reflects it', async () => {
  await goTo(page, '/w/accounts/administration/roles');
  await page.getByTestId('role-select').selectOption('role_accountant');
  const checkbox = page.getByTestId('perm-accounts.fiscal_periods.close');
  await checkbox.waitFor();
  assert.equal(await checkbox.isChecked(), false);
  await checkbox.check();
  await page.getByTestId('role-save').click();
  await page.getByTestId('role-preview').waitFor();
  assert.match(await page.getByTestId('role-preview').innerText(), /accounts\.fiscal_periods\.close/);
});

test('company profile shows workspace defaults and saves edits', async () => {
  await goTo(page, '/w/accounts/administration/company');
  await page.getByTestId('company-profile-form-name').waitFor();
  assert.equal(await page.getByTestId('company-profile-form-name').inputValue(), 'Meridian Traders');
  await page.getByTestId('company-profile-form-city').fill('Lahore');
  await page.getByTestId('company-profile-form').getByRole('button', { name: 'Save changes' }).click();
  await page.getByRole('status').filter({ hasText: 'Company profile saved' }).waitFor();
  assert.match(await page.getByTestId('company-profile-form-city').inputValue(), /Lahore/);
});

test('the last active administrator cannot be suspended', async () => {
  await goTo(page, '/w/accounts/administration/users');
  await page.getByTestId('user-status-usr_2').click();
  await page.getByTestId('user-status-usr_8').click();
  await page.getByTestId('user-status-usr_1').click();
  await page.getByTestId('last-admin-message').waitFor();
  assert.match(await page.getByTestId('last-admin-message').innerText(), /last active administrator/i);
  assert.equal(await page.getByTestId('user-status-usr_1').innerText(), 'Suspend');
});

test('uploads accept a CSV and reject an executable', async () => {
  await goTo(page, '/w/accounts/administration/uploads');
  await page.getByTestId('upload-file').setInputFiles({
    name: 'f6-statement.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('date,amount\n2026-11-01,100\n'),
  });
  await page.getByTestId('upload-submit').click();
  await page.getByTestId('upload-message').waitFor();
  assert.match(await page.getByTestId('upload-message').innerText(), /Accepted for processing/);
  await page.getByTestId('upload-file').setInputFiles({
    name: 'f6-tool.exe',
    mimeType: 'application/x-msdownload',
    buffer: Buffer.from('MZ'),
  });
  await page.getByTestId('upload-submit').click();
  await page.waitForFunction(() => {
    const node = document.querySelector('[data-testid="upload-message"]');
    return node && /not allowed/.test(node.textContent);
  });
  assert.match(await page.getByTestId('uploads-table').innerText(), /f6-tool\.exe/);
});

test('accounts module disabled state renders for clients without accounts', async () => {
  const variant = await openAccountsContext(browser, tempSession({ modules: ['hr'], activeModule: 'hr' }));
  const variantErrors = watchErrors(variant.page);
  await goTo(variant.page, '/w/accounts/dashboard');
  await variant.page.getByTestId('accounts-module-disabled').waitFor();
  assert.match(await variant.page.getByTestId('accounts-module-disabled').innerText(), /not enabled/i);
  errors.push(...variantErrors);
  await variant.context.close();
});

test('administration denies users without the section permission', async () => {
  const variant = await openAccountsContext(browser, tempSession({ permissions: ['accounts.dashboard.view'] }));
  const variantErrors = watchErrors(variant.page);
  await goTo(variant.page, '/w/accounts/administration/users');
  await variant.page.getByTestId('admin-forbidden').waitFor();
  assert.match(await variant.page.getByTestId('admin-forbidden').innerText(), /admin\.users\.view/);
  errors.push(...variantErrors);
  await variant.context.close();
});

test('key accounts screens have no serious axe violations', async () => {
  for (const route of [
    '/w/accounts/dashboard',
    '/w/accounts/chart-of-accounts',
    '/w/accounts/journals',
    '/w/accounts/ledgers',
    '/w/accounts/fiscal-periods',
    '/w/accounts/bank-accounts',
    '/w/accounts/ar-open-items',
    '/w/accounts/administration/users',
    '/w/accounts/administration/roles',
    '/w/accounts/administration/company',
    '/w/accounts/administration/audit',
    '/w/accounts/administration/uploads',
  ]) {
    await goTo(page, route);
    await runAxe(page, route);
  }
  assert.equal(BASE, 'http://localhost:3000');
});
