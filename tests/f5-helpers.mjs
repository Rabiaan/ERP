import { CHROME } from './f2-helpers.mjs';

export const TEMP_SESSION_KEY = 'lilac-temp-session';

export function tempSession(overrides = {}) {
  return {
    email: 'superadmin@lilac.test',
    fullName: 'Temporary Super Admin',
    permissions: ['*'],
    modules: ['school'],
    activeModule: 'school',
    realm: 'tenant',
    ...overrides,
  };
}

export async function launchBrowser() {
  const { chromium } = await import('playwright');
  return chromium.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--disable-background-timer-throttling', '--disable-renderer-backgrounding'],
  });
}

export async function openSchoolContext(browser, session = tempSession(), viewport = { width: 1440, height: 900 }) {
  const context = await browser.newContext({ viewport, reducedMotion: 'reduce' });
  await context.addInitScript(
    ([key, value]) => {
      window.sessionStorage.setItem(key, value);
    },
    [TEMP_SESSION_KEY, JSON.stringify(session)],
  );
  const page = await context.newPage();
  return { context, page };
}

export async function navigate(page, path) {
  await page.locator(`aside[aria-label="Primary navigation"] a[href="${path}"]`).first().click();
  await page.waitForURL(`**${path}`);
}

export function moneyNumber(text) {
  return Number(String(text).replace(/[^\d]/g, ''));
}
