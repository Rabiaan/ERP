import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import {
  RETAIL_TODAY,
  createRetailModel,
  queryRetailRows,
  resetRetailStore,
  retailProvider,
  validateRetailImport,
} from './retailModel';

beforeEach(() => {
  resetRetailStore();
});

test('retail dataset is deterministic and has a few hundred products', () => {
  const first = createRetailModel();
  const second = createRetailModel();
  assert.equal(first.products.length, 270);
  assert.equal(first.customers.length, 72);
  assert.equal(first.invoices.length, 152);
  assert.equal(first.purchases.length, 96);
  assert.deepEqual(first.dashboard, second.dashboard);
});

test('dashboard totals are derived from invoices and purchases', () => {
  const model = createRetailModel();
  const expectedToday = model.invoices
    .filter((invoice) => invoice.date === RETAIL_TODAY && invoice.status !== 'draft')
    .reduce((sum, invoice) => sum + invoice.total, 0);
  assert.equal(model.dashboard.todaySales, Math.round(expectedToday * 100) / 100);
  assert.equal(model.dashboard.salesVsPurchases.length, 12);
  assert.equal(model.dashboard.salesVsPurchases[0].month, 'Dec 25');
  assert.equal(model.dashboard.salesVsPurchases.at(-1)?.month, 'Nov 26');
  assert.ok(model.dashboard.lowStock.length > 0);
  assert.ok(model.dashboard.pendingApprovals.length > 0);
});

test('queries respect branch scope, search and pagination', () => {
  const model = createRetailModel();
  const lahore = queryRetailRows(model, 'products', { branch: 'Lahore', perPage: 5 });
  assert.equal(lahore.data.length, 5);
  assert.ok(lahore.data.every((row) => row.branch === 'Lahore'));
  assert.equal(lahore.meta?.total, 90);
  const searched = queryRetailRows(model, 'products', { q: 'Atta 5kg', branch: 'Lahore' });
  assert.ok(searched.data.length > 0);
  assert.ok(searched.data.every((row) => String(row.name).includes('Atta 5kg')));
});

test('finalizing an invoice creates a stock movement', async () => {
  const draft = createRetailModel().invoices.find((invoice) => invoice.status === 'draft');
  assert.ok(draft);
  const beforeModel = createRetailModel();
  const before = beforeModel.stockMovements.length;
  const finalized = await retailProvider.finalizeInvoice(draft.id);
  const afterModel = createRetailModel();
  assert.equal(finalized.status, 'finalized');
  assert.equal(afterModel.stockMovements.length, before + draft.lines.length);
  for (const line of draft.lines) {
    const beforeRow = beforeModel.stock.find((row) => row.productId === line.productId);
    const afterRow = afterModel.stock.find((row) => row.productId === line.productId);
    assert.equal(Number(afterRow?.onHand), Number(beforeRow?.onHand) - line.qty);
  }
});

test('duplicate invoice creates a new draft', async () => {
  const source = createRetailModel().invoices[0];
  const duplicate = await retailProvider.duplicateInvoice(source.id);
  assert.notEqual(duplicate.id, source.id);
  assert.notEqual(duplicate.number, source.number);
  assert.equal(duplicate.status, 'draft');
  assert.equal(createRetailModel().invoices.length, 153);
});

test('refund approval changes state for the derived customer balance', async () => {
  const pending = createRetailModel().refunds.find((refund) => refund.status === 'pending');
  assert.ok(pending);
  const before = createRetailModel().customers.find((customer) => customer.id === pending.customerId);
  const approved = await retailProvider.setRefundStatus(pending.id, 'approved');
  const after = createRetailModel().customers.find((customer) => customer.id === pending.customerId);
  assert.equal(approved.status, 'approved');
  assert.equal(Number(after?.balance), Math.round((Number(before?.balance) - pending.amount) * 100) / 100);
});

test('receiving a purchase increases stock by the received quantity', async () => {
  const purchase = createRetailModel().purchases.find((row) => row.status !== 'received');
  assert.ok(purchase);
  const beforeModel = createRetailModel();
  const quantities = Object.fromEntries(purchase.lines.map((line) => [line.productId, line.qty]));
  const received = await retailProvider.receivePurchase(purchase.id, quantities);
  const afterModel = createRetailModel();
  assert.equal(received.status, 'received');
  for (const line of purchase.lines) {
    const beforeRow = beforeModel.stock.find((row) => row.productId === line.productId);
    const afterRow = afterModel.stock.find((row) => row.productId === line.productId);
    assert.equal(Number(afterRow?.onHand), Number(beforeRow?.onHand) + line.qty - line.received);
  }
});

test('approving an expense changes its status', async () => {
  const pending = createRetailModel().expenses.find((row) => row.status === 'pending');
  assert.ok(pending);
  const approved = await retailProvider.setRowStatus('expenses', pending.id, 'approved');
  assert.equal(String(approved.status), 'approved');
  assert.equal(createRetailModel().expenses.find((row) => row.id === pending.id)?.status, 'approved');
});

test('saved filters can be created and removed', async () => {
  const before = createRetailModel().savedFilters.length;
  const saved = await retailProvider.saveFilter('products', 'Flour only', { q: 'Atta' });
  assert.equal(createRetailModel().savedFilters.length, before + 1);
  await retailProvider.deleteFilter(saved.id);
  assert.equal(createRetailModel().savedFilters.length, before);
});

test('CSV import validates required columns and rows', () => {
  const invalid = validateRetailImport('products', 'sku,name\nabc,\n', 'Lahore');
  assert.ok(invalid.errors.some((error) => error.includes('name is required')));
  const valid = validateRetailImport('products', 'sku,name,salePrice\nRTL-900,Test product,450\n', 'Lahore');
  assert.equal(valid.errors.length, 0);
  assert.equal(valid.rows.length, 1);
  assert.equal(valid.rows[0].branch, 'Lahore');
});
