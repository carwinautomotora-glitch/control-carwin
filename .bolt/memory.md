# Project memory

## Product intent & audience

- **CARWIN CONTROL 3.0**: internal app for a Chilean used-car dealership (Carwin) — stock/inventory, sales, finances, expenses, reports.
- Users: 1 admin + 4 socios (read-only). Spanish UI; user communicates briefly, expects concise read-only diagnostics before authorizing changes; values minimal token consumption and explicit "comprobado vs. pendiente" distinctions.
- Roadmap (awaiting authorization): operations hub (Tasador VIP, Peritaje Express, Dashboard web, carwin.cl, portales, Denyse IA), own commercial CRM, bridge to carwin.cl Dashboard (Supabase + Cloudinary).

## Brand personality & voice

- Spanish-language UI and assistant responses; practical, direct tone; honest disclosure of limitations (never claim backups done if only instructions/scripts prepared).

## Visual design & UX direction

- Views: Resumen ejecutivo, Stock (per-vehicle gastos), Ventas, Finanzas (BalanceResumen), Gastos de oficina, Calculadoras (tarjeta/transferencia), Simulador de cuotas, Reportes gerenciales (CSV export), Ajustes; plus Login, nota de venta PDF, liquidación exportable, contrato de consignación PDF.
- One presentation photo per vehicle in CONTROL; public web Dashboard keeps its 30 commercial photos (do not touch).

## Decisions, constraints & rationale

- Stack: Vite + React + TS, Tailwind, Lucide, `@/` alias, `@supabase/supabase-js`, `jspdf` + `html2canvas`, realtime via Supabase Channels. TypeScript check runs separately from build; keep html2canvas import intact (prior bug).
- **Supabase (comprobado):** 13 tables, RLS enabled — `carwin_vehicles`, `carwin_vehicle_expenses`, `carwin_office_expenses`, `carwin_sales`, `carwin_sale_payments`, `carwin_sale_change_history`, `carwin_settings`, balance tables (`carwin_balance_months`, `_category_amounts`, `_metrics`, `_pending_items`, `_accounts`), `carwin_ledger_entries`. 9 migrations in `supabase/migrations/`.
- Storage: bucket `carwin-vehicle-photos`, signed URLs (15 min, auto-renew), 5 MB, JPG/PNG/WebP. 23 JPGs, all referenced by vehicles (2 retirados sin foto, consistente).
- Auth: Supabase email/password; admin via hardcoded UUID in frontend + RLS (`carwin_admin_access` / `carwin_socios_read`); 3.0 should migrate to roles/profiles table.
- Calculations: margen potencial = precio − compra − gastos − estadía; utilidad venta = venta − compra − gastos no cobrados (estadía congelada al vender); resultado mensual = utilidad − gastos oficina; punto de equilibrio, aging, cobranza.
- **Respaldo pre-3.0 (2026-12-03, autorizado y ejecutado):** código → `backups/carwin-control-codigo-20261203.tar.gz` (43 archivos, 9 migraciones, sin dependencias). Datos → 294 registros de las 13 tablas capturados con esquema completo (columnas, checks, FKs, políticas RLS, grants, Storage), pero aún solo en el historial de conversación; pendiente escribirlos a `backups/` como archivos. Fotos → inventario hecho; descarga física binaria requiere acción manual. Versión 35 vs 36 no comparables desde el filesystem; usar Version History. Nada modificado: ni registros, ni código, ni auth, ni RLS, sin migraciones.
- No shell access a credenciales de DB; export de datos vía herramientas de Supabase por lotes.
- Integrations: carwin.cl bridge posible vía mismo Supabase (schema/credenciales sin verificar); CRM como nuevas tablas (sin servicios pagados).

## Open questions & assumptions

- Never expose keys/credentials; no changes without explicit authorization; no paid services; guardar respaldos solo en ubicaciones privadas.
- Pendiente manual: descargar 23 fotos del bucket (Storage → Download); opcional CSV desde Table Editor; ZIP del código desde Version History fuera del entorno; escribir los 294 registros a archivos `backups/` (requiere confirmación del usuario).
- Sin verificar: bucket access policy; proyecto Supabase de carwin.cl y credenciales Cloudinary; qué es Denyse IA y URLs del hub.
- Condiciones 3.0: preservar funciones, 16 vehículos activos, históricos, usuarios/roles, privacidad financiera, web pública intacta, sin servicios pagados, priorizar automatización.
- Estado actual: respaldo preparado/ejecutado parcialmente; **esperando autorización explícita para implementar 3.0**.