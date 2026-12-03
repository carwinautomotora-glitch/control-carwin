# Project memory

## Product intent & audience

- **CARWIN CONTROL 3.0**: internal app for a Chilean used-car dealership (Carwin) — stock/inventory, sales, finances, expenses, reports.
- Users: 1 admin + 4 socios (read-only). Spanish UI; user communicates briefly, expects concise read-only diagnostics before authorizing changes.
- Evolution roadmap (awaiting authorization): operations hub (Tasador VIP, Peritaje Express, Dashboard web, carwin.cl, portales, Denyse IA), own commercial CRM, bridge to carwin.cl Dashboard (Supabase + Cloudinary).

## Brand personality & voice

- Spanish-language UI and assistant responses; practical, direct tone.
- User values minimal token consumption, read-only verification steps, and explicit "comprobado vs. pendiente" distinctions in diagnostics.

## Visual design & UX direction

- Views: Resumen ejecutivo, Stock (with per-vehicle gastos), Ventas, Finanzas (BalanceResumen), Gastos de oficina, Calculadoras (tarjeta/transferencia), Simulador de cuotas, Reportes gerenciales (CSV export), Ajustes; plus Login, nota de venta PDF, liquidación exportable, contrato de consignación PDF.
- One presentation photo per vehicle in CONTROL; public web Dashboard keeps its 30 commercial photos, ordering, and descriptions (do not touch).

## Decisions, constraints & rationale

- Stack: Vite + React + TS, Tailwind, Lucide, `@/` alias, `@supabase/supabase-js`, `jspdf` + `html2canvas`, realtime via Supabase Channels.
- **Supabase (comprobado):** 13 tables, all RLS enabled — `carwin_vehicles` (25 rows: 16 activos, 4 vendidos, 5 retirados; `id` UUID + `plate`; `photo_path`), `carwin_vehicle_expenses`, `carwin_office_expenses`, `carwin_sales` (folio, buyer data, transfer_mode), `carwin_sale_payments`, `carwin_sale_change_history`, `carwin_settings` (estadía diaria, comisión tarjeta, transferencia, UF), balance tables (`carwin_balance_months`, `_category_amounts`, `_metrics`, `_pending_items`, `_accounts`), `carwin_ledger_entries`. 9 migrations in `supabase/migrations/`.
- Storage: bucket `carwin-vehicle-photos`, signed URLs (15 min, auto-renew), 5 MB, JPG/PNG/WebP.
- Auth: Supabase email/password; admin = hardcoded UUID comparison in frontend + in RLS policies (`carwin_admin_access` / `carwin_socios_read`); 3.0 should migrate to roles/profiles table.
- Calculations: margen potencial = precio − compra − gastos − estadía; utilidad venta = venta − compra − gastos no cobrados (carwin/cliente/compartido, estadía congelada al vender); resultado mensual = utilidad − gastos oficina; punto de equilibrio, aging, cobranza.
- Integration feasibility: carwin.cl bridge possible via same Supabase provider (credentials/schema unverified); CRM as new tables in same Supabase (no paid services allowed).
- Backup plan: code via Bolt version history/ZIP export; data via Supabase export; must include photos bucket before first 3.0 change.
- Prior bug: missing `html2canvas` import broke download; keep imports intact on edits. TypeScript checking runs separately from build.

## Open questions & assumptions

- Never expose keys/credentials; never modify anything before explicit user authorization.
- Unverified: bucket object count & access policy; carwin.cl Supabase project/Cloudinary credentials and schema; what Denyse IA is (API?) and URLs of hub tools.
- Earlier app (liquidación tool) may have been superseded — current app is the dealership CONTROL system; mobile share/download flow from earlier context may no longer apply.
- Conditions for 3.0: preserve all functions, 16 active vehicles, historic records, users/roles, financial privacy, public web untouched, no extra paid services, prioritize automation.