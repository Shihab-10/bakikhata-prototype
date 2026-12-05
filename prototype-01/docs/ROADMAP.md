# Development roadmap

## Prototype 01 — Foundation (this ZIP)
- Expo React Native TypeScript mobile shell
- Bangla-first dashboard, customer list, customer ledger, history, settings
- Manual due/payment entry
- Native speech recognition integration and explicit draft confirmation
- Bangla amount parsing baseline
- Local SQLite and durable outbox
- FastAPI auth, customer, ledger, dashboard, and idempotent push-sync endpoints
- PostgreSQL Docker Compose

## Prototype 02 — Complete core workflow
- Customer query by name/alias/phone with same-name disambiguation improvements
- Full customer and ledger API pull into SQLite
- Incremental sync cursor and server acknowledgement reconciliation
- Retry/backoff, conflict screen, device identity, and sync logs
- Correction/reversal UI with reason and audit history
- Opening balance workflow
- Date filters and customer ledger export
- Integration and tenant-isolation tests against PostgreSQL

## Prototype 03 — Voice and accessibility
- Device capability screen for Bangla locale and on-device model availability
- Bangla STT device matrix and sample phrase test runner
- Voice balance query and voice history query
- Optional Bangla TTS when installed offline voice is available
- Dialect grammar normalization, negation and ambiguity handling
- Manual fallback on every voice screen

## Prototype 04 — SaaS management
- Server-side plan entitlements and configurable trial expiry
- Shop profile and account recovery flow
- Admin web console for shops, plans, trials and support actions
- Subscription read-only policy after expiry
- Data export, restore, delete request workflow and audit trails

## Prototype 05 — Pilot readiness
- PostgreSQL RLS review and adversarial cross-tenant tests
- Backup/restore rehearsal and device replacement flow
- Airplane-mode 72-hour test, force-close/restart, duplicate retry and multi-device tests
- Budget Android performance and Bengali speech tests
- Privacy notice, microphone consent, pilot support flow
- Android signed APK/AAB build and 20-shop private pilot

A phase is not called complete just because the screen exists. Each feature must pass its acceptance tests.
