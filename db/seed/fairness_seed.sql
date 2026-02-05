-- =================================================================================================
-- FAIRNESS DISPATCH SYSTEM - SEED DATA v1
-- Purpose: Realistic, deterministic dataset for validating fairness logic.
-- =================================================================================================

-- 1. CLEANUP (Idempotency)
TRUNCATE TABLE route_assignments CASCADE;
TRUNCATE TABLE driver_workload_history CASCADE;
TRUNCATE TABLE routes CASCADE;
TRUNCATE TABLE delivery_partners CASCADE;
TRUNCATE TABLE system_config CASCADE;

-- 2. SYSTEM CONFIGURATION
-- Defines the mathematical constants for the fairness engine.
INSERT INTO system_config (key, value_num, description) VALUES
-- Weights (The Formula)
('weight_packages', 0.5, 'Impact of package count on score'),
('weight_time', 0.3, 'Impact of estimated minutes on score'),
('weight_traffic', 50.0, 'Impact of traffic index (0-1) on score'),
('weight_weather', 50.0, 'Impact of weather severity (0-1) on score'),

-- Thresholds & Rules
('history_days', 5, 'Number of days to look back for rolling workload'),
('traffic_congestion_threshold', 0.7, 'Traffic index above this is considered heavy'),
('weather_severity_threshold', 0.6, 'Weather index above this is considered severe'),
('recent_heavy_route_penalty', 15.0, 'Extra cost added if driver had a heavy route yesterday');

-- 3. DELIVERY PARTNERS (12 Drivers)
-- We design 3 groups:
-- Group A: Overworked (Should receive EASY routes)
-- Group B: Underworked (Should receive HARD routes)
-- Group C: Balanced/New (Should receive MEDIUM routes)

INSERT INTO delivery_partners (id, name, city, status) VALUES
('a0000000-0000-0000-0000-000000000001', 'Alex Overworked', 'Metro City', 'active'),
('a0000000-0000-0000-0000-000000000002', 'Sarah Busy', 'Metro City', 'active'),
('a0000000-0000-0000-0000-000000000003', 'Mike Exhausted', 'Metro City', 'active'),
('a0000000-0000-0000-0000-000000000004', 'Jenny Tired', 'Metro City', 'active'),

('b0000000-0000-0000-0000-000000000001', 'Sam Fresh', 'Metro City', 'active'),
('b0000000-0000-0000-0000-000000000002', 'Chris Newbie', 'Metro City', 'active'),
('b0000000-0000-0000-0000-000000000003', 'Pat Idle', 'Metro City', 'active'),
('b0000000-0000-0000-0000-000000000004', 'Taylor Rested', 'Metro City', 'active'),

('c0000000-0000-0000-0000-000000000001', 'Jordan Average', 'Metro City', 'active'),
('c0000000-0000-0000-0000-000000000002', 'Casey Regular', 'Metro City', 'active'),
('c0000000-0000-0000-0000-000000000003', 'Jamie Standard', 'Metro City', 'active'),
('c0000000-0000-0000-0000-000000000004', 'Morgan Balanced', 'Metro City', 'active');


-- 4. DRIVER WORKLOAD HISTORY (Last 5 Days)
-- Populating history to establish the "Fairness State"
-- Rule: High score ~ 200, Low score ~ 50, Avg ~ 100

INSERT INTO driver_workload_history (driver_id, workload_score, route_date) VALUES
-- GROUP A (Overworked) - Consistently high scores
('a0000000-0000-0000-0000-000000000001', 180.5, CURRENT_DATE - INTERVAL '1 day'),
('a0000000-0000-0000-0000-000000000001', 190.0, CURRENT_DATE - INTERVAL '2 days'),
('a0000000-0000-0000-0000-000000000001', 210.0, CURRENT_DATE - INTERVAL '3 days'),

('a0000000-0000-0000-0000-000000000002', 170.0, CURRENT_DATE - INTERVAL '1 day'),
('a0000000-0000-0000-0000-000000000002', 175.5, CURRENT_DATE - INTERVAL '2 days'),
('a0000000-0000-0000-0000-000000000002', 180.0, CURRENT_DATE - INTERVAL '3 days'),

('a0000000-0000-0000-0000-000000000003', 200.0, CURRENT_DATE - INTERVAL '1 day'),
('a0000000-0000-0000-0000-000000000003', 195.0, CURRENT_DATE - INTERVAL '2 days'),

('a0000000-0000-0000-0000-000000000004', 160.0, CURRENT_DATE - INTERVAL '1 day'), -- Slightly less than others but still high

-- GROUP B (Underworked) - Consistently low or missing scores (rest days)
('b0000000-0000-0000-0000-000000000001', 40.0, CURRENT_DATE - INTERVAL '2 days'), -- Rested yesterday
('b0000000-0000-0000-0000-000000000002', 50.0, CURRENT_DATE - INTERVAL '3 days'), -- Rested 2 days
('b0000000-0000-0000-0000-000000000003', 30.0, CURRENT_DATE - INTERVAL '1 day'),  -- Very light route yesterday
-- Taylor Rested (b...4) has NO history (New employee or long vacation) -> Score 0

-- GROUP C (Balanced) - Mix of medium days
('c0000000-0000-0000-0000-000000000001', 100.0, CURRENT_DATE - INTERVAL '1 day'),
('c0000000-0000-0000-0000-000000000001', 110.0, CURRENT_DATE - INTERVAL '2 days'),

('c0000000-0000-0000-0000-000000000002', 120.0, CURRENT_DATE - INTERVAL '1 day'),

('c0000000-0000-0000-0000-000000000003', 90.0, CURRENT_DATE - INTERVAL '1 day'),
('c0000000-0000-0000-0000-000000000003', 95.0, CURRENT_DATE - INTERVAL '2 days'),

('c0000000-0000-0000-0000-000000000004', 105.0, CURRENT_DATE - INTERVAL '1 day');


-- 5. ROUTES (Unassigned)
-- Designed to test the fairness engine
-- "Workload Score" estimates included in comments based on weights:
-- Pkg*0.5 + Min*0.3 + Traffic*50 + Weather*50

INSERT INTO routes (total_packages, estimated_time_min, distance_km, traffic_index, weather_severity, status) VALUES
-- HARD Routes (High Packages, High Traffic, Bad Weather)
-- Score approx: (80*0.5) + (180*0.3) + (0.9*50) + (0.8*50) = 40 + 54 + 45 + 40 = 179
(80, 180, 60.5, 0.9, 0.8, 'unassigned'), -- Should go to Group B (Underworked)

-- Score approx: (70*0.5) + (200*0.3) + (0.5*50) + (0.2*50) = 35 + 60 + 25 + 10 = 130
(70, 200, 50.0, 0.5, 0.2, 'unassigned'),

-- MEDIUM Routes
-- Score approx: (40*0.5) + (90*0.3) + (0.3*50) + (0.0*50) = 20 + 27 + 15 + 0 = 62
(40, 90, 25.0, 0.3, 0.0, 'unassigned'), -- Should go to Group C or B

-- Score approx: (35*0.5) + (100*0.3) + (0.4*50) + (0.0*50) = 17.5 + 30 + 20 + 0 = 67.5
(35, 100, 30.0, 0.4, 0.0, 'unassigned'),

-- EASY Routes (Low Packages, Clear Traffic)
-- Score approx: (10*0.5) + (45*0.3) + (0.1*50) + (0.0*50) = 5 + 13.5 + 5 + 0 = 23.5
(10, 45, 10.0, 0.1, 0.0, 'unassigned'),  -- Should go to Group A (Overworked)

-- Score approx: (15*0.5) + (30*0.3) + (0.0*50) + (0.0*50) = 7.5 + 9 + 0 + 0 = 16.5
(15, 30, 8.0, 0.0, 0.0, 'unassigned'),

-- EXTENDED DATASET FOR SCALE (More variations)
(12, 50, 12.0, 0.2, 0.0, 'unassigned'), -- Easy
(10, 40, 9.5, 0.1, 0.0, 'unassigned'),  -- Easy
(90, 240, 100.0, 1.0, 0.5, 'unassigned'), -- Very Hard
(5, 20, 5.0, 0.0, 0.0, 'unassigned'),    -- Very Easy
(45, 110, 35.0, 0.6, 0.3, 'unassigned'), -- Medium-Hard
(30, 80, 20.0, 0.2, 0.1, 'unassigned'),  -- Medium-Easy
(100, 300, 120.0, 0.8, 1.0, 'unassigned'), -- Nightmare Route
(25, 60, 15.0, 0.1, 0.0, 'unassigned'),  -- Easy
(60, 150, 45.0, 0.5, 0.5, 'unassigned'); -- Hard
