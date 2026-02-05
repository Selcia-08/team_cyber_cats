import { Request, Response } from 'express';
import { dbService } from '../services/dbService';
import { fairnessService } from '../services/fairnessService';

export * from './DriverController';

export const getDrivers = async (req: Request, res: Response) => {
    try {
        const drivers = await dbService.getDrivers();
        const driverIds = drivers.map(d => d.id);
        const workloads = await dbService.getDriverWorkloadsBatch(driverIds, 7);

        const enriched = drivers.map(d => ({
            ...d,
            current_rolling_workload: workloads.get(d.id) || 0
        }));

        res.json(enriched);
    } catch (error) {
        console.error('getDrivers Error:', error);
        res.status(500).json({ error: 'Failed to fetch drivers' });
    }
};

export const getUnassignedRoutes = async (req: Request, res: Response) => {
    try {
        const routes = await dbService.getUnassignedRoutes();
        res.json(routes);
    } catch (error) {
        console.error('getUnassignedRoutes Error:', error);
        res.status(500).json({ error: 'Failed to fetch routes' });
    }
};

export const runAssignment = async (req: Request, res: Response) => {
    try {
        const results = await fairnessService.runAssignmentBatch();
        res.json({ success: true, assignments: results });
    } catch (error) {
        console.error('runAssignment Error:', error);
        res.status(500).json({ error: 'Assignment failed' });
    }
};

export const getRecentAssignments = async (req: Request, res: Response) => {
    try {
        const assignments = await dbService.getRecentAssignments();
        res.json(assignments);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch assignments' });
    }
};
