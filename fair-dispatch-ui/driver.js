const API_BASE = 'http://localhost:3000';

// Check Auth
const role = localStorage.getItem('user_role');
const userId = localStorage.getItem('user_id');
const userName = localStorage.getItem('user_name');

if (role !== 'driver' || !userId) {
    window.location.href = 'login.html';
}

document.getElementById('user-name').textContent = userName || 'Driver';
let currentAssignmentId = null; // Store for actions

async function fetchAssignment() {
    const container = document.getElementById('assignment-container');

    try {
        const response = await fetch(`${API_BASE}/driver/assignment?driverId=${userId}`);
        const assignment = await response.json();

        if (!assignment || assignment.error) {
            container.innerHTML = `
                <div class="assignment-box empty-state">
                    <h3>No Active Assignment</h3>
                    <p>You are currently waiting for a route.</p>
                </div>
            `;
            return;
        }

        // Render Assignment
        const wages = (assignment.routes.estimated_time_min * 0.5 + assignment.routes.distance_km * 2).toFixed(2); // Mock Wage Calc

        container.innerHTML = `
            <div class="assignment-box animate-in">
                <span class="route-id">ROUTE #${assignment.route_id.slice(0, 8).toUpperCase()}</span>
                <div class="route-wages">₹${wages}</div>

                <h2 style="color:white; margin-bottom:20px;">Current Task</h2>

                <div class="address-group">
                    <span class="addr-label">Pickup From</span>
                    <span class="addr-text">${assignment.routes.pickup_address || 'Warehouse A'}</span>
                    
                    <span class="addr-label" style="margin-top:15px; display:block;">Deliver To</span>
                    <span class="addr-text" style="color:var(--color-primary);">${assignment.routes.drop_address || 'Customer Location'}</span>
                </div>

                <div class="meta-grid">
                    <div class="meta-item">
                        <strong>${assignment.routes.distance_km} km</strong>
                        <span>Distance</span>
                    </div>
                    <div class="meta-item">
                        <strong>${assignment.routes.estimated_time_min} min</strong>
                        <span>Est. Time</span>
                    </div>
                </div>

                <div style="background: rgba(255, 255, 255, 0.05); padding: 10px; border-radius: 6px; margin: 15px 0; font-size: 0.9rem; color: #d1d5db; border-left: 3px solid var(--color-primary);">
                    <strong>Why this route?</strong><br>
                    ${assignment.assignment_reason || 'Optimized for fairness and efficiency.'}
                </div>

                ${assignment.isSafetyRisk ? `
                <div style="background: rgba(220, 38, 38, 0.15); border: 1px solid #ef4444; padding: 15px; border-radius: 8px; margin-top: 20px; margin-bottom: 0px;">
                    <h3 style="color: #ef4444; margin: 0 0 10px 0; font-size: 1.1rem;">🛡️ Safety Advisory</h3>
                    <p style="color: #fca5a5; font-size: 0.9rem; margin: 0 0 15px 0; line-height: 1.4;">
                        ${assignment.safetyReason || 'Area contains safety concerns.'}
                    </p>
                    <div style="display: flex; gap: 10px;">
                        <button style="font-size: 0.8rem; padding: 8px 12px; background: #ef4444; color: white; border: none; border-radius: 4px; cursor: pointer; font-weight: bold;">View Safer Route</button>
                        <button style="font-size: 0.8rem; padding: 8px 12px; background: transparent; border: 1px solid #9ca3af; color: #d1d5db; border-radius: 4px; cursor: pointer;">Proceed Anyway</button>
                    </div>
                </div>
                ` : `
                <div style="background: rgba(16, 185, 129, 0.15); border: 1px solid #10b981; padding: 15px; border-radius: 8px; margin-top: 20px; margin-bottom: 0px;">
                     <h3 style="color: #10b981; margin: 0 0 5px 0; font-size: 1.1rem;">✅ Safety Verified</h3>
                     <p style="color: #a7f3d0; font-size: 0.9rem; margin: 0;">
                        This route is clear of known safety incidents at this hour.
                     </p>
                </div>
                `}

                <div class="action-area">
                    ${assignment.navigation_url ?
                `<a href="${assignment.navigation_url}" target="_blank" class="btn-primary" style="width:100%; display:block; text-align:center;">
                            Start Navigation 📍
                        </a>`
                : '<button disabled class="btn-secondary" style="width:100%">Navigation Setup Pending</button>'}
                    
                    <button onclick="markDelivered()" class="btn-primary" style="width:100%; margin-top: 15px; background: var(--color-success); color: black;">
                        ✅ Mark as Delivered
                    </button>
                </div>
            </div>
        `;

        currentAssignmentId = assignment.id; // Store ID
    } catch (error) {
        console.error(error);
        container.innerHTML = '<div class="error-msg">Failed to load data.</div>';
    }
}

fetchAssignment();
checkWellnessStatus();

async function checkWellnessStatus() {
    const statusEl = document.getElementById('wellness-status');
    const panelEl = document.getElementById('wellness-panel');
    const btn = document.getElementById('btn-illness');

    try {
        const res = await fetch(`${API_BASE}/driver/wellness/status?driverId=${userId}`);
        const data = await res.json();

        if (data.wellness_opted_in) {
            // OPTED IN
            statusEl.textContent = '✔ Applicable';
            statusEl.style.color = '#28a745';
            btn.classList.add('active');
            btn.innerHTML = '<span>✅</span> Wellness Mode Active';
            btn.disabled = true; // Stay active

            // Fetch Metrics
            fetchWellnessMetrics();
        } else {
            // NOT OPTED IN
            statusEl.textContent = '✖ Not Applicable';
            statusEl.style.color = '#6c757d';
            panelEl.style.display = 'none';
        }
    } catch (e) {
        console.error("Status Check Failed", e);
    }
}

async function fetchWellnessMetrics() {
    const panelEl = document.getElementById('wellness-panel');
    const gridEl = document.getElementById('metrics-grid');

    try {
        const res = await fetch(`${API_BASE}/driver/wellness/metrics?driverId=${userId}`);
        if (res.status === 403) return; // Should be handled by status check, but safety first

        const metrics = await res.json();

        if (metrics && !metrics.message) {
            panelEl.style.display = 'block';

            gridEl.innerHTML = `
                <div>
                    <strong style="display:block; font-size:1.2rem; color:white;">${metrics.heart_rate || '--'}</strong>
                    <span style="font-size:0.75rem; color:#aaa;">Heart Rate</span>
                </div>
                <div>
                    <strong style="display:block; font-size:1.2rem; color:white;">${metrics.stress_level || '--'}</strong>
                    <span style="font-size:0.75rem; color:#aaa;">Stress Lvl</span>
                </div>
                <div>
                    <strong style="display:block; font-size:1.2rem; color:white;">${metrics.hrv_rmssd || '--'} ms</strong>
                    <span style="font-size:0.75rem; color:#aaa;">HRV</span>
                </div>
                <div>
                    <strong style="display:block; font-size:1.2rem; color:white;">${metrics.confidence ? (metrics.confidence * 100).toFixed(0) : '--'}%</strong>
                    <span style="font-size:0.75rem; color:#aaa;">Confidence</span>
                </div>
            `;
        } else {
            // Panel visible but no data? Or hide?
            // Requirement says: IF opted in -> Visible -> Display latest scan
            // If no scan exists yet, maybe show "Waiting for scan..."
            panelEl.style.display = 'block';
            gridEl.innerHTML = '<div style="grid-column: 1/-1; color: #888;">No scan data recorded yet today.</div>';
        }

    } catch (e) {
        console.error("Metrics Fetch Failed", e);
    }
}
checkWellnessStatus();

async function checkWellnessStatus() {
    const statusEl = document.getElementById('wellness-status');
    const panelEl = document.getElementById('wellness-panel');
    const btn = document.getElementById('btn-illness');

    try {
        const res = await fetch(`${API_BASE}/driver/wellness/status?driverId=${userId}`);
        const data = await res.json();

        if (data.wellness_opted_in) {
            // OPTED IN
            statusEl.textContent = '✔ Applicable';
            statusEl.style.color = '#28a745';
            btn.classList.add('active');
            btn.innerHTML = '<span>✅</span> Wellness Mode Active';
            btn.disabled = true; // Stay active

            // Fetch Metrics
            fetchWellnessMetrics();
        } else {
            // NOT OPTED IN
            statusEl.textContent = '✖ Not Applicable';
            statusEl.style.color = '#6c757d';
            panelEl.style.display = 'none';
        }
    } catch (e) {
        console.error("Status Check Failed", e);
    }
}

async function fetchWellnessMetrics() {
    const panelEl = document.getElementById('wellness-panel');
    const gridEl = document.getElementById('metrics-grid');

    try {
        const res = await fetch(`${API_BASE}/driver/wellness/metrics?driverId=${userId}`);
        if (res.status === 403) return; // Should be handled by status check, but safety first

        const metrics = await res.json();

        if (metrics && !metrics.message) {
            panelEl.style.display = 'block';

            gridEl.innerHTML = `
                <div>
                    <strong style="display:block; font-size:1.2rem; color:white;">${metrics.heart_rate || '--'}</strong>
                    <span style="font-size:0.75rem; color:#aaa;">Heart Rate</span>
                </div>
                <div>
                    <strong style="display:block; font-size:1.2rem; color:white;">${metrics.stress_level || '--'}</strong>
                    <span style="font-size:0.75rem; color:#aaa;">Stress Lvl</span>
                </div>
                <div>
                    <strong style="display:block; font-size:1.2rem; color:white;">${metrics.hrv_rmssd || '--'} ms</strong>
                    <span style="font-size:0.75rem; color:#aaa;">HRV</span>
                </div>
                <div>
                    <strong style="display:block; font-size:1.2rem; color:white;">${metrics.confidence ? (metrics.confidence * 100).toFixed(0) : '--'}%</strong>
                    <span style="font-size:0.75rem; color:#aaa;">Confidence</span>
                </div>
            `;
        } else {
            // Panel visible but no data? Or hide?
            // Requirement says: IF opted in -> Visible -> Display latest scan
            // If no scan exists yet, maybe show "Waiting for scan..."
            panelEl.style.display = 'block';
            gridEl.innerHTML = '<div style="grid-column: 1/-1; color: #888;">No scan data recorded yet today.</div>';
        }

    } catch (e) {
        console.error("Metrics Fetch Failed", e);
    }
}

// --- NEW ACTIONS ---

async function markDelivered() {
    if (!currentAssignmentId) return;

    if (!confirm("Confirm delivery completion?")) return; // Minimal local confirm just to prevent accidental taps

    try {
        const res = await fetch(`${API_BASE}/driver/routes/${currentAssignmentId}/deliver`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ driverId: userId })
        });

        const data = await res.json();

        if (data.success) {
            // Open Feedback Modal
            document.getElementById('feedback-modal').style.display = 'flex';
        } else {
            alert('Error: ' + (data.error || 'Failed to mark delivered'));
        }
    } catch (e) {
        console.error(e);
        alert('Network Error');
    }
}

async function submitFeedback() {
    const difficulty = document.getElementById('fb-difficulty').value;
    const timeAcc = document.getElementById('fb-time').value;
    const wpHelpful = document.getElementById('fb-waypoint').value === 'true';
    const notes = document.getElementById('fb-notes').value;

    // Get checkboxes
    const issues = [];
    document.querySelectorAll('.fb-issue:checked').forEach(cb => issues.push(cb.value));

    try {
        const res = await fetch(`${API_BASE}/driver/routes/${currentAssignmentId}/feedback`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                driverId: userId,
                perceived_difficulty: difficulty || 'Normal',
                issues_faced: issues,
                time_accuracy: timeAcc || 'Expected',
                waypoint_helpful: wpHelpful,
                additional_notes: notes
            })
        });

        const data = await res.json();

        if (data.success) {
            // Close Modal & Refresh
            document.getElementById('feedback-modal').style.display = 'none';
            document.getElementById('assignment-container').innerHTML = `
                <div class="assignment-box empty-state">
                    <h2 style="color:var(--color-success)">Delivery Completed!</h2>
                    <p>Great job. Feedback recorded.</p>
                    <button onclick="location.reload()" class="btn-secondary" style="margin-top:20px">Check for New Route</button>
                </div>
            `;
        } else {
            alert('Error submitting feedback: ' + data.error);
        }
    } catch (e) {
        console.error(e);
        alert('Failed to submit feedback');
    }
}

// --- OPT-IN WELLNESS LOGIC ---

async function optInWellness() {
    const btn = document.getElementById('btn-illness');
    const originalText = btn.innerHTML;

    btn.disabled = true;
    btn.innerHTML = 'Activating...';

    try {
        const res = await fetch(`${API_BASE}/driver/wellness/activate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ driverId: userId })
        });

        const data = await res.json();

        if (data.success) {
            btn.classList.add('active');
            btn.innerHTML = '<span>✅</span> Wellness Mode Active';
            alert("Wellness mode activated. We will prioritize lighter routes for you today if available.");
            // Reload assignment to see if it changes? 
            // Usually assignment is batch run. But asking for assignment details again won't change it unless re-run.
        } else {
            throw new Error(data.error);
        }
    } catch (error) {
        console.error(error);
        alert('Failed to activate wellness mode.');
        btn.disabled = false;
        btn.innerHTML = originalText;
    }
}

async function simulateScan() {
    const btn = document.getElementById('btn-sim-scan');
    btn.disabled = true;
    btn.textContent = 'Scanning...';

    // Simulated "Sick" Data
    const mockVitals = {
        heart_rate: 95,
        stress_level_ps: 85.0, // High Stress
        hrv_rmssd: 15.0, // Low HRV
        confidence: 0.98, // High Confidence
        spo2: 97,
        baevsky_si: 250.0
    };

    try {
        const res = await fetch(`${API_BASE}/driver/scan`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                driverId: userId,
                user_name: userName,
                ...mockVitals
            })
        });

        const data = await res.json();

        if (data.success) {
            alert("Scan Received: High Stress Detected (Simulated).");
        } else {
            alert("Scan failed: " + data.error);
        }
    } catch (e) {
        console.error(e);
        alert("Scan Network Error");
    } finally {
        btn.disabled = false;
        btn.textContent = '⚡ Sim Scan';
    }
}
