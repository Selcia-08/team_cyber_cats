
import { supabase } from '../src/config/supabase';

async function seedWRSConfig() {
    console.log("--- SEEDING WRS CONFIG ---");
    if (!supabase) return;

    const configs = [
        { key: 'hrv_rmssd_baseline', value_num: 50.0, description: 'Baseline HRV RMSSD' },
        { key: 'stress_ps_max', value_num: 100.0, description: 'Max Stress Score' },
        { key: 'baevsky_max', value_num: 150.0, description: 'Max Baevsky SI' },
        { key: 'wellness_w1_hrv', value_num: 0.4, description: 'Weight HRV' },
        { key: 'wellness_w2_stress', value_num: 0.3, description: 'Weight Stress' },
        { key: 'wellness_w3_spo2', value_num: 0.1, description: 'Weight SpO2' },
        { key: 'wellness_w4_cardio', value_num: 0.2, description: 'Weight Cardio' },
        { key: 'wellness_neutral_wrs', value_num: 0.5, description: 'Neutral WRS' },
        { key: 'wellness_confidence_min', value_num: 0.4, description: 'Min Confidence' },
        { key: 'explanation_confidence_threshold', value_num: 0.7, description: 'Explanation items' }
    ];

    const { error } = await supabase
        .from('system_config')
        .upsert(configs, { onConflict: 'key' });

    if (error) {
        console.error("Error seeding config:", error.message);
    } else {
        console.log("✅ WRS Configuration seeded successfully.");
    }
}

seedWRSConfig();
