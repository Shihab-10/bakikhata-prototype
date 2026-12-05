# BakiKhata Prototype 01 — Deployment Notes

## Vercel web build
The repository-root Vercel project builds the Expo app from `prototype-01/mobile`.
The build command is `npx expo export --platform web`, and the output is
`prototype-01/mobile/dist`.

The app is configured for Expo Router's single-page web output. Vercel rewrites
app routes to `/`. Cross-origin isolation headers are configured for the
Expo SQLite WebAssembly runtime.

## Demo mode
The web app's local Demo mode is available without a hosted API. Demo records
are stored in the browser's local database/storage for that browser.

## Cloud accounts and sync
The mobile app's default API address is local development (`127.0.0.1:8000`).
Production registration/login and server sync will not work until a reachable
FastAPI deployment is configured as the Vercel environment variable:

`EXPO_PUBLIC_API_URL=https://YOUR-API-HOST/api/v1`

Do not use the placeholder above as a real URL. Configure the actual backend
URL and its database/secrets in the hosting provider before enabling cloud use.
The existing repository-root `backend/` and static `frontend/` are preserved;
the new backend source is in `prototype-01/backend`.

## Native Android/iOS
The Expo source remains available for native builds through EAS. A Vercel web
deployment does not create an Android APK or iOS binary.
