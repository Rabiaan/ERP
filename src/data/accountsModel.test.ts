import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import {
  ALL_ACCOUNTS_SCOPE,
  AccountsProviderError,
  accountsProvider,
  accountsScopeFromPermissions,
  buildDashboard,
  buildLedger,
  getRolePreview,
} from './accountsModel';
import type { AccountsScope } from './accountsModel';
import { TODAY_KEY } from './today';

const scope: AccountsScope = ALL_ACCOUNTS_SCOPE;

beforeEach(() => {
  accountsProvider.reset();
});

test('every generated journal is balanced and there are at least 60', () => {
  const model = accountsProvider.getModel().data;
  assert.ok(model.journals.length >= 60);
  for (const journal of model.journals) {
    const debit = journal.lines.reduce((sum, line) => sum + line.debit, 0);
    const credit = journal.lines.reduce((sum, line) => sum + line.credit, 0);
    assert.equal(debit, credit, `${journal.number} is unbalanced`);
    assert.ok(debit > 0, `${journal.number} has zero totals`);
  }
  const postedLineCount = model.journals
    .filter((journal) => journal.status === 'posted')
    .reduce((sum, journal) => sum + journal.lines.length, 0);
  assert.equal(model.ledger.length, postedLineCount);
  assert.ok(model.ledger.every((entry) => model.journals.find((journal) => journal.id === entry.journalId)?.status === 'posted'));
});

test('posting a balanced draft creates ledger rows and updates dashboard cash and P&L', () => {
  const beforeModel = accountsProvider.getModel().data;
  const beforeDash = accountsProvider.getDashboard(scope).data;
  const created = accountsProvider.createJournal({
    date: TODAY_KEY,
    branchId: 'br_isb',
    reference: 'TEST-SALE-1',
    memo: 'Test cash sale',
    lines: [
      { account_id: 'acc_1210', debit: 250000, credit: 0, memo: 'Bank receipt' },
      { account_id: 'acc_4100', debit: 0, credit: 250000, memo: 'Wholesale sales' },
    ],
  }, scope).data;
  assert.equal(created.status, 'draft');
  const posted = accountsProvider.postJournal(created.id, scope).data;
  assert.equal(posted.status, 'posted');
  const afterModel = accountsProvider.getModel().data;
  assert.equal(afterModel.ledger.length, beforeModel.ledger.length + 2);
  const afterDash = accountsProvider.getDashboard(scope).data;
  assert.equal(afterDash.cashPosition.total, beforeDash.cashPosition.total + 250000);
  const period = TODAY_KEY.slice(0, 7);
  const beforeMonth = beforeDash.pnlMonthly.find((month) => month.period === period);
  const afterMonth = afterDash.pnlMonthly.find((month) => month.period === period);
  assert.ok(beforeMonth);
  assert.ok(afterMonth);
  assert.equal(afterMonth.revenue, beforeMonth.revenue + 250000);
  assert.equal(afterMonth.net, beforeMonth.net + 250000);
  const bankEntry = afterModel.ledger.find((entry) => entry.journalId === created.id && entry.accountId === 'acc_1210');
  assert.ok(bankEntry);
  const priorBankBalance = beforeModel.ledger.filter((entry) => entry.accountId === 'acc_1210').at(-1)?.runningBalance ?? 0;
  assert.equal(bankEntry.runningBalance, priorBankBalance + 250000);
});

test('posting an unbalanced draft is rejected with the exact difference', () => {
  const created = accountsProvider.createJournal({
    date: TODAY_KEY,
    lines: [
      { account_id: 'acc_1210', debit: 100000, credit: 0, memo: 'Bank receipt' },
      { account_id: 'acc_4100', debit: 0, credit: 90000, memo: 'Sales' },
    ],
  }, scope).data;
  assert.throws(
    () => accountsProvider.postJournal(created.id, scope),
    (error: unknown) => {
      assert.ok(error instanceof AccountsProviderError);
      assert.equal(error.code, 'UNBALANCED');
      assert.ok(error.message.includes('Rs 10,000'), `message missing difference: ${error.message}`);
      assert.ok(typeof error.requestId === 'string' && error.requestId.length > 0);
      return true;
    },
  );
  const model = accountsProvider.getModel().data;
  assert.equal(model.journals.find((journal) => journal.id === created.id)?.status, 'draft');
  assert.equal(model.ledger.some((entry) => entry.journalId === created.id), false);
});

test('closing a period blocks posting with PERIOD_CLOSED', () => {
  const model = accountsProvider.getModel().data;
  const open = model.fiscalPeriods.find((period) => period.status === 'open');
  assert.ok(open);
  assert.equal(model.fiscalPeriods.filter((period) => period.status === 'closed').length, 12);
  assert.equal(model.fiscalPeriods.filter((period) => period.status === 'locked').length, 3);
  for (const journal of model.journals.filter((item) => item.status === 'draft' && item.period === open.period)) {
    accountsProvider.postJournal(journal.id, scope);
  }
  const blockingDraft = accountsProvider.createJournal({
    date: `${open.period}-15`,
    lines: [
      { account_id: 'acc_5500', debit: 5000, credit: 0, memo: 'Transport' },
      { account_id: 'acc_1100', debit: 0, credit: 5000, memo: 'Cash paid' },
    ],
  }, scope).data;
  assert.throws(
    () => accountsProvider.closePeriod(open.id, scope),
    (error: unknown) => {
      assert.ok(error instanceof AccountsProviderError);
      assert.equal(error.code, 'PERIOD_BLOCKED');
      assert.ok(error.message.includes('draft journal'));
      return true;
    },
  );
  accountsProvider.postJournal(blockingDraft.id, scope);
  const closed = accountsProvider.closePeriod(open.id, scope).data;
  assert.equal(closed.status, 'closed');
  assert.deepEqual(closed.blockers, []);
  const lateDraft = accountsProvider.createJournal({
    date: `${open.period}-20`,
    lines: [
      { account_id: 'acc_5400', debit: 2000, credit: 0, memo: 'Utilities' },
      { account_id: 'acc_1210', debit: 0, credit: 2000, memo: 'Bank paid' },
    ],
  }, scope).data;
  assert.throws(
    () => accountsProvider.postJournal(lateDraft.id, scope),
    (error: unknown) => {
      assert.ok(error instanceof AccountsProviderError);
      assert.equal(error.code, 'PERIOD_CLOSED');
      assert.ok(error.message.includes(open.period));
      return true;
    },
  );
  const locked = model.fiscalPeriods.find((period) => period.status === 'locked');
  assert.ok(locked);
  const futureDraft = accountsProvider.createJournal({
    date: `${locked.period}-10`,
    lines: [
      { account_id: 'acc_5400', debit: 2000, credit: 0, memo: 'Utilities' },
      { account_id: 'acc_1210', debit: 0, credit: 2000, memo: 'Bank paid' },
    ],
  }, scope).data;
  assert.throws(
    () => accountsProvider.postJournal(futureDraft.id, scope),
    (error: unknown) => {
      assert.ok(error instanceof AccountsProviderError);
      assert.equal(error.code, 'PERIOD_CLOSED');
      return true;
    },
  );
});

test('bank matching updates the unmatched count and unmatching restores it', () => {
  const before = accountsProvider.getModel().data;
  const unmatchedBefore = before.bankStatementLines.filter((line) => line.status === 'unmatched').length;
  assert.ok(unmatchedBefore > 0);
  const statementLine = before.bankStatementLines.find((line) =>
    line.status === 'unmatched'
    && before.bankLedgerLines.some((candidate) =>
      candidate.bankAccountId === line.bankAccountId
      && candidate.amount === line.amount
      && candidate.matchedStatementLineId === null),
  );
  assert.ok(statementLine);
  const ledgerLine = before.bankLedgerLines.find((candidate) =>
    candidate.bankAccountId === statementLine.bankAccountId
    && candidate.amount === statementLine.amount
    && candidate.matchedStatementLineId === null,
  );
  assert.ok(ledgerLine);
  accountsProvider.matchBankLine(statementLine.id, ledgerLine.id, scope);
  const after = accountsProvider.getModel().data;
  assert.equal(after.bankStatementLines.filter((line) => line.status === 'unmatched').length, unmatchedBefore - 1);
  assert.equal(after.bankStatementLines.find((line) => line.id === statementLine.id)?.matchedLedgerLineId, ledgerLine.id);
  assert.equal(after.bankLedgerLines.find((line) => line.id === ledgerLine.id)?.matchedStatementLineId, statementLine.id);
  assert.equal(after.ledger.length, before.ledger.length);
  accountsProvider.unmatchBankLine(statementLine.id, scope);
  const restored = accountsProvider.getModel().data;
  assert.equal(restored.bankStatementLines.filter((line) => line.status === 'unmatched').length, unmatchedBefore);
  assert.equal(restored.bankStatementLines.find((line) => line.id === statementLine.id)?.matchedLedgerLineId, null);
});

test('delegation prevents granting permissions the scope does not hold', () => {
  const limited = accountsScopeFromPermissions([
    'accounts.journals.view',
    'accounts.journals.create',
    'accounts.journals.post',
    'admin.roles.update',
  ]);
  const auditor = getRolePreview('Auditor');
  assert.throws(
    () => accountsProvider.updateRolePermissions(auditor.roleId, ['accounts.journals.view', 'admin.users.create'], limited),
    (error: unknown) => {
      assert.ok(error instanceof AccountsProviderError);
      assert.equal(error.code, 'PERMISSION_DELEGATION_DENIED');
      assert.ok(error.message.includes('admin.users.create'));
      return true;
    },
  );
  assert.deepEqual(getRolePreview('Auditor').permissions, auditor.permissions);
  accountsProvider.updateRolePermissions(auditor.roleId, ['accounts.journals.view'], limited);
  assert.deepEqual(getRolePreview('Auditor').permissions, ['accounts.journals.view']);
  accountsProvider.updateRolePermissions(auditor.roleId, ['admin.users.create'], ALL_ACCOUNTS_SCOPE);
  assert.deepEqual(getRolePreview('Auditor').permissions, ['admin.users.create']);
  assert.throws(
    () => accountsProvider.postJournal('jv_1', accountsScopeFromPermissions(['accounts.journals.view'])),
    (error: unknown) => {
      assert.ok(error instanceof AccountsProviderError);
      assert.equal(error.code, 'PERMISSION_DENIED');
      return true;
    },
  );
});

test('ledger is computed from posted lines with running balances and honours filters', () => {
  const model = accountsProvider.getModel().data;
  const arEntries = buildLedger(model, { accountId: 'acc_1300' }, scope);
  assert.ok(arEntries.length > 0);
  let running = 0;
  for (const entry of arEntries) {
    running += entry.debit - entry.credit;
    assert.equal(entry.runningBalance, running);
  }
  const period = model.fiscalPeriods.find((item) => item.status === 'open')?.period ?? '';
  const periodEntries = buildLedger(model, { period }, scope);
  assert.ok(periodEntries.every((entry) => entry.period === period));
  const searched = buildLedger(model, { q: 'payroll' }, scope);
  assert.ok(searched.length > 0);
  assert.ok(searched.every((entry) => `${entry.accountName} ${entry.memo} ${entry.reference} ${entry.journalNumber}`.toLowerCase().includes('payroll')));
  const branchScope = accountsScopeFromPermissions(['*', 'accounts.scope.branch.br_rwp']);
  const branchEntries = buildLedger(model, {}, branchScope);
  assert.ok(branchEntries.length > 0);
  assert.ok(branchEntries.every((entry) => entry.branchId === 'br_rwp'));
  const branchDash = buildDashboard(model, branchScope);
  const fullDash = buildDashboard(model, scope);
  assert.ok(branchDash.pnlMonthly.at(-1)?.revenue !== undefined);
  assert.ok(fullDash.receivables > 0);
  assert.ok(fullDash.payables > 0);
  assert.equal(fullDash.arAgeing.buckets.reduce((sum, bucket) => sum + bucket.amount, 0), fullDash.arAgeing.total);
  assert.equal(fullDash.apAgeing.buckets.reduce((sum, bucket) => sum + bucket.amount, 0), fullDash.apAgeing.total);
});

test('mutations write human-readable audit events and admin flows validate input', () => {
  const created = accountsProvider.createAdminUser({
    name: 'Test Clerk',
    email: 'test.clerk@meridian.test',
    roleId: 'role_clerk',
    branchId: 'br_rwp',
  }, scope).data;
  assert.equal(created.status, 'invited');
  accountsProvider.setAdminUserStatus(created.id, 'active', scope);
  accountsProvider.changeAdminUserRole(created.id, 'Accountant', scope);
  accountsProvider.createBranch({ name: 'Multan Depot', code: 'MUX', city: 'Multan' }, scope);
  accountsProvider.createTaxRate({ name: 'Super tax', ratePct: 10, type: 'advance_tax' }, scope);
  const badUpload = accountsProvider.addUpload({ fileName: 'virus.exe', type: 'application/x-msdownload', sizeBytes: 1000 }, scope).data;
  assert.equal(badUpload.validation, 'invalid');
  const bigUpload = accountsProvider.addUpload({ fileName: 'huge.pdf', type: 'application/pdf', sizeBytes: 9 * 1024 * 1024 }, scope).data;
  assert.equal(bigUpload.validation, 'invalid');
  const goodUpload = accountsProvider.addUpload({ fileName: 'statement.csv', type: 'text/csv', sizeBytes: 2048 }, scope).data;
  assert.equal(goodUpload.validation, 'valid');
  const events = accountsProvider.getModel().data.auditEvents;
  assert.ok(events.length >= 12);
  for (const event of events) {
    assert.ok(event.summary.length > 0);
    for (const value of Object.values(event.before ?? {})) {
      assert.equal(typeof value, 'string');
      assert.ok(!value.startsWith('{'), `raw JSON in audit before: ${value}`);
    }
    for (const value of Object.values(event.after ?? {})) {
      assert.equal(typeof value, 'string');
      assert.ok(!value.startsWith('{'), `raw JSON in audit after: ${value}`);
    }
  }
  assert.throws(
    () => accountsProvider.createTaxRate({ name: 'Bad rate', ratePct: 140 }, scope),
    (error: unknown) => {
      assert.ok(error instanceof AccountsProviderError);
      assert.equal(error.code, 'INVALID_RATE');
      return true;
    },
  );
});
