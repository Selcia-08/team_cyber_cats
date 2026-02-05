import { supabase } from '../src/config/supabase';
import fs from 'fs';
import path from 'path';

async function runMigration() {
    console.log("Applying Database Migrations...");

    try {
        const scansSqlPath = path.join(__dirname, '../add_scans_table.sql');
        const wellnessSqlPath = path.join(__dirname, '../add_wellness_columns.sql');

        const scansSql = fs.readFileSync(scansSqlPath, 'utf8');
        const wellnessSql = fs.readFileSync(wellnessSqlPath, 'utf8');

        if (supabase) {
            // 1. Create Scans Table
            console.log("Applying add_scans_table.sql...");
            const { error: sError } = await supabase.rpc('exec_sql', { sql_query: scansSql });
            if (sError) console.error("Scans migration failed:", sError);
            else console.log("Scans migration success.");

            // 2. Add Wellness Columns
            console.log("Applying add_wellness_columns.sql...");
            const { error: wError } = await supabase.rpc('exec_sql', { sql_query: wellnessSql });
            if (wError) console.error("Wellness columns migration failed:", wError);
            else console.log("Wellness columns migration success.");

        } else {
            console.log("Supabase not connected. Skipping migration (MOCK MODE).");
        }

    } catch (e) {
        console.error("Migration Error:", e);
    }
}

runMigration();
