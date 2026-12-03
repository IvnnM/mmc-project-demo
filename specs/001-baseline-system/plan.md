# Implementation Plan: PhilGEPS Procurement Tracker

**Branch**: `001-baseline-system` | **Date**: 2026-12-03 | **Spec**: `./spec.md`

**Input**: Feature specification from `./spec.md`

---

## Summary

Rework the philgeps-demo into a simple procurement project tracker. Core flow: authenticate once → manage projects → create packages with items inside → create deliveries referencing packages → scan package QR for stock transactions → scan delivery QR for recipient confirmation. All data persists in browser localStorage. QR scanning via browser camera with a JS QR decoding library.

---

## Technical Context

**Language/Version**: TypeScript, React 19, Vite

**Primary Dependencies**: react, react-dom, react-router-dom, bootstrap, bootstrap-icons, qrcode (for generating QR), html5-qrcode or jsQR (for scanning QR)

**Storage**: browser localStorage (no backend)

**Testing**: vitest (unit), playwright (e2e) — matching existing philgeps-demo setup

**Target Platform**: Desktop browser (Chrome/Edge)

**Project Type**: Single-page web application (React + Vite)

**Performance Goals**: QR scan < 2 seconds, page load < 1 second, project creation < 2 minutes

**Constraints**: Single PC, single browser (localStorage is device-bound), no backend API, desktop-first

**Scale/Scope**: 7 features, 6 entities, ~10 screens

**Data Integrity**: All child records (`Package`, `Item`, `Delivery`, `StockTransaction`) must reference the same `projectId` as their parent. Writes validate this before persisting.

**Constitution Alignment**: Single-purpose focus, simplicity first (YAGNI), package-based QR-first workflow (Constitution v1.1.1), persistent session, per-project inventory scope, deliveries as first-class citizens

**Gate Status**: PASS — Package-based QR flows are sequenced before the secondary Overview feature, per Constitution v1.1.1 and Development Workflow #3.

---

## Project Structure

### Documentation (this feature)

```
specs/001-baseline-system/
├── spec.md              # Step 2: Feature specification (this plan's input)
├── plan.md              # Step 3: This implementation plan
└── tasks.md             # Step 4: Task breakdown
```

### Source Code (repository root — adapted from philgeps-demo)

```
src/
├── app/                 # App shell and routing
│   ├── App.tsx          # Routes + session guard
│   └── Layout.tsx       # Header/navbar + role switch
├── auth/                # Session, roles, guards
│   ├── AuthContext.tsx
│   └── roles.ts
├── data/                # localStorage persistence layer
│   ├── db.ts            # getCollection, saveCollection wrappers over localStorage
│   └── queries/         # CRUD per entity
│       ├── projects.ts
│       ├── packages.ts
│       ├── items.ts
│       ├── deliveries.ts
│       └── stockTransactions.ts
├── features/
│   ├── login/           # Login page
│   ├── projects/        # Project list, add, edit, delete, filter
│   ├── overview/        # Project KPI dashboard
│   ├── packages/        # Package CRUD + items inside + QR generate
│   ├── deliveries/      # Delivery CRUD + status + QR generate
│   ├── qr-scan/         # Package QR scanner → stock in/out
│   └── qr-confirm/      # Delivery QR confirmation page (public)
├── components/          # Shared: QR generator, QR scanner, data table, modal
└── types/               # TypeScript interfaces for entities

tests/
├── unit/                # vitest unit tests
└── e2e/                 # playwright e2e tests
```

**Structure Decision**: Single React Vite project (matches existing philgeps-demo). No backend split. Source code lives in the mmc-project-demo repository; the plan must reconcile with the existing `src/app`, `src/auth`, `src/features`, and `src/data` layout rather than reinitialize it. This plan lives in specs/001-baseline-system/ as the spec-kit working area.

---

## Implementation Phases

### Phase 0: Foundation & Auth (P1)

**Goal**: Login, persistent session, Super Admin/Viewer role switch, data persistence layer

Tasks:
1. Set up `src/auth/AuthContext.tsx` — login, session, Super Admin/Viewer role switch, localStorage persistence
2. Set up `src/data/db.ts` — getCollection/saveCollection wrappers over localStorage
3. Create `src/features/login/LoginPage.tsx` with persistent session (auto-redirect if already logged in)
4. Add role-switch toggle in header/navbar and enforce Viewer read-only guards
5. Protect routes — redirect to login if no session

**Definition of Done**: User can log in once, session persists on refresh, Super Admin/Viewer role switch works without re-login, and Viewer cannot perform authenticated write actions.

---

### Phase 1: Project Management (P1)

**Goal**: CRUD + filter for projects

Tasks:
1. Create `src/features/projects/ProjectsPage.tsx` — project list table
2. Add project add/edit/delete forms (reuse AddProjectModal pattern from philgeps-demo); delete cascades to packages, items, deliveries, stock transactions, and confirmation photos
3. Add filters: status, agency, search text
4. Wire up `src/data/queries/projects.ts` CRUD operations, including transactional cascade delete

**Definition of Done**: User can create, read, update, delete, and filter projects; project deletion cascades to all dependent records and leaves no orphans. Data persists on refresh.

---

### Phase 2: Packages with Items (P1)

**Goal**: Create packages containing items, generate package QR

Tasks:
1. Create `src/features/packages/PackagesPage.tsx` — package list
2. Add package form: dimensions (width, height, length), link to project; enforce project ownership
3. Add items inside package: name, unit, quantity, unit cost; derive item `projectId` from the package
4. Generate QR code for each package (qr-code library, encode package ID)
5. Display package QR on package detail page (downloadable/printable)
6. Wire up `src/data/queries/packages.ts` and `src/data/queries/items.ts`

**Definition of Done**: User creates a package with items, gets a QR code, items visible inside package.

---

### Phase 3: Deliveries (P1)

**Goal**: Create deliveries referencing packages, generate delivery QR

Tasks:
1. Create `src/features/deliveries/DeliveriesPage.tsx` — delivery list
2. Add delivery form: expected date, status, select packages from the same project; reject cross-project packages
3. Generate and store a URL-safe confirmation token with at least 128 bits of cryptographically secure randomness per delivery (per FR-011), then generate the delivery QR (encode delivery ID + token + link to confirmation page)
4. Wire up `src/data/queries/deliveries.ts`
5. Update delivery progress % when status changes to Delivered or Confirmed

**Definition of Done**: User creates a delivery with packages, gets a QR code, status updates reflect in KPIs.

---

### Phase 4: QR Inventory Transactions via Package QR (P1)

**Goal**: Scan package QR → stock in/out

Tasks:
1. Create `src/features/qr-scan/QrScanPage.tsx` — camera-based QR scanner
2. Fallback: manual QR code text input if camera denied
3. On scan: look up package ID in localStorage, show package + items
4. Record Stock In/Out: select item, enter quantity, update item quantity
5. Create `src/data/queries/stockTransactions.ts`; derive `projectId` from the package and validate item/package/project consistency

**Definition of Done**: Scanning a package QR auto-populates package items, stock in/out updates quantities correctly.

---

### Phase 5: QR Delivery Confirmation (P1)

**Goal**: Scan delivery QR → recipient uploads photo → status → Confirmed

Tasks:
1. Create `src/features/qr-confirm/QrConfirmPage.tsx` — public, token-authorized page (no login required; not role-gated)
2. Accept delivery ID and confirmation token via URL query params; validate the token against the delivery's stored token before rendering
3. Show delivery details, photo upload, submit button
4. On submit: upload photo (base64 to localStorage), set status to "Confirmed", record confirmedAt only after the photo save succeeds
5. Guard: missing or invalid token shows "Invalid or missing confirmation link"; do not reveal delivery details. This public route is not subject to Viewer/Super Admin guards.

**Definition of Done**: Scanning a delivery QR opens the token-authorized public confirmation page; photo upload confirms the delivery and status changes to Confirmed, regardless of any authenticated Viewer session.

---

### Phase 6: Project Overview & KPIs (P1)

**Goal**: Per-project dashboard with KPIs

Tasks:
1. Create `src/features/overview/OverviewPage.tsx`
2. Calculate: contract amount, ABC, outstanding, delivery progress % = ((Delivered + Confirmed deliveries) / total deliveries) × 100
3. Link from project list to overview

**Definition of Done**: Opening a project shows correct KPI cards calculated from project data.

---

### Phase 7: Polish & E2E (P1)

**Goal**: End-to-end flow verification

Tasks:
1. Write vitest unit tests for data layer (CRUD, QR generation)
2. Write playwright e2e tests for full flow: login → project → package → delivery → QR scan → confirm
3. Verify all success criteria (SC-001 to SC-006)
4. Clean up unused stubs from original philgeps-demo (DeliveriesPage, ScanPage placeholders)

**Definition of Done**: Full flow works end-to-end, all tests pass, success criteria met.

---

## Estimated Effort

| Phase | Features | Est. Effort |
|-------|----------|-------------|
| 0 | Auth + data layer | 1-2 days |
| 1 | Project management | 1-2 days |
| 2 | Packages with items + QR | 2-3 days |
| 3 | Deliveries + QR | 1-2 days |
| 4 | QR inventory scan | 2-3 days |
| 5 | QR delivery confirmation | 1-2 days |
| 6 | Overview & KPIs | 0.5-1 day |
| 7 | Tests + polish | 1-2 days |
| **Total** | **8 phases** | **10-17 days** |

---

## Next Step

The task breakdown is in **`tasks.md`**. Next: run **`/speckit-analyze`** to validate consistency, then **`/speckit-implement`** to begin implementation.