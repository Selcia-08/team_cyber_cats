import { safetyService } from '../src/services/safetyService';
import { supabase } from '../src/config/supabase';
import dotenv from 'dotenv';
dotenv.config();

async function testSafety() {
    console.log("Testing Safety Service...");

    // 1. Create a TEST ZONE that causes a risk at CURRENT TIME
    // High Risk Zone at (10, 10), active 00:00-24:00
    const { data: zone, error } = await supabase.from('area_safety_zones').insert({
        center_lat: 10,
        center_lng: 10,
        radius_km: 100, // Huge radius
        risk_level: 'high',
        active_hours: '00:00-23:59', // Always active
        reason: 'TEST ZONE: Verification of Safety Advisory'
    }).select().single();

    if (error) {
        console.error("Failed to create test zone:", error);
        return;
    }
    console.log("Test Zone Created:", zone.id);

    // 2. Test a Route inside this zone
    const testRoute: any = {
        pickup_lat: 10.01,
        pickup_lng: 10.01,
        drop_lat: 10.02,
        drop_lng: 10.02
    };

    const result = await safetyService.checkRouteSafety(testRoute);
    console.log("Safety Check Result (Should be TRUE):", result);

    // 3. Cleanup
    await supabase.from('area_safety_zones').delete().eq('id', zone.id);
    console.log("Test Zone Deleted.");
}

testSafety();
