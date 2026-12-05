# API contract — Prototype 01

Base path: `/api/v1`

## Public
- `POST /auth/register` — create owner + shop + membership + trial record.
- `POST /auth/login` — issue bearer JWT.

## Authenticated (shop is derived from the signed JWT and membership)
- `GET /auth/me`
- `GET /dashboard/summary`
- `GET /customers?q=...`
- `POST /customers`
- `GET /customers/{customer_id}`
- `PATCH /customers/{customer_id}`
- `GET /customers/{customer_id}/ledger`
- `GET /ledger?customer_id=...&limit=...`
- `POST /ledger`
- `POST /ledger/{entry_id}/reverse?reason=...`
- `POST /sync/push`
- `GET /sync/status`

All money values ending in `_minor` are integer paisa. `DUE` adds to the customer's due; `PAYMENT` subtracts. The sync push operation uses stable operation IDs and a server-computed payload hash to detect accidental reuse with a changed payload.

Prototype 01 does not yet implement a complete pull cursor, server-side row-level security policy, or multi-device conflict resolver. Those are explicit later gates.
