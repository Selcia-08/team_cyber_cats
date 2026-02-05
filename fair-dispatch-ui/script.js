const API_BASE = 'http://localhost:3000';

async function fetchData(endpoint) {
    try {
        const response = await fetch(`${API_BASE}${endpoint}`);
        return await response.json();
    } catch (error) {
        console.error(`Error fetching ${endpoint}:`, error);
        return null;
    }
}

async function renderDrivers() {
    const list = document.getElementById('drivers-list');
    const drivers = await fetchData('/drivers');

    if (!drivers || drivers.length === 0) {
        list.innerHTML = '<p class="text-muted">No active drivers found.</p>';
        return;
    }

    list.innerHTML = drivers.map((d, index) => {
        const load = d.current_rolling_workload || 0;
        let badgeClass = 'medium';
        if (load < 50) badgeClass = 'light';
        if (load > 150) badgeClass = 'heavy';

        // Staggered animation delay
        const delay = index * 0.05;

        return `
        <div class="item-card animate-in" style="animation-delay: ${delay}s">
            <div class="item-header">
                <strong>${d.name} <span style="font-size:0.8em; color:var(--color-text-muted);">(${d.age}y, ${d.gender?.charAt(0).toUpperCase()})</span></strong>
                <span class="badge ${d.status === 'active' ? 'active' : 'inactive'}">${d.status}</span>
            </div>
            <div class="item-details">
                <span>Workload:</span>
                <span class="badge ${badgeClass}" style="margin-left: auto;">${load.toFixed(1)}</span>
            </div>
        </div>
    `}).join('');
}

async function renderRoutes() {
    const list = document.getElementById('routes-list');
    const routes = await fetchData('/routes/unassigned');

    if (!routes || routes.length === 0) {
        list.innerHTML = '<p class="text-muted">No unassigned routes.</p>';
        return;
    }

    list.innerHTML = routes.map((r, index) => {
        const delay = index * 0.05;
        return `
        <div class="item-card animate-in" style="animation-delay: ${delay}s">
            <div class="item-header">
                <strong>Route #${r.id.slice(0, 8)}</strong>
                <span class="badge inactive">${r.estimated_time_min} min</span>
            </div>
            <div class="item-details" style="justify-content: space-between;">
                <span>📦 ${r.total_packages}</span>
                <span>${r.traffic_index > 0.7 ? '<span class="badge heavy">Heavy Traffic</span>' : '<span class="badge light">Clear</span>'}</span>
                <span>${r.distance_km} km</span>
            </div>
        </div>
    `}).join('');
}

async function renderAssignments() {
    const list = document.getElementById('assignments-list');
    const assignments = await fetchData('/assignments/latest');

    if (!assignments || assignments.length === 0) {
        list.innerHTML = '<p class="text-muted">No recent assignments.</p>';
        return;
    }

    list.innerHTML = assignments.map((a, index) => {
        const delay = index * 0.1; // Slower stagger for assignments
        return `
        <div class="assignment-card animate-in" 
             ${a.navigation_url ? `onclick="window.open('${a.navigation_url}', '_blank')"` : 'title="Navigation unavailable"'} 
             style="cursor: ${a.navigation_url ? 'pointer' : 'default'}; animation-delay: ${delay}s">
            
            <div class="assignment-main">
                <div class="assignment-header">
                    <span>DRIVER: ${a.delivery_partners?.name || 'Unknown'}</span>
                    <span style="color:var(--color-accent)">➜</span>
                    <span>ROUTE: ${a.route_id.slice(0, 8)}</span>
                </div>
                <div class="assignment-reason">
                    ${a.assignment_reason}
                </div>
                <div class="assignment-meta">
                    Fairness Cost: ${a.fairness_cost_at_time?.toFixed(1) || 'N/A'}
                </div>
            </div>

            ${a.navigation_url ?
                `<div class="map-btn">
                    <span style="font-size: 1.2rem;">🗺️</span>
                    <span style="font-size: 0.6rem; font-weight: bold; margin-top:2px;">MAP</span>
                 </div>`
                : ''}
        </div>
    `}).join('');
}

async function runAssignment() {
    const btn = document.getElementById('run-assignment-btn');
    const status = document.getElementById('status-message');

    btn.disabled = true;
    btn.textContent = 'Processing...';
    status.textContent = 'Calculating optimal fairness...';

    try {
        const res = await fetch(`${API_BASE}/assignments/run`, { method: 'POST' });
        const data = await res.json();

        if (data.success) {
            status.textContent = `Success! Assigned ${data.assignments.length} routes.`;
            status.style.color = 'green';
            // Refresh all lists
            renderDrivers();
            renderRoutes();
            renderAssignments();
        } else {
            status.textContent = 'Failed to assign routes.';
            status.style.color = 'red';
        }
    } catch (error) {
        console.error(error);
        status.textContent = 'Error connecting to backend.';
        status.style.color = 'red';
    } finally {
        btn.disabled = false;
        btn.textContent = 'Run Fair Assignment';
        setTimeout(() => { status.textContent = ''; }, 3000);
    }
}

// Auth Check
function checkAuth() {
    const role = localStorage.getItem('user_role');
    const btn = document.getElementById('auth-btn');

    if (role === 'admin') {
        const name = localStorage.getItem('user_name') || 'Admin';
        btn.textContent = name; // shows "Admin" or name
        btn.href = '#';
        btn.title = 'Click to Logout';
        btn.onclick = (e) => {
            e.preventDefault();
            if (confirm('Logout of Admin Console?')) {
                localStorage.clear();
                window.location.href = 'login.html';
            }
        };
        // Optional: Add a "User" icon
        btn.innerHTML = `👤 ${name}`;
    }
}

// Initial Load
document.addEventListener('DOMContentLoaded', () => {
    console.log('App initialized.');
    checkAuth();
    renderDrivers();
    renderRoutes();
    renderAssignments();

    document.getElementById('run-assignment-btn').addEventListener('click', runAssignment);
});
