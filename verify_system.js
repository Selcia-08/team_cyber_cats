
const http = require('http');

function request(method, path) {
    return new Promise((resolve, reject) => {
        const options = {
            hostname: 'localhost',
            port: 3000,
            path: path,
            method: method,
            headers: {
                'Content-Type': 'application/json'
            }
        };

        const req = http.request(options, (res) => {
            let data = '';
            res.on('data', (chunk) => data += chunk);
            res.on('end', () => {
                try {
                    resolve(JSON.parse(data));
                } catch (e) {
                    console.log('Failed to parse JSON:', data);
                    resolve(data);
                }
            });
        });

        req.on('error', (e) => reject(e));
        req.end();
    });
}

async function verify() {
    console.log('--- Starting Verification (Native HTTP) ---');

    try {
        // 1. Get Drivers
        console.log('\n[1] GET /drivers');
        const drivers = await request('GET', '/drivers');
        console.log('Drivers status:', Array.isArray(drivers) ? `OK (${drivers.length})` : 'FAILED');
        if (!Array.isArray(drivers)) throw new Error('Drivers fetch failed');

        // 2. Get Routes
        console.log('\n[2] GET /routes/unassigned');
        const routes = await request('GET', '/routes/unassigned');
        console.log('Routes status:', Array.isArray(routes) ? `OK (${routes.length})` : 'FAILED');

        // 3. Run Assignment
        console.log('\n[3] POST /assignments/run');
        const result = await request('POST', '/assignments/run');
        console.log('Assignment Result:', result.success ? 'SUCCESS' : 'FAILED');
        if (!result.success) throw new Error('Assignment failed');

        // 4. Verify Latest Assignments
        console.log('\n[4] GET /assignments/latest');
        const latest = await request('GET', '/assignments/latest');

        if (Array.isArray(latest) && latest.length > 0) {
            console.log('Verification Passed!');
            console.log('Sample Explanation:', latest[0].assignment_reason);
        } else {
            console.log('Warning: No assignments returned (maybe no routes were unassigned?)');
        }

    } catch (err) {
        console.error('Verification Error:', err.message);
        process.exit(1);
    }
}

verify();
