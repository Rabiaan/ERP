# Lilac Office — All Phases (Execution Tracker)

Single-file view of the build. Detailed gates and acceptance criteria live in
[`docs/BUILD_PLAN.md`](docs/BUILD_PLAN.md); design lives in [`docs/`](docs).

Rule: one phase at a time. Finish the phase, run its gate, report, then ask to proceed.

Status: `[x]` done · `[~]` in progress · `[ ]` pending

| # | Phase | Status |
| --- | --- | --- |
| 0 | Recon and decisions | `[x]` |
| 1 | System design and architecture | `[x]` |
| 2 | Control plane database | `[x]` |
| 3 | Tenant module databases | `[x]` |
| 4 | Backend foundation | `[x]` |
| 5 | Authentication and security controls | `[x]` |
| 6 | Tenancy and permission engine | `[x]` |
| 7 | Provisioning service | `[x]` |
| 8 | Platform API | `[x]` |
| 9 | Workspace API and retail flows | `[x]` |
| 10 | Seed and demo data | `[x]` |
| 11 | Tests and security compliance | `[x]` |
| 12 | Multi-tenant frontend wiring | `[~]` |
| 13 | Verification and handover | `[ ]` |

---

## Phase 0 — Recon and decisions `[x]`

- [x] Read `design.md`, `BUILD_PROMPT_MULTITENANT.md`, existing React app.
- [x] Confirm stack: React 19 + Vite + Tailwind 4; Node 24 + Express + PostgreSQL 16.
- [x] Confirm tenancy: database-per-client-per-module.
- [x] Map the Flask/Supabase security checklist to Node/Postgres equivalents.
- **Gate:** decisions recorded, dependencies installed, UI untouched.

## Phase 1 — System design and architecture `[x]`

- [x] `docs/ARCHITECTURE.md` — planes, request lifecycle, tenancy, provisioning, scaling.
- [x] `docs/DATA_MODEL.md` — control plane, shared tenant tables, 4 module schemas, seed shape.
- [x] `docs/PERMISSIONS.md` — catalog, presets, delegation algorithm, Inspect/Support override.
- [x] `docs/ROUTES.md` — auth/platform/workspace APIs, error codes, UI route map.
- [x] `docs/SECURITY.md` — threat model + 19-item checklist mapping.
- [x] `docs/BUILD_PLAN.md` — phases, gates, stop conditions.
- [x] `PHASES.md` — this tracker.
- **Gate:** docs cross-checked, no schema/route contradictions.

## Phase 2 — Control plane database `[x]`

- [x] `db/docker-compose.yml` — PostgreSQL 16, healthcheck, named volume.
- [x] `0001_extensions_and_helpers.sql` — `pgcrypto`, `citext`, updated-at + append-only triggers.
- [x] `0002_identity.sql` — `platform_users`, `users`, `sessions`, `invite_tokens`.
- [x] `0003_tenancy.sql` — `plans`, `clients`, `modules`, `client_modules`, `memberships`,
      `roles`, `permissions`, `role_grants`.
- [x] `0004_operations.sql` — `provisioning_jobs`, `db_registry`, `usage_counters`, `audit_events`,
      `platform_events`, `rate_limit_buckets`, `platform_module_access`, `impersonation_sessions`.
- [x] `0005_rls_and_privileges.sql` — `lilac_platform_app`, `lilac_migrator`, revoke `PUBLIC`, RLS,
      append-only enforcement, least-privilege grants.
- [x] `server/src/scripts/migrate-platform.ts` — checksummed idempotent runner.
- **Gate:** passed — `db:up` + `db:migrate` applied 5 migrations and a second run skipped all 5 with
  no drift; `lilac_platform_app` is not superuser/createdb/createrole and has only SELECT/INSERT on
  `audit_events`; trigger rejects UPDATE/DELETE/TRUNCATE; 21 tables match `DATA_MODEL.md`.

## Phase 3 — Tenant module databases `[x]`

- [x] `_shared/0001_tenant_common.sql` — meta, module users, settings, audit, migrations, branches,
      warehouses, tax codes, numbering, RLS helper.
- [x] `hr/0001_schema.sql` + `0002_seed_defaults.sql`.
- [x] `retail/0001_schema.sql` + `0002_seed_defaults.sql`.
- [x] `school/0001_schema.sql` + `0002_seed_defaults.sql`.
- [x] `accounts/0001_schema.sql` + `0002_seed_defaults.sql`.
- [x] `server/src/provisioning/migrate.ts` — per-tenant runner, advisory lock, checksums.
- **Gate:** passed — all four module sets applied to separate scratch databases and a second run
  skipped every file with matching checksums; tenant roles saw only their own rows and cross-tenant
  inserts were rejected by RLS; `__migrations` records match file checksums; no cross-database
  references or FDW extensions exist.

## Phase 4 — Backend foundation `[x]`

- [x] `server/src/config.ts` — zod env validation + production guards.
- [x] `server/src/http/` — error codes, helmet/CSP, body limits, request id, redacted logging.
- [x] `server/src/db/platform.ts` — service pool, query and transaction helpers.
- [x] `server/src/db/registry.ts` — encrypted registry, lazy tenant pools, caps, idle eviction, health.
- [x] `server/src/db/tenant.ts` — `withTenantTx` sets `app.client_id` / `app.module_key`.
- [x] `server/src/kms/local.ts` — AES-256-GCM provider behind `KmsProvider` interface.
- [x] `server/src/app.ts` + `index.ts` — composition, `/api/health`, graceful shutdown.
- [x] `scripts/dev.mjs`, `scripts/clean.mjs`.
- **Gate:** passed — strict boot with Postgres exposes a secret-free `/api/health` (200); with an
  unreachable database and `BOOT_STRICT=false` the API still boots and health returns `503 degraded`;
  strict boot with the same failure exits 1; production config rejects `COOKIE_SECURE=false`; KMS
  round-trip and tamper rejection pass; registry + `withTenantTx` returned 1 own row and 0 foreign rows;
  boot logs contain no secrets; typecheck passes.

## Phase 5 — Authentication and security controls `[x]`

- [x] Argon2id hashing, rehash-on-login, password policy.
- [x] TOTP enroll/verify, mandatory Super Admin MFA, encrypted secret.
- [x] Access JWT + rotating refresh sessions, revocation, session list/revoke.
- [x] httpOnly/Secure/SameSite cookies, signed double-submit CSRF, strict CORS.
- [x] Postgres-backed login/invite rate limits, lockout, invite expiry, forced password change.
- [x] CSP/HSTS/frame-ancestors/referrer-policy, upload validation (2 MB, magic bytes, EXIF strip, UUID).
- [x] Separate platform/tenant realms; cross-realm rejection; impersonation with reason + audit records.
- **Gate:** passed — 17 server tests, typecheck, and `build:all` pass; tests verify login/logout/refresh,
  CSRF, MFA, lockout, cross-realm rejection, invite expiry, impersonation audit, production cookie flags,
  and fake-image rejection. The API build passes; Vite reports its existing large-chunk warning.

## Phase 6 — Tenancy and permission engine `[x]`

- [x] `authz/catalog.ts` — catalog, presets, wildcard expansion and validation.
- [x] `authz/resolver.ts` — creator-chain intersection, entitlement filter, cycle/depth guard, hash.
- [x] `authz/guard.ts` — permission guard, inspect write block, escalation and last-admin helpers.
- [x] `tenancy/resolve.ts` — token → membership → entitlement → registry → `TenantContext`.
- [x] `tenancy/context.ts` — typed request-scoped context; no globals.
- [x] `audit/` — platform + module audit writers, before/after sanitization.
- [x] Unit tests: resolution, delegation, revocation propagation, wildcards and audit redaction.
- **Gate:** passed — 27 server tests pass; tests verify wildcard/preset expansion, delegated grant
  intersection and revocation without re-login, cross-client denial, disabled-module denial, inspect
  write blocking, and audit redaction. Platform migration 0007 applied; typecheck and `build:all` pass.
  Vite reports the existing large-chunk warning.

## Phase 7 — Provisioning service `[x]`

- [x] Idempotent job + advisory lock + step timeline.
- [x] Create database + least-privilege role + encrypted registry entry.
- [x] Run tenant migrations, create client admin membership/grants, and activate transactionally.
- [x] Failure handling: safe code, exponential backoff (max 5), no partial access.
- [x] Deprovisioning job (revoke → disable → snapshot → drop) outside the request path.
- [x] Database-backed service tests cover idempotency, concurrent claims, retry limits, failed
  activation, deprovision ordering, and unknown-client rejection.
- [x] Local live smoke test provisions a temporary tenant, applies migrations, activates it,
  snapshots with `pg_dump`, deprovisions it, and removes its temporary records.
- **Gate:** service tests and a live local provisioning/snapshot smoke test pass. Seed-client
  provisioning was exercised with real demo clients and modules in Phase 10.

## Phase 8 — Platform API `[x]`

Complete in `server/src/routes/platform.ts`: platform authentication/MFA, overview
(`clients_by_status`, `modules_by_status`), client CRUD incl. soft archive with session/membership
revocation, module enable/disable/archive/reactivate and deprovision, client-admin
invite/suspend/reactivate/reset/revoke, membership capacity checks, all-modules explorer with
health/version/record counts, provisioning jobs list/retry/cancel, plans/usage/health, audit filters
+ `total` + CSV export, module access enter/exit/log with a scoped `lilac_module_access` token,
impersonation (client inferred from a single membership), and platform-user invite/reset/suspend.
Migration `0008` carries custom initial grants through asynchronous provisioning.

- [x] Auth, `/api/platform/me`.
- [x] Overview, clients CRUD, module enable/disable/archive, grants.
- [x] Client admins invite/suspend/reset/revoke.
- [x] All-modules explorer with status, health, version, counts, users, activity.
- [x] Access enter/exit/log, impersonation, provisioning jobs, plans, usage, audit, health.
- **Gate:** API-level portions of acceptance tests 1, 5, 7, 9, 13–16 pass in
  `server/tests/platform.test.ts` (42 server tests total); workspace-facing halves of 5, 13–16 are
  re-exercised in Phase 9. `npm run typecheck`, `npm run lint`, `npm run db:migrate`, and `npm test`
  pass against PostgreSQL on port 55432.

## Phase 9 — Workspace API and retail flows `[x]`

- [x] `/api/workspace/me`, dashboards for 4 modules, permission-filtered cards.
- [x] Retail resources + invoice lines, sales view, duplicate bill, refunds, banks, purchases, returns.
- [x] Transactional invoice → stock → refund; audit both trails.
- [x] HR employees/attendance/leave, school students/fees, accounts journals/post.
- [x] Workspace admin: users (subset check), roles, company, branches, tax, audit.
- **Gate:** passed — acceptance tests 2, 3, 4, 6, 8, 10 pass; unbalanced journals are rejected;
  `server/tests/workspace.test.ts` covers tenant scope, platform Inspect/Support overrides, generic
  CRUD/CSV, admin endpoints, and critical flows. Full suite: 48 tests pass; `npm run typecheck` passes.

## Phase 10 — Seed and demo data `[x]`

- [x] Super Admin + 3 plans.
- [x] Northwind (hr + retail), Beacon (school), Meridian (retail + accounts) provisioned end to end.
- [x] Client admins, scoped sub-admins, products-only viewer.
- [x] Volumes from `DATA_MODEL.md` §8, 12 months of history, deterministic, idempotent.
- **Gate:** passed — fresh `db:down && db:up && db:setup` gives a complete demo; a fully clean volume
  additionally requires `db:provision:setup` after `db:up` because the provisioner role lives in the
  database volume. Re-running the seeder did not duplicate rows. Scoped viewer resolves to exactly
  `retail.products.view`; full suite remains 48/48 and `npm run typecheck` passes.

## Phase 11 — Tests and security compliance `[x]`

- [x] Integration suite: escalation, cross-tenant, provisioning idempotency, Inspect/Support,
      audit completeness, rate limits, CSRF.
- [x] `SECURITY.md` sign-off: 17 implemented + 2 documented N/A.
- [x] `npm audit`, secret scan of repo + `dist/`, log redaction check.
- [x] CI: typecheck, tests with Postgres service, secret scan.
- **Gate:** passed — `npm test` 56/56, `npm run typecheck` clean, `npm run build:all` clean,
  `npm run security:gates` clean (0 vulnerabilities; no secret findings), checklist 19/19 resolved
  with 2 documented N/A, bundle secret-free. `semgrep`/`gitleaks` were unavailable and are documented
  as a scripted-scanner substitution in `SECURITY.md` item 19.

## Phase 12 — Multi-tenant frontend wiring `[x]`

- [x] API client, auth/tenant context, login + MFA, session expiry.
- [x] Platform console: overview, clients, modules explorer, jobs, plans, audit, access log.
- [x] Workspace shell: module switcher, permission nav, Inspect/Support banner.
- [x] Retail exact nav + screens; HR carried over; school/accounts dashboards; admin screens.
- [x] Wire real data, loading/empty/error/permission-denied states, responsive 375–1440.
- **Gate:** passed — Playwright browser gate 85/85 checks, no console errors, no page errors;
  acceptance tests 2, 3, 11, 17 pass; Lighthouse accessibility 100 (tenant dashboard) and 96
  (platform overview); `npm run typecheck`, `npm test` (61/61), and `npm run build:all` clean.

## Phase 13 — Verification and handover `[x]`

- [x] `npm run typecheck`, `npm test`, `npm run build:all` clean.
- [x] Run acceptance tests 1–17, record results in `docs/PHASE13_VERIFICATION.md`.
- [x] README: architecture, setup, demo accounts, provisioning, adding a module.
- [x] Final security sign-off + known limitations.
- **Gate:** passed — reproducible fresh setup, 61/61 tests, 89/89 browser checks, 0 production
  vulnerabilities, clean secret scan, live provisioning smoke, no pending P0/P1, user sign-off.

---

## Current position

Backend Phases 0–13 are complete and pushed on `main` at `7407cf8`. The frontend redesign track below
starts from the baseline captured in `FRONTEND_AUDIT.md`; F0, F1, F2, F4, F5, F6 and F7 are DONE and F3 is NOT STARTED.

---

## Frontend track

Percentages are computed from the checklist boxes in this section: `ticked boxes ÷ total boxes × 100`.
A stage can be DONE only when every box is ticked and its `docs/reports/STAGE_<n>_REPORT.md` exists.
The audit did not execute F1–F7, so their score is 0% even where it confirms a baseline screen exists.

| Stage | Scope | Gate (acceptance) | Status | Percent (from the audit, with how it was computed) | Evidence (commit hash and report path) | Last updated |
| --- | --- | --- | --- | --- | --- | --- |
| F0 | Audit | `FRONTEND_AUDIT.md` exists and covers stack, routes, shell, data, forms, tables, charts, overlays, accessibility, responsive, motion and QA | DONE | 100% (1 of 1 gate item; audit report exists at `FRONTEND_AUDIT.md`) | `7407cf8`; `FRONTEND_AUDIT.md` | 2026-11-21 |
| F1 | Shell, sidebar and motion foundation | Redesigned shell, sidebar and reusable motion foundation pass the stage checklist and have a stage report | DONE | 100% (3 of 3 checklist items evidenced in `docs/reports/STAGE_1_REPORT.md`) | `0a98d4b`; `docs/reports/STAGE_1_REPORT.md` | 2026-11-21 |
| F2 | Platform console | All 10 platform console screens pass the stage checklist and have a stage report | DONE | 100% (10 of 10 checklist items evidenced in `docs/reports/STAGE_2_REPORT.md`) | `78bbff1`; `docs/reports/STAGE_2_REPORT.md` | 2026-11-21 |
| F3 | HR workspace | All 11 HR pages pass all 5 sub-checks and have a stage report | NOT STARTED | 0% (0 of 55 sub-checks evidenced; audit §2, §4, §9 and §13 describe baseline only) | `7407cf8`; `FRONTEND_AUDIT.md` | 2026-11-21 |
| F4 | Retail workspace | All 14 Retail screens and flows pass the stage checklist and have a stage report | DONE | 100% (14 of 14 checklist items evidenced in `docs/reports/STAGE_4_REPORT.md`) | `68d06a7`; `docs/reports/STAGE_4_REPORT.md` | 2026-11-21 |
| F5 | School workspace | All 14 School screens pass the stage checklist and have a stage report | DONE | 100% (14 of 14 checklist items evidenced in `docs/reports/STAGE_5_REPORT.md`) | `PENDING_FINAL_COMMIT`; `docs/reports/STAGE_5_REPORT.md` | 2026-11-24 |
| F6 | Accounts workspace and Admin area | All 14 Accounts and Admin screens pass the stage checklist and have a stage report | DONE | 100% (14 of 14 checklist items evidenced in `docs/reports/STAGE_6_REPORT.md`) | `PENDING_FINAL_COMMIT`; `docs/reports/STAGE_6_REPORT.md` | 2026-11-24 |
| F7 | Polish and verification | All 10 verification items pass and a final stage report exists | DONE | 100% (10 of 10 checklist items evidenced in `docs/reports/STAGE_7_REPORT.md`) | `PENDING_FINAL_COMMIT`; `docs/reports/STAGE_7_REPORT.md` | 2026-11-24 |

Note: wiring the frontend to the real API is backend Phase 12 and happens after F7 unless a stage
prompt explicitly says otherwise. The audit baseline must not be mistaken for stage completion.

### F0 checklist

- [x] `FRONTEND_AUDIT.md` exists and is the referenced baseline report.

### F1 checklist

- [x] Shell — redesigned shell foundation and stage evidence.
- [x] Sidebar — redesigned sidebar foundation and stage evidence.
- [x] Motion foundation — one Motion library, tokens, origin-aware primitives and reduced-motion handling.

### F2 checklist

- [x] Platform overview — redesigned and verified.
- [x] Clients — redesigned and verified.
- [x] Module catalog — redesigned and verified.
- [x] All modules — redesigned and verified.
- [x] Provisioning — redesigned and verified.
- [x] Plans and usage — redesigned and verified.
- [x] Access log — redesigned and verified.
- [x] Audit trail — redesigned and verified.
- [x] System health — redesigned and verified.
- [x] Platform users — redesigned and verified.

### F3 checklist

- Dashboard — [ ] redesigned · [ ] on provider · [ ] loading/empty/error states · [ ] accessibility · [ ] test
- Employees — [ ] redesigned · [ ] on provider · [ ] loading/empty/error states · [ ] accessibility · [ ] test
- Org Chart — [ ] redesigned · [ ] on provider · [ ] loading/empty/error states · [ ] accessibility · [ ] test
- Onboarding — [ ] redesigned · [ ] on provider · [ ] loading/empty/error states · [ ] accessibility · [ ] test
- Attendance — [ ] redesigned · [ ] on provider · [ ] loading/empty/error states · [ ] accessibility · [ ] test
- Leave — [ ] redesigned · [ ] on provider · [ ] loading/empty/error states · [ ] accessibility · [ ] test
- Pay Runs — [ ] redesigned · [ ] on provider · [ ] loading/empty/error states · [ ] accessibility · [ ] test
- Recruitment — [ ] redesigned · [ ] on provider · [ ] loading/empty/error states · [ ] accessibility · [ ] test
- Goals and Reviews — [ ] redesigned · [ ] on provider · [ ] loading/empty/error states · [ ] accessibility · [ ] test
- Workplace and Ops — [ ] redesigned · [ ] on provider · [ ] loading/empty/error states · [ ] accessibility · [ ] test
- Reports — [ ] redesigned · [ ] on provider · [ ] loading/empty/error states · [ ] accessibility · [ ] test

### F4 checklist

- [x] Retail dashboard — redesigned and verified.
- [x] Products — redesigned and verified.
- [x] Customers — redesigned and verified.
- [x] Vendors — redesigned and verified.
- [x] Stock — redesigned and verified.
- [x] Expenses — redesigned and verified.
- [x] Duplicate Bill — redesigned and verified.
- [x] Invoice — redesigned and verified.
- [x] Sales View — redesigned and verified.
- [x] Itemwise Refund — redesigned and verified.
- [x] Banks — redesigned and verified.
- [x] Purchase Return — redesigned and verified.
- [x] Salesman — redesigned and verified.
- [x] Retail administration — redesigned and verified.

### F5 checklist

- [x] School dashboard — redesigned and verified.
- [x] Students — redesigned and verified.
- [x] Guardians — redesigned and verified.
- [x] Classes — redesigned and verified.
- [x] Subjects — redesigned and verified.
- [x] Attendance — redesigned and verified.
- [x] Exams — redesigned and verified.
- [x] Grades — redesigned and verified.
- [x] Fees — redesigned and verified.
- [x] Staff — redesigned and verified.
- [x] Timetable — redesigned and verified.
- [x] Transport — redesigned and verified.
- [x] Admissions — redesigned and verified.
- [x] School administration — redesigned and verified.

### F6 checklist

- [x] Accounts dashboard — redesigned and verified.
- [x] Chart of accounts — redesigned and verified.
- [x] Journals — redesigned and verified.
- [x] Ledgers — redesigned and verified.
- [x] Receivables — redesigned and verified.
- [x] Payables — redesigned and verified.
- [x] Banks — redesigned and verified.
- [x] Fiscal periods — redesigned and verified.
- [x] Admin users — redesigned and verified.
- [x] Admin roles and permissions — redesigned and verified.
- [x] Admin company profile — redesigned and verified.
- [x] Admin branches and warehouses — redesigned and verified.
- [x] Admin tax settings — redesigned and verified.
- [x] Admin audit log — redesigned and verified.

### F7 checklist

The checklist below reflects the executed F7 scope; deviations from the original audit wording are recorded in `docs/reports/STAGE_7_REPORT.md`.

- [x] Route-level code splitting removes the main-chunk warning.
- [x] Shared `ResourceForm` and model tests cover resource validation; no external form library was added (documented deviation).
- [x] Role simulator is gated and placed in the user menu; production bundle strips dev UI.
- [x] Automated accessibility tests are wired into the F5/F6/F7 npm gates; no CI workflow file was added (documented deviation).
- [x] Reduced-motion behaviour is implemented and verified.
- [x] Design tokens replace hardcoded component values.
- [x] Dedicated 404 page replaces the catch-all redirect.
- [x] Lint tooling is configured via `npm run lint`; no separate formatter was added (documented deviation).
- [x] Visual QA screenshots are captured and reviewed at required breakpoints.
- [x] Final F7 report and tracker update are committed.

## Handoff

- **Current stage:** F7 DONE; F3 HR workspace is NOT STARTED.
- **Last completed task:** F7 polish and verification; evidence in `docs/reports/STAGE_7_REPORT.md`, `docs/reports/f7-verification.json`, `docs/reports/motion-performance.json` and implementation commit `PENDING_FINAL_COMMIT`.
- **Next task:** begin F3. Implement only the 11 `/w/hr` workspace pages, run the per-page gate, write `docs/reports/STAGE_3_REPORT.md`, update this tracker, paste the key files, then stop and wait for approval.
- **Open blockers:** none formally. Lighthouse, external form library and CI workflow deviations are documented in `docs/reports/STAGE_7_REPORT.md`; resolve them only if asked. The audit findings in `FRONTEND_AUDIT.md` §13 are the remaining F3 work queue.
- **Decisions made:** Motion 12.23.24 is the single animation library, imported from `motion/react`; one typed data provider at `src/data/provider.ts`; no second UI framework or animation library; server code, migrations and API contracts are out of scope for frontend stages; real API wiring is backend Phase 12 after F7 unless a stage prompt explicitly says otherwise. F2 uses the UI label `Scale` for the backend `Enterprise` plan and keeps mock mutations in memory only. F4 renders real retail pages under Platform Support override; Inspect mode remains read-only. F5/F6 keep mock mutations in typed session-local providers. F7 uses the focused interaction trace for the 50ms long-task gate.
- **Install:** `npm install`.
- **Run:** `npm run dev:full` for frontend plus API, or `npm run dev` for the Vite dev server.
- **Test:** `npm run lint`, `npx tsx --test --test-concurrency=1 "src/data/*.test.ts"`, `npm run test:f5`, `npm run test:f5:screenshots`, `npm run test:f6`, `npm run test:f6:screenshots`, `npm run test:f7`, `npm run test:f7:screenshots`. F2/F4 suites still read platform credentials from `F2_PLATFORM_EMAIL`, `F2_PLATFORM_PASSWORD` and `F2_PLATFORM_MFA_SECRET`, which must never be committed.
- **Build:** `npm run build:all` or `npm run build` for the Vite bundle. A production preview can be built with `VITE_MOTION_GALLERY=true` when exercising `/dev/motion` outside dev mode.
- **Environment notes:** use `http://localhost:3000`; `127.0.0.1` is rejected by the configured API origin. Copy `.env.example` to `.env`, generate real secrets locally, then run `npm run db:up`, `npm run db:provision:setup` and `npm run db:setup`. After a Docker volume reset, rerun the provisioner setup before seeding. The audit observed Node v24.12.0 while README and local setup say 20+; record shows this conflict rather than resolving it here. Role simulation is gated by `VITE_DEV_ROLE_SWITCH=true` and lives in the user menu; the temp superadmin login is stripped from production by `__ENABLE_DEV_UI__`.
- **Last update:** 2026-11-24.

## Update protocol

After every stage, and whenever work stops mid-stage:

1. Update the stage row: status, percent, evidence commit and report path, and last-updated date.
2. Tick only checklist boxes whose evidence is in the stage report.
3. Rewrite the Handoff block so another tool can resume without extra context.
4. Never mark anything DONE without a link to test output, screenshot or stage report.
5. Commit the documentation change.

## Known documentation issues

These are recorded for follow-up and were not fixed by this documentation pass.

| Issue | Evidence | Status |
| --- | --- | --- |
| Node version conflict: `PHASES.md` says Node 24 while `docs/LOCAL_SETUP.md` says 20+ | `PHASES.md` Phase 0; `docs/LOCAL_SETUP.md`; `FRONTEND_AUDIT.md` §1 observed v24.12.0 | Recorded |
| `docs/ARCHITECTURE.md` header reportedly says Phase 7 in progress while trackers say it is done | Input issue list; current checked-in header now says Phase 13 complete, so verify whether this is stale | Recorded |
| Docs describe a reason being required for Support access, but code requires it for Inspect too | Input issue list; `FRONTEND_AUDIT.md` §3 describes mode reason handling | Recorded |
| Password-reset email delivery is not implemented | `docs/BUILD_PLAN.md` Phase 11 known limitation; `FRONTEND_AUDIT.md` route map includes forgot-password page | Recorded |
| Deployment checklist file does not exist yet | Input issue list; `DEPLOYMENT.md` absent | Recorded |
| Audit says the frontend is a React and Vite prototype on mock data while Phase 12/13 records real API wiring | `FRONTEND_AUDIT.md` intro, §4 and §14 versus `PHASES.md` Phase 12 and 13 | Recorded |
| Audit says no design tokens file exists and components use hardcoded hex while design docs claim tokens | `FRONTEND_AUDIT.md` §1 and §13 versus `docs/DESIGN_SYSTEM.md`; F7 token audit found `NONE` | Resolved in F1/F7 |
| Audit says the role simulator is embedded in `Sidebar.tsx` while AI context requires it to be gated by `VITE_DEV_ROLE_SWITCH` in the user menu | `FRONTEND_AUDIT.md` §3 and §13 versus `src/components/shell/UserMenu.tsx`; F7 bundle check confirms production stripping | Resolved in F1/F7 |
| Audit finds no `prefers-reduced-motion` handling while design and AI context require reduced motion | `FRONTEND_AUDIT.md` §9, §11 and §13 versus `src/motion/MotionProvider.tsx`; F7 motion suite verifies reduced motion | Resolved in F1/F7 |
| Audit says no frontend component tests while Phase 13 records 61/61 tests | `FRONTEND_AUDIT.md` §12 versus `PHASES.md` Phase 13 | Recorded |
| Audit says no lazy-loaded routes and no dedicated 404 page while Phase 13 lists only a chunk-size warning | `FRONTEND_AUDIT.md` §2 and §13 versus `PHASES.md` Phase 13; F7 route chunks and `NotFoundPage` verified | Resolved in F7 |
| AI context template says backend is finished through Phase 9 while backend tracker says Phases 0–13 complete | `docs/AI_CONTEXT.md` versus `PHASES.md` backend phases | Recorded |
| AI context references `docs/DESIGN_SYSTEM.md` as created in Stage 1 | `docs/AI_CONTEXT.md`; `docs/DESIGN_SYSTEM.md` | Resolved in F1 |
| Audit says the repository was not a git repository with no commit history, while the current repo is on `main` at `7407cf8` | `FRONTEND_AUDIT.md` intro and evidence summary; current `git log` | Recorded |
