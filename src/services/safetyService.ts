import { supabase } from '../config/supabase';
import { Route } from '../types';

interface SafetyZone {
    id: string;
    center_lat: number;
    center_lng: number;
    radius_km: number;
    risk_level: 'low' | 'medium' | 'high';
    active_hours: string; // "18:00-06:00"
    reason: string;
}

export const safetyService = {
    async checkRouteSafety(route: Route): Promise<{ isSafetyRisk: boolean; safetyReason?: string }> {
        // 1. Get all safety zones (Optimization: In real app, use PostGIS 'ST_DWithin')
        let zones: SafetyZone[] = [];

        if (supabase) {
            const { data, error } = await supabase.from('area_safety_zones').select('*');
            if (!error && data) {
                zones = data as SafetyZone[];
            }
        }

        if (zones.length === 0) return { isSafetyRisk: false };

        const currentHour = new Date().getHours();

        for (const zone of zones) {
            // 2. Check Time
            if (this.isTimeActive(zone.active_hours, currentHour)) {
                // 3. Check Location (Pickup OR Drop within radius)
                const pLat = route.pickup_lat || 0;
                const pLng = route.pickup_lng || 0;
                const dLat = route.drop_lat || 0;
                const dLng = route.drop_lng || 0;

                const distPickup = this.getDistanceFromLatLonInKm(pLat, pLng, zone.center_lat, zone.center_lng);
                const distDrop = this.getDistanceFromLatLonInKm(dLat, dLng, zone.center_lat, zone.center_lng);

                if (distPickup <= zone.radius_km || distDrop <= zone.radius_km) {
                    return {
                        isSafetyRisk: true,
                        safetyReason: zone.reason
                    };
                }
            }
        }

        return { isSafetyRisk: false };
    },

    // Helper: Parse hours "18:00-06:00"
    isTimeActive(range: string, currentHour: number): boolean {
        try {
            const [startStr, endStr] = range.split('-');
            const start = parseInt(startStr.split(':')[0], 10);
            const end = parseInt(endStr.split(':')[0], 10);

            if (start > end) {
                // Overnight (e.g. 18 to 6)
                return currentHour >= start || currentHour < end;
            } else {
                // Same day (e.g. 9 to 17)
                return currentHour >= start && currentHour < end;
            }
        } catch (e) {
            return false;
        }
    },

    // Helper: Haversine Distance
    getDistanceFromLatLonInKm(lat1: number, lon1: number, lat2: number, lon2: number) {
        const R = 6371; // Radius of the earth in km
        const dLat = this.deg2rad(lat2 - lat1);
        const dLon = this.deg2rad(lon2 - lon1);
        const a =
            Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(this.deg2rad(lat1)) * Math.cos(this.deg2rad(lat2)) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c; // Distance in km
    },

    deg2rad(deg: number) {
        return deg * (Math.PI / 180);
    }
};
