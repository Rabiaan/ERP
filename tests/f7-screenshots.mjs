import { mkdir } from 'node:fs/promises';
import { BASE, ROUTES, assertTheme, launchBrowser, openContext, visit } from './f7-helpers.mjs';

await mkdir('docs/ui', { recursive: true });
const browser = await launchBrowser();
let count = 0;

for (const group of ROUTES) {
  for (const theme of ['light', 'dark']) {
    for (const viewport of [
      { width: 1440, height: 900 },
      { width: 390, height: 844 },
    ]) {
      const { context, page } = await openContext(browser, { realm: group.realm, theme, viewport });
      for (const [name, route] of group.items) {
        await visit(page, route);
        await assertTheme(page, theme, `${name} ${theme}`);
        await page.waitForTimeout(250);
        await page.screenshot({
          path: `docs/ui/f7-${group.group}-${name}-${theme}-${viewport.width}.png`,
          fullPage: true,
        });
        count += 1;
      }
      if (group.group === 'school') {
        await visit(page, '/w/school/students');
        await page.getByTestId('school-students-table').locator('tbody tr').first().click();
        await page.getByTestId('student-profile').waitFor();
        await page.waitForTimeout(250);
        await page.screenshot({
          path: `docs/ui/f7-school-student-drawer-${theme}-${viewport.width}.png`,
          fullPage: true,
        });
        count += 1;
      }
      if (group.group === 'accounts') {
        await visit(page, '/w/accounts/journals');
        await page.getByTestId('journal-new').click();
        await page.getByTestId('journal-editor').waitFor();
        await page.waitForTimeout(250);
        await page.screenshot({
          path: `docs/ui/f7-accounts-journal-editor-${theme}-${viewport.width}.png`,
          fullPage: true,
        });
        count += 1;
      }
      await context.close();
    }
  }
}

console.log(JSON.stringify({ baseUrl: BASE, screenshots: count }, null, 2));
await browser.close();
