import { goTo, loginPlatform } from './f2-helpers.mjs';

export async function openRetailSupport(page) {
  await loginPlatform(page);
  await goTo(page, '/platform/clients/cl_northwind');
  await page.getByTestId('client-tab-modules').click();
  const retailRow = page.locator('tbody tr').filter({ hasText: 'Retail' }).first();
  await retailRow.getByRole('button', { name: 'Open' }).click();
  await page.getByTestId('access-modal').waitFor();
  await page.getByTestId('access-mode').selectOption('support');
  await page.getByTestId('support-reason').fill('Verify retail workspace');
  await page.getByTestId('start-support').click();
  await page.waitForURL('**/w/retail/dashboard', { timeout: 20000 });
  await page.getByTestId('retail-sales-chart').waitFor();
}
