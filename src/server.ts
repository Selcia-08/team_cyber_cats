import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { getDrivers, getUnassignedRoutes, runAssignment, getRecentAssignments, markRouteDelivered, submitFeedback } from './controllers';

dotenv.config();

import { authService } from './services/authService';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// --- AUTH ENDPOINTS ---
app.post('/auth/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        const result = await authService.login(username, password);
        if (result.success) {
            res.json(result);
        } else {
            res.status(401).json(result);
        }
    } catch (error) {
        res.status(500).json({ error: 'Login failed' });
    }
});

app.get('/driver/assignment', async (req, res) => {
    try {
        const driverId = req.query.driverId as string;
        if (!driverId) return res.status(400).json({ error: 'Driver ID required' });

        const assignment = await authService.getDriverAssignment(driverId);
        res.json(assignment);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch assignment' });
    }
});

// --- DRIVER ACTIONS ---
app.post('/driver/routes/:id/deliver', markRouteDelivered);
app.post('/driver/routes/:id/feedback', submitFeedback);

// --- WELLNESS OPT-IN ENDPOINTS ---
import { dbService } from './services/dbService';

app.post('/driver/wellness/activate', async (req, res) => {
    try {
        const { driverId } = req.body;
        if (!driverId) return res.status(400).json({ error: 'Driver ID required' });

        await dbService.setDriverWellnessStatus(driverId, true);
        res.json({ success: true, message: 'Wellness mode activated for today.' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to activate wellness mode.' });
    }
});

app.post('/driver/scan', async (req, res) => {
    try {
        const { driverId, ...metrics } = req.body;
        if (!driverId) return res.status(400).json({ error: 'Driver ID required' });

        // Enforce Linking: Scan ID = Driver ID
        const scanData = {
            id: driverId,
            user_name: metrics.user_name || 'Driver', // Optional fallback
            ...metrics,
            created_at: new Date().toISOString()
        };

        await dbService.upsertScan(scanData);
        res.json({ success: true, message: 'Scan data linked and stored.' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to process scan.' });
    }
});

app.get('/driver/wellness/status', async (req, res) => {
    try {
        const { driverId } = req.query;
        if (!driverId) return res.status(400).json({ error: 'Driver ID required' });

        const isOptedIn = await dbService.getDriverDailyState(String(driverId));
        res.json({ wellness_opted_in: isOptedIn });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to fetch status' });
    }
});

app.get('/driver/wellness/metrics', async (req, res) => {
    try {
        const { driverId } = req.query;
        if (!driverId) return res.status(400).json({ error: 'Driver ID required' });

        // Guard: Check Opt-in
        const isOptedIn = await dbService.getDriverDailyState(String(driverId));
        if (!isOptedIn) {
            return res.status(403).json({ error: 'Access denied. Wellness mode not active.' });
        }

        const metrics = await dbService.getDriverWellnessMetrics(String(driverId));
        if (metrics) {
            res.json(metrics);
        } else {
            res.json({ message: 'No metrics available.' });
        }
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to fetch metrics' });
    }
});


// --- EXISTING ENDPOINTS ---
// API Routes
app.get('/drivers', getDrivers);
app.get('/routes/unassigned', getUnassignedRoutes);
app.post('/assignments/run', runAssignment);
app.get('/assignments/latest', getRecentAssignments);

app.get('/', (req, res) => {
    res.send('Fair Dispatch Backend is Running 🚀');
});

app.listen(PORT, () => {
    console.log(`[server]: Server is running at http://localhost:${PORT}`);
});
