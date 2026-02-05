import { dbService } from '../src/services/dbService';
import dotenv from 'dotenv';

dotenv.config();

async function testRoutes() {
    console.log("Testing Routes Fetch...");
    try {
        const routes = await dbService.getUnassignedRoutes();
        console.log(`Successfully fetched ${routes.length} unassigned routes.`);
    } catch (error) {
        console.error("Routes Fetch FAILED:");
        console.error(error);
    }
}

testRoutes();
