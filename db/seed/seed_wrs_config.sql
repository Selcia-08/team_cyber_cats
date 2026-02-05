
-- WRS Configuration Parameters
INSERT INTO system_config (key, value_num, description) VALUES
-- Baselines
('hrv_rmssd_baseline', 50.0, 'Baseline HRV RMSSD for normalization'),
('stress_ps_max', 100.0, 'Maximum Stress Score for normalization'),
('baevsky_max', 150.0, 'Maximum Baevsky SI for normalization'),

-- Weights (Step 3) - Must sum to roughly 1.0 or scale appropriately
('wellness_w1_hrv', 0.4, 'Weight for HRV Score'),
('wellness_w2_stress', 0.3, 'Weight for Stress Score'),
('wellness_w3_spo2', 0.1, 'Weight for SpO2 Score'),
('wellness_w4_cardio', 0.2, 'Weight for Cardio Load Score'),

-- Confidence Blending (Step 4)
('wellness_neutral_wrs', 0.5, 'Neutral WRS value when confidence is low'),
('wellness_confidence_min', 0.4, 'Minimum confidence to use scan data'),

-- Explanation Threshold
('explanation_confidence_threshold', 0.7, 'Minimum confidence to trigger explanation')
ON CONFLICT (key) DO UPDATE SET value_num = EXCLUDED.value_num;
