import { supabase } from '../src/config/supabase';
import fs from 'fs';
import path from 'path';

async function runMigration() {
    console.log("Applying Opt-in Wellness Migration...");

    try {
        const sqlPath = path.join(__dirname, '../add_driver_daily_state.sql');
        const sql = fs.readFileSync(sqlPath, 'utf8');

        if (supabase) {
            console.log("Applying add_driver_daily_state.sql...");
            const { error } = await supabase.rpc('exec_sql', { sql_query: sql });
            if (error) {
                console.error("Migration failed:", error);
                // Fallback: If exec_sql RPC doesn't exist or fails, user might need to run manually.
                // But we assume it exists from previous steps.
            }
            else console.log("Migration success.");

        } else {
            console.log("Supabase not connected. Skipping migration (MOCK MODE).");
        }

    } catch (e) {
        console.error("Migration Error:", e);
    }
}

runMigration();
