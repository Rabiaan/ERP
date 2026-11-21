import type { RetailResource } from './retailModel';

export type RetailCellFormat = 'text' | 'currency' | 'number' | 'date' | 'status' | 'boolean';

export interface RetailColumn {
  key: string;
  header: string;
  format?: RetailCellFormat;
}

export interface RetailField {
  key: string;
  label: string;
  type?: 'text' | 'number' | 'date' | 'select';
  options?: string[];
  required?: boolean;
}

export interface RetailAction {
  id: string;
  label: string;
  permission: string;
}

export interface RetailResourceConfig {
  title: string;
  description: string;
  permission: string;
  columns: RetailColumn[];
  fields: RetailField[];
  filters: string[];
  actions: RetailAction[];
  readOnly?: boolean;
}

const col = (key: string, header: string, format: RetailCellFormat = 'text'): RetailColumn => ({ key, header, format });
const field = (key: string, label: string, type: RetailField['type'] = 'text', options?: string[]): RetailField => ({
  key,
  label,
  type,
  ...(options ? { options } : {}),
});
const action = (id: string, label: string, permission: string): RetailAction => ({ id, label, permission });

export const RETAIL_RESOURCES: RetailResource[] = [
  'products',
  'customers',
  'vendors',
  'stock',
  'stock-movements',
  'invoices',
  'sales',
  'refunds',
  'purchases',
  'purchase-returns',
  'expenses',
  'banks',
  'bank-transactions',
  'salesmen',
];

export const RETAIL_RESOURCE_CONFIG: Record<RetailResource, RetailResourceConfig> = {
  products: {
    title: 'Products',
    description: 'Catalogue, SKUs, pricing and tax settings for every branch.',
    permission: 'retail.products',
    columns: [col('sku', 'SKU'), col('name', 'Product'), col('category', 'Category'), col('costPrice', 'Cost', 'currency'), col('salePrice', 'Sale price', 'currency'), col('taxPct', 'Tax %', 'number'), col('isActive', 'Active', 'boolean'), col('status', 'Status', 'status')],
    fields: [field('name', 'Product', 'text', undefined), field('sku', 'SKU'), field('category', 'Category', 'select', ['Grocery', 'Beverages', 'Personal care', 'Home', 'Electronics', 'Apparel', 'Stationery', 'Pharmacy']), field('unit', 'Unit', 'select', ['pack', 'kg', 'litre', 'piece', 'box']), field('costPrice', 'Cost price', 'number'), field('salePrice', 'Sale price', 'number'), field('taxPct', 'Tax %', 'number'), field('reorderLevel', 'Reorder level', 'number'), field('isActive', 'Active', 'select', ['true', 'false'])],
    filters: ['category', 'branch', 'isActive'],
    actions: [],
  },
  customers: {
    title: 'Customers',
    description: 'Retail and wholesale customers with live credit balances.',
    permission: 'retail.customers',
    columns: [col('name', 'Customer'), col('phone', 'Phone'), col('city', 'City'), col('customerType', 'Type'), col('creditLimit', 'Credit limit', 'currency'), col('balance', 'Balance', 'currency'), col('branch', 'Branch'), col('isActive', 'Active', 'boolean')],
    fields: [field('name', 'Customer'), field('phone', 'Phone'), field('city', 'City'), field('customerType', 'Type', 'select', ['Retail', 'Wholesale']), field('creditLimit', 'Credit limit', 'number'), field('branch', 'Branch', 'select', ['Lahore', 'Karachi', 'Islamabad']), field('isActive', 'Active', 'select', ['true', 'false'])],
    filters: ['customerType', 'branch', 'city'],
    actions: [],
  },
  vendors: {
    title: 'Vendors',
    description: 'Suppliers, payment terms and live payables.',
    permission: 'retail.vendors',
    columns: [col('name', 'Vendor'), col('contact', 'Contact'), col('phone', 'Phone'), col('paymentTerms', 'Terms'), col('payable', 'Payable', 'currency'), col('branch', 'Branch'), col('isActive', 'Active', 'boolean')],
    fields: [field('name', 'Vendor'), field('contact', 'Contact'), field('phone', 'Phone'), field('paymentTerms', 'Terms', 'select', ['15 days', '30 days', '45 days']), field('branch', 'Branch', 'select', ['Lahore', 'Karachi', 'Islamabad']), field('isActive', 'Active', 'select', ['true', 'false'])],
    filters: ['branch', 'paymentTerms'],
    actions: [],
  },
  stock: {
    title: 'Stock',
    description: 'Live stock on hand, valuation and reorder warnings.',
    permission: 'retail.stock',
    columns: [col('sku', 'SKU'), col('product', 'Product'), col('onHand', 'On hand', 'number'), col('reorderLevel', 'Reorder level', 'number'), col('costPrice', 'Cost', 'currency'), col('stockValue', 'Stock value', 'currency'), col('category', 'Category'), col('branch', 'Branch')],
    fields: [],
    filters: ['category', 'branch'],
    actions: [],
    readOnly: true,
  },
  'stock-movements': {
    title: 'Stock movements',
    description: 'Every opening, purchase, sale, refund and return movement.',
    permission: 'retail.stock',
    columns: [col('date', 'Date', 'date'), col('product', 'Product'), col('sku', 'SKU'), col('type', 'Type'), col('qty', 'Quantity', 'number'), col('reference', 'Reference'), col('branch', 'Branch')],
    fields: [],
    filters: ['type', 'branch'],
    actions: [],
    readOnly: true,
  },
  invoices: {
    title: 'Invoices',
    description: 'Draft, finalized and paid sales invoices.',
    permission: 'retail.invoices',
    columns: [col('number', 'Invoice'), col('date', 'Date', 'date'), col('customer', 'Customer'), col('salesman', 'Salesman'), col('subtotal', 'Subtotal', 'currency'), col('discount', 'Discount', 'currency'), col('tax', 'Tax', 'currency'), col('total', 'Total', 'currency'), col('status', 'Status', 'status'), col('branch', 'Branch')],
    fields: [field('customer', 'Customer'), field('date', 'Date', 'date'), field('salesman', 'Salesman'), field('discount', 'Discount', 'number')],
    filters: ['status', 'branch', 'customer'],
    actions: [action('finalize', 'Finalize', 'retail.invoices.approve'), action('duplicate', 'Duplicate', 'retail.invoices.create')],
  },
  sales: {
    title: 'Sales View',
    description: 'Read-only invoice line detail for reporting and audit.',
    permission: 'retail.sales',
    columns: [col('invoice', 'Invoice'), col('date', 'Date', 'date'), col('customer', 'Customer'), col('product', 'Product'), col('sku', 'SKU'), col('qty', 'Qty', 'number'), col('rate', 'Rate', 'currency'), col('amount', 'Amount', 'currency'), col('branch', 'Branch')],
    fields: [],
    filters: ['customer', 'product', 'branch'],
    actions: [],
    readOnly: true,
  },
  refunds: {
    title: 'Itemwise Refund',
    description: 'Customer returns awaiting approval; approval restores stock and reduces balance.',
    permission: 'retail.refunds',
    columns: [col('number', 'Refund'), col('date', 'Date', 'date'), col('customer', 'Customer'), col('reason', 'Reason'), col('amount', 'Amount', 'currency'), col('status', 'Status', 'status'), col('branch', 'Branch')],
    fields: [field('customer', 'Customer'), field('reason', 'Reason'), field('amount', 'Amount', 'number')],
    filters: ['status', 'branch', 'customer'],
    actions: [action('approve', 'Approve', 'retail.refunds.approve'), action('reject', 'Reject', 'retail.refunds.approve')],
  },
  purchases: {
    title: 'Purchases',
    description: 'Purchase orders and receipt quantities from vendors.',
    permission: 'retail.purchases',
    columns: [col('number', 'Purchase'), col('date', 'Date', 'date'), col('vendor', 'Vendor'), col('total', 'Total', 'currency'), col('paid', 'Paid', 'boolean'), col('status', 'Status', 'status'), col('branch', 'Branch')],
    fields: [field('vendor', 'Vendor'), field('date', 'Date', 'date')],
    filters: ['status', 'branch', 'vendor'],
    actions: [action('receive', 'Receive', 'retail.purchases.approve')],
  },
  'purchase-returns': {
    title: 'Purchase Return',
    description: 'Supplier returns and their approval state.',
    permission: 'retail.purchase_returns',
    columns: [col('number', 'Return'), col('date', 'Date', 'date'), col('vendor', 'Vendor'), col('qty', 'Qty', 'number'), col('amount', 'Amount', 'currency'), col('reason', 'Reason'), col('status', 'Status', 'status'), col('branch', 'Branch')],
    fields: [field('vendor', 'Vendor'), field('qty', 'Qty', 'number'), field('amount', 'Amount', 'number'), field('reason', 'Reason')],
    filters: ['status', 'branch', 'vendor'],
    actions: [action('approve', 'Approve', 'retail.purchase_returns.approve'), action('reject', 'Reject', 'retail.purchase_returns.approve')],
  },
  expenses: {
    title: 'Expenses',
    description: 'Operating expenses and approval queue.',
    permission: 'retail.expenses',
    columns: [col('number', 'Expense'), col('date', 'Date', 'date'), col('category', 'Category'), col('vendor', 'Paid to'), col('amount', 'Amount', 'currency'), col('paymentMethod', 'Method'), col('status', 'Status', 'status'), col('branch', 'Branch')],
    fields: [field('category', 'Category', 'select', ['Utilities', 'Transport', 'Rent', 'Supplies', 'Marketing']), field('vendor', 'Paid to'), field('amount', 'Amount', 'number'), field('paymentMethod', 'Method', 'select', ['Cash', 'Bank transfer'])],
    filters: ['status', 'branch', 'category'],
    actions: [action('approve', 'Approve', 'retail.expenses.approve'), action('reject', 'Reject', 'retail.expenses.approve')],
  },
  banks: {
    title: 'Banks',
    description: 'Bank accounts and opening balances.',
    permission: 'retail.banks',
    columns: [col('name', 'Account'), col('accountNumber', 'Account number'), col('iban', 'IBAN'), col('openingBalance', 'Opening balance', 'currency'), col('branch', 'Branch'), col('isActive', 'Active', 'boolean')],
    fields: [field('name', 'Account'), field('accountNumber', 'Account number'), field('iban', 'IBAN'), field('openingBalance', 'Opening balance', 'number'), field('branch', 'Branch', 'select', ['Lahore', 'Karachi', 'Islamabad'])],
    filters: ['branch'],
    actions: [],
  },
  'bank-transactions': {
    title: 'Bank transactions',
    description: 'Opening balance movements by bank account.',
    permission: 'retail.banks',
    columns: [col('date', 'Date', 'date'), col('product', 'Account'), col('type', 'Type'), col('qty', 'Amount', 'currency'), col('reference', 'Reference'), col('branch', 'Branch')],
    fields: [],
    filters: ['branch', 'type'],
    actions: [],
    readOnly: true,
  },
  salesmen: {
    title: 'Salesman',
    description: 'Sales team, territories and monthly targets.',
    permission: 'retail.salesmen',
    columns: [col('name', 'Salesman'), col('phone', 'Phone'), col('territory', 'Territory'), col('target', 'Target', 'currency'), col('branch', 'Branch'), col('isActive', 'Active', 'boolean')],
    fields: [field('name', 'Salesman'), field('phone', 'Phone'), field('territory', 'Territory'), field('target', 'Target', 'number'), field('branch', 'Branch', 'select', ['Lahore', 'Karachi', 'Islamabad'])],
    filters: ['branch', 'territory'],
    actions: [],
  },
};

export const RETAIL_TITLES = Object.fromEntries(
  Object.entries(RETAIL_RESOURCE_CONFIG).map(([key, config]) => [key, config.title]),
) as Record<RetailResource, string>;
