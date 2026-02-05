
import { supabase } from '../src/config/supabase';

async function checkAjithData() {
    if (!supabase) {
        console.log("Supabase not initialized.");
        return;
    }

    console.log("--- SEARCHING FOR 'AJITH' ---");

    // 1. Find Driver
    const { data: drivers, error: dError } = await supabase
        .from('delivery_partners')
        .select('id, name, full_name, status')
        .or('name.ilike.%ajith%,full_name.ilike.%ajith%'); // search in both likely columns

    if (dError) console.error("Driver Error:", dError);

    if (!drivers || drivers.length === 0) {
        console.log("No driver found matching 'Ajith'.");
    } else {
        console.table(drivers);

        // 2. Check Scans for these specific Driver IDs
        for (const d of drivers) {
            const { data: scan, error: sError } = await supabase
                .from('scans')
                .select('*')
                .eq('id', d.id);

            console.log(`\nScan for Driver ID ${d.id} (${d.name}):`);
            if (sError) console.error(sError);
            if (scan && scan.length > 0) {
                console.table(scan);
            } else {
                console.log("  [NO SCAN ROWS FOUND BY ID]");
            }
        }
    }

    // 3. Check Scans by Name (loose linkage check)
    console.log("\n--- CHECKING SCANS BY NAME 'AJITH' ---");
    const { data: scansByName, error: snError } = await supabase
        .from('scans')
        .select('*')
        .ilike('user_name', '%ajith%');

    if (snError) console.error(snError);
    if (scansByName && scansByName.length > 0) {
        console.table(scansByName);
        console.log("WARNING: If these exist but didn't show up above, their 'id' does not match the driver 'id'.");
    } else {
        console.log("No scans found with user_name like 'Ajith'.");
    }
}

checkAjithData();
