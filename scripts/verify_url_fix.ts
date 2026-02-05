import { fairnessService } from '../src/services/fairnessService';
import { Route, Driver } from '../src/types';

// Mock DB service to avoid actual DB calls during test if possible,
// but fairnessService imports it directly. We might need to rely on the logic being pure enough
// or mock the dbService methods if possible.
// For this specific test, we want to test the `runAssignmentBatch` method's URL generation logic.
// However, `runAssignmentBatch` is a big function that calls DB.
// A better approach for unit testing the logic inside a large function without refactoring
// is difficult without mocking.
// SInce I cannot easily mock imports without a test runner like Jest,
// I will create a small script that basically imports the service and tries to run it,
// BUT `runAssignmentBatch` relies on `dbService` to get data.

// Instead of running the full batch, I'll basically copy the URL generation logic here to VERIFY it behaves as expected
// OR I can monkey-patch the fairnessService if I want to test the actual code, but that's risky in a script.

// Wait, the user wants me to VERIFY the fix.
// The best way is to actually run the code.
// I can mock `dbService` by modifying the `dbService.ts` mock data or by temporarily overriding the methods on the imported object if it allows.
// `dbService` is exported as an object.

import { dbService } from '../src/services/dbService';

// Monkey patch dbService for testing
dbService.getDrivers = async () => [
    { id: 'd1', name: 'Test Driver', city: 'Metro', status: 'active', created_at: new Date().toISOString(), home_lat: 10, home_lng: 10 }
];

dbService.getUnassignedRoutes = async () => [
    {
        id: 'r1',
        total_packages: 10,
        estimated_time_min: 60,
        distance_km: 15,
        traffic_index: 0.1,
        weather_severity: 0,
        status: 'unassigned',
        pickup_lat: 13.0827,
        pickup_lng: 80.2707,
        drop_lat: 13.1,
        drop_lng: 80.3,
        created_at: new Date().toISOString()
    }
];

dbService.getDriverWorkloadHistory = async () => 0;

// Mock saveAssignment to capture the URL and validate it
const originalSave = dbService.saveAssignment;
dbService.saveAssignment = async (routeId, driverId, reason, cost, score, navUrl, wpLat, wpLng) => {
    console.log(`\n[TEST] Captured URL: ${navUrl}`);

    const expectedPrefix = "https://www.google.com/maps/dir/?api=1";
    const originParam = "&origin=";
    const waypointsParam = "&waypoints=";
    const destParam = "&destination=";
    const modeParam = "&travelmode=driving";

    let isValid = true;
    let errors = [];

    if (!navUrl.startsWith(expectedPrefix)) {
        isValid = false;
        errors.push("URL does not start with correct prefix");
    }

    const originIdx = navUrl.indexOf(originParam);
    const waypointsIdx = navUrl.indexOf(waypointsParam);
    const destIdx = navUrl.indexOf(destParam);
    const modeIdx = navUrl.indexOf(modeParam);

    if (originIdx === -1) { isValid = false; errors.push("Missing origin"); }
    if (waypointsIdx === -1) { isValid = false; errors.push("Missing waypoints"); }
    if (destIdx === -1) { isValid = false; errors.push("Missing destination"); }
    if (modeIdx === -1) { isValid = false; errors.push("Missing travelmode"); }

    if (originIdx > waypointsIdx) { isValid = false; errors.push("Origin appears after Waypoints"); }
    if (waypointsIdx > destIdx) { isValid = false; errors.push("Waypoints appears after Destination"); }

    // Strict string checks for the specific values we expect from the mock
    // pLat=13.0827, pLng=80.2707
    // dLat=13.1, dLng=80.3
    // wpLat should be average: 13.09135, 80.28535

    const expectedOrigin = `&origin=13.0827,80.2707`;
    const expectedDest = `&destination=13.1,80.3`;
    // We confirm these substrings exist
    if (!navUrl.includes(expectedOrigin)) { isValid = false; errors.push(`Origin value mismatch. Expected ${expectedOrigin}`); }
    if (!navUrl.includes(expectedDest)) { isValid = false; errors.push(`Destination value mismatch. Expected ${expectedDest}`); }

    if (isValid) {
        console.log("✅ PASSED: URL format is strictly correct.");
    } else {
        console.error("❌ FAILED: URL format is incorrect.");
        errors.forEach(e => console.error(` - ${e}`));
        process.exit(1);
    }

    return Promise.resolve(); // Mock return
};

async function runTest() {
    console.log("Starting URL Generation Verification...");
    try {
        await fairnessService.runAssignmentBatch();
        console.log("Test execution finished.");
    } catch (err) {
        console.error("Test failed with exception:", err);
        process.exit(1);
    }
}

runTest();
