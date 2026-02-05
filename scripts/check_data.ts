import { supabase } from '../src/config/supabase';

async function checkData() {
    if (!supabase) return;
    const { data: scans } = await supabase.from('scans').select('*');
    const { data: drivers } = await supabase.from('delivery_partners').select('id, name, full_name');

    console.log("--- DIAGNOSTIC ---");
    console.log(`Scans: ${scans?.length || 0}`);
    if (scans && scans.length > 0) console.table(scans.slice(0, 5));

    console.log(`Drivers: ${drivers?.length || 0}`);
    if (drivers && drivers.length > 0) console.table(drivers.slice(0, 5));
}

checkData();
