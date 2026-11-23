# F6 stage report — Accounts workspace and Administration

- **Stage:** F6 — Accounts workspace and Admin area
- **Status:** DONE
- **Date:** 2026-11-24
- **Implementation commit:** `PENDING_FINAL_COMMIT`
- **Report path:** `docs/reports/STAGE_6_REPORT.md`
- **Scope:** frontend-only accounts workspace at `/w/accounts` and the shared workspace administration area. No server code, migration, API contract, or F3/F5/F7 screen was added to this stage.

## Checklist evidence

- [x] **Accounts dashboard** — redesigned and verified.
  - Cash hero and a 13-month chart derive from `accountsModel.ts`.
  - Browser gate: `accounts dashboard renders cash hero and a 13-month chart`.
  - Screenshots: `docs/ui/f6-accounts-dashboard-{1440,390}.png`.
- [x] **Chart of accounts** — redesigned and verified.
  - Tree expands and collapses groups; browser gate verifies both states.
  - Screenshots: `docs/ui/f6-accounts-chart-of-accounts-{1440,390}.png`.
- [x] **Journals** — redesigned and verified.
  - Unbalanced drafts are rejected with the exact difference; balanced drafts post and lock.
  - Browser gate covers the journal editor and GL drill-down.
  - Screenshots: `docs/ui/f6-accounts-journals-{1440,390}.png`, `docs/ui/f6-accounts-journal-editor-{1440,390}.png`.
- [x] **Ledgers** — redesigned and verified.
  - Ledger rows derive from posted lines with running balances; drill-down links to the source journal.
  - Screenshots: `docs/ui/f6-accounts-ledgers-{1440,390}.png`.
- [x] **Receivables** — redesigned and verified.
  - Open items are derived client-side from posted journals using FIFO allocation.
  - Screenshots: `docs/ui/f6-accounts-receivables-{1440,390}.png`.
- [x] **Payables** — redesigned and verified.
  - Open items use the same derived FIFO model as receivables.
  - Screenshots: `docs/ui/f6-accounts-payables-{1440,390}.png`.
- [x] **Banks** — redesigned and verified.
  - Bank accounts and statement lines are matched to ledger twins; unmatched and restored states are tested.
  - Screenshots: `docs/ui/f6-accounts-bank-reconciliation-{1440,390}.png`.
- [x] **Fiscal periods** — redesigned and verified.
  - Checklist blocks close while drafts remain and `PERIOD_CLOSED` blocks later posting.
  - Screenshots: `docs/ui/f6-accounts-fiscal-close-{1440,390}.png`.
- [x] **Admin users** — redesigned and verified.
  - Invite/role/status controls use shared form and table primitives; last-admin suspension is blocked in the UI.
  - Screenshots: `docs/ui/f6-accounts-admin-users-{1440,390}.png`.
- [x] **Admin roles and permissions** — redesigned and verified.
  - Resource-by-action matrix grants a permission and the preview reflects it.
  - Screenshots: `docs/ui/f6-accounts-admin-roles-{1440,390}.png`.
- [x] **Admin company profile** — redesigned and verified.
  - Legal identity fields, currency, city and tax registration are preloaded from the accounts model and save to a local status region.
  - Browser gate verifies defaults and saving; axe covers the route.
  - Screenshots: `docs/ui/f6-accounts-admin-company-{1440,390}.png`.
- [x] **Admin branches and warehouses** — redesigned and verified.
  - Branch rows and creation use `ResourceTable` and `ResourceForm`.
  - Screenshots: `docs/ui/f7-accounts-accounts-admin-branches-light-1440.png`, `docs/ui/f7-accounts-accounts-admin-branches-light-390.png`.
- [x] **Admin tax settings** — redesigned and verified.
  - Tax rates are created and listed with type and scope; no hardcoded colour values were added.
  - Screenshots: `docs/ui/f7-accounts-accounts-admin-tax-light-1440.png`, `docs/ui/f7-accounts-accounts-admin-tax-light-390.png`.
- [x] **Admin audit log** — redesigned and verified.
  - Human-readable before/after values are rendered through `AuditDiffViewer` and permission-gated.
  - Screenshots: `docs/ui/f6-accounts-admin-audit-{1440,390}.png`.
- [x] **Admin uploads** — additional shared-admin surface verified.
  - CSV uploads are accepted and executables are rejected with a visible message.
  - Screenshots: `docs/ui/f6-accounts-admin-uploads-{1440,390}.png`.

## Data and permissions

- `src/data/accountsModel.ts` deterministically generates a chart of accounts, journals, posted ledger lines, bank statements, tax rates, branches, roles, users and audit events.
- `accountsProvider` and `AccountsContext.tsx` own session-local mutations; no F6 screen calls `apiRequest`.
- `accounts.<resource>.<action>` and `admin.*` permissions gate screens and actions; disabled-module and forbidden states are covered by browser tests.
- Mock mutations are in-memory and reset on full reload.

## Verification

| Check | Evidence |
| --- | --- |
| Typecheck/lint | `npm run lint` passed (`tsc --noEmit`) after all F6/F7 source changes. |
| Model tests | `npx tsx --test --test-concurrency=1 "src/data/*.test.ts"` passed 28/28; `accountsModel.test.ts` covers balance, posting, period close, bank matching, delegation, ledger filtering and audit events. |
| Build | `npm run build` passed after all F6/F7 source changes. |
| F6 browser gate | `npm run test:f6` passed 13/13 against `http://localhost:3000`; no console or page errors. |
| Screenshots | `npm run test:f6:screenshots` produced 28 PNGs in `docs/ui/` at 1440px and 390px. |
| Accessibility | F7 axe sweep covers every accounts and admin route in light and dark at desktop and mobile widths. |
| Responsive overflow | F7 responsive sweep found 0 page-overflow failures across the required breakpoints. |

Browser gate cases:

```text
✔ accounts dashboard renders cash hero and a 13-month chart
✔ chart of accounts tree expands and collapses groups
✔ unbalanced journal blocks posting, balanced journal posts and locks
✔ general ledger drills into the source journal
✔ bank reconciliation matches a statement line to its ledger twin
✔ fiscal close shows the checklist and blocks while drafts remain
✔ role matrix grants a permission and the preview reflects it
✔ company profile shows workspace defaults and saves edits
✔ the last active administrator cannot be suspended
✔ uploads accept a CSV and reject an executable
✔ accounts module disabled state renders for clients without accounts
✔ administration denies users without the section permission
✔ key accounts screens have no serious axe violations
```

## Files changed

- `package.json`
- `src/App.tsx`
- `src/index.css`
- `src/lib/nav.ts`
- `src/data/provider.ts`
- `src/data/accountsModel.ts`
- `src/data/accountsModel.test.ts`
- `src/context/AccountsContext.tsx`
- `src/components/common/ResourceTable.tsx`
- `src/components/common/ResourceForm.tsx`
- `src/components/accounts/*`
- `src/components/admin/*`
- `src/pages/accounts/*`
- `src/pages/admin/*`
- `tests/f6-helpers.mjs`
- `tests/f6-accounts.spec.mjs`
- `tests/f6-screenshots.mjs`
- 28 screenshots under `docs/ui/f6-*.png`

## Notes

- Motion uses only `motion/react` and Stage 1 primitives; no second UI framework or animation library was introduced.
- Accounts and admin components use tokenized colours; dark-mode CTA contrast uses `text-on-brand` on light module-colour surfaces.
- The new `WorkspaceAdminPage` is used for accounts and school; `App.tsx` preserves `RetailAdminPage` for retail.
- COA add/edit is session-local UI state; AR/AP open items are derived client-side FIFO from journals; the last-admin guard is UI-side only.
- No server, migration or API contract files were changed.
- F3 and F5/F7 remain outside this stage. This stage stops here and waits for the next instruction.
