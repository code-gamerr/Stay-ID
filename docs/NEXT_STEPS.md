# What to do next (local StayID)

Follow these steps in order from the repo root (`Stay-ID`). You only need to do **steps 1–2 once**; after that, use **step 3** whenever you develop.

---

## 1. One-time: PostgreSQL

PostgreSQL must be running (Windows service **postgresql-x64-18** or similar).

Create the app database user and database (matches `.env`):

```powershell
cd "C:\Users\Arnav Singh\Documents\Codes\Stay-ID"
npm run db:init
```

When prompted, enter the **postgres** superuser password from your PostgreSQL install (not `stayid`).

If this fails with “password authentication failed for user postgres”, fix or reset that password in pgAdmin, then run `npm run db:init` again.

---

## 2. One-time: schema + seed users

```powershell
npm run setup
```

This runs Prisma (`db push`) and seeds the admin and demo owner accounts from `.env` (`SEED_*`).

---

## 3. Every dev session: start the app

```powershell
npm run dev
```

Wait until you see something like:

- `StayID API http://localhost:3000/api/docs`
- Vite ready on port **5173**

**Check:**

| Check | URL |
| --- | --- |
| API docs | http://localhost:3000/api/docs |
| Landing | http://localhost:5173/ |

If nothing listens on **3000**, the API crashed—read the `[api]` lines in the terminal (often database `P1000` → repeat steps 1–2).

---

## 4. Sign in

Use **Platform admin** on the login page.

Credentials: **`docs/DEV_CREDENTIALS.md`**

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin.dev@stayid-temp.local` | `3VZT6yQnj3!A!cL@` |
| PG owner (demo) | `owner.dev@stayid-temp.local` | `RuJ6YqcRPMU7$zcW` |

- Admin login: http://localhost:5173/login?intent=admin  
- Owner login: http://localhost:5173/login?intent=owner  

After admin login, use **PG owners** in the admin console to create real owner accounts.

---

## 5. Quick troubleshooting

| Problem | What to do |
| --- | --- |
| `ERR_CONNECTION_REFUSED` on port 3000 | API not running → `npm run dev`; fix DB errors first |
| Login says API unreachable | Same as above; confirm http://localhost:3000/api/docs opens |
| `P1000` / `stayid` credentials invalid | `npm run db:init` → `npm run setup` → `npm run dev` |
| Wrong email/password (API is up) | Use values in `DEV_CREDENTIALS.md`; re-run `npm run setup` if you changed `SEED_*` in `.env` |
| Favicon 404 in browser | Harmless; ignore |

---

## 6. Optional later

- Change dev passwords: edit `SEED_*` in `.env`, then `npm run setup`
- API only: `npm run dev:api`
- Frontend only: `npm run dev:dashboard`
- Production notes: `docs/PRODUCTION.md`
- **Full product roadmap:** `docs/PRODUCT_ARCHITECTURE.md`

### Platform module schemas (billing, operations, automation, communication)

After pulling schema updates, stop `npm run dev`, then:

```powershell
cd stayid-backend
npx prisma db push
npm run db:seed
```

If `db push` fails on missing schemas, run the SQL in `database/platform-modules.md` first.

---

## Checklist

- [ ] PostgreSQL service running
- [ ] `npm run db:init` succeeded
- [ ] `npm run setup` succeeded
- [ ] `npm run dev` — API on :3000, web on :5173
- [ ] Signed in as admin at http://localhost:5173/login?intent=admin
