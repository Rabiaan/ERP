import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { BASE, CHROME } from './f2-helpers.mjs';

export { BASE };

export const TEMP_SESSION_KEY = 'lilac-temp-session';

export const ROUTES = [
  {
    group: 'platform',
    realm: 'platform',
    items: [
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
    ],
  },
  {
    group: 'retail',
    realm: 'tenant',
    items: [
      ['retail-dashboard', '/w/retail/dashboard'],
      ['retail-invoice', '/w/retail/invoice'],
      ['retail-duplicate-bill', '/w/retail/duplicate-bill'],
      ['retail-refunds', '/w/retail/refunds'],
      ['retail-products', '/w/retail/products'],
      ['retail-stock', '/w/retail/stock'],
      ['retail-purchases', '/w/retail/purchases'],
      ['retail-expenses', '/w/retail/expenses'],
      ['retail-administration', '/w/retail/administration/users'],
    ],
  },
  {
    group: 'school',
    realm: 'tenant',
    items: [
      ['school-dashboard', '/w/school/dashboard'],
      ['school-students', '/w/school/students'],
      ['school-guardians', '/w/school/guardians'],
      ['school-classes', '/w/school/classes'],
      ['school-subjects', '/w/school/subjects'],
      ['school-exams', '/w/school/exams'],
      ['school-grades', '/w/school/grades'],
      ['school-fee-invoices', '/w/school/fee-invoices'],
      ['school-fee-payments', '/w/school/fee-payments'],
      ['school-staff', '/w/school/staff'],
      ['school-transport-routes', '/w/school/transport-routes'],
      ['school-admissions', '/w/school/admissions'],
      ['school-attendance', '/w/school/attendance'],
      ['school-timetable', '/w/school/timetable'],
      ['school-fee-generation', '/w/school/fee-generation'],
      ['school-student-profile', '/w/school/students/student-1'],
      ['school-administration', '/w/school/administration/users'],
    ],
  },
  {
    group: 'accounts',
    realm: 'tenant',
    items: [
      ['accounts-dashboard', '/w/accounts/dashboard'],
      ['accounts-chart-of-accounts', '/w/accounts/chart-of-accounts'],
      ['accounts-journals', '/w/accounts/journals'],
      ['accounts-ledgers', '/w/accounts/ledgers'],
      ['accounts-receivables', '/w/accounts/ar-open-items'],
      ['accounts-payables', '/w/accounts/ap-open-items'],
      ['accounts-bank-accounts', '/w/accounts/bank-accounts'],
      ['accounts-fiscal-periods', '/w/accounts/fiscal-periods'],
      ['accounts-admin-users', '/w/accounts/administration/users'],
      ['accounts-admin-roles', '/w/accounts/administration/roles'],
      ['accounts-admin-company', '/w/accounts/administration/company'],
      ['accounts-admin-branches', '/w/accounts/administration/branches'],
      ['accounts-admin-tax', '/w/accounts/administration/tax'],
      ['accounts-admin-audit', '/w/accounts/administration/audit'],
      ['accounts-admin-uploads', '/w/accounts/administration/uploads'],
    ],
  },
];

export function tempSession(overrides = {}) {
  return {
    email: 'superadmin@lilac.test',
    fullName: 'Temporary Super Admin',
    permissions: ['*'],
    modules: ['hr', 'retail', 'school', 'accounts'],
    activeModule: 'accounts',
    realm: 'tenant',
    ...overrides,
  };
}

export async function launchBrowser() {
  const { chromium } = await import('playwright');
  return chromium.launch({
    executablePath: CHROME,
    headless: true,
    args: [
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--disable-backgrounding-occluded-windows',
      '--disable-features=CalculateNativeWinOcclusion',
    ],
  });
}

export async function openContext(
  browser,
  { realm = 'tenant', theme = 'light', viewport = { width: 1440, height: 900 }, reducedMotion = 'reduce' } = {},
) {
  const context = await browser.newContext({ viewport, reducedMotion, colorScheme: theme });
  await context.addInitScript(
    ([sessionKey, session, themeKey, themeValue]) => {
      window.sessionStorage.setItem(sessionKey, JSON.stringify(session));
      window.localStorage.setItem(themeKey, themeValue);
    },
    [TEMP_SESSION_KEY, tempSession({ realm }), 'lilac_theme', theme],
  );
  const page = await context.newPage();
  return { context, page };
}

export async function visit(page, route) {
  await page.goto(`${BASE}${route}`, { waitUntil: 'networkidle' });
  await page.locator('main').first().waitFor();
}

export async function assertTheme(page, theme, label) {
  const expectedColor = theme === 'dark' ? 'rgb(247, 245, 255)' : 'rgb(14, 14, 18)';
  await page.waitForFunction(
    ({ expected, color }) => {
      const main = document.querySelector('main');
      return document.documentElement.dataset.theme === expected && main && getComputedStyle(main).color === color;
    },
    { expected: theme, color: expectedColor },
  );
  const actual = await page.evaluate(() => document.documentElement.dataset.theme);
  assert.equal(actual, theme, `${label}: expected ${theme} theme`);
}

export async function assertNoPageOverflow(page, label) {
  const layout = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  assert.ok(
    layout.scrollWidth <= layout.innerWidth + 1,
    `${label}: page overflows horizontally (${layout.scrollWidth} > ${layout.innerWidth})`,
  );
}

export async function installMetrics(page) {
  await page.addInitScript(() => {
    window.__f7Metrics = { cls: 0, longTasks: [] };
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (!entry.hadRecentInput) window.__f7Metrics.cls += entry.value;
      }
    }).observe({ type: 'layout-shift', buffered: true });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) window.__f7Metrics.longTasks.push(Number(entry.duration.toFixed(1)));
    }).observe({ type: 'longtask', buffered: true });
  });
}

export async function readMetrics(page) {
  return page.evaluate(() => window.__f7Metrics);
}

export function sourceFiles(directories) {
  const files = [];
  for (const directory of directories) {
    if (!fs.existsSync(directory)) continue;
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const fullPath = path.join(directory, entry.name);
      if (entry.isDirectory()) files.push(...sourceFiles([fullPath]));
      else if (/\.(ts|tsx)$/.test(entry.name)) files.push(fullPath);
    }
  }
  return files;
}

export function bundleFiles(directory = 'dist/assets') {
  if (!fs.existsSync(directory)) return [];
  return fs.readdirSync(directory).filter((name) => name.endsWith('.js')).map((name) => path.join(directory, name));
}
