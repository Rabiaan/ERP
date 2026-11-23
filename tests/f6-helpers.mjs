import { CHROME } from './f2-helpers.mjs';

export const TEMP_SESSION_KEY = 'lilac-temp-session';

export function tempSession(overrides = {}) {
  return {
    email: 'superadmin@lilac.test',
    fullName: 'Temporary Super Admin',
    permissions: ['*'],
    modules: ['accounts'],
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
    args: ['--disable-background-timer-throttling', '--disable-renderer-backgrounding'],
  });
}

export async function openAccountsContext(browser, session = tempSession(), viewport = { width: 1440, height: 900 }) {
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
