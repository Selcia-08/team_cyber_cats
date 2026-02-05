
import { supabase } from '../src/config/supabase';

async function seedAllDriversWellness() {
    console.log("--- SEEDING WELLNESS FOR ALL DRIVERS ---");
    if (!supabase) { console.log("No Supabase connection."); return; }

    // 1. Fetch ALL drivers
    const { data: drivers, error } = await supabase
        .from('delivery_partners')
        .select('*');

    if (error || !drivers) {
        console.error("Error fetching drivers:", error?.message);
        return;
    }

    console.log(`Found ${drivers.length} drivers. Generating wellness data...`);

    let outcomes = { success: 0, failed: 0 };

    for (const d of drivers) {
        // Generate random realistic vitals
        const heartRate = 60 + Math.floor(Math.random() * 40); // 60-100
        const systolic = 110 + Math.floor(Math.random() * 30); // 110-140
        const hrv = 20 + Math.floor(Math.random() * 80); // 20-100
        const stress = Math.floor(Math.random() * 100); // 0-100
        const confidence = 0.85 + (Math.random() * 0.15); // 0.85-1.00 (High confidence)

        const mockMetrics = {
            id: d.id, // Strictly linked
            user_name: d.name,
            heart_rate: heartRate,
            systolic_bp: systolic,
            diastolic_bp: 80,
            sp_o2: 97 + Math.floor(Math.random() * 3), // 97-100
            respiration_rate: 12 + Math.floor(Math.random() * 8),
            stress_level: stress > 50 ? 'High' : 'Low',
            stress_level_ps: stress, // Numeric stress
            hrv_rmssd: hrv,
            baevsky_si: 50 + Math.floor(Math.random() * 100), // 50-150
            confidence: confidence,
            created_at: new Date().toISOString()
        };

        // UPSERT SCAN
        const { error: scanError } = await supabase
            .from('scans')
            .upsert(mockMetrics);

        if (scanError) {
            console.error(`X Scan Failed [${d.name}]:`, JSON.stringify(scanError, null, 2));
            outcomes.failed++;
        } else {
            // OPT-IN FOR TODAY
            const { error: optError } = await supabase
                .from('driver_daily_state')
                .upsert({
                    driver_id: d.id,
                    date: new Date().toISOString().split('T')[0],
                    wellness_opted_in: true,
                    last_updated: new Date().toISOString()
                });

            if (optError) {
                console.error(`X Opt-In Failed [${d.name}]:`, optError.message);
                outcomes.failed++;
            } else {
                outcomes.success++;
            }
        }
    }

    console.log(`\n--- SEED COMPLETE ---`);
    console.log(`Success: ${outcomes.success}`);
    console.log(`Failed: ${outcomes.failed}`);
}

seedAllDriversWellness();
