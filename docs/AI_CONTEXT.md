# AI context: Lilac Office (read before every task)

## What this is
A multi-tenant ERP with two worlds: the Platform console (/platform, Super Admin only) and isolated client workspaces (/w/:module for hr, retail, school, accounts). Each client gets a separate database per enabled module.

## Status and boundaries
- The backend (Express + PostgreSQL) is finished through Phase 9 with passing tests. Do NOT modify server code, migrations or API contracts unless a task explicitly says so.
- The frontend is a React + Vite prototype on mock data. Stack: React 19.0.1 + React DOM 19.0.1, Vite 8.3.5 (`@vitejs/plugin-react` ^6.1.1, `@tailwindcss/vite` ^4.3.3), Tailwind CSS 4.3.3, react-router-dom 7.18.5, lucide-react 0.546.0, recharts 3.10.1, date-fns 4.4.0, motion 12.23.24, clsx 2.1.1, tailwind-merge 3.7.0, zod 4.6.7, TypeScript ^7.0.2, Node v24.12.0, @fontsource/inter and @fontsource/ibm-plex-sans, React context state (`AppContext`, `AuthContext`), custom fetch client (`src/api/client.ts`). Follow existing conventions. Never add a second UI framework or a second animation library.
- Plan and status: PHASES.md (Frontend track and Handoff). Latest audit: FRONTEND_AUDIT.md. Stage reports: docs/reports/. Design details: docs/DESIGN_SYSTEM.md (created in Stage 1).

## Design language: calm precision
- Canvas lavender (#F3F2FB range); primary violet (#6F5FD8 / #7B6CE0); black pill primary buttons; white cards with 1px #ECEAF7 borders and violet-tinted soft shadows; accents mint, sky, amber, pink.
- Plus Jakarta Sans for headings and big numbers, Inter for UI, tabular numerals. Sentence case everywhere.
- Every colour, radius, shadow, spacing and motion value is a token (CSS variables + Tailwind theme). No hardcoded hex in components.
- Avoid the generic-AI look: no ALL-CAPS eyebrow labels, no coloured left borders on cards, no tinted-square icon on every card, no "Explore ->" links, no grid of identical cards (vary scale and weight, one focal point per row), no decorative gradient washes except the hero, no raw JSON or placeholder text in the UI. Each page gets one signature moment.
- Light and dark themes, both supported.

## Data rules
- All data goes through ONE typed provider (src/data/provider.ts) that returns the real API envelope { data, meta } or { error: { code, message, details, request_id } }. Components never import mock data directly.
- One fixed "today" (Fri 20 Nov 2026) and one deterministic dataset. Every number on every screen is derived from it. Unit tests fail when numbers disagree.
- Currency PKR, shown compact ("Rs 16.85M") and in full ("Rs 16,850,000"). Pakistani names and realistic data.

## Permissions and access
- One helper can('hr.leave-requests.approve') gates every route, nav item and action. Permission grammar: namespace.resource.action, with wildcards.
- Designed 403 and "module not enabled" screens. Modules a client has not enabled do not appear.
- Super Admin override: Inspect is strictly read-only (persistent blue banner); Support requires a typed reason (persistent amber banner, actions audited).
- Role simulator exists ONLY when VITE_DEV_ROLE_SWITCH=true and lives inside the user menu.

## Motion rules
- Library: Motion 12.23.24 (package `motion`, import from `motion/react`). One library only.
- Motion must be origin-aware: things open from the element the user clicked and return to it on close; stacks fan out from and fold back into their position; lists close gaps when an item leaves and reinstate items at their original index on Undo.
- Glitch prevention: animate transform and opacity only; use layout animation only on small containers; layout="position" on text children; stable keys; never wrap a 100-row table in presence animation; interruptible springs so rapid clicks leave no half-state; restore focus to the origin on close; no ambient looping motion except a subtle live-status pulse.
- Reduced motion: opacity-only or instant. Durations 160/260/420ms; two spring presets (snappy, soft).

## Quality rules
- Every screen has a loading skeleton, a designed empty state and an error state with the request id.
- Keyboard accessible, visible focus, WCAG AA contrast, aria-live for toasts, focus trapping in dialogs and drawers.
- Responsive at 1440, 1280, 1024, 768 and 390 with no horizontal page scroll (wide tables scroll inside their own container).

## Security and hygiene
- Never print, log or commit secrets or passwords. Do not use or display the seed admin password. No mock credentials in production bundles.

## How to work
- Work in small slices. After each slice run lint, typecheck, tests and build and show real output. Look at Playwright screenshots of what you built and fix spacing, overflow and contrast before reporting. Commit per slice.
- Never say "done" for anything you did not run. At the end of a stage write docs/reports/STAGE_<n>_REPORT.md, update PHASES.md (table row, checklist, Handoff), paste the key files, then STOP and wait for me to say "proceed".
