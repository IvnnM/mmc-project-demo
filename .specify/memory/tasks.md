# Tasks: PhilGEPS Procurement Tracker

> **SUPERSEDED — DO NOT USE.** This is a legacy duplicate retained for history only. The canonical task list is [`specs/001-baseline-system/tasks.md`](../../specs/001-baseline-system/tasks.md). It is not kept in sync and must not be used for implementation.

**Input**: Superseded — see the canonical task list above

**Prerequisites**: plan.md (required), spec.md (required for user stories)

**Tests**: Included per specification success criteria (SC-001 to SC-006)

**Organization**: Tasks are grouped by phase and user story for independent implementation

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1-US7)
- Include exact file paths in descriptions

---

## Phase 0: Setup & Foundation (Shared Infrastructure)

**Purpose**: Project initialization, data layer, and auth — must be complete before any user story

- [ ] T001 Create `src/types/entities.ts` — TypeScript interfaces for Session, Project, Package, Item, Delivery, StockTransaction
- [ ] T002 Create `src/data/db.ts` — getCollection/saveCollection wrappers over localStorage
- [ ] T003 Create `src/data/queries/projects.ts` — CRUD operations for projects
- [ ] T004 [P] [US1] Create `src/auth/AuthContext.tsx` — login, session, role switch, localStorage persistence
- [ ] T005 [P] [US1] Create `src/auth/roles.ts` — role definitions (super admin)
- [ ] T006 [US1] Create `src/features/auth/LoginPage.tsx` — login form with persistent session
- [ ] T007 [US1] Add role-switch toggle in header/navbar component
- [ ] T008 [US1] Protect routes — redirect to login if no session, auto-redirect if already logged in

**Checkpoint**: Foundation ready — user can log in once, session persists on refresh, role switch works without re-login.

---

## Phase 1: User Story 1 - Login & Role Switch (Priority: P1) 🎯 MVP

**Goal**: Single super admin logs in once, session persists, role-switch toggle works without re-login

**Independent Test**: Open app → enter credentials → verify session persists across page reloads → toggle role switch → verify role changes without re-login

### Implementation for User Story 1

- [ ] T009 [US1] Wire LoginPage into App.tsx routing with session guard
- [ ] T010 [US1] Test: login with valid credentials → redirected to project list
- [ ] T011 [US1] Test: refresh browser → session persists, still logged in
- [ ] T012 [US1] Test: toggle role switch → role changes immediately without re-login

**Checkpoint**: User Story 1 fully functional and testable independently.

---

## Phase 2: User Story 2 - Project Management (Priority: P1) 🎯 MVP

**Goal**: Create, read, update, delete, and filter procurement projects

**Independent Test**: Create a project → verify it appears in the list → edit it → verify changes persist → delete it → verify it's removed

### Implementation for User Story 2

- [ ] T013 [US2] Create `src/features/projects/ProjectsPage.tsx` — project list table with columns (Ref No, Name, Agency, Contract Amount, ABC, Start Date, End Date, Status, Actions)
- [ ] T014 [US2] Create project add/edit modal form (reuse AddProjectModal pattern from philgeps-demo)
- [ ] T015 [US2] Add filters: status dropdown, agency dropdown, search text input, reset button
- [ ] T016 [US2] Add pagination (Prev/Next, page size 10)
- [ ] T017 [US2] Wire up projects CRUD: addProject, updateProject, deleteProject in queries
- [ ] T018 [US2] Test: create project → appears in list
- [ ] T019 [US2] Test: edit project → changes persist
- [ ] T020 [US2] Test: delete project → removed from list
- [ ] T021 [US2] Test: apply status filter → only matching projects shown

**Checkpoint**: User Story 2 fully functional — CRUD + filter working with persistence.

---

## Phase 3: User Story 3 - Project Overview & KPIs (Priority: P1) 🎯 MVP

**Goal**: Per-project dashboard with KPI cards (contract amount, ABC, outstanding, delivery progress %)

**Independent Test**: Open a project's overview page → verify all KPI cards display correct values

### Implementation for User Story 3

- [ ] T022 [US3] Create `src/features/overview/OverviewPage.tsx` — project info + KPI cards
- [ ] T023 [US3] Calculate outstanding = contractAmount - abc
- [ ] T024 [US3] Calculate delivery progress % = (delivered deliveries / total deliveries) * 100
- [ ] T025 [US3] Link from project list row to overview page (route with project id)
- [ ] T026 [US3] Test: project with contract ₱1,000,000 and ABC ₱800,000 → Outstanding shows ₱200,000
- [ ] T027 [US3] Test: project with 4 deliveries, 2 Delivered → Delivery Progress shows 50%

**Checkpoint**: User Story 3 fully functional — KPI cards show correct calculated values.

---

## Phase 4: User Story 4 - Packages with Items (Priority: P1) 🎯 MVP

**Goal**: Create packages containing items, generate package QR code

**Independent Test**: Create a package → add items inside → verify package appears in list with items → verify QR code generated

### Implementation for User Story 4

- [ ] T028 [US4] Create `src/data/queries/packages.ts` — CRUD for packages
- [ ] T029 [US4] Create `src/data/queries/items.ts` — CRUD for items (inside packages)
- [ ] T030 [US4] Create `src/features/packages/PackagesPage.tsx` — package list table
- [ ] T031 [US4] Create package form: dimensions (width, height, length), link to project, generate QR code
- [ ] T032 [US4] Add items inside package: name, unit, quantity, unit cost (inline in package form or separate item management)
- [ ] T033 [US4] Generate QR code for each package using qr-code library (encode package ID)
- [ ] T034 [US4] Display package QR on package detail page (downloadable/printable image)
- [ ] T035 [US4] Test: create package with items → appears in package list with items and QR code
- [ ] T036 [US4] Test: view package details → all items inside shown with quantities

**Checkpoint**: User Story 4 fully functional — packages with items and QR codes.

---

## Phase 5: User Story 5 - Deliveries (Priority: P1) 🎯 MVP

**Goal**: Create deliveries referencing packages, generate delivery QR code, status tracking

**Independent Test**: Create a delivery → select packages → verify it appears in deliveries list → update status → verify change reflects

### Implementation for User Story 5

- [ ] T037 [US5] Create `src/data/queries/deliveries.ts` — CRUD for deliveries
- [ ] T038 [US5] Create `src/features/deliveries/DeliveriesPage.tsx` — delivery list table
- [ ] T039 [US5] Add delivery form: expected date, status (Pending/In Transit/Delivered/Confirmed), select packages to include
- [ ] T040 [US5] Generate QR code for each delivery (encode delivery ID + link to confirmation page)
- [ ] T041 [US5] Display delivery QR on delivery detail page (downloadable/printable)
- [ ] T042 [US5] Update delivery progress % on project overview when delivery status changes to Delivered
- [ ] T043 [US5] Test: create delivery with packages → appears with status "Pending"
- [ ] T044 [US5] Test: update status to "Delivered" → project delivery progress % increases

**Checkpoint**: User Story 5 fully functional — deliveries with packages and QR codes.

---

## Phase 6: User Story 6 - QR Inventory Transactions via Package QR (Priority: P1)

**Goal**: Scan package QR → auto-populate package + items → record stock in/out → update quantities

**Independent Test**: Scan a package QR → verify package and items auto-populate → record Stock In/Out → verify stock updated

### Implementation for User Story 6

- [ ] T045 [US6] Create `src/data/queries/stockTransactions.ts` — CRUD for stock transactions
- [ ] T046 [US6] Create `src/features/qr-scan/QrScanPage.tsx` — camera-based QR scanner page
- [ ] T047 [US6] Add fallback: manual QR code text input if camera permission denied
- [ ] T048 [US6] On scan: look up package ID in localStorage, show package details + contained items
- [ ] T049 [US6] Record Stock In: select item, enter quantity, update item quantity (+)
- [ ] T050 [US6] Record Stock Out: select item, enter quantity, update item quantity (-), prevent if insufficient stock
- [ ] T051 [US6] Test: scan package QR → package and items auto-populate
- [ ] T052 [US6] Test: record Stock In 10 units → item stock increases by 10
- [ ] T053 [US6] Test: record Stock Out 5 units → item stock decreases by 5
- [ ] T054 [US6] Test: stock out exceeds available → insufficient stock warning, transaction blocked

**Checkpoint**: User Story 6 fully functional — QR scan triggers stock transactions.


---

## Phase 7: User Story 7 - QR Delivery Confirmation (Priority: P1)

**Goal**: Scan delivery QR → recipient uploads photo → delivery status → Confirmed

**Independent Test**: Scan delivery QR → confirmation page loads → upload photo → submit → status changes to Confirmed

### Implementation for User Story 7

- [ ] T055 [US7] Create `src/features/qr-confirm/QrConfirmPage.tsx` — public confirmation page (no login required)
- [ ] T056 [US7] Accept delivery ID via URL query param (from scanned QR link)
- [ ] T057 [US7] Show delivery details (delivery no, project, packages, expected date)
- [ ] T058 [US7] Photo upload component (file input, store as base64 in localStorage)
- [ ] T059 [US7] Submit button: set status to "Confirmed", record confirmedAt, save photo
- [ ] T060 [US7] Guard: direct access without delivery ID → show error or redirect to scan first
- [ ] T061 [US7] Test: scan delivery QR → redirected to confirmation page with delivery details
- [ ] T062 [US7] Test: upload photo → submit → delivery status updates to "Confirmed"
- [ ] T063 [US7] Test: access confirmation page without delivery ID → shows error

**Checkpoint**: User Story 7 fully functional — QR delivery confirmation with photo upload.

---

## Phase 8: Polish & E2E (Priority: P1)

**Goal**: End-to-end flow verification, tests, success criteria validation

### Tests

- [ ] T064 [P] [US1-US7] Write vitest unit tests for data layer (CRUD operations, QR generation)
- [ ] T065 [P] [US1-US7] Write vitest unit tests for AuthContext (login, session, role switch)
- [ ] T066 [P] [US4-US7] Write vitest unit tests for QR generation and scanning logic

### E2E Tests

- [ ] T067 [US1-US7] Write playwright e2e test: full flow login → project → package → delivery → QR scan → confirm
- [ ] T068 [US1-US7] Write playwright e2e test: QR scan stock in/out updates quantities
- [ ] T069 [US1-US7] Write playwright e2e test: delivery confirmation photo upload sets status Confirmed

### Cleanup

- [ ] T070 [US1-US7] Clean up unused stubs from original philgeps-demo (DeliveriesPage placeholder, ScanPage placeholder)
- [ ] T071 [US1-US7] Verify all success criteria (SC-001 to SC-006) met
- [ ] T072 [P] [US1-US7] Final code review and cleanup

**Checkpoint**: Full flow works end-to-end, all tests pass, all success criteria met.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 0 (Setup & Foundation)**: No dependencies — can start immediately. BLOCKS all user stories.
- **Phases 1-7 (User Stories)**: All depend on Phase 0 completion. Can proceed sequentially in priority order (all are P1).
- **Phase 8 (Polish)**: Depends on all user stories being complete.

### User Story Execution Order (sequential, all P1)

1. US1: Login & Role Switch (after Phase 0)
2. US2: Project Management (after US1)
3. US3: Project Overview & KPIs (after US2)
4. US4: Packages with Items (after US3)
5. US5: Deliveries (after US4)
6. US6: QR Inventory via Package QR (after US5)
7. US7: QR Delivery Confirmation (after US6)

### Within Each User Story

- Types/data models before UI components
- Core implementation before integration
- Tests written and verified before or alongside implementation
- Story complete and independently testable before moving to next

### Parallel Opportunities

- T001, T002, T003, T004, T005 can run in parallel (different files, no dependencies)
- T064, T065, T066 can run in parallel (different test files)

---

## Estimated Task Count: 72 tasks across 8 phases