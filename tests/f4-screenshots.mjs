import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { BASE, CHROME, goTo } from './f2-helpers.mjs';
import { openRetailSupport } from './f4-helpers.mjs';

const shots = [
  ['retail-dashboard', '/w/retail/dashboard'],
  ['retail-invoice-builder', '/w/retail/invoice'],
  ['retail-duplicate-bill', '/w/retail/duplicate-bill'],
  ['retail-refunds', '/w/retail/refunds'],
  ['retail-products', '/w/retail/products'],
  ['retail-stock', '/w/retail/stock'],
  ['retail-purchases', '/w/retail/purchases'],
  ['retail-expenses', '/w/retail/expenses'],
  ['retail-administration', '/w/retail/administration/users'],
];

await mkdir('docs/ui', { recursive: true });
const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();
await openRetailSupport(page);

for (const [name, route] of shots) {
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: width === 1440 ? 900 : 844 });
    await goTo(page, route);
    await page.waitForTimeout(350);
    await page.screenshot({ path: `docs/ui/f4-${name}-${width}.png`, fullPage: true });
  }
}

console.log(JSON.stringify({ baseUrl: BASE, screenshots: shots.length * 2 }, null, 2));
await browser.close();
