const http = require('http');

function check(method, path, body = null) {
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
    console.log('--- Checking Backend ---');

    // 1. Check Root
    const root = await check('GET', '/');
    console.log(`GET /: ${root.error || root.code}`);

    // 2. Check Driver Actions (Method Not Allowed / 401 expected if route exists)
    // If route doesn't exist, we usually get 404
    const deliver = await check('POST', '/driver/routes/test-id/deliver', { driverId: 'test' });
    console.log(`POST /driver/routes/:id/deliver: ${deliver.error || deliver.code}`);

    if (deliver.code === 404) {
        console.error('CRITICAL: Route not found (404). Server might not have restarted or compilation failed.');
    } else {
        console.log('Route seems to exist (not 404).');
    }
})();
