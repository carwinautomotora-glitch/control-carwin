# Project memory

## Product intent & audience

- **CARWIN CONTROL 3.0**: internal app for a Chilean used-car dealership (Carwin) — stock/inventory, sales, finances, expenses, reports. 16 vehículos activos + históricos.
- Users: 1 admin + 4 socios (read-only). Spanish UI; user communicates briefly, expects concise diagnostics before authorizing changes; values minimal token consumption and explicit "comprobado vs. pendiente" distinctions.
- **CARWIN CONNECT 1.0** (implemented): read-only bridge between CONTROL inventory and the real CARWIN.CL inventory (external API `https://carwin-web-v11.onrender.com/api/connect/v1/stock`, GET, Bearer auth; response: ok, modo, origen, total, vehiculos[] with web_id, patente, marca, modelo, version, anio, km, precio, estado; 17 vehicles). Comparison by normalized patente, never by ID. No writes, no auto-publish, no price updates.
- Roadmap (awaiting authorization): rest of operations hub (Tasador VIP, Peritaje Express, portales, Denyse IA), own CRM, carwin.cl bridge (Supabase + Cloudinary).

## Brand personality & voice

- Spanish-language UI and assistant responses; practical, direct tone; honest disclosure of limitations (never claim backups done if only instructions/scripts prepared).

## Visual design & UX direction

- Views: Resumen ejecutivo, Stock (per-vehicle gastos), Ventas, Finanzas (BalanceResumen), Gastos de oficina, Calculadoras, Simulador de cuotas, Reportes gerenciales, Ajustes, Centro de Operaciones; plus Login, nota de venta PDF, liquidación, contrato de consignación PDF.
- CONNECT panel: professional, intense colors, good legibility, mobile-responsive; status, "Consultar inventario" button, counters, comparison table (patente, vehículo, precio CONTROL, precio WEB, diferencia, estado coincidencia).
- One presentation photo per vehicle in CONTROL; public web Dashboard keeps its 30 commercial photos (do not touch).

## Decisions, constraints & rationale

- Stack: Vite + React + TS, Tailwind, Lucide, `@/` alias, `@supabase/supabase-js`, `jspdf` + `html2canvas`, realtime via Supabase Channels. TypeScript check runs separately from build; keep html2canvas import intact (prior bug). Edge Functions used for secure external API calls.
- **Supabase (comprobado):** 13 tables, RLS enabled — vehicles, vehicle_expenses, office_expenses, sales, sale_payments, sale_change_history, settings, balance tables, ledger_entries. 9 migrations. Storage bucket `carwin-vehicle-photos`, signed URLs (15 min), 23 JPGs all referenced.
- Auth: email/password; admin via hardcoded UUID in frontend + RLS; 3.0 should migrate to roles/profiles table.
- Vehicle fields: `sale_price` = precio de venta (use for WEB comparison), `real_sale_price` in completed sales; never compare costo adquisición with published price.
- **CONNECT implementation:** Edge Function `supabase/functions/carwin-connect/index.ts` validates session + admin server-side, calls API with token stored as server secret `CARWIN_CONNECT_TOKEN` (never in frontend/VITE/localStorage/logs). `src/components/CarwinConnect.tsx` panel; wired in `App.tsx` (View type 'connect', onNavigate list) and `CentroOperaciones.tsx` inside CARWIN.CL module (web access preserved); `supabase/config.toml` added. Build + typecheck pass. Function deployed. No RLS/records/auth/module changes.
- Calculations: margen potencial, utilidad venta (estadía congelada al vender), resultado mensual, punto de equilibrio, aging, cobranza.
- Respaldo pre-3.0 (2026-12-03): código en `backups/carwin-control-codigo-20261203.tar.gz`; 294 registros de 13 tablas capturados pero aún solo en historial de conversación; fotos inventariadas, descarga física manual.
- No shell access a credenciales de DB; no paid services; integrations via same Supabase.

## Open questions & assumptions

- **PENDIENTE CRÍTICO:** secreto `CARWIN_CONNECT_TOKEN` aún no configurado en Supabase (Edge Functions → secrets); hasta entonces el panel muestra "PENDIENTE DE CONFIGURACIÓN". Usuario debe cargarlo manualmente.
- No changes without explicit authorization; never expose keys/credentials; no writes to DB; no sync de escritura ni publicación automática en CONNECT fase 1.
- Pendiente manual: descargar 23 fotos del bucket; escribir los 294 registros a `backups/` (requiere confirmación).
- Sin verificar: bucket access policy; proyecto Supabase de carwin.cl y credenciales Cloudinary; qué es Denyse IA.
- Condiciones 3.0: preservar funciones, históricos, usuarios/roles, privacidad financiera, web pública intacta, priorizar automatización.
- Estado: CONNECT 1.0 implementado en solo lectura; esperando configuración del token y autorización para el resto de 3.0.