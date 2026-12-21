# EGMS Admin

Domain language for the **EGMS Admin** console — the operator surface for identity, registry, supply-chain credentials, and compliance configuration in the Excise Goods Management System. Definitions here are product meaning only; they are not file layout or framework rules.

## Identity & access

**EGMS Admin**:
The **Super admin** operator console for EGMS.
_Avoid_: admin dashboard (as the product name), egms-admin-dashboard, tax portal, organization portal

**User**:
A person known to EGMS with credentials and profile data, distinct from their **Role**s and **Membership**s.
_Avoid_: account (when you mean this person), login identity alone

**User type**:
Coarse person classification (citizen, organization user, field officer, and similar) that shapes which portals and onboarding apply — not a **Role**.

**Role**:
A named EGMS capability bundle that grants a set of **Permission**s, often with organization or system scope.
_Avoid_: Keycloak realm role (not an EGMS permission), “role” as a synonym for permission

**Permission**:
A fine-grained allow code checked on an action; **Role**s attach sets of these from a catalog.
_Avoid_: informal “allowed to”

**Membership**:
A person’s attachment to one **Organization** with an org-scoped **Role**. System-scoped operators (tax authority, super admin) are not org members.

**Field officer**:
Tax-onboarded enforcement user who verifies stamps in the field and works assignments and inspections — not an org-portal operator.

**Tax authority**:
National regulator persona that creates and approves organizations, KYC, licenses, stamp orders, and field work — not a taxpayer org member.

**Super admin**:
The platform operator of **EGMS Admin**. Seeded `super_admin` may perform the actions `egms-docs` assigns that role, including **Organization** approval and **KYC**, and cannot create an **Organization**.
_Avoid_: tax officer; treating this console as the tax portal or the organization portal

## Organization & registry

**Organization**:
A registered manufacturer or importer taxpayer entity that must become active (registration plus **KYC**) before facilities, licenses, or stamp orders.

**KYC**:
The identity / TIN verification track for an **Organization**; it must be verified before tax can approve registration.
_Avoid_: treating TIN lookup alone as KYC

**TIN**:
Ten-digit taxpayer number used to identify and prefill an **Organization**; uniqueness and registry prefill are gates, not **KYC** itself.

**Facility**:
An org-owned site (typically plant or warehouse) that tax approves into active use for licensing and stamp orders.

**Production line**:
A commissioned manufacturing line under an active **Facility**; stamp-order items name a line already linked to the **Product**.

**Product**:
An org catalog SKU (optionally with variants) that must be active and license-covered before it appears on a **Stamp order**.

**Port**:
Shared reference entry point for importer **Stamp order**s; importers do not use manufacturing **Facility** lines on those orders.

## Licensing

**License application**:
An org-submitted request for a permit type; approval is what creates the issued **License**.

**License**:
An issued, active permit covering facilities and products (or import products only); the server checks it for stamp ordering.

## Credentials & marks

**Stamp order**:
An org request for quantities of marks (by product × marking type × line or port); tax approval creates **Stamp batch**es — payment is not the submit gate.
_Avoid_: stamp (alone) when you mean the order

**Stamp batch**:
A per–order-line lot created when a **Stamp order** is approved; generation attaches **UID**s and printable marks.
_Avoid_: stamp (alone) when you mean the batch

**Excise stamp**:
An individual trackable mark unit with a human **UID** and a physical/digital lifecycle (issued through in-market, plus returns and quarantine paths).
_Avoid_: stamp (alone) when the sentence could mean order, batch, or nav “supply chain”

**UID policy**:
The active serialization rule that builds human **UID**s for a **Stamp batch**; generation fails without a matching active policy.

**UID**:
Human-readable unique identifier on an **Excise stamp**, produced by a **UID policy** — not the printed QR payload alone.
_Avoid_: UID policy, UID generation job

**Mark**:
The signed printable pair for a stamp (QR payload plus sealed EGMS-DOT grid); authenticity is decided by the server on scan.
_Avoid_: dot mark as a second concept

**Marking type**:
Reference class of mark use (domestic, export, duty-free, and similar) selected on each **Stamp order** line and used in **UID policy** matching.

## Compliance & field

**Verification**:
A scan of a **UID** / QR / dot that records channel and result (authentic, invalid, not found, risk signals). Public and field-officer detail differ.

**Compliance case**:
An escalated investigation opened from alerts or suspicious reports; field work and enforcement attach to this path.

**Inspection**:
A planned or assigned facility (or area-linked) visit with checklist outcomes — distinct from anonymous public **Verification**.

**Area assignment**:
Tax-assigned coverage (map area plus quotas / to-dos) for a **Field officer** — not only a named organization visit.

## Operations

**Lifecycle action**:
A documented state change on a resource, such as approve, suspend, close, activate, or cancel.
_Avoid_: CRUD when the contract uses an action endpoint rather than a generic edit or delete

## Console surfaces

**Dashboard**:
In **EGMS Admin**, the home overview surface of this console only. Org-portal and tax-portal homes are separate products and payloads.
_Avoid_: using Dashboard as the name of **EGMS Admin**; assuming one shared dashboard for every persona

**Artwork designer**:
Admin tooling to compose stamp label artwork around an issued **Mark**; it does not invent dots or decide authenticity.
_Avoid_: designer (as a person **Role**)
