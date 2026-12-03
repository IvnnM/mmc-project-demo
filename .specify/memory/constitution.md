# PhilGEPS Procurement Tracker Constitution

## Core Principles

### I. Single-Purpose Focus
The system exists for one purpose only: tracking procurement projects, their progress, deliveries, and inventory per project. No unrelated features (e.g., general CRM, accounting, HR) are in scope. If it does not directly serve procurement project tracking, it does not belong.

### II. Simplicity First (YAGNI)
Build only the minimum features needed for the core flow. Each screen should do one thing well. Avoid abstractions, generic components, or future-proofing that adds complexity without immediate value.

### III. QR-First Workflow
QR scanning is the system's main differentiator. Two QR features are core:
1. **QR Inventory Transactions** — scanning a package QR auto-retrieves the package and its item list and records stock movements.
2. **QR Delivery Confirmation** — recipient scans a delivery QR, uploads photo proof, and delivery status auto-updates.
QR flows must be fast, minimal-tap, and work without manual re-entry.

### IV. Persistent Session (No Repeated Login)
One super admin account exists. The user logs in once; the session persists. A role-switch option is available so the user never needs to log in again during normal use. No multi-user registration or complex RBAC.

### V. Per-Project Inventory Scope
All inventory items, packages, and deliveries belong to a specific project. There is no global/unassigned inventory. Every stock transaction and delivery is traceable to exactly one project.

### VI. Deliveries as First-Class Citizens
Deliveries are not an afterthought. Every project can have deliveries tracked from creation through QR-based recipient confirmation with photo documentation.

## In-Scope Features

1. **Auth** — single super admin login, persistent session, role switch toggle
2. **Project Management** — list, add, edit, delete, filter projects
3. **Project Overview** — KPIs (contract amount, ABC, outstanding, delivery progress %)
4. **Items Management** — simplified inventory items that exist only inside packages
5. **Packages** — package records with dimensions linked directly to a project (no lot layer)
6. **Deliveries** — delivery records per project with status tracking
7. **QR Inventory Transactions** — scan package QR → retrieve package + items → record stock movement
8. **QR Delivery Confirmation** — scan delivery QR → upload photo → update delivery status

## Out of Scope

- Multi-user registration, invite flows, complex RBAC/permissions
- Global inventory not tied to a project
- Reporting/analytics dashboards beyond per-project KPIs
- Print layouts (AR page, labels, reports) — not core to the tracking flow
- Email notifications, SMS, integrations with external ERP/accounting systems
- File attachments beyond QR delivery confirmation photos

## Development Workflow

1. Constitution → Specification → Plan → Tasks → Implement → Converge
2. Each feature starts with a spec; no code without an approved spec
3. QR flows are implemented and tested before secondary features
4. Keep components small and single-responsibility

## Governance

- This constitution supersedes all other practices for this project
- Amendments require updating this document and re-ratifying
- Complexity must be justified against the Simplicity principle

## Amendment History

- **1.1.0** (2026-12-03): Clarified QR Inventory Transactions to use package QR codes instead of item QR codes, aligning with the approved feature specification.
- **1.1.1** (2026-12-03): Clarified that packages link directly to projects with no lot layer and that items exist only inside packages.

**Version**: 1.1.1 | **Ratified**: 2026-12-03 | **Last Amended**: 2026-12-03
