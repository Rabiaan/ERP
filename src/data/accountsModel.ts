import { TODAY, TODAY_KEY, toDateKey } from './today';

export type AccountType = 'asset' | 'liability' | 'equity' | 'revenue' | 'expense';

export interface ChartAccount {
  id: string;
  code: string;
  name: string;
  type: AccountType;
  typeLabel: string;
  colorToken: string;
  parent_id: string | null;
  children: string[];
  isGroup: boolean;
  balance: number;
}

export interface JournalLine {
  id: string;
  account_id: string;
  account_name: string;
  debit: number;
  credit: number;
  memo: string;
}

export interface Journal {
  id: string;
  number: string;
  date: string;
  period: string;
  reference: string;
  memo: string;
  branchId: string;
  status: 'draft' | 'posted';
  lines: JournalLine[];
}

export interface LedgerEntry {
  id: string;
  accountId: string;
  accountName: string;
  accountType: AccountType;
  date: string;
  period: string;
  journalId: string;
  journalNumber: string;
  reference: string;
  memo: string;
  branchId: string;
  debit: number;
  credit: number;
  runningBalance: number;
}

export interface BankAccount {
  id: string;
  accountId: string;
  name: string;
  bankName: string;
  accountNumber: string;
  iban: string;
  branchId: string;
  currency: string;
  openingBalance: number;
}

export interface BankStatementLine {
  id: string;
  bankAccountId: string;
  date: string;
  description: string;
  reference: string;
  amount: number;
  matchedLedgerLineId: string | null;
  status: 'matched' | 'unmatched';
}

export interface BankLedgerLine {
  id: string;
  bankAccountId: string;
  accountId: string;
  date: string;
  period: string;
  journalId: string;
  journalNumber: string;
  memo: string;
  debit: number;
  credit: number;
  amount: number;
  matchedStatementLineId: string | null;
}

export interface FiscalPeriod {
  id: string;
  period: string;
  label: string;
  startDate: string;
  endDate: string;
  status: 'closed' | 'open' | 'locked';
  blockers: string[];
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  roleId: string;
  roleName: string;
  branchId: string;
  status: 'active' | 'invited' | 'suspended';
  lastActiveAt: string | null;
}

export interface AdminRole {
  id: string;
  name: string;
  description: string;
  permissions: string[];
  isSystem: boolean;
}

export interface AdminBranch {
  id: string;
  name: string;
  code: string;
  city: string;
  address: string;
  isPrimary: boolean;
  status: 'active' | 'inactive';
}

export interface TaxRate {
  id: string;
  name: string;
  ratePct: number;
  type: 'sales_tax' | 'withholding' | 'advance_tax';
  appliesTo: string;
  isActive: boolean;
  effectiveFrom: string;
}

export interface AdminAuditEvent {
  id: string;
  at: string;
  actor: string;
  action: string;
  entity: string;
  entityId: string;
  before: Record<string, string> | null;
  after: Record<string, string> | null;
  summary: string;
}

export interface AdminUpload {
  id: string;
  fileName: string;
  type: string;
  sizeBytes: number;
  validation: 'valid' | 'invalid';
  validationMessage: string;
  uploadedBy: string;
  uploadedAt: string;
}

export interface AccountsModel {
  generatedAt: string;
  company: { name: string; legalName: string; city: string; currency: string; taxRegistration: string };
  chartOfAccounts: ChartAccount[];
  journals: Journal[];
  ledger: LedgerEntry[];
  bankAccounts: BankAccount[];
  bankStatementLines: BankStatementLine[];
  bankLedgerLines: BankLedgerLine[];
  fiscalPeriods: FiscalPeriod[];
  adminUsers: AdminUser[];
  adminRoles: AdminRole[];
  branches: AdminBranch[];
  taxRates: TaxRate[];
  auditEvents: AdminAuditEvent[];
  uploads: AdminUpload[];
}

export interface AccountsScope {
  permissions: string[];
  branchIds: string[];
  label: string;
}

export interface AccountsEnvelope<T> {
  data: T;
  meta: { requestId: string; generatedAt: string; total?: number };
}

export class AccountsProviderError extends Error {
  code: string;
  requestId: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'AccountsProviderError';
    this.code = code;
    this.requestId = `req_accounts_${Math.random().toString(36).slice(2, 10)}`;
  }
}

export interface JournalDraftInput {
  date: string;
  branchId?: string;
  reference?: string;
  memo?: string;
  lines: Array<{ account_id: string; debit: number; credit: number; memo?: string }>;
}

export interface LedgerFilters {
  accountId?: string;
  accountType?: AccountType;
  period?: string;
  from?: string;
  to?: string;
  q?: string;
}

export interface RolePreview {
  roleId: string;
  name: string;
  description: string;
  permissions: string[];
  userCount: number;
  isSystem: boolean;
}

export interface AccountsDashboard {
  cashPosition: {
    cashInHand: number;
    bankTotal: number;
    total: number;
    banks: Array<{ bankAccountId: string; name: string; balance: number }>;
  };
  pnlMonthly: Array<{ period: string; label: string; revenue: number; expenses: number; net: number }>;
  arAgeing: { total: number; buckets: Array<{ bucket: string; amount: number }> };
  apAgeing: { total: number; buckets: Array<{ bucket: string; amount: number }> };
  receivables: number;
  payables: number;
  draftJournals: number;
  periodStatus: {
    currentPeriodId: string;
    currentPeriod: string;
    currentLabel: string;
    currentStatus: FiscalPeriod['status'];
    blockers: string[];
    closedCount: number;
    openCount: number;
    lockedCount: number;
  };
}

export const ACCOUNTS_PERMISSIONS: string[] = [
  'accounts.dashboard.view',
  'accounts.chart_of_accounts.view',
  'accounts.journals.view',
  'accounts.journals.create',
  'accounts.journals.post',
  'accounts.ledgers.view',
  'accounts.ar_open_items.view',
  'accounts.ap_open_items.view',
  'accounts.bank_accounts.view',
  'accounts.bank_accounts.match',
  'accounts.fiscal_periods.view',
  'accounts.fiscal_periods.close',
  'admin.users.view',
  'admin.users.create',
  'admin.users.update',
  'admin.roles.view',
  'admin.roles.update',
  'admin.branches.view',
  'admin.branches.create',
  'admin.tax.view',
  'admin.tax.create',
  'admin.audit.view',
  'admin.uploads.view',
  'admin.uploads.create',
];

const TYPE_LABELS: Record<AccountType, string> = {
  asset: 'Asset',
  liability: 'Liability',
  equity: 'Equity',
  revenue: 'Revenue',
  expense: 'Expense',
};

const TYPE_COLOR_TOKENS: Record<AccountType, string> = {
  asset: 'viz-emerald',
  liability: 'viz-amber',
  equity: 'viz-violet',
  revenue: 'viz-sky',
  expense: 'viz-pink',
};

const COMPANY = {
  name: 'Meridian Traders',
  legalName: 'Meridian Traders (Pvt) Ltd',
  city: 'Islamabad',
  currency: 'PKR',
  taxRegistration: 'NTN 4821963-7',
};

const AR_ACCOUNT_ID = 'acc_1300';
const AP_ACCOUNT_ID = 'acc_2100';
const CASH_ACCOUNT_IDS = ['acc_1100', 'acc_1110'];

interface ChartBase {
  id: string;
  code: string;
  name: string;
  type: AccountType;
  parent_id: string | null;
  isGroup: boolean;
}

const CHART_ROWS: ChartBase[] = [
  { id: 'acc_1000', code: '1000', name: 'Assets', type: 'asset', parent_id: null, isGroup: true },
  { id: 'acc_1100', code: '1100', name: 'Cash in Hand', type: 'asset', parent_id: 'acc_1000', isGroup: false },
  { id: 'acc_1110', code: '1110', name: 'Petty Cash', type: 'asset', parent_id: 'acc_1000', isGroup: false },
  { id: 'acc_1200', code: '1200', name: 'Bank Accounts', type: 'asset', parent_id: 'acc_1000', isGroup: true },
  { id: 'acc_1210', code: '1210', name: 'HBL Current — Islamabad', type: 'asset', parent_id: 'acc_1200', isGroup: false },
  { id: 'acc_1220', code: '1220', name: 'Meezan Bank — Islamabad', type: 'asset', parent_id: 'acc_1200', isGroup: false },
  { id: 'acc_1230', code: '1230', name: 'Bank Alfalah — Rawalpindi', type: 'asset', parent_id: 'acc_1200', isGroup: false },
  { id: 'acc_1240', code: '1240', name: 'MCB — Peshawar', type: 'asset', parent_id: 'acc_1200', isGroup: false },
  { id: 'acc_1300', code: '1300', name: 'Accounts Receivable', type: 'asset', parent_id: 'acc_1000', isGroup: false },
  { id: 'acc_1400', code: '1400', name: 'Inventory', type: 'asset', parent_id: 'acc_1000', isGroup: false },
  { id: 'acc_1500', code: '1500', name: 'Fixed Assets', type: 'asset', parent_id: 'acc_1000', isGroup: true },
  { id: 'acc_1510', code: '1510', name: 'Furniture & Fixtures', type: 'asset', parent_id: 'acc_1500', isGroup: false },
  { id: 'acc_1520', code: '1520', name: 'Computers & Equipment', type: 'asset', parent_id: 'acc_1500', isGroup: false },
  { id: 'acc_1530', code: '1530', name: 'Delivery Vehicles', type: 'asset', parent_id: 'acc_1500', isGroup: false },
  { id: 'acc_2000', code: '2000', name: 'Liabilities', type: 'liability', parent_id: null, isGroup: true },
  { id: 'acc_2100', code: '2100', name: 'Accounts Payable', type: 'liability', parent_id: 'acc_2000', isGroup: false },
  { id: 'acc_2200', code: '2200', name: 'Sales Tax Payable', type: 'liability', parent_id: 'acc_2000', isGroup: false },
  { id: 'acc_2300', code: '2300', name: 'Accrued Expenses', type: 'liability', parent_id: 'acc_2000', isGroup: false },
  { id: 'acc_3000', code: '3000', name: 'Equity', type: 'equity', parent_id: null, isGroup: true },
  { id: 'acc_3100', code: '3100', name: "Owner's Capital", type: 'equity', parent_id: 'acc_3000', isGroup: false },
  { id: 'acc_3200', code: '3200', name: 'Retained Earnings', type: 'equity', parent_id: 'acc_3000', isGroup: false },
  { id: 'acc_3300', code: '3300', name: "Owner's Drawings", type: 'equity', parent_id: 'acc_3000', isGroup: false },
  { id: 'acc_4000', code: '4000', name: 'Revenue', type: 'revenue', parent_id: null, isGroup: true },
  { id: 'acc_4100', code: '4100', name: 'Sales — Wholesale', type: 'revenue', parent_id: 'acc_4000', isGroup: false },
  { id: 'acc_4200', code: '4200', name: 'Sales — Retail', type: 'revenue', parent_id: 'acc_4000', isGroup: false },
  { id: 'acc_5000', code: '5000', name: 'Expenses', type: 'expense', parent_id: null, isGroup: true },
  { id: 'acc_5100', code: '5100', name: 'Purchases', type: 'expense', parent_id: 'acc_5000', isGroup: false },
  { id: 'acc_5200', code: '5200', name: 'Salaries & Wages', type: 'expense', parent_id: 'acc_5000', isGroup: false },
  { id: 'acc_5300', code: '5300', name: 'Rent Expense', type: 'expense', parent_id: 'acc_5000', isGroup: false },
  { id: 'acc_5400', code: '5400', name: 'Utilities Expense', type: 'expense', parent_id: 'acc_5000', isGroup: false },
  { id: 'acc_5500', code: '5500', name: 'Transport & Fuel', type: 'expense', parent_id: 'acc_5000', isGroup: false },
  { id: 'acc_5600', code: '5600', name: 'Bank Charges', type: 'expense', parent_id: 'acc_5000', isGroup: false },
];

const CHART_BASE: Array<Omit<ChartAccount, 'balance'>> = CHART_ROWS.map((row) => ({
  ...row,
  typeLabel: TYPE_LABELS[row.type],
  colorToken: TYPE_COLOR_TOKENS[row.type],
  children: CHART_ROWS.filter((child) => child.parent_id === row.id).map((child) => child.id),
}));

const CHART_BY_ID = new Map(CHART_BASE.map((account) => [account.id, account]));

function makeRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

function monthBounds(offset: number): { period: string; start: string; end: string } {
  const first = new Date(TODAY.getFullYear(), TODAY.getMonth() + offset, 1);
  const last = new Date(first.getFullYear(), first.getMonth() + 1, 0);
  return {
    period: `${first.getFullYear()}-${pad2(first.getMonth() + 1)}`,
    start: toDateKey(first),
    end: toDateKey(last),
  };
}

function dateInMonth(offset: number, day: number): string {
  const bounds = monthBounds(offset);
  const lastDay = Number(bounds.end.slice(8, 10));
  let safeDay = Math.min(day, lastDay);
  if (offset === 0) safeDay = Math.min(safeDay, TODAY.getDate());
  return `${bounds.period}-${pad2(safeDay)}`;
}

function monthLabel(period: string): string {
  const [year, month] = period.split('-').map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
}

function periodOf(date: string): string {
  return date.slice(0, 7);
}

function shiftDay(days: number): string {
  return toDateKey(new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate() + days));
}

function daysSince(date: string): number {
  const then = new Date(`${date}T00:00:00`);
  const now = new Date(`${TODAY_KEY}T00:00:00`);
  return Math.max(0, Math.round((now.getTime() - then.getTime()) / 86400000));
}

function money(value: number): string {
  return `Rs ${Math.round(value).toLocaleString('en-US')}`;
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function envelope<T>(data: T, total?: number): AccountsEnvelope<T> {
  return {
    data,
    meta: {
      requestId: `req_accounts_${Math.random().toString(36).slice(2, 10)}`,
      generatedAt: TODAY_KEY,
      ...(total === undefined ? {} : { total }),
    },
  };
}

function guard(condition: boolean, code: string, message: string): void {
  if (!condition) throw new AccountsProviderError(code, message);
}

function normalSide(type: AccountType): 'debit' | 'credit' {
  return type === 'asset' || type === 'expense' ? 'debit' : 'credit';
}

function journalTotals(journal: Journal): { debit: number; credit: number } {
  return {
    debit: journal.lines.reduce((sum, line) => sum + line.debit, 0),
    credit: journal.lines.reduce((sum, line) => sum + line.credit, 0),
  };
}

function deriveLedger(journals: Journal[]): LedgerEntry[] {
  const posted = journals
    .filter((journal) => journal.status === 'posted')
    .sort((a, b) => a.date.localeCompare(b.date) || a.number.localeCompare(b.number) || a.id.localeCompare(b.id));
  const balances = new Map<string, number>();
  const entries: LedgerEntry[] = [];
  for (const journal of posted) {
    for (const line of journal.lines) {
      const account = CHART_BY_ID.get(line.account_id);
      if (!account) continue;
      const previous = balances.get(line.account_id) ?? 0;
      const movement = normalSide(account.type) === 'debit' ? line.debit - line.credit : line.credit - line.debit;
      const runningBalance = previous + movement;
      balances.set(line.account_id, runningBalance);
      entries.push({
        id: line.id,
        accountId: line.account_id,
        accountName: line.account_name,
        accountType: account.type,
        date: journal.date,
        period: journal.period,
        journalId: journal.id,
        journalNumber: journal.number,
        reference: journal.reference,
        memo: line.memo,
        branchId: journal.branchId,
        debit: line.debit,
        credit: line.credit,
        runningBalance,
      });
    }
  }
  return entries;
}

function deriveBankLedgerLines(
  ledger: LedgerEntry[],
  bankAccounts: BankAccount[],
  statementLines: BankStatementLine[],
): BankLedgerLine[] {
  const bankByAccountId = new Map(bankAccounts.map((bank) => [bank.accountId, bank]));
  const matchByLedgerId = new Map<string, string>();
  for (const line of statementLines) {
    if (line.matchedLedgerLineId) matchByLedgerId.set(line.matchedLedgerLineId, line.id);
  }
  return ledger
    .filter((entry) => bankByAccountId.has(entry.accountId))
    .map((entry) => {
      const bank = bankByAccountId.get(entry.accountId);
      return {
        id: entry.id,
        bankAccountId: bank ? bank.id : '',
        accountId: entry.accountId,
        date: entry.date,
        period: entry.period,
        journalId: entry.journalId,
        journalNumber: entry.journalNumber,
        memo: entry.memo,
        debit: entry.debit,
        credit: entry.credit,
        amount: entry.debit - entry.credit,
        matchedStatementLineId: matchByLedgerId.get(entry.id) ?? null,
      };
    });
}

function periodBlockers(journals: Journal[], statementLines: BankStatementLine[], period: string): string[] {
  const blockers: string[] = [];
  const drafts = journals.filter((journal) => journal.status === 'draft' && journal.period === period).length;
  if (drafts > 0) blockers.push(`${drafts} draft journal${drafts === 1 ? '' : 's'} not posted`);
  const unmatched = statementLines.filter((line) => line.status === 'unmatched' && periodOf(line.date) === period).length;
  if (unmatched > 0) blockers.push(`${unmatched} unmatched bank statement line${unmatched === 1 ? '' : 's'}`);
  return blockers;
}

interface AccountsStore {
  journals: Journal[];
  bankAccounts: BankAccount[];
  bankStatementLines: BankStatementLine[];
  fiscalPeriods: FiscalPeriod[];
  adminUsers: AdminUser[];
  adminRoles: AdminRole[];
  branches: AdminBranch[];
  taxRates: TaxRate[];
  auditEvents: AdminAuditEvent[];
  uploads: AdminUpload[];
}

function buildStore(): AccountsStore {
  const random = makeRandom(20261123);
  const branches: AdminBranch[] = [
    { id: 'br_isb', name: 'Islamabad HQ', code: 'ISB', city: 'Islamabad', address: 'Plot 14, Blue Area, Jinnah Avenue, Islamabad', isPrimary: true, status: 'active' },
    { id: 'br_rwp', name: 'Rawalpindi Branch', code: 'RWP', city: 'Rawalpindi', address: 'Shop 8, Saddar Road, Rawalpindi', isPrimary: false, status: 'active' },
    { id: 'br_psh', name: 'Peshawar Depot', code: 'PSH', city: 'Peshawar', address: 'Warehouse 3, Ring Road, Peshawar', isPrimary: false, status: 'active' },
  ];
  const branchIds = branches.map((branch) => branch.id);
  const bankAccounts: BankAccount[] = [
    { id: 'bank_hbl', accountId: 'acc_1210', name: 'HBL Current — Islamabad', bankName: 'Habib Bank Limited', accountNumber: '0036-79012345-01', iban: 'PK36HABB00000367901234501', branchId: 'br_isb', currency: 'PKR', openingBalance: 0 },
    { id: 'bank_meezan', accountId: 'acc_1220', name: 'Meezan Bank — Islamabad', bankName: 'Meezan Bank', accountNumber: '0102-8845120-01', iban: 'PK27MEZN000102884512001', branchId: 'br_isb', currency: 'PKR', openingBalance: 0 },
    { id: 'bank_alfalah', accountId: 'acc_1230', name: 'Bank Alfalah — Rawalpindi', bankName: 'Bank Alfalah', accountNumber: '0045-10098765-02', iban: 'PK89ALFH00000451009876502', branchId: 'br_rwp', currency: 'PKR', openingBalance: 0 },
    { id: 'bank_mcb', accountId: 'acc_1240', name: 'MCB — Peshawar', bankName: 'MCB Bank', accountNumber: '0012-5567890-03', iban: 'PK45MUCB0000012556789003', branchId: 'br_psh', currency: 'PKR', openingBalance: 0 },
  ];
  const bankByBranch: Record<string, string[]> = {
    br_isb: ['acc_1210', 'acc_1220'],
    br_rwp: ['acc_1230'],
    br_psh: ['acc_1240'],
  };

  const journals: Journal[] = [];
  let counter = 0;
  const addJournal = (input: {
    offset: number;
    day: number;
    branchId: string;
    reference: string;
    memo: string;
    status: 'draft' | 'posted';
    rows: Array<[string, number, number, string]>;
  }): Journal => {
    counter += 1;
    const date = dateInMonth(input.offset, input.day);
    const id = `jv_${counter}`;
    const journal: Journal = {
      id,
      number: `JV-${date.slice(0, 4)}-${String(counter).padStart(4, '0')}`,
      date,
      period: periodOf(date),
      reference: input.reference,
      memo: input.memo,
      branchId: input.branchId,
      status: input.status,
      lines: input.rows.map(([accountId, debit, credit, memo], index) => ({
        id: `${id}_line_${index + 1}`,
        account_id: accountId,
        account_name: CHART_BY_ID.get(accountId)?.name ?? accountId,
        debit,
        credit,
        memo,
      })),
    };
    journals.push(journal);
    return journal;
  };
  const bankFor = (branchId: string, index: number): string => {
    const options = bankByBranch[branchId] ?? ['acc_1210'];
    return options[index % options.length] ?? 'acc_1210';
  };

  const opening = addJournal({
    offset: -12,
    day: 1,
    branchId: 'br_isb',
    reference: 'OPEN-01',
    memo: 'Opening balances — Meridian Traders',
    status: 'posted',
    rows: [
      ['acc_1210', 2500000, 0, 'HBL opening balance'],
      ['acc_1220', 1200000, 0, 'Meezan opening balance'],
      ['acc_1230', 400000, 0, 'Alfalah opening balance'],
      ['acc_1240', 250000, 0, 'MCB opening balance'],
      ['acc_1100', 350000, 0, 'Cash in hand'],
      ['acc_1110', 50000, 0, 'Petty cash float'],
      ['acc_1400', 800000, 0, 'Opening inventory'],
      ['acc_1510', 450000, 0, 'Furniture & fixtures'],
      ['acc_1520', 320000, 0, 'Computers & equipment'],
      ['acc_1530', 900000, 0, 'Delivery vehicles'],
      ['acc_3100', 0, 7220000, "Owner's capital introduced"],
    ],
  });
  for (const bank of bankAccounts) {
    const openingLine = opening.lines.find((line) => line.account_id === bank.accountId);
    bank.openingBalance = openingLine ? openingLine.debit : 0;
  }

  for (let offset = -12; offset <= -1; offset += 1) {
    const bounds = monthBounds(offset);
    const branchId = branchIds[(offset + 12) % branchIds.length] ?? 'br_isb';
    const saleNet = 180000 + Math.floor(random() * 220000);
    const saleTax = Math.round(saleNet * 0.17);
    addJournal({
      offset, day: 3, branchId, reference: `INV-MT-${1000 + counter}`, memo: 'Wholesale credit sale', status: 'posted',
      rows: [
        [AR_ACCOUNT_ID, saleNet + saleTax, 0, 'Receivable from customer'],
        ['acc_4100', 0, saleNet, 'Wholesale sales'],
        ['acc_2200', 0, saleTax, 'Sales tax 17%'],
      ],
    });
    const retailNet = 60000 + Math.floor(random() * 90000);
    const retailTax = Math.round(retailNet * 0.17);
    const retailTarget = offset % 2 === 0 ? 'acc_1100' : bankFor(branchId, offset);
    addJournal({
      offset, day: 6, branchId, reference: `POS-${bounds.period}`, memo: 'Counter retail sales', status: 'posted',
      rows: [
        [retailTarget, retailNet + retailTax, 0, 'Retail takings deposited'],
        ['acc_4200', 0, retailNet, 'Retail sales'],
        ['acc_2200', 0, retailTax, 'Sales tax 17%'],
      ],
    });
    const collection = 120000 + Math.floor(random() * 180000);
    addJournal({
      offset, day: 9, branchId, reference: `RCP-MT-${1000 + counter}`, memo: 'Customer receipt against receivables', status: 'posted',
      rows: [
        [bankFor(branchId, offset + 1), collection, 0, 'Receipt from customer'],
        [AR_ACCOUNT_ID, 0, collection, 'Receivable settled'],
      ],
    });
    const purchase = 140000 + Math.floor(random() * 160000);
    addJournal({
      offset, day: 12, branchId, reference: `PO-MT-${2000 + counter}`, memo: 'Stock purchase on credit', status: 'posted',
      rows: [
        ['acc_5100', purchase, 0, 'Goods purchased for resale'],
        [AP_ACCOUNT_ID, 0, purchase, 'Payable to supplier'],
      ],
    });
    const payment = 100000 + Math.floor(random() * 150000);
    addJournal({
      offset, day: 16, branchId, reference: `PAY-MT-${2000 + counter}`, memo: 'Supplier payment', status: 'posted',
      rows: [
        [AP_ACCOUNT_ID, payment, 0, 'Payable settled'],
        [bankFor(branchId, offset), 0, payment, 'Paid to supplier'],
      ],
    });
    const salaries = 265000 + Math.floor(random() * 40000);
    addJournal({
      offset, day: 25, branchId: 'br_isb', reference: `SAL-${bounds.period}`, memo: 'Monthly payroll', status: 'posted',
      rows: [
        ['acc_5200', salaries, 0, 'Salaries & wages'],
        ['acc_1210', 0, salaries, 'Payroll bank transfer'],
      ],
    });
    addJournal({
      offset, day: 2, branchId: 'br_isb', reference: `RENT-${bounds.period}`, memo: 'Office and warehouse rent', status: 'posted',
      rows: [
        ['acc_5300', 120000, 0, 'Rent for the month'],
        ['acc_1210', 0, 120000, 'Rent paid by cheque'],
      ],
    });
    const utilities = 24000 + Math.floor(random() * 38000);
    addJournal({
      offset, day: 18, branchId, reference: `UTIL-${bounds.period}`, memo: 'Electricity and internet', status: 'posted',
      rows: [
        ['acc_5400', utilities, 0, 'Utility bills'],
        [bankFor(branchId, offset + 2), 0, utilities, 'Utilities paid online'],
      ],
    });
    if ((offset + 12) % 3 === 0) {
      const inventory = 90000 + Math.floor(random() * 110000);
      addJournal({
        offset, day: 20, branchId, reference: `STK-${3000 + counter}`, memo: 'Inventory replenishment', status: 'posted',
        rows: [
          ['acc_1400', inventory, 0, 'Inventory received'],
          [AP_ACCOUNT_ID, 0, inventory, 'Payable to supplier'],
        ],
      });
    }
    if ((offset + 12) % 4 === 0) {
      const charges = 1500 + Math.floor(random() * 2500);
      addJournal({
        offset, day: 27, branchId: 'br_isb', reference: `CHG-${bounds.period}`, memo: 'Bank service charges', status: 'posted',
        rows: [
          ['acc_5600', charges, 0, 'Bank charges'],
          ['acc_1210', 0, charges, 'Charges deducted by bank'],
        ],
      });
    }
  }

  const currentBranch = 'br_isb';
  const currentSaleNet = 210000;
  const currentSaleTax = Math.round(currentSaleNet * 0.17);
  addJournal({
    offset: 0, day: 4, branchId: currentBranch, reference: `INV-MT-${1000 + counter}`, memo: 'Wholesale credit sale', status: 'posted',
    rows: [
      [AR_ACCOUNT_ID, currentSaleNet + currentSaleTax, 0, 'Receivable from customer'],
      ['acc_4100', 0, currentSaleNet, 'Wholesale sales'],
      ['acc_2200', 0, currentSaleTax, 'Sales tax 17%'],
    ],
  });
  addJournal({
    offset: 0, day: 8, branchId: currentBranch, reference: `RCP-MT-${1000 + counter}`, memo: 'Customer receipt', status: 'posted',
    rows: [
      ['acc_1210', 160000, 0, 'Receipt from customer'],
      [AR_ACCOUNT_ID, 0, 160000, 'Receivable settled'],
    ],
  });
  addJournal({
    offset: 0, day: 10, branchId: currentBranch, reference: `UTIL-${monthBounds(0).period}`, memo: 'Electricity bill', status: 'posted',
    rows: [
      ['acc_5400', 31500, 0, 'Utility bills'],
      ['acc_1210', 0, 31500, 'Utilities paid online'],
    ],
  });
  addJournal({
    offset: 0, day: 12, branchId: currentBranch, reference: `INV-MT-${1000 + counter}`, memo: 'Wholesale credit sale — awaiting approval', status: 'draft',
    rows: [
      [AR_ACCOUNT_ID, 175500, 0, 'Receivable from customer'],
      ['acc_4100', 0, 150000, 'Wholesale sales'],
      ['acc_2200', 0, 25500, 'Sales tax 17%'],
    ],
  });
  addJournal({
    offset: 0, day: 15, branchId: 'br_rwp', reference: `FUEL-${monthBounds(0).period}`, memo: 'Delivery van fuel — awaiting approval', status: 'draft',
    rows: [
      ['acc_5500', 18000, 0, 'Fuel for delivery van'],
      ['acc_1100', 0, 18000, 'Paid from cash'],
    ],
  });
  addJournal({
    offset: 0, day: 18, branchId: currentBranch, reference: `PO-MT-${2000 + counter}`, memo: 'Stock purchase — awaiting approval', status: 'draft',
    rows: [
      ['acc_5100', 95000, 0, 'Goods purchased for resale'],
      [AP_ACCOUNT_ID, 0, 95000, 'Payable to supplier'],
    ],
  });

  const seededLedger = deriveLedger(journals);
  const bankLedgerSeed = deriveBankLedgerLines(seededLedger, bankAccounts, []);
  const currentPeriod = monthBounds(0).period;
  const bankStatementLines: BankStatementLine[] = [];
  for (const bank of bankAccounts) {
    const lines = bankLedgerSeed.filter((line) => line.bankAccountId === bank.id);
    const past = lines.filter((line) => line.period < currentPeriod);
    const picked = past.filter((_, index) => index % 2 === 0).slice(-8);
    picked.forEach((line, index) => {
      const matched = index % 3 !== 0;
      bankStatementLines.push({
        id: `stl_${bank.id}_${index + 1}`,
        bankAccountId: bank.id,
        date: line.date,
        description: line.memo,
        reference: line.journalNumber,
        amount: line.amount,
        matchedLedgerLineId: matched ? line.id : null,
        status: matched ? 'matched' : 'unmatched',
      });
    });
    const current = lines.filter((line) => line.period === currentPeriod);
    current.forEach((line, index) => {
      bankStatementLines.push({
        id: `stl_${bank.id}_cur_${index + 1}`,
        bankAccountId: bank.id,
        date: line.date,
        description: line.memo,
        reference: line.journalNumber,
        amount: line.amount,
        matchedLedgerLineId: line.id,
        status: 'matched',
      });
    });
    for (let extra = 0; extra < 2; extra += 1) {
      bankStatementLines.push({
        id: `stl_${bank.id}_extra_${extra + 1}`,
        bankAccountId: bank.id,
        date: dateInMonth(-2 - extra, 21),
        description: extra === 0 ? 'Bank service charge' : 'Withholding tax on cash withdrawal',
        reference: `STMT-${bank.id.toUpperCase()}-${extra + 1}`,
        amount: -(1200 + extra * 350),
        matchedLedgerLineId: null,
        status: 'unmatched',
      });
    }
  }

  const fiscalPeriods: FiscalPeriod[] = [];
  for (let offset = -12; offset <= 3; offset += 1) {
    const bounds = monthBounds(offset);
    fiscalPeriods.push({
      id: `fp_${bounds.period}`,
      period: bounds.period,
      label: monthLabel(bounds.period),
      startDate: bounds.start,
      endDate: bounds.end,
      status: offset < 0 ? 'closed' : offset === 0 ? 'open' : 'locked',
      blockers: [],
    });
  }

  const accountantPermissions = [
    'accounts.dashboard.view',
    'accounts.chart_of_accounts.view',
    'accounts.journals.view',
    'accounts.journals.create',
    'accounts.journals.post',
    'accounts.ledgers.view',
    'accounts.ar_open_items.view',
    'accounts.ap_open_items.view',
    'accounts.bank_accounts.view',
    'accounts.bank_accounts.match',
    'accounts.fiscal_periods.view',
    'admin.audit.view',
    'admin.uploads.view',
    'admin.uploads.create',
  ];
  const viewPermissions = ACCOUNTS_PERMISSIONS.filter((permission) => permission.endsWith('.view'));
  const adminRoles: AdminRole[] = [
    { id: 'role_owner', name: 'Owner', description: 'Full control over accounts and administration.', permissions: ['*'], isSystem: true },
    {
      id: 'role_finance',
      name: 'Finance Manager',
      description: 'Runs the accounting cycle and manages workspace users.',
      permissions: [
        ...ACCOUNTS_PERMISSIONS.filter((permission) => permission.startsWith('accounts.')),
        'admin.users.view',
        'admin.users.create',
        'admin.users.update',
        'admin.roles.view',
        'admin.branches.view',
        'admin.tax.view',
        'admin.audit.view',
        'admin.uploads.view',
        'admin.uploads.create',
      ],
      isSystem: false,
    },
    { id: 'role_accountant', name: 'Accountant', description: 'Prepares and posts journals, reconciles bank lines.', permissions: accountantPermissions, isSystem: false },
    { id: 'role_auditor', name: 'Auditor', description: 'Read-only access for review and audit.', permissions: viewPermissions, isSystem: false },
    {
      id: 'role_clerk',
      name: 'Data Entry Clerk',
      description: 'Enters draft journals and uploads documents.',
      permissions: [
        'accounts.dashboard.view',
        'accounts.journals.view',
        'accounts.journals.create',
        'accounts.ledgers.view',
        'accounts.bank_accounts.view',
        'admin.uploads.view',
        'admin.uploads.create',
      ],
      isSystem: false,
    },
  ];

  const adminUsers: AdminUser[] = [
    { id: 'usr_1', name: 'Imran Qureshi', email: 'owner@meridian.test', roleId: 'role_owner', roleName: 'Owner', branchId: 'br_isb', status: 'active', lastActiveAt: `${shiftDay(0)}T08:45:00.000Z` },
    { id: 'usr_2', name: 'Sana Kamal', email: 'finance@meridian.test', roleId: 'role_finance', roleName: 'Finance Manager', branchId: 'br_isb', status: 'active', lastActiveAt: `${shiftDay(-1)}T16:20:00.000Z` },
    { id: 'usr_3', name: 'Bilal Ahmed', email: 'accounts@meridian.test', roleId: 'role_accountant', roleName: 'Accountant', branchId: 'br_isb', status: 'active', lastActiveAt: `${shiftDay(-1)}T11:05:00.000Z` },
    { id: 'usr_4', name: 'Nadia Hussain', email: 'auditor@meridian.test', roleId: 'role_auditor', roleName: 'Auditor', branchId: 'br_isb', status: 'active', lastActiveAt: `${shiftDay(-3)}T09:30:00.000Z` },
    { id: 'usr_5', name: 'Hamza Tariq', email: 'clerk@meridian.test', roleId: 'role_clerk', roleName: 'Data Entry Clerk', branchId: 'br_rwp', status: 'invited', lastActiveAt: null },
    { id: 'usr_6', name: 'Rabia Noor', email: 'accounts2@meridian.test', roleId: 'role_accountant', roleName: 'Accountant', branchId: 'br_rwp', status: 'active', lastActiveAt: `${shiftDay(-2)}T14:50:00.000Z` },
    { id: 'usr_7', name: 'Usman Ali', email: 'review@meridian.test', roleId: 'role_auditor', roleName: 'Auditor', branchId: 'br_psh', status: 'suspended', lastActiveAt: `${shiftDay(-24)}T10:10:00.000Z` },
    { id: 'usr_8', name: 'Ayesha Khan', email: 'ops@meridian.test', roleId: 'role_finance', roleName: 'Finance Manager', branchId: 'br_psh', status: 'active', lastActiveAt: `${shiftDay(-2)}T08:15:00.000Z` },
  ];

  const taxRates: TaxRate[] = [
    { id: 'tax_1', name: 'Sales Tax (GST)', ratePct: 17, type: 'sales_tax', appliesTo: 'Goods & services', isActive: true, effectiveFrom: monthBounds(-12).start },
    { id: 'tax_2', name: 'Sales Tax (reduced rate)', ratePct: 5, type: 'sales_tax', appliesTo: 'Essential goods', isActive: true, effectiveFrom: monthBounds(-12).start },
    { id: 'tax_3', name: 'Withholding tax — suppliers', ratePct: 4.5, type: 'withholding', appliesTo: 'Supplier payments', isActive: true, effectiveFrom: monthBounds(-6).start },
    { id: 'tax_4', name: 'Advance income tax', ratePct: 2.5, type: 'advance_tax', appliesTo: 'Imports', isActive: true, effectiveFrom: monthBounds(-6).start },
    { id: 'tax_5', name: 'Zero rated (exports)', ratePct: 0, type: 'sales_tax', appliesTo: 'Export sales', isActive: false, effectiveFrom: monthBounds(-3).start },
  ];

  const auditEvents: AdminAuditEvent[] = [
    {
      id: 'aud_1', at: `${shiftDay(-6)}T09:15:00.000Z`, actor: 'Sana Kamal', action: 'admin.user.role_changed', entity: 'admin_user', entityId: 'usr_6',
      before: { Role: 'Data Entry Clerk' }, after: { Role: 'Accountant' },
      summary: 'Rabia Noor moved from Data Entry Clerk to Accountant.',
    },
    {
      id: 'aud_2', at: `${shiftDay(-5)}T12:40:00.000Z`, actor: 'Imran Qureshi', action: 'admin.tax.updated', entity: 'tax_rate', entityId: 'tax_3',
      before: { Rate: '4%' }, after: { Rate: '4.5%' },
      summary: 'Withholding tax on supplier payments raised from 4% to 4.5%.',
    },
    {
      id: 'aud_3', at: `${shiftDay(-4)}T10:05:00.000Z`, actor: 'Sana Kamal', action: 'accounts.period.closed', entity: 'fiscal_period', entityId: `fp_${monthBounds(-1).period}`,
      before: { Status: 'Open' }, after: { Status: 'Closed' },
      summary: `${monthLabel(monthBounds(-1).period)} closed after all journals were posted.`,
    },
    {
      id: 'aud_4', at: `${shiftDay(-3)}T15:25:00.000Z`, actor: 'Bilal Ahmed', action: 'accounts.bank.matched', entity: 'bank_statement_line', entityId: 'stl_bank_hbl_1',
      before: { Matched: 'No' }, after: { Matched: 'Yes' },
      summary: 'HBL statement line matched to its ledger entry.',
    },
    {
      id: 'aud_5', at: `${shiftDay(-2)}T11:55:00.000Z`, actor: 'Imran Qureshi', action: 'admin.user.invited', entity: 'admin_user', entityId: 'usr_5',
      before: null, after: { Name: 'Hamza Tariq', Role: 'Data Entry Clerk', Status: 'Invited' },
      summary: 'Hamza Tariq invited as Data Entry Clerk for Rawalpindi Branch.',
    },
  ];

  const uploads: AdminUpload[] = [
    { id: 'upl_1', fileName: 'hbl-statement-oct.csv', type: 'text/csv', sizeBytes: 48213, validation: 'valid', validationMessage: 'Accepted for processing.', uploadedBy: 'Bilal Ahmed', uploadedAt: `${shiftDay(-8)}T10:00:00.000Z` },
    { id: 'upl_2', fileName: 'meezan-statement-nov.pdf', type: 'application/pdf', sizeBytes: 182400, validation: 'valid', validationMessage: 'Accepted for processing.', uploadedBy: 'Bilal Ahmed', uploadedAt: `${shiftDay(-4)}T09:20:00.000Z` },
    { id: 'upl_3', fileName: 'chart-import.xlsx', type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', sizeBytes: 20480, validation: 'valid', validationMessage: 'Accepted for processing.', uploadedBy: 'Sana Kamal', uploadedAt: `${shiftDay(-3)}T13:45:00.000Z` },
    { id: 'upl_4', fileName: 'receipts-tool.exe', type: 'application/x-msdownload', sizeBytes: 900000, validation: 'invalid', validationMessage: 'File type application/x-msdownload is not allowed. Upload CSV, PDF, XLSX, PNG or JPEG.', uploadedBy: 'Hamza Tariq', uploadedAt: `${shiftDay(-1)}T16:35:00.000Z` },
  ];

  return {
    journals,
    bankAccounts,
    bankStatementLines,
    fiscalPeriods,
    adminUsers,
    adminRoles,
    branches,
    taxRates,
    auditEvents,
    uploads,
  };
}

let store: AccountsStore = buildStore();

function createAccountsModel(): AccountsModel {
  const ledger = deriveLedger(store.journals);
  const bankLedgerLines = deriveBankLedgerLines(ledger, store.bankAccounts, store.bankStatementLines);
  const leafBalances = new Map<string, number>();
  for (const entry of ledger) leafBalances.set(entry.accountId, entry.runningBalance);
  const balanceFor = (accountId: string): number => {
    const account = CHART_BY_ID.get(accountId);
    if (!account) return 0;
    if (!account.isGroup) return leafBalances.get(accountId) ?? 0;
    return account.children.reduce((sum, childId) => sum + balanceFor(childId), 0);
  };
  const chartOfAccounts: ChartAccount[] = CHART_BASE.map((account) => ({ ...account, balance: balanceFor(account.id) }));
  const fiscalPeriods: FiscalPeriod[] = store.fiscalPeriods.map((period) => ({
    ...period,
    blockers: period.status === 'open' ? periodBlockers(store.journals, store.bankStatementLines, period.period) : [],
  }));
  return clone({
    generatedAt: TODAY_KEY,
    company: COMPANY,
    chartOfAccounts,
    journals: store.journals,
    ledger,
    bankAccounts: store.bankAccounts,
    bankStatementLines: store.bankStatementLines,
    bankLedgerLines,
    fiscalPeriods,
    adminUsers: store.adminUsers,
    adminRoles: store.adminRoles,
    branches: store.branches,
    taxRates: store.taxRates,
    auditEvents: store.auditEvents,
    uploads: store.uploads,
  });
}

export const ALL_ACCOUNTS_SCOPE: AccountsScope = { permissions: ['*'], branchIds: [], label: 'Full access' };

export function accountsScopeFromPermissions(permissions: string[]): AccountsScope {
  const branchIds = permissions
    .filter((permission) => permission.startsWith('accounts.scope.branch.'))
    .map((permission) => permission.slice('accounts.scope.branch.'.length));
  const label = permissions.includes('*')
    ? 'Full access'
    : `${permissions.length} permission${permissions.length === 1 ? '' : 's'}`;
  return { permissions: [...permissions], branchIds, label };
}

function scopeAllows(scope: AccountsScope, permission: string): boolean {
  if (scope.permissions.includes('*')) return true;
  if (scope.permissions.includes(permission)) return true;
  const family = permission.split('.')[0] ?? '';
  return scope.permissions.includes(`${family}.*`);
}

function requirePermission(scope: AccountsScope, permission: string): void {
  guard(scopeAllows(scope, permission), 'PERMISSION_DENIED', `Missing permission ${permission}.`);
}

function scopedJournals(model: AccountsModel, scope: AccountsScope): Journal[] {
  if (!scope.branchIds.length) return model.journals;
  return model.journals.filter((journal) => scope.branchIds.includes(journal.branchId));
}

function scopedLedger(model: AccountsModel, scope: AccountsScope): LedgerEntry[] {
  if (!scope.branchIds.length) return model.ledger;
  return model.ledger.filter((entry) => scope.branchIds.includes(entry.branchId));
}

function finalBalance(entries: LedgerEntry[], accountId: string): number {
  let balance = 0;
  for (const entry of entries) {
    if (entry.accountId === accountId) balance = entry.runningBalance;
  }
  return balance;
}

interface OpenItem {
  date: string;
  remaining: number;
}

function openItems(journals: Journal[], accountId: string): OpenItem[] {
  const items: OpenItem[] = [];
  const posted = journals
    .filter((journal) => journal.status === 'posted')
    .sort((a, b) => a.date.localeCompare(b.date) || a.number.localeCompare(b.number));
  for (const journal of posted) {
    for (const line of journal.lines) {
      if (line.account_id !== accountId) continue;
      if (line.debit > 0) items.push({ date: journal.date, remaining: line.debit });
      if (line.credit > 0) {
        let toSettle = line.credit;
        for (const item of items) {
          if (toSettle <= 0) break;
          if (item.remaining <= 0) continue;
          const applied = Math.min(item.remaining, toSettle);
          item.remaining -= applied;
          toSettle -= applied;
        }
      }
    }
  }
  return items.filter((item) => item.remaining > 0);
}

function ageingFor(items: OpenItem[]): { total: number; buckets: Array<{ bucket: string; amount: number }> } {
  const buckets = [
    { bucket: '0–30 days', amount: 0 },
    { bucket: '31–60 days', amount: 0 },
    { bucket: '61–90 days', amount: 0 },
    { bucket: 'Over 90 days', amount: 0 },
  ];
  for (const item of items) {
    const age = daysSince(item.date);
    const index = age <= 30 ? 0 : age <= 60 ? 1 : age <= 90 ? 2 : 3;
    const bucket = buckets[index];
    if (bucket) bucket.amount += item.remaining;
  }
  return { total: items.reduce((sum, item) => sum + item.remaining, 0), buckets };
}

export function buildDashboard(model: AccountsModel, scope: AccountsScope): AccountsDashboard {
  const entries = scopedLedger(model, scope);
  const journals = scopedJournals(model, scope);
  const cashInHand = CASH_ACCOUNT_IDS.reduce((sum, accountId) => sum + finalBalance(entries, accountId), 0);
  const banks = model.bankAccounts.map((bank) => ({
    bankAccountId: bank.id,
    name: bank.name,
    balance: finalBalance(entries, bank.accountId),
  }));
  const bankTotal = banks.reduce((sum, bank) => sum + bank.balance, 0);
  const periods = Array.from({ length: 13 }, (_, index) => monthBounds(index - 12).period);
  const pnlMonthly = periods.map((period) => {
    const monthEntries = entries.filter((entry) => entry.period === period);
    const revenue = monthEntries
      .filter((entry) => entry.accountType === 'revenue')
      .reduce((sum, entry) => sum + entry.credit - entry.debit, 0);
    const expenses = monthEntries
      .filter((entry) => entry.accountType === 'expense')
      .reduce((sum, entry) => sum + entry.debit - entry.credit, 0);
    return { period, label: monthLabel(period), revenue, expenses, net: revenue - expenses };
  });
  const arAgeing = ageingFor(openItems(journals, AR_ACCOUNT_ID));
  const apAgeing = ageingFor(openItems(journals, AP_ACCOUNT_ID));
  const currentPeriod = monthBounds(0).period;
  const current = model.fiscalPeriods.find((period) => period.period === currentPeriod) ?? model.fiscalPeriods[0];
  return {
    cashPosition: { cashInHand, bankTotal, total: cashInHand + bankTotal, banks },
    pnlMonthly,
    arAgeing,
    apAgeing,
    receivables: arAgeing.total,
    payables: apAgeing.total,
    draftJournals: journals.filter((journal) => journal.status === 'draft').length,
    periodStatus: {
      currentPeriodId: current ? current.id : '',
      currentPeriod,
      currentLabel: current ? current.label : monthLabel(currentPeriod),
      currentStatus: current ? current.status : 'open',
      blockers: current ? current.blockers : [],
      closedCount: model.fiscalPeriods.filter((period) => period.status === 'closed').length,
      openCount: model.fiscalPeriods.filter((period) => period.status === 'open').length,
      lockedCount: model.fiscalPeriods.filter((period) => period.status === 'locked').length,
    },
  };
}

export function buildLedger(model: AccountsModel, filters: LedgerFilters, scope: AccountsScope): LedgerEntry[] {
  let entries = scopedLedger(model, scope);
  if (filters.accountId) entries = entries.filter((entry) => entry.accountId === filters.accountId);
  if (filters.accountType) entries = entries.filter((entry) => entry.accountType === filters.accountType);
  if (filters.period) entries = entries.filter((entry) => entry.period === filters.period);
  if (filters.from) entries = entries.filter((entry) => entry.date >= (filters.from ?? ''));
  if (filters.to) entries = entries.filter((entry) => entry.date <= (filters.to ?? ''));
  const search = filters.q?.trim().toLowerCase();
  if (search) {
    entries = entries.filter((entry) =>
      [entry.accountName, entry.memo, entry.reference, entry.journalNumber]
        .some((value) => value.toLowerCase().includes(search)),
    );
  }
  return [...entries];
}

export function getRolePreview(roleName: string): RolePreview {
  const role = store.adminRoles.find(
    (item) => item.id === roleName || item.name.toLowerCase() === roleName.toLowerCase(),
  );
  guard(Boolean(role), 'ROLE_NOT_FOUND', `Role ${roleName} was not found.`);
  if (!role) throw new AccountsProviderError('ROLE_NOT_FOUND', `Role ${roleName} was not found.`);
  return {
    roleId: role.id,
    name: role.name,
    description: role.description,
    permissions: [...role.permissions],
    userCount: store.adminUsers.filter((user) => user.roleId === role.id).length,
    isSystem: role.isSystem,
  };
}

function resolveLines(input: JournalDraftInput): JournalLine[] {
  guard(input.lines.length > 0, 'INVALID_JOURNAL', 'A journal needs at least one line.');
  return input.lines.map((line, index) => {
    const account = CHART_BY_ID.get(line.account_id);
    guard(Boolean(account), 'ACCOUNT_NOT_FOUND', `Account ${line.account_id} was not found in the chart of accounts.`);
    if (!account) throw new AccountsProviderError('ACCOUNT_NOT_FOUND', `Account ${line.account_id} was not found.`);
    guard(!account.isGroup, 'ACCOUNT_NOT_POSTABLE', `${account.name} is a group account; post to one of its child accounts.`);
    guard(
      Number.isFinite(line.debit) && Number.isFinite(line.credit) && line.debit >= 0 && line.credit >= 0,
      'INVALID_AMOUNT',
      'Debit and credit must be zero or positive numbers.',
    );
    guard(!(line.debit > 0 && line.credit > 0), 'INVALID_LINE', 'A line cannot carry both a debit and a credit.');
    return {
      id: `line_${index + 1}`,
      account_id: account.id,
      account_name: account.name,
      debit: Math.round(line.debit),
      credit: Math.round(line.credit),
      memo: line.memo ?? '',
    };
  });
}

function recordAudit(entry: {
  actor: string;
  action: string;
  entity: string;
  entityId: string;
  before: Record<string, string> | null;
  after: Record<string, string> | null;
  summary: string;
}): void {
  store.auditEvents.unshift({
    id: `aud_${store.auditEvents.length + 1}`,
    at: new Date().toISOString(),
    ...entry,
  });
}

function permissionSummary(permissions: string[]): string {
  if (permissions.includes('*')) return 'All permissions (*)';
  const head = permissions.slice(0, 4).join(', ');
  return `${permissions.length} permission${permissions.length === 1 ? '' : 's'}: ${head}${permissions.length > 4 ? ', …' : ''}`;
}

const UPLOAD_TYPES = [
  'text/csv',
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-excel',
  'image/png',
  'image/jpeg',
];
const UPLOAD_MAX_BYTES = 5 * 1024 * 1024;

export const accountsProvider = {
  getModel(): AccountsEnvelope<AccountsModel> {
    const model = createAccountsModel();
    return envelope(model, model.journals.length);
  },

  getDashboard(scope: AccountsScope): AccountsEnvelope<AccountsDashboard> {
    return envelope(buildDashboard(createAccountsModel(), scope));
  },

  previewJournal(input: JournalDraftInput, scope: AccountsScope): AccountsEnvelope<{
    lines: JournalLine[];
    totalDebit: number;
    totalCredit: number;
    difference: number;
    balanced: boolean;
    period: string;
    periodStatus: FiscalPeriod['status'] | 'unknown';
    blockers: string[];
  }> {
    requirePermission(scope, 'accounts.journals.view');
    const lines = resolveLines(input);
    const totalDebit = lines.reduce((sum, line) => sum + line.debit, 0);
    const totalCredit = lines.reduce((sum, line) => sum + line.credit, 0);
    const period = periodOf(input.date);
    const fiscalPeriod = store.fiscalPeriods.find((item) => item.period === period);
    const periodStatus = fiscalPeriod ? fiscalPeriod.status : 'unknown';
    const blockers: string[] = [];
    if (periodStatus !== 'open') blockers.push(`Period ${period} is ${periodStatus}; only the open period accepts postings.`);
    if (totalDebit !== totalCredit) blockers.push(`Debits and credits differ by ${money(Math.abs(totalDebit - totalCredit))}.`);
    return envelope({
      lines,
      totalDebit,
      totalCredit,
      difference: totalDebit - totalCredit,
      balanced: totalDebit === totalCredit && totalDebit > 0,
      period,
      periodStatus,
      blockers,
    });
  },

  createJournal(input: JournalDraftInput, scope: AccountsScope): AccountsEnvelope<Journal> {
    requirePermission(scope, 'accounts.journals.create');
    const lines = resolveLines(input);
    guard(lines.length >= 2, 'INVALID_JOURNAL', 'A journal needs at least two lines.');
    const branchId = input.branchId ?? 'br_isb';
    guard(store.branches.some((branch) => branch.id === branchId), 'BRANCH_NOT_FOUND', `Branch ${branchId} was not found.`);
    const counter = store.journals.length + 1;
    const id = `jv_${counter}`;
    const date = input.date;
    const journal: Journal = {
      id,
      number: `JV-${date.slice(0, 4)}-${String(counter).padStart(4, '0')}`,
      date,
      period: periodOf(date),
      reference: input.reference?.trim() || `JV-REF-${counter}`,
      memo: input.memo?.trim() || '',
      branchId,
      status: 'draft',
      lines: lines.map((line, index) => ({ ...line, id: `${id}_line_${index + 1}` })),
    };
    store.journals.push(journal);
    const totals = journalTotals(journal);
    recordAudit({
      actor: 'Current user',
      action: 'accounts.journal.created',
      entity: 'journal',
      entityId: journal.id,
      before: null,
      after: {
        Number: journal.number,
        Date: journal.date,
        Lines: `${journal.lines.length} lines`,
        Debits: money(totals.debit),
        Credits: money(totals.credit),
        Status: 'Draft',
      },
      summary: `Created draft journal ${journal.number} for ${money(totals.debit)}.`,
    });
    return envelope(clone(journal));
  },

  postJournal(id: string, scope: AccountsScope): AccountsEnvelope<Journal> {
    requirePermission(scope, 'accounts.journals.post');
    const journal = store.journals.find((item) => item.id === id);
    guard(Boolean(journal), 'JOURNAL_NOT_FOUND', `Journal ${id} was not found.`);
    if (!journal) throw new AccountsProviderError('JOURNAL_NOT_FOUND', `Journal ${id} was not found.`);
    guard(journal.status === 'draft', 'JOURNAL_NOT_DRAFT', 'Only draft journals can be posted.');
    const fiscalPeriod = store.fiscalPeriods.find((item) => item.period === journal.period);
    guard(
      Boolean(fiscalPeriod) && fiscalPeriod?.status === 'open',
      'PERIOD_CLOSED',
      `Period ${journal.period} is ${fiscalPeriod ? fiscalPeriod.status : 'unknown'}; journals can only be posted into the open period.`,
    );
    const totals = journalTotals(journal);
    guard(
      totals.debit === totals.credit && totals.debit > 0,
      'UNBALANCED',
      `Journal ${journal.number} is unbalanced: debits ${money(totals.debit)}, credits ${money(totals.credit)}, difference ${money(Math.abs(totals.debit - totals.credit))}.`,
    );
    journal.status = 'posted';
    recordAudit({
      actor: 'Current user',
      action: 'accounts.journal.posted',
      entity: 'journal',
      entityId: journal.id,
      before: { Status: 'Draft' },
      after: { Status: 'Posted', Period: journal.period, Amount: money(totals.debit) },
      summary: `Posted journal ${journal.number} (${money(totals.debit)}) to ${journal.period}.`,
    });
    return envelope(clone(journal));
  },

  closePeriod(id: string, scope: AccountsScope): AccountsEnvelope<FiscalPeriod> {
    requirePermission(scope, 'accounts.fiscal_periods.close');
    const period = store.fiscalPeriods.find((item) => item.id === id);
    guard(Boolean(period), 'PERIOD_NOT_FOUND', `Fiscal period ${id} was not found.`);
    if (!period) throw new AccountsProviderError('PERIOD_NOT_FOUND', `Fiscal period ${id} was not found.`);
    guard(
      period.status === 'open',
      'PERIOD_CLOSED',
      `Period ${period.period} is ${period.status}; only the open period can be closed.`,
    );
    const blockers = periodBlockers(store.journals, store.bankStatementLines, period.period);
    guard(blockers.length === 0, 'PERIOD_BLOCKED', `Cannot close ${period.label}: ${blockers.join('; ')}.`);
    period.status = 'closed';
    recordAudit({
      actor: 'Current user',
      action: 'accounts.period.closed',
      entity: 'fiscal_period',
      entityId: period.id,
      before: { Status: 'Open', Blockers: 'None' },
      after: { Status: 'Closed' },
      summary: `Closed fiscal period ${period.label} (${period.period}).`,
    });
    return envelope(clone({ ...period, blockers: [] }));
  },

  matchBankLine(statementLineId: string, ledgerLineId: string, scope: AccountsScope): AccountsEnvelope<{
    statementLine: BankStatementLine;
    ledgerLine: BankLedgerLine;
  }> {
    requirePermission(scope, 'accounts.bank_accounts.match');
    const statementLine = store.bankStatementLines.find((item) => item.id === statementLineId);
    guard(Boolean(statementLine), 'STATEMENT_LINE_NOT_FOUND', `Statement line ${statementLineId} was not found.`);
    if (!statementLine) throw new AccountsProviderError('STATEMENT_LINE_NOT_FOUND', `Statement line ${statementLineId} was not found.`);
    const model = createAccountsModel();
    const ledgerLine = model.bankLedgerLines.find((item) => item.id === ledgerLineId);
    guard(Boolean(ledgerLine), 'LEDGER_LINE_NOT_FOUND', `Ledger line ${ledgerLineId} was not found.`);
    if (!ledgerLine) throw new AccountsProviderError('LEDGER_LINE_NOT_FOUND', `Ledger line ${ledgerLineId} was not found.`);
    guard(!statementLine.matchedLedgerLineId, 'ALREADY_MATCHED', 'That statement line is already matched.');
    guard(!ledgerLine.matchedStatementLineId, 'ALREADY_MATCHED', 'That ledger line is already matched to another statement line.');
    guard(
      statementLine.bankAccountId === ledgerLine.bankAccountId,
      'BANK_MISMATCH',
      'The statement line and ledger line belong to different bank accounts.',
    );
    guard(
      statementLine.amount === ledgerLine.amount,
      'AMOUNT_MISMATCH',
      `Statement amount ${money(statementLine.amount)} does not match ledger amount ${money(ledgerLine.amount)}.`,
    );
    statementLine.matchedLedgerLineId = ledgerLine.id;
    statementLine.status = 'matched';
    recordAudit({
      actor: 'Current user',
      action: 'accounts.bank.matched',
      entity: 'bank_statement_line',
      entityId: statementLine.id,
      before: { Matched: 'No' },
      after: { Matched: 'Yes', 'Ledger line': `${ledgerLine.journalNumber} · ${money(ledgerLine.amount)}` },
      summary: `Matched ${statementLine.description} (${money(statementLine.amount)}) to journal ${ledgerLine.journalNumber}.`,
    });
    const refreshed = createAccountsModel();
    return envelope({
      statementLine: clone(statementLine),
      ledgerLine: clone(refreshed.bankLedgerLines.find((item) => item.id === ledgerLine.id) ?? ledgerLine),
    });
  },

  unmatchBankLine(statementLineId: string, scope: AccountsScope): AccountsEnvelope<BankStatementLine> {
    requirePermission(scope, 'accounts.bank_accounts.match');
    const statementLine = store.bankStatementLines.find((item) => item.id === statementLineId);
    guard(Boolean(statementLine), 'STATEMENT_LINE_NOT_FOUND', `Statement line ${statementLineId} was not found.`);
    if (!statementLine) throw new AccountsProviderError('STATEMENT_LINE_NOT_FOUND', `Statement line ${statementLineId} was not found.`);
    guard(Boolean(statementLine.matchedLedgerLineId), 'NOT_MATCHED', 'That statement line is not matched.');
    const previousLedgerLineId = statementLine.matchedLedgerLineId ?? '';
    statementLine.matchedLedgerLineId = null;
    statementLine.status = 'unmatched';
    recordAudit({
      actor: 'Current user',
      action: 'accounts.bank.unmatched',
      entity: 'bank_statement_line',
      entityId: statementLine.id,
      before: { Matched: 'Yes', 'Ledger line': previousLedgerLineId },
      after: { Matched: 'No' },
      summary: `Unmatched ${statementLine.description} (${money(statementLine.amount)}) from its ledger line.`,
    });
    return envelope(clone(statementLine));
  },

  createAdminUser(input: { name: string; email: string; roleId: string; branchId?: string }, scope: AccountsScope): AccountsEnvelope<AdminUser> {
    requirePermission(scope, 'admin.users.create');
    const name = input.name.trim();
    const email = input.email.trim().toLowerCase();
    guard(name.length >= 2, 'INVALID_NAME', 'Enter a full name.');
    guard(/^\S+@\S+\.\S+$/.test(email), 'INVALID_EMAIL', 'Enter a valid email address.');
    guard(!store.adminUsers.some((user) => user.email === email), 'EMAIL_EXISTS', 'A user with that email already exists.');
    const role = store.adminRoles.find((item) => item.id === input.roleId);
    guard(Boolean(role), 'ROLE_NOT_FOUND', `Role ${input.roleId} was not found.`);
    if (!role) throw new AccountsProviderError('ROLE_NOT_FOUND', `Role ${input.roleId} was not found.`);
    const branchId = input.branchId ?? 'br_isb';
    guard(store.branches.some((branch) => branch.id === branchId), 'BRANCH_NOT_FOUND', `Branch ${branchId} was not found.`);
    const user: AdminUser = {
      id: `usr_${store.adminUsers.length + 1}`,
      name,
      email,
      roleId: role.id,
      roleName: role.name,
      branchId,
      status: 'invited',
      lastActiveAt: null,
    };
    store.adminUsers.push(user);
    recordAudit({
      actor: 'Current user',
      action: 'admin.user.invited',
      entity: 'admin_user',
      entityId: user.id,
      before: null,
      after: { Name: user.name, Email: user.email, Role: role.name, Status: 'Invited' },
      summary: `Invited ${user.name} as ${role.name}.`,
    });
    return envelope(clone(user));
  },

  setAdminUserStatus(id: string, status: AdminUser['status'], scope: AccountsScope): AccountsEnvelope<AdminUser> {
    requirePermission(scope, 'admin.users.update');
    const user = store.adminUsers.find((item) => item.id === id);
    guard(Boolean(user), 'USER_NOT_FOUND', `User ${id} was not found.`);
    if (!user) throw new AccountsProviderError('USER_NOT_FOUND', `User ${id} was not found.`);
    guard(['active', 'invited', 'suspended'].includes(status), 'INVALID_STATUS', 'Status must be active, invited or suspended.');
    const before = user.status;
    user.status = status;
    recordAudit({
      actor: 'Current user',
      action: 'admin.user.status_changed',
      entity: 'admin_user',
      entityId: user.id,
      before: { Status: before },
      after: { Status: status },
      summary: `${user.name} status changed from ${before} to ${status}.`,
    });
    return envelope(clone(user));
  },

  changeAdminUserRole(id: string, role: string, scope: AccountsScope): AccountsEnvelope<AdminUser> {
    requirePermission(scope, 'admin.users.update');
    const user = store.adminUsers.find((item) => item.id === id);
    guard(Boolean(user), 'USER_NOT_FOUND', `User ${id} was not found.`);
    if (!user) throw new AccountsProviderError('USER_NOT_FOUND', `User ${id} was not found.`);
    const targetRole = store.adminRoles.find(
      (item) => item.id === role || item.name.toLowerCase() === role.toLowerCase(),
    );
    guard(Boolean(targetRole), 'ROLE_NOT_FOUND', `Role ${role} was not found.`);
    if (!targetRole) throw new AccountsProviderError('ROLE_NOT_FOUND', `Role ${role} was not found.`);
    const before = user.roleName;
    user.roleId = targetRole.id;
    user.roleName = targetRole.name;
    recordAudit({
      actor: 'Current user',
      action: 'admin.user.role_changed',
      entity: 'admin_user',
      entityId: user.id,
      before: { Role: before },
      after: { Role: targetRole.name },
      summary: `${user.name} moved from ${before} to ${targetRole.name}.`,
    });
    return envelope(clone(user));
  },

  updateRolePermissions(roleId: string, permissions: string[], scope: AccountsScope): AccountsEnvelope<AdminRole> {
    requirePermission(scope, 'admin.roles.update');
    const role = store.adminRoles.find((item) => item.id === roleId);
    guard(Boolean(role), 'ROLE_NOT_FOUND', `Role ${roleId} was not found.`);
    if (!role) throw new AccountsProviderError('ROLE_NOT_FOUND', `Role ${roleId} was not found.`);
    const next = Array.from(new Set(permissions));
    if (!scope.permissions.includes('*')) {
      const missing = next.filter((permission) => !scope.permissions.includes(permission));
      guard(
        missing.length === 0,
        'PERMISSION_DELEGATION_DENIED',
        `You can only grant permissions you hold. Missing from your scope: ${missing.join(', ')}.`,
      );
    }
    const before = role.permissions;
    role.permissions = next;
    recordAudit({
      actor: 'Current user',
      action: 'admin.role.permissions_updated',
      entity: 'admin_role',
      entityId: role.id,
      before: { Permissions: permissionSummary(before) },
      after: { Permissions: permissionSummary(next) },
      summary: `Role ${role.name} permissions updated (${before.length} → ${next.length}).`,
    });
    return envelope(clone(role));
  },

  createBranch(input: { name: string; code: string; city: string; address?: string }, scope: AccountsScope): AccountsEnvelope<AdminBranch> {
    requirePermission(scope, 'admin.branches.create');
    const name = input.name.trim();
    const code = input.code.trim().toUpperCase();
    const city = input.city.trim();
    guard(name.length >= 2 && code.length >= 2 && city.length >= 2, 'INVALID_BRANCH', 'Enter a branch name, code and city.');
    guard(!store.branches.some((branch) => branch.code === code), 'BRANCH_EXISTS', `Branch code ${code} already exists.`);
    const branch: AdminBranch = {
      id: `br_${code.toLowerCase()}`,
      name,
      code,
      city,
      address: input.address?.trim() || '',
      isPrimary: false,
      status: 'active',
    };
    store.branches.push(branch);
    recordAudit({
      actor: 'Current user',
      action: 'admin.branch.created',
      entity: 'admin_branch',
      entityId: branch.id,
      before: null,
      after: { Name: branch.name, Code: branch.code, City: branch.city },
      summary: `Created branch ${branch.name} (${branch.code}) in ${branch.city}.`,
    });
    return envelope(clone(branch));
  },

  createTaxRate(input: { name: string; ratePct: number; type?: TaxRate['type']; appliesTo?: string }, scope: AccountsScope): AccountsEnvelope<TaxRate> {
    requirePermission(scope, 'admin.tax.create');
    const name = input.name.trim();
    guard(name.length >= 2, 'INVALID_NAME', 'Enter a tax name.');
    guard(Number.isFinite(input.ratePct) && input.ratePct >= 0 && input.ratePct <= 100, 'INVALID_RATE', 'Tax rate must be between 0 and 100.');
    const type = input.type ?? 'sales_tax';
    guard(['sales_tax', 'withholding', 'advance_tax'].includes(type), 'INVALID_TYPE', 'Tax type must be sales_tax, withholding or advance_tax.');
    const taxRate: TaxRate = {
      id: `tax_${store.taxRates.length + 1}`,
      name,
      ratePct: input.ratePct,
      type,
      appliesTo: input.appliesTo?.trim() || 'General',
      isActive: true,
      effectiveFrom: TODAY_KEY,
    };
    store.taxRates.push(taxRate);
    recordAudit({
      actor: 'Current user',
      action: 'admin.tax.created',
      entity: 'tax_rate',
      entityId: taxRate.id,
      before: null,
      after: { Name: taxRate.name, Rate: `${taxRate.ratePct}%`, Type: taxRate.type },
      summary: `Created tax rate ${taxRate.name} at ${taxRate.ratePct}%.`,
    });
    return envelope(clone(taxRate));
  },

  addUpload(input: { fileName: string; type: string; sizeBytes: number; uploadedBy?: string }, scope: AccountsScope): AccountsEnvelope<AdminUpload> {
    requirePermission(scope, 'admin.uploads.create');
    const fileName = input.fileName.trim();
    guard(fileName.length > 0, 'INVALID_FILE', 'Enter a file name.');
    let validation: AdminUpload['validation'] = 'valid';
    let validationMessage = 'Accepted for processing.';
    if (!UPLOAD_TYPES.includes(input.type)) {
      validation = 'invalid';
      validationMessage = `File type ${input.type} is not allowed. Upload CSV, PDF, XLSX, PNG or JPEG.`;
    } else if (!Number.isFinite(input.sizeBytes) || input.sizeBytes <= 0) {
      validation = 'invalid';
      validationMessage = 'File is empty.';
    } else if (input.sizeBytes > UPLOAD_MAX_BYTES) {
      validation = 'invalid';
      validationMessage = `File is ${(input.sizeBytes / (1024 * 1024)).toFixed(1)} MB; the limit is 5 MB.`;
    }
    const upload: AdminUpload = {
      id: `upl_${store.uploads.length + 1}`,
      fileName,
      type: input.type,
      sizeBytes: input.sizeBytes,
      validation,
      validationMessage,
      uploadedBy: input.uploadedBy?.trim() || 'Current user',
      uploadedAt: new Date().toISOString(),
    };
    store.uploads.unshift(upload);
    recordAudit({
      actor: upload.uploadedBy,
      action: 'admin.upload.added',
      entity: 'admin_upload',
      entityId: upload.id,
      before: null,
      after: {
        File: upload.fileName,
        Type: upload.type,
        Size: `${(upload.sizeBytes / 1024).toFixed(0)} KB`,
        Validation: validation === 'valid' ? 'Valid' : 'Invalid',
      },
      summary: validation === 'valid'
        ? `Uploaded ${upload.fileName} (${(upload.sizeBytes / 1024).toFixed(0)} KB).`
        : `Rejected ${upload.fileName}: ${validationMessage}`,
    });
    return envelope(clone(upload));
  },

  reset(): AccountsEnvelope<AccountsModel> {
    store = buildStore();
    const model = createAccountsModel();
    return envelope(model, model.journals.length);
  },
};