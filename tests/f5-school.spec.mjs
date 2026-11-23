import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { goTo, runAxe, watchErrors } from './f2-helpers.mjs';
import { launchBrowser, moneyNumber, navigate, openSchoolContext, tempSession } from './f5-helpers.mjs';

let browser;
let context;
let page;
let errors;

before(async () => {
  browser = await launchBrowser();
  ({ context, page } = await openSchoolContext(browser));
  errors = watchErrors(page);
});

after(async () => {
  try {
    assert.deepEqual(errors, [], 'F5 browser console/page errors');
  } finally {
    await context?.close();
    await browser?.close();
  }
});

test('school dashboard renders enrolment hero, fee totals and snapshots', async () => {
  await goTo(page, '/w/school/dashboard');
  await page.getByTestId('school-enrolment').waitFor();
  assert.ok(moneyNumber(await page.getByTestId('school-enrolment').innerText()) > 0);
  assert.match(await page.getByTestId('school-collected').innerText(), /Rs /);
  assert.match(await page.getByTestId('school-outstanding').innerText(), /Rs /);
  assert.ok((await page.getByTestId('school-class-strength').locator('li').count()) > 0);
  await page.getByTestId('school-overdue-list').waitFor();
  await page.getByTestId('school-admissions-snapshot').waitFor();
  await runAxe(page, 'school dashboard');
});

test('fee generation issues invoices and raises dashboard outstanding', async () => {
  await goTo(page, '/w/school/dashboard');
  await page.getByTestId('school-outstanding').waitFor();
  const before = moneyNumber(await page.getByTestId('school-outstanding').innerText());

  await page.getByRole('link', { name: 'Generate fees' }).click();
  await page.getByTestId('feegen-class').waitFor();
  const classId = await page.locator('#feegen-class option:nth-child(2)').getAttribute('value');
  await page.getByTestId('feegen-class').selectOption(classId);
  await page.getByTestId('feegen-preview').waitFor();
  assert.equal(await page.getByTestId('feegen-run').isDisabled(), false);
  await page.getByTestId('feegen-run').click();
  await page.getByTestId('feegen-summary').waitFor();
  const created = moneyNumber(await page.getByTestId('feegen-created').innerText());
  assert.ok(created > 0, 'fee generation should create invoices');
  assert.ok(moneyNumber(await page.getByTestId('feegen-total').innerText()) > 0);

  await navigate(page, '/w/school/dashboard');
  await page.getByTestId('school-outstanding').waitFor();
  const after = moneyNumber(await page.getByTestId('school-outstanding').innerText());
  assert.ok(after > before, `outstanding should rise after generation (${before} -> ${after})`);
});

test('partial payment updates the invoice balance and prints a receipt', async () => {
  await goTo(page, '/w/school/fee-invoices');
  await page.getByTestId('school-fee-invoices-table').waitFor();

  let payButton = null;
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const candidate = page.locator('[data-testid^="record-payment-"]').first();
    if (await candidate.count()) {
      payButton = candidate;
      break;
    }
    const next = page.getByTestId('school-next');
    if (!(await next.count()) || await next.isDisabled()) break;
    await next.click();
    await page.waitForTimeout(150);
  }
  assert.ok(payButton, 'expected at least one invoice with an outstanding balance');

  const balance = Number(await payButton.getAttribute('data-balance'));
  assert.ok(balance > 1);
  await payButton.click();
  await page.getByTestId('payment-panel').waitFor();
  const invoiceNumber = (await page.getByTestId('payment-panel').locator('h2').innerText()).match(/FEE-\d+/)?.[0];
  assert.ok(invoiceNumber);

  const amount = Math.floor(balance / 2);
  await page.getByTestId('payment-amount').fill(String(amount));
  assert.equal(moneyNumber(await page.getByTestId('payment-new-balance').innerText()), balance - amount);
  await page.getByTestId('payment-reference').fill('F5-TEST-PAY');
  await page.getByTestId('payment-submit').click();
  await page.getByTestId('payment-receipt').waitFor();
  assert.equal(moneyNumber(await page.getByTestId('receipt-new-balance').innerText()), balance - amount);
  await page.getByTestId('payment-print').waitFor();
  await page.getByRole('button', { name: 'Done' }).click();
  await page.getByTestId('school-message').waitFor();

  await page.getByPlaceholder('Search fee invoices').fill(invoiceNumber);
  await page.waitForTimeout(200);
  const row = page.getByTestId('school-fee-invoices-table').locator('tbody tr').first();
  assert.match(await row.innerText(), new RegExp(invoiceNumber));
  assert.equal(moneyNumber(await row.locator('td:nth-child(6)').innerText()), balance - amount);
});

test('moving an applicant to Enrolled creates a student record', async () => {
  await goTo(page, '/w/school/admissions');
  await page.getByTestId('admissions-board').waitFor();
  const card = page.getByTestId('admissions-column-Applied').locator('[data-testid^="admission-card-"]').first();
  await card.waitFor();
  const cardId = (await card.getAttribute('data-testid')).replace('admission-card-', '');
  const applicantName = (await card.innerText()).split('\n')[0].trim();

  await page.getByTestId(`admission-move-${cardId}`).click();
  await page.getByRole('menuitem', { name: 'Move to Enrolled' }).click();
  await page.getByTestId('enroll-confirm').waitFor();
  await page.getByTestId('enroll-confirm').click();
  await page.getByTestId('enroll-success').waitFor();
  assert.match(await page.getByTestId('enroll-success').innerText(), new RegExp(applicantName));

  await navigate(page, '/w/school/students');
  await page.getByTestId('school-students-table').waitFor();
  await page.getByPlaceholder('Search students').fill(applicantName);
  await page.waitForTimeout(200);
  const rows = page.getByTestId('school-students-table').locator('tbody tr');
  assert.equal(await rows.count(), 1);
  assert.match(await rows.first().innerText(), new RegExp(applicantName));
});

test('student profile drawer grows from the row and links to the full profile', async () => {
  await goTo(page, '/w/school/students');
  await page.getByTestId('school-students-table').waitFor();
  await page.getByTestId('school-students-table').locator('tbody tr').first().click();
  await page.getByTestId('student-profile').waitFor();
  await page.getByTestId('profile-guardians').waitFor();
  await page.getByTestId('profile-fees').waitFor();
  await page.getByTestId('profile-attendance').waitFor();
  await page.getByTestId('profile-documents').waitFor();
  await page.getByTestId('profile-full-link').click();
  await page.getByTestId('student-profile').waitFor();
  await page.getByRole('heading', { name: 'Student profile' }).waitFor();
  await runAxe(page, 'student profile page');
});

test('attendance register saves and undo restores the previous marks', async () => {
  await goTo(page, '/w/school/attendance');
  const toggle = page.locator('[data-testid^="attendance-toggle-"]').first();
  await toggle.waitFor();
  const initial = await toggle.getAttribute('data-status');
  await toggle.click();
  const changed = await toggle.getAttribute('data-status');
  assert.notEqual(changed, initial);
  await page.getByTestId('attendance-save').click();
  await page.getByTestId('attendance-toast').waitFor();
  await page.getByTestId('attendance-undo').click();
  await page.getByTestId('attendance-toast').waitFor({ state: 'detached' });
  await page.waitForFunction(
    (expected) => document.querySelector('[data-testid^="attendance-toggle-"]')?.getAttribute('data-status') === expected,
    initial,
  );
  assert.equal(await toggle.getAttribute('data-status'), initial);
});

test('timetable grid renders periods for the selected class', async () => {
  await goTo(page, '/w/school/timetable');
  await page.getByTestId('timetable-grid').waitFor();
  assert.ok((await page.getByTestId('timetable-grid').locator('tbody tr').count()) > 0);
  await runAxe(page, 'timetable');
});

test('school screens show the module-disabled state when school is not enabled', async () => {
  const disabled = await openSchoolContext(browser, tempSession({ modules: ['hr'], activeModule: 'hr' }));
  try {
    await goTo(disabled.page, '/w/school/dashboard');
    await disabled.page.getByTestId('school-module-disabled').waitFor();
    assert.match(await disabled.page.getByTestId('school-module-disabled').innerText(), /School is not enabled/);
  } finally {
    await disabled.context.close();
  }
});

test('school screens deny access without the resource permission', async () => {
  const limited = await openSchoolContext(browser, tempSession({ permissions: ['school.dashboard.view'] }));
  try {
    await goTo(limited.page, '/w/school/students');
    await limited.page.getByText('Permission denied').first().waitFor();
    assert.match(await limited.page.getByText('Permission denied').first().innerText(), /Permission denied/);
  } finally {
    await limited.context.close();
  }
});
