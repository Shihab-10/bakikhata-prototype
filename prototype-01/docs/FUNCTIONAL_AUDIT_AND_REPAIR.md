# BakiKhata Functional Audit and Stabilization — 4 December 2026

## What the supplied audit bundle proves

- The submitted project contains 62 source/configuration files.
- The original audit command reported TypeScript success.
- The original backend test run reported 2 passing tests. Those tests only checked simple signed-money arithmetic; they did not exercise the API, database transactions, authentication, tenant isolation, or sync.
- The backend `/health` endpoint returned HTTP 200.
- The backend was running with SQLite according to the captured `.env` mode, not PostgreSQL.
- Bangla and English dictionaries both contained 184 matching keys.
- The uploaded source contains the mobile UI and backend API, but the mobile data screens read and write the local SQLite database. The client only calls the backend for login, registration, and `POST /sync/push`. There is no server-to-device pull/reconciliation flow yet.

## High-priority issues identified

1. **Web API host was wrong by default.** The client defaulted to `10.0.2.2`, which is intended for an Android emulator and is not the correct host for a desktop browser.
2. **CORS could reject the actual Expo Web port.** The recorded backend environment allowed ports 8081 only, while the Expo server had moved to port 8083.
3. **Local records were not separated by shop/account.** Demo data, a previous account's local records, and a newly logged-in shop could share the same SQLite database. This can mix customer and ledger information.
4. **The root route always redirected to Welcome.** A saved session was not restored automatically.
5. **Screens could show stale balances/history after returning from an entry screen.** Several screens loaded data only on first mount.
6. **Paisa values were rounded away in the UI.** The input accepted decimals, but the display rounded to whole taka.
7. **Voice-confirmed decimal amounts could be rounded to a different whole-taka value before confirmation.**
8. **Voice confirmation and customer creation lacked a duplicate-submit guard.**
9. **Ledger idempotency did not compare the payload.** Reusing an operation ID with a different amount/customer could silently return the previous ledger row.
10. **The correction endpoint could reverse the same original entry more than once.**
11. **Backend validation was too permissive for customer names and business dates.**

## Stabilization changes in this patch

- Select a platform-aware API default: desktop web uses `127.0.0.1`; Android emulator uses `10.0.2.2`.
- Improve API error messages so network and validation failures are visible.
- Store the active shop ID with the login session.
- Use a separate SQLite database file for each shop and a separate demo database. Existing `bakikhata_local.db` is retained as a legacy database and is not deleted or silently merged into another account.
- Restore a saved demo/account session when the app opens.
- Refresh dashboard, customer, detail, and history screens when they regain focus.
- Preserve paisa in money formatting and reject malformed/over-precision amount input.
- Preserve decimal amounts when preparing a voice draft and prevent repeated confirmation taps.
- Add service-level checks for idempotent customer/ledger operations, tenant-scoped customer ownership, and ISO business dates.
- Reject conflicting operation-ID reuse and prevent a second correction of the same ledger row in the normal sequential request path.
- Expand backend unit tests from 2 arithmetic-only tests to 10 tests covering the core service rules.
- Add environment templates and a PowerShell patch runner that backs up existing source files and adds the Expo Web CORS origins to the existing backend `.env`.

## Important limitations that remain

These are not solved by a stabilization patch and must not be represented as complete:

- **No server-to-device pull sync:** a second device cannot yet download customers and ledger entries created on another device. The current sync is push-only.
- **No full multi-device conflict resolver or sync cursor.**
- **No database migration workflow:** the backend still creates tables with `create_all`; Alembic migrations are not wired into deployment.
- **No production PostgreSQL validation:** the captured environment uses SQLite. PostgreSQL needs its own integration test run.
- **No full API integration/security test suite:** the added tests exercise core services and schema validation; the app's real register/login/sync flows still need end-to-end testing.
- **No UI for editing/archiving customers, reversing ledger entries, opening balances, exports, or account recovery.**
- **Voice recognition requires a native development build and a device with a supported Bengali speech service/model. Web preview is not a voice acceptance test.**
- **Web token storage uses browser localStorage.** Treat the web preview as a development environment; production web authentication needs a hardened cookie/session design.
- Subscription entitlements, trial expiry, backup/restore, privacy workflow, and production monitoring are not implemented.

## Acceptance test sequence after applying

1. Restart the backend after the patch so the updated CORS settings are loaded.
2. Open the web app at `http://localhost:8083` (or the actual Expo port).
3. Register a test shop with a unique phone number. Confirm it enters the app and remains logged in after a browser refresh.
4. Add a customer, add a due, record a payment, and verify the balance and history update immediately.
5. Confirm an amount such as `৳ ১০.৫০` is displayed as `৳ ১০.৫` (not rounded to `৳ ১১`).
6. Press Sync and confirm pending operations become synced in the local status.
7. Log out, enter Demo, and verify demo records are separate from the registered shop.
8. Log back into the same shop and verify its own local records remain.
9. Repeat the test on a native Android development build for SecureStore, SQLite, and Bengali speech.
10. Do not use real customer data until PostgreSQL, backup/restore, and security gates are completed.
