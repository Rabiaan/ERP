import { mkdir } from 'node:fs/promises';
import { BASE, goTo } from './f2-helpers.mjs';
import { launchBrowser, openAccountsContext } from './f6-helpers.mjs';

const shots = [
  ['accounts-dashboard', '/w/accounts/dashboard'],
  ['accounts-chart-of-accounts', '/w/accounts/chart-of-accounts'],
  ['accounts-journals', '/w/accounts/journals'],
  ['accounts-ledgers', '/w/accounts/ledgers'],
  ['accounts-fiscal-close', '/w/accounts/fiscal-periods'],
  ['accounts-bank-reconciliation', '/w/accounts/bank-accounts'],
  ['accounts-receivables', '/w/accounts/ar-open-items'],
  ['accounts-payables', '/w/accounts/ap-open-items'],
  ['accounts-admin-users', '/w/accounts/administration/users'],
  ['accounts-admin-roles', '/w/accounts/administration/roles'],
  ['accounts-admin-company', '/w/accounts/administration/company'],
  ['accounts-admin-audit', '/w/accounts/administration/audit'],
  ['accounts-admin-uploads', '/w/accounts/administration/uploads'],
];

await mkdir('docs/ui', { recursive: true });
const browser = await launchBrowser();
const { page } = await openAccountsContext(browser);
let count = 0;

for (const [name, route] of shots) {
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: width === 1440 ? 900 : 844 });
    await goTo(page, route);
    await page.waitForTimeout(350);
    await page.screenshot({ path: `docs/ui/f6-${name}-${width}.png`, fullPage: true });
    count += 1;
  }
}

for (const width of [1440, 390]) {
  await page.setViewportSize({ width, height: width === 1440 ? 900 : 844 });
  await goTo(page, '/w/accounts/journals');
  await page.getByTestId('journal-new').click();
  await page.getByTestId('journal-editor').waitFor();
  await page.locator('#journal-account-0').selectOption('acc_5400');
  await page.locator('#journal-debit-0').fill('1000');
  await page.locator('#journal-account-1').selectOption('acc_1100');
  await page.locator('#journal-credit-1').fill('900');
  await page.waitForTimeout(350);
  await page.screenshot({ path: `docs/ui/f6-accounts-journal-editor-${width}.png`, fullPage: true });
  count += 1;
  await page.getByRole('button', { name: 'Close dialog' }).click();
}

console.log(JSON.stringify({ baseUrl: BASE, screenshots: count }, null, 2));
await browser.close();
