# F5 stage report — School workspace

- **Stage:** F5 — School workspace
- **Status:** DONE
- **Date:** 2026-11-24
- **Implementation commit:** `PENDING_FINAL_COMMIT`
- **Report path:** `docs/reports/STAGE_5_REPORT.md`
- **Scope:** frontend-only school workspace at `/w/school`. No server code, migration, API contract, or F3/F6/F7 screen was added to this stage.

## Checklist evidence

- [x] **School dashboard** — redesigned and verified.
  - Enrolment hero, fee totals and snapshots derive from `schoolModel.ts`.
  - Browser gate: `school dashboard renders enrolment hero, fee totals and snapshots`.
  - Screenshots: `docs/ui/f5-school-dashboard-1440.png`, `docs/ui/f5-school-dashboard-390.png`.
- [x] **Students** — redesigned and verified.
  - Shared table with search, sort, pagination, row drawer, and profile link.
  - Browser gate verifies the student profile drawer grows from the row and links to the full profile.
  - Screenshots: `docs/ui/f5-school-students-{1440,390}.png`, `docs/ui/f5-school-student-profile-{1440,390}.png`, `docs/ui/f5-school-student-drawer-{1440,390}.png`.
- [x] **Guardians** — redesigned and verified through the shared resource system and `school.guardians.*` permissions.
  - Screenshots: `docs/ui/f5-school-guardians-{1440,390}.png`.
- [x] **Classes** — redesigned and verified through the shared resource system.
  - Screenshots: `docs/ui/f5-school-classes-{1440,390}.png`.
- [x] **Subjects** — redesigned and verified through the shared resource system.
  - Screenshots: `docs/ui/f5-school-subjects-{1440,390}.png`.
- [x] **Attendance** — redesigned and verified.
  - Register saves marks and undo restores the previous state.
  - Browser gate: `attendance register saves and undo restores the previous marks`.
  - Screenshots: `docs/ui/f5-school-attendance-{1440,390}.png`.
- [x] **Exams** — redesigned and verified through the shared resource system.
  - Screenshots: `docs/ui/f5-school-exams-{1440,390}.png`.
- [x] **Grades** — redesigned and verified through the shared resource system.
  - Screenshots: `docs/ui/f5-school-grades-{1440,390}.png`.
- [x] **Fees** — redesigned and verified across generation, invoices, payments and receipts.
  - Browser gates cover fee generation increasing outstanding balances and partial payment printing a receipt.
  - Screenshots: `docs/ui/f5-school-fee-generation-{1440,390}.png`, `docs/ui/f5-school-fee-invoices-{1440,390}.png`, `docs/ui/f5-school-fee-payments-{1440,390}.png`, `docs/ui/f5-school-payment-panel-{1440,390}.png`.
- [x] **Staff** — redesigned and verified through the shared resource system.
  - Screenshots: `docs/ui/f5-school-staff-{1440,390}.png`.
- [x] **Timetable** — redesigned and verified.
  - Grid renders periods for the selected class; browser gate verifies the period rows.
  - Screenshots: `docs/ui/f5-school-timetable-{1440,390}.png`.
- [x] **Transport** — redesigned and verified through the school resource surface.
  - Screenshots: `docs/ui/f5-school-transport-routes-{1440,390}.png`.
- [x] **Admissions** — redesigned and verified.
  - Browser gate verifies that moving an applicant to Enrolled creates a student record.
  - Screenshots: `docs/ui/f5-school-admissions-{1440,390}.png`, `docs/ui/f5-school-enroll-confirm-{1440,390}.png`.
- [x] **School administration** — redesigned and verified with permission gating.
  - Browser gates cover disabled-module and missing-permission states.
  - Screenshots: `docs/ui/f5-school-administration-{1440,390}.png` (captured in the F7 sweep), `docs/ui/f5-school-students-{1440,390}.png` for the shared admin resource system.

## Data and permissions

- `src/data/schoolModel.ts` builds a deterministic school dataset from a fixed seed; all school reads and mock writes go through `src/data/provider.ts`.
- `SchoolProvider` and `SchoolContext.tsx` own session-local mutations; no `apiRequest` calls were added to F5 screens.
- `school.<resource>.<action>` permissions gate table and form actions; disabled-module and forbidden states are covered by browser tests.
- Mock mutations are in-memory and reset on full reload.

## Verification

| Check | Evidence |
| --- | --- |
| Typecheck/lint | `npm run lint` passed (`tsc --noEmit`) after all F5/F7 source changes. |
| Data tests | `npx tsx --test --test-concurrency=1 "src/data/*.test.ts"` passed 28/28. |
| Build | `npm run build` passed after all F5/F7 source changes. |
| F5 browser gate | `npm run test:f5` passed 9/9 against `http://localhost:3000`; no console or page errors. |
| Screenshots | `npm run test:f5:screenshots` produced 38 PNGs in `docs/ui/` at 1440px and 390px. |
| Accessibility | F7 axe sweep covers every school route in light and dark at desktop and mobile widths. |
| Responsive overflow | F7 responsive sweep found 0 page-overflow failures across the required breakpoints. |

Browser gate cases:

```text
✔ school dashboard renders enrolment hero, fee totals and snapshots
✔ fee generation issues invoices and raises dashboard outstanding
✔ partial payment updates the invoice balance and prints a receipt
✔ moving an applicant to Enrolled creates a student record
✔ student profile drawer grows from the row and links to the full profile
✔ attendance register saves and undo restores the previous marks
✔ timetable grid renders periods for the selected class
✔ school screens show the module-disabled state when school is not enabled
✔ school screens deny access without the resource permission
```

## Files changed

- `package.json`
- `src/App.tsx`
- `src/index.css`
- `src/lib/nav.ts`
- `src/data/provider.ts`
- `src/data/schoolModel.ts`
- `src/data/schoolConfig.tsx`
- `src/context/SchoolContext.tsx`
- `src/components/common/ResourceTable.tsx`
- `src/components/common/ResourceForm.tsx`
- `src/components/school/*`
- `src/pages/school/*`
- `tests/f5-helpers.mjs`
- `tests/f5-school.spec.mjs`
- `tests/f5-screenshots.mjs`
- 38 screenshots under `docs/ui/f5-*.png`

## Notes

- Motion uses only `motion/react` and Stage 1 primitives; no second UI framework or animation library was introduced.
- School tokens use quiet teal while retaining the lavender/violet brand surface; F5 components contain no hardcoded hex values.
- Mock mutations are session-local and do not cross into the backend.
- No server, migration or API contract files were changed.
- F3 and F6/F7 remain outside this stage. This stage stops here and waits for the next instruction.
