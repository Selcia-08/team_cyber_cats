
import { supabase } from '../src/config/supabase';

async function checkAjithData() {
    console.log("--- DEBUG START: AJITH ---");
    if (!supabase) { console.log("No Supabase"); return; }

    // 1. Search Driver
    const { data: drivers, error: dError } = await supabase
        .from('delivery_partners')
        .select('*')
        .ilike('name', '%ajith%');

    if (dError) console.error("Driver Error:", dError.message);
    else console.log("DRIVERS FOUND:", JSON.stringify(drivers, null, 2));

    if (drivers && drivers.length > 0) {
        for (const d of drivers) {
            // 2. Check Scan by ID (Correct Linkage)
            const { data: scanById, error: sError } = await supabase
                .from('scans')
                .select('*')
                .eq('id', d.id);

            console.log(`\nSCAN BY ID (${d.id}):`, JSON.stringify(scanById, null, 2));

            // 3. Check Scan by Name (Legacy Linkage)
            const { data: scanByName, error: nError } = await supabase
                .from('scans')
                .select('*')
                .ilike('user_name', `%${d.name}%`);

            console.log(`SCAN BY NAME (${d.name}):`, JSON.stringify(scanByName, null, 2));

            if (scanByName && scanByName.length > 0 && (!scanById || scanById.length === 0)) {
                console.log("!!! MISMATCH DETECTED !!! Data exists by name but not linked by ID.");
            }
        }
    } else {
        console.log("No driver named Ajith found in delivery_partners.");
    }
}

checkAjithData();
