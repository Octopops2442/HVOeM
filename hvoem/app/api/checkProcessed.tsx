import { dbPromise } from "@/database/db";

export async function checkProcessed(campaign_id: any) {
    const db = await dbPromise;
    
    const alreadyProcessed = await db.get('select 1 from processed_jobs where send_id = ?', [campaign_id]);

    return alreadyProcessed;
}