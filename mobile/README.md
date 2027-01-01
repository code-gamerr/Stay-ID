# nexStayIn Mobile (tenant app)

React Native (Expo) tenant app for nexStayIn — the mobile version of `frontend/tenant`. It talks to the **same nexStayIn backend** (the NestJS API hosted on Azure) via the `/api/v1` tenant + auth endpoints.

## Stack

- **Expo SDK 57** + React Native 0.86 + React 19, TypeScript
- **React Navigation** (native-stack + bottom-tabs)
- **TanStack Query** + **axios** for data, **Zustand** (+ AsyncStorage) for the session
- **expo-secure-store**, **expo-linear-gradient**, **@expo/vector-icons**, **expo-local-authentication**

## Prerequisites

- Node 20+
- The **Expo Go** app on your phone (iOS/Android), or an Android emulator / iOS simulator
- Access to a running nexStayIn backend (local or Azure)

## Setup

```bash
cd mobile
npm install
cp .env.example .env
```

Default `.env` points at a **local** Nest API (Android emulator → `http://10.0.2.2:3000/api/v1`).

| Target | `EXPO_PUBLIC_API_URL` |
|--------|----------------------|
| Android emulator + local API | `http://10.0.2.2:3000/api/v1` |
| Physical phone + local API | `http://<your-LAN-IP>:3000/api/v1` (not `localhost`) |
| Azure production API | `https://stayid-platform-api.azurewebsites.net/api/v1` |

> Native apps are not subject to CORS, and tenant OTP/PIN routes are not gated by `TENANT_APP_PUBLISHED`.

## Live development (Fast Refresh)

No Cursor/VS Code extension is required for live UI updates.

1. Start the API: from repo root `npm run dev:api` (or `cd stayid-backend && npm run start:dev`).
2. Start Expo: `cd mobile && npm start`.
3. Install **Expo Go** from the Play Store, scan the Metro QR (same Wi‑Fi), **or** press `a` for an Android emulator.

Saving a file hot-reloads the UI. Optional: [Expo Orbit](https://expo.dev/orbit) desktop launcher, or the Expo Tools / React Native Tools editor extensions for debugging only.

**Do not** rebuild/upload the production APK unless you explicitly want a live publish.

## Payments (same backend as web)

Pay tab uses `/tenant/payments`, `pay-qr`, `status`, `mock-confirm`, and `receipt`.

- **Local mock (default):** on the API set `SIGNUP_PAYMENT_MODE=mock` (or omit Razorpay keys). The app shows a **Mock** badge and **Mark as paid**.
- **Razorpay test locally:** set `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` and `SIGNUP_PAYMENT_MODE=razorpay` on the Nest `.env`, restart API, then Pay shows a real UPI QR and **I've paid — check status**.

## Run

```bash
# terminal 1 — API
npm run dev:api

# terminal 2 — mobile
cd mobile
npm start          # scan QR with Expo Go, or press a for emulator
npm run android    # open on Android emulator
npm run typecheck  # tsc --noEmit
```

## Android releases

Use the existing EAS production project and remote signing credentials. Verify the account and project before triggering an upload. Do not create a second signing identity for an existing app.

```sh
eas whoami
eas project:info
npm run build:apk
```

Verify the returned APK with Android SDK `apksigner verify --print-certs`. Compare its signer fingerprint to the approved release certificate. A debug-installed client may require uninstalling before installing the signed version, which clears local app data.

Set `VITE_MOBILE_APP_DOWNLOAD_URL` to the approved HTTPS download or store URL at web build time. The dashboard hides the download links when this is unset.

## Auth flow (mirrors the web tenant app)

1. **Phone → OTP** — `POST /auth/tenant/otp/request` then `/auth/tenant/otp/verify` (6-digit code; dev code shown in non-prod).
2. **PIN login** — returning users sign in with a 4-digit PIN (`/auth/tenant/pin-login`).
3. **New-device verification** — if the backend requires it, the app polls `/auth/device-verification/:id/status` until the PG owner approves, then completes login.

The access token is attached as a Bearer header; a 401 triggers a refresh attempt and, if that fails, drops back to the PIN/OTP screen.

## Screens

Onboarding · Login (OTP/PIN) · Home · My Identity (nexStayIn) · Property Details · Payments (pay-by-QR / mock) · Stay History · Documents · Notifications · Maintenance · Complaints · Support · Profile · Personal Info · Settings · Add Stay.

## Project structure

```
src/
├── api/queries.ts        # API client mirror of the web tenant app
├── lib/                  # api (axios), auth-session, config, format
├── store/session.ts      # Zustand session (AsyncStorage persisted)
├── theme/                # colors, spacing, radius, typography
├── components/ui/        # Screen, Card, Button, Input, Badge, Avatar, …
├── navigation/           # Root → (Onboarding | Login | App) → Tabs + detail stack
└── screens/              # one folder per feature
```

## Backend endpoints not available to tenants

The design shows document upload and "add stay", but the backend has **no tenant-facing endpoints** for these (documents are uploaded/verified by the PG owner at check-in; stays are created by owners). Those screens display real verification status where available and clearly mark the actions as owner-managed rather than calling non-existent APIs.
