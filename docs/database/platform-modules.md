# nexStayIn Platform Database Modules

Extension schemas for the PG Operating System layer. **Existing v1 tables are unchanged** — see `stayid-backend/prisma/schema.prisma`.

## Schema map

| PostgreSQL schema | Purpose |
| --- | --- |
| `auth` | Login, RBAC, sessions |
| `identity` | Tenants, verification, reputation |
| `property` | Owners, properties, rooms, **beds**, occupancy |
| `stay` | Stays, payments (v1 ledger), deposits, feedback |
| `billing` | Invoices, transactions, tokens, refunds, penalties, reminders, receipts |
| `operations` | Complaints, maintenance, escalations |
| `automation` | Rules, templates, scheduled notifications, logs, reminder settings |
| `communication` | Messages, announcements, chats, channel delivery logs |
| `threat` | Fraud, investigations, risk |
| `audit` | Audit + access logs |

## Billing (`billing`)

```
Stay ──< RentInvoice ──< PaymentTransaction
                    ├──< PaymentReminder
                    └──< Receipt
Stay ──< TokenAmount
Stay ──< Refund
Stay ──< Penalty (no FK in v1 — stayId indexed)
```

| Table | Replaces / extends |
| --- | --- |
| `rent_invoices` | Formal monthly rent billing (v1 uses `stay.Payment` as simple ledger) |
| `payment_transactions` | Gateway / bank transfer records |
| `token_amounts` | Booking token tracking at join time |
| `refunds` | Deposit refund workflow |
| `penalties` | Late fee / penalty charges |
| `payment_reminders` | Scheduled reminder jobs |
| `receipts` | Generated receipt artifacts |

**Migration strategy:** Continue using `Payment` for v1 UI. Phase 3 generates `RentInvoice` rows and links transactions.

## Operations (`operations`)

```
ComplaintCategory ──< Complaint ──< ComplaintUpdate
                              └──< EscalationLog
Property ──< MaintenanceRequest
Stay ──? Complaint / MaintenanceRequest
```

## Automation (`automation`)

```
Owner ──< AutomationRule ──< ScheduledNotification ──< NotificationLog
      ├──< NotificationTemplate
      └──< ReminderSetting
```

Trigger types: `RENT_DUE_BEFORE`, `RENT_DUE_AFTER`, `PAYMENT_CONFIRMED`, `CHECKIN`, `CHECKOUT`, `COMPLAINT_UPDATE`, `CUSTOM`.

Channels: `EMAIL`, `SMS`, `WHATSAPP`, `PUSH`, `IN_APP`.

## Communication (`communication`)

```
Owner ──< Announcement
Chat ──< ChatMessage
Message (direct outbound/inbound log)
EmailLog / SmsLog / PushLog (delivery audit)
```

## Property beds (`property.beds`)

```
Room ──< Bed ──< Stay (optional bedId)
```

Enables per-bed allocation within shared rooms (typical PG/hostel layout).

## Indexes (performance)

- `idx_invoices_owner_due` — overdue rent scans for automation cron
- `idx_reminders_scheduled` — worker pickup queue
- `idx_scheduled_due` — notification dispatcher
- `idx_complaints_owner_status` — owner complaint dashboard
- `idx_beds_room_status` — bed allocation UI

## Apply locally

```bash
cd stayid-backend
npx prisma db push   # dev
# or
npx prisma migrate dev --name platform_modules
```

Create PostgreSQL schemas if `db push` fails:

```sql
CREATE SCHEMA IF NOT EXISTS billing;
CREATE SCHEMA IF NOT EXISTS operations;
CREATE SCHEMA IF NOT EXISTS automation;
CREATE SCHEMA IF NOT EXISTS communication;
```
