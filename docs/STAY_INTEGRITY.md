# Stay and payment integrity

## Database rollout

The Prisma schema defines the tables. PostgreSQL partial unique indexes in [001_stay_integrity.sql](../stayid-backend/prisma/sql/001_stay_integrity.sql) enforce the following rules.

- A tenant and an assigned bed each have at most one current stay. Active, checkout pending and transfer pending stays count as current.
- A tenant has at most one active occupancy. A room has at most one pending reservation, matching the existing QR check-in flow.
- A scheduled rent charge with a `rent-cycle:` reference is unique per stay and due date. Manual payments can share a date.

Local setup applies the file after schema creation. For an existing installation, confirm the database target and backup first. Schedule a maintenance window because index creation blocks writes. After applying the Prisma schema, run the following from the repository root with the intended `DATABASE_URL` exported.

```sh
npx prisma db execute --schema stayid-backend/prisma/schema.prisma --file stayid-backend/prisma/sql/001_stay_integrity.sql
```

The file runs in one transaction. Duplicate keys abort the migration without deleting records. Review the conflicting stay or payment history before retrying. Reapplying the file skips existing index names. Keep the SQL in the deployment process because Prisma 6 does not manage these partial indexes through the schema.

## Concurrency

Allocation locks the tenant and destination room before checking capacity. Transfers and checkouts also lock the stay and its payments before billing changes. External payment requests run outside these transactions. A reservation marker associates the QR response with the exact pending request. A replacement invalidates the previous QR locally. A failed refresh requires another QR request. Provider-side cancellation or refunds remain separate operations.

Owner receipts lock the payment before recalculating its balance. Each manual submission is a separate receipt. Tenant confirmations check the original balance and reference, then write the receipt and notification together. The scheduler locks each candidate stay and rechecks outstanding rent before adding the next charge.

## Integration tests

Use a disposable local PostgreSQL database named `staychecks` with the `citext` extension. Set both `DATABASE_URL` and `STAY_TEST_DATABASE_URL` to its loopback connection string. The suite leaves synthetic fixtures in this database. CI creates a fresh database per run.

```sh
npx prisma db push --schema=stayid-backend/prisma/schema.prisma --skip-generate
npx prisma db execute --schema stayid-backend/prisma/schema.prisma --file stayid-backend/prisma/sql/001_stay_integrity.sql
npm --workspace @stayid/backend run build
node --test stayid-backend/tests/stay-integrity.test.cjs
```

The tests use real PostgreSQL transactions and local notification doubles. They do not exercise live Razorpay, SMS or email delivery.
