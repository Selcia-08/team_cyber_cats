
import { supabase } from '../src/config/supabase';

async function checkSpecificUsers() {
    if (!supabase) return;

    const names = ['sujit', 'anand'];
    console.log(`Checking for users: ${names.join(', ')}`);

    // Check Drivers
    const { data: drivers, error: dError } = await supabase
        .from('delivery_partners')
        .select('*')
        .or(`name.ilike.%sujit%,name.ilike.%anand%`); // basic search

    if (dError) console.error("Driver Check Error:", dError);
    else console.table(drivers || []);

    // Check Scans
    const { data: scans, error: sError } = await supabase
        .from('scans')
        .select('*')
        .or(`user_name.ilike.%sujit%,user_name.ilike.%anand%`);

    if (sError) console.error("Scan Check Error:", sError);
    else console.table(scans || []);
}

checkSpecificUsers();
