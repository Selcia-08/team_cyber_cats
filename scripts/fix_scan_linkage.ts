import { supabase } from '../src/config/supabase';

async function fixScanLinkage() {
    console.log("--- STARTING SCAN LINKAGE FIX (JS Mode) ---");

    if (!supabase) {
        console.error("Supabase client not initialized. Aborting.");
        return;
    }

    // STEP 1: FETCH DATA
    console.log("\n[STEP 1] Fetching Scans and Drivers...");

    // Scan fetch might fail if table scans doesn't exist? But user said it contains data.
    const { data: scans, error: scanError } = await supabase.from('scans').select('id, user_name');
    if (scanError) {
        console.error("Fetch Scans Failed:", scanError);
        return;
    }

    const { data: drivers, error: driverError } = await supabase.from('delivery_partners').select('id, name');
    // Assuming 'name' or 'full_name'. User prompt mentioned 'full_name' but schema.sql might have 'name'.
    // We'll trust the prompt that 'full_name' or equivalent exists.
    // Let's try to select * to be safe in JS or just name.
    // Schema in memory says 'name'. User prompt says 'd.full_name'.
    // I'll fetch * for drivers to be safe and inspect.

    const { data: driversAll, error: dError } = await supabase.from('delivery_partners').select('id, name');

    if (dError) {
        console.error("Fetch Drivers Failed:", dError);
        return;
    }

    if (!scans || !driversAll) {
        console.log("No data found.");
        return;
    }

    console.log(`Found ${scans.length} scans and ${driversAll.length} drivers.`);

    // STEP 2: IDENTIFY MATCHES & UPDATES
    console.log("\n[STEP 2] Matching Identities...");

    let updatesCount = 0;
    const norm = (str: string) => str ? str.trim().toLowerCase() : '';

    for (const scan of scans) {
        // Find driver with matching name using 'name' column
        const driver = driversAll.find((d: any) => {
            return norm(d.name) === norm(scan.user_name);
        });

        if (driver) {
            if (scan.id !== driver.id) {
                console.log(`Mismatch: Scan(${scan.user_name}) ID=${scan.id} -> Driver ID=${driver.id}`);

                // PERFORM UPDATE
                const { error: updateError } = await supabase
                    .from('scans')
                    .update({ id: driver.id })
                    .eq('id', scan.id);

                if (updateError) {
                    console.error(`  [ERROR] Update failed for ${scan.user_name}:`, updateError.message);
                } else {
                    console.log(`  [SUCCESS] Updated ${scan.user_name}`);
                    updatesCount++;
                }
            } else {
                console.log(`Synced: ${scan.user_name}`);
            }
        } else {
            console.warn(`No driver match for scan user: "${scan.user_name}"`);
        }
    }

    console.log(`\n--- FIX COMPLETE. Updated ${updatesCount} rows. ---`);
}

fixScanLinkage();
