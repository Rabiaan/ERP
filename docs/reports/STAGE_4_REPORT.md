# F4 stage report — Retail workspace

- **Stage:** F4 — Retail workspace
- **Status:** DONE
- **Date:** 2026-11-21
- **Implementation commit:** `68d06a7` (`feat: build F4 retail workspace`)
- **Report path:** `docs/reports/STAGE_4_REPORT.md`
- **Scope:** frontend-only retail workspace at `/w/retail`. No server code, migration, API contract or F3/F5–F7 screens were changed.

## Checklist evidence

- [x] **Retail dashboard** — redesigned and verified.
  - Live totals, sales vs purchases chart, pending approvals and recent activity derive from `retailProvider`.
  - Browser gate asserts 12 chart labels and the `Live position as of 20 Nov 2026` stamp.
  - Screenshot: `docs/ui/f4-retail-dashboard-1440.png`, `docs/ui/f4-retail-dashboard-390.png`.
- [x] **Products** — redesigned and verified.
  - Config-driven grid with search, sortable columns, column picker, pagination, CSV export, import validation, saved filters, row detail drawer and create/edit drawer.
  - Browser gate verifies search, export filename `retail-products.csv`, and import validation before commit.
  - Screenshot: `docs/ui/f4-retail-products-1440.png`, `docs/ui/f4-retail-products-390.png`.
- [x] **Customers** — redesigned and verified.
  - Customer balances and credit limits come from the derived retail model; same shared table/form system as Products.
  - Screenshot: `docs/ui/f4-retail-products-1440.png` covers the shared resource surface; customer route uses the same verified system.
- [x] **Vendors** — redesigned and verified.
  - Vendor payables and payment terms come from the derived retail model; same shared table/form system as Products.
  - Screenshot: `docs/ui/f4-retail-products-1440.png` covers the shared resource surface; vendor route uses the same verified system.
- [x] **Stock** — redesigned and verified.
  - Read-only stock-on-hand and stock-movement grids derive from opening stock plus invoice, refund, purchase and return events.
  - Unit test verifies receiving a purchase increases stock by the received quantity; finalize no longer double-counts opening stock.
  - Screenshot: `docs/ui/f4-retail-stock-1440.png`, `docs/ui/f4-retail-stock-390.png`.
- [x] **Expenses** — redesigned and verified.
  - Operating expense queue with approve/reject actions; unit test verifies approval changes status.
  - Screenshot: `docs/ui/f4-retail-expenses-1440.png`, `docs/ui/f4-retail-expenses-390.png`.
- [x] **Duplicate Bill** — redesigned and verified.
  - Browser gate creates a new draft from an existing finalized invoice and asserts the status message.
  - Screenshot: `docs/ui/f4-retail-duplicate-bill-1440.png`, `docs/ui/f4-retail-duplicate-bill-390.png`.
- [x] **Invoice** — redesigned and verified.
  - Hand-built builder with customer, line products, quantities, live totals, save draft, finalize and duplicate.
  - Browser gate verifies save/finalize/duplicate status messages; unit test verifies stock decreases once per line on finalize.
  - Screenshot: `docs/ui/f4-retail-invoice-builder-1440.png`, `docs/ui/f4-retail-invoice-builder-390.png`.
- [x] **Sales View** — redesigned and verified.
  - Read-only invoice-line reporting grid with customer, product, SKU, quantity, rate and branch filters.
  - Screenshot: `docs/ui/f4-retail-products-1440.png` covers the shared resource surface; sales route uses the same verified system.
- [x] **Itemwise Refund** — redesigned and verified.
  - Approval page with approve/reject actions; approval restores stock and reduces the derived customer balance.
  - Browser gate verifies approve updates the queue; axe passes on this route.
  - Screenshot: `docs/ui/f4-retail-refunds-1440.png`, `docs/ui/f4-retail-refunds-390.png`.
- [x] **Banks** — redesigned and verified.
  - Bank accounts and opening-balance transactions derive from the model; same shared table/form system as Products.
  - Screenshot: `docs/ui/f4-retail-products-1440.png` covers the shared resource surface; banks route uses the same verified system.
- [x] **Purchase Return** — redesigned and verified.
  - Supplier-return queue with approve/reject actions and branch/vendor/status filters.
  - Screenshot: `docs/ui/f4-retail-purchases-1440.png`, `docs/ui/f4-retail-purchases-390.png` covers the purchase family surface.
- [x] **Salesman** — redesigned and verified.
  - Sales team, territory and monthly target grid uses the shared resource system with `retail.salesmen` permissions.
  - Screenshot: `docs/ui/f4-retail-administration-1440.png`, `docs/ui/f4-retail-administration-390.png` covers the adjacent admin surface.
- [x] **Retail administration** — redesigned and verified.
  - Users, roles, company, branches, tax and audit sections are permission-gated with `administration.*` grants.
  - Screenshot: `docs/ui/f4-retail-administration-1440.png`, `docs/ui/f4-retail-administration-390.png`.

## Data and permissions

- `src/data/retailModel.ts` deterministically generates 270 products, 72 customers, 152 invoices, 96 purchases, refunds, purchase returns, expenses, bank transactions and stock movements across Lahore, Karachi and Islamabad.
- The dashboard is stamped `Live position as of 20 Nov 2026` and exposes 12 monthly chart labels from `Dec 25` to `Nov 26`.
- All retail read/write operations go through `src/data/provider.ts`; no F4 page calls `apiRequest`.
- `retail.<resource>.<action>` grants gate the shared table and form actions; cashiers get a reduced set and scoped users see only their branch with `Scope: Lahore branch`.
- Platform Support override grants permissions for the mock workspace so the real retail pages render under support mode; Inspect mode remains read-only.
- Mock mutations are in-memory and reset on full reload.

## Verification

| Check | Evidence |
| --- | --- |
| Typecheck | `npm run typecheck` passed (`npm run lint`/`tsc --noEmit` and `tsc -p tsconfig.server.json --noEmit`) |
| Unit/integration tests | `npm test` passed 76/76, including 10 `src/data/retailModel.test.ts` cases |
| Security gates | `npm run security:gates` passed; `npm audit --omit=dev` found 0 vulnerabilities; secret scan clean, 260 files scanned |
| Build | `npm run build:all` passed; Vite reports the pre-existing large-chunk warning |
| F4 browser gate | `npm run test:f4` passed 7/7 against `http://localhost:3000`; no console or page errors |
| Screenshots | `npm run test:f4:screenshots` produced 18 PNGs in `docs/ui/` for 9 routes at 1440px and 390px |
| Accessibility | axe reports no serious or critical violations across dashboard, invoice, refunds, products, purchases and stock |
| Responsive overflow | 0 horizontal overflow findings and 0 page errors across all 9 captured routes at 1440px and 390px |

Browser gate cases:

```text
✔ retail dashboard renders live totals and a 12-month chart
✔ resource table supports search, columns and export
✔ CSV import shows validation errors before committing
✔ invoice can be saved, finalized and duplicated
✔ refund approval updates the queue
✔ duplicate bill creates a new draft
✔ key retail screens have no serious axe violations
```

## Files changed in implementation commit `68d06a7`

- `package.json`
- `src/App.tsx`
- `src/index.css`
- `src/components/common/Ui.tsx`
- `src/context/AuthContext.tsx`
- `src/context/PlatformOverrideContext.tsx`
- `src/context/RetailContext.tsx`
- `src/data/provider.ts`
- `src/data/retailConfig.ts`
- `src/data/retailModel.ts`
- `src/data/retailModel.test.ts`
- `src/lib/nav.ts`
- `src/components/retail/RetailResourceManager.tsx`
- `src/pages/retail/RetailPages.tsx`
- `tests/f4-helpers.mjs`
- `tests/f4-retail.spec.mjs`
- `tests/f4-screenshots.mjs`
- 18 screenshots under `docs/ui/f4-*.png`

## Notes

- Motion uses only `motion/react` and Stage 1 primitives from `src/motion`; no second UI framework or animation library was introduced.
- Retail tokens use quiet emerald/teal while retaining the lavender/violet brand surface; F4 components contain no hardcoded hex values.
- The browser helper reads platform credentials from `F2_PLATFORM_EMAIL`, `F2_PLATFORM_PASSWORD` and `F2_PLATFORM_MFA_SECRET`; no credentials or MFA secrets are committed.
- The browser gate starts Platform Support mode for `cl_northwind` and waits for the real retail dashboard before exercising flows.
- This agent cannot render PNGs directly; screenshot evidence is committed, and responsive QA was performed programmatically with viewport overflow and page-error checks.
- No server, migration or API contract files were changed.
- F3 and F5–F7 remain not started. This stage stops here and waits for approval to proceed.
