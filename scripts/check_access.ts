
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_KEY!);

async function checkAccess() {
    console.log("Checking 'scans' table access...");
    const { data, error } = await supabase.from('scans').select('*').limit(1);

    if (error) {
        console.log("ACCESS DENIED or ERROR:", JSON.stringify(error, null, 2));
    } else {
        console.log("ACCESS GRANTED. Table is visible.");
    }
}

checkAccess();
