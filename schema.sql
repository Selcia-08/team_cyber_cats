-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. CREATE SCHEMA (Matching schema.sql)
CREATE TABLE IF NOT EXISTS admin_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 1. Delivery Partners (Drivers)
CREATE TABLE IF NOT EXISTS delivery_partners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT UNIQUE,
  password TEXT,
  name TEXT NOT NULL,
  city TEXT NOT NULL,
  status TEXT CHECK (status IN ('active', 'inactive')) DEFAULT 'active',
  
  -- Demographics & Location
  age INT,
  gender TEXT CHECK (gender IN ('male', 'female', 'other')),
  home_lat FLOAT,
  home_lng FLOAT,
  home_address TEXT,
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Routes
CREATE TABLE IF NOT EXISTS routes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  total_packages INT NOT NULL,
  estimated_time_min INT NOT NULL,
  distance_km FLOAT NOT NULL,
  traffic_index FLOAT DEFAULT 0,    -- 0.0 (clear) to 1.0 (heavy)
  weather_severity FLOAT DEFAULT 0, -- 0.0 (clear) to 1.0 (severe)
  status TEXT DEFAULT 'unassigned', -- unassigned, assigned, completed
  
  -- Navigation Data
  pickup_lat FLOAT,
  pickup_lng FLOAT,
  drop_lat FLOAT,
  drop_lng FLOAT,
  pickup_address TEXT,
  drop_address TEXT,
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Workload History
CREATE TABLE IF NOT EXISTS driver_workload_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  driver_id UUID REFERENCES delivery_partners(id),
  workload_score FLOAT NOT NULL,
  route_date DATE DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Assignments
CREATE TABLE IF NOT EXISTS route_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  route_id UUID REFERENCES routes(id),
  driver_id UUID REFERENCES delivery_partners(id),
  
  -- Route Snapshot (Strict Persistence)
  pickup_lat FLOAT NOT NULL,
  pickup_lng FLOAT NOT NULL,
  drop_lat FLOAT NOT NULL,
  drop_lng FLOAT NOT NULL,
  
  assignment_reason TEXT,
  fairness_cost_at_time FLOAT,
  
  -- Waypoint Data
  waypoint_lat FLOAT,
  waypoint_lng FLOAT,
  waypoint_reason TEXT,
  
  navigation_url TEXT NOT NULL,
  assigned_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. System Configuration (Weights)
CREATE TABLE IF NOT EXISTS system_config (
  key TEXT PRIMARY KEY,
  value_num FLOAT,
  value_str TEXT,
  description TEXT
);

-- Seed System Config with Default Weights
INSERT INTO system_config (key, value_num, description) VALUES
('weight_packages', 0.5, 'Weight for total packages'),
('weight_time', 0.3, 'Weight for estimated time in minutes'),
('weight_traffic', 50.0, 'Weight for traffic index (0-1)'),
('weight_weather', 50.0, 'Weight for weather severity (0-1)'),
('history_days', 7, 'Number of days to look back for rolling workload'),

-- Age & Safety Config
('senior_age_threshold', 50, 'Age above which easing applies'),
('senior_route_ease_factor', 0.85, 'Multiplier for route score (0-1) for seniors'),
('night_start_hour', 19, 'Hour (0-23) when night safety mode starts'),
('night_end_hour', 6, 'Hour (0-23) when night safety mode ends'),
('safety_distance_weight', 2.0, 'Penalty weight per km distance from home for night/female')
ON CONFLICT (key) DO NOTHING;

-- Seed Admin User
INSERT INTO admin_users (username, password) VALUES ('admin', 'admin@123') ON CONFLICT (username) DO NOTHING;

-- Seed Generic Drivers (Mock Data)
INSERT INTO delivery_partners (name, city, status) VALUES
('Alex Driver', 'Metro City', 'active'),
('Sam Rider', 'Metro City', 'active'),
('Jordan Courier', 'Metro City', 'active'),
('Casey Logistics', 'Metro City', 'active')
ON CONFLICT DO NOTHING;

-- Seed Some Routes (Mock Data)
INSERT INTO routes (total_packages, estimated_time_min, distance_km, traffic_index, weather_severity) VALUES
(10, 60, 15.5, 0.2, 0.0), -- Easy
(50, 240, 80.0, 0.8, 0.5), -- Hard
(25, 120, 45.0, 0.5, 0.2)  -- Medium
ON CONFLICT DO NOTHING;

-- 6. Wellness Data (Scans)
CREATE TABLE IF NOT EXISTS scans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    user_name TEXT, 
    
    -- Vitals
    heart_rate INT,
    bp_systolic INT,
    bp_diastolic INT,
    spo2 INT,
    respiration_rate INT,
    
    -- Derived Metrics
    stress_level_ps FLOAT,
    confidence FLOAT,
    baevsky_si FLOAT,
    hrv_sdnn FLOAT,
    hrv_rmssd FLOAT,
    
    metrics JSONB
);

-- Add adjusted_workload_score to route_assignments if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'route_assignments' AND column_name = 'adjusted_workload_score') THEN
        ALTER TABLE route_assignments ADD COLUMN adjusted_workload_score FLOAT;
    END IF;
END
$$;

