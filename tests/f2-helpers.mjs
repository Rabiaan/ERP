import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import crypto from 'node:crypto';

const require = createRequire(import.meta.url);
const axePath = require.resolve('axe-core/axe.min.js');

export const BASE = process.env.F2_BASE_URL ?? 'http://localhost:3000';
export const CHROME = process.env.CHROME_PATH ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

function required(name) {
  const value = process.env[name];
  assert.ok(value, `${name} is required for the F2 browser gate`);
  return value;
}

export function credentials() {
  return {
    email: required('F2_PLATFORM_EMAIL'),
    password: required('F2_PLATFORM_PASSWORD'),
    mfaSecret: required('F2_PLATFORM_MFA_SECRET'),
    newPassword: process.env.F2_PLATFORM_NEW_PASSWORD ?? process.env.F2_PLATFORM_PASSWORD,
  };
}

function base32Decode(text) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const clean = text.toUpperCase().replace(/=+$/, '').replace(/[^A-Z2-7]/g, '');
  let bits = '';
  for (const character of clean) bits += alphabet.indexOf(character).toString(2).padStart(5, '0');
  const bytes = [];
  for (let index = 0; index + 8 <= bits.length; index += 8) bytes.push(parseInt(bits.slice(index, index + 8), 2));
  return Buffer.from(bytes);
}

export function totp(secret) {
  const counter = Math.floor(Date.now() / 30000);
  const value = Buffer.alloc(8);
  value.writeBigUInt64BE(BigInt(counter));
  const digest = crypto.createHmac('sha1', base32Decode(secret)).update(value).digest();
  const offset = digest[digest.length - 1] & 0x0f;
  const number =
    ((digest[offset] & 0x7f) << 24) |
    ((digest[offset + 1] & 0xff) << 16) |
    ((digest[offset + 2] & 0xff) << 8) |
    (digest[offset + 3] & 0xff);
  return String(number % 1000000).padStart(6, '0');
}

async function waitForLoginStage(page) {
  await page.waitForFunction(
    () =>
      !window.location.pathname.startsWith('/login') ||
      Boolean(document.querySelector('#current-password')) ||
      Boolean(document.querySelector('#mfa-code')) ||
      Boolean(document.querySelector('#mfa-confirm')) ||
      Boolean(document.querySelector('[role="alert"]')),
    null,
    { timeout: 20000 },
  );
}

export async function loginPlatform(page) {
  const auth = credentials();
  await page.context().clearCookies();
  await page.goto(`${BASE}/login?realm=platform`, { waitUntil: 'domcontentloaded' });
  await page.locator('#login-email').waitFor();
  await page.locator('#login-email').fill(auth.email);
  await page.locator('#login-password').fill(auth.password);
  const realmButton = page.getByRole('button', { name: 'Platform Console' });
  if (await realmButton.count()) await realmButton.click();
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();

  for (let attempt = 0; attempt < 8; attempt += 1) {
    await waitForLoginStage(page);
    if (!page.url().includes('/login')) return;
    if (await page.locator('#current-password').count()) {
      await page.locator('#current-password').fill(auth.password);
      await page.locator('#new-password').fill(auth.newPassword);
      await page.locator('#new-password').press('Enter');
      await page.waitForTimeout(300);
      continue;
    }
    if (await page.locator('#mfa-confirm').count()) {
      const uri = (await page.locator('.break-all').first().innerText()).trim();
      const secret = new URL(uri).searchParams.get('secret') ?? auth.mfaSecret;
      await page.locator('#mfa-confirm').fill(totp(secret));
      await page.locator('#mfa-confirm').press('Enter');
      await page.waitForTimeout(300);
      continue;
    }
    if (await page.locator('#mfa-code').count()) {
      await page.locator('#mfa-code').fill(totp(auth.mfaSecret));
      await page.locator('#mfa-code').press('Enter');
      await page.waitForTimeout(300);
      continue;
    }
    const errors = await page.locator('[role="alert"]').allInnerTexts();
    throw new Error(`Platform login failed: ${errors.join(' | ') || 'unknown error'}`);
  }
  throw new Error('Platform login did not settle.');
}

export async function goTo(page, path) {
  await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle' });
  await page.locator('main').first().waitFor();
}

export function watchErrors(page) {
  const errors = [];
  page.on('console', (message) => {
    if (message.type() !== 'error') return;
    const source = message.location().url ?? '';
    const expected =
      /\/api\/auth\/(platform|tenant)\/me$/.test(source) ||
      source.endsWith('/api/platform/me') ||
      /\/api\/auth\/(platform|tenant)\/login$/.test(source) ||
      /status of (401|403)/.test(message.text());
    if (!expected) errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

export async function runAxe(page, label) {
  await page.addScriptTag({ path: axePath });
  const results = await page.evaluate(
    async () =>
      window.axe.run(document, {
        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
      }),
  );
  const serious = results.violations
    .filter((violation) => ['serious', 'critical'].includes(violation.impact))
    .map((violation) => `${violation.id}: ${violation.nodes.length} node(s)`);
  assert.deepEqual(serious, [], `${label}: serious axe violations`);
}
