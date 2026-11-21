# F2 stage report — Platform console

- **Stage:** F2 — Platform console
- **Status:** DONE
- **Date:** 2026-11-21
- **Implementation commit:** `78bbff1` (`feat: build F2 platform console`)
- **Report path:** `docs/reports/STAGE_2_REPORT.md`
- **Scope:** frontend-only platform console and platform-override preview. No server code, migration, API contract or workspace stage screens beyond the override preview were changed.

## Checklist evidence

- [x] **Platform overview** — redesigned and verified.
  - Recomputed MRR/client/module KPIs come from `src/data/platformModel.ts`.
  - Recent provisioning and access activity render from the same model.
  - Screenshot: `docs/ui/f2-platform-overview-1440.png`, `docs/ui/f2-platform-overview-390.png`.
- [x] **Clients** — redesigned and verified.
  - Searchable/filterable client grid, side drawer with administrator and module access entry points.
  - Browser gate opens Northwind Studios from the grid and starts Inspect mode.
  - Screenshot: `docs/ui/f2-clients-1440.png`, `docs/ui/f2-clients-390.png`.
- [x] **Module catalog** — redesigned and verified.
  - Catalog shows version, category, rollout and availability from the provider.
  - Screenshot: `docs/ui/f2-modules-1440.png`, `docs/ui/f2-modules-390.png`.
- [x] **All modules** — redesigned and verified.
  - Cross-client module instances expose Inspect and Support entry points.
  - Screenshot: `docs/ui/f2-module-instances-1440.png`, `docs/ui/f2-module-instances-390.png`.
- [x] **Provisioning** — redesigned and verified.
  - Failed job shows attempt 4/5, step timeline and Retry; retry advances to 5/5 and moves the job to running.
  - Browser gate verifies the retry path; unit test verifies jobs never exceed five attempts.
  - Screenshot: `docs/ui/f2-provisioning-1440.png`, `docs/ui/f2-provisioning-390.png`.
- [x] **Plans and usage** — redesigned and verified.
  - Plan summaries derive clients and MRR; usage history has 12 months with readable labels.
  - Screenshot: `docs/ui/f2-plans-1440.png`, `docs/ui/f2-plans-390.png`.
- [x] **Access log** — redesigned and verified.
  - Inspect/Support sessions, reason, actor and elapsed time are visible.
  - Screenshot: `docs/ui/f2-access-log-1440.png`, `docs/ui/f2-access-log-390.png`.
- [x] **Audit trail** — redesigned and verified.
  - Before/after diffs and case-insensitive search are driven by the provider model.
  - Screenshot: `docs/ui/f2-audit-1440.png`, `docs/ui/f2-audit-390.png`.
- [x] **System health** — redesigned and verified.
  - Health, tenant DB status and worker health render from the mock model.
  - Screenshot: `docs/ui/f2-health-1440.png`, `docs/ui/f2-health-390.png`.
- [x] **Platform users** — redesigned and verified.
  - User list, role, status and invite control render from the provider model.
  - Screenshot: `docs/ui/f2-platform-users-1440.png`, `docs/ui/f2-platform-users-390.png`.

## Override behaviour

- Inspect mode starts with no reason form, shows a blue persistent banner, disables writes and exposes a read-only tooltip on attempted write actions.
- Support mode requires a typed reason before entry, shows an amber banner containing client, module, reason and elapsed time, and marks write actions `audited`.
- Exit returns to the platform console and clears the override session key `lilac-platform-override` held in `sessionStorage`.
- Browser gate covers both modes, including the write guard and Exit; axe reports no serious or critical violations on platform overview, provisioning and plans.

## Verification

| Check | Evidence |
| --- | --- |
| Typecheck | `npm run typecheck` passed (`npm run lint`/`tsc --noEmit` and `tsc -p tsconfig.server.json --noEmit`) |
| Unit/integration tests | `npm test` passed 66/66 |
| Security gates | `npm run security:gates` passed; `npm audit --omit=dev` found 0 vulnerabilities; secret scan clean, 251 files scanned |
| Build | `npm run build:all` passed; Vite reports the pre-existing large-chunk warning |
| Motion trace | `npm run test:motion` passed 4/4 against a production preview built with `VITE_MOTION_GALLERY=true` |
| F2 browser gate | `npm run test:f2` passed 5/5 against `http://localhost:3000`; no console or page errors |
| Screenshots | `npm run test:f2:screenshots` produced 24 PNGs in `docs/ui/` for 12 routes at 1440px and 390px |

Browser gate cases:

```text
✔ creates a client end to end through the wizard
✔ retries a failed provisioning job and advances its attempt count
✔ inspect mode blocks writes and exits back to the console
✔ support mode requires a typed reason and marks actions audited
✔ key platform screens have no serious axe violations
```

## Files changed in implementation commit `78bbff1`

- `package.json`
- `src/App.tsx`
- `src/index.css`
- `src/components/common/Ui.tsx`
- `src/components/shell/AppShell.tsx`
- `src/components/shell/Sidebar.tsx`
- `src/components/shell/TopBar.tsx`
- `src/components/shell/UserMenu.tsx`
- `src/lib/nav.ts`
- `src/pages/platform/PlatformPages.tsx`
- `src/components/platform/ClientWizard.tsx`
- `src/components/platform/OverrideBanners.tsx`
- `src/components/platform/ProvisioningTimeline.tsx`
- `src/context/PlatformOverrideContext.tsx`
- `src/data/platformModel.ts`
- `src/data/platformModel.test.ts`
- `src/data/provider.ts`
- `src/pages/workspace/OverrideWorkspacePreview.tsx`
- `tests/f2-helpers.mjs`
- `tests/f2-platform.spec.mjs`
- `tests/f2-screenshots.mjs`
- `docs/reports/motion-performance.json`
- 24 screenshots under `docs/ui/f2-*.png`

## Notes

- All platform screens read through `src/data/provider.ts`; no platform page calls `apiRequest` directly.
- The plan label `Scale` is used in the UI while the backend plan key is `Enterprise`; this is an intentional naming deviation for the frontend stage.
- Mock provider mutations are in-memory and reset on full browser reload; no persistence layer was introduced.
- Shared accessibility fixes applied in this stage: darker light-theme faint/success/warning/danger tokens, dark navy backgrounds for platform sidebar cards, and accessible names that include visible trigger text in `UserMenu` and `TopBar`.
- The F2 browser helper reads platform credentials from `F2_PLATFORM_EMAIL`, `F2_PLATFORM_PASSWORD` and `F2_PLATFORM_MFA_SECRET`; no credentials or MFA secrets are committed.
- No server, migration or API contract files were changed.
- F3–F7 remain not started. This stage stops here and waits for approval to proceed.
