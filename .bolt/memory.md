# Project memory

## Product intent & audience

- **CARWIN CONTROL 3.0**: internal app for a Chilean used-car dealership (Carwin) — stock/inventory, sales, finances, expenses, reports. 16 vehículos activos + históricos.
- Users: 1 admin + 4 socios (read-only). Spanish UI; user communicates briefly, expects concise diagnostics before authorizing changes; values minimal token consumption and explicit "comprobado vs. pendiente" distinctions.
- **CARWIN CONNECT** (read-only bridge CONTROL ↔ real CARWIN.CL inventory, external API `https://carwin-web-v11.onrender.com/api/connect/v1/stock`, GET, Bearer auth; vehicles with web_id, patente, marca, modelo, version, anio, km, precio, estado). Comparison by normalized patente, never by ID.
- **CONNECT PRO 3.0 (implementado):** sincronización real de precios solo WEB → CONTROL; CONTROL → WEB queda como simulación (propuesta + export CSV).
- **CARWIN FINANZAS PRO 1.0 (implementado en BalanceResumen.tsx):** centro de información financiera gerencial con seis pétalas. Etapa 2 pendiente: lectura real de Excel del contador.
- Roadmap (awaiting authorization): rest of operations hub (Tasador VIP, Peritaje Express, portales, Denyse IA), own CRM, carwin.cl bridge (Supabase + Cloudinary).

## Brand personality & voice

- Spanish-language UI and assistant responses; practical, direct tone; honest disclosure of limitations (never simulate success, never claim work not done).

## Visual design & UX direction

- Views: Resumen ejecutivo, Stock (per-vehicle gastos), Ventas, Finanzas (BalanceResumen), Gastos de oficina, Calculadoras, Simulador de cuotas, Reportes gerenciales, Ajustes, Centro de Operaciones; plus Login, nota de venta PDF, liquidación, contrato de consignación PDF.
- **FINANZAS PRO design language:** fondo oscuro #080E19, tarjetas #141E2E, números grandes alto contraste, colores intensos, responsive PC/móvil, evitar scroll vertical innecesario, estilos encapsulados.
- Pestañas con iconos grandes y color propio: Resumen (azul eléctrico), Balance (morado), Resultados (verde intenso), Gastos (naranjo), Pendientes (rojo), Importar Excel (dorado).
- Resumen gerencial: 8 tarjetas (saldo bancario, capital en vehículos, activos, pasivos, patrimonio neto, deuda con socio, resultado mensual y acumulado) + gráficos compactos de composición de activos, evolución mensual de resultados y distribución de gastos.
- Balance: categorías desplegables con detalle de cuentas (código + nombre + monto); patrimonio separado de pasivos. Gastos: sin tabla duplicada; gráficos por categoría + comparativo mensual + histórico editable por admin. Pendientes: tarjetas compactas agrupadas (obligaciones de pago, recuperaciones, rendiciones, acciones comerciales).
- CONNECT panel: professional, intense colors, mobile-responsive; botón verde "SINCRONIZAR PRECIOS" solo WEB → CONTROL con selección válida; confirmación previa y resultado por patente.
- One presentation photo per vehicle in CONTROL; public web Dashboard keeps its 30 commercial photos (do not touch).

## Decisions, constraints & rationale

- Stack: Vite + React + TS, Tailwind, Lucide, `@/` alias, `@supabase/supabase-js`, `jspdf` + `html2canvas`, realtime via Supabase Channels. TypeScript check runs separately from build; keep html2canvas import intact. Edge Functions for secure external API calls.
- **Supabase (comprobado):** 13 tables, RLS enabled — vehicles, vehicle_expenses, office_expenses, sales, sale_payments, sale_change_history, settings, balance tables, ledger_entries. Storage bucket `carwin-vehicle-photos`, signed URLs (15 min), 23 JPGs all referenced.
- Auth: email/password; admin via hardcoded UUID in frontend + RLS; 3.0 should migrate to roles/profiles table.
- Vehicle fields: `sale_price` = precio de venta (comparison/sync target), `real_sale_price` in completed sales; never compare costo adquisición with published price.
- **Balance data:** tablas `carwin_balance_accounts`, `carwin_balance_months`, `carwin_balance_category_amounts`, `carwin_balance_metrics`, `carwin_balance_pending_items`. No borrar/reemplazar/duplicar registros; no migraciones en esta etapa. La columna `liability` del ERP incluye cuentas patrimoniales — no interpretarla como pasivos oficiales; separar contabilidad oficial de gestión operacional. Patrón de datos faltantes: mostrar "Sin información" / "Pendiente de cierre", nunca $0; seleccionar por defecto el último cierre con información (septiembre 2026: 43 cuentas, 5 meses, 11 pendientes).
- **FINANZAS PRO security:** solo admin edita (con confirmación y validación de montos, mensajes de éxito/error visibles); socios consulta. RLS intacta.
- **CONNECT implementation:** Edge Function `supabase/functions/carwin-connect/index.ts` validates session + admin server-side; token as secret `CARWIN_CONNECT_TOKEN` (never in frontend/logs). Panel `src/components/CarwinConnect.tsx`.
- **SYNC PRO 3.0:** actualiza solo `sale_price` de vehículos activos con revalidación previa (patente normalizada, activo, precio WEB > 0, cambio real); errores individuales no detienen el resto; refresco realtime + `loadData`.
- Calculations: margen potencial, utilidad venta (estadía congelada al vender), resultado mensual, punto de equilibrio, aging, cobranza.
- Respaldo pre-3.0 (2026-12-03): código en `backups/carwin-control-codigo-20261203.tar.gz`; 294 registros de 13 tablas solo en historial de conversación; fotos inventariadas, descarga física manual.
- No shell access a credenciales de DB; no paid services; integrations via same Supabase.

## Open questions & assumptions

- **PENDIENTE CRÍTICO:** secreto `CARWIN_CONNECT_TOKEN` aún no configurado en Supabase; panel muestra "PENDIENTE DE CONFIGURACIÓN" hasta entonces.
- No changes without explicit authorization; never expose keys/credentials; no sync CONTROL → WEB real ni publicación automática. Sincronización real solo WEB → CONTROL bajo orden explícita; nunca durante desarrollo.
- Importación Excel (EEFF + Balance Análisis del contador): solo interfaz, marcada como pendiente; no simular importaciones.
- Pendiente manual: descargar 23 fotos del bucket; escribir los 294 registros a `backups/` (requiere confirmación).
- Sin verificar: bucket access policy; proyecto Supabase de carwin.cl y credenciales Cloudinary; qué es Denyse IA.
- Condiciones 3.0: preservar funciones, históricos, usuarios/roles, privacidad financiera, web pública intacta, priorizar automatización. No tocar costos, gastos, ventas, fotos ni datos de CARWIN.CL.