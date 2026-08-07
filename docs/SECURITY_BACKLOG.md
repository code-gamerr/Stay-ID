# Security backlog (nexStayIn)

Tracked follow-ups from external / authenticated reviews. Check items off when done.

## Do before treating the Azure host as production-safe

- [ ] **Rotate / disable seed accounts** on `stayid-platform-api` (`admin.dev@stayid-temp.local`, `owner.dev@stayid-temp.local`). Credentials were shared in chat and work on the public hostname.
- [ ] Set Azure `SEED_DEMO_ACCOUNTS=false` (or remove `SEED_*` app settings) so deploys cannot re-bootstrap demo logins.
- [ ] Change the owner quick PIN again after any review (last known weak PINs were exercised; do not leave reviewer-known values).
- [ ] Put **`rzp_live_*`** + live secret on Azure when real money is intended (currently keeping `rzp_test_*` by choice).
- [ ] Confirm JWT `JWT_SECRET` entropy and store via Key Vault / App Setting ref — not a short shared secret.
- [ ] Restrict SCM/Kudu and rotate publish credentials after credential exposure.

## Auth hardening (remaining)

- [ ] Account lockout after repeated PIN/password failures (beyond IP throttle).
- [ ] MFA for admin (and high-value owner actions).
- [ ] Stronger password policy than “min length 8”.
- [ ] CAPTCHA / bot protection on public signup + sales contact.
- [ ] Optional: split marketing SPA origin from API origin.

## AuthZ / data (remaining)

- [ ] Second-owner IDOR battery (payments, stays, complaints, device approvals).
- [ ] Sub-owner privilege boundary tests.
- [ ] Payment verify + Razorpay webhook signature bypass tests.
- [ ] Aadhaar search with a real enrolled number → hash/mask only; no raw 12-digit in API/logs/UI storage.
- [ ] Automated authz tests for every `:id` route.

## Already addressed in code (redeploy to Azure to take effect)

- Aadhaar not persisted in `sessionStorage` (memory-only draft).
- Local QR generation (no `api.qrserver.com`).
- Tighter CSP + `Permissions-Policy` + CORP `same-origin`.
- Quieter production validation / Nest 404 messages.
- App Service HTTPS Only + TLS 1.2 (Azure config).
- Owner PIN: exactly 6 digits + denylist/sequence checks; PIN login throttle 5/min.
- Refresh cookie/session TTL: **14 days** (was 90); refresh already rotates server-side.
- Logout: no longer throws 500 when session/user edge-cases occur; always clears cookie.

## Docs / hygiene

- [ ] Never commit seed passwords (scrubbed from `docs/NEXT_STEPS.md`; use `DEV_CREDENTIALS.md` + local `.env` only).
- [ ] Keep `DEPLOY_PUBLISH.md` from advertising bootstrap emails as production logins.
