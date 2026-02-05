import { dbService } from '../src/services/dbService';
import dotenv from 'dotenv';

dotenv.config();

async function testConnection() {
    console.log("Testing DB Connection...");
    try {
        const drivers = await dbService.getDrivers();
        console.log(`Successfully fetched ${drivers.length} drivers.`);

        console.log("Fetching workloads (BATCH)...");
        const driverIds = drivers.map(d => d.id);
        const workloadMap = await dbService.getDriverWorkloadsBatch(driverIds, 7);
        console.log(`Successfully fetched workloads for ${workloadMap.size} drivers.`);
    } catch (error) {
        console.error("DB Connection FAILED:");
        console.error(error);
    }
}

testConnection();
