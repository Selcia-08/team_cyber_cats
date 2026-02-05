const http = require('http');

function request(method, path, body = null) {
    return new Promise((resolve) => {
        const options = {
            hostname: 'localhost',
            port: 3000,
            path: path,
            method: method,
            headers: { 'Content-Type': 'application/json' }
        };
        const req = http.request(options, (res) => {
            let data = '';
            res.on('data', c => data += c);
            res.on('end', () => resolve({ code: res.statusCode, data }));
        });
        req.on('error', (e) => resolve({ error: e.message }));
        if (body) req.write(JSON.stringify(body));
        req.end();
    });
}

(async () => {
    console.log('--- Verifying Opt-in Wellness ---');

    // We need a specific driver ID. Assuming 'd1' or similar from mock or real DB.
    // In strict mode, we might need to know the UUID. 
    // For local verification, let's use the UI flow concept: rely on what we can hit.
    // But we need a valid ID for the POST endpoints.
    // Let's assume 'd0000000-0000-0000-0000-000000000001' is a valid UUID or use one from `getDrivers`.

    // Step 1: Get Drivers to find a target
    const driverRes = await request('GET', '/drivers');
    const drivers = JSON.parse(driverRes.data);
    const targetDriver = drivers.find(d => d.name.includes('Alex')) || drivers[0];

    if (!targetDriver) {
        console.error("No drivers found.");
        return;
    }

    console.log(`Target Driver: ${targetDriver.name} (${targetDriver.id})`);

    // Step 2: Activate Wellness
    console.log('2. Activating Wellness Mode...');
    const actRes = await request('POST', '/driver/wellness/activate', { driverId: targetDriver.id });
    console.log('Activate:', actRes.data);

    // Step 3: Submit Sick Scan
    console.log('3. Submitting Sick Scan...');
    const scanRes = await request('POST', '/driver/scan', {
        driverId: targetDriver.id,
        user_name: targetDriver.name,
        heart_rate: 100,
        stress_level_ps: 90.0,
        hrv_rmssd: 10.0,
        confidence: 0.99
    });
    console.log('Scan:', scanRes.data);

    // Step 4: Run Assignment
    console.log('4. Triggering Assignments...');
    const assignRes = await request('POST', '/assignments/run');

    if (assignRes.code === 200) {
        const json = JSON.parse(assignRes.data);
        const assignment = json.assignments.find(a => a.driverId === targetDriver.id);

        if (assignment) {
            console.log('Assignment Reason:', assignment.reason);
            if (assignment.reason.includes('readiness') || assignment.reason.includes('lighter route')) {
                console.log('SUCCESS: Wellness logic applied!');
            } else {
                console.log('WARNING: Wellness logic NOT explicitly mentioned. (Maybe route wasn\'t adjusted enough or explanation logic is strict)');
            }
        } else {
            console.log('Driver was not assigned a route (which might be correct if they are too sick?).');
        }
    } else {
        console.log('Assignment Failed:', assignRes.data);
    }

})();
