-- 1. Drop table if exists to ensure clean slate (Fixes schema mismatch)
DROP TABLE IF EXISTS area_safety_zones;

-- 2. Create the table
CREATE TABLE area_safety_zones (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    center_lat FLOAT NOT NULL,
    center_lng FLOAT NOT NULL,
    radius_km FLOAT NOT NULL,
    risk_level TEXT CHECK (risk_level IN ('low', 'medium', 'high')),
    active_hours TEXT, -- Format "HH:mm-HH:mm" e.g. "18:00-06:00"
    reason TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Seed Mock Data (High Risk Zone in Chennai)
INSERT INTO area_safety_zones (center_lat, center_lng, radius_km, risk_level, active_hours, reason)
VALUES 
(13.09, 80.28, 5.0, 'high', '18:00-06:00', 'Low visibility and past incidents reported in this area during late hours.');

-- Seed Mock Data (Medium Risk Zone)
INSERT INTO area_safety_zones (center_lat, center_lng, radius_km, risk_level, active_hours, reason)
VALUES 
(11.05, 76.98, 3.0, 'medium', '22:00-05:00', 'Construction work and unlit roads.');
