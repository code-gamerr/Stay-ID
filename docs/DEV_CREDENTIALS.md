# Local dev credentials (temporary)

Generated for local testing only. **Do not use in production.**

Re-apply after changing passwords:

```powershell
npm run setup
```

| Role | Email | Password |
| --- | --- | --- |
| **Platform admin** | `admin.dev@stayid-temp.local` | Value of `SEED_ADMIN_PASSWORD` in your root `.env` (set by `npm run setup`) |
| **PG owner (demo)** | `owner.dev@stayid-temp.local` | Value of `SEED_OWNER_PASSWORD` in your root `.env` |

> Passwords are **not** stored in git. After `npm run env:setup`, edit `SEED_*` in `.env`, then run `npm run setup`. For a local-only copy with your actual passwords, use `docs/DEV_CREDENTIALS.local.md` (gitignored).

## Login

- Landing: http://localhost:5173/
- Owner sign in: http://localhost:5173/login
- Owner signup (pay → credentials): http://localhost:5173/signup?plan=growth
- **Admin console (not linked on the public site):** http://localhost:5173/console/access

Self-serve owners pay via **Razorpay** and receive a **one-time** credentials URL after payment (not emailed). Configure keys in `.env` — see **`docs/RAZORPAY_SETUP.md`**. Admins can still provision owners manually under **Admin → PG owners**.

These addresses are not real inboxes; they exist only for nexStayIn login.

## Troubleshooting login

| Symptom | Cause | Fix |
| --- | --- | --- |
| Browser: `ERR_CONNECTION_REFUSED` on `:3000` | API not running (often DB auth failed at startup) | See below |
| API log: `P1000` / credentials for `stayid` not valid | PostgreSQL user `stayid` missing or wrong password | `npm run db:init` (enter your **postgres** install password), then `npm run setup` |

```powershell
npm run db:init
npm run setup
npm run dev
```

Confirm API: http://localhost:3000/api/docs
