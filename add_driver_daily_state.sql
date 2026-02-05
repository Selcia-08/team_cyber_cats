-- Create driver_daily_state table
-- Tracks daily opt-in status for wellness features
CREATE TABLE IF NOT EXISTS driver_daily_state (
    driver_id UUID NOT NULL,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    wellness_opted_in BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (driver_id, date)
);

-- Ensure Scans table exists (safeguard)
CREATE TABLE IF NOT EXISTS scans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    user_name TEXT, 
    heart_rate INT,
    bp_systolic INT,
    bp_diastolic INT,
    spo2 INT,
    respiration_rate INT,
    stress_level_ps FLOAT,
    confidence FLOAT,
    baevsky_si FLOAT,
    hrv_sdnn FLOAT,
    hrv_rmssd FLOAT,
    metrics JSONB
);
