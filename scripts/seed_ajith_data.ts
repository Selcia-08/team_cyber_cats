
import { supabase } from '../src/config/supabase';

async function seedAjithData() {
    console.log("--- SEEDING DATA FOR 'AJITH' ---");
    if (!supabase) { console.log("No Supabase connection."); return; }

    // 1. Find ALL drivers matching "Ajith"
    const { data: drivers, error } = await supabase
        .from('delivery_partners')
        .select('*')
        .or('name.ilike.%ajith%,username.ilike.%ajith%');

    if (error) {
        console.error("Error finding drivers:", error.message);
        return;
    }

    if (!drivers || drivers.length === 0) {
        console.log("No drivers found matching 'Ajith'.");
        return;
    }

    console.log(`Found ${drivers.length} driver(s) matching 'Ajith'. Seeding data...`);

    // 2. Insert Scan for EACH Ajith
    for (const d of drivers) {
        const mockMetrics = {
            id: d.id, // CRITICAL: Link by ID
            user_name: d.name,
            heart_rate: 72 + Math.floor(Math.random() * 10),
            systolic_bp: 120,
            diastolic_bp: 80,
            sp_o2: 98,
            respiration_rate: 14,
            stress_level: 'Low',
            hrv_rmssd: 45.5,
            confidence: 0.95,
            created_at: new Date().toISOString()
        };

        const { error: upsertError } = await supabase
            .from('scans')
            .upsert(mockMetrics);

        if (upsertError) {
            console.error(`Failed to seed for ${d.name} (${d.username}):`, upsertError.message);
        } else {
            console.log(`✅ Seeded wellness data for: ${d.name} (Username: ${d.username})`);

            // Also ensure they are opted-in for today so UI shows it immediately
            const { error: optInError } = await supabase
                .from('driver_daily_state')
                .upsert({
                    driver_id: d.id,
                    date: new Date().toISOString().split('T')[0],
                    wellness_opted_in: true,
                    last_updated: new Date().toISOString()
                });

            if (optInError) console.error(`  - Failed to auto-opt-in: ${optInError.message}`);
            else console.log(`  - Auto-opted-in for today.`);
        }
    }

    console.log("\n--- SEED COMPLETE ---");
    console.log("You can now login as any of these users and see the data.");
}

seedAjithData();
