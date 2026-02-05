
import { supabase } from '../src/config/supabase';

async function findAjith() {
    if (!supabase) return;
    const { data } = await supabase
        .from('delivery_partners')
        .select('id, name, username')
        .ilike('name', '%ajith%');

    console.log("AJITH SEARCH RESULT:");
    console.log(JSON.stringify(data, null, 2));
}

findAjith();
