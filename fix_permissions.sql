
-- GRANT Permissions for API Access
GRANT ALL ON TABLE scans TO anon, authenticated, service_role;
GRANT ALL ON TABLE driver_daily_state TO anon, authenticated, service_role;
GRANT ALL ON TABLE system_config TO anon, authenticated, service_role;

-- Ensure RLS is enabled but allows access (Simplest Policy for Demo)
ALTER TABLE scans ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Enable all access for demo" ON scans FOR ALL USING (true) WITH CHECK (true);

ALTER TABLE driver_daily_state ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Enable all access for demo" ON driver_daily_state FOR ALL USING (true) WITH CHECK (true);

-- Refresh Schema Cache (Notify Supabase)
NOTIFY pgrst, 'reload schema';
