# Respaldo CARWIN CONTROL — 2026-12-03 (pre 3.0)

## Contenido
- `carwin-control-codigo-20261203.tar.gz` — código fuente completo (43 archivos, sin node_modules). Incluye las 9 migraciones SQL.

## Verificación de datos (conteos comprobados en la base)
- carwin_vehicles: 25 (16 activos, 4 vendidos, 5 retirados)
- carwin_vehicle_expenses: 63 · carwin_office_expenses: 19
- carwin_sales: 6 · carwin_sale_payments: 9 · carwin_sale_change_history: 31
- carwin_settings: 1 · carwin_ledger_entries: 54
- carwin_balance_months: 5 · _category_amounts: 23 · _metrics: 4 · _accounts: 43 · _pending_items: 11
- Total: 294 registros
- Fotos bucket `carwin-vehicle-photos`: 23 archivos JPG (23 vehículos con foto; 2 retirados sin foto — consistente)

## Esquema capturado
Columnas, checks, llaves foraneas, políticas RLS (carwin_admin_access + carwin_socios_read), grants y políticas de Storage incluidas en el volcado de la sesión. Sin funciones ni triggers en el esquema público.

## Pendiente (requiere intervención manual, sin costo)
1. Descargar fotos: Supabase Dashboard → Storage → carwin-vehicle-photos → seleccionar todo → Download.
2. Descargar datos: Supabase Dashboard → Table Editor → Export CSV por cada tabla (13), o pedir al asistente que escriba los JSON al disco (autorización pendiente).
3. Comparar versión 35 vs 36: Version History (icono del reloj) → seleccionar versión → comparar. El sistema de archivos solo contiene la versión actual.

## Método de recuperación
- Código: descomprimir el .tar.gz sobre el proyecto o restaurar desde Version History.
- Esquema: las 9 migraciones en `supabase/migrations/` recrean tablas, RLS y grants en orden de fecha.
- Datos: importar CSV desde Table Editor (mismo orden: vehicles → expenses → sales → payments → history → settings → balance_months → resto del balance) o ejecutar INSERT desde los JSON.
- Fotos: volver a subir los archivos al bucket; `photo_path` en `carwin_vehicles` ya referencia cada nombre.
- Auth: usuarios y contraseñas no se exportan; se conservan en el proyecto Supabase (no hay cambio de proyecto previsto).
