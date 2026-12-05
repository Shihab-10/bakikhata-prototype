# BakiKhata — Prototype 01

Bangladesh-focused, Bangla-first, mobile-first digital credit ledger. This is the first runnable foundation package.

## Technology
- Mobile: React Native + Expo SDK 58 + TypeScript + Expo Router
- Backend: Python + FastAPI
- Main database: PostgreSQL
- Offline database: SQLite (`expo-sqlite`)
- Voice: native Android/iOS speech recognition through `expo-speech-recognition`; on-device recognition is requested and manual entry is always available.

## Prototype 01 includes
- Mobile dashboard, customer list, customer ledger, transaction history
- Add customer, add due, record payment
- Voice-to-draft flow with Bangla amount parsing and explicit confirmation
- Local SQLite storage, pending outbox operations, and reconnect-triggered push sync
- FastAPI registration/login, tenant-scoped customer and ledger APIs, batch sync endpoint
- PostgreSQL Docker Compose setup
- Demo data so the mobile app can be explored before connecting a real account

## Important scope boundaries
This first version intentionally excludes inventory, stock, barcode, product quantity, purchase orders, POS, supplier ledger, branch management, automated SMS, and complex accounting. These are outside the teacher's initial MVP scope.

## Prerequisites
- Node.js 22.13 or newer (Expo SDK 58 requirement)
- npm
- Python 3.12+
- PostgreSQL 16 OR Docker Desktop with Docker Compose
- Android Studio + Android SDK for building a native Android development app/APK
- Android phone on the same Wi-Fi as the PC, or an Android emulator

## Quick start
See `docs/STEP_01_SETUP.md`. Do not skip the order in that guide.

## Prototype status
The first package implements local offline writes and idempotent push-sync foundations; full pull/reconciliation, multi-device conflict resolution, and restore are later engineering gates.

This is a development prototype, not a production SaaS release. Before real shop data is used, complete the security, backup/restore, sync conflict, privacy, and device-level voice QA gates in `docs/PROJECT_ANALYSIS.md`.


## Development data and account isolation

The local development backend may use SQLite when `backend/.env` is configured with a SQLite `DATABASE_URL`. Use PostgreSQL for shared testing and deployment; do not treat the local SQLite file as a production backup.

The mobile client keeps a separate local SQLite database for Demo mode and for each registered shop. Existing `bakikhata_local.db` files from older prototype versions are retained as legacy data and are not automatically merged into a new account, to avoid mixing one shop's records with another shop.
