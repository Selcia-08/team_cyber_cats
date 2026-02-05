import { dbService } from './dbService';
import { supabase } from '../config/supabase';
import { safetyService } from './safetyService';

export const authService = {
    async login(username: string, password: string) { // Plaintext for demo as requested
        // 1. Try DB Login
        if (supabase) {
            try {
                // Check Admin
                const { data: admin, error: adminError } = await supabase
                    .from('admin_users')
                    .select('*')
                    .eq('username', username)
                    .eq('password', password)
                    .single();

                if (!adminError && admin) {
                    return { success: true, role: 'admin', user: admin };
                }

                // If table doesn't exist, adminError will be present. 
                // We should check if it's a "relation does not exist" error to fallback.
                if (adminError && adminError.code === '42P01') {
                    console.warn('Admin table missing, falling back to MOCK mode.');
                    // Fallthrough to mock
                } else {
                    // Check Driver
                    const { data: driver, error: driverError } = await supabase
                        .from('delivery_partners')
                        .select('*')
                        .eq('username', username)
                        .eq('password', password)
                        .single();

                    if (!driverError && driver) {
                        return { success: true, role: 'driver', user: driver };
                    }

                    if (driverError && driverError.code === '42P01') {
                        console.warn('Driver table missing, falling back to MOCK mode.');
                        // Fallthrough to mock
                    } else if (!adminError) {
                        // If tables exist but no match found -> Invalid Creds
                        return { success: false, message: 'Invalid credentials' };
                    }
                }
            } catch (err) {
                console.error('DB Auth Error, utilizing mock:', err);
                // Fallthrough to mock
            }
        }

        // 2. Mock Fallback (If DB missing or failed)
        console.log(`Attempting Mock Login for: ${username}`);

        if (username === 'admin' && password === 'admin@123') {
            return { success: true, role: 'admin', user: { id: 'mock-admin', username: 'admin' } };
        }

        // Mock Driver Login
        // We need to fetch drivers from dbService (which also has a mock fallback)
        const drivers = await dbService.getDrivers();
        // Check if any driver matches credentials
        // In seed: username = lowercase name, pass = username@123
        // Mock data usually has "Alex Driver", "Sam Rider"
        // Let's support the mock names: "alex" -> "Alex Driver"

        const mockTarget = drivers.find(d => {
            const mockUser = d.name.split(' ')[0].toLowerCase();
            return username === mockUser || username === d.name.toLowerCase();
        });

        if (mockTarget && password === `${username}@123`) {
            return { success: true, role: 'driver', user: mockTarget };
        }

        // Hardcoded generic backup for "aarav" as promised in README
        if (username === 'aarav' && password === 'aarav@123') {
            return { success: true, role: 'driver', user: { id: 'd-mock-aarav', name: 'Aarav Kumar', city: 'Chennai' } };
        }

        if (username === 'priya' && password === 'priya@123') {
            return { success: true, role: 'driver', user: { id: 'd-mock-priya', name: 'Priya Raj', city: 'Chennai' } };
        }

        return { success: false, message: 'Invalid credentials (Mock)' };
    },

    async getDriverAssignment(driverId: string) {
        if (supabase) {
            const { data } = await supabase
                .from('route_assignments')
                .select(`
                    *,
                    routes (*)
                `)
                .eq('driver_id', driverId)
                .order('assigned_at', { ascending: false })
                .limit(1)
                .single();
            if (data && data.routes) {
                // Feature: Safety Advisory
                // We must ensure lat/lng are numbers.
                const pLat = Number(data.routes.pickup_lat);
                const pLng = Number(data.routes.pickup_lng);
                const dLat = Number(data.routes.drop_lat);
                const dLng = Number(data.routes.drop_lng);

                // Create a clean route object with numbers
                const safeRoute = { ...data.routes, pickup_lat: pLat, pickup_lng: pLng, drop_lat: dLat, drop_lng: dLng };

                const safetyStatus = await safetyService.checkRouteSafety(safeRoute);

                return {
                    ...data,
                    isSafetyRisk: safetyStatus.isSafetyRisk,
                    safetyReason: safetyStatus.safetyReason
                };
            }
            return data;
        } else {
            // Mock
            return {
                route_id: 'route-123',
                driver_id: driverId,
                assignment_reason: 'Mock assignment',
                fairness_cost_at_time: 10,
                navigation_url: 'https://maps.google.com',
                routes: {
                    pickup_address: 'Mock Pickup',
                    drop_address: 'Mock Drop',
                    distance_km: 15,
                    estimated_time_min: 45
                }
            };
        }
    }
};
