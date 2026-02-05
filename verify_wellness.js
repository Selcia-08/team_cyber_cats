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
    console.log('--- Verifying Wellness Integration ---');

    console.log('1. Triggering Assignment Batch...');
    const res = await request('POST', '/assignments/run');
    // console.log('Response:', res.code, res.data.substring(0, 100) + '...');

    if (res.code === 200) {
        let json;
        try {
            json = JSON.parse(res.data);
        } catch (e) {
            console.error('ERROR: Failed to parse JSON response.');
            console.log('Raw Data:', res.data);
            return;
        }

        const assignments = json.assignments || [];

        const wellnessAssignment = assignments.find(a => a.reason.includes('Readiness') || a.reason.includes('lighter route'));

        if (wellnessAssignment) {
            console.log('SUCCESS: Found assignment with wellness explanation!');
            console.log('Reason:', wellnessAssignment.reason);
        } else {
            console.log('INFO: No specific wellness explanations found in this batch (maybe confidence low or vitals normal).');
            console.log('Assignments:', assignments.length);
            if (assignments.length > 0) console.log('Sample Reason:', assignments[0].reason);
        }
    } else {
        console.error(`FAILED: Assignment run failed with code ${res.code}.`);
        console.log('Response Body:', res.data);
    }
})();
