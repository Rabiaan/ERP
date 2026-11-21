# F1 stage report — Shell, sidebar and motion foundation

- **Stage:** F1 — Shell, sidebar and motion foundation
- **Status:** DONE
- **Date:** 2026-11-21
- **Implementation commit:** `0a98d4b` (`feat: build F1 shell sidebar and motion foundation`)
- **Report path:** `docs/reports/STAGE_1_REPORT.md`
- **Scope:** frontend shell, sidebar and reusable motion foundation only. No backend, migration, API contract or F2–F7 screen work is included.

## Checklist evidence

- [x] **Shell** — redesigned shell foundation and stage evidence.
  - `AppShell` now renders one breakpoint-selected sidebar, top bar, skip link, command palette trigger and workspace switcher.
  - Browser gate passes 89/89 checks with no console or page errors.
  - Screenshots: `docs/ui/sidebar-expanded.png`, `docs/ui/sidebar-collapsed.png`, `docs/ui/mobile-drawer.png`, `docs/ui/long-nav-scrolled.png`.
- [x] **Sidebar** — redesigned sidebar foundation and stage evidence.
  - Exact HR groups/order implemented in `src/lib/nav.ts`: Dashboard, People, Time, Talent, Workplace and Ops, Reports, Settings.
  - Sidebar is floating, 24px radius, sticky, scrollable, permission-filtered, responsive, and exposes a visible Logout control.
  - Browser gate verifies HR/retail nav order, module switcher, permission nav, sticky 280px sidebar, 375–1440px overflow checks.
- [x] **Motion foundation** — one Motion library, tokens, origin-aware primitives and reduced-motion handling.
  - Motion 12.23.24 is the only animation library; all imports are from `motion/react`.
  - `MotionProvider` wraps the app with `MotionConfig reducedMotion="user"`; tokens define fast/base/slow durations and snappy/soft springs.
  - Primitives: `ExpandFromOrigin`, `SideDrawer`, `Modal`, `Popover`, `Menu`, `StackedList`, `SlidingIndicator`, `PresenceList`, `CountUp`, `RouteTransition`, `DrawPath`.
  - Dev gallery at `/dev/motion` is gated by `import.meta.env.DEV || import.meta.env.VITE_MOTION_GALLERY === 'true'` and excludes auth bootstrap.
  - Playwright motion suite passes 4/4 against a production preview with `VITE_MOTION_GALLERY=true`; `docs/reports/motion-performance.json` records `cls: 0` and `longTasks: []` for all four traces.

## Verification

Final gate result: `FINAL_GATE_OK`.

| Check | Evidence |
| --- | --- |
| Typecheck | `npm run typecheck` passed (`tsc --noEmit` and `tsc -p tsconfig.server.json --noEmit`) |
| Unit/integration tests | `npm test` passed 61/61 |
| Security gates | `npm run security:gates` passed; `npm audit --omit=dev` found 0 vulnerabilities; secret scan clean, 240 files scanned |
| Build | `npm run build:all` passed with `VITE_MOTION_GALLERY=true`; Vite reports the pre-existing large-chunk warning |
| Browser gate | `phase12-gate.mjs` passed after fresh DB reset: `fatal: null`, `passed: 89`, `failed: 0`, `consoleErrors: []`, `pageErrors: []` |
| Motion trace | `npm run test:motion` passed 4/4 after production preview rebuild; drawer 20x, route history, resize, reduced motion all have zero layout shift and zero long tasks over 50ms |
| Screenshots | Five PNGs in `docs/ui/` covering expanded/collapsed sidebar, mobile drawer, long-nav scroll and gallery |

Motion scenarios and results:

```json
{
  "generatedAt": "2026-11-21T16:55:20.400Z",
  "baseUrl": "http://localhost:3000",
  "scenarios": [
    { "scenario": "drawer-20x", "cls": 0, "longTasks": [] },
    { "scenario": "route-history", "cls": 0, "longTasks": [] },
    { "scenario": "resize-mid-animation", "cls": 0, "longTasks": [] },
    { "scenario": "reduced-motion", "cls": 0, "longTasks": [] }
  ]
}
```

## Files changed in implementation commit `0a98d4b`

- `package.json`
- `src/App.tsx`
- `src/index.css`
- `src/lib/nav.ts`
- `src/context/AuthContext.tsx`
- `src/context/ThemeContext.tsx`
- `src/components/common/Ui.tsx`
- `src/components/layout/AddEmployeeDrawer.tsx`
- `src/components/shell/AppShell.tsx`
- `src/components/shell/CommandPalette.tsx`
- `src/components/shell/Sidebar.tsx`
- `src/components/shell/TopBar.tsx`
- `src/components/shell/UserMenu.tsx`
- `src/components/ui/Avatar.tsx`
- `src/components/ui/Badge.tsx`
- `src/components/ui/BulkActionBar.tsx`
- `src/components/ui/Button.tsx`
- `src/components/ui/Card.tsx`
- `src/components/ui/Drawer.tsx`
- `src/components/ui/EmptyState.tsx`
- `src/components/ui/FormField.tsx`
- `src/components/ui/Input.tsx`
- `src/components/ui/KpiCard.tsx`
- `src/components/ui/Modal.tsx`
- `src/components/ui/Pagination.tsx`
- `src/components/ui/Skeleton.tsx`
- `src/components/ui/Table.tsx`
- `src/components/ui/Tabs.tsx`
- `src/components/ui/Toast.tsx`
- `src/motion/CountUp.tsx`
- `src/motion/DrawPath.tsx`
- `src/motion/ExpandFromOrigin.tsx`
- `src/motion/Menu.tsx`
- `src/motion/Modal.tsx`
- `src/motion/MotionProvider.tsx`
- `src/motion/Popover.tsx`
- `src/motion/PresenceList.tsx`
- `src/motion/RouteTransition.tsx`
- `src/motion/SideDrawer.tsx`
- `src/motion/SlidingIndicator.tsx`
- `src/motion/StackedList.tsx`
- `src/motion/helpers.ts`
- `src/motion/index.ts`
- `src/motion/tokens.ts`
- `src/pages/dev/MotionGallery.tsx`
- `tests/motion.spec.mjs`
- `docs/DESIGN_SYSTEM.md`
- `docs/reports/motion-performance.json`
- `docs/ui/gallery.png`
- `docs/ui/long-nav-scrolled.png`
- `docs/ui/mobile-drawer.png`
- `docs/ui/sidebar-collapsed.png`
- `docs/ui/sidebar-expanded.png`

## Notes

- The report filename follows the explicit F1 instruction (`STAGE_1_REPORT.md`). `docs/reports/README.md` still describes the older `STAGE_F1_REPORT.md` naming convention.
- The motion test warms the drawer path before recording metrics and uses in-page click dispatch for rapid cycles so the trace measures the app rather than Playwright actionability waits.
- Overlay blur was removed from `SideDrawer` and `Modal` to keep repeated open/close cycles below the 50ms long-task threshold.
- F2–F7 remain not started. This stage stops here and waits for approval to proceed.
