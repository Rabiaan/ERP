import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { BASE, CHROME, goTo, loginPlatform } from './f2-helpers.mjs';

const shots = [
  ['platform-overview', '/platform'],
  ['clients', '/platform/clients'],
  ['client-detail', '/platform/clients/cl_northwind'],
  ['client-new', '/platform/clients/new'],
  ['modules', '/platform/modules'],
  ['module-instances', '/platform/modules/instances'],
  ['provisioning', '/platform/provisioning'],
  ['plans', '/platform/plans'],
  ['access-log', '/platform/access-log'],
  ['audit', '/platform/audit'],
  ['health', '/platform/health'],
  ['platform-users', '/platform/platform-users'],
];

await mkdir('docs/ui', { recursive: true });
const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await context.addInitScript(() => sessionStorage.removeItem('lilac-platform-override'));
const page = await context.newPage();
await loginPlatform(page);
await page.waitForURL('**/platform', { timeout: 20000 });

for (const [name, route] of shots) {
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: width === 1440 ? 900 : 844 });
    await goTo(page, route);
    await page.waitForTimeout(350);
    await page.screenshot({ path: `docs/ui/f2-${name}-${width}.png`, fullPage: true });
  }
}

console.log(JSON.stringify({ baseUrl: BASE, screenshots: shots.length * 2 }, null, 2));
await browser.close();
