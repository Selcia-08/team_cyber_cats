
import { supabase } from '../src/config/supabase';
import fs from 'fs';
import path from 'path';

async function runIdentityFix() {
    console.log("--- APPLYING IDENTITY LINKAGE FIX (SQL) ---");

    if (!supabase) {
        console.error("Supabase client not initialized.");
        return;
    }

    try {
        const sqlPath = path.join(__dirname, '../fix_identity_linkage.sql');
        const sql = fs.readFileSync(sqlPath, 'utf8');

        // Split by semicolon to run statements individually (if RPC supports single query only)
        // Usually exec_sql handles blocks, but splitting gives better feedback.
        // Given complexity, let's try running the whole block or split.
        // The provided SQL has multiple statements.
        // Let's run it as one block first.

        console.log("Executing SQL...");
        const { data, error } = await supabase.rpc('exec_sql', { sql_query: sql });

        if (error) {
            console.error("SQL Execution Failed:", error);
            // Fallback: If exec_sql expects single statement, split it.
        } else {
            console.log("SQL Executed Successfully.");
            if (data) console.log("Output:", data);
        }

    } catch (e) {
        console.error("Error running identity fix:", e);
    }
}

runIdentityFix();
