-- Create 'scans' table if it doesn't exist (Safeguard for local setup)
CREATE TABLE IF NOT EXISTS scans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    user_name TEXT, -- Joins with delivery_partners.name
    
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

-- Seed Sample Data (Only if table is empty)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM scans LIMIT 1) THEN
        INSERT INTO scans (user_name, stress_level_ps, confidence, hrv_rmssd, spo2, baevsky_si) VALUES
        ('Alex Driver', 80.0, 0.95, 20.0, 96, 200.0), -- High Stress, Low HRV (Should trigger easing)
        ('Sam Rider', 20.0, 0.90, 80.0, 99, 50.0);   -- Low Stress, High HRV (Status quo)
    END IF;
END
$$;
