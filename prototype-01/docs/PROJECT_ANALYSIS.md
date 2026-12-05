# Project analysis and implementation decisions

## 1. Product north star
A shopkeeper should be able to record customer credit and payment quickly, with voice or manual input, and reliably retrieve the ledger years later. The product is a digital credit ledger, not a POS or inventory platform.

## 2. Source-derived requirements

| Requirement | Source interpretation | Prototype decision |
|---|---|---|
| Customer-wise ledger | Create/search customers; duplicate names must be distinguishable | Name, alias, optional phone and area; duplicate names allowed |
| Due and payment | Add credit and record money received | DUE increases balance; PAYMENT reduces balance |
| Balance/history | Current due and date-wise transaction history | Balance is derived from confirmed ledger events |
| Voice | Speech becomes a structured draft | Voice never commits a financial event by itself |
| Explicit confirmation | Merchant checks customer, amount, type and date | Confirm button required before local ledger write |
| Offline-first | Record locally, sync later | SQLite + durable outbox + idempotent operation IDs |
| Multi-tenant | One shop cannot see another shop's data | Server derives shop membership from JWT and scopes every query |
| Subscription | Configurable plan and feature entitlement | Database-ready structure; trial duration and package prices remain configurable and unconfirmed |
| Accessibility | Simple Bangla-first use under rush-hour conditions | Large amounts, large tap targets, few navigation levels |

## 3. Confirmed exclusions for first MVP
Inventory, stock, barcode scanning, product quantity, purchase orders, ecommerce, full accounting, supplier ledger, branch management, automated SMS and advanced analytics. Supplier ledger and SMS were discussed as future options, not mandatory MVP features.

## 4. Stack decision
The requirements documents discuss Flutter or React Native for the mobile client and FastAPI as one suitable backend option. Because the student wants TypeScript plus FastAPI/Python/PostgreSQL, this project uses React Native + Expo + TypeScript, FastAPI, PostgreSQL, and local SQLite. Native speech is reached through a native module, not a paid cloud LLM.

## 5. Financial integrity
- Money is stored as integer minor units (paisa), never floating point.
- DUE has a positive balance effect.
- PAYMENT has a negative balance effect.
- Corrections should be compensating adjustment events with a reason, never silent edits/deletes.
- Operation IDs are unique and retries must not duplicate a ledger event.
- Voice recognition must never auto-post.

## 6. Voice constraints
The app requests Bengali (bn-BD) on-device recognition. Device language packs, Android version, speech service, and Bangla locale support vary. If on-device Bangla is unavailable, the app must keep manual entry available. Do not claim 90–99% recognition accuracy without dialect/device testing. Raw audio is not uploaded by this prototype.

## 7. Prototype limitations / next engineering gates
1. Complete automated tests against PostgreSQL, not only local SQLite.
2. Add Alembic migrations and a controlled database upgrade workflow.
3. Complete sync pull/reconciliation and robust multi-device conflict handling.
4. Add device-loss/reinstall restore and encrypted local database review.
5. Add tenant isolation adversarial tests and PostgreSQL Row Level Security review.
6. Complete on-device Bengali voice matrix across real low-cost Android devices and dialects.
7. Add privacy policy, consent, export/delete process, production backup monitoring, and subscription enforcement.
