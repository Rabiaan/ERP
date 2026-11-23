import { mkdir } from 'node:fs/promises';
import { BASE, goTo } from './f2-helpers.mjs';
import { launchBrowser, openSchoolContext } from './f5-helpers.mjs';

const shots = [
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
];

await mkdir('docs/ui', { recursive: true });
const browser = await launchBrowser();
const { page } = await openSchoolContext(browser);
let count = 0;

for (const [name, route] of shots) {
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: width === 1440 ? 900 : 844 });
    await goTo(page, route);
    await page.waitForTimeout(350);
    await page.screenshot({ path: `docs/ui/f5-${name}-${width}.png`, fullPage: true });
    count += 1;
  }
}

for (const width of [1440, 390]) {
  await page.setViewportSize({ width, height: width === 1440 ? 900 : 844 });

  await goTo(page, '/w/school/students');
  await page.getByTestId('school-students-table').locator('tbody tr').first().click();
  await page.getByTestId('student-profile').waitFor();
  await page.waitForTimeout(350);
  await page.screenshot({ path: `docs/ui/f5-school-student-drawer-${width}.png`, fullPage: true });
  count += 1;
  await page.getByRole('button', { name: 'Close drawer' }).click();

  await goTo(page, '/w/school/fee-invoices');
  const payButton = page.locator('[data-testid^="record-payment-"]').first();
  if (await payButton.count()) {
    await payButton.click();
    await page.getByTestId('payment-panel').waitFor();
    await page.waitForTimeout(350);
    await page.screenshot({ path: `docs/ui/f5-school-payment-panel-${width}.png`, fullPage: true });
    count += 1;
  }

  await goTo(page, '/w/school/admissions');
  const moveButton = page.locator('[data-testid^="admission-move-"]').first();
  if (await moveButton.count()) {
    await moveButton.click();
    await page.getByRole('menuitem', { name: 'Move to Enrolled' }).click();
    await page.getByTestId('enroll-confirm').waitFor();
    await page.waitForTimeout(350);
    await page.screenshot({ path: `docs/ui/f5-school-enroll-confirm-${width}.png`, fullPage: true });
    count += 1;
    await page.getByTestId('enroll-cancel').click();
  }
}

console.log(JSON.stringify({ baseUrl: BASE, screenshots: count }, null, 2));
await browser.close();
