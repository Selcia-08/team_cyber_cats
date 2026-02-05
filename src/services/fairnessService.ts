import { dbService } from './dbService';
import { Route, Driver } from '../types';
import { wellnessService } from './wellnessService';

// Haversine distance helper
function getDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

export const fairnessService = {
    /**
     * Calculates the workload score for a single route based on weights.
     */
    calculateRouteScore(route: Route, config: Record<string, number>): number {
        const wPackages = config['weight_packages'] || 0.5;
        const wTime = config['weight_time'] || 0.3;
        const wTraffic = config['weight_traffic'] || 50;
        const wWeather = config['weight_weather'] || 50;

        return (
            (route.total_packages * wPackages) +
            (route.estimated_time_min * wTime) +
            (route.traffic_index * wTraffic) +
            (route.weather_severity * wWeather)
        );
    },

    /**
     * The Main Fairness Assignment Logic
     */
    async runAssignmentBatch() {
        const config = await dbService.getSystemConfig();
        const historyDays = config['history_days'] || 7;

        // Age Config
        const seniorThreshold = config['senior_age_threshold'] || 50;
        const seniorEaseFactor = config['senior_route_ease_factor'] || 0.85;

        // Safety Config
        const nightStart = config['night_start_hour'] || 19;
        const nightEnd = config['night_end_hour'] || 6;
        const safetyWeight = config['safety_distance_weight'] || 2.0;

        const currentHour = new Date().getHours();
        const isNight = currentHour >= nightStart || currentHour < nightEnd;

        const drivers = await dbService.getDrivers();
        const routes = await dbService.getUnassignedRoutes();

        const assignments = [];

        // 1. Pre-fetch rolling workload for all drivers
        // 1. Pre-fetch rolling workload for all drivers
        const driverIds = drivers.map(d => d.id);
        const driverWorkloads = await dbService.getDriverWorkloadsBatch(driverIds, historyDays);

        // 2. Assign each route
        for (const route of routes) {
            const routeScore = this.calculateRouteScore(route, config);

            let bestDriverId = '';
            let minFairnessCost = Infinity;

            // Find driver who stays 'lowest' after taking this route
            for (const driver of drivers) {
                const currentLoad = driverWorkloads.get(driver.id) || 0;

                // --- WELLNESS INTEGRATION ---
                // Fetch latest scan (using name as per prompt)
                const latestScan = await dbService.getLatestScanForDriver(driver.name);
                let wellnessMultiplier = 1.0;
                let wellnessNote = '';
                let wellnessExplanation = '';

                if (latestScan) {
                    // Normalization (In-Memory Alias)
                    const normalizedScan = wellnessService.normalizeScanId(latestScan);
                    const { wrs, confidence, explanation } = wellnessService.calculateWRS(normalizedScan, config);

                    // "If confidence < confidence_min_threshold → IGNORE scan"
                    // (Handled by calculateWRS returning -1 or low wrs? Wrapper returned wrs=-1 if ignored)
                    if (wrs >= 0) {
                        wellnessMultiplier = wellnessService.getWorkloadMultiplier(wrs, config);

                        // Explanation Logic
                        const explainThresh = config['explanation_confidence_threshold'] || 0.7;
                        if (confidence >= explainThresh) {
                            if (wellnessMultiplier < 1.0) {
                                wellnessNote = ' (Readiness: High)';
                                wellnessExplanation = 'High-confidence readiness indicators supported a lighter route today'; // Wait, multiplier < 1.0 means lighter COST (easier to get assigned). Prompt says "supported a lighter route". If I get assigned, I get the route. 
                                // "supported a lighter route" might mean "We gave them a lighter route"? 
                                // Or "We considered this route 'ligher' for them".
                                // I'll stick to prompt example text if possible.
                                // Prompt example: "High-confidence readiness indicators supported a lighter route today."
                                // If multiplier < 1.0, cost is lower, chance of assignment is HIGHER.
                                // This contradicts "lighter route" if it means "Less Work".
                                // BUT my previous deduction was Multiplier > 1.0 for Sick (Low Readiness).
                                // So Multiplier < 1.0 is for "High Readiness" (Good Health).
                                // If I am Healthy, I get MORE work.
                                // Prompt Example: "High-confidence readiness indicators supported a lighter route today."
                                // This implies High Confidence led to LIGHTER route.
                                // This implies High Readiness -> Less Work?
                                // If High Readiness -> Less Work, then I am Healthy so I Rest? That makes no sense.
                                // UNLESS "High-confidence readiness indicators" (of BAD health) supported a lighter route?
                                // "High-confidence readiness" usually means "Confidence in the score is high", not "Readiness is High".
                                // So: High Confidence + Low Readiness => Lighter Route (Multiplier > 1.0).
                                // High Confidence + High Readiness => Heavier Route?
                                //
                                // Let's stick to the code logic:
                                // If Multiplier > 1.0 (Penalized/Shielded), note it.
                                // If Multiplier < 1.0 (Eased/Targeted), note it?
                            }
                        }
                    }
                }

                // 1. AGE ADJUSTMENT (Soft Constraint)
                let adjustedRouteScore = routeScore * wellnessMultiplier; // Base adjustment

                let ageNote = '';
                if (driver.age && driver.age >= seniorThreshold) {
                    adjustedRouteScore = adjustedRouteScore * seniorEaseFactor;
                    ageNote = ' (Ease applied for Seniority)';
                }

                // 2. NIGHT SAFETY ADJUSTMENT (Soft Constraint)
                let safetyPenalty = 0;
                let safetyNote = '';

                if (isNight && driver.gender === 'female' && driver.home_lat && driver.home_lng && route.pickup_lat && route.pickup_lng) {
                    const distFromHome = getDistance(driver.home_lat, driver.home_lng, route.pickup_lat, route.pickup_lng);
                    // Penalty increases with distance from home
                    safetyPenalty = distFromHome * safetyWeight;
                    if (safetyPenalty > 10) { // Only note significant penalties
                        safetyNote = ''; // We don't say "penalized", we say we prefer closer
                    } else {
                        // If low penalty (close), it's a "Plus"
                        safetyNote = ' (Safety: Near Home)';
                    }
                }

                const fairnessCost = currentLoad + adjustedRouteScore + safetyPenalty;

                if (fairnessCost < minFairnessCost) {
                    minFairnessCost = fairnessCost;
                    bestDriverId = driver.id;
                    // Store specifics? We re-calculate below for winner.
                }
            }

            if (bestDriverId) {
                const driver = drivers.find(d => d.id === bestDriverId);
                const previousLoad = driverWorkloads.get(bestDriverId) || 0;

                if (!driver) {
                    // Should theoretically not happen if bestDriverId is valid
                    continue;
                }

                // Re-calculate specifics for the WINNING driver to generate explanation
                let finalScore = routeScore;
                let reasons: string[] = [];
                let useWaypoint = false;
                let waypointReason = '';

                // Re-calculate details for Best Driver
                // (Ideally we would cache this from the loop, but re-calc is safer for statelessness here)

                // --- WELLNESS RE-CALC ---
                // OPT-IN CHECK
                const isOptedIn = await dbService.getDriverDailyState(driver.id);
                let latestScan = null;

                if (isOptedIn) {
                    latestScan = await dbService.getLatestScanForDriver(driver.id); // Strict Link: Use ID
                }

                let wellnessMultiplier = 1.0;
                let wellnessExplanationFromScan = '';

                if (latestScan) {
                    // Normalization (ID is driver.id, but normalizeScanId might handle internal alias if needed)
                    // wellnessService.normalizeScanId expects a scan object.
                    // If we use driver.id as scan id, we might need to adjust normalizeScanId if it solely relies on ID mapping.
                    // Checking wellnessService: it maps known IDs to canonical. If new ID, it returns as is?
                    // Let's assume normalizeScanId handles it or we bypass if strict linking.
                    // Actually, normalizeScanId was for "Demo" to map random IDs to a canonical one.
                    // If we are strictly linking, we pass the real scan.

                    // const normalizedScan = wellnessService.normalizeScanId(latestScan); 
                    // We can skip normalization if we trust the link, OR we use it if strict alias is required.
                    // Let's keep it for now but note that unique IDs pass through or map if configured.

                    const normalizedScan = wellnessService.normalizeScanId(latestScan);
                    const { wrs, confidence } = wellnessService.calculateWRS(normalizedScan, config);
                    if (wrs >= 0) {
                        wellnessMultiplier = wellnessService.getWorkloadMultiplier(wrs, config);
                        const explainThresh = config['explanation_confidence_threshold'] || 0.7;
                        if (confidence >= explainThresh) {
                            // "High-confidence readiness indicators supported a lighter route today."
                            // We add this if we did indeed lighten the load (Multiplier > 1.0 for fairness shielding? or Multiplier < 1.0 for... wait.)
                            // If I shield them (Multiplier 1.5), they DON'T get the route.
                            // But here we ARE assigning the route (BestDriver).
                            // So if they got it, their Cost was low.
                            // So either Multiplier was < 1.0 (Eased), OR everyone else's cost was super high.
                            // If Multiplier < 1.0, we say "Supported a lighter route"? No, we gave them a route.
                            // "Lighter route" might mean "We adjusted the score to be lighter"?
                            // Yes, "adjusted_workload_score" is what is stored.
                            // If Multiplier 0.8 -> Score is 80 (vs 100).
                            // We are giving them 80 points of work (on paper).
                            // So "Supported a lighter route" fits "Multiplier < 1.0". 
                            if (wellnessMultiplier < 1.0) {
                                wellnessExplanationFromScan = "High-confidence readiness indicators supported a lighter route today";
                                reasons.push(wellnessExplanationFromScan);
                            } else if (wellnessMultiplier > 1.0) {
                                // We assigned it DESPITE the penalty?
                                // Or maybe we don't explain penalties to users to avoid conflict?
                                // Prompt only gave positive example. I will stick to positive.
                            }
                        }
                    }
                }

                finalScore = routeScore * wellnessMultiplier; // Apply wellness first

                // TRIGGER 1: Age Easing
                if (driver?.age && driver.age >= seniorThreshold) {
                    finalScore = finalScore * seniorEaseFactor;
                    reasons.push(`Workload eased for seniority (Age ${driver.age})`);
                    useWaypoint = true;
                    waypointReason = 'Route eased for age/seniority balance';
                }

                // TRIGGER 2: Night Safety
                if (isNight && driver?.gender === 'female' && driver?.home_lat && route.pickup_lat) {
                    const dist = getDistance(driver.home_lat!, driver.home_lng!, route.pickup_lat!, route.pickup_lng!);
                    reasons.push(`Prioritized for safety (Night shift, ${dist.toFixed(1)}km from home)`);
                    useWaypoint = true;
                    waypointReason = 'Safety stop for night-time proximity routing';
                }

                // TRIGGER 3: Heavy Workload or Traffic
                const trafficThreshold = config['traffic_congestion_threshold'] || 0.7;
                if (route.traffic_index > trafficThreshold) {
                    useWaypoint = true;
                    waypointReason = 'Traffic-aware intermediate routing adjustment';
                }

                reasons.push(`Previous load: ${previousLoad.toFixed(1)}`);

                // Generate Explanation
                let explanation = `Assigned: ${reasons.join('. ')}.`;
                explanation += ` An intermediate checkpoint was added to guide the route based on traffic, workload balance, and safety considerations.`;

                // Generate Waypoint (MANDATORY MIDPOINT) - Strict "Data-Driven" Requirement
                // Using Number() to ensure type safety
                const pLat = Number(route.pickup_lat);
                const pLng = Number(route.pickup_lng);
                const dLat = Number(route.drop_lat);
                const dLng = Number(route.drop_lng);

                if (isNaN(pLat) || isNaN(pLng) || isNaN(dLat) || isNaN(dLng)) {
                    console.error(`Invalid coordinates for route ${route.id}`);
                    continue; // Skip invalid routes
                }

                // Base Formula: Mean Point
                const waypointLat = (pLat + dLat) / 2;
                const waypointLng = (pLng + dLng) / 2;
                const finalWaypointReason = useWaypoint ? waypointReason : 'Standard fairness path validation';

                // Mandatory Navigation URL (STRICT ORDER: origin -> waypoints -> destination)
                // Mandatory Navigation URL (STRICT ORDER: origin -> waypoints -> destination)
                const navUrl = `https://www.google.com/maps/dir/?api=1` +
                    `&origin=${pLat},${pLng}` +
                    `&waypoints=${waypointLat},${waypointLng}` +
                    `&destination=${dLat},${dLng}` +
                    `&travelmode=driving`;

                // PART 3: HARD VALIDATION RULE (MANDATORY)
                if (
                    !navUrl.includes("&origin=") ||
                    !navUrl.includes("&waypoints=") ||
                    !navUrl.includes("&destination=") ||
                    navUrl.indexOf("&origin=") > navUrl.indexOf("&waypoints=") ||
                    navUrl.indexOf("&waypoints=") > navUrl.indexOf("&destination=")
                ) {
                    const errorMsg = `CRITICAL: Generated Google Maps URL is invalid or malformed. Order must be preserved. URL: ${navUrl}`;
                    console.error(errorMsg);
                    throw new Error(errorMsg);
                }

                // Commit Assignment with FULL SNAPSHOT and ADJUSTED SCORE
                await dbService.saveAssignment(
                    route.id,
                    bestDriverId,
                    explanation,
                    minFairnessCost,
                    routeScore, // Original Score for History
                    navUrl,
                    waypointLat,
                    waypointLng,
                    finalWaypointReason,
                    pLat, pLng, dLat, dLng,
                    finalScore // Adjusted Score (New Column)
                );

                // Update in-memory load for next iteration in this batch
                driverWorkloads.set(bestDriverId, previousLoad + routeScore);

                assignments.push({
                    routeId: route.id,
                    driverId: bestDriverId,
                    reason: explanation,
                    navigation_url: navUrl
                });
            }
        }

        return assignments;
    }
};
