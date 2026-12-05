/*
# Create CARWIN CONNECT sync history table

1. New Tables
- `carwin_sync_history`: persistent log of every price synchronization made from CARWIN CONNECT.
  - `id` (uuid, primary key)
  - `synced_at` (timestamptz, default now()) — date/time of the sync
  - `user_email` (text) — account that executed it
  - `patente` (text) — normalized plate
  - `modelo` (text) — vehicle model for display
  - `direccion` (text) — 'web_to_control' or 'control_to_web'
  - `precio_anterior` (numeric) — price before the sync
  - `precio_nuevo` (numeric) — price after the sync
  - `resultado` (text) — 'exitoso', 'fallido' or 'parcial'
  - `detalle` (text) — human-readable detail (error message, verification note)
2. Security
- Enable RLS on `carwin_sync_history`.
- SELECT for admin + socios (same UUID lists used across the app).
- INSERT only for the admin (syncs are executed by the admin).
- DELETE only for the admin (cleanup of test entries).
3. Grants
- GRANT SELECT, INSERT, DELETE to authenticated (RLS still scopes rows).
*/
CREATE TABLE IF NOT EXISTS carwin_sync_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  synced_at timestamptz NOT NULL DEFAULT now(),
  user_email text NOT NULL DEFAULT '',
  patente text NOT NULL,
  modelo text NOT NULL DEFAULT '',
  direccion text NOT NULL CHECK (direccion = ANY (ARRAY['web_to_control'::text, 'control_to_web'::text])),
  precio_anterior numeric NOT NULL DEFAULT 0,
  precio_nuevo numeric NOT NULL DEFAULT 0,
  resultado text NOT NULL CHECK (resultado = ANY (ARRAY['exitoso'::text, 'fallido'::text, 'parcial'::text])),
  detalle text NOT NULL DEFAULT ''
);

ALTER TABLE carwin_sync_history ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, DELETE ON carwin_sync_history TO authenticated;

DROP POLICY IF EXISTS "carwin_sync_history_read" ON carwin_sync_history;
CREATE POLICY "carwin_sync_history_read"
ON carwin_sync_history FOR SELECT
TO authenticated
USING (
  auth.uid() = '9c806a5f-812c-4a07-bbd5-c0dd1c5909ad'
  OR auth.uid() IN (
    '4ed42112-0000-0000-0000-000000000000'::uuid,
    'db00cce6-0000-0000-0000-000000000000'::uuid,
    'f8afd3ef-0000-0000-0000-000000000000'::uuid,
    '88f34da0-0000-0000-0000-000000000000'::uuid
  )
);

DROP POLICY IF EXISTS "carwin_sync_history_insert_admin" ON carwin_sync_history;
CREATE POLICY "carwin_sync_history_insert_admin"
ON carwin_sync_history FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = '9c806a5f-812c-4a07-bbd5-c0dd1c5909ad');

DROP POLICY IF EXISTS "carwin_sync_history_delete_admin" ON carwin_sync_history;
CREATE POLICY "carwin_sync_history_delete_admin"
ON carwin_sync_history FOR DELETE
TO authenticated
USING (auth.uid() = '9c806a5f-812c-4a07-bbd5-c0dd1c5909ad');
