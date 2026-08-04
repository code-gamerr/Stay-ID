# Stay-ID design system

Unified product language across dashboard, tenant web, and mobile.

## Brand

| Token | Value | Use |
|-------|-------|-----|
| Brand | `#0F5C4D` | Primary CTAs, focus, tenant accents |
| Brand dark | `#0C4C3F` | Hover / pressed |
| Brand soft | `#E6F2EF` | Soft fills |
| Background | `#F6F7F9` | App canvas (mobile) |
| Admin | `#6366f1` | Admin chrome only (role cue) |
| Ink | `#0f172a` | Primary text |
| Paper | `#f1f5f9` | App canvas |
| Surface | `#ffffff` | Panels |
| Line | `#e2e8f0` | Borders |

**Type:** Plus Jakarta Sans (display) + DM Sans (UI).

## Information architecture

### Owner dashboard
- **Main:** Dashboard, Tenants, Check-in, Payments, Properties
- **Hubs:** Tenants & stays, Property, Billing, Operations, Automation & Comms, History & Reports, Account
- Mobile tabs: Home · Tenants · Check-in · Pay · Menu

### Admin
Grouped: Overview · Owners & Sales · Verification · Risk & Trust · Platform · Support

### Tenant (web + mobile)
Tabs: **Home · Stays · Pay · Profile**  
Help (maintenance / PG complaints / StayID support) lives under Profile → Help.  
Notifications: header bell only.

## Components

- Dashboard: `Button`, `Card`, `Input`, `Select`, `Modal`, `Tabs`, `FormField`, `Toast`, …
- Tenant web: `Button`, `Card`, `Input`, `Badge`, `EmptyState`, `Toast`
- Mobile: theme tokens + UI kit under `mobile/src/components/ui`

Cards are for interactive / dense data containers — avoid wrapping every block.
