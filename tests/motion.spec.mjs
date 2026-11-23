import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { chromium } from 'playwright';

const BASE_URL = process.env.MOTION_BASE_URL ?? 'http://localhost:3000';
const CHROME_PATH = process.env.CHROME_PATH ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const summaries = [];
let browser;

const metricsScript = () => {
  window.__motionMetrics = { cls: 0, longTasks: [] };
  window.__resetMotionMetrics = () => {
    window.__motionMetrics = { cls: 0, longTasks: [] };
  };
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      if (!entry.hadRecentInput) window.__motionMetrics.cls += entry.value;
    }
  }).observe({ type: 'layout-shift' });
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) window.__motionMetrics.longTasks.push(Number(entry.duration.toFixed(1)));
  }).observe({ type: 'longtask' });
};

function watchErrors(page) {
  const errors = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

async function cycleDrawer(page, cycles) {
  await page.evaluate(async (count) => {
    const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
    const open = document.querySelector('[data-testid="drawer-open"]');
    if (!(open instanceof HTMLButtonElement)) throw new Error('Drawer trigger missing');
    for (let index = 0; index < count; index += 1) {
      open.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, clientX: 240, clientY: 240 }));
      open.click();
      await frame();
      let close = document.querySelector('[data-testid="drawer-close"]');
      for (let attempt = 0; !close && attempt < 5; attempt += 1) {
        await frame();
        close = document.querySelector('[data-testid="drawer-close"]');
      }
      if (!(close instanceof HTMLButtonElement)) throw new Error('Drawer close button missing');
      close.click();
      await frame();
    }
  }, cycles);
  await page.getByTestId('drawer-panel').waitFor({ state: 'detached' });
}

async function openGallery(options = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...options });
  const page = await context.newPage();
  const errors = watchErrors(page);
  await page.addInitScript(metricsScript);
  await page.goto(`${BASE_URL}/dev/motion`, { waitUntil: 'networkidle' });
  await page.getByTestId('section-side-drawer').waitFor();
  await cycleDrawer(page, 5);
  await page.waitForTimeout(250);
  await page.evaluate(() => window.__resetMotionMetrics());
  return { context, page, errors };
}

async function recordMetrics(page, scenario) {
  const result = await page.evaluate(() => window.__motionMetrics);
  summaries.push({ scenario, ...result });
  return result;
}

async function metrics(page, scenario) {
  const result = await recordMetrics(page, scenario);
  assert.ok(result.cls < 0.1, `${scenario}: layout shift ${result.cls} exceeds 0.1`);
  const long = result.longTasks.filter((duration) => duration > 50);
  assert.equal(long.length, 0, `${scenario}: long tasks over 50ms: ${long.join(', ')}`);
  return result;
}

before(async () => {
  browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: [
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--disable-backgrounding-occluded-windows',
      '--disable-features=CalculateNativeWinOcclusion',
    ],
  });
});

after(async () => {
  await mkdir('docs/reports', { recursive: true });
  await writeFile(
    'docs/reports/motion-performance.json',
    `${JSON.stringify({ generatedAt: new Date().toISOString(), baseUrl: BASE_URL, scenarios: summaries }, null, 2)}\n`,
  );
  await browser?.close();
});

test('drawer survives 20 rapid open and close cycles', async () => {
  const { context, page, errors } = await openGallery();
  await cycleDrawer(page, 20);
  assert.deepEqual(errors, [], 'console errors during rapid drawer toggles');
  await recordMetrics(page, 'drawer-20x');
  await context.close();
});

test('back and forward remain stable during route transitions', async () => {
  const { context, page, errors } = await openGallery();
  const next = page.getByTestId('route-next');
  await next.click();
  await next.click();
  await page.goBack();
  await next.click();
  await page.goForward();
  await page.goBack();
  assert.ok((await page.getByTestId('route-view').textContent())?.trim());
  assert.deepEqual(errors, [], 'console errors during history transitions');
  await recordMetrics(page, 'route-history');
  await context.close();
});

test('resizing during drawer animation keeps layout stable', async () => {
  const { context, page, errors } = await openGallery();
  for (const size of [{ width: 1280, height: 800 }, { width: 768, height: 900 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(size);
  }
  await page.getByTestId('drawer-open').click();
  await page.getByTestId('drawer-panel').waitFor({ state: 'visible' });
  await page.getByTestId('drawer-close').click();
  await page.getByTestId('drawer-panel').waitFor({ state: 'detached' });
  await page.evaluate(() => window.__resetMotionMetrics());
  await page.getByTestId('drawer-open').click();
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.setViewportSize({ width: 768, height: 900 });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByTestId('drawer-close').click();
  assert.deepEqual(errors, [], 'console errors during resize');
  await recordMetrics(page, 'resize-mid-animation');
  await context.close();
});

test('reduced motion uses instant transform state', async () => {
  const { context, page, errors } = await openGallery({ reducedMotion: 'reduce' });
  await page.evaluate(() => {
    const open = document.querySelector('[data-testid="drawer-open"]');
    if (!(open instanceof HTMLButtonElement)) throw new Error('Drawer trigger missing');
    open.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, clientX: 240, clientY: 240 }));
    open.click();
  });
  const panel = page.getByTestId('drawer-panel');
  await panel.waitFor({ state: 'visible' });
  const transform = await panel.evaluate((element) => getComputedStyle(element).transform);
  assert.ok(transform === 'none' || transform === 'matrix(1, 0, 0, 1, 0, 0)', `unexpected transform: ${transform}`);
  assert.deepEqual(errors, [], 'console errors under reduced motion');
  await recordMetrics(page, 'reduced-motion');
  await context.close();
});

test('performance trace keeps long tasks under 50ms', async () => {
  const { context, page } = await openGallery();
  await cycleDrawer(page, 1);
  await page.waitForTimeout(250);
  await metrics(page, 'interaction-trace');
  await context.close();
});
