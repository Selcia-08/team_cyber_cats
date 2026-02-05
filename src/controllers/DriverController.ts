import { Request, Response } from 'express';
import { dbService } from '../services/dbService';

export const markRouteDelivered = async (req: Request, res: Response) => {
    try {
        const id = req.params.id as string; // assignmentId
        const { driverId } = req.body;

        if (!driverId) {
            res.status(401).json({ error: 'Unauthorized: Driver ID required' });
            return;
        }

        // Call Service
        await dbService.markRouteDelivered(id, driverId);

        res.json({ success: true, message: 'Route marked as delivered.' });
    } catch (error: any) {
        console.error('markRouteDelivered Error:', error);
        if (error.message && error.message.includes('Unauthorized')) {
            res.status(403).json({ error: error.message });
        } else {
            res.status(500).json({ error: 'Failed to update delivery status.' });
        }
    }
};

export const submitFeedback = async (req: Request, res: Response) => {
    try {
        const id = req.params.id as string; // assignmentId (route_assignment_id)
        const { driverId, ...feedbackData } = req.body;

        if (!driverId) {
            res.status(401).json({ error: 'Unauthorized: Driver ID required' });
            return;
        }

        // Construct feedback object matching DB schema
        const feedback = {
            route_assignment_id: id,
            driver_id: driverId,
            perceived_difficulty: feedbackData.perceived_difficulty,
            issues_faced: feedbackData.issues_faced, // Array
            time_accuracy: feedbackData.time_accuracy,
            waypoint_helpful: feedbackData.waypoint_helpful, // Boolean
            additional_notes: feedbackData.additional_notes
        };

        // Validate essentials
        if (!feedback.route_assignment_id || !feedback.driver_id) {
            res.status(400).json({ error: 'Missing required fields' });
            return;
        }

        await dbService.submitFeedback(feedback);

        res.json({ success: true, message: 'Feedback submitted successfully.' });
    } catch (error: any) {
        console.error('submitFeedback Error:', error);
        if (error.message && error.message.includes('already submitted')) {
            res.status(409).json({ error: 'Feedback already exists.' });
        } else {
            res.status(500).json({ error: 'Failed to submit feedback.' });
        }
    }
};
