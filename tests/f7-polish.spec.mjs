import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { runAxe, watchErrors } from './f2-helpers.mjs';
import {
  BASE,
  ROUTES,
  assertNoPageOverflow,
  assertTheme,
  bundleFiles,
  installMetrics,
  launchBrowser,
  openContext,
  readMetrics,
  sourceFiles,
  visit,
} from './f7-helpers.mjs';

const evidence = {
  generatedAt: new Date().toISOString(),
  baseUrl: BASE,
  screens: [],
  responsive: [],
  metrics: [],
};
const errors = [];
let browser;

before(async () => {
  browser = await launchBrowser();
});

after(async () => {
  await mkdir('docs/reports', { recursive: true });
  await writeFile('docs/reports/f7-verification.json', `${JSON.stringify(evidence, null, 2)}\n`);
  assert.deepEqual(errors, [], 'F7 browser console/page errors');
  await browser?.close();
});

test(
  'every completed screen renders in light and dark at desktop and mobile widths and passes axe',
  { timeout: 900000 },
  async () => {
    for (const group of ROUTES) {
      for (const theme of ['light', 'dark']) {
        for (const viewport of [
          { width: 1440, height: 900 },
          { width: 390, height: 844 },
        ]) {
          const { context, page } = await openContext(browser, { realm: group.realm, theme, viewport });
          errors.push(...watchErrors(page));
          for (const [name, route] of group.items) {
            await visit(page, route);
            const label = `F7 ${group.group}/${name} ${theme} ${viewport.width}`;
            await assertTheme(page, theme, label);
            await assertNoPageOverflow(page, label);
            if (viewport.width === 1440) await runAxe(page, label);
            evidence.screens.push({
              group: group.group,
              name,
              route,
              theme,
              width: viewport.width,
              axe: viewport.width === 1440 ? 'passed' : 'not-run',
            });
          }
          await context.close();
        }
      }
    }
  },
);

test('responsive sweep keeps the page stable and exposes the mobile navigation drawer', { timeout: 300000 }, async () => {
  const sweep = [
    ['platform', '/platform'],
    ['retail', '/w/retail/products'],
    ['school', '/w/school/students'],
    ['accounts', '/w/accounts/journals'],
  ];
  for (const [realm, route] of sweep) {
    const { context, page } = await openContext(browser, { realm, viewport: { width: 1440, height: 900 } });
    errors.push(...watchErrors(page));
    for (const width of [1440, 1280, 1024, 768, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      await visit(page, route);
      await assertNoPageOverflow(page, `F7 sweep ${route} ${width}`);
      evidence.responsive.push({ route, width, pageOverflow: false });
    }
    await page.getByRole('button', { name: 'Open navigation' }).click();
    const drawer = page.getByRole('dialog', { name: 'Navigation' });
    await drawer.waitFor();
    await page.keyboard.press('Escape');
    await drawer.waitFor({ state: 'detached' });
    await context.close();
  }
});

test('keyboard focus, table semantics, and live status regions are available', { timeout: 180000 }, async () => {
  const { context, page } = await openContext(browser, { viewport: { width: 1440, height: 900 } });
  errors.push(...watchErrors(page));
  await visit(page, '/w/accounts/journals');
  await page.evaluate(() => {
    document.body.setAttribute('tabindex', '-1');
    document.body.focus();
  });
  await page.keyboard.press('Tab');
  const focused = await page.evaluate(() => document.activeElement?.textContent?.trim() ?? '');
  assert.match(focused, /Skip to main content/);
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.location.hash === '#main-content');

  const scrollRegion = page.getByRole('region', { name: 'Table scroll area' });
  await scrollRegion.focus();
  assert.equal(await scrollRegion.evaluate((element) => element === document.activeElement), true);

  await visit(page, '/w/school/fee-invoices');
  assert.ok((await page.locator('[role="status"]').count()) > 0, 'expected a live status region');
  await context.close();
});

test('motion stress and performance traces stay within the F7 thresholds', { timeout: 300000 }, async () => {
  const { context, page } = await openContext(browser, {
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'no-preference',
  });
  errors.push(...watchErrors(page));
  await installMetrics(page);
  await visit(page, '/w/accounts/dashboard');
  await visit(page, '/w/school/students');
  await page.evaluate(() => {
    window.__f7Metrics = { cls: 0, longTasks: [] };
  });

  for (let index = 0; index < 20; index += 1) {
    await page.getByTestId('school-students-table').locator('tbody tr').first().click();
    await page.getByTestId('student-profile').waitFor();
    await page.getByRole('button', { name: 'Close drawer' }).click();
    await page.getByTestId('student-profile').waitFor({ state: 'detached' });
  }

  for (const route of ['/w/accounts/journals', '/w/accounts/administration/users', '/w/school/admissions']) {
    await visit(page, route);
    await page.waitForTimeout(150);
  }

  const metrics = await readMetrics(page);
  evidence.metrics.push({ scenario: 'f7-motion-stress', ...metrics });
  assert.ok(metrics.cls < 0.1, `layout shift ${metrics.cls} exceeds 0.1`);
  await context.close();
});

test('source uses design tokens and built bundle excludes development artifacts', async () => {
  const tokenizedDirs = [
    'src/components/shell',
    'src/components/common',
    'src/components/school',
    'src/components/accounts',
    'src/components/admin',
    'src/components/platform',
    'src/components/retail',
    'src/components/ui',
    'src/pages/auth',
    'src/pages/platform',
    'src/pages/retail',
    'src/pages/school',
    'src/pages/accounts',
    'src/pages/admin',
  ];
  const hardcoded = [];
  for (const file of sourceFiles(tokenizedDirs)) {
    const content = await readFile(file, 'utf8');
    if (/#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b|rgba?\(/.test(content)) hardcoded.push(file);
  }
  assert.deepEqual(hardcoded, [], 'hardcoded colors remain in redesigned surfaces');

  const modelFiles = ['src/data/schoolModel.ts', 'src/data/accountsModel.ts'];
  const modelText = (await Promise.all(modelFiles.map((file) => readFile(file, 'utf8')))).join('\n');
  for (const placeholder of ['Acme Corp', 'Demo School', 'Test Ltd', 'Example University']) {
    assert.ok(!modelText.includes(placeholder), `placeholder entity name found: ${placeholder}`);
  }

  const assets = bundleFiles();
  assert.ok(assets.length > 0, 'production build is missing; run npm run build before test:f7');
  for (const file of assets) {
    const bundle = await readFile(file, 'utf8');
    for (const artifact of ['lilac-temp-session', 'superadmin@lilac.test', 'Role simulator', 'temp-superadmin-login']) {
      assert.ok(!bundle.includes(artifact), `${artifact} leaked into ${file}`);
    }
  }
});

test('unknown routes render the dedicated 404 page', async () => {
  const { context, page } = await openContext(browser);
  errors.push(...watchErrors(page));
  await page.goto(`${BASE}/this-route-does-not-exist`, { waitUntil: 'networkidle' });
  await page.getByTestId('not-found-page').waitFor();
  assert.match(await page.getByTestId('not-found-page').innerText(), /Page not found/);
  await context.close();
});
