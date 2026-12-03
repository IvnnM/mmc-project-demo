# Tasks: PhilGEPS Procurement Tracker

**Input**: Design documents from `./spec.md` and `./plan.md`

**Prerequisites**: plan.md (required), spec.md (required for user stories)

**Tests**: Included per specification success criteria (SC-001 to SC-006)

**Organization**: Tasks are grouped by phase and user story for independent implementation. Phase order follows the constitution: QR flows are implemented and tested before the secondary Overview feature.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this belongs to (US1-US7)
- Include exact file paths in descriptions

---

## Phase 0: Setup & Foundation (Shared Infrastructure)

**Purpose**: Project initialization, data layer, and auth — must be complete before any user story

- [X] T001 Create `src/types/entities.ts` — TypeScript interfaces for Session, Project, Package, Item (including `projectId`), Delivery (including `confirmationToken`), StockTransaction
- [X] T002 Create `src/data/db.ts` — getCollection/saveCollection wrappers over localStorage
- [X] T003 Reconcile the existing React 19 + TypeScript + Vite setup with the plan: verify `package.json`, align source paths (`src/app/App.tsx`, `src/features/login/LoginPage.tsx`, `src/data/queries/items.ts`), and install only missing dependencies
- [X] T004 [P] [US1] Create `src/auth/AuthContext.tsx` — login, session, role switch, localStorage persistence
- [X] T005 [P] [US1] Create `src/auth/roles.ts` — define SuperAdmin and Viewer roles, permissions, and navigation/action guards
- [X] T006 [US1] Create `src/features/login/LoginPage.tsx` — login form with persistent session
- [X] T007 [US1] Add role-switch toggle in header/navbar component; persist the active role and hide/disable write actions in the authenticated app for Viewer, leaving the token-authorized public confirmation route unaffected
- [X] T008 [US1] Protect routes — redirect to login if no session, auto-redirect if already logged in

**Checkpoint**: Foundation ready — user can log in once, session persists on refresh, Super Admin/Viewer role switch works, and Viewer is read-only in authenticated app routes; the public confirmation route is token-authorized only.

---

## Phase 1: User Story 1 - Login & Role Switch (Priority: P1) 🎯 MVP

**Goal**: Single super admin logs in once, session persists, and the Super Admin/Viewer role switch works without re-login

**Independent Test**: Open app → enter credentials → verify session persists across page reloads → toggle role switch → verify role changes and Viewer is read-only in authenticated routes without re-login; verify the public confirmation route remains token-authorized

### Implementation for User Story 1

- [X] T009 [US1] Wire LoginPage into `src/app/App.tsx` routing with session guard
- [X] T010 [US1] Test: login with valid credentials → redirected to project list
- [X] T011 [US1] Test: refresh browser → session persists, still logged in
- [X] T012 [US1] Test: toggle SuperAdmin ↔ Viewer; verify authenticated write actions are blocked for Viewer, the token-authorized public confirmation route remains unaffected, and the role persists across refresh
- [X] T013 [US1] Add role-based route/action guards for all authenticated write operations (create/edit/delete, stock in/out, delivery confirmation from authenticated routes); keep the token-authorized public confirmation page outside role guards

**Checkpoint**: User Story 1 fully functional and testable independently.

---

## Phase 2: User Story 2 - Project Management (Priority: P1) 🎯 MVP

**Goal**: Create, read, update, delete, and filter procurement projects

**Independent Test**: Create a project → verify it appears in the list → edit it → verify changes persist → delete it → verify it's removed

### Implementation for User Story 2

- [X] T014 [US2] Create `src/features/projects/ProjectsPage.tsx` — project list table with columns (Ref No, Name, Agency, Contract Amount, ABC, Start Date, End Date, Status, Actions)
- [X] T015 [US2] Create project add/edit modal form (reuse AddProjectModal pattern from philgeps-demo)
- [X] T016 [US2] Add filters: status dropdown, agency dropdown, search text input, reset button
- [X] T017 [US2] Add pagination (Prev/Next, page size 10)
- [X] T018 [US2] Wire up projects CRUD: addProject, updateProject, deleteProject in queries; deleteProject must cascade to packages, items, deliveries, stock transactions, and confirmation photos as one operation
- [X] T019 [US2] Test: create project → appears in list
- [X] T020 [US2] Test: edit project → changes persist
- [X] T021 [US2] Test: delete project with dependent records → project and all dependent packages, items, deliveries, stock transactions, and photos are removed; no orphans remain
- [X] T022 [US2] Test: apply status filter → only matching projects shown

**Checkpoint**: User Story 2 fully functional — CRUD, filtering, and cascade deletion working with persistence and no orphan records.

---

## Phase 3: User Story 4 - Packages with Items (Priority: P1) 🎯 MVP

**Goal**: Create packages containing items, generate package QR code

**Independent Test**: Create a package → add items inside → verify package appears in list with items → verify QR code generated → verify item project ownership

### Implementation for User Story 4

- [X] T023 [US4] Create `src/data/queries/packages.ts` — CRUD for packages
- [X] T024 [US4] Create `src/data/queries/items.ts` — CRUD for items; derive and validate `projectId` from the parent package
- [X] T025 [US4] Create `src/features/packages/PackagesPage.tsx` — package list table
- [X] T026 [US4] Create package form: dimensions (width, height, length), link to project; enforce project ownership
- [X] T027 [US4] Add items inside package: name, unit, quantity, unit cost (inline in package form or separate item management)
- [X] T028 [US4] Generate QR code for each package using qr-code library (encode package ID)
- [X] T029 [US4] Display package QR on package detail page (downloadable/printable image)
- [X] T030 [US4] Test: create package with items → appears in package list with items and QR code
- [X] T031 [US4] Test: view package details → all items inside shown with quantities
- [X] T032 [US4] Test: item `projectId` must equal its package's `projectId`

**Checkpoint**: User Story 4 fully functional — packages with items, QR codes, and project ownership validated.

---

## Phase 4: User Story 5 - Deliveries (Priority: P1) 🎯 MVP

**Goal**: Create deliveries referencing packages, generate delivery QR code, status tracking

**Independent Test**: Create a delivery → select packages → verify it appears in deliveries list → update status → verify change reflects and cross-project packages are rejected

### Implementation for User Story 5

- [X] T033 [US5] Create `src/data/queries/deliveries.ts` — CRUD for deliveries
- [X] T034 [US5] Create `src/features/deliveries/DeliveriesPage.tsx` — delivery list table
- [X] T035 [US5] Add delivery form: expected date, status (Pending/In Transit/Delivered/Confirmed), select packages filtered to the delivery's project; reject cross-project packages
- [X] T036 [US5] Generate and store a URL-safe confirmation token with at least 128 bits of cryptographically secure randomness per delivery (per FR-011)
- [X] T037 [US5] Generate QR code for each delivery (encode delivery ID + confirmation token + link to confirmation page)
- [X] T038 [US5] Display delivery QR on delivery detail page (downloadable/printable)
- [X] T039 [US5] Update delivery progress % when delivery status changes to Delivered or Confirmed
- [X] T040 [US5] Test: create delivery with packages → appears with status "Pending"
- [X] T041 [US5] Test: update status to "Delivered" → progress increases; then "Confirmed" → progress does not decrease
- [X] T042 [US5] Test: delivery for Project A rejects packages from Project B

**Checkpoint**: User Story 5 fully functional — deliveries with packages, QR codes, tokens, and project ownership validated.

---

## Phase 5: User Story 6 - QR Inventory Transactions via Package QR (Priority: P1)

**Goal**: Scan package QR → auto-populate package + items → record stock in/out → update quantities

**Independent Test**: Scan a package QR → verify package and items auto-populate → record Stock In/Out → verify stock updated and cross-project references rejected

### Implementation for User Story 6

- [X] T043 [US6] Create `src/data/queries/stockTransactions.ts` — CRUD for stock transactions; derive `projectId` from the package and validate item/package/project consistency
- [X] T044 [US6] Create `src/features/qr-scan/QrScanPage.tsx` — camera-based QR scanner page
- [X] T045 [US6] Add fallback: manual QR code text input if camera permission denied
- [X] T046 [US6] On scan: look up package ID in localStorage, show package details + contained items
- [X] T047 [US6] Record Stock In: select item, enter quantity, update item quantity (+)
- [X] T048 [US6] Record Stock Out: select item, enter quantity, update item quantity (-), prevent if insufficient stock
- [X] T049 [US6] Test: scan package QR → package and items auto-populate
- [X] T050 [US6] Test: record Stock In 10 units → item stock increases by 10
- [X] T051 [US6] Test: record Stock Out 5 units → item stock decreases by 5
- [X] T052 [US6] Test: stock out exceeds available → insufficient stock warning, transaction blocked
- [X] T053 [US6] Test: stock transaction with mismatched package/item/project ids is rejected

**Checkpoint**: User Story 6 fully functional — QR scan triggers stock transactions with consistent project ownership.

---

## Phase 6: User Story 7 - QR Delivery Confirmation (Priority: P1)

**Goal**: Scan delivery QR → recipient uploads photo → delivery status → Confirmed

**Independent Test**: Scan delivery QR → confirmation page loads → upload photo → submit → status changes to Confirmed; invalid token is rejected

### Implementation for User Story 7

- [X] T054 [US7] Create `src/features/qr-confirm/QrConfirmPage.tsx` — public, token-authorized confirmation page (no login required; not role-gated)
- [X] T055 [US7] Accept delivery ID and confirmation token via URL query params; validate the token with an exact match against the delivery's stored `confirmationToken` before rendering delivery details
- [X] T056 [US7] Show delivery details (delivery no, project, packages, expected date)
- [X] T057 [US7] Photo upload component (file input, store as base64 in localStorage)
- [X] T058 [US7] Submit button: persist the photo and set status to "Confirmed"; record confirmedAt only after the photo save succeeds
- [X] T059 [US7] Guard: missing or invalid token → show "Invalid or missing confirmation link"; do not reveal delivery details or allow confirmation
- [X] T060 [US7] Test: scan delivery QR → redirected to confirmation page with delivery details
- [X] T061 [US7] Test: anonymous recipient opens a valid confirmation link, uploads a photo, and submits → delivery status updates to "Confirmed" without an authenticated role
- [X] T062 [US7] Test: access confirmation page without delivery ID → shows error
- [X] T063 [US7] Test: invalid, missing, or raw-delivery-ID confirmation token → error and no status change

**Checkpoint**: User Story 7 fully functional — QR delivery confirmation with photo upload and token validation.

---

## Phase 7: User Story 3 - Project Overview & KPIs (Priority: P1) 🎯 MVP

**Goal**: Per-project dashboard with KPI cards (contract amount, ABC, outstanding, delivery progress %)

**Independent Test**: Open a project's overview page → verify all KPI cards display correct values calculated from project data

### Implementation for User Story 3

- [X] T064 [US3] Create `src/features/overview/OverviewPage.tsx` — project info + KPI cards
- [X] T065 [US3] Calculate outstanding = contractAmount - abc
- [X] T066 [US3] Calculate delivery progress % = ((Delivered + Confirmed deliveries) / total deliveries) * 100
- [X] T067 [US3] Link from project list row to overview page (route with project id)
- [X] T068 [US3] Test: project with contract ₱1,000,000 and ABC ₱800,000 → Outstanding shows ₱200,000
- [X] T069 [US3] Test: project with 4 deliveries, 2 Delivered or Confirmed → Delivery Progress shows 50%

**Checkpoint**: User Story 3 fully functional — KPI cards show correct calculated values.

---

## Phase 8: Polish & E2E (Priority: P1)

**Goal**: End-to-end flow verification, tests, success criteria validation

### Tests

- [X] T070 [P] [US1-US7] Write vitest unit tests for data layer (CRUD operations, QR generation, project cascade deletion, token validation)
- [X] T071 [P] [US1-US7] Write vitest unit tests for AuthContext (login, session, role switch)
- [X] T072 [P] [US4-US7] Write vitest unit tests for QR generation and scanning logic

### E2E Tests

- [X] T073 [US1-US7] Write playwright e2e test: full flow login → project → package → delivery → QR scan → confirm
- [X] T074 [US1-US7] Write playwright e2e test: QR scan stock in/out updates quantities
- [X] T075 [US1-US7] Write playwright e2e test: delivery confirmation photo upload sets status Confirmed

### Cleanup

- [X] T076 [US1-US7] Clean up unused stubs from original philgeps-demo (DeliveriesPage placeholder, ScanPage placeholder)
- [X] T077 [US1-US7] Verify all success criteria (SC-001 to SC-006) met
- [X] T078 [P] [US1-US7] Final code review and cleanup

**Checkpoint**: Full flow works end-to-end, all tests pass, all success criteria met.

---

---
