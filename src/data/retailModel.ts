import type { ProviderEnvelope } from './provider';

export const RETAIL_TODAY = '2026-11-20';
export const RETAIL_BRANCHES = ['Lahore', 'Karachi', 'Islamabad'] as const;
export type RetailBranch = (typeof RETAIL_BRANCHES)[number];

export type RetailResource =
  | 'products'
  | 'customers'
  | 'vendors'
  | 'stock'
  | 'stock-movements'
  | 'invoices'
  | 'sales'
  | 'refunds'
  | 'purchases'
  | 'purchase-returns'
  | 'expenses'
  | 'banks'
  | 'bank-transactions'
  | 'salesmen';

export type RetailRow = { id: string; branch: RetailBranch; [key: string]: unknown };

export interface RetailQuery {
  q?: string;
  sort?: string;
  dir?: 'asc' | 'desc';
  page?: number;
  perPage?: number;
  filters?: Record<string, string>;
  branch?: RetailBranch | null;
}

export interface RetailLine {
  productId: string;
  product: string;
  sku: string;
  qty: number;
  rate: number;
  taxPct: number;
  amount: number;
}

export interface RetailInvoice extends RetailRow {
  number: string;
  customerId: string;
  customer: string;
  date: string;
  status: 'draft' | 'finalized' | 'paid' | 'void';
  lines: RetailLine[];
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  salesman: string;
}

export interface RetailRefund extends RetailRow {
  number: string;
  invoiceId: string;
  customerId: string;
  customer: string;
  date: string;
  status: 'pending' | 'approved' | 'rejected';
  reason: string;
  lines: RetailLine[];
  amount: number;
}

export interface RetailPurchase extends RetailRow {
  number: string;
  vendorId: string;
  vendor: string;
  date: string;
  status: 'ordered' | 'partial' | 'received';
  lines: Array<RetailLine & { received: number }>;
  total: number;
  paid: boolean;
}

export interface RetailDashboard {
  todaySales: number;
  todayInvoices: number;
  salesVsPurchases: Array<{ month: string; sales: number; purchases: number }>;
  topProducts: Array<{ product: string; units: number; revenue: number }>;
  lowStock: Array<{ id: string; product: string; onHand: number; reorderLevel: number; branch: RetailBranch }>;
  receivables: number;
  payables: number;
  recentInvoices: RetailInvoice[];
  pendingApprovals: Array<{
    id: string;
    type: 'refund' | 'expense' | 'purchase-return';
    label: string;
    detail: string;
    amount: number;
    branch: RetailBranch;
    href: string;
  }>;
}

export interface RetailModel {
  products: RetailRow[];
  customers: RetailRow[];
  vendors: RetailRow[];
  stock: RetailRow[];
  stockMovements: RetailRow[];
  invoices: RetailInvoice[];
  sales: RetailRow[];
  refunds: RetailRefund[];
  purchases: RetailPurchase[];
  purchaseReturns: RetailRow[];
  expenses: RetailRow[];
  banks: RetailRow[];
  bankTransactions: RetailRow[];
  salesmen: RetailRow[];
  savedFilters: Array<{ id: string; resource: RetailResource; name: string; query: RetailQuery }>;
  dashboard: RetailDashboard;
}

interface RetailSeed {
  products: RetailRow[];
  customers: RetailRow[];
  vendors: RetailRow[];
  salesmen: RetailRow[];
  banks: RetailRow[];
  invoices: RetailInvoice[];
  purchases: RetailPurchase[];
  refunds: RetailRefund[];
  purchaseReturns: RetailRow[];
  expenses: RetailRow[];
  openingStock: RetailRow[];
  savedFilters: RetailModel['savedFilters'];
}

function rng(seed: number): () => number {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

function pick<T>(items: readonly T[], random: () => number): T {
  return items[Math.floor(random() * items.length)] ?? items[0];
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

function dateFor(monthOffset: number, day: number): string {
  const start = new Date(Date.UTC(2025, 11 + monthOffset, 1));
  const last = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 0)).getUTCDate();
  const safeDay = Math.min(day, last);
  return new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), safeDay)).toISOString().slice(0, 10);
}

function monthLabel(monthOffset: number): string {
  return dateFor(monthOffset, 1).slice(0, 7);
}

const BASE_PRODUCT_NAMES = [
  'Atta 5kg', 'Basmati Rice 5kg', 'Daal Chana 1kg', 'Daal Masoor 1kg', 'Cooking Oil 1L',
  'Ghee 1kg', 'Sugar 5kg', 'Salt 800g', 'Black Tea 400g', 'Green Tea 100g',
  'Milk Powder 400g', 'Biscuit Family Pack', 'Chips Natural', 'Noodles Pack', 'Cereal 500g',
  'Shampoo 200ml', 'Soap Bar 4 pack', 'Toothpaste 140g', 'Body Wash 250ml', 'Face Wash 150ml',
  'Detergent 1kg', 'Dish Wash 500ml', 'Tissue Box 200 sheets', 'Foil Roll 10m', 'Cling Film 30m',
  'Notebook A4', 'Pen Pack 10', 'Marker Pack 5', 'Printer Paper 500', 'Stapler Medium',
  'LED Bulb 9W', 'Extension Lead 5m', 'USB Charger 20W', 'Ear Buds Basic', 'Power Bank 10000mAh',
  'Cotton Tee', 'Cotton Trouser', 'Socks Pack 3', 'Towel Medium', 'Blanket Single',
  'Paracetamol 20 tablets', 'Vitamin C 30 tablets', 'ORS Pack 10', 'Bandage Roll', 'Hand Sanitizer 100ml',
];

const PRODUCT_NAMES = BASE_PRODUCT_NAMES.flatMap((name) => [name, `${name} — value pack`]);

const CATEGORIES = ['Grocery', 'Beverages', 'Personal care', 'Home', 'Electronics', 'Apparel', 'Stationery', 'Pharmacy'];
const UNITS = ['pack', 'kg', 'litre', 'piece', 'box'];
const CUSTOMER_NAMES = [
  'Ayesha Khan', 'Bilal Ahmed', 'Fatima Siddiqui', 'Hassan Raza', 'Mehwish Iqbal', 'Usman Ali',
  'Sana Malik', 'Omar Farooq', 'Zainab Shah', 'Faisal Nawaz', 'Nadia Hussain', 'Rehan Qureshi',
  'Amina Yousaf', 'Kashif Iqbal', 'Hina Aziz', 'Saeed Anwar', 'Rabia Noor', 'Imran Bashir',
  'Shamila Akbar', 'Dawood Khan', 'Kiran Tariq', 'Asim Mahmood', 'Nusrat Parveen', 'Tariq Mehmood',
];
const VENDOR_NAMES = [
  'Lahore Supply House', 'Ravi Traders', 'Karachi Wholesale Co', 'Crescent Distributors',
  'Punjab Foods', 'Meta Mart Supply', 'Gulf Impex', 'Noor Enterprises', 'Swift Cartons',
  'Al-Madina Stores', 'Indus Valley Goods', 'Saffron Logistics',
];
const SALESMAN_NAMES = ['Ali Raza', 'Sara Iqbal', 'Omar Bilal', 'Nida Khan', 'Hamza Tariq', 'Aisha Rao', 'Bilal Shah', 'Naila Farooq'];
const BANK_NAMES = ['HBL', 'Meezan Bank', 'Bank Alfalah', 'MCB Bank'];
const REASONS = ['Wrong item delivered', 'Quality issue', 'Customer returned within 7 days', 'Price correction', 'Damaged packaging'];

function buildSeed(): RetailSeed {
  const random = rng(20261120);
  const products: RetailRow[] = PRODUCT_NAMES.flatMap((name, nameIndex) =>
    RETAIL_BRANCHES.map((branch, branchIndex) => {
      const variant = nameIndex % 3;
      const cost = round(45 + random() * 980 + variant * 12);
      return {
        id: `prd_${String(nameIndex * 3 + branchIndex + 1).padStart(4, '0')}`,
        sku: `RTL-${String(nameIndex + 1).padStart(3, '0')}-${branchIndex + 1}`,
        name: `${name}${variant === 2 ? ' — family size' : ''}`,
        category: CATEGORIES[nameIndex % CATEGORIES.length] ?? 'Grocery',
        unit: UNITS[nameIndex % UNITS.length] ?? 'pack',
        costPrice: cost,
        salePrice: round(cost * (1.18 + random() * 0.22)),
        taxPct: [0, 5, 8.5, 17][nameIndex % 4] ?? 0,
        reorderLevel: 8 + Math.floor(random() * 18),
        branch,
        isActive: true,
      } satisfies RetailRow;
    }),
  );

  const openingStock: RetailRow[] = products.map((product, index) => ({
    id: `mov_open_${product.id}`,
    productId: product.id,
    product: String(product.name),
    sku: String(product.sku),
    type: 'opening',
    date: '2025-12-01',
    qty: 18 + Math.floor(random() * 95) + (index % 7) * 4,
    balance: 0,
    reference: 'Opening stock',
    branch: product.branch,
  }));

  const customers: RetailRow[] = CUSTOMER_NAMES.flatMap((name, index) =>
    RETAIL_BRANCHES.map((branch, branchIndex) => ({
      id: `cus_${String(index * 3 + branchIndex + 1).padStart(3, '0')}`,
      name: branchIndex === 0 ? name : `${name} ${branch.slice(0, 3)}`,
      phone: `03${String(10 + ((index * 7 + branchIndex) % 90)).padStart(2, '0')}-${String(10000000 + index * 9187 + branchIndex * 311).slice(0, 8)}`,
      city: branch,
      creditLimit: 25000 + (index % 6) * 15000,
      customerType: index % 4 === 0 ? 'Wholesale' : 'Retail',
      branch,
      isActive: true,
    })),
  );

  const vendors: RetailRow[] = VENDOR_NAMES.flatMap((name, index) =>
    RETAIL_BRANCHES.map((branch, branchIndex) => ({
      id: `ven_${String(index * 3 + branchIndex + 1).padStart(3, '0')}`,
      name: branchIndex === 0 ? name : `${name} ${branch}`,
      contact: ['Farooq Ali', 'Naveed Shah', 'Ayesha Khan', 'Zeeshan Malik'][index % 4] ?? 'Accounts desk',
      phone: `042-${String(31000000 + index * 7373 + branchIndex * 211).slice(0, 8)}`,
      paymentTerms: index % 3 === 0 ? '15 days' : index % 3 === 1 ? '30 days' : '45 days',
      branch,
      isActive: true,
    })),
  );

  const salesmen: RetailRow[] = SALESMAN_NAMES.flatMap((name, index) =>
    RETAIL_BRANCHES.map((branch, branchIndex) => ({
      id: `sal_${String(index * 3 + branchIndex + 1).padStart(3, '0')}`,
      name,
      phone: `0300-${String(4000000 + index * 13457 + branchIndex * 71).slice(0, 7)}`,
      territory: branch,
      target: 350000 + index * 42500,
      branch,
      isActive: true,
    })),
  );

  const banks: RetailRow[] = BANK_NAMES.flatMap((name, index) =>
    RETAIL_BRANCHES.map((branch, branchIndex) => ({
      id: `bnk_${String(index * 3 + branchIndex + 1).padStart(3, '0')}`,
      name: `${name} — ${branch}`,
      accountNumber: `PK${String(36 + index).slice(0, 2)}${String(1000000000000000 + index * 111111111 + branchIndex * 22222).slice(0, 20)}`,
      iban: `PK36 ${name.slice(0, 2).toUpperCase()} ${String(1000000000000000 + index * 999999).slice(0, 16)}`,
      openingBalance: 120000 + index * 95000,
      branch,
      isActive: true,
    })),
  );

  const invoiceLinesFor = (branch: RetailBranch, date: string, index: number): RetailLine[] => {
    const branchProducts = products.filter((product) => product.branch === branch);
    const count = 1 + (index % 4);
    return Array.from({ length: count }, (_, lineIndex) => {
      const product = branchProducts[(index * 5 + lineIndex * 7) % branchProducts.length] ?? branchProducts[0];
      const qty = 1 + Math.floor(random() * 6);
      const rate = Number(product?.salePrice ?? 100);
      const taxPct = Number(product?.taxPct ?? 0);
      const amount = round(qty * rate * (1 + taxPct / 100));
      return {
        productId: String(product?.id ?? ''),
        product: String(product?.name ?? 'Product'),
        sku: String(product?.sku ?? ''),
        qty,
        rate,
        taxPct,
        amount,
      };
    });
  };

  const invoices: RetailInvoice[] = [];
  let invoiceCounter = 1;
  for (let month = 0; month < 12; month += 1) {
    const count = month === 11 ? 20 : 12;
    for (let index = 0; index < count; index += 1) {
      const branch = RETAIL_BRANCHES[(invoiceCounter + month) % 3] ?? 'Lahore';
      const branchCustomers = customers.filter((customer) => customer.branch === branch);
      const customer = branchCustomers[invoiceCounter % branchCustomers.length] ?? branchCustomers[0];
      const branchSalesmen = salesmen.filter((salesman) => salesman.branch === branch);
      const date = dateFor(month, month === 11 ? index + 1 : 2 + index * 2);
      const lines = invoiceLinesFor(branch, date, invoiceCounter);
      const subtotal = round(lines.reduce((sum, line) => sum + line.qty * line.rate, 0));
      const discount = round(subtotal * ((invoiceCounter % 4) * 0.0125));
      const tax = round(lines.reduce((sum, line) => sum + line.amount - line.qty * line.rate, 0));
      const total = round(subtotal - discount + tax);
      const status: RetailInvoice['status'] = month === 11 && index >= 17 ? 'draft' : invoiceCounter % 7 === 0 ? 'paid' : 'finalized';
      invoices.push({
        id: `inv_${String(invoiceCounter).padStart(4, '0')}`,
        number: `INV-${2026}-${String(invoiceCounter).padStart(4, '0')}`,
        customerId: String(customer?.id ?? ''),
        customer: String(customer?.name ?? 'Walk-in customer'),
        date,
        status,
        lines,
        subtotal,
        discount,
        tax,
        total,
        salesman: String(branchSalesmen[invoiceCounter % branchSalesmen.length]?.name ?? 'Ali Raza'),
        branch,
      });
      invoiceCounter += 1;
    }
  }

  const purchases: RetailPurchase[] = [];
  let purchaseCounter = 1;
  for (let month = 0; month < 12; month += 1) {
    for (let index = 0; index < 8; index += 1) {
      const branch = RETAIL_BRANCHES[(purchaseCounter + month + 1) % 3] ?? 'Lahore';
      const branchVendors = vendors.filter((vendor) => vendor.branch === branch);
      const vendor = branchVendors[purchaseCounter % branchVendors.length] ?? branchVendors[0];
      const branchProducts = products.filter((product) => product.branch === branch);
      const lines = Array.from({ length: 1 + (index % 3) }, (_, lineIndex) => {
        const product = branchProducts[(purchaseCounter * 3 + lineIndex * 11) % branchProducts.length] ?? branchProducts[0];
        const qty = 8 + Math.floor(random() * 22);
        const rate = round(Number(product?.costPrice ?? 100) * 0.92);
        return {
          productId: String(product?.id ?? ''),
          product: String(product?.name ?? 'Product'),
          sku: String(product?.sku ?? ''),
          qty,
          rate,
          taxPct: 0,
          received: purchaseCounter % 11 === 0 ? Math.floor(qty / 2) : 0,
          amount: round(qty * rate),
        };
      });
      const total = round(lines.reduce((sum, line) => sum + line.amount, 0));
      purchases.push({
        id: `pur_${String(purchaseCounter).padStart(4, '0')}`,
        number: `PUR-${2026}-${String(purchaseCounter).padStart(4, '0')}`,
        vendorId: String(vendor?.id ?? ''),
        vendor: String(vendor?.name ?? 'Vendor'),
        date: dateFor(month, 3 + index * 3),
        status: purchaseCounter % 11 === 0 ? 'partial' : 'received',
        lines,
        total,
        paid: purchaseCounter % 4 === 0,
        branch,
      });
      purchaseCounter += 1;
    }
  }

  const refunds: RetailRefund[] = Array.from({ length: 12 }, (_, index) => {
    const invoice = invoices[invoices.length - 1 - index] ?? invoices[0];
    const line = invoice?.lines[0];
    const branch = invoice?.branch ?? 'Lahore';
    const amount = line ? round(line.amount) : 1000;
    return {
      id: `ref_${String(index + 1).padStart(4, '0')}`,
      number: `REF-${2026}-${String(index + 1).padStart(4, '0')}`,
      invoiceId: String(invoice?.id ?? ''),
      customerId: String(invoice?.customerId ?? ''),
      customer: String(invoice?.customer ?? 'Customer'),
      date: dateFor(11, 6 + (index % 14)),
      status: index < 5 ? 'pending' : index < 8 ? 'approved' : 'rejected',
      reason: REASONS[index % REASONS.length] ?? 'Customer return',
      lines: line ? [{ ...line, qty: 1, amount }] : [],
      amount,
      branch,
    };
  });

  const purchaseReturns: RetailRow[] = Array.from({ length: 9 }, (_, index) => {
    const purchase = purchases[purchases.length - 1 - index] ?? purchases[0];
    return {
      id: `pret_${String(index + 1).padStart(3, '0')}`,
      number: `PRT-${2026}-${String(index + 1).padStart(4, '0')}`,
      purchaseId: String(purchase?.id ?? ''),
      vendor: String(purchase?.vendor ?? 'Vendor'),
      date: dateFor(11, 4 + index * 2),
      qty: 1 + (index % 4),
      amount: round(1800 + index * 640),
      status: index < 4 ? 'pending' : index < 7 ? 'approved' : 'rejected',
      reason: 'Damaged on receipt',
      branch: purchase?.branch ?? 'Lahore',
    };
  });

  const expenses: RetailRow[] = Array.from({ length: 14 }, (_, index) => ({
    id: `exp_${String(index + 1).padStart(3, '0')}`,
    number: `EXP-${2026}-${String(index + 1).padStart(4, '0')}`,
    category: ['Utilities', 'Transport', 'Rent', 'Supplies', 'Marketing'][index % 5] ?? 'Supplies',
    vendor: [VENDOR_NAMES[index % VENDOR_NAMES.length] ?? 'Supplier'][0],
    date: dateFor(11, 2 + index),
    amount: round(3200 + index * 1875),
    status: index < 6 ? 'pending' : index < 10 ? 'approved' : 'rejected',
    paymentMethod: index % 2 === 0 ? 'Bank transfer' : 'Cash',
    branch: RETAIL_BRANCHES[index % 3] ?? 'Lahore',
  }));

  return {
    products,
    customers,
    vendors,
    salesmen,
    banks,
    invoices,
    purchases,
    refunds,
    purchaseReturns,
    expenses,
    openingStock,
    savedFilters: [],
  };
}

let seed: RetailSeed = buildSeed();

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function wait(ms = 30): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function envelope<T>(data: T, total?: number): ProviderEnvelope<T> {
  return {
    data,
    meta: total === undefined ? undefined : { page: 1, per_page: 100, total },
  };
}

function movementQty(seedData: RetailSeed, productId: string): number {
  let total = 0;
  seedData.openingStock.filter((movement) => movement.productId === productId).forEach((movement) => { total += Number(movement.qty); });
  seedData.invoices
    .filter((invoice) => invoice.status === 'finalized' || invoice.status === 'paid')
    .flatMap((invoice) => invoice.lines)
    .filter((line) => line.productId === productId)
    .forEach((line) => { total -= line.qty; });
  seedData.purchases
    .filter((purchase) => purchase.status === 'received' || purchase.status === 'partial')
    .flatMap((purchase) => purchase.lines)
    .filter((line) => line.productId === productId)
    .forEach((line) => { total += line.received || line.qty; });
  seedData.refunds
    .filter((refund) => refund.status === 'approved')
    .flatMap((refund) => refund.lines)
    .filter((line) => line.productId === productId)
    .forEach((line) => { total += line.qty; });
  seedData.purchaseReturns
    .filter((item) => item.status === 'approved')
    .forEach((item) => {
      const purchase = seedData.purchases.find((row) => row.id === item.purchaseId);
      const line = purchase?.lines.find((row) => row.productId === productId);
      if (line) total -= Number(item.qty);
    });
  return round(total);
}

function customerBalance(seedData: RetailSeed, customerId: string): number {
  const invoiced = seedData.invoices
    .filter((invoice) => invoice.customerId === customerId && invoice.status !== 'draft' && invoice.status !== 'void')
    .reduce((sum, invoice) => sum + invoice.total, 0);
  const paid = seedData.invoices
    .filter((invoice) => invoice.customerId === customerId && invoice.status === 'paid')
    .reduce((sum, invoice) => sum + invoice.total, 0);
  const refunded = seedData.refunds
    .filter((refund) => refund.customerId === customerId && refund.status === 'approved')
    .reduce((sum, refund) => sum + refund.amount, 0);
  return round(invoiced - paid - refunded);
}

function vendorPayable(seedData: RetailSeed, vendorId: string): number {
  const purchased = seedData.purchases
    .filter((purchase) => purchase.vendorId === vendorId && purchase.status !== 'ordered')
    .reduce((sum, purchase) => sum + purchase.total, 0);
  const paid = seedData.purchases
    .filter((purchase) => purchase.vendorId === vendorId && purchase.paid)
    .reduce((sum, purchase) => sum + purchase.total, 0);
  return round(purchased - paid);
}

function buildDashboard(model: Omit<RetailModel, 'dashboard'>): RetailDashboard {
  const todayInvoices = model.invoices.filter((invoice) => invoice.date === RETAIL_TODAY && invoice.status !== 'draft');
  const months = Array.from({ length: 12 }, (_, index) => monthLabel(index));
  const salesVsPurchases = months.map((month) => ({
    month: new Date(`${month}-01T00:00:00Z`).toLocaleString('en-GB', { month: 'short', year: '2-digit', timeZone: 'UTC' }),
    sales: round(model.invoices.filter((invoice) => invoice.date.startsWith(month) && invoice.status !== 'draft').reduce((sum, invoice) => sum + invoice.total, 0)),
    purchases: round(model.purchases.filter((purchase) => purchase.date.startsWith(month) && purchase.status !== 'ordered').reduce((sum, purchase) => sum + purchase.total, 0)),
  }));
  const productRevenue = new Map<string, { product: string; units: number; revenue: number }>();
  model.invoices
    .filter((invoice) => invoice.status !== 'draft')
    .flatMap((invoice) => invoice.lines)
    .forEach((line) => {
      const entry = productRevenue.get(line.productId) ?? { product: line.product, units: 0, revenue: 0 };
      entry.units += line.qty;
      entry.revenue = round(entry.revenue + line.amount);
      productRevenue.set(line.productId, entry);
    });
  const pendingApprovals: RetailDashboard['pendingApprovals'] = [
    ...model.refunds.filter((refund) => refund.status === 'pending').map((refund) => ({
      id: refund.id,
      type: 'refund' as const,
      label: `Refund ${refund.number}`,
      detail: `${refund.customer} · ${refund.reason}`,
      amount: refund.amount,
      branch: refund.branch,
      href: '/w/retail/refunds',
    })),
    ...model.expenses.filter((expense) => expense.status === 'pending').map((expense) => ({
      id: String(expense.id),
      type: 'expense' as const,
      label: `Expense ${String(expense.number)}`,
      detail: `${String(expense.category)} · ${String(expense.vendor)}`,
      amount: Number(expense.amount),
      branch: expense.branch,
      href: '/w/retail/expenses',
    })),
    ...model.purchaseReturns.filter((item) => item.status === 'pending').map((item) => ({
      id: String(item.id),
      type: 'purchase-return' as const,
      label: `Return ${String(item.number)}`,
      detail: `${String(item.vendor)} · ${String(item.reason)}`,
      amount: Number(item.amount),
      branch: item.branch,
      href: '/w/retail/purchase-returns',
    })),
  ];
  return {
    todaySales: round(todayInvoices.reduce((sum, invoice) => sum + invoice.total, 0)),
    todayInvoices: todayInvoices.length,
    salesVsPurchases,
    topProducts: Array.from(productRevenue.values()).sort((a, b) => b.revenue - a.revenue).slice(0, 6),
    lowStock: model.stock
      .filter((row) => Number(row.onHand) <= Number(row.reorderLevel))
      .sort((a, b) => Number(a.onHand) - Number(b.onHand))
      .slice(0, 8)
      .map((row) => ({
        id: String(row.id),
        product: String(row.product),
        onHand: Number(row.onHand),
        reorderLevel: Number(row.reorderLevel),
        branch: row.branch,
      })),
    receivables: round(model.customers.reduce((sum, customer) => sum + Math.max(0, Number(customer.balance)), 0)),
    payables: round(model.vendors.reduce((sum, vendor) => sum + Math.max(0, Number(vendor.payable)), 0)),
    recentInvoices: [...model.invoices].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)).slice(0, 6),
    pendingApprovals,
  };
}

export function createRetailModel(): RetailModel {
  const products: RetailRow[] = seed.products.map((product) => {
    const onHand = movementQty(seed, String(product.id));
    return { ...product, onHand, stockValue: round(onHand * Number(product.costPrice)) };
  });
  const customers = seed.customers.map((customer) => ({ ...customer, balance: customerBalance(seed, String(customer.id)) }));
  const vendors = seed.vendors.map((vendor) => ({ ...vendor, payable: vendorPayable(seed, String(vendor.id)) }));
  const stock = products.map((product) => ({
    ...product,
    product: product.name,
    movementType: 'current',
  }));
  const saleRows: RetailRow[] = seed.invoices
    .filter((invoice) => invoice.status !== 'draft')
    .flatMap((invoice) =>
      invoice.lines.map((line, index) => ({
        id: `${invoice.id}_line_${index}`,
        invoice: invoice.number,
        customer: invoice.customer,
        date: invoice.date,
        product: line.product,
        sku: line.sku,
        qty: line.qty,
        rate: line.rate,
        amount: line.amount,
        salesman: invoice.salesman,
        branch: invoice.branch,
      })),
    );
  const bankTransactions: RetailRow[] = seed.banks.flatMap((bank, bankIndex) =>
    Array.from({ length: 6 }, (_, index) => ({
      id: `btx_${bank.id}_${index}`,
      bank: bank.name,
      date: dateFor(11, 2 + index * 3),
      description: index % 2 === 0 ? 'Customer receipt' : 'Supplier payment',
      debit: index % 2 === 0 ? 0 : 12000 + bankIndex * 3200 + index * 810,
      credit: index % 2 === 0 ? 18000 + bankIndex * 4400 + index * 970 : 0,
      method: index % 3 === 0 ? 'Transfer' : 'Cash',
      branch: bank.branch,
    })),
  );
  const stockMovements: RetailRow[] = [
    ...seed.openingStock,
    ...seed.invoices.flatMap((invoice) =>
      invoice.status === 'draft' ? [] : invoice.lines.map((line, index) => ({
        id: `mov_inv_${invoice.id}_${index}`,
        productId: line.productId,
        product: line.product,
        sku: line.sku,
        type: 'sale',
        date: invoice.date,
        qty: -line.qty,
        balance: 0,
        reference: invoice.number,
        branch: invoice.branch,
      })),
    ),
    ...seed.purchases.flatMap((purchase) =>
      purchase.lines.map((line, index) => ({
        id: `mov_pur_${purchase.id}_${index}`,
        productId: line.productId,
        product: line.product,
        sku: line.sku,
        type: 'purchase',
        date: purchase.date,
        qty: line.received || (purchase.status === 'received' ? line.qty : 0),
        balance: 0,
        reference: purchase.number,
        branch: purchase.branch,
      })),
    ),
    ...seed.refunds
      .filter((refund) => refund.status === 'approved')
      .flatMap((refund) => refund.lines.map((line, index) => ({
        id: `mov_ref_${refund.id}_${index}`,
        productId: line.productId,
        product: line.product,
        sku: line.sku,
        type: 'refund',
        date: refund.date,
        qty: line.qty,
        balance: 0,
        reference: refund.number,
        branch: refund.branch,
      }))),
  ];
  const model: Omit<RetailModel, 'dashboard'> = {
    products,
    customers,
    vendors,
    stock,
    stockMovements,
    invoices: seed.invoices,
    sales: saleRows,
    refunds: seed.refunds,
    purchases: seed.purchases,
    purchaseReturns: seed.purchaseReturns,
    expenses: seed.expenses,
    banks: seed.banks,
    bankTransactions,
    salesmen: seed.salesmen,
    savedFilters: seed.savedFilters,
  };
  return { ...model, dashboard: buildDashboard(model) };
}

const RESOURCE_KEYS: Record<RetailResource, keyof RetailModel> = {
  products: 'products',
  customers: 'customers',
  vendors: 'vendors',
  stock: 'stock',
  'stock-movements': 'stockMovements',
  invoices: 'invoices',
  sales: 'sales',
  refunds: 'refunds',
  purchases: 'purchases',
  'purchase-returns': 'purchaseReturns',
  expenses: 'expenses',
  banks: 'banks',
  'bank-transactions': 'bankTransactions',
  salesmen: 'salesmen',
};

const SEED_KEYS: Record<RetailResource, keyof RetailSeed> = {
  products: 'products',
  customers: 'customers',
  vendors: 'vendors',
  stock: 'openingStock',
  'stock-movements': 'openingStock',
  invoices: 'invoices',
  sales: 'invoices',
  refunds: 'refunds',
  purchases: 'purchases',
  'purchase-returns': 'purchaseReturns',
  expenses: 'expenses',
  banks: 'banks',
  'bank-transactions': 'openingStock',
  salesmen: 'salesmen',
};

function rowsFor(model: RetailModel, resource: RetailResource): RetailRow[] {
  return model[RESOURCE_KEYS[resource]] as RetailRow[];
}

function seedRows(resource: RetailResource): RetailRow[] {
  return seed[SEED_KEYS[resource]] as unknown as RetailRow[];
}

function replaceSeedRows(resource: RetailResource, rows: RetailRow[]): void {
  seed[SEED_KEYS[resource]] = rows as never;
}

function compareValues(a: unknown, b: unknown): number {
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return String(a ?? '').localeCompare(String(b ?? ''), undefined, { numeric: true, sensitivity: 'base' });
}

export function queryRetailRows(model: RetailModel, resource: RetailResource, query: RetailQuery = {}): ProviderEnvelope<RetailRow[]> {
  let rows = [...rowsFor(model, resource)];
  if (query.branch) rows = rows.filter((row) => row.branch === query.branch);
  const search = query.q?.trim().toLowerCase();
  if (search) {
    rows = rows.filter((row) => Object.values(row).some((value) =>
      typeof value !== 'object' && String(value ?? '').toLowerCase().includes(search),
    ));
  }
  Object.entries(query.filters ?? {}).forEach(([key, value]) => {
    if (!value) return;
    rows = rows.filter((row) => {
      const actual = row[key];
      if (Array.isArray(actual)) return actual.some((item) => String((item as { product?: unknown })?.product ?? item).toLowerCase().includes(value.toLowerCase()));
      return String(actual ?? '').toLowerCase().includes(value.toLowerCase());
    });
  });
  const sort = query.sort ?? 'date';
  const dir = query.dir ?? 'desc';
  rows.sort((a, b) => {
    const result = compareValues(a[sort] ?? a.id, b[sort] ?? b.id);
    return dir === 'asc' ? result : -result;
  });
  const page = Math.max(1, query.page ?? 1);
  const perPage = Math.max(5, Math.min(100, query.perPage ?? 25));
  const total = rows.length;
  const start = (page - 1) * perPage;
  return {
    data: rows.slice(start, start + perPage),
    meta: { page, per_page: perPage, total },
  };
}

function csvEscape(value: unknown): string {
  return `"${String(value ?? '').replace(/"/g, '""')}"`;
}

export function retailCsv(model: RetailModel, resource: RetailResource, query: RetailQuery = {}): string {
  const rows = queryRetailRows(model, resource, { ...query, page: 1, perPage: 100 }).data;
  const keys = Array.from(new Set(rows.flatMap((row) => Object.keys(row)).filter((key) => key !== 'lines'))).slice(0, 20);
  return [keys.map(csvEscape).join(','), ...rows.map((row) => keys.map((key) => csvEscape(row[key])).join(','))].join('\n');
}

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let value = '';
  let quoted = false;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    const next = text[index + 1];
    if (char === '"' && quoted && next === '"') {
      value += '"';
      index += 1;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === ',' && !quoted) {
      row.push(value.trim());
      value = '';
    } else if ((char === '\n' || char === '\r') && !quoted) {
      if (char === '\r' && next === '\n') index += 1;
      row.push(value.trim());
      if (row.some(Boolean)) rows.push(row);
      row = [];
      value = '';
    } else {
      value += char;
    }
  }
  row.push(value.trim());
  if (row.some(Boolean)) rows.push(row);
  return rows;
}

export interface CsvValidation {
  rows: RetailRow[];
  errors: string[];
}

export function validateRetailImport(resource: RetailResource, text: string, branch: RetailBranch): CsvValidation {
  const parsed = parseCsv(text);
  if (parsed.length < 2) return { rows: [], errors: ['Add a header row and at least one data row.'] };
  const headers = parsed[0] ?? [];
  const errors: string[] = [];
  const required = resource === 'products' ? ['name', 'sku'] : ['name'];
  required.forEach((field) => {
    if (!headers.includes(field)) errors.push(`Missing required column: ${field}`);
  });
  const rows: RetailRow[] = [];
  parsed.slice(1).forEach((cells, index) => {
    const record: RetailRow = {
      id: `${resource}_import_${index + 1}_${Date.now()}`,
      branch,
    };
    headers.forEach((header, headerIndex) => {
      record[header] = cells[headerIndex] ?? '';
    });
    required.forEach((field) => {
      if (!String(record[field] ?? '').trim()) errors.push(`Row ${index + 2}: ${field} is required.`);
    });
    if (resource === 'products' && record.salePrice !== undefined && Number(record.salePrice) <= 0) {
      errors.push(`Row ${index + 2}: salePrice must be greater than zero.`);
    }
    rows.push(record);
  });
  return { rows, errors };
}

function nextId(prefix: string, rows: Array<{ id: string }>): string {
  const highest = rows.reduce((max, row) => {
    const parsed = Number(String(row.id).replace(/\D/g, ''));
    return Number.isFinite(parsed) ? Math.max(max, parsed) : max;
  }, 0);
  return `${prefix}${String(highest + 1).padStart(prefix === 'inv_' ? 4 : 3, '0')}`;
}

function lineFromProduct(product: RetailRow, qty: number): RetailLine {
  const rate = Number(product.salePrice);
  const taxPct = Number(product.taxPct ?? 0);
  return {
    productId: String(product.id),
    product: String(product.name),
    sku: String(product.sku),
    qty,
    rate,
    taxPct,
    amount: round(qty * rate * (1 + taxPct / 100)),
  };
}

function totalsFor(lines: RetailLine[], discount: number) {
  const subtotal = round(lines.reduce((sum, line) => sum + line.qty * line.rate, 0));
  const tax = round(lines.reduce((sum, line) => sum + line.amount - line.qty * line.rate, 0));
  return { subtotal, tax, total: round(subtotal - discount + tax) };
}

export const retailProvider = {
  async getModel(): Promise<ProviderEnvelope<RetailModel>> {
    await wait();
    const model = createRetailModel();
    return envelope(model, model.products.length);
  },

  async query(resource: RetailResource, query: RetailQuery = {}): Promise<ProviderEnvelope<RetailRow[]>> {
    await wait(20);
    return queryRetailRows(createRetailModel(), resource, query);
  },

  async export(resource: RetailResource, query: RetailQuery = {}): Promise<string> {
    await wait(20);
    return retailCsv(createRetailModel(), resource, query);
  },

  async saveFilter(resource: RetailResource, name: string, query: RetailQuery): Promise<RetailRow> {
    await wait(20);
    const filter = { id: `flt_${seed.savedFilters.length + 1}`, resource, name, query: clone(query) };
    seed.savedFilters.unshift(filter);
    return { ...filter, branch: 'Lahore', id: filter.id };
  },

  async deleteFilter(id: string): Promise<void> {
    await wait(15);
    seed.savedFilters = seed.savedFilters.filter((item) => item.id !== id);
  },

  async createRecord(resource: RetailResource, values: Partial<RetailRow>, branch: RetailBranch): Promise<RetailRow> {
    await wait(40);
    const collection = seedRows(resource);
    const row: RetailRow = {
      id: nextId(`${resource.slice(0, 3)}_`, collection),
      branch,
      ...values,
    };
    collection.unshift(row);
    return clone(row);
  },

  async updateRecord(resource: RetailResource, id: string, values: Partial<RetailRow>): Promise<RetailRow> {
    await wait(40);
    const collection = seedRows(resource);
    const row = collection.find((item) => item.id === id);
    if (!row) throw new Error('Record not found.');
    Object.assign(row, values);
    return clone(row);
  },

  async deleteRecord(resource: RetailResource, id: string): Promise<void> {
    await wait(30);
    replaceSeedRows(resource, seedRows(resource).filter((item) => item.id !== id));
  },

  async bulkCreate(resource: RetailResource, values: Partial<RetailRow>[], branch: RetailBranch): Promise<number> {
    await wait(60);
    const collection = seedRows(resource);
    values.forEach((value, index) => {
      collection.unshift({ id: `${resource.slice(0, 3)}_bulk_${Date.now()}_${index}`, branch, ...value });
    });
    return values.length;
  },

  async createInvoice(input: {
    customerId: string;
    customer: string;
    branch: RetailBranch;
    salesman: string;
    lines: Array<{ productId: string; qty: number }>;
    discount: number;
  }): Promise<RetailInvoice> {
    await wait(60);
    const lines = input.lines.map((line) => {
      const product = seed.products.find((item) => item.id === line.productId);
      if (!product) throw new Error('Product not found.');
      return lineFromProduct(product, Math.max(1, line.qty));
    });
    const totals = totalsFor(lines, Math.max(0, input.discount));
    const invoice: RetailInvoice = {
      id: nextId('inv_', seed.invoices),
      number: `INV-2026-N${String(seed.invoices.length + 1).padStart(4, '0')}`,
      customerId: input.customerId,
      customer: input.customer,
      date: RETAIL_TODAY,
      status: 'draft',
      lines,
      ...totals,
      discount: Math.max(0, input.discount),
      salesman: input.salesman,
      branch: input.branch,
    };
    seed.invoices.unshift(invoice);
    return clone(invoice);
  },

  async updateInvoice(id: string, patch: Partial<RetailInvoice>): Promise<RetailInvoice> {
    await wait(45);
    const invoice = seed.invoices.find((item) => item.id === id);
    if (!invoice) throw new Error('Invoice not found.');
    Object.assign(invoice, patch);
    if (patch.lines || patch.discount !== undefined) {
      Object.assign(invoice, totalsFor(invoice.lines, invoice.discount));
    }
    return clone(invoice);
  },

  async finalizeInvoice(id: string): Promise<RetailInvoice> {
    await wait(90);
    const invoice = seed.invoices.find((item) => item.id === id);
    if (!invoice) throw new Error('Invoice not found.');
    if (invoice.status !== 'draft') throw new Error('Only draft invoices can be finalized.');
    invoice.status = 'finalized';
    return clone(invoice);
  },

  async duplicateInvoice(id: string): Promise<RetailInvoice> {
    await wait(70);
    const source = seed.invoices.find((item) => item.id === id);
    if (!source) throw new Error('Invoice not found.');
    const cloneInvoice: RetailInvoice = {
      ...clone(source),
      id: nextId('inv_', seed.invoices),
      number: `INV-2026-D${String(seed.invoices.length + 1).padStart(4, '0')}`,
      date: RETAIL_TODAY,
      status: 'draft',
      lines: source.lines.map((line) => ({ ...line })),
    };
    seed.invoices.unshift(cloneInvoice);
    return clone(cloneInvoice);
  },

  async setRefundStatus(id: string, status: RetailRefund['status']): Promise<RetailRefund> {
    await wait(35);
    const refund = seed.refunds.find((item) => item.id === id);
    if (!refund) throw new Error('Refund not found.');
    refund.status = status;
    return clone(refund);
  },

  async setRowStatus(resource: 'expenses' | 'purchase-returns', id: string, status: string): Promise<RetailRow> {
    await wait(35);
    const collection = seedRows(resource);
    const row = collection.find((item) => item.id === id);
    if (!row) throw new Error('Record not found.');
    row.status = status;
    return clone(row);
  },

  async receivePurchase(id: string, quantities: Record<string, number>): Promise<RetailPurchase> {
    await wait(60);
    const purchase = seed.purchases.find((item) => item.id === id);
    if (!purchase) throw new Error('Purchase not found.');
    purchase.lines = purchase.lines.map((line) => {
      const requested = Math.max(0, quantities[line.productId] ?? line.received);
      const received = Math.min(line.qty, Math.max(line.received, requested));
      return { ...line, received };
    });
    purchase.status = purchase.lines.every((line) => line.received >= line.qty) ? 'received' : 'partial';
    return clone(purchase);
  },
};

export function resetRetailStore(): void {
  seed = buildSeed();
}
