-- Add adjusted_workload_score to route_assignments
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'route_assignments' AND column_name = 'adjusted_workload_score') THEN
        ALTER TABLE route_assignments ADD COLUMN adjusted_workload_score FLOAT;
    END IF;
END
$$;

-- Seed System Config with Wellness Weights and Thresholds
INSERT INTO system_config (key, value_num, description) VALUES
-- Weights for Base WRS
('wellness_w1_hrv', 0.4, 'Weight for HRV Score'),
('wellness_w2_stress', 0.3, 'Weight for Stress Score'),
('wellness_w3_spo2', 0.1, 'Weight for SpO2 Score'),
('wellness_w4_cardio', 0.2, 'Weight for Cardio Load Score'),

-- Normalization Baselines (Can be tuned by admin)
('hrv_rmssd_baseline', 100.0, 'Baseline RMSSD for normalization'),
('stress_ps_max', 100.0, 'Max Stress Level for normalization'),
('baevsky_max', 150.0, 'Max Baevsky Index for normalization'),

-- Confidence & Neutral Logic
('wellness_confidence_min', 0.5, 'Minimum confidence to use scan'),
('wellness_neutral_wrs', 0.5, 'Neutral WRS value for low confidence blending'),
('explanation_confidence_threshold', 0.7, 'Confidence threshold to mention wellness in explanation'),

-- Readiness Thresholds & Multipliers
('readiness_high_threshold', 0.8, 'Threshold for High Readiness'),
('readiness_medium_threshold', 0.5, 'Threshold for Medium Readiness'),

('multiplier_high_readiness', 1.0, 'Workload multiplier for High Readiness (No easing)'),
('multiplier_medium_readiness', 0.9, 'Workload multiplier for Medium Readiness (10% easing)'),
('multiplier_low_readiness', 0.8, 'Workload multiplier for Low Readiness (20% easing)')

ON CONFLICT (key) DO UPDATE SET value_num = EXCLUDED.value_num;
