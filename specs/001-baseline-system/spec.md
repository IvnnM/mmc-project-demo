# Feature Specification: PhilGEPS Procurement Tracker

**Feature Branch**: `001-baseline-system`

**Created**: 2026-12-03

**Status**: Draft

**Input**: User description: "Rework philgeps-demo into a simple procurement project tracker with QR inventory transactions and QR delivery confirmation"

## User Scenarios & Testing

### User Story 1 - Login & Role Switch (Priority: P1)

A super admin logs in once with a single account. The session persists so they never need to log in again during normal use. A role-switch toggle lets them switch between Super Admin (full access) and Viewer (read-only) without re-authenticating.

**Independent Test**: Open the app → enter credentials → verify session persists across page reloads → toggle role switch → verify role changes without re-login.

**Acceptance Scenarios**:

1. **Given** the app is opened for the first time, **When** the user enters valid credentials and submits, **Then** the user is authenticated and redirected to the project list.
2. **Given** the user is authenticated, **When** they refresh the browser, **Then** their session persists and they remain logged in.
3. **Given** the user is logged in as Super Admin, **When** they toggle the role switch to Viewer, **Then** the role changes immediately without re-login, write actions are hidden or disabled, and the Viewer role persists across refresh.
4. **Given** the user is in Viewer mode, **When** they toggle back to Super Admin, **Then** write actions are restored without re-login.

---

### User Story 2 - Project Management (Priority: P1)

Users can create, read, update, delete, and filter procurement projects. Each project tracks its own inventory, packages, and deliveries.

**Independent Test**: Create a project → verify it appears in the list → edit it → verify changes persist → delete it → verify it's removed.

**Acceptance Scenarios**:

1. **Given** no projects exist, **When** the user fills in project details and clicks Add, **Then** the new project appears in the project list.
2. **Given** a project exists, **When** the user clicks Edit, modifies the name, and saves, **Then** the project list reflects the updated name.
3. **Given** a project exists, **When** the user clicks Delete and confirms, **Then** the project and all its related packages, items, deliveries, stock transactions, and confirmation photos are removed in a single operation; no orphan records remain.
4. **Given** multiple projects exist, **When** the user applies a status filter (e.g., "Ongoing"), **Then** only projects matching that status are shown.

---

### User Story 3 - Project Overview & KPIs (Priority: P1)

View a project's details with key performance indicators: contract amount, ABC, outstanding balance, and delivery progress percentage.

**Independent Test**: Open a project's overview page → verify all KPI cards display correct values calculated from project data.

**Acceptance Scenarios**:

1. **Given** a project with contract amount ₱1,000,000 and ABC ₱800,000, **When** the user views the overview, **Then** Outstanding shows ₱200,000.
2. **Given** a project with 4 deliveries where 2 are marked Delivered or Confirmed, **When** the user views the overview, **Then** Delivery Progress shows 50%.

---

### User Story 4 - Packages with Items (Priority: P1)

Create packages that contain items. Items only exist inside packages — there are no standalone items. Each package gets a QR code for inventory scanning.

**Independent Test**: Create a package → add items inside it → verify the package appears in the list with its items → verify the QR code was generated.

**Acceptance Scenarios**:

1. **Given** a project exists, **When** the user creates a package and adds items (name: "Cement", unit: "bags", qty: 100) inside it, **Then** the package appears in the package list with those items and a generated QR code.
2. **Given** a package with items exists, **When** the user views package details, **Then** all items inside the package are shown with their quantities.

---

### User Story 5 - Deliveries (Priority: P1)

Create delivery records per project that reference packages. Each delivery gets a QR code for recipient confirmation. A delivery groups one or more packages being sent out.

**Independent Test**: Create a delivery for a project → select packages to include → verify it appears in deliveries list → update its status → verify the change reflects.

**Acceptance Scenarios**:

1. **Given** a project with packages exists, **When** the user creates a delivery and selects packages to include, **Then** the delivery appears with status "Pending" and the selected packages are linked.
2. **Given** a delivery exists, **When** the user updates status to "Delivered", **Then** the project's delivery progress percentage increases. Confirming the delivery later MUST NOT decrease progress.
3. **Given** a delivery for Project A, **When** the user tries to include a package from Project B, **Then** the package is not selectable and the delivery is rejected.

---

### User Story 6 - QR Inventory Transactions via Package QR (Priority: P1)

Scan a package's QR code to auto-retrieve package information (and the items inside it) and record stock transactions.

**Independent Test**: Scan a package QR → verify package and its items auto-populate → select transaction type → enter quantity → verify stock is updated.

**Acceptance Scenarios**:

1. **Given** a package exists with a QR code, **When** the user scans the QR code, **Then** the package details and its contained items are auto-populated.
2. **Given** package details are auto-populated from QR scan, **When** the user records a "Stock In" for an item in that package, **Then** the item's stock increases accordingly.
3. **Given** package details are auto-populated from QR scan, **When** the user records a "Stock Out" for an item in that package, **Then** the item's stock decreases accordingly.
4. **Given** a package in Project A, **When** a stock transaction uses a Project B id, **Then** the transaction is rejected.

---

### User Story 7 - QR Delivery Confirmation (Priority: P1)

A recipient scans a delivery QR code, is redirected to a confirmation page, uploads a photo, and the delivery status auto-updates to "Confirmed".

**Independent Test**: Scan a delivery QR → verify the confirmation page loads → upload a photo → submit → verify delivery status changes to "Confirmed".

**Acceptance Scenarios**:

1. **Given** a delivery exists with a QR code containing a valid confirmation token, **When** a recipient scans the QR code, **Then** they are redirected to a delivery confirmation page showing delivery details.
2. **Given** the confirmation page is open with a valid token, **When** the recipient uploads a photo and submits, **Then** the delivery status updates to "Confirmed" with the photo attached.
3. **Given** the confirmation token is missing or invalid, **When** someone opens the confirmation page, **Then** they see "Invalid or missing confirmation link" and no delivery details are revealed.
4. **Given** no QR code is scanned, **When** someone tries to access the confirmation page directly, **Then** they see an error or are redirected to scan first.
5. **Given** a recipient has a valid confirmation token, **When** they open the confirmation page without logging in, **Then** they can upload a photo and confirm the delivery; no authenticated role is required.

---

## Edge Cases

- What happens when a QR code is scanned but the package/delivery doesn't exist in the system? → Show "Not found" error with option to manually enter.
- What happens when a project is deleted while it has dependent packages, items, deliveries, or stock transactions? → Delete all dependent records in the same operation and show a confirmation warning with the affected record counts. If any deletion fails, abort the whole project deletion so no partial state remains.
- What happens when the camera permission is denied? → Fall back to manual QR code entry (text input).
- What happens when stock out quantity exceeds available stock? → Prevent the transaction and show an insufficient stock warning.
- What happens when delivery confirmation photo upload fails? → Show retry option; don't change delivery status until upload succeeds.
- What happens when a delivery confirmation token is missing or invalid? → Show "Invalid or missing confirmation link"; do not reveal delivery details or change status.
- What happens when localStorage is full or cleared? → Show data loss warning; offer export/backup option.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST allow a single super admin to log in once and maintain a persistent session.
- **FR-002**: System MUST provide a role-switch toggle between **Super Admin** and **Viewer** without re-login, persist the active role in the session, and enforce Viewer read-only access on all authenticated write actions. The public QR confirmation page is authorized by the delivery token, not by the Viewer role.
- **FR-003**: System MUST allow users to create, read, update, and delete projects.
- **FR-004**: System MUST allow filtering projects by status, agency, and search text.
- **FR-005**: System MUST calculate and display KPIs: contract amount, ABC, outstanding, delivery progress %. Delivery progress % = (deliveries with status Delivered or Confirmed / total deliveries) × 100.
- **FR-006**: System MUST allow adding, editing, and deleting items inside packages (name, unit, quantity, cost). Items only exist inside packages.
- **FR-007**: System MUST allow creating packages with dimensions linked directly to a project (no lot layer). Each package gets a QR code.
- **FR-008**: System MUST allow creating deliveries per project that reference one or more packages, with status tracking (Pending, In Transit, Delivered, Confirmed).
- **FR-009**: System MUST scan a package QR code and auto-populate package details and its contained items for stock transactions.
- **FR-010**: System MUST record stock in/out transactions for items within a scanned package and update item quantities accordingly.
- **FR-011**: System MUST scan a delivery QR code containing a cryptographically random, opaque confirmation token and redirect to a public confirmation page that validates the token against the token stored on the delivery before showing delivery details. The token MUST contain at least 128 bits of cryptographically secure randomness, be URL-safe encoded, be unique per delivery, and MUST NOT be the raw delivery ID or derivable from it. Validation MUST be an exact match against the stored token.
- **FR-012**: System MUST allow photo upload on the delivery confirmation page and update delivery status to "Confirmed" only after the token is valid and the photo is successfully persisted.
- **FR-013**: System MUST persist all data locally (localStorage) so data survives page refreshes.
- **FR-014**: System MUST enforce that every package, item, delivery, and stock transaction references exactly one project. An item's `projectId` MUST match its package's `projectId`; every package in a delivery MUST belong to the delivery's `projectId`; a stock transaction's `projectId`, `packageId`, and `itemId` MUST be consistent.
- **FR-015**: System MUST cascade project deletion to all dependent packages, items, deliveries, stock transactions, and confirmation photos in a single operation. If any dependent record cannot be deleted, the project deletion MUST fail without partial deletion.

### Roles & Permissions

- **Super Admin**: Full access to projects, packages, items, deliveries, KPIs, QR inventory transactions, and QR delivery confirmation from authenticated routes.
- **Viewer**: Read-only access to projects, packages, items, deliveries, and KPIs in the authenticated app. Cannot create, edit, delete, record stock transactions, or confirm deliveries from authenticated routes.

The role switch toggles between Super Admin and Viewer without re-authentication. The active role is stored in the session and persists across refreshes.

The public QR delivery confirmation page is authorized by the delivery confirmation token, not by the Viewer/Super Admin role. Anyone with a valid token can confirm the delivery; Viewer restrictions apply only to authenticated app routes.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: User can log in and access the project list in under 30 seconds.
- **SC-002**: User can create a project in under 2 minutes (form completion time).
- **SC-003**: QR scan auto-populates package details and contained items in under 2 seconds.
- **SC-004**: Delivery confirmation (scan → upload photo → submit) completes in under 1 minute.
- **SC-005**: All data persists across browser refreshes (no data loss on reload).
- **SC-006**: Every screen loads in under 1 second on a standard desktop browser.

## Assumptions

- Data persists via browser localStorage (no backend API or database required).
- QR scanning uses the device camera via browser APIs (getUserMedia) with a JS QR decoding library.
- The QR Delivery Confirmation page is publicly accessible (no login required) — recipients access it via a QR link containing a delivery ID and the confirmation token defined in FR-011.
- Single super admin account with default credentials; no user registration flow.
- All inventory is per-project — no global/unassigned items.
- Desktop browser is the primary target; mobile is not specifically optimized for v1.
- Photo uploads for delivery confirmation are stored as base64 in localStorage (limited to small images).

### Key Entities

- **Session**: Represents the authenticated user's session (userId, role, loggedInAt, expiresAt).
- **Project**: A procurement project (id, refNo, name, agency, contractAmount, abc, startDate, endDate, status, keystage).
- **Package**: A package with dimensions linked to a project, carries a QR code, and contains items (id, projectId, num, width, height, length, qrCode, createdAt).
- **Item**: An inventory item inside a package (id, projectId, packageId, name, unit, quantity, unitCost, createdAt). `projectId` MUST match the parent package's `projectId`.
- **Delivery**: A delivery record for a project, carries a QR code for recipient confirmation, references one or more packages (id, projectId, deliveryNo, expectedDate, status, packageIds, qrCode, confirmationToken, confirmedAt, confirmationPhoto).
- **StockTransaction**: A record of inventory movement (id, projectId, packageId, itemId, type (IN/OUT), quantity, reference, createdAt).